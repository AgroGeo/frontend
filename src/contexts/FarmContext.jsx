import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const FarmContext = createContext();

export const FarmProvider = ({ children }) => {
    const [selectedFarm, setSelectedFarm] = useState(null);
    const [userFarms, setUserFarms] = useState([]);
    const [isLoadingFarms, setIsLoadingFarms] = useState(false);

    // Initialize from local storage
    useEffect(() => {
        const storedFarm = localStorage.getItem('selectedFarm');
        if (storedFarm) {
            try {
                setSelectedFarm(JSON.parse(storedFarm));
            } catch (e) {
                console.error("Failed to parse stored farm", e);
                localStorage.removeItem('selectedFarm');
            }
        }
    }, []);

    // Sync to local storage
    useEffect(() => {
        if (selectedFarm) {
            localStorage.setItem('selectedFarm', JSON.stringify(selectedFarm));
        } else {
            localStorage.removeItem('selectedFarm');
        }
    }, [selectedFarm]);

    // Helper to fetch user farms
    const refreshFarms = async (userId) => {
        if (!userId) return;
        setIsLoadingFarms(true);
        try {
            const response = await api.getFarms(userId);
            if (response && response.farms) {
                setUserFarms(response.farms);
                // If selected farm exists, update it with fresh data
                if (selectedFarm) {
                    const fresh = response.farms.find(f => f.id === selectedFarm.id);
                    if (fresh) setSelectedFarm(fresh);
                }
            }
        } catch (error) {
            console.error("Error fetching farms:", error);
        } finally {
            setIsLoadingFarms(false);
        }
    };

    const clearSelectedFarm = () => setSelectedFarm(null);

    return (
        <FarmContext.Provider value={{
            selectedFarm,
            setSelectedFarm,
            clearSelectedFarm,
            userFarms,
            refreshFarms,
            isLoadingFarms
        }}>
            {children}
        </FarmContext.Provider>
    );
};

export const useFarm = () => useContext(FarmContext);
export default FarmContext;
