import http from 'node:http';
import https from 'node:https';

const localHosts = new Set(['host.docker.internal', 'localhost', '127.0.0.1']);

export function handleUploadStorage(req, res) {
  if (req.method !== 'PUT' && req.method !== 'POST') {
    res.writeHead(405, { Allow: 'PUT, POST' });
    res.end();
    return;
  }

  const requestUrl = new URL(req.url || '/', 'http://localhost');
  const uploadUrl = req.headers['x-upload-url'] || requestUrl.searchParams.get('url');
  if (!uploadUrl) {
    sendJson(res, 400, { success: false, message: 'Missing x-upload-url header or url parameter' });
    return;
  }

  let target;
  try {
    target = new URL(uploadUrl);
    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      throw new Error('Unsupported storage URL protocol');
    }
  } catch (error) {
    sendJson(res, 400, { success: false, message: error.message || 'Invalid storage URL' });
    return;
  }

  const isLocalStorage = localHosts.has(target.hostname);
  const transport = target.protocol === 'https:' ? https : http;
  const proxyRequest = transport.request(
    {
      hostname: isLocalStorage ? '127.0.0.1' : target.hostname,
      port: target.port || (target.protocol === 'https:' ? 443 : isLocalStorage ? 9000 : 80),
      path: `${target.pathname}${target.search}`,
      method: 'PUT',
      headers: {
        'Content-Type': req.headers['content-type'] || 'application/octet-stream',
        Host: target.host,
        ...(req.headers['content-length'] ? { 'Content-Length': req.headers['content-length'] } : {}),
      },
    },
    (storageResponse) => {
      const status = storageResponse.statusCode || 500;
      if (status >= 200 && status < 300) {
        storageResponse.resume();
        sendJson(res, status, { success: true, status });
        return;
      }

      let responseBody = '';
      storageResponse.setEncoding('utf8');
      storageResponse.on('data', (chunk) => {
        responseBody += chunk;
      });
      storageResponse.on('end', () => {
        if (status >= 400) {
          console.warn(`[Storage Proxy] Storage returned HTTP ${status}: ${responseBody}`);
        }
        sendJson(res, status, { success: false, message: `Storage rejected upload with status ${status}` });
      });
    },
  );

  proxyRequest.on('error', (error) => {
    console.error('[Storage Proxy] Connection error:', error);
    if (!res.headersSent) {
      sendJson(res, 502, { success: false, message: 'Could not connect to file storage' });
    }
  });
  req.pipe(proxyRequest);
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}
