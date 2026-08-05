const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const fsp = require('fs/promises');
const os = require('os');
const path = require('path');

function clearBackendModules() {
  for (const cacheKey of Object.keys(require.cache)) {
    if (cacheKey.includes('/backend/src/')) {
      delete require.cache[cacheKey];
    }
  }
}

async function createTestServer(maxUploadSizeBytes = 10485760) {
  const storageDirectory = await fsp.mkdtemp(path.join(os.tmpdir(), 'dms-storage-'));
  process.env.STORAGE_DIR = storageDirectory;
  process.env.MAX_UPLOAD_SIZE_BYTES = String(maxUploadSizeBytes);

  clearBackendModules();
  const app = require('../src/app');
  const server = app.listen(0);

  await new Promise((resolve) => {
    server.once('listening', resolve);
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    storageDirectory,
    async close() {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
      await fsp.rm(storageDirectory, { recursive: true, force: true });
    },
  };
}

async function uploadDocument(baseUrl, owner, content, filename = 'file.txt', type = 'text/plain') {
  const formData = new FormData();
  formData.append('file', new Blob([content], { type }), filename);

  if (owner !== undefined) {
    formData.append('owner', owner);
  }

  const response = await fetch(`${baseUrl}/upload`, {
    method: 'POST',
    headers: owner ? { 'x-user-id': owner } : {},
    body: formData,
  });

  return response;
}

test('GET /health responde status ok', async () => {
  const context = await createTestServer();

  try {
    const response = await fetch(`${context.baseUrl}/health`);
    const payload = await response.json();

    assert.strictEqual(response.status, 200);
    assert.deepStrictEqual(payload, { status: 'ok' });
  } finally {
    await context.close();
  }
});

test('POST /upload cria documento e retorna metadados públicos', async () => {
  const context = await createTestServer();

  try {
    const uploadResponse = await uploadDocument(context.baseUrl, 'user-123', 'primeiro', 'a.txt');
    const uploadPayload = await uploadResponse.json();

    assert.strictEqual(uploadResponse.status, 201);
    assert.ok(uploadPayload.id);
    assert.strictEqual(uploadPayload.owner, 'user-123');
    assert.strictEqual(uploadPayload.originalName, 'a.txt');
    assert.strictEqual(Object.hasOwn(uploadPayload, 'storedName'), false);
  } finally {
    await context.close();
  }
});

test('GET /documents lista apenas documentos do owner informado', async () => {
  const context = await createTestServer();

  try {
    const firstUploadResponse = await uploadDocument(context.baseUrl, 'user-123', 'primeiro', 'a.txt');
    const firstUploadPayload = await firstUploadResponse.json();

    const secondUploadResponse = await uploadDocument(context.baseUrl, 'user-123', 'segundo', 'b.txt');
    const secondUploadPayload = await secondUploadResponse.json();
    assert.strictEqual(firstUploadResponse.status, 201);
    assert.strictEqual(secondUploadResponse.status, 201);

    await uploadDocument(context.baseUrl, 'other-user', 'terceiro', 'c.txt');

    const listResponse = await fetch(`${context.baseUrl}/documents`, {
      headers: { 'x-user-id': 'user-123' },
    });
    const listPayload = await listResponse.json();

    assert.strictEqual(listResponse.status, 200);
    assert.strictEqual(listPayload.count, 2);
    assert.strictEqual(Array.isArray(listPayload.documents), true);
    assert.strictEqual(listPayload.documents[0].id, secondUploadPayload.id);
    assert.strictEqual(listPayload.documents[1].id, firstUploadPayload.id);
  } finally {
    await context.close();
  }
});

test('GET /documents/:id/download baixa documento do owner correto', async () => {
  const context = await createTestServer();

  try {
    const uploadResponse = await uploadDocument(context.baseUrl, 'user-123', 'segundo', 'b.txt');
    const uploaded = await uploadResponse.json();
    assert.strictEqual(uploadResponse.status, 201);

    const downloadResponse = await fetch(
      `${context.baseUrl}/documents/${uploaded.id}/download`,
      {
        headers: { 'x-user-id': 'user-123' },
      }
    );

    assert.strictEqual(downloadResponse.status, 200);
    assert.match(downloadResponse.headers.get('content-disposition') || '', /attachment/i);
    assert.strictEqual(await downloadResponse.text(), 'segundo');
  } finally {
    await context.close();
  }
});

test('POST /upload valida owner obrigatório', async () => {
  const context = await createTestServer();

  try {
    const response = await uploadDocument(context.baseUrl, undefined, 'conteudo', 'x.txt');
    const payload = await response.json();

    assert.strictEqual(response.status, 400);
    assert.strictEqual(payload.error, 'OWNER_REQUIRED');
  } finally {
    await context.close();
  }
});

test('POST /upload retorna 413 para arquivo acima do limite', async () => {
  const context = await createTestServer(5);

  try {
    const response = await uploadDocument(context.baseUrl, 'user-123', 'conteudo-maior-que-cinco', 'limit.txt');
    const payload = await response.json();

    assert.strictEqual(response.status, 413);
    assert.strictEqual(payload.error, 'FILE_TOO_LARGE');
  } finally {
    await context.close();
  }
});

test('POST /upload rejeita mimetype não permitido', async () => {
  const context = await createTestServer();

  try {
    const response = await uploadDocument(
      context.baseUrl,
      'user-123',
      'malicioso',
      'arquivo.exe',
      'application/x-msdownload'
    );
    const payload = await response.json();

    assert.strictEqual(response.status, 400);
    assert.strictEqual(payload.error, 'UNSUPPORTED_MEDIA_TYPE');
  } finally {
    await context.close();
  }
});

test('download retorna 404 quando arquivo físico não existe', async () => {
  const context = await createTestServer();

  try {
    const uploadResponse = await uploadDocument(context.baseUrl, 'user-123', 'conteudo', 'arquivo.txt');
    const uploaded = await uploadResponse.json();

    const files = await fsp.readdir(context.storageDirectory);
    assert.ok(files.length > 0);
    await fsp.unlink(path.join(context.storageDirectory, files[0]));

    const downloadResponse = await fetch(`${context.baseUrl}/documents/${uploaded.id}/download`, {
      headers: { 'x-user-id': 'user-123' },
    });
    const payload = await downloadResponse.json();

    assert.strictEqual(downloadResponse.status, 404);
    assert.strictEqual(payload.error, 'FILE_NOT_FOUND');
  } finally {
    await context.close();
  }
});

test('download de outro owner não expõe existência do documento', async () => {
  const context = await createTestServer();

  try {
    const uploadResponse = await uploadDocument(context.baseUrl, 'owner-a', 'secreto', 'secreto.txt');
    const uploaded = await uploadResponse.json();

    const downloadResponse = await fetch(`${context.baseUrl}/documents/${uploaded.id}/download`, {
      headers: { 'x-user-id': 'owner-b' },
    });
    const payload = await downloadResponse.json();

    assert.strictEqual(downloadResponse.status, 404);
    assert.strictEqual(payload.error, 'DOCUMENT_NOT_FOUND');
  } finally {
    await context.close();
  }
});

test('upload com filename malicioso não grava fora do diretório de storage', async () => {
  const context = await createTestServer();

  try {
    const response = await uploadDocument(context.baseUrl, 'user-123', 'conteudo', '../escape.txt');
    assert.strictEqual(response.status, 201);

    const files = await fsp.readdir(context.storageDirectory);
    assert.strictEqual(files.some((filename) => filename.includes('..') || filename.includes('/')), false);

    for (const filename of files) {
      const fullPath = path.resolve(context.storageDirectory, filename);
      assert.strictEqual(fullPath.startsWith(`${context.storageDirectory}${path.sep}`), true);
      assert.strictEqual(fs.existsSync(fullPath), true);
    }
  } finally {
    await context.close();
  }
});
