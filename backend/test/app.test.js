const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const path = require('path');
const fs = require('fs');
const app = require('../src/app');
const documentRepository = require('../src/repositories/documentRepository');

// Teste de fumaça do seed: garante que o app Express foi exportado.
test('o app backend é exportado', () => {
  assert.ok(app, 'o app deve estar definido');
  assert.strictEqual(typeof app, 'function', 'o app Express deve ser uma função');
});

// Helpers para fazer requisições HTTP ao servidor de teste.
let server;
let baseUrl;

function startServer() {
  return new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
}

function stopServer() {
  return new Promise((resolve) => server.close(resolve));
}

function request(method, urlPath, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, baseUrl);
    const req = http.request(url, { method, headers: options.headers || {} }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const body = Buffer.concat(chunks).toString();
        resolve({ statusCode: res.statusCode, headers: res.headers, body });
      });
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

function multipartRequest(urlPath, fieldName, filePath) {
  return new Promise((resolve, reject) => {
    const boundary = `----FormBoundary${Date.now()}`;
    const filename = path.basename(filePath);
    const fileContent = fs.readFileSync(filePath);

    const header =
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\n` +
      `Content-Type: application/octet-stream\r\n\r\n`;
    const footer = `\r\n--${boundary}--\r\n`;

    const body = Buffer.concat([
      Buffer.from(header),
      fileContent,
      Buffer.from(footer),
    ]);

    const url = new URL(urlPath, baseUrl);
    const req = http.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': body.length,
      },
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, body: Buffer.concat(chunks).toString() });
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// Arquivo temporário para testes de upload.
const tmpFile = path.join(__dirname, 'fixture.txt');

before(async () => {
  fs.writeFileSync(tmpFile, 'conteúdo de teste');
  await startServer();
});

after(async () => {
  await stopServer();
  if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  documentRepository.clear();
});

test('GET /health retorna status ok', async () => {
  const res = await request('GET', '/health');
  assert.strictEqual(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.strictEqual(json.status, 'ok');
});

test('POST /upload sem arquivo retorna 400', async () => {
  const boundary = '----Empty';
  const body = `--${boundary}--\r\n`;
  const res = await request('POST', '/upload', {
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': Buffer.byteLength(body),
    },
    body,
  });
  assert.strictEqual(res.statusCode, 400);
});

test('POST /upload com arquivo retorna 201 e metadados', async () => {
  const res = await multipartRequest('/upload', 'file', tmpFile);
  assert.strictEqual(res.statusCode, 201);
  const json = JSON.parse(res.body);
  assert.ok(json.id, 'deve ter id');
  assert.strictEqual(json.originalName, 'fixture.txt');
  assert.ok(json.size > 0, 'deve ter tamanho');
});

test('GET /documents retorna lista de documentos', async () => {
  // Garante ao menos um upload antes de listar.
  await multipartRequest('/upload', 'file', tmpFile);
  const res = await request('GET', '/documents');
  assert.strictEqual(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.ok(Array.isArray(json), 'deve retornar array');
  assert.ok(json.length >= 1, 'deve ter ao menos um documento');
});

test('GET /documents/:id/download retorna o arquivo', async () => {
  const uploadRes = await multipartRequest('/upload', 'file', tmpFile);
  const { id } = JSON.parse(uploadRes.body);
  const res = await request('GET', `/documents/${id}/download`);
  assert.strictEqual(res.statusCode, 200);
});

test('GET /documents/:id/download com id inexistente retorna 404', async () => {
  const res = await request('GET', '/documents/nao-existe/download');
  assert.strictEqual(res.statusCode, 404);
});

