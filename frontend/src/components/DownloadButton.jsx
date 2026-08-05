import { useState } from 'react';

export default function DownloadButton({ documentId, filename, onDownload }) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    if (isDownloading) {
      return;
    }

    setIsDownloading(true);

    try {
      await onDownload(documentId, filename);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <button type="button" onClick={handleDownload} disabled={isDownloading}>
      {isDownloading ? 'Baixando...' : 'Download'}
    </button>
  );
}
