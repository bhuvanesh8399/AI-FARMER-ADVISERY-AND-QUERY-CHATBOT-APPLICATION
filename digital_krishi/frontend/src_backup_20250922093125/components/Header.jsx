import React from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';

function Header({ darkMode, setDarkMode, language, setLanguage, onDiagnose }) {
  return (
    <header className="header" role="banner">
      <div className="logo">🌿 Digital Krishi Sahayak</div>
      <nav role="navigation">
        <Link to="/">{language === 'en' ? 'Ask' : 'ചോദിക്കുക'}</Link>
        <Link to="/dashboard">{language === 'en' ? 'Dashboard' : 'ഡാഷ്ബോർഡ്'}</Link>
        <button onClick={onDiagnose} aria-label={language === 'en' ? 'Diagnose disease' : 'രോഗം പരിശോധിക്കുക'}>
          {language === 'en' ? 'Diagnose' : 'രോഗ നിർണയം'}
        </button>
      </nav>
      <div className="header-actions">
        <button
          onClick={() => setLanguage(prev => (prev === 'en' ? 'ml' : 'en'))}
          aria-label={language === 'en' ? 'Switch to Malayalam' : 'Switch to English'}
        >
          {language === 'en' ? 'ML' : 'EN'}
        </button>
        <button
          onClick={() => setDarkMode(!darkMode)}
          aria-label={darkMode ? (language === 'en' ? 'Switch to light mode' : 'ലൈറ്റ് മോഡിലേക്ക് മാറ്റുക') : (language === 'en' ? 'Switch to dark mode' : 'ഡാർക്ക് മോഡിലേക്ക് മാറ്റുക')}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
      </div>
    </header>
  );
}

Header.propTypes = {
  darkMode: PropTypes.bool.isRequired,
  setDarkMode: PropTypes.func.isRequired,
  language: PropTypes.string.isRequired,
  setLanguage: PropTypes.func.isRequired,
  onDiagnose: PropTypes.func.isRequired,
};

export default Header;
