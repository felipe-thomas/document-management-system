import { useState } from 'react';

export default function UploadComponent({ owner, onOwnerChange, onUpload, isUploading }) {
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileChange = (event) => {
    const [file] = event.target.files || [];
    setSelectedFile(file || null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedFile || isUploading || !owner.trim()) {
      return;
    }

    await onUpload(selectedFile, owner);
    setSelectedFile(null);
    event.target.reset();
  };

  return (
    <section>
      <h2>Enviar documento</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={owner}
          onChange={(event) => onOwnerChange(event.target.value)}
          placeholder="Owner"
          maxLength={120}
          disabled={isUploading}
        />
        <input type="file" onChange={handleFileChange} disabled={isUploading} />
        <button type="submit" disabled={!selectedFile || isUploading || !owner.trim()}>
          {isUploading ? 'Enviando...' : 'Upload'}
        </button>
      </form>
    </section>
  );
}
