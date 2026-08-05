const { randomUUID } = require('crypto');
const documentsRepository = require('../repositories/documents.repository');

class DocumentsService {
  createDocument(file, owner) {
    const metadata = {
      id: randomUUID(),
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      owner,
      uploadedAt: new Date().toISOString(),
    };

    return documentsRepository.saveDocument(metadata);
  }

  listDocuments() {
    return documentsRepository.listDocuments();
  }

  getDownloadPayload(documentId) {
    const document = documentsRepository.findById(documentId);

    if (!document) {
      const error = new Error('Documento não encontrado');
      error.statusCode = 404;
      throw error;
    }

    return {
      filePath: documentsRepository.getFilePath(document.storedName),
      downloadName: document.originalName,
    };
  }
}

module.exports = new DocumentsService();