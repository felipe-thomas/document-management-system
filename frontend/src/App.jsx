import { useCallback, useEffect, useState } from 'react';
import DocumentList from './components/DocumentList';
import UploadComponent from './components/UploadComponent';
import { downloadDocument, listDocuments, uploadDocument } from './services/documentsApi';

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadDocuments = useCallback(async () => {
    setIsLoading(true);

    try {
      const fetchedDocuments = await listDocuments();
      setDocuments(fetchedDocuments);
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleUpload = async (file) => {
    setIsUploading(true);

    try {
      await uploadDocument(file);
      await loadDocuments();
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (documentId, filename) => {
    try {
      await downloadDocument(documentId, filename);
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>Document Management System</h1>
      {errorMessage && <p style={{ color: '#b42318' }}>{errorMessage}</p>}

      <UploadComponent onUpload={handleUpload} isUploading={isUploading} />
      <DocumentList documents={documents} isLoading={isLoading} onDownload={handleDownload} />
    </main>
  );
}
