import React, { useState, useEffect } from "react";
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';
import axios from 'axios';
import bgImage from './bg.png';
import CropTypeCharts from './DiseaseBarGraph'; // Ensure you're importing the correct component

function Home({ onLanguageSelect }) {
  const [selectedLanguage, setSelectedLanguage] = useState(null);
  const [diseasesData, setDiseasesData] = useState([]);
  const [city, setCity] = useState('');
  const [showGraph, setShowGraph] = useState(false); // State to control the visibility of the graph
  const [activeTab, setActiveTab] = useState('home');
  const [activeLanguages, setActiveLanguages] = useState(true);
  const [activeAppName, setActiveAppName] = useState(true);

  useEffect(() => {
    document.body.style.overflow = 'hidden';

    if (selectedLanguage) {
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [selectedLanguage]);

  useEffect(() => {
    const fetchDiseasesData = async () => {
      try {
        console.log('Fetching diseases data...');

        // Fetch disease data without the city parameter, only using the months filter
        const response = await axios.get('http://localhost:5038/diseases', {
          params: { months: '3' }
        });

        console.log('Diseases data fetched:', response.data);
        setDiseasesData(response.data);
      } catch (error) {
        console.error('Error fetching diseases data:', error);
      }
    };
  
    fetchDiseasesData();
  }, []);

  

  const handleLanguageClick = (language) => {
    setSelectedLanguage(language);
    onLanguageSelect(language); 
  };

  const handleNavClick = (tab) => {
    setActiveTab(tab);
    if (tab === 'dashboard') {
        setShowGraph(true);  // Show graph when dashboard is clicked
        setActiveLanguages(false);
        setActiveAppName(false);
        document.body.style.overflow = 'hidden';
    } else {
        setShowGraph(false); // Hide graph when home is clicked
        setActiveLanguages(true);
        setActiveAppName(true);
        document.body.style.overflow = 'auto';
    }
  };

  return (
    <div className="home-container d-flex justify-content-center align-items-center w-100 flex-column position-relative">
        <img src={bgImage} className="bg-img cover-img position-absolute" alt="Background" />

        <div className="card text-center p-4 pb-0 w-100 position-absolute">
            <nav className="d-flex fs-5 align-items-center border homedash">
                <p className={activeTab === 'home' ? "navigation-active" : ""}
                    onClick={() => handleNavClick('home')}>
                    Home
                </p>
                <p className={activeTab === 'dashboard' ? "navigation-active" : ""}
                    onClick={() => handleNavClick('dashboard')}>
                    Dashboard
                </p>
            </nav>

            {showGraph && <CropTypeCharts diseasesData={diseasesData} />}

            {activeAppName && <h1 className="mb-4" id="app-name">FARM CARE</h1>}
            
            {activeLanguages && (
                <div className="d-flex flex-wrap mt-5" id="languages-div">
                    {['English', 'हिंदी', 'தமிழ்', 'മലയാളം', 'తెలుగు', 'ಕನ್ನಡ'].map((language) => (
                        <div key={language} className="col-6 language-button-grid d-flex justify-content-center mb-5">
                            <button
                                className={`btn rounded-pill shadow language-button ${selectedLanguage === language ? 'btn-primary' : 'btn-light'}`}
                                onClick={() => handleLanguageClick(language)}
                            >
                                {language}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    </div>
);
}

export default Home;
