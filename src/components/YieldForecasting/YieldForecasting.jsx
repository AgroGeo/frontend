import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLocation } from '@contexts/LocationContext';
import { useUser } from '@contexts/UserContext';
import { useNotifications } from '@contexts/NotificationContext';
import useTranslation from '@utils/translations';
import LoadingSpinner from '@components/common/LoadingSpinner';
import api from '@services/api';
import MapComponent from './MapComponent';
import EnvironmentalParams from './EnvironmentalParams';
import CropManagementForm from './CropManagementForm';
import ReportViewerModal from '@components/common/ReportViewerModal';
import { marked } from 'marked';

// Configure marked for better table rendering
marked.setOptions({
  breaks: true,
  gfm: true,
});

// Helper to convert markdown to HTML
const parseMarkdown = (markdown) => {
  if (!markdown) return '';
  // If already HTML (contains < tags), return as is
  if (markdown.includes('<table') || markdown.includes('<h1') || markdown.includes('<div')) {
    return markdown;
  }
  try {
    return marked.parse(markdown);
  } catch (e) {
    console.error('Markdown parse error:', e);
    return markdown;
  }
};

const YieldForecasting = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { location, updateLocation } = useLocation();
  const { getUserId } = useUser();
  const { triggerYieldReportNotification } = useNotifications();

  // Map state
  const [selectedLocation, setSelectedLocation] = useState({
    lat: location?.lat || 24.4288,
    lng: location?.lng || 54.6157,
    name: location?.name || 'Masdar City, Abu Dhabi, UAE'
  });
  const [mapView, setMapView] = useState('standard');
  const [isMapMaximized, setIsMapMaximized] = useState(false);
  const [drawnArea, setDrawnArea] = useState(null);

  // Crop selection state
  const [selectedCrop, setSelectedCrop] = useState('');
  const [customCropName, setCustomCropName] = useState('');

  // Environmental data state
  const [envData, setEnvData] = useState(null);
  const [isLoadingEnvData, setIsLoadingEnvData] = useState(false);

  // Crop management state
  const [cropManagementData, setCropManagementData] = useState({});
  // Separate prefill snapshot (e.g., from URL params) to avoid re-initializing the form on every keystroke
  const [cropManagementPrefill, setCropManagementPrefill] = useState({});

  // Yield forecast state
  const [isGenerating, setIsGenerating] = useState(false);
  const [yieldReport, setYieldReport] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);

  // Chat state for yield discussion
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [chatSessionId, setChatSessionId] = useState(null);

  // Farm integration state
  const [showSaveFarmModal, setShowSaveFarmModal] = useState(false);
  const [showAddCropModal, setShowAddCropModal] = useState(false);
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [newFarmName, setNewFarmName] = useState('');
  const [isSavingFarm, setIsSavingFarm] = useState(false);
  const [isAddingCrop, setIsAddingCrop] = useState(false);
  const [farmSaved, setFarmSaved] = useState(null);
  const [cropAdded, setCropAdded] = useState(false);
  const [showFarmNameInput, setShowFarmNameInput] = useState(false);
  const [editingFarm, setEditingFarm] = useState(null); // Farm being edited from Farm Management
  const [showEditConfirm, setShowEditConfirm] = useState(false);
  const [pendingLocationChange, setPendingLocationChange] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);

  // URL params for farm editing
  const [searchParams] = useSearchParams();

  // Fetch environmental data when location changes
  useEffect(() => {
    if (selectedLocation.lat && selectedLocation.lng) {
      fetchEnvironmentalData();
    }
  }, [selectedLocation.lat, selectedLocation.lng]);

  // Check for farm mode from URL params (coming from Farm Management)
  const isFarmMode = searchParams.get('mode') === 'farm';

  // Check for farm data from URL params
  useEffect(() => {
    const farmId = searchParams.get('farmId');
    const farmName = searchParams.get('farmName');
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const area = searchParams.get('area');

    // Crop data from URL
    const cropName = searchParams.get('cropName');
    const cropVariety = searchParams.get('variety');
    const plantedDate = searchParams.get('plantedDate');
    const cropStage = searchParams.get('cropStage');
    const cropArea = searchParams.get('cropArea');
    const irrigationType = searchParams.get('irrigationType');
    const fertilizerInput = searchParams.get('fertilizerInput');
    const plantDensity = searchParams.get('plantDensity');

    if (farmId && lat && lng) {
      // Load farm data
      setEditingFarm({
        id: parseInt(farmId),
        name: farmName || 'My Farm',
        latitude: parseFloat(lat),
        longitude: parseFloat(lng),
        area_hectares: area ? parseFloat(area) : null
      });
      setSelectedLocation({
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        name: farmName || `${lat}, ${lng}`
      });
      if (area && area !== 'null' && area !== '') {
        setDrawnArea({ area: parseFloat(area) });
      }

      // If crop data is passed, set the selected crop and management details
      if (cropName) {
        setSelectedCrop(cropName);
        const prefill = {
          variety: cropVariety || '',
          planting_date: plantedDate || '',
          crop_stage: cropStage || 'vegetative',
          irrigation_type: irrigationType || 'drip',
          fertilizer_input: fertilizerInput || 'medium',
          plant_density: plantDensity || ''
        };
        setCropManagementPrefill(prefill);
        setCropManagementData(prefill);
        // Use cropArea for drawn area if available
        if (cropArea && cropArea !== 'null' && cropArea !== '') {
          setDrawnArea({ area: parseFloat(cropArea) });
        }
      }
    }
  }, [searchParams]);

  const fetchEnvironmentalData = async () => {
    setIsLoadingEnvData(true);
    try {
      const data = await api.getLocationData(selectedLocation.lat, selectedLocation.lng);
      setEnvData(data);
    } catch (error) {
      console.error('Error fetching environmental data:', error);
    } finally {
      setIsLoadingEnvData(false);
    }
  };

  const handleLocationSelect = async (coords) => {
    try {
      // Reverse geocode
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&zoom=18&addressdetails=1`
      );
      const data = await response.json();

      const address = data.address || {};
      const locationName = address.village || address.neighbourhood ||
        address.hamlet || address.suburb || address.locality ||
        address.town || address.city || address.district ||
        address.state || data.display_name;

      const newLocation = {
        lat: coords.lat,
        lng: coords.lng,
        name: locationName
      };

      // If editing a farm and location changed, ask for confirmation
      if (editingFarm && (
        Math.abs(editingFarm.latitude - coords.lat) > 0.0001 ||
        Math.abs(editingFarm.longitude - coords.lng) > 0.0001
      )) {
        setPendingLocationChange(newLocation);
        setShowEditConfirm(true);
        return;
      }

      setSelectedLocation(newLocation);
      updateLocation(newLocation);
    } catch (error) {
      console.error('Error reverse geocoding:', error);
      setSelectedLocation({ ...coords, name: `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` });
    }
  };

  // Handle confirm edit location
  const handleConfirmEditLocation = async () => {
    if (!pendingLocationChange || !editingFarm) return;

    try {
      await api.updateFarm(editingFarm.id, {
        latitude: pendingLocationChange.lat,
        longitude: pendingLocationChange.lng,
        location_name: pendingLocationChange.name
      });

      setSelectedLocation(pendingLocationChange);
      updateLocation(pendingLocationChange);
      setEditingFarm({
        ...editingFarm,
        latitude: pendingLocationChange.lat,
        longitude: pendingLocationChange.lng
      });
      setShowEditConfirm(false);
      setPendingLocationChange(null);
    } catch (error) {
      console.error('Error updating farm location:', error);
      alert('Failed to update farm location');
    }
  };

  // Handle cancel edit
  const handleCancelEditLocation = () => {
    setShowEditConfirm(false);
    setPendingLocationChange(null);
    // Reset to original location
    if (editingFarm) {
      setSelectedLocation({
        lat: editingFarm.latitude,
        lng: editingFarm.longitude,
        name: editingFarm.name
      });
    }
  };

  // Handle inline farm save (when clicking Yes)
  const handleSaveFarmInline = async () => {
    if (!newFarmName.trim()) return;

    setIsSavingFarm(true);
    try {
      const result = await api.createFarm({
        name: newFarmName,
        latitude: selectedLocation.lat,
        longitude: selectedLocation.lng,
        location_name: selectedLocation.name,
        area_hectares: drawnArea?.area || null,
        boundary_geojson: drawnArea?.geometry || null,
        user_id: getUserId()
      });

      setFarmSaved(result.farm);
      setShowFarmNameInput(false);
      setNewFarmName('');
    } catch (error) {
      console.error('Error saving farm:', error);
      alert('Failed to save farm. Please try again.');
    } finally {
      setIsSavingFarm(false);
    }
  };

  const handleCropSelection = (e) => {
    const value = e.target.value;
    setSelectedCrop(value);
    if (value !== 'custom') {
      setCustomCropName('');
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadedFile(file);
    }
  };

  const handleGenerateYieldForecast = async () => {
    const cropName = selectedCrop === 'custom' ? customCropName : selectedCrop;

    if (!cropName) {
      alert('Please select a crop type first');
      return;
    }

    setIsGenerating(true);
    try {
      // Prepare request data in the format the backend expects
      const requestData = {
        crop_type: cropName,
        location: {
          lat: selectedLocation.lat,
          lng: selectedLocation.lng,
          name: selectedLocation.name
        },
        selected_area: drawnArea ? {
          area_hectares: parseFloat(drawnArea.area),
          coordinates: drawnArea.coordinates || []
        } : null,
        crop_management: cropManagementData,
        environmental_data: envData ? [
          { param: 'Temperature', value: `${envData.temperature || envData.current?.temperature || 28}°C` },
          { param: 'Humidity', value: `${envData.humidity || envData.current?.humidity || 65}%` },
          { param: 'NDVI', value: `${envData.ndvi || envData.current?.ndvi || 0.72}` },
          { param: 'Precipitation', value: `${envData.precipitation || envData.current?.precipitation || 0}mm` },
          { param: 'Soil Moisture', value: `${envData.soil_moisture || envData.current?.soil_moisture || 30}%` },
          { param: 'Wind Speed', value: `${envData.wind_speed || envData.current?.wind_speed || 10} km/h` }
        ] : []
      };

      console.log('Sending yield forecast request:', requestData);

      const result = await api.predictYield(requestData);
      console.log('Yield forecast result:', result);

      // Transform the response to match what the UI expects
      const newReport = {
        report: result.ai_report || result.report,
        estimated_yield: result.estimated_yield_kg_per_ha || result.estimated_yield,
        crop_type: cropName,
        area: drawnArea?.area || 10,
        yield_range: result.yield_range,
        confidence_level: result.confidence_level,
        ai_powered: result.ai_powered,
        generated_at: new Date().toISOString(),
        ...result
      };
      setYieldReport(newReport);
      setIsGenerating(false); // Set this early since the main operation succeeded

      // === Non-critical operations - run async without blocking or showing errors ===

      // Auto-save report to farm if farm is associated
      const targetFarmId = editingFarm?.id || farmSaved?.id;
      if (targetFarmId && newReport.report) {
        api.updateFarm(targetFarmId, {
          latest_yield_report: newReport.report,
          predicted_yield_kg: newReport.estimated_yield,
          last_report_date: newReport.generated_at
        }).then(() => {
          console.log(`✅ Report auto-saved to farm ${targetFarmId}`);
        }).catch(saveError => {
          console.error('Failed to auto-save report to farm:', saveError);
        });
      }

      // Initialize chat session for this report
      api.createChatSession().then(session => {
        setChatSessionId(session.id);
        setChatMessages([]);
      }).catch(chatError => {
        console.error('Failed to create chat session:', chatError);
      });

      // Trigger yield report notification
      const yieldValue = newReport.estimated_yield || 0;
      const farmName = editingFarm?.name || farmSaved?.name || selectedLocation.name;
      triggerYieldReportNotification(cropName, parseFloat(yieldValue) / 1000, farmName); // Convert kg/ha to tons/ha

      return; // Exit early - success!
    } catch (error) {
      console.error('Error generating yield forecast:', error);
      alert('Failed to generate forecast. Please try again.');
      setIsGenerating(false);
    }
  };

  const handleSendChatMessage = async () => {
    if (!chatInput.trim() || !chatSessionId) return;

    const userMessage = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsSendingMessage(true);

    try {
      // Build context from available data
      const context = {
        location: selectedLocation.name,
        yield_data: yieldReport ? 'Yield report generated' : 'No report yet', // Simplified
      };

      if (envData) {
        context.weather = {
          temperature: envData.current?.temperature,
          humidity: envData.current?.humidity,
          ndvi: envData.current?.ndvi
        };
      }

      const response = await api.sendChatMessage(chatSessionId, userMessage, context);
      setChatMessages(prev => [...prev, { role: 'assistant', content: response.response || response.ai_response }]);
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleCloseReport = () => {
    setYieldReport(null);
    setChatMessages([]);
    setChatSessionId(null);
  };

  // Download report as markdown file
  const handleDownloadReport = () => {
    if (!yieldReport) return;

    let content = `# Yield Forecast Report\n\n`;
    content += `**Generated:** ${new Date().toLocaleString()}\n\n`;
    content += `---\n\n`;

    if (yieldReport.report) {
      // Keep markdown format intact
      content += yieldReport.report;
    } else {
      content += `## Summary\n\n`;
      content += `- **Crop Type:** ${yieldReport.crop_type || 'N/A'}\n`;
      content += `- **Estimated Yield:** ${yieldReport.estimated_yield || 'N/A'} kg/ha\n`;
      content += `- **Area:** ${yieldReport.area || 'N/A'} hectares\n\n`;

      if (yieldReport.factors) {
        content += `## Key Factors\n\n`;
        Object.entries(yieldReport.factors).forEach(([key, value]) => {
          content += `- **${key}:** ${value}\n`;
        });
      }
    }

    // Download as markdown file
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yield-forecast-${selectedLocation.name?.split(',')[0] || 'report'}-${new Date().toISOString().split('T')[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Load user's farms when Save Farm modal opens
  const loadFarmsForModal = async () => {
    try {
      const result = await api.getFarms(getUserId());
      setFarms(result.farms || []);
    } catch (error) {
      console.error('Error loading farms:', error);
    }
  };

  // Handle Save as New Farm
  const handleSaveAsNewFarm = async () => {
    if (!newFarmName.trim()) return;

    setIsSavingFarm(true);
    try {
      const result = await api.createFarm({
        name: newFarmName,
        latitude: selectedLocation.lat,
        longitude: selectedLocation.lng,
        location_name: selectedLocation.name,
        area_hectares: drawnArea?.area || null,
        boundary_geojson: drawnArea?.geometry || null,
        user_id: getUserId()
      });

      setFarmSaved(result.farm);
      setShowSaveFarmModal(false);
      setNewFarmName('');
      // Farm saved - user can now generate report and add crop
    } catch (error) {
      console.error('Error saving farm:', error);
      alert('Failed to save farm. Please try again.');
    } finally {
      setIsSavingFarm(false);
    }
  };

  // Handle Add Crop to Farm
  const handleAddCropToFarm = async () => {
    const targetFarmId = farmSaved?.id || selectedFarmId;
    if (!targetFarmId) return;

    setIsAddingCrop(true);
    try {
      const cropName = selectedCrop === 'custom' ? customCropName : selectedCrop;

      await api.addCropToFarm(targetFarmId, {
        crop_name: cropName,
        area_hectares: drawnArea?.area || 10,
        current_stage: 'planning',
        predicted_yield_kg: yieldReport?.estimated_yield
          ? parseInt(yieldReport.estimated_yield) * (drawnArea?.area || 10)
          : null
      });

      setCropAdded(true);
      setShowAddCropModal(false);

      // Show success message
      setTimeout(() => {
        setCropAdded(false);
      }, 5000);
    } catch (error) {
      console.error('Error adding crop:', error);
      alert('Failed to add crop. Please try again.');
    } finally {
      setIsAddingCrop(false);
    }
  };

  // Open Save Farm modal
  const handleOpenSaveFarmModal = () => {
    setNewFarmName(`Farm - ${selectedLocation.name?.split(',')[0] || 'My Farm'}`);
    setShowSaveFarmModal(true);
  };

  // Open Add Crop modal for existing farm
  const handleOpenAddCropModal = () => {
    loadFarmsForModal();
    setShowAddCropModal(true);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4 md:space-y-6 animate-fade-in">
      {/* Header */}
      <div className="text-center mb-4 md:mb-8 px-4">
        <h1 className="text-3xl md:text-5xl font-bold mb-3 md:mb-5">
          <span className="text-gray-800 dark:text-gray-200">Yield Analysis & </span>
          <span className="text-green-600">Forecast</span>
        </h1>
        {isFarmMode && editingFarm ? (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl p-4 max-w-xl mx-auto text-white">
            <div className="flex items-center justify-center gap-3">
              <i className="fas fa-tractor text-2xl"></i>
              <div className="text-left">
                <p className="font-bold text-lg">{editingFarm.name}</p>
                <p className="text-sm text-white/80">
                  <i className="fas fa-map-marker-alt mr-1"></i>
                  {selectedLocation.name} • {drawnArea?.area || editingFarm.area_hectares || 0} hectares
                </p>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-base md:text-lg text-gray-600 dark:text-gray-400">
            Click on map to analyze location → View environmental data → Forecast yield
          </p>
        )}
      </div>

      {/* Map Section - Hidden in farm mode */}
      {!isFarmMode && (
        <div className="glass rounded-xl md:rounded-2xl p-4 md:p-6 card-bg mx-2 md:mx-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-200">
              <i className="fas fa-map-marker-alt text-green-500 mr-2"></i>
              {t('selectLocationArea')}
            </h2>
            <div className="flex items-center space-x-2">
              <span className="text-sm md:text-base px-4 py-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full font-medium">
                {selectedLocation.name}
              </span>
              <button
                onClick={() => setIsMapMaximized(true)}
                className="px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2 shadow-md"
              >
                <i className="fas fa-expand"></i>
                Fullscreen
              </button>
            </div>
          </div>

          {/* Map View Options */}
          <div className="flex items-center space-x-2 mb-3">
            <span className="text-sm text-gray-600 dark:text-gray-400">{t('mapView')}</span>
            {['standard', 'satellite', 'terrain'].map(view => (
              <button
                key={view}
                onClick={() => setMapView(view)}
                className={`px-4 py-1.5 text-sm rounded-lg transition-all ${mapView === view
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-500 hover:bg-gray-600 text-white'
                  }`}
              >
                <i className={`fas fa-${view === 'standard' ? 'map' : view === 'satellite' ? 'satellite' : 'mountain'} mr-1 text-white`}></i>
                {view.charAt(0).toUpperCase() + view.slice(1)}
              </button>
            ))}
          </div>

          <MapComponent
            key="main-map"
            selectedLocation={selectedLocation}
            onLocationSelect={handleLocationSelect}
            onAreaDrawn={setDrawnArea}
            isMaximized={false}
            currentView={mapView}
          />

          {/* Editing Farm Indicator */}
          {editingFarm && (
            <div className="mt-3 p-3 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-xl border-2 border-purple-200 dark:border-purple-500/30">
              <div className="flex items-center gap-2">
                <i className="fas fa-edit text-purple-600 dark:text-purple-400"></i>
                <span className="text-sm font-medium text-purple-800 dark:text-purple-200">
                  Editing: <strong>{editingFarm.name}</strong>
                </span>
                <button
                  onClick={() => {
                    setEditingFarm(null);
                    navigate('/yield-forecasting', { replace: true });
                  }}
                  className="ml-auto text-xs px-2 py-1 bg-purple-100 dark:bg-purple-800 text-purple-700 dark:text-purple-300 rounded hover:bg-purple-200 dark:hover:bg-purple-700"
                >
                  <i className="fas fa-times mr-1"></i>Exit Edit Mode
                </button>
              </div>
            </div>
          )}

          {drawnArea && (
            <div className="mt-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border-2 border-blue-200 dark:border-blue-500/30">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <p className="text-base font-medium text-blue-800 dark:text-blue-200">
                  <i className="fas fa-vector-square mr-2 text-blue-600 dark:text-blue-400"></i>
                  Selected Area: <span className="font-bold text-lg">{drawnArea.area}</span> hectares
                </p>

                {/* Add as Farmland Prompt - Not shown if editing existing farm */}
                {!farmSaved && !editingFarm && (
                  <>
                    {!showFarmNameInput ? (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Add as farmland?</span>
                        <button
                          onClick={() => {
                            setNewFarmName(`Farm - ${selectedLocation.name?.split(',')[0] || 'My Farm'}`);
                            setShowFarmNameInput(true);
                          }}
                          className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white text-sm font-semibold rounded-lg transition-all shadow-md flex items-center gap-1"
                        >
                          <i className="fas fa-check"></i>
                          Yes
                        </button>
                        <button
                          onClick={() => setDrawnArea(null)}
                          className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-semibold rounded-lg transition-all"
                        >
                          <i className="fas fa-times"></i>
                          No
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="text"
                          value={newFarmName}
                          onChange={(e) => setNewFarmName(e.target.value)}
                          placeholder="Enter farm name..."
                          className="px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 w-48"
                          autoFocus
                        />
                        <button
                          onClick={handleSaveFarmInline}
                          disabled={!newFarmName.trim() || isSavingFarm}
                          className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white text-sm font-semibold rounded-lg transition-all shadow-md flex items-center gap-1 disabled:opacity-50"
                        >
                          {isSavingFarm ? (
                            <><i className="fas fa-spinner fa-spin"></i> Saving...</>
                          ) : (
                            <><i className="fas fa-check"></i> Save</>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setShowFarmNameInput(false);
                            setNewFarmName('');
                          }}
                          className="px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm rounded-lg transition-all"
                        >
                          <i className="fas fa-times"></i>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Show saved status */}
                {farmSaved && (
                  <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
                    <i className="fas fa-check-circle"></i>
                    <span>Saved as <strong>{farmSaved.name}</strong></span>
                  </div>
                )}

                {/* Editing existing farm */}
                {editingFarm && (
                  <div className="flex items-center gap-2 text-sm text-purple-600 dark:text-purple-400">
                    <i className="fas fa-edit"></i>
                    <span>Part of <strong>{editingFarm.name}</strong></span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Crop Type Selection */}
          <div className="mt-4 glass rounded-xl p-3 md:p-4 card-bg">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base md:text-lg font-bold text-gray-800 dark:text-gray-200 flex items-center">
                <i className="fas fa-seedling text-green-500 mr-2"></i>
                {t('cropType')}
              </h3>
              {selectedCrop && (
                <span className="text-sm px-3 py-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full font-medium">
                  {t('selectedCrop')} {selectedCrop === 'custom' ? customCropName : selectedCrop}
                </span>
              )}
            </div>
            <div className="flex flex-col md:flex-row gap-3">
              <select
                value={selectedCrop}
                onChange={handleCropSelection}
                className="flex-1 px-4 py-2.5 text-base rounded-lg border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-green-500"
              >
                <option value="">{t('selectCrop')}</option>
                <optgroup label={t('cereals')}>
                  <option value="Wheat">Wheat</option>
                  <option value="Rice">Rice</option>
                  <option value="Corn">Corn</option>
                  <option value="Barley">Barley</option>
                  <option value="Oats">Oats</option>
                </optgroup>
                <optgroup label={t('vegetables')}>
                  <option value="Tomato">Tomato</option>
                  <option value="Potato">Potato</option>
                  <option value="Onion">Onion</option>
                  <option value="Carrot">Carrot</option>
                  <option value="Cabbage">Cabbage</option>
                </optgroup>
                <optgroup label={t('legumes')}>
                  <option value="Soybean">Soybean</option>
                  <option value="Chickpea">Chickpea</option>
                  <option value="Lentil">Lentil</option>
                  <option value="Bean">Bean</option>
                </optgroup>
                <optgroup label={t('fruits')}>
                  <option value="Apple">Apple</option>
                  <option value="Orange">Orange</option>
                  <option value="Banana">Banana</option>
                  <option value="Grapes">Grapes</option>
                </optgroup>
                <optgroup label={t('other')}>
                  <option value="custom">{t('customCrop')}</option>
                </optgroup>
              </select>
              {selectedCrop === 'custom' && (
                <input
                  type="text"
                  placeholder={t('enterCropName')}
                  value={customCropName}
                  onChange={(e) => setCustomCropName(e.target.value)}
                  className="px-4 py-2.5 text-sm rounded-lg border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-green-500"
                />
              )}
            </div>
          </div>

          {/* Crop Management Details */}
          <div className="mt-4">
            <CropManagementForm onUpdate={setCropManagementData} initialValues={cropManagementPrefill} />
          </div>
        </div>
      )}

      {/* Compact Crop Selector for Farm Mode */}
      {isFarmMode && (
        <div className="glass rounded-xl p-4 card-bg mx-2 md:mx-0">
          {/* Crop from farm indicator */}
          {searchParams.get('cropName') && (
            <div className="bg-emerald-50 dark:bg-emerald-500/10 rounded-lg p-3 mb-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center">
                <i className="fas fa-seedling text-white"></i>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Active Crop: {searchParams.get('cropName')}
                  {searchParams.get('variety') && <span className="font-normal text-sm ml-1">({searchParams.get('variety')})</span>}
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  {searchParams.get('cropArea')} ha • Stage: {searchParams.get('cropStage') || 'Planning'}
                  {searchParams.get('plantedDate') && <span> • Planted: {searchParams.get('plantedDate')}</span>}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-4 flex-wrap">
            <label className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
              <i className="fas fa-seedling text-green-500"></i>
              {searchParams.get('cropName') ? 'Forecast for:' : 'Select Crop:'}
            </label>
            <select
              value={selectedCrop}
              onChange={handleCropSelection}
              className="flex-1 min-w-[200px] px-4 py-2.5 rounded-lg border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200"
            >
              <option value="">Choose a crop...</option>
              {/* If there's a crop from farm, show it first */}
              {searchParams.get('cropName') && !['Wheat', 'Rice', 'Corn', 'Tomato', 'Potato', 'Soybean'].includes(searchParams.get('cropName')) && (
                <option value={searchParams.get('cropName')}>{searchParams.get('cropName')} (from farm)</option>
              )}
              <option value="Wheat">Wheat</option>
              <option value="Rice">Rice</option>
              <option value="Corn">Corn</option>
              <option value="Tomato">Tomato</option>
              <option value="Potato">Potato</option>
              <option value="Soybean">Soybean</option>
              <option value="custom">Other (Custom)</option>
            </select>
            {selectedCrop === 'custom' && (
              <input
                type="text"
                placeholder="Enter crop name"
                value={customCropName}
                onChange={(e) => setCustomCropName(e.target.value)}
                className="px-4 py-2.5 rounded-lg border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800"
              />
            )}
          </div>

          {/* Crop Management Details - Editable in farm mode */}
          <div className="mt-4">
            <CropManagementForm onUpdate={setCropManagementData} initialValues={cropManagementPrefill} />
          </div>
        </div>
      )}

      {/* Environmental Parameters */}
      <div className="glass rounded-xl p-3 md:p-4 card-bg mx-2 md:mx-0">
        <EnvironmentalParams
          params={envData}
          onUpdate={setEnvData}
          isLoading={isLoadingEnvData}
        />
      </div>

      {/* Yield Forecast Section */}
      <div className="glass rounded-xl md:rounded-2xl p-4 md:p-6 card-bg mx-2 md:mx-0">
        <h2 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4">
          <i className="fas fa-chart-line text-green-500 mr-2"></i>
          Yield Forecast & AI Analysis
        </h2>

        {/* Optional File Upload */}
        <details className="mb-4 border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
          <summary className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center justify-between text-base">
            <span className="flex items-center text-gray-700 dark:text-gray-300">
              <i className="fas fa-cloud-upload-alt text-blue-500 mr-2"></i>
              {t('uploadPreviousYield')}
              <span className="ml-2 text-sm px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                {t('optional')}
              </span>
            </span>
          </summary>
          <div className="p-4 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
            {uploadedFile && (
              <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                <i className="fas fa-check-circle mr-1 text-green-500"></i>
                File uploaded: {uploadedFile.name}
              </p>
            )}
          </div>
        </details>

        {/* Generate Forecast Button */}
        <div className="text-center">
          <button
            onClick={handleGenerateYieldForecast}
            disabled={isGenerating || !selectedCrop}
            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-8 md:px-12 py-3 md:py-4 rounded-xl font-semibold text-sm md:text-base shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {isGenerating ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Generating...
              </>
            ) : (
              <>
                <i className="fas fa-chart-line mr-2"></i>
                {t('generateYieldForecast')}
              </>
            )}
          </button>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            <i className="fas fa-info-circle mr-1 text-blue-500"></i>
            {t('worksWithWithout')}
          </p>
        </div>
      </div>

      {/* Fullscreen Map Modal - Like Reference */}
      {isMapMaximized && (
        <div className="fixed inset-0 z-[9999] flex flex-col bg-white dark:bg-zinc-900">
          {/* Dark Header Bar */}
          <div className="flex items-center justify-between px-4 py-3 bg-zinc-800 text-white">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <i className="fas fa-map-marked-alt"></i>
              Map View - Fullscreen
            </h3>
            <button
              onClick={() => setIsMapMaximized(false)}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2"
            >
              <i className="fas fa-times"></i>
              Close
            </button>
          </div>
          {/* Full Map Area */}
          <div className="flex-1">
            <MapComponent
              key="fullscreen-map"
              selectedLocation={selectedLocation}
              onLocationSelect={handleLocationSelect}
              onAreaDrawn={setDrawnArea}
              isMaximized={true}
              currentView={mapView}
            />
          </div>
        </div>
      )}

      {/* Yield Results Section */}
      {yieldReport && (
        <div className="bg-white dark:bg-zinc-900 rounded-xl p-4 md:p-6 border border-gray-200 dark:border-zinc-800 shadow-sm mx-2 md:mx-0 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center">
                <i className="fas fa-file-alt text-white text-lg"></i>
              </div>
              Yield Forecast Report
            </h3>
            <div className="flex gap-2 flex-wrap items-center">
              <button
                onClick={handleDownloadReport}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-base font-medium transition-all flex items-center gap-2 shadow-md"
              >
                <i className="fas fa-download"></i>
                Download
              </button>

              {/* Auto-saved indicator - Show if farm exists */}
              {(farmSaved || editingFarm) && (
                <span className="px-4 py-2.5 bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400 rounded-lg text-sm font-medium flex items-center gap-2">
                  <i className="fas fa-check-circle"></i>
                  Saved to {farmSaved?.name || editingFarm?.name}
                </span>
              )}

              {/* Add Crop to Farm - Show if farm exists but no crop was pre-selected */}
              {(farmSaved || editingFarm) && !searchParams.get('cropName') && yieldReport?.crop_type && (
                <button
                  onClick={() => {
                    const targetFarmId = farmSaved?.id || editingFarm?.id;
                    if (targetFarmId) {
                      // Add crop to farm
                      api.addCropToFarm(targetFarmId, {
                        crop_name: yieldReport.crop_type,
                        planted_date: new Date().toISOString().split('T')[0],
                        current_stage: 'vegetative',
                        area_hectares: drawnArea?.area || editingFarm?.area_hectares || 1
                      }).then(() => {
                        setCropAdded(true);
                      }).catch(err => {
                        console.error('Failed to add crop:', err);
                      });
                    }
                  }}
                  disabled={cropAdded}
                  className={`px-5 py-2.5 rounded-lg text-base font-medium transition-all flex items-center gap-2 shadow-md ${cropAdded
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-amber-500 hover:bg-amber-600 text-white'
                    }`}
                >
                  <i className={`fas ${cropAdded ? 'fa-check' : 'fa-seedling'}`}></i>
                  {cropAdded ? 'Crop Added' : `Add ${yieldReport.crop_type} to Farm`}
                </button>
              )}

              <button
                onClick={() => setShowReportModal(true)}
                className="px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-base font-medium transition-all flex items-center gap-2 shadow-md"
              >
                <i className="fas fa-expand-alt"></i>
                View Full Report
              </button>

              <button
                onClick={handleCloseReport}
                className="px-5 py-2.5 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-300 rounded-lg text-base font-medium transition-all"
              >
                <i className="fas fa-times mr-1"></i>
                Clear
              </button>
            </div>
          </div>

          {/* Report Content - Well Formatted with Markdown Support */}
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-500/10 dark:to-teal-500/10 rounded-2xl p-6 border-2 border-emerald-200 dark:border-emerald-500/30 shadow-lg">
            <div className="prose prose-base dark:prose-invert max-w-none prose-table:w-full prose-table:border-collapse prose-th:bg-emerald-100 prose-th:dark:bg-emerald-800 prose-th:p-2 prose-th:border prose-th:border-emerald-200 prose-td:p-2 prose-td:border prose-td:border-emerald-200 prose-headings:text-emerald-700 prose-headings:dark:text-emerald-300">
              {yieldReport.report ? (
                <div
                  className="text-gray-800 dark:text-gray-200 leading-relaxed yield-report-content"
                  dangerouslySetInnerHTML={{ __html: parseMarkdown(yieldReport.report) }}
                />
              ) : (
                <div className="space-y-4 text-gray-800 dark:text-gray-200">
                  <div className="flex items-center gap-3 pb-3 border-b border-emerald-200 dark:border-emerald-500/30">
                    <i className="fas fa-chart-line text-emerald-600 text-2xl"></i>
                    <h3 className="text-xl font-bold">Yield Forecast Report</h3>
                  </div>

                  {yieldReport.estimated_yield && (
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-md border border-gray-200 dark:border-slate-700">
                      <p className="text-base text-gray-600 dark:text-gray-400 mb-1">Estimated Yield</p>
                      <p className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">{yieldReport.estimated_yield} kg/ha</p>
                    </div>
                  )}

                  {yieldReport.crop_type && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-white dark:bg-slate-800 rounded-lg p-3 border border-gray-200 dark:border-slate-700">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Crop Type</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{yieldReport.crop_type}</p>
                      </div>
                      <div className="bg-white dark:bg-slate-800 rounded-lg p-3 border border-gray-200 dark:border-slate-700">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Area</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{yieldReport.area || '--'} ha</p>
                      </div>
                    </div>
                  )}

                  {yieldReport.factors && (
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-200 dark:border-slate-700">
                      <p className="text-base font-bold mb-2">Key Factors</p>
                      <ul className="space-y-1 text-base">
                        {Object.entries(yieldReport.factors).map(([key, value]) => (
                          <li key={key} className="flex justify-between">
                            <span className="text-gray-600 dark:text-gray-400">{key}:</span>
                            <span className="font-semibold">{value}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="text-sm text-gray-500 dark:text-gray-400 mt-4 p-3 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                    <pre className="whitespace-pre-wrap font-mono text-sm text-gray-900 dark:text-slate-300">{JSON.stringify(yieldReport, null, 2)}</pre>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* AI Chat for Discussion */}
          <div className="glass rounded-lg overflow-hidden border border-purple-200 dark:border-purple-700">
            <div className="bg-gradient-to-r from-purple-500 to-pink-500 px-3 py-2">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 bg-white/20 rounded-full flex items-center justify-center">
                  <i className="fas fa-robot text-white text-sm"></i>
                </div>
                <h4 className="text-base font-semibold text-white">Discuss with AI</h4>
              </div>
            </div>

            <div className="p-3 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
              <div className="space-y-2 mb-3 max-h-60 overflow-y-auto">
                {chatMessages.map((msg, index) => (
                  <div
                    key={index}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] px-4 py-2.5 rounded-lg text-sm ${msg.role === 'user'
                        ? 'bg-purple-500 text-white'
                        : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white'
                        }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isSendingMessage && (
                  <div className="flex justify-start">
                    <div className="bg-white dark:bg-gray-800 px-3 py-2 rounded-lg">
                      <LoadingSpinner size="sm" message="" />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex space-x-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendChatMessage()}
                  placeholder="Ask about the forecast..."
                  className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                  disabled={isSendingMessage}
                />
                <button
                  onClick={handleSendChatMessage}
                  disabled={!chatInput.trim() || isSendingMessage}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white rounded-lg text-sm font-bold shadow-lg hover:shadow-xl transition-all"
                >
                  <i className="fas fa-paper-plane text-white"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save Farm Modal */}
      {showSaveFarmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fade-in">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center">
                <i className="fas fa-tractor text-white"></i>
              </div>
              Save as New Farm
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Farm Name</label>
                <input
                  type="text"
                  value={newFarmName}
                  onChange={(e) => setNewFarmName(e.target.value)}
                  placeholder="e.g., North Field, Main Farm"
                  className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
                />
              </div>

              <div className="bg-gray-50 dark:bg-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <i className="fas fa-map-marker-alt text-red-500"></i>
                  <span className="text-gray-600 dark:text-gray-400">Location:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{selectedLocation.name}</span>
                </div>
                {drawnArea?.area && (
                  <div className="flex items-center gap-2 text-sm">
                    <i className="fas fa-vector-square text-blue-500"></i>
                    <span className="text-gray-600 dark:text-gray-400">Area:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{drawnArea.area} hectares</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowSaveFarmModal(false)}
                className="flex-1 px-4 py-2.5 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveAsNewFarm}
                disabled={!newFarmName.trim() || isSavingFarm}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSavingFarm ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    Saving...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check"></i>
                    Create Farm
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Crop Modal */}
      {showAddCropModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fade-in">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center">
                <i className="fas fa-seedling text-white"></i>
              </div>
              Add Crop to Farm
            </h3>

            <div className="space-y-4">
              {/* If we just created a farm, show that */}
              {farmSaved ? (
                <div className="bg-emerald-50 dark:bg-emerald-500/10 rounded-xl p-3 border border-emerald-200 dark:border-emerald-500/30">
                  <p className="text-sm text-emerald-700 dark:text-emerald-300">
                    <i className="fas fa-check-circle mr-1"></i>
                    Adding to: <strong>{farmSaved.name}</strong>
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Farm</label>
                  <select
                    value={selectedFarmId || ''}
                    onChange={(e) => setSelectedFarmId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                  >
                    <option value="">Select a farm...</option>
                    {farms.map(farm => (
                      <option key={farm.id} value={farm.id}>{farm.name} - {farm.location_name}</option>
                    ))}
                  </select>
                  {farms.length === 0 && (
                    <p className="text-sm text-gray-500 mt-1">No farms found. Create one first!</p>
                  )}
                </div>
              )}

              <div className="bg-gray-50 dark:bg-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <i className="fas fa-seedling text-green-500"></i>
                  <span className="text-gray-600 dark:text-gray-400">Crop:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {selectedCrop === 'custom' ? customCropName : selectedCrop}
                  </span>
                </div>
                {drawnArea?.area && (
                  <div className="flex items-center gap-2 text-sm">
                    <i className="fas fa-vector-square text-blue-500"></i>
                    <span className="text-gray-600 dark:text-gray-400">Area:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{drawnArea.area} hectares</span>
                  </div>
                )}
                {yieldReport?.estimated_yield && (
                  <div className="flex items-center gap-2 text-sm">
                    <i className="fas fa-chart-line text-emerald-500"></i>
                    <span className="text-gray-600 dark:text-gray-400">Predicted Yield:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{yieldReport.estimated_yield} kg/ha</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={() => {
                  setShowAddCropModal(false);
                  setFarmSaved(null);
                }}
                className="flex-1 px-4 py-2.5 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Skip
              </button>
              <button
                onClick={handleAddCropToFarm}
                disabled={(!farmSaved && !selectedFarmId) || isAddingCrop}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isAddingCrop ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    Adding...
                  </>
                ) : (
                  <>
                    <i className="fas fa-plus"></i>
                    Add Crop
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Location Confirmation Modal */}
      {showEditConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-fade-in">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center">
                <i className="fas fa-map-marker-alt text-white"></i>
              </div>
              Update Farm Location?
            </h3>

            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              You've moved the map point for <strong>{editingFarm?.name}</strong>.
              Do you want to update the farm location to this new position?
            </p>

            <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-3 mb-4 text-sm">
              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                <i className="fas fa-map-pin text-red-500"></i>
                <span>New location: {pendingLocationChange?.name}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleCancelEditLocation}
                className="flex-1 px-4 py-2.5 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmEditLocation}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
              >
                <i className="fas fa-check"></i>
                Yes, Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Viewer Modal */}
      <ReportViewerModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        reportContent={yieldReport?.report}
        farmName={editingFarm?.name || farmSaved?.name || selectedLocation?.name}
        predictedYield={yieldReport?.estimated_yield}
        reportDate={yieldReport?.generated_at}
        onDownload={handleDownloadReport}
      />
    </div>
  );
};

export default YieldForecasting;

