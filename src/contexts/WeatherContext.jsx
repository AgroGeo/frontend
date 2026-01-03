import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useLocationContext } from './LocationContext';

const WeatherContext = createContext();

export const WeatherProvider = ({ children }) => {
  const [weatherData, setWeatherData] = useState(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [weatherAlerts, setWeatherAlerts] = useState([]);
  const [weatherRecommendations, setWeatherRecommendations] = useState([]);
  const { selectedLocation } = useLocationContext();

  const refreshWeather = useCallback(async () => {
    if (!selectedLocation?.lat || !selectedLocation?.lng) return;

    setIsLoadingWeather(true);
    try {
      const data = await api.getWeatherRecommendations(
        selectedLocation.name,
        selectedLocation.lat,
        selectedLocation.lng
      );
      setWeatherData(data);
      if (data.alerts) setWeatherAlerts(data.alerts);
      if (data.recommendations) setWeatherRecommendations(data.recommendations);

      // Trigger critical weather notifications (only for extreme conditions)
      if (data.current) {
        const { temperature, precipitation, wind_speed } = data.current;

        // Only create notifications for truly critical conditions
        if (temperature > 40 || temperature < 5 || precipitation > 50 || wind_speed > 50) {
          try {
            // Import dynamically to avoid circular dependencies
            const notifModule = await import('./NotificationContext');
            // Weather alerts will be created via the notification context
            // This is handled by the NotificationContext.triggerWeatherAlerts
            console.log('🔔 Critical weather detected, notification will be triggered');
          } catch (e) {
            // Notifications are optional, don't block weather fetch
          }
        }
      }
    } catch (error) {
      console.error('Error fetching weather:', error);
    } finally {
      setIsLoadingWeather(false);
    }
  }, [selectedLocation]);

  useEffect(() => {
    refreshWeather();
  }, [refreshWeather]);

  const updateWeatherData = (data) => {
    setWeatherData(data);
  };

  const updateWeatherAlerts = (alerts) => {
    setWeatherAlerts(alerts);
  };

  const updateWeatherRecommendations = (recommendations) => {
    setWeatherRecommendations(recommendations);
  };

  return (
    <WeatherContext.Provider
      value={{
        weatherData,
        isLoadingWeather,
        updateWeatherData,
        weatherAlerts,
        updateWeatherAlerts,
        weatherRecommendations,
        updateWeatherRecommendations,
        refreshWeather,
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
};

export const useWeatherContext = () => useContext(WeatherContext);
export const useWeather = () => useContext(WeatherContext);
