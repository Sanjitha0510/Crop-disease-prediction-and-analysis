import React, { useEffect, useState } from 'react';
import axios from 'axios';

// Utility to check if the device is mobile
const isMobileScreen = () => {
    return window.innerWidth <= 768; // Adjust the width threshold if necessary
  };

function Report({ disease, language, pdfId, pdfSrc, setPdfSrc, audioSrc, setAudioSrc }) {
  const [loadingAudio, setLoadingAudio] = useState(false);

  // Reset function
  const resetMediaSources = () => {
    setPdfSrc(null);
    setAudioSrc(null);
  };

  useEffect(() => {
    const fetchPdf = async () => {
      try {
        // Fetch the PDF data as a Blob
        const response = await axios.get(`http://localhost:5038/getPdf/${pdfId}`, {
          responseType: 'blob',
        });
        const blob = response.data;
        const objectUrl = URL.createObjectURL(blob);

        // Handle different behavior based on device type
        if (isMobileScreen()) {
          // For mobile devices, force download the PDF
          const link = document.createElement('a');
          link.href = objectUrl;
          link.setAttribute('download', 'document.pdf');
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } else {
          // For desktop, set the PDF source to display inline in an iframe
          console.log("PDF URL:", objectUrl);
          setPdfSrc(objectUrl);
        }
      } catch (error) {
        console.error('Error fetching PDF:', error);
      }
    };

    // Fetch the PDF only if a valid PDF ID is provided
    if (pdfId) {
      fetchPdf();
    }
  }, [pdfId, setPdfSrc]);

  const fetchAudio = async () => {
    setLoadingAudio(true);
    try {
      // Fetch the audio data as a Blob
      const response = await axios.get(
        `http://localhost:5038/generateAudio/${pdfId}?language=${language}`,
        {
          responseType: 'blob',
        }
      );
      const blob = response.data;
      const objectUrl = URL.createObjectURL(blob);
      setAudioSrc(objectUrl);
    } catch (error) {
      console.error('Error fetching audio:', error);
    } finally {
      setLoadingAudio(false);
    }
  };

  return (
    <div className="report-container">
      <div id="report">
        {/* Only show iframe on non-mobile devices */}
        {!isMobileScreen() && pdfSrc && (
          <>
            <iframe
              src={pdfSrc}
              title="Management Plan Preview"
              width="100%"
              height="600px"
              frameBorder="0"
              allowFullScreen
            ></iframe>

            <div className="audio-section">
              {!audioSrc && (
                <button
                  onClick={fetchAudio}
                  disabled={loadingAudio}
                  className="btn btn-success"
                >
                  {loadingAudio ? 'Loading Audio...' : `Load Audio`}
                </button>
              )}
              {audioSrc && (
                <audio controls>
                  <source src={audioSrc} type="audio/mp3" />
                  Your browser does not support the audio element.
                </audio>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Report;
