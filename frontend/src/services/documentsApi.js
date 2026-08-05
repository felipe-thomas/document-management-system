const API_PREFIX = '/api';

async function parseError(response) {
  try {
    const data = await response.json();
    return data.message || data.error || 'Erro na requisição';
  } catch (_error) {
    return 'Erro na requisição';
  }
}

async function requestJson(path, options = {}, owner) {
  const requestHeaders = new Headers(options.headers || {});

  if (owner) {
    requestHeaders.set('x-user-id', owner);
  }

  const response = await fetch(`${API_PREFIX}${path}`, {
    ...options,
    headers: requestHeaders,
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return response.json();
}

export async function listDocuments(owner) {
  const payload = await requestJson('/documents', {}, owner);

  if (Array.isArray(payload)) {
    return payload;
  }

  return payload.documents || [];
}

export async function uploadDocument(file, owner) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('owner', owner);

  return requestJson('/upload', {
    method: 'POST',
    body: formData,
  }, owner);
}

export async function downloadDocument(documentId, filename, owner) {
  const response = await fetch(`${API_PREFIX}/documents/${documentId}/download`, {
    headers: {
      'x-user-id': owner,
    },
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}
