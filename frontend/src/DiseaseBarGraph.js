import React, { useState, useEffect } from 'react';
import { Bar, Pie } from 'react-chartjs-2';
import { Chart, registerables } from 'chart.js';
import axios from 'axios';

// Register Chart.js components
Chart.register(...registerables);

function CropTypeCharts({ diseasesData }) {
  const [locations, setLocations] = useState([]); // State for locations
  const [selectedLocation, setSelectedLocation] = useState(''); // State for selected location
  const [filteredDiseasesData, setFilteredDiseasesData] = useState(diseasesData); // Filtered diseases data
  const [loading, setLoading] = useState(true); // Loading state for async data fetching
  const [error, setError] = useState(null); // State for handling errors
  const [selectedCropType, setSelectedCropType] = useState(''); // State for selected crop type

  // Define color palette for charts
  const colors = [
    'rgba(255, 99, 132, 0.8)', // Red
    'rgba(54, 162, 235, 0.8)', // Blue
    'rgba(255, 206, 86, 0.8)', // Yellow
    'rgba(75, 192, 192, 0.8)', // Teal
    'rgba(153, 102, 255, 0.8)', // Purple
    'rgba(255, 159, 64, 0.8)',  // Orange
  ];

  // Fetch distinct locations from the backend
  useEffect(() => {
    const fetchLocations = async () => {
      try {
        setLoading(true); // Start loading
        const response = await axios.get('http://localhost:5038/locations');
        const fetchedLocations = response.data;

        setLocations(fetchedLocations);
        setSelectedLocation(fetchedLocations[0] || ''); // Set the first location as default
      } catch (error) {
        console.error('Error fetching locations:', error);
        setError('Failed to fetch locations.');
      } finally {
        setLoading(false); // Stop loading
      }
    };

    fetchLocations();
  }, []);

  // Filter diseasesData based on selected location and crop type
  useEffect(() => {
    let filteredData = diseasesData;

    if (selectedLocation) {
      filteredData = filteredData.filter(
        disease => disease._id.location.toLowerCase() === selectedLocation.toLowerCase()
      );
    }

    if (selectedCropType) {
      filteredData = filteredData.filter(
        disease => disease._id.crop_type.toLowerCase() === selectedCropType.toLowerCase()
      );
    }

    setFilteredDiseasesData(filteredData.length > 0 ? filteredData : []); // Update even if filtered data is empty
  }, [selectedLocation, selectedCropType, diseasesData]);

  // Get unique crop types
  const cropTypes = [...new Set(diseasesData.map(disease => disease._id.crop_type))];

  const handleLocationChange = (event) => {
    setSelectedLocation(event.target.value); // Update the selected location
  };

  const handleCropTypeChange = (event) => {
    setSelectedCropType(event.target.value); // Update the selected crop type
  };

  if (loading) {
    return <p>Loading locations...</p>; // Display loading message
  }

  if (error) {
    return <p>{error}</p>; // Display error message
  }

  return (
    <div className="charts-container">
      {locations.length === 0 ? (
        <p>No locations available</p>
      ) : (
        <>
          {/* Location Dropdown */}
          <div className="dropdowns-container">
            <div className="location-dropdown">
              <label htmlFor="location">Select Location: </label>
              <select id="location" value={selectedLocation} onChange={handleLocationChange}>
                {locations.map((location, index) => (
                  <option key={index} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </div>

            {/* Crop Type Dropdown */}
            <div className="location-dropdown">
              <label htmlFor="crop-type">Select Crop Type: </label>
              <select id="crop-type" value={selectedCropType} onChange={handleCropTypeChange}>
                <option value="">All Crop Types</option> {/* Option for all crop types */}
                {cropTypes.map((cropType, index) => (
                  <option key={index} value={cropType}>
                    {cropType}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Charts */}
          {filteredDiseasesData.length === 0 ? (
            <p>No disease data available for the selected filters.</p>
          ) : (
            cropTypes
              .filter(cropType => !selectedCropType || cropType === selectedCropType) // Only show filtered crop type
              .map(cropType => {
                const dataByCrop = filteredDiseasesData.filter(
                  disease => disease._id.crop_type === cropType
                );

                // Generate colors for each disease
                const chartColors = dataByCrop.map((_, index) => colors[index % colors.length]);

                // Data for Bar Chart
                const barData = {
                  labels: dataByCrop.map(disease => disease._id.disease),
                  datasets: [
                    {
                      label: `Number of Cases (${cropType})`,
                      data: dataByCrop.map(disease => disease.totalCases),
                      backgroundColor: chartColors,
                      borderColor: chartColors.map(color => color.replace('0.8', '1')), // Stronger border color
                      borderWidth: 1,
                      barThickness: 50, // Reduce the width of the bars
                    },
                  ],
                };

                // Data for Pie Chart
                const pieData = {
                  labels: dataByCrop.map(disease => disease._id.disease),
                  datasets: [
                    {
                      label: `Severity (${cropType})`,
                      data: dataByCrop.map(disease => disease.totalCases), // Use totalCases for severity
                      backgroundColor: chartColors,
                      borderColor: chartColors.map(color => color.replace('0.8', '1')), // Stronger border color
                      borderWidth: 1,
                    },
                  ],
                };

                // Bar Chart Options
                const barOptions = {
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: {
                        color: 'blue    ', // Font color for y-axis labels
                        font: {
                          size: 14, // Font size for y-axis labels
                          weight: '600', // Font weight for y-axis labels
                        },
                      },
                    },
                    x: {
                      ticks: {
                        color: 'blue', // Font color for x-axis labels
                        font: {
                          size: 14, // Font size for x-axis labels
                          weight: '600', // Font weight for x-axis labels
                        },
                      },
                    },
                  },
                  plugins: {
                    legend: {
                      labels: {
                        color: 'blue', // Font color for legend labels
                        font: {
                          size: 16, // Font size for legend labels
                          weight: '600', // Font weight for legend labels
                        },
                      },
                    },
                    tooltip: {
                      bodyFont: {
                        color: 'blue', // Font color for tooltip body
                        size: 14, // Font size for tooltip body
                        weight: '600', // Font weight for tooltip body
                      },
                    },
                  },
                  responsive: true,
                  maintainAspectRatio: false,
                };

                // Pie Chart Options
                const pieOptions = {
                  plugins: {
                    legend: {
                      labels: {
                        color: 'blue', // Font color for legend labels
                        font: {
                          size: 16, // Font size for legend labels
                          weight: '600', // Font weight for legend labels
                        },
                      },
                    },
                    tooltip: {
                      bodyFont: {
                        color: 'white', // Font color for tooltip body
                        size: 14, // Font size for tooltip body
                        weight: '600', // Font weight for tooltip body
                      },
                    },
                  },
                  responsive: true,
                  maintainAspectRatio: false,
                };

                return (
                  <div key={cropType} className="chart-container">
                    <h3>{cropType}</h3>
                    <div className="chart">
                      <Bar data={barData} options={barOptions} />
                    </div>
                    <div className="chart">
                      <Pie data={pieData} options={pieOptions} />
                    </div>
                  </div>
                );
              })
          )}
        </>
      )}
    </div>
  );
}

export default CropTypeCharts;
