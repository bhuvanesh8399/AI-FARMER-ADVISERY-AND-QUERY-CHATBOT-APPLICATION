import React, { useEffect, useRef, useState } from "react";
import { useToast } from "./Toasts";

/**
 * AudioRecorder.jsx
 * - simple recorder with waveform (canvas) and MediaRecorder
 * - callback onTranscribed is called with Blob when recording stops
 */

export default function AudioRecorder({ onTranscribed = null }) {
  const [recording, setRecording] = useState(false);
  const mediaRef = useRef(null);
  const audioCtxRef = useRef(null);
  const sourceRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);
  const dataChunksRef = useRef([]);
  const canvasRef = useRef(null);
  const toast = useToast();

  useEffect(() => () => stopAll(), []);

  const draw = () => {
    if (!analyserRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const bufferLength = analyserRef.current.fftSize;
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteTimeDomainData(dataArray);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fbfff8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#2f7a4a";
    ctx.beginPath();
    const sliceWidth = canvas.width / dataArray.length;
    let x = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const v = dataArray[i] / 128.0;
      const y = v * (canvas.height / 2);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      x += sliceWidth;
    }
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
    rafRef.current = requestAnimationFrame(draw);
  };

  const stopAll = () => {
    try { if (mediaRef.current && mediaRef.current.state !== "inactive") mediaRef.current.stop(); } catch {}
    try { if (sourceRef.current) sourceRef.current.disconnect(); } catch {}
    try { if (analyserRef.current) analyserRef.current.disconnect(); } catch {}
    try { if (audioCtxRef.current) audioCtxRef.current.close(); } catch {}
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setRecording(false);
  };

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRef.current = mr;
      dataChunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data && e.data.size) dataChunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(dataChunksRef.current, { type: "audio/webm" });
        toast.add("success", "Recording ready");
        if (onTranscribed) onTranscribed(blob);
        dataChunksRef.current = [];
      };

      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      sourceRef.current = audioCtxRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioCtxRef.current.createAnalyser();
      analyserRef.current.fftSize = 2048;
      sourceRef.current.connect(analyserRef.current);

      if (canvasRef.current) {
        canvasRef.current.width = canvasRef.current.clientWidth;
        canvasRef.current.height = 60;
      }

      mr.start();
      setRecording(true);
      draw();
    } catch (err) {
      console.error("rec start", err);
      toast.add("error", "Could not start recording (check mic permissions)");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <canvas ref={canvasRef} className="wave-canvas" aria-hidden="true" />
      <div style={{ display: "flex", gap: 8 }}>
        {!recording
          ? <button className="btn" onClick={start}>🎤 Record</button>
          : <button className="btn" onClick={() => { if (mediaRef.current) mediaRef.current.stop(); stopAll(); }}>⏹ Stop</button>}
      </div>
    </div>
  );
}
