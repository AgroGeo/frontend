import { useState, useEffect } from 'react';
import useTranslation from '@utils/translations';

const CropManagementForm = ({ onUpdate, initialValues = {} }) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    variety: '',
    customVariety: '',
    plantingDate: '',
    irrigationType: 'None',
    fertilizerInput: 'Medium',
    customFertilizer: '',
    plantDensity: '',
  });

  // Initialize form with values from props (from URL params)
  useEffect(() => {
    if (initialValues && Object.keys(initialValues).length > 0) {
      setFormData(prev => ({
        ...prev,
        variety: initialValues.variety || '',
        plantingDate: initialValues.planting_date || '',
        irrigationType: initialValues.irrigation_type || 'None',
        fertilizerInput: initialValues.fertilizer_input || 'Medium',
        plantDensity: initialValues.plant_density || '',
      }));
    }
  }, [initialValues]);

  const handleChange = (field, value) => {
    const updated = { ...formData, [field]: value };
    setFormData(updated);
    onUpdate(updated);
  };

  const calculateCropStage = (plantingDate) => {
    if (!plantingDate) return '';

    const planted = new Date(plantingDate);
    const now = new Date();
    const days = Math.floor((now - planted) / (1000 * 60 * 60 * 24));

    if (days < 0) return 'Not yet planted';
    if (days < 15) return 'Germination stage';
    if (days < 30) return 'Seedling stage';
    if (days < 60) return 'Vegetative stage';
    if (days < 90) return 'Reproductive stage';
    if (days < 120) return 'Maturation stage';
    return 'Harvest ready';
  };

  return (
    <div className="glass rounded-xl p-3 md:p-4 card-bg">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base md:text-lg font-bold text-gray-800 dark:text-gray-200 flex items-center">
          <i className="fas fa-tasks text-blue-500 mr-2"></i>
          Crop & Management Details
        </h3>
        <span className="text-sm px-2.5 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded">
          Optional
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Variety/Hybrid */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            <i className="fas fa-dna text-purple-500 mr-1"></i>
            Variety/Hybrid
          </label>
          <select
            value={formData.variety}
            onChange={(e) => handleChange('variety', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">Not specified</option>
            <option value="High-yield">High-yield variety</option>
            <option value="Drought-resistant">Drought-resistant</option>
            <option value="Disease-resistant">Disease-resistant</option>
            <option value="Early-maturing">Early-maturing</option>
            <option value="custom">Custom variety</option>
          </select>
          {formData.variety === 'custom' && (
            <input
              type="text"
              placeholder="Enter variety name..."
              value={formData.customVariety}
              onChange={(e) => handleChange('customVariety', e.target.value)}
              className="mt-2 w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500"
            />
          )}
        </div>

        {/* Planting Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            <i className="fas fa-calendar-alt text-green-500 mr-1"></i>
            Planting Date
          </label>
          <input
            type="date"
            value={formData.plantingDate}
            onChange={(e) => handleChange('plantingDate', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-green-500"
          />
          {formData.plantingDate && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {calculateCropStage(formData.plantingDate)}
            </p>
          )}
        </div>

        {/* Irrigation Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            <i className="fas fa-tint text-blue-500 mr-1"></i>
            Irrigation System
          </label>
          <select
            value={formData.irrigationType}
            onChange={(e) => handleChange('irrigationType', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="None">None</option>
            <option value="Rainfed">Rainfed</option>
            <option value="Surface">Surface</option>
            <option value="Sprinkler">Sprinkler</option>
            <option value="Drip">Drip</option>
          </select>
        </div>

        {/* Fertilizer Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            <i className="fas fa-flask text-yellow-500 mr-1"></i>
            Fertilizer Input Level
          </label>
          <select
            value={formData.fertilizerInput}
            onChange={(e) => handleChange('fertilizerInput', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-yellow-500 cursor-pointer"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="custom">Custom (specify)</option>
          </select>
          {formData.fertilizerInput === 'custom' && (
            <input
              type="text"
              placeholder="e.g., 120 kg N/ha, 60 kg P/ha..."
              value={formData.customFertilizer}
              onChange={(e) => handleChange('customFertilizer', e.target.value)}
              className="mt-2 w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-yellow-500"
            />
          )}
        </div>

        {/* Plant Density */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            <i className="fas fa-seedling text-green-500 mr-1"></i>
            Plant Density <span className="text-gray-500">(Optional - Advanced)</span>
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="e.g., 50000"
              value={formData.plantDensity}
              onChange={(e) => {
                // Allow only numbers
                const value = e.target.value.replace(/[^0-9]/g, '');
                handleChange('plantDensity', value);
              }}
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-green-500 focus:outline-none"
            />
            <span className="text-sm text-gray-500 dark:text-gray-400">plants/ha</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CropManagementForm;


