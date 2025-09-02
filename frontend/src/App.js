import React, { useState, useRef } from 'react';
import Home from './home';
import Report from './report';
import Upload from './upload';
import './App.css';

function App() {
  const [language, setSelectedLanguage] = useState('English');
  const [imageId, setImageId] = useState(null);
  const [disease, setDisease] = useState(null);
  const [message, setMessage] = useState('');
  const [pdfId, setPdfPath] = useState(null);
  const [pdfSrc, setPdfSrc] = useState(null);
  const [audioSrc, setAudioSrc] = useState(null);
  const uploadRef = useRef(null);

  // Reset function to clear PDF and audio sources
  const resetMediaSources = () => {
    setPdfSrc(null);
    setAudioSrc(null);
  };

  const handleLanguageSelect = (language) => {
    setSelectedLanguage(language);
    uploadRef.current.scrollIntoView({ behavior: 'smooth' });
  };

  const handleImageUpload = (id, disease, pdfId) => {
    setImageId(id);
    setDisease(disease);
    setPdfPath(pdfId);
  };

  const handleMessageUpdate = (msg) => {
    setMessage(msg); // Function to update message state
  };

  return (
    <div className="App d-flex flex-column justify-content-center w-100">
      <Home onLanguageSelect={handleLanguageSelect} />
      <div ref={uploadRef}>
        <Upload
          language={language}
          onImageUpload={handleImageUpload}
          onMessageUpdate={handleMessageUpdate} 
          resetMediaSources={resetMediaSources} // Pass reset function to Upload
        />
      </div>

      <Report
        disease={disease}
        language={language}
        pdfId={pdfId}
        pdfSrc={pdfSrc} // Pass pdfSrc to Report
        audioSrc={audioSrc} // Pass audioSrc to Report
        setPdfSrc={setPdfSrc} // Pass state setter
        setAudioSrc={setAudioSrc} // Pass state setter
      />
    </div>
  );
}

export default App;
