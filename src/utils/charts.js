/**
 * Chart utilities for Chart.js
 */

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

/**
 * Default chart options
 */
export const defaultChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'top',
    },
    tooltip: {
      mode: 'index',
      intersect: false,
    },
  },
  scales: {
    x: {
      grid: {
        display: false,
      },
    },
    y: {
      beginAtZero: true,
      grid: {
        color: 'rgba(0, 0, 0, 0.05)',
      },
    },
  },
};

/**
 * Create line chart configuration
 * @param {Array} labels - X-axis labels
 * @param {Array} data - Y-axis data
 * @param {string} label - Dataset label
 * @param {Object} options - Additional options
 * @returns {Object} Chart configuration
 */
export const createLineChart = (labels, data, label = 'Data', options = {}) => {
  return {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label,
          data,
          borderColor: options.borderColor || 'rgb(16, 185, 129)',
          backgroundColor: options.backgroundColor || 'rgba(16, 185, 129, 0.1)',
          fill: options.fill !== undefined ? options.fill : true,
          tension: options.tension || 0.4,
        },
      ],
    },
    options: {
      ...defaultChartOptions,
      ...options,
    },
  };
};

/**
 * Create bar chart configuration
 * @param {Array} labels - X-axis labels
 * @param {Array} data - Y-axis data
 * @param {string} label - Dataset label
 * @param {Object} options - Additional options
 * @returns {Object} Chart configuration
 */
export const createBarChart = (labels, data, label = 'Data', options = {}) => {
  return {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label,
          data,
          backgroundColor: options.backgroundColor || 'rgba(16, 185, 129, 0.7)',
          borderColor: options.borderColor || 'rgb(16, 185, 129)',
          borderWidth: 1,
        },
      ],
    },
    options: {
      ...defaultChartOptions,
      ...options,
    },
  };
};

/**
 * Create multi-line chart configuration
 * @param {Array} labels - X-axis labels
 * @param {Array} datasets - Array of dataset objects
 * @param {Object} options - Additional options
 * @returns {Object} Chart configuration
 */
export const createMultiLineChart = (labels, datasets, options = {}) => {
  const colors = [
    'rgb(16, 185, 129)',
    'rgb(59, 130, 246)',
    'rgb(239, 68, 68)',
    'rgb(245, 158, 11)',
    'rgb(139, 92, 246)',
  ];

  const formattedDatasets = datasets.map((dataset, index) => ({
    label: dataset.label,
    data: dataset.data,
    borderColor: dataset.borderColor || colors[index % colors.length],
    backgroundColor: dataset.backgroundColor || colors[index % colors.length].replace('rgb', 'rgba').replace(')', ', 0.1)'),
    fill: dataset.fill !== undefined ? dataset.fill : true,
    tension: dataset.tension || 0.4,
  }));

  return {
    type: 'line',
    data: {
      labels,
      datasets: formattedDatasets,
    },
    options: {
      ...defaultChartOptions,
      ...options,
    },
  };
};

/**
 * Create doughnut chart configuration
 * @param {Array} labels - Labels for each segment
 * @param {Array} data - Data for each segment
 * @param {Object} options - Additional options
 * @returns {Object} Chart configuration
 */
export const createDoughnutChart = (labels, data, options = {}) => {
  const colors = [
    'rgb(16, 185, 129)',
    'rgb(59, 130, 246)',
    'rgb(239, 68, 68)',
    'rgb(245, 158, 11)',
    'rgb(139, 92, 246)',
  ];

  return {
    type: 'doughnut',
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: '#fff',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
        },
      },
      ...options,
    },
  };
};

/**
 * Format number for display
 * @param {number} num - Number to format
 * @param {number} decimals - Number of decimal places
 * @returns {string} Formatted number
 */
export const formatNumber = (num, decimals = 2) => {
  if (num === null || num === undefined || isNaN(num)) return '-';
  return Number(num).toFixed(decimals);
};

/**
 * Format large numbers with K, M, B suffixes
 * @param {number} num - Number to format
 * @returns {string} Formatted number
 */
export const formatLargeNumber = (num) => {
  if (num === null || num === undefined || isNaN(num)) return '-';
  
  const absNum = Math.abs(num);
  if (absNum >= 1000000000) {
    return (num / 1000000000).toFixed(1) + 'B';
  } else if (absNum >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (absNum >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toFixed(0);
};

export default {
  createLineChart,
  createBarChart,
  createMultiLineChart,
  createDoughnutChart,
  formatNumber,
  formatLargeNumber,
};

