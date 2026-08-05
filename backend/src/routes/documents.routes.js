const path = require('path');
const express = require('express');
const multer = require('multer');
const { randomUUID } = require('crypto');
const fs = require('fs');
const documentsController = require('../controllers/documents.controller');

const router = express.Router();

const storageDirectory = path.resolve(
  __dirname,
  '../../',
  process.env.STORAGE_DIR || 'storage'
);
fs.mkdirSync(storageDirectory, { recursive: true });
const maxUploadSizeBytes = Number.parseInt(process.env.MAX_UPLOAD_SIZE_BYTES || '10485760', 10);

const allowedMimeTypes = new Set([
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
]);

function getSafeExtension(filename) {
  const extension = path.extname(filename || '').toLowerCase();
  return extension.replace(/[^a-z0-9.]/g, '');
}

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, storageDirectory);
  },
  filename: (_req, file, callback) => {
    const extension = getSafeExtension(file.originalname);
    callback(null, `${Date.now()}-${randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: Number.isFinite(maxUploadSizeBytes) ? maxUploadSizeBytes : 10485760,
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      const error = new Error('Tipo de arquivo não suportado');
      error.statusCode = 400;
      error.errorCode = 'UNSUPPORTED_MEDIA_TYPE';
      return callback(error);
    }

    return callback(null, true);
  },
});

router.post('/upload', upload.single('file'), (req, res, next) =>
  documentsController.uploadDocument(req, res, next)
);
router.get('/documents', (req, res, next) => documentsController.listDocuments(req, res, next));
router.get('/documents/:id/download', (req, res, next) =>
  documentsController.downloadDocument(req, res, next)
);

module.exports = router;