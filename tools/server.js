// server.js - small local web server used by start.bat (Node.js, no packages).
// Why not "php -S"? On Windows it handles one connection at a time, and the
// browser opens several at once, so some files (JS modules) time out.
// This server answers many requests in parallel: static files are sent
// directly, and every .php request runs through php-cgi (like Apache does).
//
// Usage: node tools/server.js <port> <path-to-php-cgi.exe>

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.argv[2] || 8000);
const PHP_CGI = process.argv[3] || 'php-cgi';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.ktx2': 'image/ktx2',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};

// Folders the browser must never read (database files, server binaries, tools)
const BLOCKED = ['/server/', '/database/', '/tools/', '/includes/', '/node_modules/', '/.git'];

http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let urlPath = decodeURIComponent(url.pathname);

  if (BLOCKED.some((p) => urlPath.toLowerCase().startsWith(p))) return send(res, 403, 'Forbidden');

  // Resolve inside ROOT only (stops "../" tricks)
  let file = path.join(ROOT, urlPath);
  if (!file.startsWith(ROOT)) return send(res, 403, 'Forbidden');

  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) {
      if (!urlPath.endsWith('/')) return redirect(res, urlPath + '/' + url.search);
      const index = ['index.php', 'index.html'].map((n) => path.join(file, n)).find((f) => fs.existsSync(f));
      if (!index) return send(res, 404, 'Not found');
      file = index;
      urlPath += path.basename(index);
    } else if (err) {
      return send(res, 404, 'Not found');
    }
    if (file.endsWith('.php')) return runPhp(req, res, file, urlPath, url);
    sendStatic(res, file);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Cicurel 1927 is being served on http://localhost:${PORT}/`);
});

function send(res, code, text) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

function redirect(res, location) {
  res.writeHead(301, { Location: location });
  res.end();
}

function sendStatic(res, file) {
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}

// Run one PHP file through php-cgi using the standard CGI variables
function runPhp(req, res, file, urlPath, url) {
  const env = {
    ...process.env, // keeps SystemRoot/PATH, which PHP needs on Windows for sockets
    GATEWAY_INTERFACE: 'CGI/1.1',
    REDIRECT_STATUS: '200', // php-cgi refuses to run without it (security setting)
    SCRIPT_FILENAME: file,
    SCRIPT_NAME: urlPath,
    PHP_SELF: urlPath,
    REQUEST_URI: urlPath + url.search,
    DOCUMENT_ROOT: ROOT,
    REQUEST_METHOD: req.method,
    QUERY_STRING: url.search.slice(1),
    CONTENT_TYPE: req.headers['content-type'] || '',
    CONTENT_LENGTH: req.headers['content-length'] || '',
    SERVER_NAME: 'localhost',
    SERVER_PORT: String(PORT),
    SERVER_PROTOCOL: 'HTTP/1.1',
    SERVER_SOFTWARE: 'cicurel-local',
    REMOTE_ADDR: req.socket.remoteAddress || '127.0.0.1',
  };
  for (const [name, value] of Object.entries(req.headers)) {
    env['HTTP_' + name.toUpperCase().replace(/-/g, '_')] = String(value);
  }

  const php = spawn(PHP_CGI, [], { env, cwd: path.dirname(file), windowsHide: true });
  const chunks = [];
  php.stdout.on('data', (c) => chunks.push(c));
  php.stderr.on('data', (c) => process.stderr.write(c));
  php.on('error', (e) => send(res, 500, 'php-cgi could not start: ' + e.message));
  php.on('close', () => {
    if (res.headersSent) return;
    const out = Buffer.concat(chunks);
    // CGI output = headers, blank line, body
    let split = out.indexOf('\r\n\r\n');
    let gap = 4;
    if (split === -1) { split = out.indexOf('\n\n'); gap = 2; }
    if (split === -1) return send(res, 500, out.toString());

    let status = 200;
    const headers = {};
    for (const line of out.slice(0, split).toString().split(/\r?\n/)) {
      const i = line.indexOf(':');
      if (i < 1) continue;
      const key = line.slice(0, i).trim();
      const value = line.slice(i + 1).trim();
      if (key.toLowerCase() === 'status') { status = parseInt(value, 10) || 200; continue; }
      if (key.toLowerCase() === 'location' && status === 200) status = 302;
      // Set-Cookie can appear more than once (session cookie + others)
      if (headers[key]) headers[key] = [].concat(headers[key], value);
      else headers[key] = value;
    }
    res.writeHead(status, headers);
    res.end(out.slice(split + gap));
  });
  req.pipe(php.stdin);
}
