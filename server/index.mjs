import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const STATE_FILE = path.join(DATA_DIR, 'nusuk-1448h-state.json');
const PORT = Number(process.env.PORT || 4480);

fs.mkdirSync(DATA_DIR, { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (urlPath === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, service: 'Nusuk OpsHub 1448H Sovereign Server v3.0', time: new Date().toISOString() });
    return;
  }

  // Server-side proxy for https://survey.nusukcard.net/api (bypasses browser CORS)
  if (urlPath === '/api/portal-sync' && req.method === 'POST') {
    try {
      const { portalUrl, email, password } = await readJsonBody(req);
      const base = String(portalUrl || 'https://survey.nusukcard.net').replace(/\/$/, '');
      const loginRes = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!loginRes.ok) {
        sendJson(res, 401, { ok: false, error: `Portal login failed (${loginRes.status})` });
        return;
      }
      const auth = await loginRes.json();
      const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}` };
      const queryCol = async (col) => {
        const r = await fetch(`${base}/api/db/query`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ col, limit: 5000 }),
        });
        if (!r.ok) return [];
        const j = await r.json();
        return Array.isArray(j?.docs) ? j.docs : [];
      };
      const [sites, recs, inss] = await Promise.all([queryCol('sites'), queryCol('recs'), queryCol('inss')]);
      sendJson(res, 200, {
        ok: true,
        summary: {
          ...(sites.length > 0 ? { totalPortalScope: sites.length } : {}),
          ...(recs.length > 0 ? { visitedCount: recs.length } : {}),
          ...(inss.length > 0 ? { installedOnPortal: inss.length } : {}),
          lastApiSyncAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Proxy error' });
    }
    return;
  }

  if (urlPath === '/api/state' && req.method === 'GET') {
    if (!fs.existsSync(STATE_FILE)) {
      sendJson(res, 404, { error: 'No saved team state yet.' });
      return;
    }
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(raw);
    return;
  }

  if (urlPath === '/api/state' && req.method === 'PUT') {
    try {
      const parsed = await readJsonBody(req);
      if (!parsed || !Array.isArray(parsed.zones) || !Array.isArray(parsed.phases)) {
        sendJson(res, 400, { error: 'Invalid state payload' });
        return;
      }
      parsed.lastUpdated = new Date().toISOString();
      fs.writeFileSync(STATE_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
      sendJson(res, 200, { ok: true, lastUpdated: parsed.lastUpdated });
    } catch {
      sendJson(res, 400, { error: 'Malformed JSON body' });
    }
    return;
  }

  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Frontend not built yet. Run "npm run build" first.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Nusuk OpsHub 1448H Sovereign Server v3.0 listening on http://0.0.0.0:${PORT}`);
});
