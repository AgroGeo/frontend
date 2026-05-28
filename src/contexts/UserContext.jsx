import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '@services/api';

const UserContext = createContext();

export const useUser = () => {
    const context = useContext(UserContext);
    if (!context) {
        throw new Error('useUser must be used within UserProvider');
    }
    return context;
};

export const UserProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(() => localStorage.getItem('authToken'));
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    // Check if user is authenticated
    const isAuthenticated = !!token && !!user;
    const isGuest = user?.type === 'guest';

    // Get user ID for API calls (real user ID or guest ID)
    const getUserId = useCallback(() => {
        if (user?.id) return user.id.toString();
        if (user?.guestId) return user.guestId;
        return 'guest';
    }, [user]);

    // Sync userId to localStorage for contexts that need it
    useEffect(() => {
        const userId = getUserId();
        if (userId && userId !== 'guest') {
            localStorage.setItem('userId', userId);
        }
    }, [user, getUserId]);

    // Restore session on mount
    useEffect(() => {
        const restoreSession = async () => {
            const savedToken = localStorage.getItem('authToken');
            const savedUser = localStorage.getItem('user');

            if (savedUser) {
                try {
                    const parsedUser = JSON.parse(savedUser);

                    // Guest sessions do not have auth tokens, but they still
                    // need access to the dashboard workflows.
                    if (parsedUser.type === 'guest') {
                        setUser(parsedUser);
                        setToken(null);
                        setIsLoading(false);
                        return;
                    }

                    if (!savedToken) {
                        localStorage.removeItem('user');
                        setIsLoading(false);
                        return;
                    }

                    // Validate token with server
                    const response = await api.getUser(savedToken);
                    if (response.status === 'success') {
                        setUser({ ...response.user, type: 'registered' });
                        setToken(savedToken);
                    } else {
                        // Token invalid, clear session
                        localStorage.removeItem('authToken');
                        localStorage.removeItem('user');
                    }
                } catch (err) {
                    console.error('Session restore failed:', err);
                    localStorage.removeItem('authToken');
                    localStorage.removeItem('user');
                }
            }
            setIsLoading(false);
        };

        restoreSession();
    }, []);

    // Register new user
    const register = async (userData) => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await api.register(userData);

            if (response.status === 'success') {
                const newUser = { ...response.user, type: 'registered', role: response.role };
                setUser(newUser);
                setToken(response.token);
                localStorage.setItem('authToken', response.token);
                localStorage.setItem('user', JSON.stringify(newUser));
                return { success: true };
            }

            setError(response.errors || response.message);
            return { success: false, errors: response.errors };
        } catch (err) {
            const errorMsg = err.response?.data?.errors || 'Registration failed';
            setError(errorMsg);
            return { success: false, errors: errorMsg };
        } finally {
            setIsLoading(false);
        }
    };

    // Login user
    const login = async (username, password) => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await api.login({ username, password });

            if (response.status === 'success') {
                const loggedInUser = { ...response.user, type: 'registered' };
                setUser(loggedInUser);
                setToken(response.token);
                localStorage.setItem('authToken', response.token);
                localStorage.setItem('user', JSON.stringify(loggedInUser));
                return { success: true };
            }

            setError(response.message || 'Invalid credentials');
            return { success: false, message: response.message };
        } catch (err) {
            const errorMsg = err.response?.data?.message || 'Login failed';
            setError(errorMsg);
            return { success: false, message: errorMsg };
        } finally {
            setIsLoading(false);
        }
    };

    // Guest login
    const guestLogin = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await api.guestLogin();

            const guestUser = {
                id: null,
                guestId: response.guest_id,
                username: 'Guest',
                first_name: 'Guest',
                last_name: 'User',
                email: null,
                type: 'guest'
            };

            setUser(guestUser);
            setToken(null);
            localStorage.setItem('user', JSON.stringify(guestUser));
            return { success: true };
        } catch (err) {
            // Fallback: create local guest session
            const guestUser = {
                id: null,
                guestId: `guest-${Date.now()}`,
                username: 'Guest',
                first_name: 'Guest',
                last_name: 'User',
                email: null,
                type: 'guest'
            };

            setUser(guestUser);
            setToken(null);
            localStorage.setItem('user', JSON.stringify(guestUser));
            return { success: true };
        } finally {
            setIsLoading(false);
        }
    };

    // Logout
    const logout = async () => {
        try {
            if (token) {
                await api.logout(token);
            }
        } catch (err) {
            console.error('Logout API call failed:', err);
        }

        // Clear local state regardless of API result
        setUser(null);
        setToken(null);
        setError(null);
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        localStorage.removeItem('userId');
    };

    // Update profile
    const updateProfile = async (data) => {
        if (!token) return { success: false, message: 'Not authenticated' };

        try {
            const response = await api.updateProfile(data, token);
            if (response.status === 'success') {
                const updatedUser = { ...response.user, type: 'registered' };
                setUser(updatedUser);
                localStorage.setItem('user', JSON.stringify(updatedUser));
                return { success: true };
            }
            return { success: false, message: response.message };
        } catch (err) {
            return { success: false, message: 'Update failed' };
        }
    };

    const value = {
        user,
        token,
        isAuthenticated,
        isGuest,
        isLoading,
        error,
        getUserId,
        register,
        login,
        guestLogin,
        logout,
        updateProfile,
        clearError: () => setError(null)
    };

    return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export default UserContext;
