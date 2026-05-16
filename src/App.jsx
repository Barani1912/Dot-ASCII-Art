import { useState, useEffect, useCallback } from 'react';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import ImageUploader from './components/ImageUploader';
import OutputDisplay from './components/OutputDisplay';
import { convertImageToDotArt, detectLightBackground, getGrayscaleValue } from './utils/imageProcessing';
import './App.css';

export default function App() {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [dotArt, setDotArt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [maxWidth, setMaxWidth] = useState(35);       // 35 cols = WhatsApp safe on modern phones (5"+)
  const [threshold, setThreshold] = useState(128);     // Dot on/off brightness threshold
  const [invert, setInvert] = useState(false);         // Swap light/dark
  const [edgeEnhance, setEdgeEnhance] = useState(30);  // Edge enhancement 0-100 (maps to 0.0-1.0)
  const [autoInverted, setAutoInverted] = useState(false); // Track if auto-invert was applied

  // Auto-detect light background and enable invert on image upload
  const handleImageUpload = useCallback((dataUrl) => {
    setUploadedImage(dataUrl);

    // Detect light background for auto-invert
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Sample a small canvas for quick border analysis
      const sampleW = Math.min(100, img.width);
      const sampleH = Math.min(100, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const imageData = ctx.getImageData(0, 0, sampleW, sampleH);

      const isLight = detectLightBackground(imageData.data, sampleW, sampleH);
      if (isLight) {
        setInvert(true);
        setAutoInverted(true);
        toast('🔄 Auto-inverted for light background', {
          icon: '💡',
          style: {
            background: 'rgba(20, 20, 35, 0.95)',
            color: '#a78bfa',
            border: '1px solid rgba(139, 92, 246, 0.4)',
          },
          duration: 3000,
        });
      } else {
        setInvert(false);
        setAutoInverted(false);
      }
    };
    img.src = dataUrl;
  }, []);

  // Re-process whenever any parameter changes
  useEffect(() => {
    if (!uploadedImage) return;

    setIsProcessing(true);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      requestAnimationFrame(() => {
        const result = convertImageToDotArt(img, {
          maxWidth,
          threshold,
          invert,
          edgeEnhance: edgeEnhance / 100, // Convert 0-100 to 0.0-1.0
        });
        setDotArt(result);
        setIsProcessing(false);
      });
    };
    img.onerror = () => setIsProcessing(false);
    img.src = uploadedImage;
  }, [uploadedImage, maxWidth, threshold, invert, edgeEnhance]);

  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: 'rgba(20, 20, 35, 0.95)',
            color: '#e0e0ff',
            border: '1px solid rgba(139, 92, 246, 0.3)',
            backdropFilter: 'blur(12px)',
            fontFamily: 'Inter, sans-serif',
          },
          success: { iconTheme: { primary: '#a78bfa', secondary: '#1a1a2e' } },
          error:   { iconTheme: { primary: '#f87171', secondary: '#1a1a2e' } },
        }}
      />

      <div className="bg-glow bg-glow--1" aria-hidden="true" />
      <div className="bg-glow bg-glow--2" aria-hidden="true" />
      <div className="bg-glow bg-glow--3" aria-hidden="true" />

      <div className="app-container">
        <header className="app-header" style={{ padding: '0 0 var(--space-xl) 0', textAlign: 'center' }}>
          <h1 className="app-title" style={{ fontSize: '1.5rem', margin: 0 }}>
            Dot <span className="title-accent">ASCII</span> Art
          </h1>
        </header>

        <main className="app-main">
          {/* Settings */}
          <section className="card card--settings top-panel" id="settings-section" style={{ opacity: uploadedImage ? 1 : 0.5, pointerEvents: uploadedImage ? 'auto' : 'none' }}>
            <div className="settings-grid settings-grid--horizontal">
              {/* Detail Level — default 35 = WhatsApp safe on modern phones */}
              <div className="setting-item">
                <label htmlFor="max-width" className="setting-label">
                  Detail Level
                  <span className="setting-value">{maxWidth} cols</span>
                </label>
                <input
                  type="range"
                  id="max-width"
                  min="15"
                  max="60"
                  step="1"
                  value={maxWidth}
                  onChange={(e) => setMaxWidth(Number(e.target.value))}
                  className="setting-range"
                />
                <div className="range-labels">
                  <span>Small</span>
                  <span>HD</span>
                </div>
                {/* Live safety badge */}
                <div className={`width-safety-badge ${
                  maxWidth <= 28 ? 'badge--safe' :
                  maxWidth <= 35 ? 'badge--safe-modern' :
                  maxWidth <= 40 ? 'badge--warn' : 'badge--danger'
                }`}>
                  {maxWidth <= 28
                    ? '✓ Fits all'
                    : maxWidth <= 35
                    ? '✓ Fits modern'
                    : maxWidth <= 40
                    ? '⚠ May wrap'
                    : '✗ Will wrap'
                  }
                </div>
              </div>

              {/* Threshold */}
              <div className="setting-item">
                <label htmlFor="threshold" className="setting-label">
                  Dot Threshold
                  <span className="setting-value">{threshold}</span>
                </label>
                <input
                  type="range"
                  id="threshold"
                  min="30"
                  max="220"
                  step="5"
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="setting-range"
                />
                <div className="range-labels">
                  <span>Fewer dots</span>
                  <span>More dots</span>
                </div>
              </div>

              {/* Edge Enhancement slider */}
              <div className="setting-item">
                <label htmlFor="edge-enhance" className="setting-label">
                  Edge Enhancement
                  <span className="setting-value">{edgeEnhance}%</span>
                </label>
                <input
                  type="range"
                  id="edge-enhance"
                  min="0"
                  max="100"
                  step="5"
                  value={edgeEnhance}
                  onChange={(e) => setEdgeEnhance(Number(e.target.value))}
                  className="setting-range"
                />
                <div className="range-labels">
                  <span>Smooth</span>
                  <span>Sharp edges</span>
                </div>
              </div>

              {/* Invert toggle */}
              <div className="setting-item setting-item--toggle">
                <label className="toggle-label" htmlFor="invert-toggle">
                  <span className="setting-label" style={{ marginBottom: 0 }}>
                    Invert Dots
                    {autoInverted && (
                      <span className="auto-invert-badge">Auto</span>
                    )}
                  </span>
                  <span className="toggle-hint">Swap light ↔ dark</span>
                </label>
                <button
                  id="invert-toggle"
                  role="switch"
                  aria-checked={invert}
                  onClick={() => {
                    setInvert(v => !v);
                    setAutoInverted(false); // Clear auto badge on manual toggle
                  }}
                  className={`toggle-btn ${invert ? 'toggle-btn--on' : ''}`}
                >
                  <span className="toggle-thumb" />
                </button>
              </div>
            </div>
          </section>

          <div className="split-view">
            {/* Upload */}
            <section className="card split-panel" id="upload-section">
              <div className="card-header">
                <span className="card-number">01</span>
                <h2 className="card-title">Upload Image</h2>
              </div>
              <ImageUploader onImageUpload={handleImageUpload} />
            </section>

            {/* Output */}
            <section className="card card--output split-panel" id="output-section">
              <div className="card-header">
                <span className="card-number">02</span>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  Result
                  {isProcessing && <div className="spinner" style={{width: 16, height: 16}}/>}
                </h2>
              </div>
              {dotArt ? (
                <OutputDisplay dotArt={dotArt} />
              ) : (
                <div className="empty-placeholder">
                  Upload an image to see dot art here
                </div>
              )}
            </section>
          </div>
        </main>

        <footer className="app-footer">
          <p>
            All processing happens <strong>locally</strong> in your browser.
            No data is sent anywhere.
          </p>
          <p className="footer-hint">
            Uses Braille Unicode (⠀–⣿) — works perfectly on WhatsApp, Instagram &amp; more!
          </p>
        </footer>
      </div>
    </>
  );
}
