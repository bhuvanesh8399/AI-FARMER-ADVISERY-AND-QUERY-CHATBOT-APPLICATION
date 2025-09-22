import React, { useState, useRef, useEffect, useContext } from 'react';
import { ToastContext } from './Toasts';
import PropTypes from 'prop-types';

function DiagnoseModal({ show, onClose, language }) {
  const [dragOver, setDragOver] = useState(false);
  const [imageSrc, setImageSrc] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const toastContext = useContext(ToastContext);

  useEffect(() => {
    // Clean up camera on close
    if (!show && stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [show, stream]);

  if (!show) return null;

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const src = URL.createObjectURL(file);
      setImageSrc(src);
      toastContext.addToast('success', language === 'en' ? 'Image uploaded for diagnosis.' : 'ചിത്രം അപ്‌ലോഡ് ചെയ്തു.');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const src = URL.createObjectURL(file);
      setImageSrc(src);
      toastContext.addToast('success', language === 'en' ? 'Image uploaded for diagnosis.' : 'ചിത്രം അപ്‌ലോഡ് ചെയ്തു.');
    }
  };

  const startCamera = async () => {
    if (!stream) {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: true });
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      } catch (err) {
        toastContext.addToast('error', language === 'en' ? 'Camera access denied.' : 'കാമറ എത്താചിയില്ല.');
      }
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const width = videoRef.current.videoWidth;
      const height = videoRef.current.videoHeight;
      const canvas = canvasRef.current;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0);
      const src = canvas.toDataURL('image/png');
      setImageSrc(src);
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
      toastContext.addToast('success', language === 'en' ? 'Photo captured for diagnosis.' : 'ഫോട്ടോ ഗ്രാബ് ചെയ്തു.');
    }
  };

  const generateReport = () => {
    const disease = language === 'en' ? 'Leaf Rust' : 'ഇലയുടെ പൊന്മണം';
    const details = language === 'en' ? 'Spots on leaves. Recommend fungicide.' : 'ഇലകളിലെ പാടുകൾ. പ്രതിവൃത്തി മരുന്ന് ശുപാർശ ചെയ്യുന്നു.';
    const content = `Diagnosis: ${disease}\\nDetails: ${details}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const link = document.createElement('a');
    link.download = 'diagnosis_report.txt';
    link.href = URL.createObjectURL(blob);
    link.click();
    toastContext.addToast('success', language === 'en' ? 'Report downloaded.' : 'റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്തു.');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{language === 'en' ? 'Diagnose Plant Disease' : 'സസ്യ രോഗ പരിശോധന'}</h2>
        {!imageSrc && (
          <>
            <div
              className={`drag-drop-area ${dragOver ? 'dragover' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              {language === 'en' ? 'Drag and drop an image here' : 'ഇവിടെ ഒരു ചിത്രം ഇടുക'}
            </div>
            <input type="file" accept="image/*" onChange={handleFileChange}
                   aria-label={language === 'en' ? 'Upload plant image' : 'സസ്യ ചിത്രം അപ്‌ലോഡ് ചെയ്യുക'} />
            <div className="buttons">
              <button onClick={startCamera}>{language === 'en' ? 'Start Camera' : 'കാമറ ആരംഭിക്കുക'}</button>
            </div>
            {stream && (
              <div>
                <video ref={videoRef} autoPlay style={{ maxWidth: '100%' }} />
                <div className="buttons">
                  <button onClick={capturePhoto}>{language === 'en' ? 'Capture' : 'ക്ലിക്ക്'}</button>
                </div>
              </div>
            )}
          </>
        )}
        {imageSrc && (
          <div style={{ position: 'relative' }}>
            <img src={imageSrc} alt="Plant for diagnosis" style={{ maxWidth: '100%' }} />
            {/* Example marker */}
            <div
              style={{
                position: 'absolute',
                top: '40%',
                left: '40%',
                width: '50px',
                height: '50px',
                backgroundColor: 'rgba(255,0,0,0.5)',
                borderRadius: '50%'
              }}
            ></div>
            <div className="buttons">
              <button onClick={generateReport}>{language === 'en' ? 'Download Report' : 'റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യുക'}</button>
            </div>
          </div>
        )}
        <button onClick={onClose} className="buttons">
          {language === 'en' ? 'Close' : 'അടയ്ക്കുക'}
        </button>
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>
    </div>
  );
}

DiagnoseModal.propTypes = {
  show: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  language: PropTypes.string.isRequired,
};

export default DiagnoseModal;
