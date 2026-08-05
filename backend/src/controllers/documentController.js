// Controller de documentos: trata entrada/saída HTTP.
const path = require('path');
const documentService = require('../services/documentService');

function upload(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
  }
  const document = documentService.uploadDocument(req.file);
  return res.status(201).json(document);
}

function list(req, res) {
  const documents = documentService.listDocuments();
  return res.json(documents);
}

function download(req, res) {
  const { id } = req.params;
  // Valida que o id tem formato UUID para evitar path injection.
  if (!/^[0-9a-f-]{36}$/.test(id)) {
    return res.status(404).json({ error: 'Documento não encontrado.' });
  }
  const document = documentService.getDocument(id);
  if (!document) {
    return res.status(404).json({ error: 'Documento não encontrado.' });
  }
  return res.download(document.path, document.originalName);
}

module.exports = { upload, list, download };
