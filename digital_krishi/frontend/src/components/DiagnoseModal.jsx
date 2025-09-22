import React, { useEffect, useRef, useState } from "react";
import jsPDF from "jspdf";

/**
 * DiagnoseModal.jsx
 * - Upload image, simulate detection, show boxes, download PDF
 * - Includes a simple drawing annotation canvas (basic)
 */

export default function DiagnoseModal({ show, onClose }) {
  const [preview, setPreview] = useState(null);
  const [boxes, setBoxes] = useState([]);
  const fileRef = useRef(null);
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [annotations, setAnnotations] = useState([]);

  useEffect(() => { if (!show) { setPreview(null); setBoxes([]); setAnnotations([]); } }, [show]);

  if (!show) return null;

  const onFile = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    setPreview(URL.createObjectURL(f));
  };

  const analyze = () => {
    if (!preview) return;
    // demo detection: centered box
    setBoxes([{ xPct: 40, yPct: 35, wPct: 20, hPct: 25, label: "Blast", prob: 0.82 }]);
  };

  const downloadPdf = async () => {
    if (!preview) return;
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      doc.setFontSize(16);
      doc.text("Diagnosis Report", 40, 60);
      doc.setFontSize(12);
      doc.text(`Findings: ${boxes.length ? boxes.map((b) => `${b.label} ${Math.round(b.prob * 100)}%`).join(", ") : "None"}`, 40, 90);
      const res = await fetch(preview);
      const blob = await res.blob();
      const dataUrl = await new Promise((resolv) => {
        const fr = new FileReader();
        fr.onload = () => resolv(fr.result);
        fr.readAsDataURL(blob);
      });
      const img = new Image();
      const imgLoad = new Promise((resolv) => { img.onload = () => resolv({ w: img.width, h: img.height }); img.src = dataUrl; });
      const props = await imgLoad;
      const pageWidth = doc.internal.pageSize.getWidth();
      const maxImageWidth = pageWidth - 80;
      const scale = Math.min(1, maxImageWidth / props.w);
      const imgWidth = props.w * scale;
      const imgHeight = props.h * scale;
      doc.addImage(dataUrl, "JPEG", 40, 110, imgWidth, imgHeight);
      doc.save("diagnosis_report.pdf");
    } catch (err) {
      console.error("pdf err", err);
      alert("Failed to create PDF: " + (err.message || err));
    }
  };

  // basic drawing on canvas overlay (not production grade)
  const onCanvasDown = (e) => {
    if (!canvasRef.current) return;
    setIsDrawing(true);
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    setAnnotations((a) => [...a, { path: [{ x, y }] }]);
  };
  const onCanvasMove = (e) => {
    if (!isDrawing || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    setAnnotations((a) => {
      const copy = [...a];
      const last = copy[copy.length - 1];
      last.path.push({ x, y });
      return copy;
    });
  };
  const onCanvasUp = () => setIsDrawing(false);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Diagnose Disease</h2>

        {!preview ? (
          <>
            <div className="drop-area">Drag & drop or upload an image</div>
            <input ref={fileRef} type="file" accept="image/*" onChange={onFile} aria-label="Upload image" />
          </>
        ) : (
          <div style={{ position: "relative" }}>
            <img src={preview} alt="preview" style={{ maxWidth: "100%", borderRadius: 8 }} />
            <canvas
              ref={canvasRef}
              width={800}
              height={400}
              style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%" }}
              onMouseDown={onCanvasDown}
              onMouseMove={onCanvasMove}
              onMouseUp={onCanvasUp}
            />
            {boxes.map((b, i) => (
              <div key={i} style={{
                position: "absolute", border: "2px solid rgba(165,124,79,0.95)",
                left: `${b.xPct}%`, top: `${b.yPct}%`, width: `${b.wPct}%`, height: `${b.hPct}%`
              }}>
                <div style={{ background: "rgba(165,124,79,0.9)", color: "#fff", padding: "2px 6px", fontSize: 12 }}>
                  {b.label} {Math.round(b.prob * 100)}%
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button className="btn primary" onClick={analyze}>Analyze</button>
          <button className="btn" onClick={downloadPdf} disabled={!preview}>Download Report</button>
          <button className="btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
