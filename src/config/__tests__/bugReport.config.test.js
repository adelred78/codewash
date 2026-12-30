import { describe, expect, it } from 'vitest';
import { getBugReportConfig, isBugReportConfigured } from '../bugReport';

describe('configuration du contact des rapports de bug', () => {
    it('lit le contact dans les variables d’environnement (rien de codé en dur)', () => {
        const config = getBugReportConfig({
            VITE_BUG_REPORT_ENDPOINT: ' https://bugs.example.test/reports ',
            VITE_BUG_REPORT_EMAIL: 'support@example.test',
        });
        expect(config).toEqual({
            endpoint: 'https://bugs.example.test/reports',
            contactEmail: 'support@example.test',
        });
        expect(isBugReportConfigured(config)).toBe(true);
    });

    it("n'est pas configuré si aucune variable n'est définie", () => {
        const config = getBugReportConfig({});
        expect(config).toEqual({ endpoint: '', contactEmail: '' });
        expect(isBugReportConfigured(config)).toBe(false);
    });

    it("suffit d'un e-mail pour être configuré", () => {
        expect(isBugReportConfigured({ endpoint: '', contactEmail: 'a@b.test' })).toBe(true);
    });

    it('utilise les variables de Vite par défaut', () => {
        expect(getBugReportConfig()).toHaveProperty('endpoint');
    });
});
