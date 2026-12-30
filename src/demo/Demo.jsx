import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import BugReportModal from '../components/modals/BugReportModal';
import { SUPPORTED_LANGUAGES, setLanguage } from '../i18n';
import { errorLog } from '../services/errorLog';

// Page d'essai : elle remplace le jeu, qui n'est pas dans ce dépôt.
const Demo = () => {
    const { t, i18n } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [errorCount, setErrorCount] = useState(0);

    // Le journal n'utilise pas React : on relit son contenu après chaque erreur.
    useEffect(() => {
        const refresh = () => setErrorCount(errorLog.entries().length);
        window.addEventListener('error', refresh);
        return () => window.removeEventListener('error', refresh);
    }, []);

    const causeError = () => {
        setTimeout(() => {
            throw new Error('Demo error: the boss has no health bar');
        });
    };

    return (
        <main className="min-h-screen flex flex-col justify-center gap-6 max-w-xl mx-auto px-6">
            <h1 className="text-4xl font-bold">{t('demo.title')}</h1>
            <p className="text-stone-400 text-lg">{t('demo.text')}</p>
            <div className="flex flex-wrap gap-3">
                <button
                    type="button"
                    onClick={causeError}
                    className="px-5 py-3 rounded-lg border border-stone-600 hover:bg-stone-900"
                >
                    {t('demo.error')}
                </button>
                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    className="px-5 py-3 rounded-lg bg-white text-black font-semibold hover:bg-stone-200"
                >
                    {t('demo.open')}
                </button>
            </div>
            <p className="text-stone-400">{t('demo.log', { count: errorCount })}</p>
            <div className="flex gap-4">
                {SUPPORTED_LANGUAGES.map(({ code, name }) => (
                    <button
                        key={code}
                        type="button"
                        aria-pressed={i18n.language === code}
                        onClick={() => setLanguage(code)}
                        className="underline underline-offset-4 text-stone-400 aria-pressed:text-white aria-pressed:no-underline"
                    >
                        {name}
                    </button>
                ))}
            </div>
            <BugReportModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
        </main>
    );
};

export default Demo;
