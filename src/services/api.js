import axios from 'axios';

// Get API Base URL based on environment
function getApiBaseUrl() {
  // Check environment variable first (Vite)
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }

  // Production detection
  if (
    window.location.hostname.includes('netlify.app') ||
    window.location.hostname.includes('netlify.com') ||
    import.meta.env.PROD
  ) {
    return 'https://vickyrpatle2002.pythonanywhere.com/api';
  }

  // Development fallback - use same hostname as frontend to support network access
  const hostname = window.location.hostname;
  return `http://${hostname}:8000/api`;
}

const API_BASE_URL = getApiBaseUrl();
console.log('🌐 API Base URL:', API_BASE_URL);

function getStoredUserId() {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user?.id) return user.id.toString();
    if (user?.guestId) return user.guestId;
  } catch {
    // Fall through to stored userId.
  }
  return localStorage.getItem('userId') || 'guest';
}

function withUserId(data = {}) {
  return {
    ...data,
    user_id: data.user_id || getStoredUserId(),
  };
}

// Create axios instance with default config
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add language parameter and auth token to all requests
axiosInstance.interceptors.request.use(
  (config) => {
    const language = localStorage.getItem('language') || 'en';
    const token = localStorage.getItem('authToken');

    // Add auth token if present
    if (token) {
      config.headers.Authorization = `Token ${token}`;
    }

    // Add language to URL params for GET requests
    if (config.method === 'get') {
      config.params = {
        ...config.params,
        language,
      };
    }
    // Add language to body for POST/PUT/PATCH requests
    else if (config.method === 'post' || config.method === 'put' || config.method === 'patch') {
      if (config.data instanceof FormData) {
        config.data.append('language', language);
      } else if (typeof config.data === 'object' && config.data !== null) {
        config.data = {
          ...config.data,
          language,
        };
      }
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors globally
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) {
      console.log('Request canceled:', error.message);
      return Promise.reject(error);
    }

    // Create enhanced error object with status badge info
    const enhancedError = {
      ...error,
      statusCode: null,
      statusBadge: null,
      userMessage: 'An unexpected error occurred',
      technicalMessage: error.message
    };

    if (error.code === 'ECONNABORTED') {
      console.error('Request timeout:', error.message);
      enhancedError.statusCode = 'TIMEOUT';
      enhancedError.statusBadge = { label: 'Timeout', color: 'orange' };
      enhancedError.userMessage = '⏱️ Request timeout - Server took too long to respond. Please try again.';
    } else if (error.response) {
      // Server responded with error status
      const status = error.response.status;
      const serverMessage = error.response.data?.message || error.response.data?.detail || error.response.data?.error;

      enhancedError.statusCode = status;

      // Set badge and message based on status code
      if (status === 400) {
        enhancedError.statusBadge = { label: '400 Bad Request', color: 'yellow' };
        enhancedError.userMessage = `⚠️ Bad Request: ${serverMessage || 'Please check your input and try again.'}`;
      } else if (status === 401) {
        enhancedError.statusBadge = { label: '401 Unauthorized', color: 'red' };
        enhancedError.userMessage = '🔒 Session expired. Please log in again.';
        // Clear auth token
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        console.error('Authentication failed - token cleared');
      } else if (status === 403) {
        enhancedError.statusBadge = { label: '403 Forbidden', color: 'red' };
        enhancedError.userMessage = '🚫 Access denied. You don\'t have permission to perform this action.';
      } else if (status === 404) {
        enhancedError.statusBadge = { label: '404 Not Found', color: 'gray' };
        enhancedError.userMessage = `📭 ${serverMessage || 'The requested resource was not found.'}`;
        console.error('API endpoint not found:', error.config?.url);
      } else if (status === 429) {
        enhancedError.statusBadge = { label: '429 Rate Limited', color: 'orange' };
        enhancedError.userMessage = '🚦 Too many requests. Please wait a moment and try again.';
      } else if (status >= 500) {
        enhancedError.statusBadge = { label: `${status} Server Error`, color: 'red' };
        enhancedError.userMessage = '🔧 Server error. Our team has been notified. Please try again later.';
        console.error('Server error:', serverMessage || status);
      } else {
        enhancedError.statusBadge = { label: `${status} Error`, color: 'gray' };
        enhancedError.userMessage = serverMessage || `Error ${status}: Something went wrong.`;
      }

      enhancedError.message = enhancedError.userMessage;
    } else if (error.request) {
      // Request made but no response
      enhancedError.statusCode = 'NETWORK';
      enhancedError.statusBadge = { label: 'Network Error', color: 'red' };
      enhancedError.userMessage = '📡 Network error - Please check your internet connection.';
      console.error('No response from server:', error.message);
    }

    // Attach enhanced info to error
    error.statusCode = enhancedError.statusCode;
    error.statusBadge = enhancedError.statusBadge;
    error.userMessage = enhancedError.userMessage;
    error.message = enhancedError.userMessage;

    return Promise.reject(error);
  }
);

// Timeout configurations
const TIMEOUT = {
  FAST: 15000,    // 15 seconds
  NORMAL: 30000,  // 30 seconds
  SLOW: 45000,    // 45 seconds
  YIELD: 60000,   // 60 seconds
};

// Request cancellation tokens for weather API (prevent duplicate calls)
const weatherRequestTokens = new Map();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function pollJobResult(jobId, { timeoutMs = TIMEOUT.YIELD, intervalMs = 1000 } = {}) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const response = await axiosInstance.get(`/jobs/${jobId}/`, {
      timeout: TIMEOUT.FAST,
    });
    const job = response.data;

    if (job.status === 'succeeded') {
      return job.result;
    }

    if (job.status === 'failed') {
      throw new Error(job.error?.message || 'Background job failed');
    }

    await sleep(intervalMs);
  }

  throw new Error('Background job timed out');
}

async function resolveQueuedResponse(response, options = {}) {
  const data = response.data;
  if (data?.status === 'queued' && data?.job_id) {
    return pollJobResult(data.job_id, options);
  }
  return data;
}

// API Methods
const api = {
  // ===== AUTHENTICATION =====

  /**
   * Register new user
   * @param {Object} userData - { username, email, password, first_name, last_name, role }
   * @returns {Promise<Object>} { status, token, user, role }
   */
  async register(userData) {
    const response = await axiosInstance.post('/auth/register/', userData);
    return response.data;
  },

  /**
   * Login user
   * @param {Object} credentials - { username, password }
   * @returns {Promise<Object>} { status, token, user }
   */
  async login(credentials) {
    const response = await axiosInstance.post('/auth/login/', credentials);
    return response.data;
  },

  /**
   * Logout user
   * @param {string} token - Auth token (optional, uses stored token)
   * @returns {Promise<Object>} { status, message }
   */
  async logout(token = null) {
    const config = token ? { headers: { Authorization: `Token ${token}` } } : {};
    const response = await axiosInstance.post('/auth/logout/', {}, config);
    return response.data;
  },

  /**
   * Get current user info
   * @param {string} token - Auth token (optional)
   * @returns {Promise<Object>} { status, user }
   */
  async getUser(token = null) {
    const config = token ? { headers: { Authorization: `Token ${token}` } } : {};
    const response = await axiosInstance.get('/auth/user/', config);
    return response.data;
  },

  /**
   * Create guest session
   * @returns {Promise<Object>} { status, guest_id, is_guest }
   */
  async guestLogin() {
    const response = await axiosInstance.post('/auth/guest/', {});
    return response.data;
  },

  /**
   * Update user profile
   * @param {Object} data - { first_name, last_name, email }
   * @param {string} token - Auth token (optional)
   * @returns {Promise<Object>} { status, user }
   */
  async updateProfile(data, token = null) {
    const config = token ? { headers: { Authorization: `Token ${token}` } } : {};
    const response = await axiosInstance.patch('/auth/user/', data, config);
    return response.data;
  },

  // ===== LOCATION & EARTH ENGINE =====

  /**
   * Get location data from Earth Engine
   * @param {number} lat - Latitude
   * @param {number} lon - Longitude
   * @returns {Promise<Object>} Location data with NDVI, soil moisture, etc.
   */
  async getLocationData(lat, lon) {
    const response = await axiosInstance.get('/earth-engine/location-data/', {
      params: { latitude: lat, longitude: lon },
      timeout: TIMEOUT.NORMAL,
    });
    return response.data;
  },

  /**
   * Get historical data from Earth Engine
   * @param {number} lat - Latitude
   * @param {number} lon - Longitude
   * @param {string} startDate - Start date (YYYY-MM-DD)
   * @param {string} endDate - End date (YYYY-MM-DD)
   * @returns {Promise<Object>} Historical environmental data
   */
  async getHistoricalData(lat, lon, startDate, endDate) {
    const response = await axiosInstance.get('/earth-engine/historical-data/', {
      params: {
        latitude: lat,
        longitude: lon,
        start_date: startDate,
        end_date: endDate,
      },
      timeout: TIMEOUT.NORMAL,
    });
    return response.data;
  },

  // ===== YIELD PREDICTION =====

  /**
   * Predict crop yield
   * @param {Object|FormData} data - Yield prediction parameters
   * @returns {Promise<Object>} Yield prediction results
   */
  async predictYield(data) {
    const config = {
      timeout: TIMEOUT.YIELD,
    };

    // Set appropriate content type for FormData
    if (data instanceof FormData) {
      if (!data.has('user_id')) data.append('user_id', getStoredUserId());
      config.headers = { 'Content-Type': 'multipart/form-data' };
    } else if (typeof data === 'object' && data !== null) {
      data = withUserId({ ...data, async: data.async ?? true });
    }

    const response = await axiosInstance.post('/predict-yield/', data, config);
    return resolveQueuedResponse(response, { timeoutMs: TIMEOUT.YIELD });
  },

  // ===== CROP ADVISOR / AGRO ASSISTANT =====

  /**
   * Analyze image and text with AI
   * @param {FormData} formData - FormData with image and text
   * @returns {Promise<Object>} Analysis results
   */
  async analyzeImageAndText(formData) {
    const response = await axiosInstance.post('/agro-assistant/analyze/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: TIMEOUT.SLOW,
    });
    return response.data;
  },

  // ===== WEATHER & RECOMMENDATIONS =====

  /**
   * Get weather recommendations and forecasts
   * WITH REQUEST DEDUPLICATION to prevent duplicate calls
   * @param {string} location - Location name
   * @param {number} lat - Latitude (optional)
   * @param {number} lon - Longitude (optional)
   * @returns {Promise<Object>} Weather data and recommendations
   */
  async getWeatherRecommendations(location, lat = null, lon = null) {
    // Create unique key for this request
    const requestKey = lat && lon ? `${lat.toFixed(4)}_${lon.toFixed(4)}` : location;

    // Cancel any pending request for same location
    if (weatherRequestTokens.has(requestKey)) {
      const cancelToken = weatherRequestTokens.get(requestKey);
      cancelToken.cancel('New request for same location - canceling previous');
      weatherRequestTokens.delete(requestKey);
      console.log('🔄 Canceling duplicate weather request for:', requestKey);
    }

    // Create new cancel token
    const CancelToken = axios.CancelToken;
    const source = CancelToken.source();
    weatherRequestTokens.set(requestKey, source);

    try {
      let response;

      if (lat && lon) {
        // Use GET with coordinates - fast endpoint
        response = await axiosInstance.get('/weather/', {
          params: { lat, lon, location: location || '', async: true },
          timeout: TIMEOUT.FAST,
          cancelToken: source.token,
        });
      } else {
        // Use POST with location string
        response = await axiosInstance.post(
          '/weather/',
          { location, async: true },
          {
            timeout: TIMEOUT.NORMAL,
            cancelToken: source.token,
          }
        );
      }

      // Remove token on success
      weatherRequestTokens.delete(requestKey);
      return resolveQueuedResponse(response, { timeoutMs: TIMEOUT.NORMAL });
    } catch (error) {
      // Remove token on error (unless it was a cancel)
      if (!axios.isCancel(error)) {
        weatherRequestTokens.delete(requestKey);
      } else {
        console.log('✅ Weather request canceled (duplicate prevented)');
      }
      throw error;
    }
  },

  // ===== REPORTS =====

  /**
   * Download PDF report
   * @param {Object} data - Report parameters
   * @returns {Promise<boolean>} Success status
   */
  async downloadReport(data) {
    const response = await axiosInstance.post('/generate-report/', withUserId({ ...data, async: true }), {
      timeout: TIMEOUT.SLOW,
    });
    const result = await resolveQueuedResponse(response, { timeoutMs: TIMEOUT.SLOW });

    let blob;
    let filename = `agrogenius-report-${Date.now()}.pdf`;
    if (result?.content_base64) {
      const binary = atob(result.content_base64);
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      blob = new Blob([bytes], { type: result.content_type || 'application/pdf' });
      filename = result.filename || filename;
    } else {
      blob = new Blob([result], { type: 'application/pdf' });
    }

    // Create download link
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    return true;
  },

  // ===== CHAT =====

  /**
   * Send chat message
   * @param {string} sessionId - Chat session ID
   * @param {string} message - Message content
   * @param {Object} context - Optional context (weather, location)
   * @returns {Promise<Object>} Chat response
   */
  async sendChatMessage(sessionId, message, context = null) {
    const data = { content: message, user_id: getStoredUserId(), async: true };
    if (context) {
      data.context = withUserId(context);
    }
    const response = await axiosInstance.post(`/chat/${sessionId}/send_message/`, data, {
      timeout: TIMEOUT.SLOW,
    });
    return resolveQueuedResponse(response, { timeoutMs: TIMEOUT.SLOW });
  },

  /**
   * Create new chat session
   * @param {string} title - Session title (optional)
   * @returns {Promise<Object>} New session data
   */
  async createChatSession(title = 'New Chat Session') {
    const response = await axiosInstance.post('/chat/', withUserId({ title }));
    return response.data;
  },

  // ===== NOTIFICATIONS =====

  /**
   * Get notifications
   * @param {string} userId - User ID
   * @param {boolean} unreadOnly - Filter for unread only
   * @param {number} limit - Max number of notifications
   * @returns {Promise<Object>} Notifications data
   */
  async getNotifications(userId = 'guest', unreadOnly = false, limit = 50) {
    const response = await axiosInstance.get('/notifications/', {
      params: { user_id: userId, unread: unreadOnly, limit },
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Mark notification as read
   * @param {string} notificationId - Notification ID
   * @returns {Promise<Object>} Updated notification
   */
  async markNotificationRead(notificationId) {
    const response = await axiosInstance.post(`/notifications/${notificationId}/mark_read/`, {
      user_id: getStoredUserId(),
    });
    return response.data;
  },

  async markAllNotificationsRead(userId = 'guest') {
    const response = await axiosInstance.post('/notifications/mark_all_read/', {
      user_id: userId,
    });
    return response.data;
  },

  /**
   * Delete all notifications
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Success response
   */
  async clearAllNotifications(userId = 'guest') {
    const response = await axiosInstance.post('/notifications/clear_all/', {
      user_id: userId,
    });
    return response.data;
  },

  /**
   * Create notifications from weather data
   * @param {Object} weatherData - Weather data
   * @param {number} lat - Latitude
   * @param {number} lon - Longitude
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Created notifications
   */
  async createNotificationsFromWeather(weatherData, lat, lon, userId = 'guest') {
    const response = await axiosInstance.post('/notifications/create_from_weather/', {
      weather_data: weatherData,
      latitude: lat,
      longitude: lon,
      user_id: userId,
    });
    return response.data;
  },

  /**
   * Create a single notification
   * @param {Object} notificationData - { type, priority, title, message, icon, color, user_id }
   * @returns {Promise<Object>} Created notification
   */
  async createNotification(notificationData) {
    const response = await axiosInstance.post('/notifications/create-notification/', withUserId(notificationData));
    return response.data;
  },

  // ===== FARM MANAGEMENT =====

  /**
   * Get all farms for a user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} { farms: [], count: number }
   */
  async getFarms(userId = 'guest') {
    const response = await axiosInstance.get('/farms/', {
      params: { user_id: userId },
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Get user's primary farm
   * @param {string} userId - User ID
   * @returns {Promise<Object>} { farm: FarmObject or null }
   */
  async getPrimaryFarm(userId = 'guest') {
    const response = await axiosInstance.get('/farms/primary/', {
      params: { user_id: userId },
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Create a new farm
   * @param {Object} farmData - { name, latitude, longitude, location_name, area_hectares, boundary_geojson, user_id }
   * @returns {Promise<Object>} { status, farm }
   */
  async createFarm(farmData) {
    const response = await axiosInstance.post('/farms/', withUserId(farmData), {
      timeout: TIMEOUT.NORMAL,
    });
    return response.data;
  },

  /**
   * Get single farm details
   * @param {string} farmId - Farm ID
   * @returns {Promise<Object>} Farm object
   */
  async getFarm(farmId) {
    const response = await axiosInstance.get(`/farms/${farmId}/`, {
      params: { user_id: getStoredUserId() },
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Get unified dashboard data for a farm
   * @param {string} farmId - Farm ID
   * @returns {Promise<Object>} { farm, weather, crops, today_actions, alerts, stats }
   */
  async getFarmDashboard(farmId) {
    const response = await axiosInstance.get(`/farms/${farmId}/dashboard/`, {
      params: { user_id: getStoredUserId() },
      timeout: TIMEOUT.NORMAL,
    });
    return response.data;
  },

  /**
   * Add a crop to a farm
   * @param {string} farmId - Farm ID
   * @param {Object} cropData - { crop_name, variety, area_hectares, planted_date, expected_harvest_date, current_stage, predicted_yield_kg }
   * @returns {Promise<Object>} { status, crop }
   */
  async addCropToFarm(farmId, cropData) {
    const response = await axiosInstance.post(`/farms/${farmId}/add_crop/`, withUserId(cropData), {
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Update crop lifecycle stage
   * @param {string} farmId - Farm ID
   * @param {string} cropId - Crop ID
   * @param {string} stage - New stage (planning, seeding, germination, vegetative, flowering, fruiting, maturation, harvest_ready, harvested)
   * @returns {Promise<Object>} { status, crop, next_tasks }
   */
  async updateCropStage(farmId, cropId, stage) {
    const response = await axiosInstance.post(`/farms/${farmId}/update_stage/`, {
      crop_id: cropId,
      stage: stage,
      user_id: getStoredUserId(),
    }, {
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Update crop management details (variety, planting date, etc.)
   * @param {string} farmId - Farm ID
   * @param {string} cropId - Crop ID
   * @param {Object} details - Crop details object
   * @returns {Promise<Object>} Updated crop
   */
  async updateCropDetails(farmId, cropId, details) {
    const response = await axiosInstance.post(`/farms/${farmId}/update_crop_details/`, {
      crop_id: cropId,
      details: details,
      user_id: getStoredUserId(),
    }, {
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Log a farming activity
   * @param {string} farmId - Farm ID
   * @param {string} cropId - Crop ID
   * @param {string} activityType - Type: irrigation, fertilizer, pesticide, weeding, pruning, observation, harvest
   * @param {string} title - Activity title
   * @param {string} description - Activity description
   * @returns {Promise<Object>} { status, activity }
   */
  async logCropActivity(farmId, cropId, activityType, title = '', description = '') {
    const response = await axiosInstance.post(`/farms/${farmId}/log_activity/`, {
      crop_id: cropId,
      activity_type: activityType,
      title: title,
      description: description,
      user_id: getStoredUserId(),
    }, {
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Get activity timeline for a farm
   * @param {string} farmId - Farm ID
   * @returns {Promise<Object>} { farm_id, activities: [] }
   */
  async getFarmActivities(farmId) {
    const response = await axiosInstance.get(`/farms/${farmId}/activities/`, {
      params: { user_id: getStoredUserId() },
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Update farm details
   * @param {string} farmId - Farm ID
   * @param {Object} data - Updated farm data
   * @returns {Promise<Object>} Updated farm
   */
  async updateFarm(farmId, data) {
    const response = await axiosInstance.patch(`/farms/${farmId}/`, withUserId(data), {
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },

  /**
   * Delete a farm
   * @param {string} farmId - Farm ID
   * @returns {Promise<boolean>} Success
   */
  async deleteFarm(farmId) {
    await axiosInstance.delete(`/farms/${farmId}/`, {
      params: { user_id: getStoredUserId() },
    });
    return true;
  },

  async getJobStatus(jobId) {
    const response = await axiosInstance.get(`/jobs/${jobId}/`, {
      timeout: TIMEOUT.FAST,
    });
    return response.data;
  },
};

// Export both the configured axios instance and API methods
export { axiosInstance, API_BASE_URL, TIMEOUT };
export default api;
