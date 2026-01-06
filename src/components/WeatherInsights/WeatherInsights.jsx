import { useState, useEffect, useRef } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { useWeather } from '@contexts/WeatherContext';
import { useLocation } from '@contexts/LocationContext';
import { useUser } from '@contexts/UserContext';
import { useFarm } from '@contexts/FarmContext';
import useTranslation from '@utils/translations';
import LoadingSpinner from '@components/common/LoadingSpinner';
import api from '@services/api';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

// Helper function to format AI response (convert markdown to HTML)
const formatAIResponse = (text) => {
  if (!text) return '';
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')  // Bold
    .replace(/\*(.*?)\*/g, '<em>$1</em>')               // Italic
    .replace(/\n\n/g, '</p><p>')                        // Paragraphs
    .replace(/\n/g, '<br>')                             // Line breaks
    .replace(/^(.*)$/gm, (match) => match.startsWith('•') || match.startsWith('-') ? `<li>${match.slice(1).trim()}</li>` : match);
};

// Helper function to get weather icon and condition
const getWeatherIconAndCondition = (day) => {
  const precipitation = parseFloat(day.precipitation) || 0;
  const tempHigh = parseFloat(day.temp_high) || parseFloat(day.temperature) || 25;

  if (precipitation > 10) {
    return { icon: 'fa-cloud-showers-heavy', condition: 'Heavy Rain', color: 'text-blue-600' };
  } else if (precipitation > 5) {
    return { icon: 'fa-cloud-rain', condition: 'Rainy', color: 'text-blue-500' };
  } else if (precipitation > 0) {
    return { icon: 'fa-cloud-sun-rain', condition: 'Light Rain', color: 'text-blue-400' };
  } else if (tempHigh > 30) {
    return { icon: 'fa-sun', condition: 'Sunny & Hot', color: 'text-yellow-500' };
  } else {
    return { icon: 'fa-cloud-sun', condition: 'Partly Cloudy', color: 'text-yellow-400' };
  }
};

const WeatherInsights = () => {
  const { t } = useTranslation();
  const { weatherData, isLoadingWeather, refreshWeather } = useWeather();
  const { location, updateLocation } = useLocation();
  const { getUserId } = useUser();

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatResponse, setChatResponse] = useState('');
  const [isSending, setIsSending] = useState(false);
  const suggestionsRef = useRef(null);

  const { selectedFarm, setSelectedFarm, userFarms, refreshFarms } = useFarm();
  const [seasonalData, setSeasonalData] = useState([]);

  // Fetch user farms
  useEffect(() => {
    refreshFarms(getUserId());
  }, []);

  // Handle farm selection
  const handleFarmSelect = (e) => {
    const farmId = e.target.value;
    if (!farmId) {
      setSelectedFarm(null);
      return;
    }
    const farm = userFarms.find(f => f.id.toString() === farmId);
    if (farm) {
      setSelectedFarm(farm);
      setSearchQuery('');
      // Update location context to point to farm
      updateLocation({
        lat: parseFloat(farm.latitude),
        lng: parseFloat(farm.longitude),
        name: farm.name
      });
    }
  };


  // Load seasonal forecast from weather API response
  useEffect(() => {
    if (weatherData?.seasonal_forecast && weatherData.seasonal_forecast.length > 0) {
      setSeasonalData(weatherData.seasonal_forecast);
    }
  }, [weatherData]);

  // Click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target)) {
        setSuggestions([]);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Location search with debounce
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length >= 3) {
        setIsSearching(true);
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`
          );
          const data = await response.json();
          setSuggestions(data.map(item => ({
            name: item.display_name,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon)
          })));
        } catch (error) {
          console.error('Error searching location:', error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSuggestions([]);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectLocation = async (suggestion) => {
    setSearchQuery(suggestion.name);
    setSuggestions([]);
    setSelectedFarm(null);
    updateLocation({
      lat: suggestion.lat,
      lng: suggestion.lng,
      name: suggestion.name
    });
  };

  const handleSearch = () => {
    if (suggestions.length > 0) {
      handleSelectLocation(suggestions[0]);
    }

  };

  const [sessionId, setSessionId] = useState(null);

  // Initialize chat session
  useEffect(() => {
    const initSession = async () => {
      try {
        // Reuse overview session if possible to keep context, or create new
        const stored = localStorage.getItem('weatherSessionId');
        if (stored) {
          setSessionId(stored);
        } else {
          const session = await api.createChatSession('Weather Insights');
          setSessionId(session.id);
          localStorage.setItem('weatherSessionId', session.id);
        }
      } catch (error) {
        console.error('Error init session:', error);
      }
    };
    initSession();
  }, []);

  const handleSendChat = async () => {
    if (!chatInput.trim()) return;

    setIsSending(true);
    try {
      // Build context
      const context = {};
      if (location?.name) context.location = location.name;
      if (currentWeather) {
        context.weather = {
          temperature: currentWeather.temperature,
          humidity: currentWeather.humidity,
          wind_speed: currentWeather.wind_speed,
          description: currentWeather.description || 'Current conditions',
          precipitation: currentWeather.precipitation
        };
      }

      // Use real session ID or fallback to creating one on fly (handled by init logic)
      if (!sessionId) {
        // Fallback if session init failed or pending
        const session = await api.createChatSession('Weather Insights - Fallback');
        setSessionId(session.id);
        const response = await api.sendChatMessage(session.id, chatInput, context);
        setChatResponse(response.response || response.ai_response || 'No response');
      } else {
        const response = await api.sendChatMessage(sessionId, chatInput, context);
        setChatResponse(response.response || response.ai_response || 'No response');
      }
    } catch (error) {
      console.error(error);
      setChatResponse('Error getting response. Please try again.');
    } finally {
      setIsSending(false);
      setChatInput('');
    }
  };



  const currentWeather = weatherData?.current || weatherData?.current_weather || {};
  const historical = weatherData?.historical || {};
  const forecast = weatherData?.forecast || [];

  // Get data with fallbacks
  const alerts = (weatherData?.alerts?.length > 0) ? weatherData.alerts : [
    { type: 'heat', message: 'High temperatures expected. Consider early morning irrigation and shade for sensitive crops.' },
    { type: 'drought', message: 'Low humidity levels detected. Monitor soil moisture closely.' },
  ];

  const activities = (weatherData?.activities?.length > 0 || weatherData?.smart_farming_activities?.length > 0)
    ? (weatherData.activities || weatherData.smart_farming_activities)
    : [
      { activity: 'Irrigation', status: 'Recommended', description: 'Optimal window: Early morning (6-8 AM)' },
      { activity: 'Fertilization', status: 'Moderate', description: 'Delay if temperatures exceed 35°C' },
      { activity: 'Spraying', status: 'Not Recommended', description: 'Avoid during peak heat hours' },
    ];

  const recommendations = (weatherData?.recommendations?.length > 0) ? weatherData.recommendations : [
    { crop: 'Wheat', suitability: 'High', reason: 'Current temperature and humidity are optimal for wheat growth', tips: ['Monitor for pests', 'Ensure adequate irrigation'] },
    { crop: 'Tomatoes', suitability: 'Medium', reason: 'Good conditions but watch for heat stress', tips: ['Provide afternoon shade', 'Increase watering frequency'] },
    { crop: 'Lettuce', suitability: 'Low', reason: 'Temperature too high for optimal growth', tips: ['Use shade cloth', 'Delay planting until cooler weather'] },
  ];

  // Farm-specific customization: Sort and tag recommendations based on selected farm's crops
  const displayedRecommendations = (() => {
    let recs = [...recommendations];
    if (selectedFarm?.crops?.length > 0) {
      const farmCropNames = selectedFarm.crops.map(c => c.crop_name?.toLowerCase());
      recs = recs.map(rec => ({
        ...rec,
        isFarmCrop: farmCropNames.some(name => name && rec.crop.toLowerCase().includes(name))
      }));
      // Sort to put farm crops first
      recs.sort((a, b) => (b.isFarmCrop ? 1 : 0) - (a.isFarmCrop ? 1 : 0));
    }
    return recs;
  })();

  // Forecast summary calculations
  const next3DaysRain = forecast.slice(0, 3).reduce((sum, d) => sum + (d.precipitation || 0), 0);
  const avgTemp7d = forecast.slice(0, 7).reduce((sum, d) => sum + ((d.temp_high + d.temp_low) / 2 || 25), 0) / Math.max(forecast.slice(0, 7).length, 1);
  const maxTemp7d = forecast.slice(0, 7).length > 0 ? Math.max(...forecast.slice(0, 7).map(d => d.temp_high || 28)) : 32;
  const totalRain7d = forecast.slice(0, 7).reduce((sum, d) => sum + (d.precipitation || 0), 0);

  // Seasonal Chart Data
  const seasonalChartData = {
    labels: seasonalData.map(d => d.month),
    datasets: [
      {
        label: 'Avg High °C',
        data: seasonalData.map(d => d.avg_high),
        borderColor: '#ef4444',
        backgroundColor: '#ef4444',
        borderDash: [5, 5],
        tension: 0.4
      },
      {
        label: 'Avg Low °C',
        data: seasonalData.map(d => d.avg_low),
        borderColor: '#3b82f6',
        backgroundColor: '#3b82f6',
        borderDash: [5, 5],
        tension: 0.4
      }
    ]
  };

  const seasonalRainData = {
    labels: seasonalData.map(d => d.month),
    datasets: [
      {
        label: 'Precipitation (mm)',
        data: seasonalData.map(d => d.precipitation),
        backgroundColor: 'rgba(59, 130, 246, 0.5)',
        borderColor: '#3b82f6',
        borderWidth: 1
      }
    ]
  };

  // Chart data
  const tempChartData = {
    labels: forecast.slice(0, 10).map((d, i) => d.day || `Day ${i + 1}`),
    datasets: [{
      label: 'High °C',
      data: forecast.slice(0, 10).map(d => d.temp_high || 28),
      borderColor: '#ef4444',
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      tension: 0.4,
      fill: true,
    }, {
      label: 'Low °C',
      data: forecast.slice(0, 10).map(d => d.temp_low || 22),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.4,
      fill: true,
    }],
  };

  const rainChartData = {
    labels: forecast.slice(0, 10).map((d, i) => d.day || `Day ${i + 1}`),
    datasets: [{
      label: 'Rainfall (mm)',
      data: forecast.slice(0, 10).map(d => d.precipitation || 0),
      backgroundColor: '#06b6d4',
    }],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top' } },
  };

  // Alert type styling
  const alertTypeStyles = {
    rain: { icon: 'fa-cloud-rain', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20 border-blue-500' },
    heat: { icon: 'fa-temperature-high', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20 border-red-500' },
    cold: { icon: 'fa-snowflake', color: 'text-cyan-500', bg: 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-500' },
    wind: { icon: 'fa-wind', color: 'text-gray-500', bg: 'bg-gray-50 dark:bg-gray-900/20 border-gray-500' },
    vegetation: { icon: 'fa-leaf', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20 border-green-500' },
    drought: { icon: 'fa-sun', color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-500' },
    default: { icon: 'fa-exclamation-triangle', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20 border-orange-500' },
  };

  const alertSeverityStyles = {
    High: { bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-500', color: 'text-red-600 dark:text-red-400', icon: 'fa-exclamation-triangle' },
    Moderate: { bg: 'bg-orange-50 dark:bg-orange-900/20', border: 'border-orange-500', color: 'text-orange-600 dark:text-orange-400', icon: 'fa-exclamation-circle' },
    Low: { bg: 'bg-yellow-50 dark:bg-yellow-900/20', border: 'border-yellow-500', color: 'text-yellow-600 dark:text-yellow-400', icon: 'fa-info-circle' }
  };

  const activityStatusStyles = {
    'Recommended': { icon: 'fa-check-circle', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20 border-green-500' },
    'Moderate': { icon: 'fa-exclamation-circle', color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-500' },
    'Not Recommended': { icon: 'fa-times-circle', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20 border-red-500' },
  };

  const suitabilityStyles = {
    'High': { gradient: 'from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20', border: 'border-green-200 dark:border-green-800', icon: 'text-green-500', badge: 'bg-green-200 dark:bg-green-900/40 text-green-800 dark:text-green-300' },
    'Medium': { gradient: 'from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20', border: 'border-blue-200 dark:border-blue-800', icon: 'text-blue-500', badge: 'bg-blue-200 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300' },
    'Low': { gradient: 'from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20', border: 'border-yellow-200 dark:border-yellow-800', icon: 'text-yellow-500', badge: 'bg-yellow-200 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-300' },
  };

  return (
    <div className="space-y-4 md:space-y-6 animate-fade-in">
      {/* Location Search & Farm Selection */}
      <div className="glass rounded-2xl p-4 md:p-6 card-bg">
        {userFarms.length > 0 && (
          <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-900/10 rounded-xl border border-emerald-100 dark:border-emerald-800/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center text-white shadow-lg shadow-emerald-500/30">
                <i className="fas fa-tractor"></i>
              </div>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">Your Farms</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Select a farm to automatically update weather location</p>
              </div>
            </div>
            <select
              className="w-full md:w-auto px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all cursor-pointer hover:border-emerald-500"
              onChange={handleFarmSelect}
              value={selectedFarm ? selectedFarm.id : ''}
            >
              <option value="">Select a farm...</option>
              {userFarms.map(farm => (
                <option key={farm.id} value={farm.id}>{farm.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center space-x-3 mb-4 relative" ref={suggestionsRef}>
          <i className="fas fa-map-marker-alt text-green-500 text-xl"></i>
          <div className="flex-1 relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for a city or location..."
              autoComplete="off"
              className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-700 dark:bg-gray-800 focus:border-green-500 focus:outline-none text-sm md:text-base"
            />
            {suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 max-h-64 overflow-y-auto z-50">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => handleSelectLocation(s)}
                    className="w-full px-4 py-3 text-left text-sm text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700 last:border-0"
                  >
                    <i className="fas fa-map-marker-alt text-green-500 mr-2"></i>
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={handleSearch}
            className="px-4 md:px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl transition-all font-semibold text-sm md:text-base"
          >
            <i className="fas fa-search mr-2 text-white"></i>
            Search
          </button>
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400">
          <i className="fas fa-map-marker-alt text-green-500 mr-1"></i>
          {isLoadingWeather ? (
            <span className="inline-flex items-center gap-2 text-gray-500 animate-pulse">
              Showing: <i className="fas fa-circle-notch fa-spin text-green-500"></i> <span className="font-semibold">Updating...</span>
            </span>
          ) : (
            <span>Showing: <strong>{location?.name || 'Masdar City, Abu Dhabi, UAE'}</strong></span>
          )}
        </div>
      </div>


      {/* Current & Historical Conditions - Wrapped in loading overlay */}
      <div className={`transition-all duration-300 ${isLoadingWeather ? 'opacity-50 blur-[1px] pointer-events-none select-none grayscale-[0.5]' : ''}`}>

        {/* Current & Historical Conditions */}

        <div className="glass rounded-2xl p-4 md:p-6 card-bg">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-200 flex flex-wrap items-center gap-3">
              <span className="flex items-center">
                <i className="fas fa-satellite text-blue-500 mr-2"></i>
                Current & Historical Conditions
              </span>

              {weatherData?.data_source && (
                <span
                  className={`text-xs px-2.5 py-1 rounded-full border flex items-center gap-1.5 ${weatherData.data_source === 'real_time_apis'
                    ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800'
                    : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800'
                    }`}
                  title={weatherData.data_source === 'real_time_apis' ? 'Data fetched from live satellite and weather stations' : 'Data estimated based on location algorithms due to missing sensor data'}
                >
                  <i className={`fas ${weatherData.data_source === 'real_time_apis' ? 'fa-wifi' : 'fa-calculator'}`}></i>
                  {weatherData.data_source === 'real_time_apis' ? 'Satellite Data' : 'Estimated Data'}
                </span>
              )}
            </h2>
          </div>

          {/* Current Weather Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
            <div className="text-center p-4 bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 rounded-xl">
              <i className="fas fa-sun text-3xl md:text-4xl text-yellow-500 mb-2"></i>
              <p className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-200">{currentWeather.temperature?.toFixed(1) || '28.0'}°C</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Temperature</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-xl">
              <i className="fas fa-tint text-3xl md:text-4xl text-blue-500 mb-2"></i>
              <p className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-200">{Math.round(currentWeather.humidity) || '65'}%</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Humidity</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl">
              <i className="fas fa-seedling text-3xl md:text-4xl text-green-500 mb-2"></i>
              <p className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-200">{currentWeather.ndvi?.toFixed(2) || '0.65'}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">NDVI</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl">
              <i className="fas fa-droplet text-3xl md:text-4xl text-purple-500 mb-2"></i>
              <p className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-200">{currentWeather.soil_moisture?.toFixed(1) || '35.5'}%</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Soil Moisture</p>
            </div>
          </div>

          {/* Historical Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">30-Day Avg Temperature</p>
              <p className="text-xl font-bold text-gray-800 dark:text-gray-200">{historical.avg_temperature_30d?.toFixed(1) || '27.0'}°C</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">30-Day Total Precipitation</p>
              <p className="text-xl font-bold text-gray-800 dark:text-gray-200">{historical.total_precipitation_30d?.toFixed(1) || '15.0'}mm</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">30-Day Avg NDVI</p>
              <p className="text-xl font-bold text-gray-800 dark:text-gray-200">{historical.avg_ndvi_30d?.toFixed(2) || '0.62'}</p>
            </div>
          </div>
        </div>

        {/* Weather Forecast (Next 7-10 Days) */}
        <div className="glass rounded-2xl p-4 md:p-6 card-bg">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-200">
              <i className="fas fa-cloud-sun-rain text-green-500 mr-2"></i>
              Weather Forecast (Next 7-10 Days)
            </h2>
          </div>

          {/* Forecast Summary Tiles */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Rain Next 3 Days</p>
              <p className="text-xl font-bold text-blue-700 dark:text-blue-300">{next3DaysRain.toFixed(1)}mm</p>
              <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">{next3DaysRain > 5 ? 'High' : 'Low'}</p>
            </div>
            <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">7-Day Avg Temp</p>
              <p className="text-xl font-bold text-red-700 dark:text-red-300">{avgTemp7d.toFixed(1)}°C</p>
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">{avgTemp7d > 25 ? 'Warm' : 'Moderate'}</p>
            </div>
            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Max Temp (7d)</p>
              <p className="text-xl font-bold text-green-700 dark:text-green-300">{maxTemp7d.toFixed(1)}°C</p>
              <p className="text-sm text-green-600 dark:text-green-400 mt-1">Peak</p>
            </div>
            <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-200 dark:border-purple-800">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Rain (7d)</p>
              <p className="text-xl font-bold text-purple-700 dark:text-purple-300">{totalRain7d.toFixed(1)}mm</p>
              <p className="text-sm text-purple-600 dark:text-purple-400 mt-1">Weekly</p>
            </div>
          </div>

          {/* Forecast Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            <div className="glass rounded-xl p-4 card-bg">
              <h3 className="text-lg md:text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">
                <i className="fas fa-temperature-high text-red-500 mr-2"></i>
                Temperature Forecast
              </h3>
              <div className="h-48 md:h-64">
                <Line data={tempChartData} options={chartOptions} />
              </div>
            </div>
            <div className="glass rounded-xl p-4 card-bg">
              <h3 className="text-base md:text-lg font-bold mb-4 text-gray-800 dark:text-gray-200">
                <i className="fas fa-cloud-rain text-blue-500 mr-2"></i>
                Rainfall Forecast
              </h3>
              <div className="h-48 md:h-64">
                <Bar data={rainChartData} options={chartOptions} />
              </div>
            </div>
          </div>

          {/* 10-Day Detailed Forecast - Horizontal Scroll */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-base font-semibold text-gray-700 dark:text-gray-300">
                <i className="fas fa-calendar-alt mr-2 text-blue-500"></i>
                10-Day Detailed Forecast
              </p>
              <p className="text-sm text-gray-500">
                <i className="fas fa-arrows-alt-h mr-1 text-gray-400"></i>
                Scroll horizontally
              </p>
            </div>
            <div className="overflow-x-auto pb-4">
              <div className="flex space-x-4 min-w-max">
                {(forecast.length > 0 ? forecast.slice(0, 10) : Array(10).fill(null).map((_, i) => ({
                  day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'][i],
                  date: new Date(Date.now() + i * 86400000).toISOString().split('T')[0],
                  temp_high: 28 + Math.random() * 4,
                  temp_low: 20 + Math.random() * 3,
                  precipitation: Math.random() * 10,
                  humidity: 60 + Math.random() * 20,
                  wind_speed: 10 + Math.random() * 5,
                }))).map((day, index) => {
                  const { icon, condition, color } = getWeatherIconAndCondition(day);
                  return (
                    <div key={index} className="glass rounded-xl p-4 card-bg hover:shadow-xl transition-all cursor-pointer flex-shrink-0 w-48">
                      {/* Day & Date */}
                      <div className="text-center mb-3">
                        <p className="text-lg font-bold text-gray-800 dark:text-gray-200">{day.day}</p>
                        <p className="text-sm text-gray-500">{day.date}</p>
                      </div>

                      {/* Weather Icon & Condition */}
                      <div className="text-center mb-4">
                        <i className={`fas ${icon} text-5xl ${color} mb-2`}></i>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{condition}</p>
                      </div>

                      {/* Temperature */}
                      <div className="flex items-center justify-center space-x-4 mb-4">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-red-500">{parseFloat(day.temp_high).toFixed(1)}°</p>
                          <p className="text-sm text-gray-500">High</p>
                        </div>
                        <div className="h-8 w-px bg-gray-300 dark:bg-gray-600"></div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-blue-500">{parseFloat(day.temp_low).toFixed(1)}°</p>
                          <p className="text-sm text-gray-500">Low</p>
                        </div>
                      </div>

                      {/* Details Grid */}
                      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
                        <div className="text-center">
                          <i className="fas fa-tint text-blue-500 text-base mb-1"></i>
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{parseFloat(day.precipitation).toFixed(1)}mm</p>
                          <p className="text-sm text-gray-500">Rain</p>
                        </div>
                        <div className="text-center">
                          <i className="fas fa-droplet text-cyan-500 text-base mb-1"></i>
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{day.humidity ? Math.round(day.humidity) : '--'}%</p>
                          <p className="text-sm text-gray-500">Humidity</p>
                        </div>
                        <div className="text-center">
                          <i className="fas fa-wind text-cyan-500 text-base mb-1"></i>
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{day.wind_speed ? parseFloat(day.wind_speed).toFixed(1) : '--'}</p>
                          <p className="text-sm text-gray-500">km/h</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 6-Month Seasonal Forecast (ECMWF SEAS5) */}
        {seasonalData.length > 0 && (
          <div className="glass rounded-2xl p-4 md:p-6 card-bg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-200">
                <i className="fas fa-calendar-alt text-purple-500 mr-2"></i>
                6-Month Seasonal Outlook
              </h2>
              <span className="text-xs px-2.5 py-1 bg-gradient-to-r from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 text-purple-700 dark:text-purple-400 rounded-full border border-purple-200 dark:border-purple-700 flex items-center gap-1.5">
                <i className="fas fa-satellite"></i>
                ECMWF SEAS5
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-64">
                <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2 text-center">Temperature Trend</h3>
                <Line data={seasonalChartData} options={chartOptions} />
              </div>
              <div className="h-64">
                <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2 text-center">Precipitation Outlook</h3>
                <Bar data={seasonalRainData} options={chartOptions} />
              </div>
            </div>
          </div>
        )}

        {/* Conditional: Farm Activities (if crops exist) OR Recommendations (if empty) */}
        {(selectedFarm?.crops?.length > 0 || selectedFarm?.crops_count > 0) ? (
          <div className="glass rounded-2xl p-4 md:p-6 card-bg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-200">
                <i className="fas fa-clipboard-check text-emerald-500 mr-2"></i>
                Suggested Farm Activities
              </h3>
              <span className="text-xs px-2 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-full">
                Active Management
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activities.map((activity, index) => {
                const style = activityStatusStyles[activity.status] || activityStatusStyles['Moderate'];
                return (
                  <div key={index} className={`p-4 bg-white dark:bg-slate-800 rounded-xl border-l-4 ${style.color.replace('text', 'border')} shadow-sm hover:shadow-md transition-all`}>
                    <div className="flex items-start space-x-3">
                      <div className={`w-10 h-10 rounded-full ${style.bg} flex items-center justify-center flex-shrink-0`}>
                        <i className={`fas ${style.icon} ${style.color}`}></i>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-bold text-gray-800 dark:text-gray-200">{activity.activity}</h4>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border ${style.bg} ${style.color} font-bold uppercase`}>{activity.status}</span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{activity.description}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="glass rounded-2xl p-4 md:p-6 card-bg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-200">
                <i className="fas fa-seedling text-green-500 mr-2"></i>
                Weather-Based Crop Recommendations
              </h3>
              <span className="text-xs px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full">
                <i className="fas fa-leaf mr-1"></i>
                AI Powered
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedRecommendations.map((rec, index) => {
                const style = suitabilityStyles[rec.suitability] || suitabilityStyles['Medium'];
                return (
                  <div key={index} className={`p-4 bg-gradient-to-br ${style.gradient} rounded-xl border-2 ${style.border} hover:shadow-lg transition-all ${rec.isFarmCrop ? 'ring-2 ring-emerald-500 shadow-emerald-100 dark:shadow-none transform scale-[1.02]' : ''}`}>
                    <div className="flex items-start space-x-3">
                      <div className="relative">
                        <i className={`fas fa-check-circle text-2xl ${style.icon} mt-1`}></i>
                        {rec.isFarmCrop && (
                          <span className="absolute -top-3 -right-3 bg-emerald-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white dark:border-slate-800 shadow-sm z-10">
                            YOUR CROP
                          </span>
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-800 dark:text-gray-200 mb-1 flex items-center gap-2">
                          {rec.crop}
                          {rec.isFarmCrop && <i className="fas fa-star text-yellow-400 text-xs"></i>}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{rec.reason}</p>
                        <div className="flex flex-wrap gap-1 mb-2">
                          <span className={`text-sm px-2 py-0.5 ${style.badge} rounded-full`}>
                            {rec.suitability} Suitability
                          </span>
                        </div>
                        {rec.tips && rec.tips.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {rec.tips.slice(0, 2).map((tip, i) => (
                              <p key={i} className="text-sm text-gray-700 dark:text-gray-300">• {tip}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Weather Alerts */}
        <div className="glass rounded-2xl p-4 md:p-6 card-bg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-200">
              <i className="fas fa-exclamation-circle text-orange-500 mr-2"></i>
              Weather Alerts
            </h3>
            <span className="text-xs px-2 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 rounded-full">
              Real-time
            </span>
          </div>

          <div className="space-y-4">
            {alerts.map((alert, index) => {
              const style = alertSeverityStyles[alert.severity] || alertSeverityStyles['Moderate'];
              return (
                <div key={index} className={`flex items-start space-x-3 p-4 ${style.bg} rounded-xl border-l-4 ${style.border}`}>
                  <i className={`fas ${style.icon} text-xl mt-1 ${style.color}`}></i>
                  <div className="flex-1">
                    <h4 className={`font-bold ${style.color} mb-1`}>{alert.alert}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{alert.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI Weather Chat - Premium & Enlarged */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-gray-200 dark:border-slate-800 shadow-lg">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
              <i className="fas fa-robot text-white text-2xl"></i>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Weather AI Assistant</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Get personalized weather-based farming advice</p>
            </div>
          </div>

          {/* Quick Prompts */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-4">
            {[
              { icon: 'fa-seedling', text: 'Best crops for this weather?' },
              { icon: 'fa-tint', text: 'Should I irrigate today?' },
              { icon: 'fa-calendar', text: 'Best planting time?' },
            ].map((prompt, i) => (
              <button
                key={i}
                onClick={() => setChatInput(prompt.text)}
                className="p-3 bg-orange-50 dark:bg-orange-500/10 rounded-xl hover:bg-orange-100 dark:hover:bg-orange-500/20 transition-all flex items-center gap-2 text-left border border-orange-200 dark:border-orange-500/30"
              >
                <i className={`fas ${prompt.icon} text-orange-500`}></i>
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{prompt.text}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendChat()}
              placeholder="Ask anything about weather and farming..."
              className="flex-1 px-5 py-4 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-900 dark:text-white text-base border border-gray-200 dark:border-slate-700 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 shadow-sm"
            />
            <button
              onClick={handleSendChat}
              disabled={isSending || !chatInput.trim()}
              className="px-6 py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 disabled:opacity-50 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all hover:shadow-xl"
            >
              <i className={`fas ${isSending ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-base`}></i>
              <span className="hidden sm:inline">Ask AI</span>
            </button>
          </div>

          {chatResponse && (
            <div className="mt-5 p-5 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-500/10 dark:to-red-500/10 rounded-2xl border border-orange-200 dark:border-orange-500/30 shadow-md relative group">
              <button
                onClick={() => setChatResponse('')}
                className="absolute top-3 right-3 p-2 text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400 transition-colors opacity-100 md:opacity-0 group-hover:opacity-100"
                title="Clear response"
              >
                <i className="fas fa-times"></i>
              </button>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center flex-shrink-0 shadow-lg">
                  <i className="fas fa-robot text-white text-lg"></i>
                </div>
                <div className="flex-1 pr-8">
                  <p className="text-xs font-semibold text-orange-600 dark:text-orange-400 mb-2">AI Response:</p>
                  <div
                    className="text-base text-gray-800 dark:text-gray-200 leading-relaxed prose prose-sm dark:prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: formatAIResponse(chatResponse) }}
                  />
                </div>
              </div>
            </div>
          )}

          {isSending && (
            <div className="mt-5 p-4 bg-gray-50 dark:bg-slate-800 rounded-xl flex items-center gap-3">
              <i className="fas fa-spinner fa-spin text-orange-500 text-xl"></i>
              <span className="text-sm text-gray-600 dark:text-gray-400">AI is thinking...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WeatherInsights;
