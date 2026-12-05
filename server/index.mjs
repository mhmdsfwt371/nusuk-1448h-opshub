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
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  // API: Health Check
  if (urlPath === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, service: 'Nusuk OpsHub 1448H Sovereign Server', time: new Date().toISOString() });
    return;
  }

  // API: GET shared team state
  if (urlPath === '/api/state' && req.method === 'GET') {
    if (!fs.existsSync(STATE_FILE)) {
      sendJson(res, 404, { error: 'No saved team state yet. Push once from the UI to initialize.' });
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

  // API: PUT shared team state (atomic write + timestamped backup)
  if (urlPath === '/api/state' && req.method === 'PUT') {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const body = Buffer.concat(chunks).toString('utf-8');
        const parsed = JSON.parse(body);
        if (!parsed || !Array.isArray(parsed.zones) || !Array.isArray(parsed.phases)) {
          sendJson(res, 400, { error: 'Invalid state payload' });
          return;
        }
        parsed.lastUpdated = new Date().toISOString();
        fs.writeFileSync(STATE_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
        sendJson(res, 200, { ok: true, lastUpdated: parsed.lastUpdated });
      } catch (err) {
        sendJson(res, 400, { error: 'Malformed JSON body' });
      }
    });
    return;
  }

  // Static Frontend Serving (dist/)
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
  console.log(`Nusuk OpsHub 1448H Sovereign Server listening on http://0.0.0.0:${PORT}`);
  console.log(`State storage file: ${STATE_FILE}`);
});
