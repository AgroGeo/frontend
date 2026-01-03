/**
 * Stat Card Component
 * Displays a statistic with icon, label, and value
 */

const StatCard = ({
  icon,
  label,
  value,
  unit = '',
  trend = null,
  trendValue = null,
  color = 'primary',
  onClick = null,
  className = '',
}) => {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400',
    green: 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400',
    yellow: 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400',
    red: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400',
    purple: 'bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400',
  };

  const trendClasses = {
    up: 'text-green-600 dark:text-green-400',
    down: 'text-red-600 dark:text-red-400',
    neutral: 'text-gray-600 dark:text-gray-400',
  };

  const trendIcons = {
    up: 'fa-arrow-up',
    down: 'fa-arrow-down',
    neutral: 'fa-minus',
  };

  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover-lift transition-all ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${colorClasses[color] || colorClasses.primary}`}>
          <i className={`${icon} text-2xl`}></i>
        </div>
        {trend && (
          <div className={`flex items-center text-sm font-medium ${trendClasses[trend]}`}>
            <i className={`fas ${trendIcons[trend]} mr-1`}></i>
            {trendValue}
          </div>
        )}
      </div>
      <div>
        <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">{label}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white">
          {value}
          {unit && <span className="text-lg text-gray-500 dark:text-gray-400 ml-1">{unit}</span>}
        </p>
      </div>
    </div>
  );
};

export default StatCard;

