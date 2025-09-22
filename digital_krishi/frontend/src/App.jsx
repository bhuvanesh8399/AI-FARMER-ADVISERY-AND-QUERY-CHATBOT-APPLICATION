import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import ChatInterface from "./components/ChatInterface";
import Dashboard from "./components/Dashboard";
import DiagnoseModal from "./components/DiagnoseModal";
import ToastsProvider from "./components/Toasts";
import "./index.css";

function AppShell(){
  const [theme,setTheme] = useState("light");
  useEffect(()=>{ document.documentElement.setAttribute("data-theme", theme==="dark"?"dark":"light") },[theme]);

  const [diagnoseOpen,setDiagnoseOpen] = useState(false);

  return (
    <ToastsProvider>
      <Header onOpenDiagnose={()=>setDiagnoseOpen(true)} theme={theme} setTheme={setTheme} />
      <main className="container">
        <Routes>
          <Route path="/" element={<ChatInterface />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </main>

      <DiagnoseModal show={diagnoseOpen} onClose={()=>setDiagnoseOpen(false)} />
      <footer style={{textAlign:"center",padding:12,color:"var(--muted)"}}>© Digital Krishi Sahayak</footer>
    </ToastsProvider>
  );
}

export default function App(){
  return (
    <Router>
      <AppShell />
    </Router>
  );
}
