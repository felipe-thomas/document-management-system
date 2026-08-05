const documentsService = require('../services/documents.service');
const HttpError = require('../errors/http-error');

function resolveOwnerFromRequest(req) {
  const bodyOwner = req.body && typeof req.body.owner === 'string' ? req.body.owner : '';
  const headerOwner = req.header('x-user-id') || '';
  return bodyOwner || headerOwner;
}

class DocumentsController {
  uploadDocument(req, res, next) {
    try {
      if (!req.file) {
        throw new HttpError(400, 'FILE_REQUIRED', 'Arquivo é obrigatório.');
      }

      const owner = resolveOwnerFromRequest(req);
      const document = documentsService.createDocument(req.file, owner);

      return res.status(201).json(document);
    } catch (error) {
      return next(error);
    }
  }

  listDocuments(req, res, next) {
    try {
      const owner = req.header('x-user-id');
      const payload = documentsService.listDocuments(owner);
      return res.json(payload);
    } catch (error) {
      return next(error);
    }
  }

  downloadDocument(req, res, next) {
    try {
      const { id } = req.params;
      const owner = req.header('x-user-id');
      const downloadPayload = documentsService.getDownloadPayload(id, owner);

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