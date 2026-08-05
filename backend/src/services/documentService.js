// Serviço de documentos: regras de negócio para upload, listagem e download.
const crypto = require('crypto');
const documentRepository = require('../repositories/documentRepository');

function uploadDocument(file) {
  const document = {
    id: crypto.randomUUID(),
    originalName: file.originalname,
    size: file.size,
    storedName: file.filename,
    path: file.path,
    uploadedAt: new Date().toISOString(),
  };
  return documentRepository.save(document);
}

function listDocuments() {
  return documentRepository.findAll();
}

function getDocument(id) {
  return documentRepository.findById(id);
}

module.exports = { uploadDocument, listDocuments, getDocument };
