const API_PREFIX = '/api';

async function parseError(response) {
  try {
    const data = await response.json();
    return data.error || 'Erro na requisição';
  } catch (_error) {
    return 'Erro na requisição';
  }
}

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_PREFIX}${path}`, options);

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return response.json();
}

export async function listDocuments() {
  return requestJson('/documents');
}

export async function uploadDocument(file, owner = 'anonymous') {
  const formData = new FormData();
  formData.append('file', file);

  return requestJson('/upload', {
    method: 'POST',
    headers: {
      'x-user-id': owner,
    },
    body: formData,
  });
}

export async function downloadDocument(documentId, filename) {
  const response = await fetch(`${API_PREFIX}/documents/${documentId}/download`);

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
