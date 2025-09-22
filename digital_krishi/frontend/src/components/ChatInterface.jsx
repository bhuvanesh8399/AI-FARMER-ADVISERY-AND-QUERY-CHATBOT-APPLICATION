import React, { useEffect, useRef, useState, lazy, Suspense } from "react";
import { useToast } from "./Toasts";
import AudioRecorder from "./AudioRecorder";

const API_BASE = "/api"; // change to full URL if not using Vite proxy

export default function ChatInterface() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight + 50;
  }, [messages]);

  const push = (m) => setMessages((p) => [...p, m]);

  const replaceLastAssistant = (m) =>
    setMessages((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i >= 0; i--) {
        if (copy[i].role === "assistant") {
          copy[i] = { ...copy[i], ...m };
          return copy;
        }
      }
      copy.push({ role: "assistant", ...m });
      return copy;
    });

  const send = async (overrideText = null) => {
    const text = (overrideText ?? input ?? "").trim();
    if (!text) { toast.add("error", "Type a question"); return; }
    if (loading) { console.warn("busy"); return; }

    setLoading(true); setInput("");
    push({ role: "user", text });
    push({ role: "assistant", text: "Thinking...", meta: { typing: true } });

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 120000);

      const res = await fetch(`${API_BASE}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        const txt = await res.text().catch(() => "<no body>");
        replaceLastAssistant({ text: `Error ${res.status}: ${txt}` });
        toast.add("error", "Server error");
        return;
      }

      // streaming support
      if (res.body && res.body.getReader) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let done = false;
        let acc = "";
        while (!done) {
          const { value, done: d } = await reader.read();
          done = d;
          if (value) {
            acc += decoder.decode(value, { stream: !done });
            replaceLastAssistant({ text: acc });
          }
        }
        // try parse JSON
        try {
          const parsed = JSON.parse(acc);
          replaceLastAssistant({ text: parsed.answer ?? parsed.text ?? acc, sources: parsed.sources ?? [] });
        } catch {
          replaceLastAssistant({ text: acc });
        }
      } else {
        const json = await res.json();
        replaceLastAssistant({ text: json.answer ?? json.text ?? "No answer", sources: json.sources ?? [] });
      }

      toast.add("success", "Answer received");
    } catch (err) {
      console.error("send err", err);
      if (err.name === "AbortError") replaceLastAssistant({ text: "Request timed out." });
      else replaceLastAssistant({ text: `Error: ${err.message}` });
      toast.add("error", err.message || "Network error");
    } finally {
      setLoading(false);
    }
  };

  // handle audio transcribed blob -> upload flow (example)
  const onAudioReady = async (blob) => {
    try {
      toast.add("info", "Uploading audio for transcription...");
      const fd = new FormData();
      fd.append("file", blob, "recording.webm");
      const res = await fetch("/speech-to-text", { method: "POST", body: fd });
      if (!res.ok) throw new Error(`STT ${res.status}`);
      const json = await res.json();
      const text = json.text ?? json.transcript ?? "";
      setInput(text);
      toast.add("success", "Transcription ready");
    } catch (err) {
      console.error("stt upload", err);
      toast.add("error", "Transcription failed");
    }
  };

  return (
    <section className="chat-shell container" aria-label="Chat interface">
      <div className="chat-main">
        <div className="chat-left" ref={messagesRef} role="log" aria-live="polite" tabIndex={0}>
          {messages.length === 0 && <div style={{ opacity: 0.75 }}>Ask the assistant — try examples on the right.</div>}
          {messages.map((m, i) => (
            <div key={i} className={`message ${m.role === "user" ? "user" : "bot"}`}>
              <div className="bubble">
                <div>{m.text}</div>
                {m.sources && m.sources.length > 0 && (
                  <div style={{ marginTop: 8, fontSize: 12, color: "var(--muted)" }}>
                    Sources: {m.sources.map((s) => s.source || s).join(" • ")}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <aside className="chat-right">
          <div className="card">
            <div style={{ fontWeight: 700 }}>Examples</div>
            <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
              {["When should I plant rice in Kerala?", "Which rice varieties are best for coastal Kerala?", "IPM for rice"].map((ex, idx) => (
                <button key={idx} className="btn" onClick={() => setInput(ex)}>{ex}</button>
              ))}
            </div>
          </div>

          <div className="card">
            <div style={{ fontWeight: 700 }}>Voice / Upload</div>
            <div style={{ marginTop: 8 }}>
              <AudioRecorder onTranscribed={onAudioReady} />
              <div style={{ marginTop: 8 }}>
                <label style={{ display: "block", fontSize: 13 }}>Upload image</label>
                <input type="file" accept="image/*" onChange={(e) => {
                  const f = e.target.files && e.target.files[0];
                  if (f) {
                    // quick client-side preview -> open diagnose modal? For now: push an upload message
                    push({ role: "system", text: `Image ready: ${f.name}` });
                  }
                }} />
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="composer container">
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <textarea
            className="composer-input"
            aria-label="Message input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="Type your question..."
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button className="btn primary" onClick={() => send()} disabled={loading}>{loading ? "Asking..." : "Ask"}</button>
            <button className="btn" onClick={() => {
              const lastUser = [...messages].reverse().find((m) => m.role === "user");
              if (lastUser) send(lastUser.text); else toast.add("error", "No user message to regenerate");
            }}>Regenerate</button>
          </div>
        </div>
      </div>
    </section>
  );
}
