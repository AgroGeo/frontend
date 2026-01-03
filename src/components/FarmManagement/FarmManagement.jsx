import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@contexts/UserContext';
import api from '@services/api';
import ReportViewerModal from '@components/common/ReportViewerModal';

// Stage configuration with icons and colors
const STAGES = [
    { id: 'planning', label: 'Planning', icon: 'fa-clipboard-list', color: 'gray' },
    { id: 'land_prep', label: 'Land Prep', icon: 'fa-tractor', color: 'amber' },
    { id: 'seeding', label: 'Seeding', icon: 'fa-seedling', color: 'lime' },
    { id: 'germination', label: 'Germination', icon: 'fa-spa', color: 'green' },
    { id: 'vegetative', label: 'Vegetative', icon: 'fa-leaf', color: 'emerald' },
    { id: 'flowering', label: 'Flowering', icon: 'fa-fan', color: 'pink' },
    { id: 'fruiting', label: 'Fruiting', icon: 'fa-apple-alt', color: 'orange' },
    { id: 'maturation', label: 'Maturation', icon: 'fa-wheat-awn', color: 'yellow' },
    { id: 'harvest_ready', label: 'Harvest Ready', icon: 'fa-check-circle', color: 'emerald' },
    { id: 'harvested', label: 'Harvested', icon: 'fa-truck', color: 'blue' },
];

const ACTIVITY_TYPES = [
    { id: 'irrigation', label: 'Irrigation', icon: 'fa-tint', color: 'blue' },
    { id: 'fertilizer', label: 'Fertilizer', icon: 'fa-flask', color: 'green' },
    { id: 'pesticide', label: 'Pesticide', icon: 'fa-bug', color: 'red' },
    { id: 'weeding', label: 'Weeding', icon: 'fa-seedling', color: 'amber' },
    { id: 'pruning', label: 'Pruning', icon: 'fa-cut', color: 'purple' },
    { id: 'observation', label: 'Observation', icon: 'fa-eye', color: 'cyan' },
];

const getStageIndex = (stageId) => STAGES.findIndex(s => s.id === stageId);
const getStageColor = (stageId) => {
    const stage = STAGES.find(s => s.id === stageId);
    return stage?.color || 'gray';
};

const FarmManagement = () => {
    const navigate = useNavigate();
    const { getUserId } = useUser();

    const [farms, setFarms] = useState([]);
    const [selectedFarm, setSelectedFarm] = useState(null);
    const [farmDashboard, setFarmDashboard] = useState(null);
    const [activities, setActivities] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingDetails, setIsLoadingDetails] = useState(false);
    const [error, setError] = useState('');

    // Modals
    const [showAddCropModal, setShowAddCropModal] = useState(false);
    const [showLogActivityModal, setShowLogActivityModal] = useState(false);
    const [showStageModal, setShowStageModal] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [showEditCropModal, setShowEditCropModal] = useState(false);
    const [selectedCrop, setSelectedCrop] = useState(null);

    // Edit crop details form
    const [editCropDetails, setEditCropDetails] = useState({
        variety: '',
        planted_date: '',
        irrigation_type: 'drip',
        fertilizer_input: 'medium',
        plant_density: ''
    });

    // New crop form
    const [newCrop, setNewCrop] = useState({
        crop_name: '',
        variety: '',
        area_hectares: '',
        planted_date: '',
        expected_harvest_date: '',
        current_stage: 'planning',
        irrigation_type: 'drip',
        fertilizer_input: 'medium',
        plant_density: ''
    });

    // Activity form
    const [newActivity, setNewActivity] = useState({
        activity_type: 'irrigation',
        title: '',
        description: ''
    });

    // Load farms on mount
    useEffect(() => {
        loadFarms();
    }, []);

    const loadFarms = async () => {
        setIsLoading(true);
        try {
            const result = await api.getFarms(getUserId());
            setFarms(result.farms || []);

            // Auto-select primary farm or first farm
            if (result.farms?.length > 0) {
                const primary = result.farms.find(f => f.is_primary) || result.farms[0];
                selectFarm(primary);
            }
        } catch (err) {
            console.error('Error loading farms:', err);
            setError('Failed to load farms');
        } finally {
            setIsLoading(false);
        }
    };

    const selectFarm = async (farm) => {
        setSelectedFarm(farm);
        setIsLoadingDetails(true);

        try {
            const [dashboard, activityData] = await Promise.all([
                api.getFarmDashboard(farm.id),
                api.getFarmActivities(farm.id)
            ]);

            // Parse crop details from notes (stored as JSON) to get irrigation, fertilizer, etc.
            if (dashboard.crops) {
                dashboard.crops = dashboard.crops.map(crop => {
                    let details = {};
                    if (crop.notes) {
                        try {
                            details = typeof crop.notes === 'string' ? JSON.parse(crop.notes) : crop.notes;
                        } catch (e) {
                            // Notes might be plain text
                        }
                    }
                    return {
                        ...crop,
                        irrigation_type: details.irrigation_type || crop.irrigation_type || 'none',
                        fertilizer_input: details.fertilizer_input || crop.fertilizer_input || 'none',
                        plant_density: details.plant_density || crop.plant_density || '',
                    };
                });
            }

            setFarmDashboard(dashboard);
            setActivities(activityData.activities || []);
        } catch (err) {
            console.error('Error loading farm details:', err);
        } finally {
            setIsLoadingDetails(false);
        }
    };

    const handleAddCrop = async () => {
        if (!selectedFarm || !newCrop.crop_name || !newCrop.area_hectares) return;

        try {
            await api.addCropToFarm(selectedFarm.id, newCrop);
            setShowAddCropModal(false);
            setNewCrop({
                crop_name: '',
                variety: '',
                area_hectares: '',
                planted_date: '',
                expected_harvest_date: '',
                current_stage: 'planning',
                irrigation_type: 'drip',
                fertilizer_input: 'medium',
                plant_density: ''
            });
            selectFarm(selectedFarm); // Refresh
        } catch (err) {
            console.error('Error adding crop:', err);
            alert('Failed to add crop. Please try again.');
        }
    };

    const handleUpdateStage = async (newStage) => {
        if (!selectedFarm || !selectedCrop) return;

        try {
            await api.updateCropStage(selectedFarm.id, selectedCrop.id, newStage);
            setShowStageModal(false);
            setSelectedCrop(null);
            selectFarm(selectedFarm); // Refresh
        } catch (err) {
            console.error('Error updating stage:', err);
        }
    };

    const handleLogActivity = async () => {
        if (!selectedFarm || !selectedCrop || !newActivity.activity_type) return;

        try {
            await api.logCropActivity(
                selectedFarm.id,
                selectedCrop.id,
                newActivity.activity_type,
                newActivity.title,
                newActivity.description
            );
            setShowLogActivityModal(false);
            setNewActivity({ activity_type: 'irrigation', title: '', description: '' });
            selectFarm(selectedFarm); // Refresh
        } catch (err) {
            console.error('Error logging activity:', err);
        }
    };

    // Save crop management details (variety, planting date, irrigation, etc.)
    const handleSaveCropDetails = async () => {
        if (!selectedFarm || !selectedCrop) return;

        try {
            // Call API to persist changes
            await api.updateCropDetails(selectedFarm.id, selectedCrop.id, editCropDetails);

            setShowEditCropModal(false);

            // Update local state to reflect changes immediately
            // We update the specific crop in the dashboard data
            const updatedCrops = farmDashboard.crops.map(c =>
                c.id === selectedCrop.id ? { ...c, ...editCropDetails } : c
            );
            setFarmDashboard(prev => ({ ...prev, crops: updatedCrops }));

            // Re-select farm to ensure sync if needed, but local update is faster
        } catch (err) {
            console.error('Error saving crop details:', err);
            alert('Failed to save crop details. Please try again.');
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <i className="fas fa-spinner fa-spin text-4xl text-emerald-500 mb-4"></i>
                    <p className="text-gray-600 dark:text-gray-400">Loading your farms...</p>
                </div>
            </div>
        );
    }

    if (farms.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
                <div className="w-24 h-24 bg-emerald-100 dark:bg-emerald-500/20 rounded-full flex items-center justify-center mb-6">
                    <i className="fas fa-tractor text-4xl text-emerald-500"></i>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No Farms Yet</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md">
                    Create your first farm to start tracking crops, managing activities, and getting personalized recommendations.
                </p>
                <button
                    onClick={() => navigate('/yield-forecasting')}
                    className="px-6 py-3 bg-emerald-500 text-white font-semibold rounded-xl hover:bg-emerald-600 flex items-center gap-2"
                >
                    <i className="fas fa-plus"></i>
                    Create Farm in Yield Forecasting
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                            <i className="fas fa-tractor text-white"></i>
                        </div>
                        Farm Management
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your farms, crops, and activities</p>
                </div>

                {/* Farm Selector */}
                <div className="flex items-center gap-2">
                    <select
                        value={selectedFarm?.id || ''}
                        onChange={(e) => {
                            const farm = farms.find(f => f.id === parseInt(e.target.value));
                            if (farm) selectFarm(farm);
                        }}
                        className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
                    >
                        {farms.map(farm => (
                            <option key={farm.id} value={farm.id}>
                                {farm.name} {farm.is_primary ? '(Primary)' : ''}
                            </option>
                        ))}
                    </select>
                    <button
                        onClick={() => navigate('/yield-forecasting')}
                        className="px-4 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600"
                    >
                        <i className="fas fa-plus mr-1"></i> New Farm
                    </button>
                </div>
            </div>

            {/* Farm Overview Card */}
            {selectedFarm && (
                <div className="bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl p-5 text-white shadow-lg">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-2xl font-bold mb-1">{selectedFarm.name}</h2>
                            <p className="text-white/80 flex items-center gap-2">
                                <i className="fas fa-map-marker-alt"></i>
                                {selectedFarm.location_name}
                            </p>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="text-center">
                                <p className="text-3xl font-bold">{farmDashboard?.stats?.total_crops || 0}</p>
                                <p className="text-sm text-white/80">Crops</p>
                            </div>
                            <div className="text-center">
                                <p className="text-3xl font-bold">{farmDashboard?.stats?.total_area?.toFixed(1) || 0}</p>
                                <p className="text-sm text-white/80">Hectares</p>
                            </div>
                            <div className="text-center">
                                <p className="text-3xl font-bold">{farmDashboard?.today_actions?.length || 0}</p>
                                <p className="text-sm text-white/80">Actions</p>
                            </div>
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-2 mt-4 pt-4 border-t border-white/20">
                        <button
                            onClick={() => {
                                // Find active (non-harvested) crop for this farm
                                const activeCrop = farmDashboard?.crops?.find(c => c.current_stage !== 'harvested');

                                // Build params with farm and crop data
                                const params = new URLSearchParams({
                                    farmId: selectedFarm.id,
                                    farmName: selectedFarm.name,
                                    lat: selectedFarm.latitude,
                                    lng: selectedFarm.longitude,
                                    area: selectedFarm.area_hectares || '',
                                    mode: 'farm'
                                });

                                // If there's an active crop, pass its data
                                if (activeCrop) {
                                    params.set('cropName', activeCrop.crop_name);
                                    params.set('cropId', activeCrop.id);
                                    params.set('variety', activeCrop.variety || '');
                                    params.set('plantedDate', activeCrop.planted_date || '');
                                    params.set('cropStage', activeCrop.current_stage || '');
                                    params.set('cropArea', activeCrop.area_hectares || '');
                                    params.set('irrigationType', activeCrop.irrigation_type || 'drip');
                                    params.set('fertilizerInput', activeCrop.fertilizer_input || 'medium');
                                    params.set('plantDensity', activeCrop.plant_density || '');
                                }

                                navigate(`/yield-forecasting?${params.toString()}`);
                            }}
                            className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium flex items-center gap-2 transition-all"
                        >
                            <i className="fas fa-chart-line"></i>
                            Yield Forecast
                        </button>
                    </div>
                </div>
            )}

            {/* Today's Actions */}
            {farmDashboard?.today_actions?.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-gray-200 dark:border-slate-800">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                        <i className="fas fa-tasks text-amber-500"></i>
                        Today's Actions
                    </h3>
                    <div className="grid gap-2">
                        {farmDashboard.today_actions.map((action, i) => (
                            <div key={i} className={`p-3 rounded-xl border-l-4 ${action.priority === 'high' ? 'border-red-500 bg-red-50 dark:bg-red-500/10' :
                                action.priority === 'medium' ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/10' :
                                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'
                                }`}>
                                <div className="flex items-center gap-3">
                                    <i className={`fas ${action.icon} text-${action.color}-500 text-xl`}></i>
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-white">{action.title}</p>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">{action.description}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Active Crops */}
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-gray-200 dark:border-slate-800">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                    <i className="fas fa-seedling text-emerald-500"></i>
                    Active Crops
                </h3>


                {isLoadingDetails ? (
                    <div className="text-center py-8">
                        <i className="fas fa-spinner fa-spin text-2xl text-emerald-500"></i>
                    </div>
                ) : farmDashboard?.crops?.length > 0 ? (
                    <div className="space-y-4">
                        {farmDashboard.crops.map((crop, i) => (
                            <div key={crop.id || i} className="bg-gray-50 dark:bg-slate-800 rounded-xl p-4">
                                {/* Crop Header */}
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-12 h-12 bg-${getStageColor(crop.current_stage)}-100 dark:bg-${getStageColor(crop.current_stage)}-500/20 rounded-xl flex items-center justify-center`}>
                                            <i className={`fas fa-wheat-awn text-${getStageColor(crop.current_stage)}-600 dark:text-${getStageColor(crop.current_stage)}-400 text-xl`}></i>
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-gray-900 dark:text-white">{crop.crop_name}</h4>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                                {crop.variety ? `${crop.variety} • ` : ''}{crop.area_hectares} ha
                                            </p>
                                        </div>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-sm font-medium bg-${getStageColor(crop.current_stage)}-100 text-${getStageColor(crop.current_stage)}-700 dark:bg-${getStageColor(crop.current_stage)}-500/20 dark:text-${getStageColor(crop.current_stage)}-400`}>
                                        {crop.current_stage_display || crop.current_stage}
                                    </span>
                                </div>

                                {/* Stage Progress */}
                                <div className="mb-3">
                                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                                        <span>Progress</span>
                                        <span>{crop.growth_progress || 0}%</span>
                                    </div>
                                    <div className="h-2 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all"
                                            style={{ width: `${crop.growth_progress || 0}%` }}
                                        ></div>
                                    </div>
                                </div>

                                {/* Stage Timeline */}
                                <div className="flex items-center justify-between mb-4 overflow-x-auto pb-2">
                                    {STAGES.slice(0, 7).map((stage, idx) => {
                                        const currentIdx = getStageIndex(crop.current_stage);
                                        const isComplete = idx < currentIdx;
                                        const isCurrent = idx === currentIdx;

                                        return (
                                            <div key={stage.id} className="flex flex-col items-center min-w-[40px]">
                                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${isComplete ? 'bg-emerald-500 text-white' :
                                                    isCurrent ? 'bg-amber-500 text-white ring-2 ring-amber-300' :
                                                        'bg-gray-200 dark:bg-slate-700 text-gray-400'
                                                    }`}>
                                                    {isComplete ? <i className="fas fa-check"></i> : idx + 1}
                                                </div>
                                                <span className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 text-center">{stage.label}</span>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Crop Stats */}
                                <div className="grid grid-cols-3 gap-2 mb-3">
                                    <div className="bg-white dark:bg-slate-900 rounded-lg p-2 text-center">
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Days Planted</p>
                                        <p className="text-lg font-bold text-gray-900 dark:text-white">{crop.days_since_planting || 0}</p>
                                    </div>
                                    <div className="bg-white dark:bg-slate-900 rounded-lg p-2 text-center">
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Until Harvest</p>
                                        <p className="text-lg font-bold text-gray-900 dark:text-white">{crop.days_until_harvest ?? '—'}</p>
                                    </div>
                                    <div className="bg-white dark:bg-slate-900 rounded-lg p-2 text-center">
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Health</p>
                                        <p className={`text-lg font-bold ${crop.health === 'healthy' ? 'text-emerald-500' :
                                            crop.health === 'moderate' ? 'text-amber-500' : 'text-red-500'
                                            }`}>{crop.health || '—'}</p>
                                    </div>
                                </div>


                                {/* Management Details */}
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1 mb-3 text-xs bg-gray-100 dark:bg-slate-700/50 rounded-lg p-2 border border-gray-200 dark:border-slate-700">
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-500 dark:text-gray-400">Irrigation:</span>
                                        <span className="font-medium text-gray-900 dark:text-white capitalize">{crop.irrigation_type || 'None'}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-500 dark:text-gray-400">Fertilizer:</span>
                                        <span className="font-medium text-gray-900 dark:text-white capitalize">{crop.fertilizer_input || 'None'}</span>
                                    </div>
                                    {crop.plant_density && (
                                        <div className="flex justify-between items-center col-span-2 border-t border-gray-200 dark:border-slate-600 pt-1 mt-1">
                                            <span className="text-gray-500 dark:text-gray-400">Plant Density:</span>
                                            <span className="font-medium text-gray-900 dark:text-white">{crop.plant_density} pl/ha</span>
                                        </div>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-2 flex-wrap">
                                    <button
                                        onClick={() => {
                                            setSelectedCrop(crop);
                                            setShowStageModal(true);
                                        }}
                                        className="flex-1 px-3 py-2 bg-emerald-500 text-white rounded-lg text-sm hover:bg-emerald-600 flex items-center justify-center gap-1"
                                    >
                                        <i className="fas fa-arrow-right"></i> Update Stage
                                    </button>
                                    <button
                                        onClick={() => {
                                            setSelectedCrop(crop);
                                            // Pre-fill the edit form with existing values
                                            setEditCropDetails({
                                                variety: crop.variety || '',
                                                planted_date: crop.planted_date || '',
                                                irrigation_type: crop.irrigation_type || 'drip',
                                                fertilizer_input: crop.fertilizer_input || 'medium',
                                                plant_density: crop.plant_density || ''
                                            });
                                            setShowEditCropModal(true);
                                        }}
                                        className="flex-1 px-3 py-2 bg-purple-500 text-white rounded-lg text-sm hover:bg-purple-600 flex items-center justify-center gap-1"
                                    >
                                        <i className="fas fa-clipboard-list"></i> Crop & Management Details
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        <i className="fas fa-seedling text-4xl mb-2"></i>
                        <p>No crops yet. Add your first crop!</p>
                    </div>
                )}
            </div>

            {/* Yield Reports Section - Always visible */}
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-gray-200 dark:border-slate-800">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                    <i className="fas fa-file-alt text-emerald-500"></i>
                    Yield Reports
                </h3>

                {/* Debug info - remove after testing */}
                {console.log('selectedFarm report data:', {
                    latest_yield_report: selectedFarm?.latest_yield_report?.substring(0, 50),
                    predicted_yield_kg: selectedFarm?.predicted_yield_kg,
                    last_report_date: selectedFarm?.last_report_date
                })}

                {selectedFarm?.latest_yield_report ? (
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-500/10 dark:to-teal-500/10 rounded-xl p-4 border border-emerald-200 dark:border-emerald-500/30">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-500/20 rounded-lg flex items-center justify-center">
                                    <i className="fas fa-chart-line text-emerald-600 dark:text-emerald-400"></i>
                                </div>
                                <div>
                                    <p className="font-semibold text-gray-900 dark:text-white">Latest Yield Forecast</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        {selectedFarm.last_report_date
                                            ? new Date(selectedFarm.last_report_date).toLocaleDateString()
                                            : 'Recently generated'}
                                    </p>
                                </div>
                            </div>
                            {selectedFarm.predicted_yield_kg && (
                                <div className="text-right">
                                    <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                        {selectedFarm.predicted_yield_kg}
                                    </p>
                                    <p className="text-xs text-gray-500">kg/ha</p>
                                </div>
                            )}
                        </div>

                        {/* Report Preview */}
                        <div className="bg-white/80 dark:bg-slate-800/80 rounded-lg p-3 text-sm text-gray-700 dark:text-gray-300 max-h-32 overflow-hidden relative">
                            <div className="line-clamp-3">
                                {selectedFarm.latest_yield_report.substring(0, 300)}...
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white dark:from-slate-800 to-transparent"></div>
                        </div>

                        {/* Report Actions */}
                        <div className="flex gap-2 mt-3">
                            <button
                                onClick={() => setShowReportModal(true)}
                                className="flex-1 px-3 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 flex items-center justify-center gap-1"
                            >
                                <i className="fas fa-expand-alt"></i> View Full Report
                            </button>
                            <button
                                onClick={() => {
                                    // Navigate to yield forecasting with report preview
                                    const params = new URLSearchParams({
                                        farmId: selectedFarm.id,
                                        farmName: selectedFarm.name,
                                        lat: selectedFarm.latitude,
                                        lng: selectedFarm.longitude,
                                        mode: 'farm'
                                    });
                                    navigate(`/yield-forecasting?${params.toString()}`);
                                }}
                                className="flex-1 px-3 py-2 bg-emerald-500 text-white rounded-lg text-sm hover:bg-emerald-600 flex items-center justify-center gap-1"
                            >
                                <i className="fas fa-sync-alt"></i> New Forecast
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-6 text-gray-500 dark:text-gray-400">
                        <i className="fas fa-chart-line text-4xl mb-3 text-gray-300 dark:text-gray-600"></i>
                        <p className="mb-3">No yield reports yet for this farm.</p>
                        <button
                            onClick={() => {
                                const params = new URLSearchParams({
                                    farmId: selectedFarm.id,
                                    farmName: selectedFarm.name,
                                    lat: selectedFarm.latitude,
                                    lng: selectedFarm.longitude,
                                    mode: 'farm'
                                });
                                navigate(`/yield-forecasting?${params.toString()}`);
                            }}
                            className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm hover:bg-emerald-600 inline-flex items-center gap-2"
                        >
                            <i className="fas fa-chart-line"></i> Generate Yield Forecast
                        </button>
                    </div>
                )}
            </div>

            {/* Activity Timeline */}
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-gray-200 dark:border-slate-800">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <i className="fas fa-history text-blue-500"></i>
                    Activity Timeline
                </h3>

                {activities.length > 0 ? (
                    <div className="space-y-3">
                        {activities.slice(0, 10).map((activity, i) => (
                            <div key={activity.id || i} className="flex items-start gap-3 p-2 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-lg">
                                <div className={`w-8 h-8 rounded-full bg-${activity.activity_type === 'irrigation' ? 'blue' :
                                    activity.activity_type === 'fertilizer' ? 'green' :
                                        activity.activity_type === 'stage_change' ? 'amber' : 'gray'
                                    }-100 dark:bg-opacity-20 flex items-center justify-center`}>
                                    <i className={`fas ${activity.activity_type === 'irrigation' ? 'fa-tint text-blue-500' :
                                        activity.activity_type === 'fertilizer' ? 'fa-flask text-green-500' :
                                            activity.activity_type === 'stage_change' ? 'fa-arrow-right text-amber-500' :
                                                'fa-check text-gray-500'
                                        }`}></i>
                                </div>
                                <div className="flex-1">
                                    <p className="font-medium text-gray-900 dark:text-white text-sm">{activity.title}</p>
                                    {activity.description && (
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{activity.description}</p>
                                    )}
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                                        {new Date(activity.performed_at).toLocaleDateString()} at {new Date(activity.performed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center py-4 text-gray-500 dark:text-gray-400">No activities yet.</p>
                )}
            </div>



            {/* Update Stage Modal */}
            {
                showStageModal && selectedCrop && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                                Update Stage: {selectedCrop.crop_name}
                            </h3>

                            <div className="grid grid-cols-2 gap-2">
                                {STAGES.map(stage => {
                                    const isCurrent = stage.id === selectedCrop.current_stage;
                                    return (
                                        <button
                                            key={stage.id}
                                            onClick={() => handleUpdateStage(stage.id)}
                                            className={`p-3 rounded-xl border-2 flex items-center gap-2 ${isCurrent
                                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'
                                                : 'border-gray-200 dark:border-slate-700 hover:border-emerald-300'
                                                }`}
                                        >
                                            <i className={`fas ${stage.icon} text-${stage.color}-500`}></i>
                                            <span className="text-sm font-medium text-gray-900 dark:text-white">{stage.label}</span>
                                            {isCurrent && <i className="fas fa-check text-emerald-500 ml-auto"></i>}
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                onClick={() => setShowStageModal(false)}
                                className="w-full mt-4 px-4 py-2 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 rounded-xl"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )
            }

            {/* Log Activity Modal */}
            {
                showLogActivityModal && selectedCrop && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                                Log Activity: {selectedCrop.crop_name}
                            </h3>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Activity Type</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {ACTIVITY_TYPES.map(type => (
                                            <button
                                                key={type.id}
                                                onClick={() => setNewActivity({ ...newActivity, activity_type: type.id })}
                                                className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 ${newActivity.activity_type === type.id
                                                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'
                                                    : 'border-gray-200 dark:border-slate-700'
                                                    }`}
                                            >
                                                <i className={`fas ${type.icon} text-${type.color}-500 text-lg`}></i>
                                                <span className="text-xs">{type.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description (optional)</label>
                                    <textarea
                                        value={newActivity.description}
                                        onChange={(e) => setNewActivity({ ...newActivity, description: e.target.value })}
                                        placeholder="e.g., Applied 10L of water per plant"
                                        rows={3}
                                        className="w-full px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-2 mt-6">
                                <button
                                    onClick={() => setShowLogActivityModal(false)}
                                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 rounded-xl"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleLogActivity}
                                    className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600"
                                >
                                    Log Activity
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Edit Crop Details Modal */}
            {
                showEditCropModal && selectedCrop && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                                <i className="fas fa-cog text-purple-500"></i>
                                Edit Crop Details: {selectedCrop.crop_name}
                            </h3>

                            <div className="space-y-4">
                                {/* Variety */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Variety/Hybrid
                                    </label>
                                    <input
                                        type="text"
                                        value={editCropDetails.variety}
                                        onChange={(e) => setEditCropDetails({ ...editCropDetails, variety: e.target.value })}
                                        placeholder="e.g., Durum, Basmati"
                                        className="w-full px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                                    />
                                </div>

                                {/* Planting Date */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Planting Date
                                    </label>
                                    <input
                                        type="date"
                                        value={editCropDetails.planted_date}
                                        onChange={(e) => setEditCropDetails({ ...editCropDetails, planted_date: e.target.value })}
                                        className="w-full px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                                    />
                                </div>

                                {/* Irrigation System */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Irrigation System
                                    </label>
                                    <select
                                        value={editCropDetails.irrigation_type}
                                        onChange={(e) => setEditCropDetails({ ...editCropDetails, irrigation_type: e.target.value })}
                                        className="w-full px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                                    >
                                        <option value="none">None</option>
                                        <option value="drip">Drip</option>
                                        <option value="sprinkler">Sprinkler</option>
                                        <option value="flood">Flood</option>
                                        <option value="furrow">Furrow</option>
                                        <option value="pivot">Center Pivot</option>
                                    </select>
                                </div>

                                {/* Fertilizer Input Level */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Fertilizer Input Level
                                    </label>
                                    <select
                                        value={editCropDetails.fertilizer_input}
                                        onChange={(e) => setEditCropDetails({ ...editCropDetails, fertilizer_input: e.target.value })}
                                        className="w-full px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                                    >
                                        <option value="none">None</option>
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>

                                {/* Plant Density */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Plant Density (plants/ha)
                                    </label>
                                    <input
                                        type="number"
                                        value={editCropDetails.plant_density}
                                        onChange={(e) => setEditCropDetails({ ...editCropDetails, plant_density: e.target.value })}
                                        placeholder="e.g., 50000"
                                        className="w-full px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-2 mt-6">
                                <button
                                    onClick={() => setShowEditCropModal(false)}
                                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSaveCropDetails}
                                    className="flex-1 px-4 py-2 bg-purple-500 text-white rounded-xl hover:bg-purple-600"
                                >
                                    <i className="fas fa-save mr-1"></i> Save Details
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Report Viewer Modal */}
            <ReportViewerModal
                isOpen={showReportModal}
                onClose={() => setShowReportModal(false)}
                reportContent={selectedFarm?.latest_yield_report}
                farmName={selectedFarm?.name}
                predictedYield={selectedFarm?.predicted_yield_kg}
                reportDate={selectedFarm?.last_report_date}
                onNewForecast={() => {
                    setShowReportModal(false);
                    const params = new URLSearchParams({
                        farmId: selectedFarm.id,
                        farmName: selectedFarm.name,
                        lat: selectedFarm.latitude,
                        lng: selectedFarm.longitude,
                        mode: 'farm'
                    });
                    navigate(`/yield-forecasting?${params.toString()}`);
                }}
            />
        </div >
    );
};

export default FarmManagement;
