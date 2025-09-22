import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import ChatInterface from './components/ChatInterface';
import DiagnoseModal from './components/DiagnoseModal';
import Dashboard from './components/Dashboard';

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState('en');
  const [showDiagnose, setShowDiagnose] = useState(false);

  return (
    <div className={darkMode ? 'dark' : ''}>
      <Router>
        <Header
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          language={language}
          setLanguage={setLanguage}
          onDiagnose={() => setShowDiagnose(true)}
        />
        <Routes>
          <Route path="/" element={<ChatInterface language={language} />} />
          <Route path="/dashboard" element={<Dashboard language={language} />} />
        </Routes>
        <Footer />
        <DiagnoseModal
          show={showDiagnose}
          onClose={() => setShowDiagnose(false)}
          language={language}
        />
      </Router>
    </div>
  );
}

export default App;
