'use strict';

/**
 * Minimal static server for the preview and the .h5p downloads.
 *
 * Usage:
 *   node serve.js [root] [port]
 *   npm run preview
 *
 * The default root is ./dist, so the preview is at /preview/ and the packages
 * are at /network-layers-protocols-<lang>.h5p.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, 'dist'));
const PORT = Number(process.argv[3] || process.env.PORT || 8080);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.vtt': 'text/vtt',
  '.h5p': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8'
};

function send(res, statusCode, message) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(message)
  });
  res.end(message);
}

const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    send(response, 405, 'Method Not Allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, `http://${request.headers.host || 'localhost'}`).pathname);
  } catch (error) {
    send(response, 400, 'Bad Request');
    return;
  }

  if (pathname === '/') {
    response.writeHead(302, { Location: '/preview/' });
    response.end();
    return;
  }

  let filePath = path.resolve(ROOT, `.${pathname}`);
  if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${path.sep}`)) {
    send(response, 403, 'Forbidden');
    return;
  }

  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch (error) {
    send(response, 404, 'Not Found');
    return;
  }

  if (stat.isDirectory()) {
    if (!pathname.endsWith('/')) {
      response.writeHead(301, { Location: `${pathname}/` });
      response.end();
      return;
    }

    filePath = path.join(filePath, 'index.html');
    try {
      stat = fs.statSync(filePath);
    } catch (error) {
      send(response, 404, 'Not Found');
      return;
    }
  }

  const extension = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[extension] || 'application/octet-stream';
  const cacheControl = ['.html', '.json', '.js', '.css'].includes(extension)
    ? 'no-cache'
    : 'public, max-age=3600';

  response.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Cache-Control': cacheControl
  });

  if (request.method === 'HEAD') {
    response.end();
    return;
  }

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!response.headersSent) {
      send(response, 500, 'Internal Server Error');
    } else {
      response.destroy();
    }
  });
  stream.pipe(response);
});

server.listen(PORT, () => {
  console.log(`Serving ${ROOT}`);
  console.log(`Preview:  http://localhost:${PORT}/preview/`);
  console.log(`Packages: http://localhost:${PORT}/network-layers-protocols-en.h5p`);
  console.log('Press Ctrl+C to stop.');
});
