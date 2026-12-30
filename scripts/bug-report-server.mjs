// Petit serveur local qui REÇOIT les rapports de bug (DEBT-13).
// Il sert à prouver que l'envoi fonctionne de bout en bout : chaque rapport reçu
// est enregistré dans reports/bug-reports/<id>.json.
//
// Lancement : npm run bugreport:server
// Puis dans .env.local : VITE_BUG_REPORT_ENDPOINT=http://localhost:4545/bug-reports
import { createServer } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Buffer } from 'node:buffer';
import process from 'node:process';

const PORT = Number(process.env.BUG_REPORT_PORT || 4545);
const OUTPUT_DIR = process.env.BUG_REPORT_DIR || join('reports', 'bug-reports');
const MAX_BYTES = 15 * 1024 * 1024; // 3 captures de 2 Mo en base64 + sauvegarde + journal

// Le jeu tourne sur un autre port (Vite) : on autorise l'appel depuis le navigateur.
const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
};

const reply = (res, status, body) => {
    res.writeHead(status, { ...CORS, 'Content-Type': 'application/json' });
    res.end(body ? JSON.stringify(body) : undefined);
};

const server = createServer((req, res) => {
    if (req.method === 'OPTIONS') return reply(res, 204);
    if (req.method !== 'POST' || req.url !== '/bug-reports') return reply(res, 404, { error: 'not found' });

    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_BYTES) {
            reply(res, 413, { error: 'report too large' });
            req.destroy();
            return;
        }
        chunks.push(chunk);
    });
    req.on('end', async () => {
        try {
            const report = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            const id = String(report.id || `BUG-${Date.now()}`).replace(/[^A-Za-z0-9-]/g, '');
            await mkdir(OUTPUT_DIR, { recursive: true });
            const file = join(OUTPUT_DIR, `${id}.json`);
            await writeFile(file, `${JSON.stringify(report, null, 2)}\n`);
            console.log(
                `Rapport reçu : ${file} | ${report.screenshots?.length ?? 0} capture(s), ` +
                    `${Object.keys(report.gameFiles ?? {}).length} fichier(s) de jeu, ` +
                    `${report.errorLogs?.length ?? 0} erreur(s)`,
            );
            reply(res, 201, { id });
        } catch {
            reply(res, 400, { error: 'invalid report' });
        }
    });
    return undefined;
});

server.listen(PORT, () => {
    console.log(`Serveur de rapports de bug prêt : http://localhost:${PORT}/bug-reports`);
    console.log(`Les rapports reçus sont enregistrés dans ${OUTPUT_DIR}/`);
});
