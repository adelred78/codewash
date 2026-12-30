import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getBugReportConfig, isBugReportConfigured } from '../../config/bugReport';
import { errorLog } from '../../services/errorLog';
import {
    MAX_SCREENSHOTS,
    MIN_DESCRIPTION_LENGTH,
    buildBugReport,
    collectGameFiles,
    describeEnvironment,
    sendBugReport,
    validateDescription,
    validateScreenshots,
} from '../../services/bugReport';

// Formulaire de signalement de bug (DEBT-13).
// Les dépendances (config, journal, stockage, fetch, ouverture de lien) sont des props
// avec une valeur par défaut : le jeu n'a rien à passer, et les tests peuvent tout remplacer.
const BugReportModal = ({
    isOpen,
    onClose,
    config = getBugReportConfig(),
    log = errorLog,
    storage = globalThis.localStorage,
    fetchImpl,
    openLink = (href) => {
        window.location.href = href;
    },
}) => {
    const { t } = useTranslation();
    const [description, setDescription] = useState('');
    const [screenshots, setScreenshots] = useState([]);
    const [includeGameFiles, setIncludeGameFiles] = useState(true);
    const [includeErrorLogs, setIncludeErrorLogs] = useState(true);
    const [status, setStatus] = useState('idle'); // idle | sending | sent | error
    const [errorKey, setErrorKey] = useState(null);
    const [reportId, setReportId] = useState(null);

    if (!isOpen) return null;

    const configured = isBugReportConfigured(config);
    const errorCount = log.entries().length;

    const handleClose = () => {
        setDescription('');
        setScreenshots([]);
        setIncludeGameFiles(true);
        setIncludeErrorLogs(true);
        setStatus('idle');
        setErrorKey(null);
        setReportId(null);
        onClose();
    };

    const handleScreenshots = (event) => {
        const files = Array.from(event.target.files);
        const problem = validateScreenshots(files);
        setErrorKey(problem);
        setScreenshots(problem ? [] : files);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const problem = validateDescription(description);
        if (problem) {
            setErrorKey(problem);
            return;
        }
        setErrorKey(null);
        setStatus('sending');
        try {
            const report = await buildBugReport({
                description,
                screenshots,
                gameFiles: includeGameFiles ? collectGameFiles(storage) : {},
                errorLogs: includeErrorLogs ? log.entries() : [],
                environment: describeEnvironment(window),
            });
            const result = await sendBugReport(report, { config, fetchImpl });
            if (result.href) openLink(result.href);
            setReportId(result.id);
            setStatus('sent');
        } catch (error) {
            setErrorKey(error.message === 'NO_CONTACT' ? 'noContact' : 'sendFailed');
            setStatus('error');
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={handleClose}></div>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="bug-report-title"
                className="relative bg-stone-900 border-4 border-stone-600 rounded-2xl p-8 w-full max-w-lg mx-4 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
                <h2
                    id="bug-report-title"
                    className="text-3xl font-bold text-slate-300 uppercase tracking-wider mb-2 text-center"
                >
                    {status === 'sent' ? t('bugReport.sentTitle') : t('bugReport.title')}
                </h2>

                {status === 'sent' ? (
                    <div className="flex flex-col items-center text-center gap-6">
                        <p className="text-stone-300 text-xl">{t('bugReport.sentMessage', { id: reportId })}</p>
                        <button
                            type="button"
                            onClick={handleClose}
                            className="px-6 py-2 rounded-lg bg-emerald-700 text-white font-bold hover:bg-emerald-600"
                        >
                            {t('bugReport.close')}
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 text-stone-300">
                        <p className="text-stone-400 text-center">{t('bugReport.intro')}</p>

                        {!configured && (
                            <p role="status" className="text-amber-400 text-sm text-center">
                                {t('bugReport.notConfigured')}
                            </p>
                        )}

                        <label className="flex flex-col gap-1">
                            <span className="font-bold">{t('bugReport.descriptionLabel')}</span>
                            <textarea
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                placeholder={t('bugReport.descriptionPlaceholder')}
                                rows={5}
                                className="rounded-lg bg-stone-800 border-2 border-stone-600 p-2 text-stone-100"
                            />
                        </label>

                        <label className="flex flex-col gap-1">
                            <span className="font-bold">
                                {t('bugReport.screenshotsLabel', { max: MAX_SCREENSHOTS })}
                            </span>
                            <input type="file" accept="image/*" multiple onChange={handleScreenshots} />
                            {screenshots.length > 0 && (
                                <span className="text-sm text-stone-400">
                                    {t('bugReport.screenshotsSelected', { count: screenshots.length })}
                                </span>
                            )}
                        </label>

                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={includeGameFiles}
                                onChange={(event) => setIncludeGameFiles(event.target.checked)}
                            />
                            <span>{t('bugReport.includeGameFiles')}</span>
                        </label>

                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={includeErrorLogs}
                                onChange={(event) => setIncludeErrorLogs(event.target.checked)}
                            />
                            <span>{t('bugReport.includeErrorLogs', { count: errorCount })}</span>
                        </label>

                        {errorKey && (
                            <p role="alert" className="text-red-400 text-sm">
                                {t(`bugReport.errors.${errorKey}`, {
                                    min: MIN_DESCRIPTION_LENGTH,
                                    max: MAX_SCREENSHOTS,
                                })}
                            </p>
                        )}

                        <div className="flex justify-end gap-3 mt-2">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="px-4 py-2 rounded-lg bg-stone-700 hover:bg-stone-600"
                            >
                                {t('bugReport.cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={!configured || status === 'sending'}
                                className="px-4 py-2 rounded-lg bg-emerald-700 text-white font-bold hover:bg-emerald-600 disabled:opacity-50"
                            >
                                {status === 'sending' ? t('bugReport.sending') : t('bugReport.send')}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default BugReportModal;
