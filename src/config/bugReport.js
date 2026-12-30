// Contact qui reçoit les rapports de bug (DEBT-13).
// Rien n'est codé en dur : tout vient des variables d'environnement Vite.
// Pour les définir : copier .env.example en .env.local (voir docs/features/BUG_REPORTING.md).

export function getBugReportConfig(env = import.meta.env) {
    return {
        // Envoi complet en HTTP (POST JSON) : description, captures, fichiers de jeu, journal d'erreurs.
        endpoint: (env.VITE_BUG_REPORT_ENDPOINT || '').trim(),
        // Solution de secours : ouvre la messagerie avec un résumé du rapport.
        contactEmail: (env.VITE_BUG_REPORT_EMAIL || '').trim(),
    };
}

export function isBugReportConfigured(config) {
    return Boolean(config.endpoint || config.contactEmail);
}
