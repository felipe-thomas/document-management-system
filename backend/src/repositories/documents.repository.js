const path = require('path');

class DocumentsRepository {
  constructor() {
    this.documents = [];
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
    return path.resolve(__dirname, '../../storage', storedFilename);
  }
}

module.exports = new DocumentsRepository();