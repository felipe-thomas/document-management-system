const path = require('path');

class DocumentsRepository {
  constructor() {
    this.documents = [];
    this.storageDirectory = path.resolve(
      __dirname,
      '../../',
      process.env.STORAGE_DIR || 'storage'
    );
  }

  saveDocument(metadata) {
    this.documents.push(metadata);
    return metadata;
  }

  listDocuments() {
    return [...this.documents];
  }

  findById(documentId) {
    return this.documents.find((document) => document.id === documentId) || null;
  }

  getFilePath(storedFilename) {
    const safeFilename = path.basename(storedFilename || '');
    const absolutePath = path.resolve(this.storageDirectory, safeFilename);

    if (!absolutePath.startsWith(`${this.storageDirectory}${path.sep}`)) {
      const error = new Error('Caminho de arquivo inválido');
      error.statusCode = 400;
      error.errorCode = 'INVALID_FILE_PATH';
      throw error;
    }

    return absolutePath;
  }

  getStorageDirectory() {
    return this.storageDirectory;
  }
}

module.exports = new DocumentsRepository();