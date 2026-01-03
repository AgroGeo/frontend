import React, { createContext, useState, useContext, useCallback, useEffect } from 'react';
import { useUser } from './UserContext';

const LocationContext = createContext();

export const LocationProvider = ({ children }) => {
    const { user, isGuest } = useUser();
    const [selectedLocation, setSelectedLocation] = useState({
        lat: 24.4288,
        lng: 54.6157,
        name: 'Masdar City, Abu Dhabi, UAE',
    });
    const [drawnArea, setDrawnArea] = useState(null);
    const [isLoadingLocation, setIsLoadingLocation] = useState(false);

    // Load user's saved location (future: from API)
    useEffect(() => {
        if (user?.savedLocation) {
            setSelectedLocation(user.savedLocation);
        }
    }, [user]);

    const updateLocation = (newLocation) => {
        setSelectedLocation(newLocation);
    };

    const updateDrawnArea = (newArea) => {
        setDrawnArea(newArea);
    };

    const reverseGeocode = async (lat, lng) => {
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
            );
            const data = await response.json();

            if (data && data.display_name) {
                return data.display_name;
            }
            return `${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`;
        } catch (error) {
            console.error('Error reverse geocoding:', error);
            return `${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`;
        }
    };

    const getUserLocation = useCallback(async () => {
        return new Promise((resolve, reject) => {
            setIsLoadingLocation(true);

            if (!navigator.geolocation) {
                setIsLoadingLocation(false);
                reject(new Error('Geolocation not supported'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude: lat, longitude: lng } = position.coords;
                    const fullAddress = await reverseGeocode(lat, lng);

                    const newLocation = {
                        lat,
                        lng,
                        name: fullAddress,
                    };

                    setSelectedLocation(newLocation);
                    setIsLoadingLocation(false);
                    resolve(newLocation);
                },
                (error) => {
                    console.error('Geolocation error:', error);
                    setIsLoadingLocation(false);
                    reject(error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000,
                }
            );
        });
    }, []);

    return (
        <LocationContext.Provider value={{
            selectedLocation,
            location: selectedLocation,
            updateLocation,
            drawnArea,
            updateDrawnArea,
            getUserLocation,
            isLoadingLocation,
        }}>
            {children}
        </LocationContext.Provider>
    );
};

export const useLocationContext = () => useContext(LocationContext);
export const useLocation = () => useContext(LocationContext);
