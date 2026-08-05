const { randomUUID } = require('crypto');
const fs = require('fs');
const documentsRepository = require('../repositories/documents.repository');
const HttpError = require('../errors/http-error');

function toPublicDocument(document) {
  return {
    id: document.id,
    originalName: document.originalName,
    size: document.size,
    uploadedAt: document.uploadedAt,
    owner: document.owner,
  };
}

class DocumentsService {
  createDocument(file, owner) {
    if (!owner || typeof owner !== 'string' || owner.trim().length === 0) {
      throw new HttpError(400, 'OWNER_REQUIRED', 'O campo owner é obrigatório.');
    }

    if (owner.length > 120) {
      throw new HttpError(400, 'OWNER_TOO_LONG', 'O campo owner deve ter no máximo 120 caracteres.');
    }

    if (!file || !Number.isFinite(file.size) || file.size <= 0) {
      throw new HttpError(400, 'INVALID_FILE', 'Arquivo inválido para upload.');
    }

    const storagePath = documentsRepository.getFilePath(file.filename);
    const metadata = {
      id: randomUUID(),
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      owner: owner.trim(),
      uploadedAt: new Date().toISOString(),
      storagePath,
    };

    const savedDocument = documentsRepository.saveDocument(metadata);
    return toPublicDocument(savedDocument);
  }

  listDocuments(owner) {
    if (!owner || typeof owner !== 'string' || owner.trim().length === 0) {
      throw new HttpError(400, 'OWNER_REQUIRED', 'O campo owner é obrigatório.');
    }

    const normalizedOwner = owner.trim();
    const documents = documentsRepository
      .listDocuments()
      .filter((document) => document.owner === normalizedOwner)
      .sort((left, right) => new Date(right.uploadedAt).getTime() - new Date(left.uploadedAt).getTime())
      .map(toPublicDocument);

    return {
      documents,
      count: documents.length,
    };
  }

  getDownloadPayload(documentId, owner) {
    if (!owner || typeof owner !== 'string' || owner.trim().length === 0) {
      throw new HttpError(400, 'OWNER_REQUIRED', 'O campo owner é obrigatório.');
    }

    const document = documentsRepository.findById(documentId);

    if (!document) {
      throw new HttpError(404, 'DOCUMENT_NOT_FOUND', 'Documento não encontrado.');
    }

    if (document.owner !== owner.trim()) {
      throw new HttpError(404, 'DOCUMENT_NOT_FOUND', 'Documento não encontrado.');
    }

    const filePath = documentsRepository.getFilePath(document.storedName);

    if (!fs.existsSync(filePath)) {
      throw new HttpError(404, 'FILE_NOT_FOUND', 'Arquivo do documento não foi encontrado no storage.');
    }

    return {
      filePath,
      downloadName: document.originalName,
    };
  }
}

module.exports = new DocumentsService();