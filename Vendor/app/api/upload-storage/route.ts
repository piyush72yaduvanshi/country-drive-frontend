import { NextRequest, NextResponse } from 'next/server';
import http from 'http';

export async function PUT(req: NextRequest) {
  try {
    const uploadUrl =
      req.headers.get('x-upload-url') ||
      req.nextUrl.searchParams.get('url');

    if (!uploadUrl) {
      return NextResponse.json(
        { success: false, message: 'Missing x-upload-url header or url parameter' },
        { status: 400 }
      );
    }

    const contentType =
      req.headers.get('content-type') || 'application/octet-stream';
    const bodyBuffer = Buffer.from(await req.arrayBuffer());

    const urlObj = new URL(uploadUrl);

    // Target the local MinIO host directly from Node.js
    const isLocalMinio =
      urlObj.hostname === 'host.docker.internal' ||
      urlObj.hostname === 'localhost' ||
      urlObj.hostname === '127.0.0.1';

    const targetHostname = isLocalMinio ? '127.0.0.1' : urlObj.hostname;
    const targetPort = urlObj.port ? parseInt(urlObj.port, 10) : 9000;

    // We MUST preserve urlObj.host (e.g. host.docker.internal:9000) in the Host header
    // so MinIO's AWS Signature V4 verification matches the signed presigned URL exactly!
    const targetHostHeader = urlObj.host;

    const statusCode = await new Promise<number>((resolve, reject) => {
      const minioReq = http.request(
        {
          hostname: targetHostname,
          port: targetPort,
          path: urlObj.pathname + urlObj.search,
          method: 'PUT',
          headers: {
            'Content-Type': contentType,
            'Host': targetHostHeader,
            'Content-Length': bodyBuffer.length,
          },
        },
        (res) => {
          let resBody = '';
          res.on('data', (chunk) => {
            resBody += chunk;
          });
          res.on('end', () => {
            if (res.statusCode && res.statusCode >= 400) {
              console.warn(
                `[Storage Proxy] MinIO responded with status ${res.statusCode}:`,
                resBody
              );
            }
            resolve(res.statusCode || 500);
          });
        }
      );

      minioReq.on('error', (err) => {
        console.error('[Storage Proxy] Connection error to storage:', err);
        reject(err);
      });

      minioReq.write(bodyBuffer);
      minioReq.end();
    });

    if (statusCode >= 200 && statusCode < 300) {
      return NextResponse.json({ success: true, status: statusCode });
    } else {
      return NextResponse.json(
        { success: false, message: `Storage rejected upload with status ${statusCode}` },
        { status: statusCode }
      );
    }
  } catch (err: any) {
    console.error('[Storage Proxy] Fatal handler error:', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'Storage proxy error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return PUT(req);
}
