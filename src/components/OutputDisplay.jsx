import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';

export default function OutputDisplay({ dotArt }) {
  const [copied, setCopied] = useState(false);

  const lines = dotArt.split('\n').filter(Boolean);
  const charWidth = lines[0]?.length ?? 0;
  const charHeight = lines.length;

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(dotArt).then(() => {
      toast.success('Copied! Paste into WhatsApp or Instagram.');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      toast.error('Failed to copy – check clipboard permissions.');
    });
  }, [dotArt]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([dotArt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'braille-dot-art.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Download started!');
  }, [dotArt]);

  if (!dotArt) return null;

  return (
    <div className="output-section">
      <div className="output-header">
        <h2 className="output-title">Your Dot Art</h2>
        <div className="output-meta">
          <span className="meta-badge">{charWidth} × {charHeight} cells</span>
          <span className="meta-badge">{dotArt.replace(/\n/g, '').length.toLocaleString()} chars</span>
        </div>
      </div>

      {/* Preview box — line-height 1 mimics WhatsApp monospace rendering */}
      <div className="output-textarea-wrapper">
        <textarea
          value={dotArt}
          readOnly
          rows={Math.max(5, charHeight)}
          style={{ lineHeight: 1 }}
          className="dot-art-textarea"
          id="dot-art-output"
          spellCheck="false"
          aria-label="Generated Braille dot art"
        />
      </div>

      <div className="button-group">
        <button
          onClick={handleCopy}
          className={`btn btn-copy ${copied ? 'btn--copied' : ''}`}
          id="copy-btn"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {copied ? (
              <polyline points="20 6 9 17 4 12" />
            ) : (
              <>
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </>
            )}
          </svg>
          {copied ? 'Copied!' : 'Copy to Clipboard'}
        </button>
        <button onClick={handleDownload} className="btn btn-download" id="download-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download .txt
        </button>
      </div>
    </div>
  );
}
