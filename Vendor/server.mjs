import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleUploadStorage } from './server/uploadStorageProxy.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const apiTarget = new URL(process.env.API_PROXY_TARGET || 'http://127.0.0.1:4000');
const port = Number(process.env.PORT || 4173);
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url || '/', 'http://localhost');

  if (requestUrl.pathname === '/api/upload-storage') {
    handleUploadStorage(req, res);
    return;
  }

  if (requestUrl.pathname.startsWith('/api/')) {
    proxyApiRequest(req, res);
    return;
  }

  serveApplication(req, res, requestUrl.pathname);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`CountryDrive Vendor is listening on http://localhost:${port}`);
});

function proxyApiRequest(req, res) {
  const transport = apiTarget.protocol === 'https:' ? https : http;
  const proxyRequest = transport.request(
    new URL(`${req.url}`, apiTarget),
    {
      method: req.method,
      headers: { ...req.headers, host: apiTarget.host },
    },
    (apiResponse) => {
      res.writeHead(apiResponse.statusCode || 502, apiResponse.headers);
      apiResponse.pipe(res);
    },
  );

  proxyRequest.on('error', (error) => {
    console.error('[API Proxy] Backend connection failed:', error);
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, message: 'Backend API is unavailable' }));
    }
  });
  req.pipe(proxyRequest);
}

function serveApplication(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }

  const requestedPath = path.resolve(dist, `.${decodeURIComponent(pathname)}`);
  const safePath = requestedPath.startsWith(`${dist}${path.sep}`) ? requestedPath : path.join(dist, 'index.html');
  const filePath = fs.existsSync(safePath) && fs.statSync(safePath).isFile()
    ? safePath
    : path.join(dist, 'index.html');

  fs.readFile(filePath, (error, content) => {
    if (error) {
      console.error('[Vendor Server] Failed to read built asset:', error);
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Unable to serve Vendor application');
      return;
    }

    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream',
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  });
}
