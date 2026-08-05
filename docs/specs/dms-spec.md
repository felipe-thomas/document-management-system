# Especificacao - Document Management System (DMS)

## 1. Objetivo

Entregar um sistema web simples para gestao de documentos que permita upload,
listagem e download por usuario, com armazenamento local de arquivos e
metadados em memoria.

## 2. Escopo

### Dentro do escopo

- Upload de documentos via API HTTP
- Listagem de documentos com metadados
- Download de documento por identificador
- Associacao simples de documento a um owner
- Integracao frontend-backend via prefixo /api (proxy do Vite)

### Fora do escopo

- Armazenamento externo (S3, GCS, Azure Blob etc.)
- Persistencia de metadados em banco de dados nesta fase
- Versionamento de documentos
- Controle avancado de permissao (RBAC, ACL)
- Exclusao e edicao de documentos

## 3. Requisitos funcionais

| ID    | Requisito |
| ----- | --------- |
| RF-01 | O sistema deve permitir upload de um arquivo por requisicao no endpoint POST /upload. |
| RF-02 | O upload deve exigir owner e arquivo valido (multipart/form-data). |
| RF-03 | O sistema deve salvar o arquivo no filesystem local em backend/storage usando multer com diskStorage. |
| RF-04 | O sistema deve registrar metadados do documento em memoria apos upload bem-sucedido. |
| RF-05 | O sistema deve retornar os metadados publicos do documento criado no upload. |
| RF-06 | O sistema deve listar todos os documentos no endpoint GET /documents. |
| RF-07 | A listagem deve retornar os documentos ordenados por uploadedAt decrescente. |
| RF-08 | O sistema deve permitir download no endpoint GET /documents/:id/download. |
| RF-09 | O download deve retornar o arquivo correspondente ao id informado. |
| RF-10 | O sistema deve retornar erro 404 quando o documento nao existir. |
| RF-11 | O sistema deve retornar erro 400 para entrada invalida (owner ausente, arquivo ausente, owner invalido). |
| RF-12 | O sistema deve expor GET /health para verificacao de disponibilidade do backend. |

## 4. Requisitos nao funcionais

| ID     | Requisito |
| ------ | --------- |
| RNF-01 | Backend em Node.js + Express (CommonJS). |
| RNF-02 | Frontend em React + Vite (ESM). |
| RNF-03 | Arquitetura backend em Clean Architecture simples: routes -> controllers -> services -> repositories. |
| RNF-04 | Camadas internas nao devem depender de camadas externas. |
| RNF-05 | Armazenamento de arquivos estritamente local, sem provedores de terceiros. |
| RNF-06 | Metadados mantidos em memoria nesta fase (nao persistem ao reiniciar o processo). |
| RNF-07 | Configuracao por variaveis de ambiente (12-Factor App). |
| RNF-08 | Tratamento de erro padronizado nos limites HTTP. |
| RNF-09 | Testes backend com node:test cobrindo fluxo principal e erros relevantes. |
| RNF-10 | Solucao simples, legivel e evolutiva (KISS, DRY, YAGNI, SOLID). |

## 5. Modelo de dados (metadados do documento)

Entidade: DocumentMetadata

| Campo        | Tipo   | Obrigatorio | Descricao |
| ------------ | ------ | ----------- | --------- |
| id           | string | sim         | Identificador unico do documento |
| originalName | string | sim         | Nome original do arquivo enviado |
| storedName   | string | sim         | Nome salvo no disco para evitar colisao |
| mimeType     | string | sim         | MIME type informado no upload |
| size         | number | sim         | Tamanho do arquivo em bytes |
| uploadedAt   | string | sim         | Data/hora do upload (ISO 8601) |
| owner        | string | sim         | Identificador simples do usuario dono |
| storagePath  | string | sim         | Caminho local do arquivo salvo |

### Regras de validacao

- owner e obrigatorio, deve ser string nao vazia
- owner deve ter no maximo 120 caracteres
- arquivo e obrigatorio em POST /upload
- size deve ser maior que zero
- id deve ser unico no repositorio em memoria

## 6. Contratos de API

Base URL backend local: http://localhost:3000

Base URL no frontend (dev): /api (proxy para backend)

### 6.1 GET /health

#### Objetivo

Verificar disponibilidade do backend.

#### Resposta de sucesso

Status: 200 OK

```json
{
  "status": "ok"
}
```

### 6.2 POST /upload

#### Objetivo

Receber arquivo e owner, salvar arquivo localmente e registrar metadados em memoria.

#### Request

- Method: POST
- Content-Type: multipart/form-data
- Campos:
  - file: arquivo (obrigatorio)
  - owner: string (obrigatorio)

#### Resposta de sucesso

Status: 201 Created

```json
{
  "id": "7bc77844-9c40-4b87-b610-94e4fa8c1a9b",
  "originalName": "contrato.pdf",
  "size": 58231,
  "uploadedAt": "2026-08-05T13:12:00.000Z",
  "owner": "user-123"
}
```

#### Erros esperados

- 400 FILE_REQUIRED: arquivo ausente
- 400 OWNER_REQUIRED: owner ausente ou invalido
- 400 OWNER_TOO_LONG: owner acima do limite
- 413 FILE_TOO_LARGE: arquivo acima do limite configurado
- 500 INTERNAL_SERVER_ERROR: erro inesperado

### 6.3 GET /documents

#### Objetivo

Listar metadados de documentos disponiveis.

#### Resposta de sucesso

Status: 200 OK

```json
{
  "documents": [
    {
      "id": "7bc77844-9c40-4b87-b610-94e4fa8c1a9b",
      "originalName": "contrato.pdf",
      "size": 58231,
      "uploadedAt": "2026-08-05T13:12:00.000Z",
      "owner": "user-123"
    }
  ],
  "count": 1
}
```

#### Erros esperados

- 500 INTERNAL_SERVER_ERROR: erro inesperado

### 6.4 GET /documents/:id/download

#### Objetivo

Realizar download do arquivo associado ao id.

#### Request

- Method: GET
- Path param:
  - id: string (obrigatorio)

#### Resposta de sucesso

Status: 200 OK

- Corpo: binario do arquivo
- Header recomendado:
  - Content-Disposition: attachment; filename="<originalName>"

#### Erros esperados

- 404 DOCUMENT_NOT_FOUND: id nao encontrado nos metadados
- 404 FILE_NOT_FOUND: metadado existe, mas arquivo nao existe no storage local
- 500 INTERNAL_SERVER_ERROR: erro inesperado

### 6.5 Formato padrao de erro

```json
{
  "statusCode": 400,
  "error": "OWNER_REQUIRED",
  "message": "O campo owner e obrigatorio.",
  "details": null
}
```

Campos:

- statusCode: codigo HTTP
- error: codigo curto do erro
- message: mensagem legivel
- details: campo opcional para detalhes adicionais

## 7. Decisoes arquiteturais

- Arquitetura backend em quatro camadas:
  - routes: definicao de endpoints e middlewares por rota
  - controllers: entrada/saida HTTP e validacao basica
  - services: regras de negocio e orquestracao
  - repositories: persistencia de metadados em memoria
- Armazenamento de arquivo local em backend/storage via multer diskStorage
- Metadados mantidos em memoria para simplicidade da fase inicial
- Frontend desacoplado consumindo API via fetch em /api

## 8. Estrutura de pastas esperada (backend)

```text
backend/src/
  app.js
  routes/
    documentRoutes.js
  controllers/
    documentController.js
  services/
    documentService.js
  repositories/
    documentRepository.js
  errors/
    httpError.js
```

## 9. Variaveis de ambiente

| Variavel              | Padrao   | Descricao |
| --------------------- | -------- | --------- |
| PORT                  | 3000     | Porta HTTP do backend |
| STORAGE_DIR           | backend/storage | Diretorio local de armazenamento |
| MAX_UPLOAD_SIZE_BYTES | 10485760 | Limite maximo de upload em bytes |

## 10. Plano de execucao em etapas

### Etapa 1 - Fundacao backend e arquitetura

- Criar estrutura de camadas no backend
- Configurar app Express com parser JSON e rota de health
- Preparar contrato de erro padrao

Criterio de aceite:

- Aplicacao sobe sem erro
- Estrutura de pastas segue o padrao arquitetural

### Etapa 2 - Upload de documentos

- Configurar multer com diskStorage para salvar em backend/storage
- Implementar rota POST /upload
- Validar owner e arquivo
- Salvar metadados no repositorio em memoria

Criterio de aceite:

- Upload retorna 201 com metadados publicos
- Arquivo fica salvo no storage local

### Etapa 3 - Listagem de documentos

- Implementar rota GET /documents
- Retornar lista ordenada por uploadedAt desc e count

Criterio de aceite:

- Listagem retorna documentos esperados e total correto

### Etapa 4 - Download de documentos

- Implementar rota GET /documents/:id/download
- Validar existencia do documento e do arquivo fisico
- Retornar stream de download

Criterio de aceite:

- Download funcional para id existente
- Erro 404 para id inexistente

### Etapa 5 - Tratamento de erros transversal

- Centralizar middleware de erro no app
- Mapear erros de validacao, multer e erros internos

Criterio de aceite:

- Erros retornam payload padrao com statusCode, error e message

### Etapa 6 - Testes automatizados backend

- Criar testes com node:test para:
  - health
  - upload + listagem
  - download
  - erros (400 e 404)
- Isolar storage temporario durante testes

Criterio de aceite:

- Suite passando com npm test em backend

### Etapa 7 - Integracao frontend

- Criar servicos de API com fetch via /api
- Criar componentes de upload, listagem e download
- Integrar pagina principal

Criterio de aceite:

- Fluxo completo funciona pela UI local

### Etapa 8 - Documentacao e validacao final

- Atualizar README com instrucoes de execucao
- Registrar limitacoes conhecidas (metadados em memoria)
- Revisar padroes de codigo e arquitetura

Criterio de aceite:

- Documento de especificacao atualizado
- Projeto executa localmente com backend e frontend

## 11. Riscos e limitacoes da fase

- Metadados em memoria sao perdidos ao reiniciar o processo
- Crescimento do storage local sem politica de limpeza
- Sem autenticacao robusta na fase inicial

Mitigacoes sugeridas para proxima fase:

- Persistencia em banco para metadados
- Endpoint de remocao e rotina de limpeza
- Autenticacao e autorizacao por usuario
