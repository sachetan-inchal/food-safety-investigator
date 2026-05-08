'use client';
import { useState, useRef, useCallback } from 'react';
import { classifyFoodImage } from '@/lib/imageRecognition';

const STEP = {
  IDLE:      'idle',
  ANALYZING: 'analyzing',
  RESULT:    'result',
  ERROR:     'error',
};

export default function ImageUpload({ onFoodDetected }) {
  const [step,        setStep]        = useState(STEP.IDLE);
  const [preview,     setPreview]     = useState(null);
  const [dragOver,    setDragOver]    = useState(false);
  const [result,      setResult]      = useState(null);
  const [errorMsg,    setErrorMsg]    = useState('');
  const [topRawLabel, setTopRawLabel] = useState('');

  const imgRef      = useRef(null);
  const fileInputRef = useRef(null);

  /* ── File handling ─────────────────────────────────────────────── */
  const handleFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) {
      setErrorMsg('Please upload a valid image file (JPG, PNG, WEBP).');
      setStep(STEP.ERROR);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    setResult(null);
    setErrorMsg('');
    setTopRawLabel('');
    setStep(STEP.IDLE);
  }, []);

  const onInputChange = (e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); };
  const onDrop = useCallback((e) => {
    e.preventDefault(); setDragOver(false);
    if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);
  const onDragOver  = (e) => { e.preventDefault(); setDragOver(true); };
  const onDragLeave = () => setDragOver(false);

  /* ── Analyze pipeline ──────────────────────────────────────────── */
  const analyze = useCallback(async () => {
    if (!imgRef.current) return;
    setStep(STEP.ANALYZING);
    setErrorMsg('');
    setResult(null);
    setTopRawLabel('');

    try {
      const recognition = await classifyFoodImage(imgRef.current);

      if (!recognition.isFoodDetected) {
        // Show top-3 predictions for transparency
        const top3 = (recognition.rawPredictions || [])
          .slice(0, 3)
          .map((p) => `${p.label} (${Math.round(p.confidence * 100)}%)`)
          .join(' · ');
        const rawTop = recognition.rawPredictions?.[0]?.label || 'unknown item';
        setTopRawLabel(rawTop);
        setErrorMsg(`No food detected. Top predictions: ${top3}`);
        setStep(STEP.ERROR);
        return;
      }

      setResult(recognition);
      setStep(STEP.RESULT);

      // Pass to dashboard: use DB key if matched, else raw label
      const searchTerm = recognition.matchedDbKey
        ? recognition.matchedDbKey
        : recognition.label.split(',')[0].trim();

      setTimeout(() => onFoodDetected(searchTerm), 900);

    } catch (err) {
      console.error('[ImageUpload] Error:', err);
      setErrorMsg(
        err.message || 'Recognition failed. Make sure bridge_server.py is running and ChatGPT is open in Chrome.'
      );
      setStep(STEP.ERROR);
    }
  }, [onFoodDetected]);

  /* ── Force analyze (bypass food check) ────────────────────────── */
  const analyzeAnyway = useCallback(() => {
    onFoodDetected(topRawLabel || 'unknown food');
  }, [topRawLabel, onFoodDetected]);

  /* ── Reset ─────────────────────────────────────────────────────── */
  const reset = () => {
    setPreview(null); setResult(null);
    setErrorMsg(''); setTopRawLabel('');
    setStep(STEP.IDLE);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isProcessing = step === STEP.ANALYZING;

  /* ── Render ─────────────────────────────────────────────────────── */
  return (
    <div className="image-upload-wrapper" id="image-upload-section">
      <div className="image-upload-label">
        <span className="image-upload-or">— or upload a food photo —</span>
      </div>

      {/* Drop zone */}
      {!preview ? (
        <div
          className={`drop-zone${dragOver ? ' drop-zone--active' : ''}`}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => fileInputRef.current?.click()}
          role="button" tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
          id="image-drop-zone"
        >
          <div className="drop-zone-icon">📷</div>
          <p className="drop-zone-title">Drag &amp; drop a food image</p>
          <p className="drop-zone-hint">or click to browse · JPG, PNG, WEBP</p>
          <input ref={fileInputRef} type="file" accept="image/*"
            onChange={onInputChange} className="drop-zone-input" id="image-file-input" />
        </div>
      ) : (
        /* Preview card */
        <div className="upload-preview-card" id="upload-preview-card">

          {/* Image */}
          <div className="upload-preview-img-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={preview}
              alt="Food preview"
              className={`upload-preview-img${isProcessing ? ' upload-preview-img--dim' : ''}`}
              crossOrigin="anonymous"
            />
            {isProcessing && (
              <div className="upload-scanning-overlay">
                <div className="upload-scan-line" />
                <div className="upload-scanning-text">🤖 Automating ChatGPT...</div>
              </div>
            )}
          </div>

          {/* ── API source badge ── */}
          {result && (
            <div className="api-source-badge">
              🪄 ChatGPT Premium Automation
            </div>
          )}

          {/* ── Success badge ── */}
          {step === STEP.RESULT && result && (
            <div className="detect-result-badge animate-fade-in">
              <span className="detect-result-icon">🍽️</span>
              <div className="detect-result-info">
                <span className="detect-result-label">{result.label.split(',')[0]}</span>
                <span className="detect-result-confidence">
                  {Math.round(result.confidence * 100)}% confidence · Launching analysis…
                </span>
              </div>
            </div>
          )}

          {/* ── Error badge + Analyze Anyway ── */}
          {step === STEP.ERROR && (
            <div className="detect-error-badge animate-fade-in">
              <span>⚠️</span>
              <div className="detect-error-body">
                <div className="detect-error-title">Food not detected</div>
                <div className="detect-error-msg">{errorMsg}</div>
                {topRawLabel && (
                  <button className="analyze-anyway-btn" onClick={analyzeAnyway} id="analyze-anyway-btn">
                    🔬 Analyze &quot;{topRawLabel}&quot; anyway →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── Action buttons ── */}
          <div className="upload-actions">
            {!isProcessing && step !== STEP.RESULT && (
              <button className="upload-analyze-btn" onClick={analyze}
                id="analyze-image-btn" disabled={isProcessing}>
                🔬 Analyze Food
              </button>
            )}
            {isProcessing && (
              <div className="upload-processing-row">
                <div className="upload-spinner" />
                <span className="upload-processing-label">Gemini is analyzing your image...</span>
              </div>
            )}
            <button className="upload-reset-btn" onClick={reset} id="upload-reset-btn">
              ✕ Clear
            </button>
          </div>

        </div>
      )}
    </div>
  );
}
