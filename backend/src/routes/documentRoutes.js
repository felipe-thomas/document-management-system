// Rotas de documentos.
const express = require('express');
const multer = require('multer');
const path = require('path');
const documentController = require('../controllers/documentController');

const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../storage'),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    // Usa apenas o timestamp e número aleatório como nome do arquivo para evitar path injection.
    cb(null, unique);
  },
});

const upload = multer({ storage });

router.post('/upload', upload.single('file'), documentController.upload);
router.get('/documents', documentController.list);
router.get('/documents/:id/download', documentController.download);

module.exports = router;
