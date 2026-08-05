// Controller de documentos: trata entrada/saída HTTP.
const path = require('path');
const documentService = require('../services/documentService');

const STORAGE_DIR = path.join(__dirname, '../../storage');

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
  // Constrói o caminho a partir do diretório de armazenamento e do nome gerado pelo servidor.
  const filePath = path.join(STORAGE_DIR, document.storedName);
  return res.download(filePath, document.originalName);
}

module.exports = { upload, list, download };
