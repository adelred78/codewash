// Journal des erreurs du jeu (DEBT-13, Bug Reporting).
// Garde en mémoire les dernières erreurs JavaScript pour pouvoir les joindre à un rapport de bug.
// Rien n'est envoyé automatiquement : c'est le joueur qui décide d'envoyer le rapport.

const DEFAULT_LIMIT = 50;

export function createErrorLog({ limit = DEFAULT_LIMIT, now = () => new Date() } = {}) {
    let entries = [];
    let installedOn = null;

    const record = (message, source = 'manual') => {
        entries.push({ at: now().toISOString(), source, message: String(message) });
        // On ne garde que les dernières erreurs, pour que le rapport reste léger.
        if (entries.length > limit) entries = entries.slice(-limit);
    };

    // Erreur JavaScript non attrapée (window "error").
    const onError = (event) => record(event.error?.stack || event.message || 'Unknown error', 'error');

    // Promesse rejetée sans catch (window "unhandledrejection").
    const onRejection = (event) => {
        const { reason } = event;
        record(reason?.stack || reason?.message || String(reason), 'unhandledrejection');
    };

    return {
        record,
        entries: () => [...entries],
        clear: () => {
            entries = [];
        },
        install(target) {
            if (!target?.addEventListener || installedOn) return false;
            target.addEventListener('error', onError);
            target.addEventListener('unhandledrejection', onRejection);
            installedOn = target;
            return true;
        },
        uninstall() {
            if (!installedOn) return false;
            installedOn.removeEventListener('error', onError);
            installedOn.removeEventListener('unhandledrejection', onRejection);
            installedOn = null;
            return true;
        },
    };
}

// Journal partagé par tout le jeu : il commence à écouter dès que le module est chargé.
export const errorLog = createErrorLog();
errorLog.install(globalThis.window);
