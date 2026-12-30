import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import BugReportModal from '../BugReportModal';
import { createErrorLog } from '../../../services/errorLog';

const HTTP_CONFIG = { endpoint: 'https://bugs.example.test/reports', contactEmail: '' };

// Faux stockage : la sauvegarde du joueur.
const fakeStorage = (items = { profile_1: '{"xp":120}' }) => ({
    get length() {
        return Object.keys(items).length;
    },
    key: (index) => Object.keys(items)[index],
    getItem: (key) => items[key],
});

const renderModal = (props = {}) => {
    const log = createErrorLog();
    log.record('TypeError: boom');
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, status: 201 });
    const onClose = vi.fn();
    const openLink = vi.fn();
    render(
        <BugReportModal
            isOpen
            onClose={onClose}
            config={HTTP_CONFIG}
            log={log}
            storage={fakeStorage()}
            fetchImpl={fetchImpl}
            openLink={openLink}
            {...props}
        />,
    );
    return { fetchImpl, onClose, openLink, log };
};

const describeBug = (text = 'Le boss du niveau 3 ne perd jamais de PV') =>
    fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: text } });

const sendReport = () => fireEvent.click(screen.getByRole('button', { name: 'Send report' }));

const sentBody = (fetchImpl) => JSON.parse(fetchImpl.mock.calls[0][1].body);

describe('BugReportModal : formulaire de signalement', () => {
    it("n'affiche rien quand la modale est fermée", () => {
        const { container } = render(<BugReportModal isOpen={false} onClose={() => {}} config={HTTP_CONFIG} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('affiche le formulaire avec le nombre d’erreurs du journal', () => {
        renderModal();
        expect(screen.getByRole('dialog', { name: 'Discovered a bug?' })).toBeInTheDocument();
        expect(screen.getByLabelText('Attach my game files (save data)')).toBeChecked();
        expect(screen.getByLabelText('Attach the error log (1 error(s))')).toBeChecked();
    });

    it("bloque l'envoi d'une description trop courte", () => {
        const { fetchImpl } = renderModal();
        describeBug('bug');
        sendReport();
        expect(screen.getByRole('alert')).toHaveTextContent('at least 10 characters');
        expect(fetchImpl).not.toHaveBeenCalled();
    });

    it('envoie le rapport complet et affiche son numéro', async () => {
        const { fetchImpl } = renderModal();
        describeBug();
        sendReport();

        expect(await screen.findByText(/^Report number: BUG-\d{8}-\d{6}$/)).toBeInTheDocument();
        expect(fetchImpl).toHaveBeenCalledWith(HTTP_CONFIG.endpoint, expect.objectContaining({ method: 'POST' }));
        const report = sentBody(fetchImpl);
        expect(report.description).toBe('Le boss du niveau 3 ne perd jamais de PV');
        expect(report.gameFiles).toEqual({ profile_1: '{"xp":120}' });
        expect(report.errorLogs.map((entry) => entry.message)).toEqual(['TypeError: boom']);
        expect(report.environment).toHaveProperty('userAgent');
    });

    it("n'envoie ni sauvegarde ni journal si le joueur décoche", async () => {
        const { fetchImpl } = renderModal();
        describeBug();
        fireEvent.click(screen.getByLabelText('Attach my game files (save data)'));
        fireEvent.click(screen.getByLabelText('Attach the error log (1 error(s))'));
        sendReport();

        await screen.findByText(/^Report number:/);
        const report = sentBody(fetchImpl);
        expect(report.gameFiles).toEqual({});
        expect(report.errorLogs).toEqual([]);
    });

    it("joint les captures d'écran choisies", async () => {
        const { fetchImpl } = renderModal();
        const input = screen.getByLabelText('Screenshots (optional, up to 3)');
        const shot = new File(['png'], 'boss.png', { type: 'image/png' });
        fireEvent.change(input, { target: { files: [shot] } });
        expect(screen.getByText('1 screenshot(s) selected')).toBeInTheDocument();

        describeBug();
        sendReport();
        await screen.findByText(/^Report number:/);
        const [screenshot] = sentBody(fetchImpl).screenshots;
        expect(screenshot).toMatchObject({ name: 'boss.png', type: 'image/png' });
        expect(screenshot.dataUrl).toMatch(/^data:image\/png;base64,/);
    });

    it("refuse un fichier qui n'est pas une image", () => {
        renderModal();
        const input = screen.getByLabelText('Screenshots (optional, up to 3)');
        fireEvent.change(input, { target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] } });
        expect(screen.getByRole('alert')).toHaveTextContent('Screenshots must be images.');
        expect(screen.queryByText(/screenshot\(s\) selected/)).not.toBeInTheDocument();
    });

    it("affiche une erreur si l'envoi échoue, sans fermer le formulaire", async () => {
        renderModal({ fetchImpl: vi.fn().mockResolvedValue({ ok: false, status: 500 }) });
        describeBug();
        sendReport();
        expect(await screen.findByRole('alert')).toHaveTextContent('could not be sent');
        expect(screen.getByLabelText('What happened?')).toHaveValue('Le boss du niveau 3 ne perd jamais de PV');
    });

    it('ouvre la messagerie quand seul un e-mail est configuré', async () => {
        const { openLink, fetchImpl } = renderModal({ config: { endpoint: '', contactEmail: 'support@example.test' } });
        describeBug();
        sendReport();
        await screen.findByText(/^Report number:/);
        expect(fetchImpl).not.toHaveBeenCalled();
        expect(openLink).toHaveBeenCalledWith(expect.stringMatching(/^mailto:support@example\.test/));
    });

    it("prévient et désactive l'envoi si aucun contact n'est configuré", () => {
        renderModal({ config: { endpoint: '', contactEmail: '' } });
        expect(screen.getByRole('status')).toHaveTextContent('Bug reporting is not configured');
        expect(screen.getByRole('button', { name: 'Send report' })).toBeDisabled();
    });

    it('se ferme et se remet à zéro avec Annuler ou le fond', () => {
        const { onClose } = renderModal();
        describeBug();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.getByLabelText('What happened?')).toHaveValue('');
    });

    it('propose de fermer après un envoi réussi', async () => {
        const { onClose } = renderModal();
        describeBug();
        sendReport();
        await screen.findByText(/^Report number:/);
        expect(screen.getByRole('dialog', { name: 'Report sent!' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
