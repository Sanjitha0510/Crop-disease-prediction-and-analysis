import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

function Upload({ language, onImageUpload, onMessageUpdate, resetMediaSources }) {
  const [cropName, setCropName] = useState('');
  const [diseaseDescription, setDiseaseDescription] = useState('');
  const [uploadedImageId, setUploadedImageId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [inputMethod, setInputMethod] = useState('file');
  const [previewImage, setPreviewImage] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploadButtonEnabled, setUploadButtonEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const [photoCaptured, setPhotoCaptured] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);
  const recognitionRef = useRef(null);


  const [texts, setTexts] = useState({
    uploadHeading: 'Upload Details',
    importText: 'Drag & Drop an image to import it',
    photoDevice: 'IMPORT FROM DEVICE',
    photoCamera: 'CAPTURE PHOTO',
    recaptureText: 'RECAPTURE PHOTO',
    orText: 'OR',
    cropNameLabel: 'Crop Name',
    diseaseDescriptionLabel: 'Disease Description',
    cropNamePlaceholder: 'Enter name of the crop',
    diseaseDescriptionPlaceholder: 'Provide description about the crop disease in detail',
    generateReport: 'Generate Report',
    goback: 'Go Back',
    language_code : 'en-US',
  });

  useEffect(() => {
    // Detect if the device is mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    // Enable the button if either an image is uploaded or cropName & diseaseDescription are filled
    if (selectedImage || (cropName.trim() && diseaseDescription.trim())) {
      setUploadButtonEnabled(true);
    } else {
      setUploadButtonEnabled(false);
    }
  }, [selectedImage, cropName, diseaseDescription]);
  

  useEffect(() => {
    // Set language-based texts
    if (language === 'தமிழ்') {
      setTexts({
        uploadHeading: 'விவரங்களை பதிவேற்றவும்',
        importText: 'படத்தை பதிவேற்றவும்',
        photoDevice: 'தொலைபேசியிலிருந்து பதிவேற்றவும்',
        photoCamera: 'கேமரா மூலம் புகைப்படம் எடுக்கவும்',
        recaptureText: 'புகைப்படத்தை மீண்டும் எடுக்கவும்',
        orText: 'அல்லது',
        cropNameLabel: 'பயிர் பெயர்',
        cropNamePlaceholder: 'பயிர் பெயரை உள்ளிடவும்',
        diseaseDescriptionLabel: 'நோய் விளக்கம்',
        diseaseDescriptionPlaceholder: 'பயிர் நோய் பற்றி விரிவாக விளக்கவும்',
        generateReport: 'அறிக்கையை உருவாக்கவும்',
        goback: 'திரும்பி போ',
        language_code: 'ta-IN',
      });
    } else if (language === 'English') {
      setTexts({
        uploadHeading: 'Upload Details',
        importText: 'Drag & Drop an image to import it',
        photoDevice: 'IMPORT FROM DEVICE',
        photoCamera: 'CAPTURE PHOTO',
        recaptureText: 'RECAPTURE PHOTO',
        orText: 'OR',
        cropNameLabel: 'Crop Name',
        cropNamePlaceholder: 'Enter name of the crop',
        diseaseDescriptionLabel: 'Disease Description',
        diseaseDescriptionPlaceholder: 'Provide description about the crop disease in detail',
        generateReport: 'Generate Report',
        goback: 'Go Back',
        language_code: 'en-US',
      });
    }
    else if (language === 'हिंदी') {
        setTexts({
            uploadHeading: 'विवरण अपलोड करें',
            importText: 'छवि अपलोड करें',
            photoDevice: 'फ़ोन से छवि अपलोड करें',
            photoCamera: 'कैमरे से फोटो लें',
            recaptureText: 'पुनःप्राप्त फ़ोटो',
            orText: 'या',
            cropNameLabel: 'फसल का नाम',
            cropNamePlaceholder: 'फसल का नाम दर्ज करें',
            diseaseDescriptionLabel: 'रोग विवरण',
            diseaseDescriptionPlaceholder: 'फसल रोग के बारे में विस्तार से बताएं',
            generateReport: 'रिपोर्ट तैयार करें',
            goback : 'वापस जाओ', 
            language_code: 'hi-IN',
        })
    }
    else if (language === 'മലയാളം') {
        setTexts({
            uploadHeading: 'അപ്ലോഡ് വിശദാംശങ്ങൾ',
            importText: 'ചിത്രം ഇറക്കുമതി ചെയ്യാൻ ഡ്രാഗ് & ഡ്രോപ്പ് ചെയ്യുക',
            photoDevice: 'ഉപകരണത്തിൽ നിന്ന് ഇറക്കുമതി ചെയ്യുക',
            photoCamera: 'ഫോട്ടോ പകർത്തുക',
            recaptureText: 'റിക്യാപ്ചർ ഫോട്ടോ',
            orText: 'അല്ലെങ്കിൽ',
            cropNameLabel: 'വിളയുടെ പേര്',
            cropNamePlaceholder: 'വിളയുടെ പേര് നൽകുക',
            diseaseDescriptionLabel: 'രോഗത്തിന്റെ വിവരണം',
            diseaseDescriptionPlaceholder: 'വിള രോഗത്തെക്കുറിച്ച് വിശദമായ വിവരണം നൽകുക',
            generateReport: 'റിപ്പോർട്ട് സൃഷ്ടിക്കുക',
            goback : 'മടങ്ങിപ്പോവുക',
            language_code: 'ml-IN',
            
        });
    }
    else if (language === 'తెలుగు') {
        setTexts({
            uploadHeading: 'అప్‌లోడ్ వివరాలు',
            importText: 'దృశ్యాన్ని ఇంపోర్ట్ చేయడానికి డ్రాగ్ & డ్రాప్ చేయండి',
            photoDevice: 'పరికరం నుండి ఇంపోర్ట్ చేయండి',
            photoCamera: 'ఫోటో క్యాప్చర్ చేయండి',
            recaptureText: 'రికప్చర్ ఫోటో',
            orText: 'లేదా',
            cropNameLabel: 'పంట పేరు',
            cropNamePlaceholder: 'పంట పేరు నమోదు చేయండి',
            diseaseDescriptionLabel: 'వ్యాధి వివరణ',
            diseaseDescriptionPlaceholder: 'పంట వ్యాధి గురించి వివరంగా వివరణ ఇవ్వండి',
            generateReport: 'నివేదిక సృష్టించండి',
            goback : 'తిరిగి వెళ్ళు',
            language_code: 'te-IN',
        });
    }
    else if (language === 'ಕನ್ನಡ') {
        setTexts({
            uploadHeading: 'ಅಪ್ಲೋಡ್ ವಿವರಗಳು',
            importText: 'ಚಿತ್ರವನ್ನು ಆಮದು ಮಾಡಲು ಡ್ರ್ಯಾಗ್ ಮತ್ತು ಡ್ರಾಪ್ ಮಾಡಿ',
            photoDevice: 'ಸಾಧನದಿಂದ ಆಮದು ಮಾಡಿ',
            photoCamera: 'ಫೋಟೋ ಸೆರೆಹಿಡಿ',
            recaptureText: 'ರೀಕ್ಯಾಪ್ಚರ್ ಫೋಟೋ',
            orText: 'ಅಥವಾ',
            cropNameLabel: 'ಬೆಳೆ ಹೆಸರು',
            cropNamePlaceholder: 'ಬೆಳೆ ಹೆಸರನ್ನು ನಮೂದಿಸಿ',
            diseaseDescriptionLabel: 'ರೋಗ ವಿವರಣೆ',
            diseaseDescriptionPlaceholder: 'ಬೆಳೆಯ ರೋಗದ ವಿವರವನ್ನು ವಿಸ್ತಾರವಾಗಿ ಒದಗಿಸಿ',
            generateReport: 'ವರದಿಯನ್ನು ರಚಿಸಿ',
            goback : 'ಹಿಂತಿರುಗಿ',
            language_code: 'kn-IN',
        });
    }
  }, [language]);
  

  const handleFileUpload = () => {
    stopCamera();
    setInputMethod('file');
    setSelectedImage(null);
    setPreviewImage(null);
    setPhotoCaptured(false);
  };

  const handleCameraUpload = () => {
    setInputMethod('camera');
    setSelectedImage(null);
    setPreviewImage(null);
    setPhotoCaptured(false);
    if (!isMobile) {
      startCamera();
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      videoRef.current.play();
    } catch (error) {
      console.error('Error accessing the camera:', error);
      setMessage('Unable to access the camera');
    }
  };

  const stopCamera = () => {
    if (videoRef.current) {
      const stream = videoRef.current.srcObject;
      if (stream) {
        const tracks = stream.getTracks();
        tracks.forEach((track) => track.stop());
      }
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const imageUrl = canvas.toDataURL('image/jpeg');
    const file = dataURLToFile(imageUrl, 'captured.jpg');
    setSelectedImage(file);
    setPreviewImage(imageUrl);
    setUploadButtonEnabled(true);
    setPhotoCaptured(true);
    stopCamera(); // Stop the camera after capturing the photo
};


  const dataURLToFile = (dataURL, filename) => {
    const [header, data] = dataURL.split(',');
    const mime = header.match(/:(.*?);/)[1];
    const bin = atob(data);
    const array = [];
    for (let i = 0; i < bin.length; i++) {
      array.push(bin.charCodeAt(i));
    }
    return new File([new Uint8Array(array)], filename, { type: mime });
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(file);
      setPreviewImage(URL.createObjectURL(file));
      setUploadButtonEnabled(true);
      setPhotoCaptured(false);
    }
  };

  const handleCapture = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(file);
      setPreviewImage(URL.createObjectURL(file));
      setUploadButtonEnabled(true);
    }
  };

  const recapturePhoto = () => {
    setSelectedImage(null);
    setPreviewImage(null);
    setPhotoCaptured(false);
    startCamera();
  };

  async function getCurrentLocation() {
    return new Promise((resolve, reject) => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    resolve({ latitude, longitude });
                },
                (error) => {
                    reject(error);
                }
            );
        } else {
            reject(new Error("Geolocation is not supported by this browser."));
        }
    });
  }

  async function getLocality(latitude, longitude) {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
    const data = await response.json();
    return data.address.state_district || 'Unknown';
  }
  const handleSpeech = (inputType) => {
    if (!('webkitSpeechRecognition' in window)) {
      alert('Sorry, your browser does not support speech recognition.');
      return;
    }

    const SpeechRecognition = window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = texts.language_code;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const speechResult = event.results[0][0].transcript;
      if (inputType === 'cropName') {
        setCropName(speechResult);
      } else if (inputType === 'diseaseDescription') {
        setDiseaseDescription(speechResult);
      }
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error detected: ' + event.error);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleCropNameSpeech = () => handleSpeech('cropName');
  const handleDiseaseDescriptionSpeech = () => handleSpeech('diseaseDescription');

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate if image or required fields are provided
    if (!selectedImage && (!cropName || !diseaseDescription)) {
      setMessage('Please fill in the required fields or upload an image');
      return;
    }
    resetMediaSources();

    // Get current location coordinates
    let latitude, longitude, city;
    try {
        const location = await getCurrentLocation(); // Get latitude and longitude
        latitude = location.latitude;
        longitude = location.longitude;
        city = await getLocality(latitude, longitude); // Get city name using coordinates
    } catch (error) {
        console.error("Error fetching location or locality:", error);
        setMessage("Error fetching location. Please try again.");
        return;
    }

    const formData = new FormData();

    // Append data to FormData for image and/or text submission
    if (selectedImage) formData.append('image', selectedImage);
    if (cropName) formData.append('cropName', cropName);
    if (diseaseDescription) formData.append('diseaseDescription', diseaseDescription);
    console.log("FormData contents:");
    for (var pair of formData.entries()) {
      console.log(pair[0]+ ', ' + pair[1]);
    }
    formData.append('city', city);
    formData.append('latitude', latitude);  // Add latitude
    formData.append('longitude', longitude);  // Add longitude
    formData.append('language', language);

    setUploading(true);

    // Condition 1: Image and text are provided
    if (selectedImage && cropName && diseaseDescription) {
      try {
        const response = await axios.post('http://localhost:5038/uploadBoth', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        // Handle successful response
        setMessage(`Image and text information uploaded successfully! Image ID: ${response.data.imageId}`);
        setUploadedImageId(response.data.imageId);
        setSelectedImage(null);
        setUploadButtonEnabled(false);
        setPhotoCaptured(true);

        const prediction = response.data.disease;
        setMessage(`Prediction Result: ${JSON.stringify(prediction)}`);
        onMessageUpdate(`Prediction Result: ${JSON.stringify(prediction)}`);
        onImageUpload(response.data.imageId, prediction, response.data.pdfId);
      } catch (error) {
        console.error('Error uploading image and text:', error);
        setMessage('Error uploading image and text. Please check console for details.');
      } finally {
        setUploading(false);
      }

    // Condition 2: Image is provided without text
    } else if (selectedImage && (!cropName || !diseaseDescription)) {
      try {
        const response = await axios.post('http://localhost:5038/uploadImage', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        // Handle successful response
        setMessage(`Image uploaded successfully! Image ID: ${response.data.imageId}`);
        setUploadedImageId(response.data.imageId);
        setSelectedImage(null);
        setUploadButtonEnabled(false);
        setPhotoCaptured(true);

        const prediction = response.data.disease;
        setMessage(`Prediction Result: ${JSON.stringify(prediction)}`);
        onMessageUpdate(`Prediction Result: ${JSON.stringify(prediction)}`);
        onImageUpload(response.data.imageId, prediction, response.data.pdfId);
      } catch (error) {
        console.error('Error uploading image:', error);
        setMessage('Error uploading image. Please check console for details.');
      } finally {
        setUploading(false);
      }

    // Condition 3: Text-only submission
    } else if (!selectedImage && (cropName && diseaseDescription)) {
      try {
        const response = await axios.post('http://localhost:5038/uploadText', {
          cropName,
          diseaseDescription,
          language,
          city,
          latitude,  // Pass latitude in text submission
          longitude,  // Pass longitude in text submission
        }, {
          headers: { 'Content-Type': 'application/json' },
        });

        // Handle successful response
        setMessage('Crop Name and Disease Description uploaded successfully');
        setCropName('');
        setDiseaseDescription('');
        const pdfId = response.data.pdfId; 
        const disease = response.data.disease;

        // Call onImageUpload even for text submission
        onImageUpload(null, disease, pdfId); 
      } catch (error) {
        console.error('Error uploading text:', error);
        setMessage('Error uploading text details. Please check console for details.');
      } finally {
        setUploading(false);
      }
    }
  };

  return (
    <div className="upload-container w-100">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css"/>

      <h5 className="mb-4 text-uppercase">{texts.uploadHeading}</h5>

      <div className="d-flex justify-content-left mb-4">
        {inputMethod === 'camera' && (
          <button
            type="button"
            onClick={handleFileUpload}
            className="btn"
            style={{ backgroundColor: '#198754', color: 'white' }}
          >
            {texts.goback}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <div className='upload-div'>
          {inputMethod === 'file' && (
            <div className="upload-area text-center p-4 mb-4">
              {previewImage ? (
                <img src={previewImage} alt="Uploaded" className="uploaded-image" />
              ) : (
                <>
                  <div className="mb-2">
                    <i className="bi bi-upload" style={{ fontSize: '2rem' }}></i>
                  </div>
                  <p>{texts.importText}</p>
                </>
              )}

              <div className="d-flex justify-content-center mt-3">
                <div className="button-container">
                  <input
                    type="file"
                    accept="image/*"
                    className="form-control-file"
                    id="imageUpload"
                    onChange={handleImageUpload}
                    hidden
                  />
                  <label htmlFor="imageUpload" className="input-buttons btn btn-light mx-2">
                    {texts.photoDevice}
                  </label>
                  <button
                    type="button"
                    onClick={handleCameraUpload}
                    className="input-buttons btn btn-light mx-2"
                  >
                    {texts.photoCamera}
                  </button>
                </div>
              </div>
            </div>
          )}

          {inputMethod === 'camera' && isMobile && !previewImage && (
            <div className="camera-upload text-center mb-4">
              <input
                type="file"
                accept="image/*"
                capture="camera"
                className="form-control-file"
                id="cameraCapture"
                onChange={handleCapture}
                hidden
              />
              <label htmlFor="cameraCapture" id="test" className="btn btn-success">
                {texts.photoCamera}
              </label>
            </div>
          )}

          {inputMethod === 'camera' && !isMobile && !previewImage && (
            <div className="camera-container text-center mb-4">
              <video ref={videoRef} className="video-preview" />
              <canvas ref={canvasRef} style={{ display: 'none' }} />
              <div className="d-flex justify-content-center mt-3">
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="btn btn-light mx-2"
                >
                  {texts.photoCamera}
                </button>
              </div>
            </div>
          )}

          {inputMethod === 'camera' && previewImage && (
            <div className="captured-photo text-center mb-4">
              <img src={previewImage} alt="Captured" className="uploaded-image" />
              <div className="d-flex justify-content-center mt-3">
                <button
                  type="button"
                  onClick={recapturePhoto}
                  className="btn btn-light mx-2"
                >
                  {texts.recaptureText}
                </button>
              </div>
            </div>
          )}

          {/* Crop Name Input with Audio Option */}
          <div className='text-upload'>
            <div className="form-group">
              <label htmlFor="cropName" className="me-auto">{texts.cropNameLabel}</label>
              <div className="d-flex align-items-center">
                <input
                  type="text"
                  id="cropName"
                  className="form-control"
                  placeholder={texts.cropNamePlaceholder}
                  value={cropName}
                  onChange={(e) => setCropName(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleCropNameSpeech}
                  className="mic-btn btn btn-secondary ms-2"
                  title="Use Speech to Text"
                >
                  <i className="fas fa-microphone"></i>
                </button>
              </div>
            </div>

            {/* Disease Description Input with Audio Option */}
            <div className="form-group mt-4">
              <label htmlFor="diseaseDescription">{texts.diseaseDescriptionLabel}</label>
              <div className="d-flex">
                <textarea
                  id="diseaseDescription"
                  className="form-control"
                  placeholder={texts.diseaseDescriptionPlaceholder}
                  value={diseaseDescription}
                  onChange={(e) => setDiseaseDescription(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleDiseaseDescriptionSpeech}
                  className="mic-btn btn btn-secondary ms-2"
                  title="Use Speech to Text"
                >
                  <i className="fas fa-microphone"></i>
                </button>

              </div>
            </div>
          </div>
        </div>

        <div className="form-group mt-4 d-flex justify-content-center">
          <button
            type="submit"
            className="btn btn-success"
            disabled={!uploadButtonEnabled || uploading}
          >
            {uploading ? 'Uploading...' : texts.generateReport}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Upload;
