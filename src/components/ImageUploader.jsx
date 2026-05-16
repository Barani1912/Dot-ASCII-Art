import { useState, useRef } from 'react';
import toast from 'react-hot-toast';

const VALID_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

function validateFile(file) {
  if (!VALID_TYPES.includes(file.type)) {
    throw new Error('Invalid file type. Use JPG, PNG, GIF, or WebP.');
  }
  if (file.size > MAX_SIZE) {
    throw new Error('File size too large. Maximum 5 MB allowed.');
  }
}

export default function ImageUploader({ onImageUpload }) {
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const processFile = (file) => {
    try {
      validateFile(file);
    } catch (err) {
      toast.error(err.message);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setPreview(event.target.result);
      onImageUpload(event.target.result);
      toast.success('Image uploaded successfully!');
    };
    reader.onerror = () => {
      toast.error('Failed to read the image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    processFile(file);
    // Reset so the same file can be re-selected
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  return (
    <div className="uploader-section">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        id="image-file-input"
        hidden
      />

      <div
        className={`drop-zone ${isDragging ? 'drop-zone--active' : ''} ${preview ? 'drop-zone--has-preview' : ''}`}
        onClick={() => fileInputRef.current.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        id="drop-zone"
      >
        {preview ? (
          <div className="preview-wrapper">
            <img src={preview} alt="Uploaded preview" className="preview-image" />
            <div className="preview-overlay">
              <span className="preview-overlay-text">Click or drop to replace</span>
            </div>
          </div>
        ) : (
          <div className="drop-zone-content">
            <div className="drop-zone-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </div>
            <p className="drop-zone-title">Drop your image here</p>
            <p className="drop-zone-subtitle">or click to browse</p>
            <p className="drop-zone-hint">JPG, PNG, GIF, WebP • Max 5 MB</p>
          </div>
        )}
      </div>
    </div>
  );
}
