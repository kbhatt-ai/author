import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SubscriberStore, ValidationError } from './lib/subscribers.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, 'public');
const dataFile = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(root, 'data', 'subscribers.json');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function sendJson(response, statusCode, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  response.end(body);
}

async function readJson(request) {
  let body = '';

  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body, 'utf8') > 16384) {
      const error = new Error('Request body too large');
      error.statusCode = 413;
      throw error;
    }
  }

  try {
    return JSON.parse(body);
  } catch {
    const error = new Error('Invalid JSON');
    error.statusCode = 400;
    throw error;
  }
}

export function createServer({ store = new SubscriberStore(dataFile) } = {}) {
  return http.createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    );

    try {
      const url = new URL(request.url, 'http://localhost');

      if (url.pathname === '/api/subscribe') {
        if (request.method !== 'POST') {
          response.setHeader('Allow', 'POST');
          sendJson(response, 405, { error: 'विधि अनुमत नहीं है।' });
          return;
        }

        const payload = await readJson(request);
        const result = await store.add(payload);
        sendJson(response, 200, { ok: true, created: result.created });
        return;
      }

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        sendJson(response, 405, { error: 'विधि अनुमत नहीं है।' });
        return;
      }

      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        sendJson(response, 400, { error: 'अमान्य पता।' });
        return;
      }

      const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const filePath = path.resolve(publicDir, relativePath);

      if (!filePath.startsWith(`${publicDir}${path.sep}`)) {
        sendJson(response, 403, { error: 'पहुँच अनुमत नहीं है।' });
        return;
      }

      const fileStat = await stat(filePath);
      if (!fileStat.isFile()) {
        sendJson(response, 404, { error: 'पेज नहीं मिला।' });
        return;
      }

      const content = await readFile(filePath);
      const extension = path.extname(filePath);
      response.writeHead(200, {
        'Content-Type': contentTypes[extension] || 'application/octet-stream',
        'Content-Length': content.length,
        'Cache-Control': extension === '.html' ? 'no-cache' : 'public, max-age=3600',
      });
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch (error) {
      if (error instanceof ValidationError) {
        sendJson(response, 400, {
          error: 'कृपया फॉर्म की जानकारी जाँचें।',
          fields: error.fields,
        });
        return;
      }
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
        sendJson(response, 404, { error: 'पेज नहीं मिला।' });
        return;
      }
      if (error.statusCode === 413) {
        sendJson(response, 413, { error: 'निवेदन बहुत बड़ा है।' });
        return;
      }
      if (error.statusCode === 400) {
        sendJson(response, 400, { error: 'अमान्य निवेदन।' });
        return;
      }

      console.error(error);
      sendJson(response, 500, { error: 'अभी सदस्यता नहीं हो सकी। कृपया फिर कोशिश करें।' });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`Author site running at http://${host}:${port}`);
  });
}
