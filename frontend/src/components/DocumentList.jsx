import DownloadButton from './DownloadButton';

function formatSize(bytes) {
  if (!Number.isFinite(bytes)) {
    return '-';
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentList({ documents, isLoading, onDownload }) {
  if (isLoading) {
    return <p>Carregando documentos...</p>;
  }

  if (!documents.length) {
    return <p>Nenhum documento enviado até o momento.</p>;
  }

  return (
    <section>
      <h2>Documentos</h2>
      <ul>
        {documents.map((document) => (
          <li key={document.id}>
            <strong>{document.originalName}</strong>
            <span> ({formatSize(document.size)})</span>
            <span> - dono: {document.owner}</span>
            <span> - envio: {new Date(document.uploadedAt).toLocaleString('pt-BR')}</span>
            <span> </span>
            <DownloadButton
              documentId={document.id}
              filename={document.originalName}
              onDownload={onDownload}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
