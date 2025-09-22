import React, { useState, useRef, useContext } from 'react';
import { ToastContext } from './Toasts';
import AudioRecorder from './AudioRecorder';
import PropTypes from 'prop-types';

function ChatInterface({ language }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [answer, setAnswer] = useState('');
  const inputRef = useRef(null);
  const toastContext = useContext(ToastContext);

  const dummyAnswers = {
    en: [
      "This is an AI-generated response to your question.",
      "The crop should be watered regularly."
    ],
    ml: [
      "ഈ നിങ്ങളുടെ ചോദ്യംക്കുള്ള AI-Generated മറുപടിയാണ്.",
      "സസ്യം വ്യത്യസ്തമായ രീതിയിൽ വെള്ളം കൊടുക്കണം."
    ]
  };

  const simulateAnswer = (question) => {
    const answerText = dummyAnswers[language][Math.floor(Math.random() * dummyAnswers[language].length)];
    setIsStreaming(true);
    setAnswer('');
    let index = 0;
    const interval = setInterval(() => {
      setAnswer(prev => prev + answerText[index]);
      index++;
      if (index === answerText.length) {
        clearInterval(interval);
        setIsStreaming(false);
        setMessages(prev => [...prev, { sender: 'bot', text: answerText, sources: ['https://example.com/source1', 'https://example.com/source2'] }]);
      }
    }, 50);
  };

  const handleSend = () => {
    const text = input.trim();
    if (!text) {
      toastContext.addToast('error', language === 'en' ? 'Please enter a question.' : 'ദയവായി ഒരു ചോദ്യം ചേർക്കുക.');
      return;
    }
    setMessages(prev => [...prev, { sender: 'user', text }]);
    setInput('');
    toastContext.addToast('success', language === 'en' ? 'Question sent.' : 'ചോദ്യം അയച്ചു.');
    simulateAnswer(text);
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find(m => m.sender === 'user');
    if (lastUser) {
      simulateAnswer(lastUser.text);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className="chat-container">
      <div className="messages" aria-live="polite">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.sender}`}>
            <div className="bubble">
              {msg.text}
              {msg.sender === 'bot' && (
                <>
                  <div className="sources">
                    <em>{language === 'en' ? 'Sources:' : 'മൂലങ്ങൾ:'}</em>
                    <ul>
                      {msg.sources.map((src, i) => (
                        <li key={i}>
                          <a href={src} target="_blank" rel="noopener noreferrer">{src}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button onClick={handleRegenerate} className="regenerate">
                    {language === 'en' ? 'Regenerate' : 'പുനഃസൃഷ്ടിക്കുക'}
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {isStreaming && (
          <div className="message bot">
            <div className="bubble">{answer}</div>
          </div>
        )}
      </div>
      <div className="input-bar">
        <input
          type="text"
          placeholder={language === 'en' ? 'Ask a question...' : 'ഒരു ചോദ്യം ചോദിക്കുക...'}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          ref={inputRef}
          aria-label={language === 'en' ? 'Question input' : 'ചോദ്യം ഇൻപുട്ട്'}
        />
        <button onClick={handleSend} aria-label={language === 'en' ? 'Send question' : 'ചോദ്യം അയയ്‌ക്കുക'}>
          {language === 'en' ? 'Send' : 'അയയ്‌ക്കുക'}
        </button>
        <AudioRecorder setInput={setInput} language={language} />
      </div>
    </div>
  );
}

ChatInterface.propTypes = {
  language: PropTypes.string.isRequired,
};

export default ChatInterface;
