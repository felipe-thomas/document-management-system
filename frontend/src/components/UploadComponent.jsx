import { useState } from 'react';

export default function UploadComponent({ onUpload, isUploading }) {
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileChange = (event) => {
    const [file] = event.target.files || [];
    setSelectedFile(file || null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedFile || isUploading) {
      return;
    }

    await onUpload(selectedFile);
    setSelectedFile(null);
    event.target.reset();
  };

  return (
    <section>
      <h2>Enviar documento</h2>
      <form onSubmit={handleSubmit}>
        <input type="file" onChange={handleFileChange} disabled={isUploading} />
        <button type="submit" disabled={!selectedFile || isUploading}>
          {isUploading ? 'Enviando...' : 'Upload'}
        </button>
      </form>
    </section>
  );
}
