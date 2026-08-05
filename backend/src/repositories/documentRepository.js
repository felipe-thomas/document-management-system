// Repositório de metadados de documentos (armazenamento em memória).
const documents = [];

function save(document) {
  documents.push(document);
  return document;
}

function findAll() {
  return [...documents];
}

function findById(id) {
  return documents.find((doc) => doc.id === id) || null;
}

// Limpa todos os documentos (usado nos testes).
function clear() {
  documents.length = 0;
}

module.exports = { save, findAll, findById, clear };
