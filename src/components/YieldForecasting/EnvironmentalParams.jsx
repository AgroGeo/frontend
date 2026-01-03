import useTranslation from '@utils/translations';

const EnvironmentalParams = ({ params, isLoading }) => {
  const { t } = useTranslation();

  const parametersList = [
    { key: 'temperature', icon: 'fa-temperature-high', label: 'Temperature', unit: '°C', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-500/10' },
    { key: 'humidity', icon: 'fa-droplet', label: 'Humidity', unit: '%', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
    { key: 'precipitation', icon: 'fa-cloud-rain', label: 'Precipitation', unit: 'mm', color: 'text-cyan-500', bg: 'bg-cyan-50 dark:bg-cyan-500/10' },
    { key: 'ndvi', icon: 'fa-leaf', label: 'NDVI', unit: '', color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
    { key: 'evi', icon: 'fa-seedling', label: 'EVI', unit: '', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
    { key: 'soil_moisture', icon: 'fa-water', label: 'Soil Moisture', unit: '%', color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-500/10' },
    { key: 'solar_radiation', icon: 'fa-sun', label: 'Solar Radiation', unit: 'W/m²', color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-500/10' },
    { key: 'wind_speed', icon: 'fa-wind', label: 'Wind Speed', unit: 'km/h', color: 'text-gray-500', bg: 'bg-gray-100 dark:bg-zinc-800' },
    { key: 'pressure', icon: 'fa-gauge', label: 'Pressure', unit: 'hPa', color: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-500/10' },
    { key: 'cloud_cover', icon: 'fa-cloud', label: 'Cloud Cover', unit: '%', color: 'text-slate-500', bg: 'bg-slate-100 dark:bg-slate-700/50' },
    { key: 'elevation', icon: 'fa-mountain', label: 'Elevation', unit: 'm', color: 'text-stone-500', bg: 'bg-stone-100 dark:bg-stone-700/30' },
    { key: 'slope', icon: 'fa-chart-area', label: 'Slope', unit: '°', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
    { key: 'lst', icon: 'fa-fire', label: 'Surface Temp', unit: '°C', color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-500/10' },
    { key: 'lai', icon: 'fa-layer-group', label: 'Leaf Area Index', unit: '', color: 'text-lime-500', bg: 'bg-lime-50 dark:bg-lime-500/10' },
    { key: 'fpar', icon: 'fa-solar-panel', label: 'FPAR', unit: '', color: 'text-teal-500', bg: 'bg-teal-50 dark:bg-teal-500/10' },
    { key: 'gpp', icon: 'fa-chart-line', label: 'GPP', unit: 'gC/m²', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
  ];

  const defaultValues = {
    temperature: 24.0, humidity: 40.0, precipitation: 0.0, ndvi: 0.04, evi: 0.03,
    soil_moisture: 15.0, solar_radiation: 877.0, wind_speed: 12.1, pressure: 1026.0,
    cloud_cover: 9.0, elevation: 45.0, slope: 2.5, lst: 28.5, lai: 1.2, fpar: 0.35, gpp: 3.8,
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <i className="fas fa-spinner fa-spin text-3xl text-emerald-500 mb-3"></i>
        <p className="text-sm text-gray-600 dark:text-gray-400">Fetching environmental data...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
            <i className="fas fa-leaf text-white text-base"></i>
          </div>
          Environmental Parameters
          <span className="ml-1 text-sm font-medium px-2.5 py-1 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-full">
            16 Metrics
          </span>
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {parametersList.map((param) => {
          const apiKey = param.key;
          const altKey = param.key.replace('_', '');
          let value = params?.[apiKey]
            ?? params?.[altKey] ?? params?.environmental?.[apiKey] ?? defaultValues[apiKey] ?? '--';

          return (
            <div
              key={param.key}
              className={`${param.bg} rounded-xl p-3 border border-gray-200/50 dark:border-slate-700/50 hover:shadow-lg transition-all hover:scale-105`}
            >
              <div className="flex flex-col items-center mb-2">
                <div className={`w-9 h-9 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center shadow-md mb-2`}>
                  <i className={`fas ${param.icon} ${param.color} text-base`}></i>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold">{param.unit}</span>
              </div>
              <p className="text-lg font-bold text-gray-900 dark:text-white text-center">
                {typeof value === 'number' ? value.toFixed(1) : value}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 text-center mt-1 truncate font-medium">{param.label}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default EnvironmentalParams;
