// Construction et envoi des rapports de bug (DEBT-13).
// Ce module ne touche pas à l'interface : la modale BugReportModal l'utilise,
// et les tests l'appellent directement avec un faux fetch (aucun vrai envoi).

export const MIN_DESCRIPTION_LENGTH = 10;
export const MAX_SCREENSHOTS = 3;
export const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024; // 2 Mo par capture
const EMAIL_ERROR_LINES = 5;

// --- Validation -----------------------------------------------------------

// Renvoie la clé d'erreur à traduire, ou null si tout va bien.
export function validateDescription(text) {
    return text.trim().length >= MIN_DESCRIPTION_LENGTH ? null : 'descriptionTooShort';
}

export function validateScreenshots(files) {
    if (files.length > MAX_SCREENSHOTS) return 'tooManyScreenshots';
    if (files.some((file) => !file.type.startsWith('image/'))) return 'notAnImage';
    if (files.some((file) => file.size > MAX_SCREENSHOT_BYTES)) return 'screenshotTooBig';
    return null;
}

// --- Collecte des pièces jointes -----------------------------------------

// Les "fichiers de jeu" = la sauvegarde, stockée dans le localStorage.
export function collectGameFiles(storage) {
    const files = {};
    if (!storage) return files;
    for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        files[key] = storage.getItem(key);
    }
    return files;
}

export function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

export function describeEnvironment(win) {
    return {
        userAgent: win.navigator.userAgent,
        language: win.navigator.language,
        url: win.location.href,
        viewport: `${win.innerWidth}x${win.innerHeight}`,
    };
}

export function createReportId(now = new Date(), random = Math.random) {
    const day = now.toISOString().slice(0, 10).replaceAll('-', '');
    const suffix = Math.floor(random() * 1_000_000)
        .toString()
        .padStart(6, '0');
    return `BUG-${day}-${suffix}`;
}

// --- Construction du rapport ---------------------------------------------

export async function buildBugReport({
    description,
    screenshots = [],
    gameFiles = {},
    errorLogs = [],
    environment = {},
    now = new Date(),
    id = createReportId(now),
}) {
    const images = await Promise.all(
        screenshots.map(async (file) => ({
            name: file.name,
            type: file.type,
            size: file.size,
            dataUrl: await readFileAsDataUrl(file),
        })),
    );
    return {
        id,
        createdAt: now.toISOString(),
        description: description.trim(),
        environment,
        screenshots: images,
        gameFiles,
        errorLogs,
    };
}

// --- Envoi -----------------------------------------------------------------

// Lien mailto : un e-mail ne peut pas porter de pièces jointes via un lien,
// donc on y met un résumé + les dernières erreurs. L'envoi HTTP, lui, contient tout.
export function buildMailtoLink(report, email) {
    const lastErrors = report.errorLogs.slice(-EMAIL_ERROR_LINES).map((entry) => `- ${entry.at} ${entry.message}`);
    const body = [
        `Report: ${report.id}`,
        `Date: ${report.createdAt}`,
        '',
        report.description,
        '',
        `Screenshots: ${report.screenshots.length}`,
        `Game files: ${Object.keys(report.gameFiles).length}`,
        `Errors: ${report.errorLogs.length}`,
        ...lastErrors,
    ].join('\n');
    const subject = `[Bug] ${report.id}`;
    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function sendBugReport(report, { config, fetchImpl = globalThis.fetch }) {
    if (config.endpoint) {
        const response = await fetchImpl(config.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(report),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return { channel: 'http', id: report.id };
    }
    if (config.contactEmail) {
        return { channel: 'email', id: report.id, href: buildMailtoLink(report, config.contactEmail) };
    }
    throw new Error('NO_CONTACT');
}
