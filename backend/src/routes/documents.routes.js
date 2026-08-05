const path = require('path');
const express = require('express');
const multer = require('multer');
const documentsController = require('../controllers/documents.controller');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, path.resolve(__dirname, '../../storage'));
  },
  filename: (_req, file, callback) => {
    const sanitizedName = file.originalname.replace(/\s+/g, '-');
    callback(null, `${Date.now()}-${sanitizedName}`);
  },
});

const upload = multer({ storage });

router.post('/upload', upload.single('file'), (req, res, next) =>
  documentsController.uploadDocument(req, res, next)
);
router.get('/documents', (req, res, next) => documentsController.listDocuments(req, res, next));
router.get('/documents/:id/download', (req, res, next) =>
  documentsController.downloadDocument(req, res, next)
);

module.exports = router;