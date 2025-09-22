import React, { useState } from 'react';
import PropTypes from 'prop-types';

function AudioRecorder({ setInput, language }) {
  const [recording, setRecording] = useState(false);

  const handleRecord = () => {
    if (!recording) {
      setRecording(true);
      // Simulate recording and speech-to-text
      setTimeout(() => {
        setRecording(false);
        const spokenText = language === 'en' ? 'This is a voice query.' : 'ഇത് ഒരു വോയ്സ് ചോദ്യം ആണ്.';
        setInput(spokenText);
      }, 3000);
    }
  };

  return (
    <button
      onClick={handleRecord}
      className="audio-recorder"
      aria-label={language === 'en' ? 'Record voice input' : 'വോയ്സ് ഇൻപുട്ട് റെക്കോർഡ് ചെയ്യുക'}
    >
      {recording ? (language === 'en' ? 'Recording...' : 'റെക്കോർഡ് ചെയ്യുന്നു...') : '🎤'}
    </button>
  );
}

AudioRecorder.propTypes = {
  setInput: PropTypes.func.isRequired,
  language: PropTypes.string.isRequired,
};

export default AudioRecorder;
