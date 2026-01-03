import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useUser } from './UserContext';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

// Local storage key for tracking if welcome was shown
const WELCOME_SHOWN_KEY = 'agrogenius_welcome_shown';

export const NotificationProvider = ({ children }) => {
  const { getUserId, user, isAuthenticated } = useUser();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const hasShownWelcome = useRef(false);

  // Fetch notifications from API
  const fetchNotifications = useCallback(async (unreadOnly = false, limit = 50) => {
    setIsLoadingNotifications(true);

    try {
      const { default: api } = await import('@services/api');
      const userId = getUserId();
      const data = await api.getNotifications(userId, unreadOnly, limit);

      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
      setIsLoadingNotifications(false);

      return data;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setIsLoadingNotifications(false);
      throw error;
    }
  }, [getUserId]);

  // Mark notification as read
  const markAsRead = useCallback(async (notificationId) => {
    try {
      const { default: api } = await import('@services/api');
      await api.markNotificationRead(notificationId);

      setNotifications(prev =>
        prev.map(notif =>
          notif.id === notificationId ? { ...notif, read: true } : notif
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    try {
      const { default: api } = await import('@services/api');
      const userId = getUserId();
      await api.markAllNotificationsRead(userId);

      setNotifications(prev =>
        prev.map(notif => ({ ...notif, read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }, [getUserId]);

  // Delete all notifications
  const clearAll = useCallback(async () => {
    try {
      const { default: api } = await import('@services/api');
      const userId = getUserId();
      await api.clearAllNotifications(userId);

      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Error clearing all notifications:', error);
      throw error;
    }
  }, [getUserId]);

  // Add notification locally (for real-time updates)
  const addNotification = useCallback((notification) => {
    setNotifications(prev => [notification, ...prev]);
    if (!notification.read) {
      setUnreadCount(prev => prev + 1);
    }
  }, []);

  // ========================================
  // NOTIFICATION TRIGGERS
  // ========================================

  /**
   * 1. WELCOME NOTIFICATION
   * Triggered once per user (guest or logged-in)
   */
  const triggerWelcomeNotification = useCallback(async () => {
    const userId = getUserId();

    // Make welcome key user-specific
    const userWelcomeKey = `agrogenius_welcome_shown_${userId}`;
    const alreadyShown = localStorage.getItem(userWelcomeKey);

    if (alreadyShown || hasShownWelcome.current) return;

    try {
      const { default: api } = await import('@services/api');

      // Create welcome notification via API
      const response = await api.createNotification({
        type: 'welcome',
        priority: 'info',
        title: '👋 Welcome to AgroGenius!',
        message: 'Start by setting your farm location to get personalized weather alerts and yield forecasts.',
        icon: 'fa-hand-wave',
        color: 'emerald',
        user_id: userId
      });

      if (response.notification) {
        addNotification(response.notification);
      }

      // Mark as shown for this user
      localStorage.setItem(userWelcomeKey, 'true');
      hasShownWelcome.current = true;

      // Also refresh notifications to ensure we have latest
      await fetchNotifications();
    } catch (error) {
      console.error('Error creating welcome notification:', error);
    }
  }, [getUserId, addNotification, fetchNotifications]);

  /**
   * 2. CRITICAL WEATHER ALERTS
   * Triggered when extreme weather conditions are detected
   */
  const triggerWeatherAlerts = useCallback(async (weatherData) => {
    if (!weatherData?.current) return [];

    const { temperature, humidity, precipitation, wind_speed } = weatherData.current;
    const alerts = [];

    // Check for extreme conditions
    if (temperature > 40) {
      alerts.push({
        type: 'weather_alert',
        priority: 'high',
        title: '🔴 Extreme Heat Alert',
        message: `Temperature is ${temperature}°C. Irrigate your crops immediately and provide shade.`,
        icon: 'fa-temperature-high',
        color: 'red'
      });
    } else if (temperature < 5) {
      alerts.push({
        type: 'weather_alert',
        priority: 'high',
        title: '❄️ Frost Warning',
        message: `Temperature is ${temperature}°C. Cover or protect frost-sensitive crops tonight.`,
        icon: 'fa-snowflake',
        color: 'blue'
      });
    }

    if (precipitation > 50) {
      alerts.push({
        type: 'weather_alert',
        priority: 'high',
        title: '🌧️ Heavy Rain Alert',
        message: `Expected precipitation: ${precipitation}mm. Check drainage systems.`,
        icon: 'fa-cloud-showers-heavy',
        color: 'blue'
      });
    }

    if (wind_speed > 50) {
      alerts.push({
        type: 'weather_alert',
        priority: 'high',
        title: '💨 Strong Wind Warning',
        message: `Wind speed is ${wind_speed} km/h. Secure equipment and protect crops.`,
        icon: 'fa-wind',
        color: 'orange'
      });
    }

    // Create notifications for each alert (with deduplication on backend)
    if (alerts.length > 0) {
      try {
        const { default: api } = await import('@services/api');
        const userId = getUserId();

        for (const alert of alerts) {
          await api.createNotification({
            ...alert,
            user_id: userId
          });
        }

        // Refresh notifications
        await fetchNotifications();
      } catch (error) {
        console.error('Error creating weather alerts:', error);
      }
    }

    return alerts;
  }, [getUserId, fetchNotifications]);

  /**
   * 3. YIELD REPORT READY
   * Called from Yield Forecasting page after report is generated
   */
  const triggerYieldReportNotification = useCallback(async (cropName, predictedYield, farmName = 'Your Farm') => {
    try {
      const { default: api } = await import('@services/api');
      const userId = getUserId();

      const isLowYield = predictedYield < 2.0; // Below 2 tons/ha is considered low

      await api.createNotification({
        type: 'yield_report',
        priority: isLowYield ? 'high' : 'medium',
        title: isLowYield
          ? `⚠️ Low Yield Predicted for ${cropName}`
          : `📊 Yield Forecast Ready for ${cropName}`,
        message: `Predicted yield: ${predictedYield} tons/ha at ${farmName}. View full report for details.`,
        icon: 'fa-chart-bar',
        color: isLowYield ? 'orange' : 'emerald',
        user_id: userId
      });

      await fetchNotifications();
    } catch (error) {
      console.error('Error creating yield report notification:', error);
    }
  }, [getUserId, fetchNotifications]);

  /**
   * 4. DISEASE/PEST DETECTED
   * Called from Crop Advisor when AI detects issues
   */
  const triggerDiseasePestNotification = useCallback(async (issueType, issueName) => {
    try {
      const { default: api } = await import('@services/api');
      const userId = getUserId();

      await api.createNotification({
        type: 'disease_pest',
        priority: 'high',
        title: issueType === 'disease'
          ? `🔴 Disease Detected: ${issueName}`
          : `🐛 Pest Identified: ${issueName}`,
        message: `${issueName} found in your crop image. View treatment recommendations.`,
        icon: issueType === 'disease' ? 'fa-virus' : 'fa-bug',
        color: 'red',
        user_id: userId
      });

      await fetchNotifications();
    } catch (error) {
      console.error('Error creating disease/pest notification:', error);
    }
  }, [getUserId, fetchNotifications]);

  /**
   * 5. HARVEST REMINDER
   * Called when checking farm crops for approaching harvest
   */
  const triggerHarvestReminder = useCallback(async (cropName, daysUntilHarvest, farmName = 'Your Farm') => {
    // Only trigger at 7 days and 2 days
    if (daysUntilHarvest !== 7 && daysUntilHarvest > 2) return;

    try {
      const { default: api } = await import('@services/api');
      const userId = getUserId();

      const isUrgent = daysUntilHarvest <= 2;

      await api.createNotification({
        type: 'harvest_reminder',
        priority: isUrgent ? 'high' : 'medium',
        title: isUrgent
          ? `⏰ Harvest Now: ${cropName}`
          : `🌾 Harvest Approaching: ${cropName}`,
        message: isUrgent
          ? `Optimal harvest window for ${cropName}! Only ${daysUntilHarvest} day(s) remaining.`
          : `Your ${cropName} at ${farmName} is 7 days from harvest. Prepare equipment.`,
        icon: isUrgent ? 'fa-clock' : 'fa-wheat-awn',
        color: isUrgent ? 'red' : 'amber',
        user_id: userId
      });

      await fetchNotifications();
    } catch (error) {
      console.error('Error creating harvest reminder:', error);
    }
  }, [getUserId, fetchNotifications]);

  // Fetch notifications on mount and when user changes (login/logout)
  useEffect(() => {
    // Reset welcome flag when user changes
    hasShownWelcome.current = false;

    // Fetch notifications for current user
    fetchNotifications().catch(() => { });

    // Trigger welcome notification for first-time users (per user)
    triggerWelcomeNotification();
  }, [fetchNotifications, triggerWelcomeNotification, user?.id, user?.guestId]);

  const value = {
    // State
    notifications,
    unreadCount,
    isLoadingNotifications,

    // Actions
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    clearAll,
    addNotification,

    // Triggers (for other components to use)
    triggerWelcomeNotification,
    triggerWeatherAlerts,
    triggerYieldReportNotification,
    triggerDiseasePestNotification,
    triggerHarvestReminder,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};
