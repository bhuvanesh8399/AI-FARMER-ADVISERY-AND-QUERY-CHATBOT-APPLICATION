import React from "react";

/**
 * Header.jsx
 * - simple, accessible header with theme toggle and Diagnose button
 * - props: onOpenDiagnose(theme, setTheme)
 */
export default function Header({ onOpenDiagnose, theme, setTheme }) {
  return (
    <header className="header" role="banner" aria-label="Main header">
      <div className="brand" onClick={() => (window.location.href = "/")} role="button" tabIndex={0}>
        <div style={{ fontSize: 22 }}>🌾</div>
        <div>
          <div className="title">Digital Krishi Sahayak</div>
          <div style={{ fontSize: 12, opacity: 0.95 }}>Kerala Agri Assistant</div>
        </div>
      </div>

      <nav className="actions" aria-label="Main navigation">
        <a href="/" style={{ color: "inherit", textDecoration: "none", marginRight: 10 }}>Ask</a>
        <a href="/dashboard" style={{ color: "inherit", textDecoration: "none", marginRight: 10 }}>Insights</a>

        <button
          onClick={onOpenDiagnose}
          className="icon-btn"
          aria-label="Open diagnose modal"
          title="Diagnose crop from image"
        >
          🩺
        </button>

        <button
          className="icon-btn"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label="Toggle theme"
          title="Toggle theme"
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </nav>
    </header>
  );
}
