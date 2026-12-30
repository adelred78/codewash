import { describe, expect, it } from 'vitest';
import { createErrorLog, errorLog } from '../errorLog';

const NOW = new Date('2026-11-29T16:00:00.000Z');
const fixedClock = () => NOW;

const errorEvent = (props) => Object.assign(new Event('error'), props);
const rejectionEvent = (reason) => Object.assign(new Event('unhandledrejection'), { reason });

describe("journal d'erreurs", () => {
    it('enregistre les erreurs manuelles avec leur date', () => {
        const log = createErrorLog({ now: fixedClock });
        log.record('Sauvegarde illisible');
        expect(log.entries()).toEqual([
            { at: '2026-11-29T16:00:00.000Z', source: 'manual', message: 'Sauvegarde illisible' },
        ]);
    });

    it('ne garde que les dernières erreurs (limite)', () => {
        const log = createErrorLog({ limit: 2 });
        ['a', 'b', 'c'].forEach((message) => log.record(message));
        expect(log.entries().map((entry) => entry.message)).toEqual(['b', 'c']);
    });

    it('renvoie une copie : le rapport ne peut pas modifier le journal', () => {
        const log = createErrorLog();
        log.record('x');
        log.entries().pop();
        expect(log.entries()).toHaveLength(1);
    });

    it('se vide', () => {
        const log = createErrorLog();
        log.record('x');
        log.clear();
        expect(log.entries()).toEqual([]);
    });

    it('capture les erreurs JavaScript et les promesses rejetées de la fenêtre', () => {
        const target = new EventTarget();
        const log = createErrorLog({ now: fixedClock });
        expect(log.install(target)).toBe(true);

        target.dispatchEvent(errorEvent({ error: { stack: 'TypeError: boom\n at App.jsx:12' } }));
        target.dispatchEvent(errorEvent({ message: 'Script error.' }));
        target.dispatchEvent(errorEvent({}));
        target.dispatchEvent(rejectionEvent(new Error('API Trivia indisponible')));
        target.dispatchEvent(rejectionEvent({ message: 'sans stack' }));
        target.dispatchEvent(rejectionEvent('simple texte'));

        expect(log.entries().map((entry) => [entry.source, entry.message.split('\n')[0]])).toEqual([
            ['error', 'TypeError: boom'],
            ['error', 'Script error.'],
            ['error', 'Unknown error'],
            ['unhandledrejection', 'Error: API Trivia indisponible'],
            ['unhandledrejection', 'sans stack'],
            ['unhandledrejection', 'simple texte'],
        ]);
    });

    it("ne s'installe qu'une fois, et seulement sur une cible valide", () => {
        const log = createErrorLog();
        expect(log.install(undefined)).toBe(false);
        const target = new EventTarget();
        expect(log.install(target)).toBe(true);
        expect(log.install(target)).toBe(false);
    });

    it("arrête d'écouter après uninstall", () => {
        const target = new EventTarget();
        const log = createErrorLog();
        expect(log.uninstall()).toBe(false);
        log.install(target);
        expect(log.uninstall()).toBe(true);
        target.dispatchEvent(errorEvent({ message: 'ignorée' }));
        expect(log.entries()).toEqual([]);
    });

    it('le journal partagé du jeu écoute déjà la fenêtre', () => {
        errorLog.clear();
        window.dispatchEvent(errorEvent({ message: 'Erreur dans le jeu' }));
        expect(errorLog.entries().at(-1).message).toBe('Erreur dans le jeu');
        errorLog.clear();
    });
});
