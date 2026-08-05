// Seed do servidor backend do Document Management System.
//
// Este arquivo é apenas um ponto de partida mínimo. Ao longo do workshop você
// vai usar o Agent Mode do GitHub Copilot para construir as camadas:
//   - routes/       (definição das rotas)
//   - controllers/  (entrada HTTP e validação)
//   - services/     (regras de negócio)
//   - repositories/ (persistência: arquivos locais + metadados em memória)
//
// Restrição do projeto: uploads são gravados no filesystem local da aplicação
// usando multer com diskStorage. Não utilize provedores externos.

const express = require('express');
const documentsRouter = require('./routes/documents.routes');
const HttpError = require('./errors/http-error');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(documentsRouter);

// Endpoint de verificação de saúde. As demais rotas (/upload, /documents,
// /documents/:id/download) serão implementadas durante o Passo 2.
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use((error, _req, res, _next) => {
  if (error && error.code === 'LIMIT_FILE_SIZE') {
    error = new HttpError(413, 'FILE_TOO_LARGE', 'Arquivo acima do limite configurado.');
  }

  const statusCode = error.statusCode || 500;
  const errorCode = error.errorCode || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'BAD_REQUEST');
  const message = statusCode >= 500 ? 'Erro interno do servidor' : error.message;
  const details = error.details || null;

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({
    statusCode,
    error: errorCode,
    message,
    details,
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`DMS backend ouvindo na porta ${PORT}`);
  });
}

module.exports = app;
