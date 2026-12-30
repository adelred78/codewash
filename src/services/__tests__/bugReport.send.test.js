import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    MAX_SCREENSHOT_BYTES,
    buildBugReport,
    buildMailtoLink,
    collectGameFiles,
    createReportId,
    describeEnvironment,
    readFileAsDataUrl,
    sendBugReport,
    validateDescription,
    validateScreenshots,
} from '../bugReport';

const NOW = new Date('2026-11-29T16:00:00.000Z');
const image = (name = 'shot.png', size = 4) => new File(['x'.repeat(size)], name, { type: 'image/png' });

const sampleReport = () => ({
    id: 'BUG-20261129-000042',
    createdAt: NOW.toISOString(),
    description: 'Le micro ne redémarre pas',
    environment: {},
    screenshots: [],
    gameFiles: { save: '{"level":3}' },
    errorLogs: [{ at: NOW.toISOString(), source: 'error', message: 'TypeError: boom' }],
});

afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
});

describe('validation du formulaire', () => {
    it('refuse une description trop courte (espaces ignorés)', () => {
        expect(validateDescription('   bug   ')).toBe('descriptionTooShort');
        expect(validateDescription('Le jeu plante au niveau 3')).toBeNull();
    });

    it("vérifie le nombre, le type et la taille des captures d'écran", () => {
        expect(validateScreenshots([])).toBeNull();
        expect(validateScreenshots([image(), image()])).toBeNull();
        expect(validateScreenshots([image(), image(), image(), image()])).toBe('tooManyScreenshots');
        expect(validateScreenshots([new File(['x'], 'notes.txt', { type: 'text/plain' })])).toBe('notAnImage');
        expect(validateScreenshots([image('big.png', MAX_SCREENSHOT_BYTES + 1)])).toBe('screenshotTooBig');
    });
});

describe('collecte des pièces jointes', () => {
    it('récupère toute la sauvegarde du localStorage comme fichiers de jeu', () => {
        localStorage.setItem('profile_1', '{"xp":120}');
        localStorage.setItem('settings', '{"lang":"fr"}');
        expect(collectGameFiles(localStorage)).toEqual({ profile_1: '{"xp":120}', settings: '{"lang":"fr"}' });
    });

    it('renvoie un objet vide sans stockage disponible', () => {
        expect(collectGameFiles(undefined)).toEqual({});
    });

    it('lit une capture en data URL', async () => {
        await expect(readFileAsDataUrl(image())).resolves.toMatch(/^data:image\/png;base64,/);
    });

    it('rejette si le fichier ne peut pas être lu', async () => {
        class BrokenReader {
            readAsDataURL() {
                this.error = new Error('lecture impossible');
                this.onerror();
            }
        }
        vi.stubGlobal('FileReader', BrokenReader);
        await expect(readFileAsDataUrl(image())).rejects.toThrow('lecture impossible');
    });

    it("décrit l'environnement du joueur", () => {
        const env = describeEnvironment({
            navigator: { userAgent: 'TestAgent', language: 'fr-FR' },
            location: { href: 'http://localhost:5173/' },
            innerWidth: 1280,
            innerHeight: 720,
        });
        expect(env).toEqual({
            userAgent: 'TestAgent',
            language: 'fr-FR',
            url: 'http://localhost:5173/',
            viewport: '1280x720',
        });
    });
});

describe('construction du rapport', () => {
    it('crée un identifiant lisible et daté', () => {
        expect(createReportId(NOW, () => 0.000042)).toBe('BUG-20261129-000042');
        expect(createReportId()).toMatch(/^BUG-\d{8}-\d{6}$/);
    });

    it('assemble description, captures, fichiers de jeu, erreurs et environnement', async () => {
        const report = await buildBugReport({
            description: '  Le boss ne meurt jamais  ',
            screenshots: [image('boss.png')],
            gameFiles: { save: '{}' },
            errorLogs: [{ at: 'x', source: 'error', message: 'boom' }],
            environment: { language: 'fr' },
            now: NOW,
            id: 'BUG-TEST',
        });
        expect(report).toMatchObject({
            id: 'BUG-TEST',
            createdAt: '2026-11-29T16:00:00.000Z',
            description: 'Le boss ne meurt jamais',
            gameFiles: { save: '{}' },
            environment: { language: 'fr' },
        });
        expect(report.errorLogs).toHaveLength(1);
        expect(report.screenshots[0]).toMatchObject({ name: 'boss.png', type: 'image/png', size: 4 });
        expect(report.screenshots[0].dataUrl).toMatch(/^data:image\/png;base64,/);
    });

    it('a des valeurs par défaut quand il n’y a ni capture ni pièce jointe', async () => {
        const report = await buildBugReport({ description: 'Juste une description' });
        expect(report.screenshots).toEqual([]);
        expect(report.gameFiles).toEqual({});
        expect(report.errorLogs).toEqual([]);
        expect(report.id).toMatch(/^BUG-/);
    });
});

describe('envoi du rapport (sans vrai réseau)', () => {
    it('envoie le rapport complet en POST JSON au contact configuré', async () => {
        const fetchImpl = vi.fn().mockResolvedValue({ ok: true, status: 201 });
        const report = sampleReport();

        const result = await sendBugReport(report, {
            config: { endpoint: 'https://bugs.example.test/reports', contactEmail: '' },
            fetchImpl,
        });

        expect(result).toEqual({ channel: 'http', id: report.id });
        expect(fetchImpl).toHaveBeenCalledTimes(1);
        const [url, options] = fetchImpl.mock.calls[0];
        expect(url).toBe('https://bugs.example.test/reports');
        expect(options.method).toBe('POST');
        expect(options.headers['Content-Type']).toBe('application/json');
        // Preuve que le destinataire reçoit tout : on relit le corps envoyé.
        expect(JSON.parse(options.body)).toEqual(report);
    });

    it('utilise fetch du navigateur par défaut', async () => {
        const fetchMock = vi.fn().mockResolvedValue({ ok: true });
        vi.stubGlobal('fetch', fetchMock);
        await sendBugReport(sampleReport(), { config: { endpoint: '/bugs', contactEmail: '' } });
        expect(fetchMock).toHaveBeenCalledWith('/bugs', expect.objectContaining({ method: 'POST' }));
    });

    it('signale un échec si le serveur répond une erreur', async () => {
        const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 500 });
        await expect(
            sendBugReport(sampleReport(), { config: { endpoint: '/bugs', contactEmail: '' }, fetchImpl }),
        ).rejects.toThrow('HTTP 500');
    });

    it("passe par l'e-mail quand seul un e-mail est configuré", async () => {
        const fetchImpl = vi.fn();
        const result = await sendBugReport(sampleReport(), {
            config: { endpoint: '', contactEmail: 'support@example.test' },
            fetchImpl,
        });
        expect(fetchImpl).not.toHaveBeenCalled();
        expect(result.channel).toBe('email');
        expect(result.href).toMatch(/^mailto:support@example\.test\?subject=/);
    });

    it("refuse d'envoyer quand aucun contact n'est configuré", async () => {
        await expect(
            sendBugReport(sampleReport(), { config: { endpoint: '', contactEmail: '' }, fetchImpl: vi.fn() }),
        ).rejects.toThrow('NO_CONTACT');
    });

    it("met un résumé et les dernières erreurs dans l'e-mail", () => {
        const link = buildMailtoLink(sampleReport(), 'support@example.test');
        const body = decodeURIComponent(link.split('&body=')[1]);
        expect(decodeURIComponent(link)).toContain('[Bug] BUG-20261129-000042');
        expect(body).toContain('Le micro ne redémarre pas');
        expect(body).toContain('Game files: 1');
        expect(body).toContain('TypeError: boom');
    });
});
