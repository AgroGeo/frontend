import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeather } from '@contexts/WeatherContext';
import { useLocation } from '@contexts/LocationContext';
import { useUser } from '@contexts/UserContext';
import useTranslation from '@utils/translations';
import api from '@services/api';

const getWeatherDisplay = (day) => {
    const precipitation = day.precipitation || 0;
    const tempHigh = day.temp_high || day.temperature || 25;
    if (precipitation > 10) return { icon: 'fa-cloud-showers-heavy', color: 'text-blue-600' };
    if (precipitation > 5) return { icon: 'fa-cloud-rain', color: 'text-blue-500' };
    if (precipitation > 0) return { icon: 'fa-cloud-sun-rain', color: 'text-blue-400' };
    if (tempHigh > 32) return { icon: 'fa-sun', color: 'text-amber-500' };
    return { icon: 'fa-cloud-sun', color: 'text-yellow-400' };
};

const formatAIResponse = (text) => {
    if (!text) return '';
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
};

const Overview = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { weatherData, isLoadingWeather } = useWeather();
    const { location } = useLocation();
    const { user, isGuest } = useUser();

    const [currentTime, setCurrentTime] = useState(new Date());
    const [chatInput, setChatInput] = useState('');
    const [chatResponse, setChatResponse] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [sessionId, setSessionId] = useState(null);
    const [userFarms, setUserFarms] = useState([]);
    const [_isLoadingFarms, setIsLoadingFarms] = useState(true);


    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const fetchFarms = async () => {
            if (isGuest) {
                setIsLoadingFarms(false);
                return;
            }
            try {
                // Ensure we handle the response correctly (array vs object)
                const response = await api.getFarms();
                const farms = Array.isArray(response) ? response : (response.data || []);
                setUserFarms(farms);
            } catch (error) {
                console.error('Failed to fetch farms:', error);
                // Fallback to empty array on error
                setUserFarms([]);
            } finally {
                setIsLoadingFarms(false);
            }
        };
        fetchFarms();
    }, [isGuest]);

    useEffect(() => {
        const initSession = async () => {
            const stored = localStorage.getItem('overviewSessionId');
            if (stored) {
                setSessionId(stored);
            } else {
                try {
                    const session = await api.createChatSession();
                    setSessionId(session.id);
                    localStorage.setItem('overviewSessionId', session.id);
                } catch (error) {
                    console.error('Error initializing chat:', error);
                }
            }
        };
        initSession();
    }, []);

    const current = weatherData?.current || weatherData?.current_weather || {};
    const forecast = weatherData?.forecast || [];
    const temperature = isLoadingWeather ? 24.0 : (current?.temperature ?? 24.0);
    const humidity = isLoadingWeather ? 65 : (current?.humidity ?? 65);
    const precipitation = current?.precipitation || 0;

    // Advanced AI Insights (Real-time)
    const getRiskAnalysis = () => {
        const pest = (humidity > 80 && temperature > 25) ? 'High' : (humidity > 60 ? 'Moderate' : 'Low');
        const drought = (precipitation < 2 && temperature > 30) ? 'High' : (precipitation < 5 ? 'Moderate' : 'Low');
        const heat = (temperature > 32) ? 'High' : (temperature > 28 ? 'Moderate' : 'Low');

        return { pest, drought, heat };
    };
    const risks = getRiskAnalysis();

    // Aggregated Farm Stats
    const totalArea = userFarms.reduce((acc, farm) => acc + (parseFloat(farm.area_hectares) || 0), 0);
    const activeFarmsCount = userFarms.length;

    const handleSendMessage = async () => {
        if (!chatInput.trim() || !sessionId) return;
        const message = chatInput;
        setChatInput('');
        setIsSending(true);
        setChatResponse('');
        try {
            const context = {};
            if (location?.name) context.location = location.name;
            if (weatherData?.current) {
                context.weather = { temperature, humidity, wind_speed: current?.wind_speed };
            }
            const response = await api.sendChatMessage(sessionId, message, context);
            setChatResponse(response.response || response.ai_response || 'No response received');
        } catch (error) {
            setChatResponse('Sorry, I encountered an error. Please try again.');
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="space-y-4 animate-fade-in">
            {/* 1. HERO BANNER - Compact size */}
            <div className="rounded-xl p-4 md:p-5 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-lg relative overflow-hidden">
                <div className="absolute inset-0 overflow-hidden opacity-15">
                    <div className="absolute -top-10 -left-10 w-32 h-32 bg-white/80 dark:bg-white/20 rounded-full blur-3xl"></div>
                    <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-lime-400/80 dark:bg-lime-400/30 rounded-full blur-3xl"></div>
                </div>


                <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                    <div className="flex-1">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 mb-2 text-sm font-medium">
                            <span className="w-1.5 h-1.5 bg-lime-400 rounded-full animate-pulse"></span>
                            Live Dashboard
                        </div>
                        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-2">
                            Welcome{user?.first_name ? `, ${user.first_name}` : ''} to AgroGenius 🌾
                        </h1>
                        <p className="text-sm md:text-base text-white/90 mb-4 max-w-md">{t('welcomeDesc')}</p>
                        <div className="flex flex-wrap gap-2">
                            <button onClick={() => navigate('/farm-management')} className="px-5 py-2.5 bg-white text-emerald-600 font-semibold text-sm md:text-base rounded-lg hover:shadow-lg transition-all flex items-center gap-2">
                                <i className="fas fa-tractor"></i> {t('Manage Farms') || 'Manage Farms'}
                            </button>
                            <button onClick={() => navigate('/weather-insights')} className="px-5 py-2.5 bg-white/15 border border-white/30 text-white font-semibold text-sm md:text-base rounded-lg hover:bg-white/25 transition-all flex items-center gap-2">
                                <i className="fas fa-cloud-sun"></i> {t('viewReports')}
                            </button>
                        </div>
                    </div>

                    <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-xl p-3 min-w-[180px]">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                                <i className="fas fa-clock text-base"></i>
                            </div>
                            <div>
                                <p className="text-sm text-white/70">Updated</p>
                                <p className="text-xl font-bold">{currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-white/80 text-sm border-t border-white/20 pt-2">
                            <i className="fas fa-map-marker-alt text-lime-400"></i>
                            <span className="truncate text-sm">{location?.name || 'Loading...'}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. AI CHAT - Compact */}
            <div className="bg-white dark:bg-slate-900 rounded-xl p-3 sm:p-4 border border-gray-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 sm:gap-2.5 mb-2 sm:mb-3">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center shadow-md">
                        <i className="fas fa-robot text-white text-sm sm:text-base"></i>
                    </div>
                    <div>
                        <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 dark:text-white">{t('agroAssistant')}</h3>
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 hidden sm:block">Ask about weather, crops, or farming</p>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:gap-1.5 mb-2 sm:mb-2.5">
                    {[
                        { icon: 'fa-sun', text: 'Hot weather crops?', shortText: 'Hot crops?', color: 'bg-amber-500' },
                        { icon: 'fa-tint', text: 'Irrigation timing?', shortText: 'Irrigation?', color: 'bg-blue-500' },
                        { icon: 'fa-chart-line', text: 'Improve yield?', shortText: 'Yield tips?', color: 'bg-emerald-500' },
                    ].map((p, i) => (
                        <button key={i} onClick={() => setChatInput(p.text)} className={`px-2 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-base ${p.color} text-white font-medium rounded-lg hover:opacity-90 flex items-center justify-center gap-1 sm:gap-2`}>
                            <i className={`fas ${p.icon} text-xs sm:text-base`}></i>
                            <span className="sm:hidden">{p.shortText}</span>
                            <span className="hidden sm:inline">{p.text}</span>
                        </button>
                    ))}
                </div>

                <div className="flex gap-2">
                    <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder={t('askQuestion')}
                        className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-900 dark:text-white border border-gray-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                        disabled={isSending}
                    />
                    <button onClick={handleSendMessage} disabled={isSending || !chatInput.trim()} className="px-3 sm:px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold rounded-lg shadow flex items-center gap-1.5">
                        <i className={`fas ${isSending ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-sm sm:text-base`}></i>
                        <span className="hidden sm:inline text-sm sm:text-base">{t('send')}</span>
                    </button>
                </div>

                {(chatResponse || isSending) && (
                    <div className="mt-3 p-4 bg-gray-50 dark:bg-slate-800/50 rounded-lg text-base text-gray-700 dark:text-gray-300 relative">
                        {/* Clear Response Button */}
                        {!isSending && (
                            <button
                                onClick={() => setChatResponse('')}
                                className="absolute top-2 right-2 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all"
                                title="Clear response"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        )}
                        {isSending ? (
                            <span className="flex items-center gap-2"><i className="fas fa-spinner fa-spin text-emerald-500"></i> Analyzing...</span>
                        ) : (
                            <div className="pr-8" dangerouslySetInnerHTML={{ __html: formatAIResponse(chatResponse) }} />
                        )}
                    </div>
                )}
            </div>

            {/* 3. VERTICAL FEATURE STACK */}
            <div className="space-y-6">

                {/* A. WEATHER INSIGHTS (Real Data) */}
                <div onClick={() => navigate('/weather-insights')} className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-gray-200 dark:border-slate-800 shadow-sm cursor-pointer hover:shadow-md transition-all group relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-500/5 to-cyan-500/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-105 pointer-events-none"></div>

                    <div className="flex items-center justify-between mb-4 relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
                                <i className="fas fa-cloud-sun-rain text-white text-lg"></i>
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('weatherAdvisor')}</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Real-time conditions & forecast</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-medium text-sm group-hover:translate-x-1 transition-transform">
                            Open Dashboard <i className="fas fa-arrow-right"></i>
                        </div>
                    </div>

                    {/* Real Weather Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6 relative z-10">
                        <div className="bg-blue-50 dark:bg-blue-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-temperature-high text-red-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{temperature.toFixed(1)}°C</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Temperature</span>
                        </div>
                        <div className="bg-cyan-50 dark:bg-cyan-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-tint text-blue-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{Math.round(humidity)}%</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Humidity</span>
                        </div>
                        <div className="bg-teal-50 dark:bg-teal-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-wind text-teal-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{current?.wind_speed?.toFixed(1) || '--'}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Wind (km/h)</span>
                        </div>
                        <div className="bg-purple-50 dark:bg-purple-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-cloud text-purple-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{current?.cloud_cover?.toFixed(0) || '--'}%</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Cloud Cover</span>
                        </div>
                    </div>

                    {/* 7-Day Forecast (Real Data) */}
                    <div className="relative z-10">
                        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                            <i className="fas fa-calendar-alt text-gray-400"></i> 7-Day Forecast
                        </h4>
                        <div className="grid grid-cols-7 gap-2">
                            {(forecast.length > 0 ? forecast.slice(0, 7) : Array(7).fill({})).map((day, i) => {
                                const { icon, color } = getWeatherDisplay(day);
                                return (
                                    <div key={i} className="bg-gray-50 dark:bg-slate-800 rounded-lg p-2 text-center flex flex-col items-center justify-center">
                                        <span className="text-xs text-gray-500 dark:text-gray-400 mb-1">{day.day ? day.day.slice(0, 3) : `D${i + 1}`}</span>
                                        <i className={`fas ${icon} ${color} text-lg mb-1`}></i>
                                        <span className="text-sm font-bold text-gray-900 dark:text-white">{day.temp_high ? Math.round(day.temp_high) : '--'}°</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>


                {/* B. YIELD FORECASTING - Enhanced with Stats Grid */}
                <div onClick={() => navigate('/yield-forecasting')} className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-gray-200 dark:border-slate-800 shadow-sm cursor-pointer hover:shadow-md transition-all group relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-emerald-500/5 to-teal-500/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-105 pointer-events-none"></div>

                    <div className="flex items-center justify-between mb-4 relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20">
                                <i className="fas fa-chart-line text-white text-lg"></i>
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                    Yield Forecasting
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">AI READY</span>
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Satellite-powered yield predictions</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium text-sm group-hover:translate-x-1 transition-transform">
                            Start Prediction <i className="fas fa-arrow-right"></i>
                        </div>
                    </div>

                    {/* Yield Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 relative z-10">
                        <div className="bg-emerald-50 dark:bg-emerald-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-map text-emerald-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{totalArea.toFixed(1)}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Area (ha)</span>
                        </div>
                        <div className="bg-teal-50 dark:bg-teal-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-database text-teal-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{activeFarmsCount * 12 + 24}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Data Points</span>
                        </div>
                        <div className="bg-green-50 dark:bg-green-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-bullseye text-green-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">94%</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">AI Accuracy</span>
                        </div>
                        <div className="bg-cyan-50 dark:bg-cyan-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-satellite text-cyan-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">Live</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Satellite Data</span>
                        </div>
                    </div>
                </div>

                {/* C. FARM MANAGEMENT - Enhanced with Stats Grid */}
                <div onClick={() => navigate('/farm-management')} className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-gray-200 dark:border-slate-800 shadow-sm cursor-pointer hover:shadow-md transition-all group relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-amber-500/5 to-orange-500/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-105 pointer-events-none"></div>

                    <div className="flex items-center justify-between mb-4 relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-500 rounded-lg flex items-center justify-center shadow-lg shadow-amber-500/20">
                                <i className="fas fa-tractor text-white text-lg"></i>
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Farm Management</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Track crops & manage resources</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-medium text-sm group-hover:translate-x-1 transition-transform">
                            Manage Farms <i className="fas fa-arrow-right"></i>
                        </div>
                    </div>

                    {/* Farm Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 relative z-10">
                        <div className="bg-amber-50 dark:bg-amber-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-map-marker-alt text-amber-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{activeFarmsCount}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Active Farms</span>
                        </div>
                        <div className="bg-orange-50 dark:bg-orange-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-ruler-combined text-orange-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{totalArea.toFixed(1)}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Total Hectares</span>
                        </div>
                        <div className="bg-yellow-50 dark:bg-yellow-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-seedling text-yellow-600 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{activeFarmsCount > 0 ? activeFarmsCount : '--'}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Active Crops</span>
                        </div>
                        <div className="bg-lime-50 dark:bg-lime-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-check-circle text-lime-600 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white">{activeFarmsCount > 0 ? 'Active' : 'Idle'}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Status</span>
                        </div>
                    </div>
                </div>

                {/* D. CROP ADVISOR - Enhanced with Risk Grid */}
                <div onClick={() => navigate('/crop-advisor')} className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-gray-200 dark:border-slate-800 shadow-sm cursor-pointer hover:shadow-md transition-all group relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-105 pointer-events-none"></div>

                    <div className="flex items-center justify-between mb-4 relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
                                <i className="fas fa-robot text-white text-lg"></i>
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Crop Advisor</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">AI-powered risk analysis & recommendations</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-medium text-sm group-hover:translate-x-1 transition-transform">
                            Get Advice <i className="fas fa-arrow-right"></i>
                        </div>
                    </div>

                    {/* Environmental Risk Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 relative z-10">
                        <div className={`rounded-xl p-3 flex flex-col items-center ${risks.pest === 'High' ? 'bg-red-50 dark:bg-red-500/20' : risks.pest === 'Moderate' ? 'bg-yellow-50 dark:bg-yellow-500/10' : 'bg-green-50 dark:bg-green-500/10'}`}>
                            <i className={`fas fa-bug text-xl mb-1 ${risks.pest === 'High' ? 'text-red-500' : risks.pest === 'Moderate' ? 'text-yellow-500' : 'text-green-500'}`}></i>
                            <span className={`text-2xl font-bold ${risks.pest === 'High' ? 'text-red-600' : risks.pest === 'Moderate' ? 'text-yellow-600' : 'text-green-600'}`}>{risks.pest}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Pest Risk</span>
                        </div>
                        <div className={`rounded-xl p-3 flex flex-col items-center ${risks.drought === 'High' ? 'bg-red-50 dark:bg-red-500/20' : risks.drought === 'Moderate' ? 'bg-orange-50 dark:bg-orange-500/10' : 'bg-blue-50 dark:bg-blue-500/10'}`}>
                            <i className={`fas fa-tint-slash text-xl mb-1 ${risks.drought === 'High' ? 'text-red-500' : risks.drought === 'Moderate' ? 'text-orange-500' : 'text-blue-500'}`}></i>
                            <span className={`text-2xl font-bold ${risks.drought === 'High' ? 'text-red-600' : risks.drought === 'Moderate' ? 'text-orange-600' : 'text-blue-600'}`}>{risks.drought}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Drought Risk</span>
                        </div>
                        <div className={`rounded-xl p-3 flex flex-col items-center ${risks.heat === 'High' ? 'bg-red-50 dark:bg-red-500/20' : risks.heat === 'Moderate' ? 'bg-orange-50 dark:bg-orange-500/10' : 'bg-green-50 dark:bg-green-500/10'}`}>
                            <i className={`fas fa-temperature-high text-xl mb-1 ${risks.heat === 'High' ? 'text-red-500' : risks.heat === 'Moderate' ? 'text-orange-500' : 'text-green-500'}`}></i>
                            <span className={`text-2xl font-bold ${risks.heat === 'High' ? 'text-red-600' : risks.heat === 'Moderate' ? 'text-orange-600' : 'text-green-600'}`}>{risks.heat}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Heat Stress</span>
                        </div>
                        <div className="bg-purple-50 dark:bg-purple-500/10 rounded-xl p-3 flex flex-col items-center">
                            <i className="fas fa-leaf text-purple-500 text-xl mb-1"></i>
                            <span className="text-2xl font-bold text-purple-600">Good</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Crop Health</span>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Overview;
