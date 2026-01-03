import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for getting user's GPS location
 * @param {Object} options - Geolocation options
 * @returns {Object} - { location, loading, error, refetch }
 */
export const useGeoLocation = (options = {}) => {
  const {
    enableHighAccuracy = true,
    timeout = 8000,
    maximumAge = 60000,
  } = options;

  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy,
          timeout,
          maximumAge,
        });
      });

      const { latitude: lat, longitude: lng } = position.coords;

      // Reverse geocode to get location name
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
          {
            headers: {
              'User-Agent': 'AgroGenius-App',
            },
          }
        );
        const data = await response.json();

        // Extract detailed location name
        const address = data.address || {};
        const locationName =
          address.village ||
          address.neighbourhood ||
          address.hamlet ||
          address.suburb ||
          address.locality ||
          address.town ||
          address.city ||
          address.district ||
          address.state ||
          data.display_name;

        const newLocation = {
          lat,
          lng,
          name: locationName,
          address,
        };

        setLocation(newLocation);
        setLoading(false);
        return newLocation;
      } catch (geocodeError) {
        console.error('Reverse geocoding error:', geocodeError);
        // Still set location even if geocoding fails
        const newLocation = {
          lat,
          lng,
          name: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        };
        setLocation(newLocation);
        setLoading(false);
        return newLocation;
      }
    } catch (geoError) {
      console.error('Geolocation error:', geoError);
      let errorMessage = 'Failed to get location';
      
      switch (geoError.code) {
        case geoError.PERMISSION_DENIED:
          errorMessage = 'Location permission denied';
          break;
        case geoError.POSITION_UNAVAILABLE:
          errorMessage = 'Location information unavailable';
          break;
        case geoError.TIMEOUT:
          errorMessage = 'Location request timed out';
          break;
        default:
          errorMessage = geoError.message;
      }
      
      setError(errorMessage);
      setLoading(false);
      throw new Error(errorMessage);
    }
  }, [enableHighAccuracy, timeout, maximumAge]);

  return {
    location,
    loading,
    error,
    getLocation,
    refetch: getLocation,
  };
};

export default useGeoLocation;

