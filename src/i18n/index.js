// Configuration de la traduction (i18next + react-i18next).
// Les langues sont découvertes automatiquement : ajouter une langue =
// déposer un fichier src/i18n/locales/<code>.json.
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

export const LANGUAGE_STORAGE_KEY = 'language_v1';
export const DEFAULT_LANGUAGE = 'en';

const files = import.meta.glob('./locales/*.json', { eager: true });

/** Traductions par code de langue : { en: { translation: {...} }, fr: {...} } */
export const resources = Object.fromEntries(
    Object.entries(files).map(([path, mod]) => [path.match(/([\w-]+)\.json$/)[1], { translation: mod.default }]),
);

/** Liste affichée dans le sélecteur : [{ code: 'en', name: 'English' }, ...] */
export const SUPPORTED_LANGUAGES = Object.keys(resources)
    .sort()
    .map((code) => ({ code, name: resources[code].translation.language.name }));

/** Langue sauvegardée, ou l'anglais si rien n'est sauvegardé ou si la langue n'existe plus. */
export function getSavedLanguage(storage = globalThis.localStorage) {
    try {
        const saved = storage.getItem(LANGUAGE_STORAGE_KEY);
        return saved && resources[saved] ? saved : DEFAULT_LANGUAGE;
    } catch {
        return DEFAULT_LANGUAGE;
    }
}

/** Change la langue du jeu et la mémorise pour la prochaine visite. */
export function setLanguage(code, storage = globalThis.localStorage) {
    i18n.changeLanguage(code);
    try {
        storage.setItem(LANGUAGE_STORAGE_KEY, code);
    } catch {
        // Stockage indisponible (navigation privée stricte) : la langue reste valable pour la session.
    }
}

i18n.use(initReactI18next).init({
    resources,
    lng: getSavedLanguage(),
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: { escapeValue: false }, // React échappe déjà le texte
    initAsync: false,
});

export default i18n;
