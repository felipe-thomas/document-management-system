const documentsService = require('../services/documents.service');

class DocumentsController {
  uploadDocument(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'Arquivo é obrigatório' });
      }

      const owner = req.header('x-user-id') || 'anonymous';
      const document = documentsService.createDocument(req.file, owner);

      return res.status(201).json(document);
    } catch (error) {
      return next(error);
    }
  }

  listDocuments(req, res, next) {
    try {
      const documents = documentsService.listDocuments();
      return res.json(documents);
    } catch (error) {
      return next(error);
    }
  }

  downloadDocument(req, res, next) {
    try {
      const { id } = req.params;
      const downloadPayload = documentsService.getDownloadPayload(id);

      return res.download(downloadPayload.filePath, downloadPayload.downloadName, (error) => {
        if (error) {
          next(error);
        }
      });
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new DocumentsController();