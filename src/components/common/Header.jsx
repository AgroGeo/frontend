import { useApp } from '@contexts/AppContext';
import { useLocation as useLocationContext } from '@contexts/LocationContext';
import { useNotifications } from '@contexts/NotificationContext';
import { useUser } from '@contexts/UserContext';
import useTranslation from '@utils/translations';
import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

// Route to page info mapping
const routeInfo = {
    '/dashboard': { name: 'Dashboard', icon: 'fa-home', gradient: 'from-blue-500 to-cyan-500' },
    '/yield-forecasting': { name: 'Yield Forecasting', icon: 'fa-chart-line', gradient: 'from-emerald-500 to-teal-500' },
    '/farm-management': { name: 'Farm Management', icon: 'fa-tractor', gradient: 'from-amber-500 to-orange-500' },
    '/crop-advisor': { name: 'Crop Advisor', icon: 'fa-seedling', gradient: 'from-purple-500 to-pink-500' },
    '/weather-insights': { name: 'Weather Insights', icon: 'fa-cloud-sun', gradient: 'from-orange-500 to-red-500' },
};


const Header = () => {
    const { toggleSidebar } = useApp();
    const { location, getUserLocation, isLoadingLocation } = useLocationContext();
    const routeLocation = useLocation(); // React Router location
    const {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        clearAll,
        fetchNotifications
    } = useNotifications();
    const { t } = useTranslation();

    // Get current page info based on route
    const currentPage = routeInfo[routeLocation.pathname] || { name: 'Dashboard', icon: 'fa-home', gradient: 'from-blue-500 to-cyan-500' };

    const [showNotifications, setShowNotifications] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [localNotifications, setLocalNotifications] = useState([]);
    const notificationRef = useRef(null);
    const profileRef = useRef(null);
    const [pageLimit, setPageLimit] = useState(5);
    const navigate = useNavigate();

    // User context
    const { user, isGuest, isAuthenticated, logout } = useUser();

    // Removed infinite loop useEffect
    // Initial fetch is handled by NotificationContext
    // Logic for pageLimit is now handled in render slice

    // Update local state when notifications change
    useEffect(() => {
        // Mock notifications as fallback if needed, but aim to use real data
        const mockNotifications = [
            { id: 1, title: 'Weather Alert', message: 'High temperature expected tomorrow (38°C)', type: 'warning', read: false, created_at: new Date().toISOString() },
            { id: 2, title: 'Crop Advisory', message: 'Optimal irrigation time: 6:00 AM - 8:00 AM', type: 'info', read: false, created_at: new Date(Date.now() - 3600000).toISOString() },
            { id: 3, title: 'Yield Forecast', message: 'New yield prediction available for your field', type: 'success', read: true, created_at: new Date(Date.now() - 86400000).toISOString() },
            { id: 4, title: 'Market Update', message: 'Wheat prices up by 5% this week', type: 'info', read: true, created_at: new Date(Date.now() - 172800000).toISOString() },
            { id: 5, title: 'System Maintenance', message: 'Scheduled maintenance tonight at 2 AM', type: 'warning', read: true, created_at: new Date(Date.now() - 259200000).toISOString() },
            { id: 6, title: 'Soil Health', message: 'Nitrogen levels optimal in Sector 4', type: 'success', read: true, created_at: new Date(Date.now() - 345600000).toISOString() },
            { id: 7, title: 'New Feature', message: 'Check out the new AI chat assistant!', type: 'info', read: true, created_at: new Date(Date.now() - 432000000).toISOString() },
        ];

        let sourceNotifications = [];
        if (notifications && notifications.length > 0) {
            sourceNotifications = notifications;
        } else if (!notifications) {
            // Only use mocks if notifications is null/undefined (not just empty array from server)
            // But we can mix them? No, let's stick to server data if fetch happened.
            sourceNotifications = mockNotifications;
        } else {
            // notifications is [], means server returned empty.
            // If we want to show MOCKS for demo purposes even if server is empty:
            // sourceNotifications = mockNotifications; 
            // Better: use server data. If empty, it's empty.
            sourceNotifications = [];
        }

        // Apply fallback if really needed (e.g. for demo)
        // Apply fallback if really needed (e.g. for demo)
        if (sourceNotifications.length === 0 && process.env.NODE_ENV === 'development') {
            // sourceNotifications = mockNotifications; 
        }

        setLocalNotifications(sourceNotifications);
    }, [notifications]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setShowNotifications(false);
            }
        };

        if (showNotifications) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showNotifications]);

    // Close profile menu on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (profileRef.current && !profileRef.current.contains(event.target)) {
                setShowProfileMenu(false);
            }
        };

        if (showProfileMenu) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showProfileMenu]);

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    // User display helpers
    const getUserInitials = () => {
        if (!user) return 'G';
        const first = user.first_name?.[0] || user.username?.[0] || 'G';
        const last = user.last_name?.[0] || '';
        return (first + last).toUpperCase();
    };

    const getUserDisplayName = () => {
        if (!user) return 'Guest';
        if (user.first_name) return user.first_name;
        return user.username || 'Guest';
    };

    const handleLocationRefresh = async () => {
        try {
            await getUserLocation();
        } catch (error) {
            console.error('Error refreshing location:', error);
        }
    };

    const handleMarkAsRead = async (notifId) => {
        // Update local state immediately for UI
        setLocalNotifications(prev =>
            prev.map(n => n.id === notifId ? { ...n, read: true } : n)
        );
        // Call API to persist
        try {
            await markAsRead?.(notifId);
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const handleMarkAllAsRead = async () => {
        // Update local state immediately for UI
        setLocalNotifications(prev => prev.map(n => ({ ...n, read: true })));
        // Call API to persist
        try {
            await markAllAsRead?.();
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const handleShowMore = () => {
        setPageLimit(prev => prev + 5);
        // We don't fetch from here anymore to avoid the "shrinking list" bug
        // Context already has 50 items. We just show more of them.
        // If we really need more than 50, we would check notifications.length and fetch if needed.
        if (notifications.length >= 50 && pageLimit + 5 > notifications.length) {
            fetchNotifications(false, pageLimit + 5);
        }
    };

    // Calculate unread count (read = false)
    const unreadLocalCount = localNotifications.filter(n => !n.read).length;

    const getNotificationIcon = (type) => {
        switch (type) {
            case 'warning': return { icon: 'fa-exclamation-triangle', color: 'text-white', bg: 'bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-amber-500/30' };
            case 'error': return { icon: 'fa-times-circle', color: 'text-white', bg: 'bg-gradient-to-br from-red-400 to-pink-500 shadow-lg shadow-red-500/30' };
            case 'success': return { icon: 'fa-check-circle', color: 'text-white', bg: 'bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/30' };
            case 'info':
            default: return { icon: 'fa-info-circle', color: 'text-white', bg: 'bg-gradient-to-br from-blue-400 to-indigo-500 shadow-lg shadow-blue-500/30' };
        }
    };

    const formatTime = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        return `${diffDays}d ago`;
    };

    const formatLocationDisplay = (loc) => {
        if (!loc?.name) return 'Masdar City, Abu Dhabi';
        return loc.name.length > 25 ? loc.name.substring(0, 25) + '...' : loc.name;
    };

    return (
        <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 shadow-md backdrop-blur-sm bg-opacity-95 dark:bg-opacity-95">
            <div className="px-4 md:px-6 py-3 flex items-center justify-between">
                {/* Left Side - Menu + Current Page */}
                <div className="flex items-center gap-2 sm:gap-3">
                    <button
                        onClick={toggleSidebar}
                        className="md:hidden p-2 sm:p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-all shadow-sm"
                    >
                        <i className="fas fa-bars text-base"></i>
                    </button>

                    {/* Current Page Indicator */}
                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className={`w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br ${currentPage.gradient} rounded-xl flex items-center justify-center shadow-lg`}>
                            <i className={`fas ${currentPage.icon} text-white text-base sm:text-lg`}></i>
                        </div>
                        <div>
                            <h2 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 dark:text-white">
                                {currentPage.name}
                            </h2>
                            <p className="text-xs text-gray-500 dark:text-slate-400 hidden sm:block">AgroGenius</p>
                        </div>
                    </div>
                </div>

                {/* Right Side - Location + Notifications */}
                <div className="flex items-center gap-2 md:gap-3">
                    {/* Location Badge */}
                    <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl border border-emerald-200 dark:border-emerald-500/30 shadow-sm">
                        <i className="fas fa-map-marker-alt text-emerald-500 text-sm"></i>
                        <span className="text-base font-semibold text-gray-700 dark:text-emerald-400 max-w-[120px] lg:max-w-[180px] truncate">
                            {formatLocationDisplay(location)}
                        </span>
                        <button
                            onClick={handleLocationRefresh}
                            disabled={isLoadingLocation}
                            className="text-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors"
                            title="Refresh location"
                        >
                            <i className={`fas fa-sync-alt text-sm ${isLoadingLocation ? 'animate-spin' : ''}`}></i>
                        </button>
                    </div>

                    {/* Notification Bell with Count */}
                    <div className="relative" ref={notificationRef}>
                        <button
                            onClick={() => setShowNotifications(!showNotifications)}
                            className="relative p-3 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-all shadow-sm"
                        >
                            <i className="fas fa-bell text-gray-600 dark:text-gray-300 text-lg"></i>
                            {/* Show unread count badge (read = false) */}
                            {unreadLocalCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold shadow-lg shadow-red-500/50 ring-2 ring-white dark:ring-slate-900 z-10">
                                    {unreadLocalCount > 99 ? '99+' : unreadLocalCount}
                                </span>
                            )}
                        </button>

                        {/* Notification Dropdown - Premium Design */}
                        {showNotifications && (
                            <div className="absolute right-0 top-full mt-2 w-80 md:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 z-50 overflow-hidden backdrop-blur-xl animate-fade-in-up">
                                {/* Header - Premium Gradient */}
                                <div className="p-4 border-b border-gray-200 dark:border-slate-700 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-slate-800 dark:to-slate-900">
                                    <h3 className="font-bold text-gray-900 dark:text-white text-lg flex items-center gap-2">
                                        <i className="fas fa-bell text-emerald-500 dark:text-emerald-400"></i>
                                        Notifications
                                        {unreadLocalCount > 0 && (
                                            <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-bold animate-pulse">{unreadLocalCount > 99 ? '99+' : unreadLocalCount}</span>
                                        )}
                                    </h3>
                                </div>

                                {/* Notifications List - Premium Cards */}
                                <div className="max-h-80 overflow-y-auto bg-white dark:bg-slate-900 scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700">
                                    {localNotifications.length > 0 ? (
                                        <div className="p-2 space-y-2">
                                            {localNotifications.slice(0, pageLimit).map((notif) => {
                                                const { icon, color, bg } = getNotificationIcon(notif.type);
                                                return (
                                                    <div
                                                        key={notif.id}
                                                        onClick={() => handleMarkAsRead(notif.id)}
                                                        className={`p-3 rounded-xl cursor-pointer transition-all border
                                                            ${!notif.read
                                                                ? 'bg-emerald-50 dark:bg-slate-800 border-emerald-300 dark:border-emerald-500/30 shadow-lg shadow-emerald-500/20 dark:shadow-emerald-500/10 scale-[1.01]'
                                                                : 'bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800/80 border-transparent hover:border-gray-200 dark:hover:border-slate-700'
                                                            } group`}
                                                    >
                                                        <div className="flex gap-3">
                                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${bg} shadow-md group-hover:scale-110 transition-transform duration-300`}>
                                                                <i className={`fas ${icon} ${color} text-base`}></i>
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <p className={`text-sm truncate ${!notif.read ? 'font-bold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-slate-400'}`}>
                                                                        {notif.title}
                                                                    </p>
                                                                    <span className="text-xs text-gray-500 dark:text-slate-500 flex-shrink-0 whitespace-nowrap">{formatTime(notif.created_at)}</span>
                                                                </div>
                                                                <p className={`text-xs mt-1 line-clamp-2 ${!notif.read ? 'text-gray-800 dark:text-gray-300 font-medium' : 'text-gray-500 dark:text-slate-500'}`}>
                                                                    {notif.message}
                                                                </p>
                                                            </div>
                                                            {!notif.read && (
                                                                <div className="w-2 h-2 bg-blue-500 rounded-full shadow-lg shadow-blue-500/50 self-center animate-pulse"></div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="p-8 text-center">
                                            <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
                                                <i className="fas fa-bell-slash text-2xl text-gray-400 dark:text-slate-600"></i>
                                            </div>
                                            <p className="font-semibold text-gray-600 dark:text-slate-400">No notifications</p>
                                            <p className="text-sm text-gray-500 dark:text-slate-500 mt-1">You're all caught up!</p>
                                        </div>
                                    )}
                                </div>

                                {/* Footer - Mark All Read + Clear All */}
                                <div className="p-3 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800">
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleMarkAllAsRead}
                                            disabled={unreadLocalCount === 0}
                                            className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 border
                                                ${unreadLocalCount > 0
                                                    ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                                                    : 'text-gray-400 dark:text-gray-600 bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700 cursor-not-allowed'
                                                }`}
                                        >
                                            <i className="fas fa-check-double"></i> Mark All Read
                                        </button>
                                        <button
                                            onClick={() => {
                                                clearAll?.();
                                                setShowNotifications(false);
                                            }}
                                            className="flex-1 py-2.5 text-xs sm:text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 border border-red-200 dark:border-red-500/30"
                                        >
                                            <i className="fas fa-trash-alt"></i> Clear All
                                        </button>
                                    </div>

                                    {/* Show More Button */}
                                    {localNotifications.length >= pageLimit && (
                                        <div className="mt-2 pt-2 border-t border-gray-200 dark:border-slate-700/50">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleShowMore();
                                                }}
                                                className="w-full py-2 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors font-medium flex items-center justify-center gap-1"
                                            >
                                                Show More <i className="fas fa-chevron-down text-xs"></i>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* User Profile Dropdown */}
                    <div className="relative" ref={profileRef}>
                        <button
                            onClick={() => setShowProfileMenu(!showProfileMenu)}
                            className="flex items-center gap-2 p-1.5 pl-3 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-all shadow-sm"
                        >
                            <span className="hidden sm:block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                {getUserDisplayName()}
                            </span>
                            <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-md ${isGuest ? 'bg-gradient-to-br from-gray-400 to-gray-500' : 'bg-gradient-to-br from-emerald-500 to-teal-500'}`}>
                                {getUserInitials()}
                            </div>
                            <i className={`fas fa-chevron-down text-xs text-gray-400 dark:text-gray-500 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`}></i>
                        </button>

                        {/* Profile Dropdown Menu */}
                        {showProfileMenu && (
                            <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-700 z-50 overflow-hidden animate-fade-in-up">
                                {/* User Info Header */}
                                <div className="p-4 border-b border-gray-200 dark:border-slate-700 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-slate-800 dark:to-slate-900">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold shadow-lg ${isGuest ? 'bg-gradient-to-br from-gray-400 to-gray-500' : 'bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/25'}`}>
                                            {getUserInitials()}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-gray-900 dark:text-white">
                                                {getUserDisplayName()}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-slate-400">
                                                {isGuest ? 'Guest User' : (user?.email || 'Farmer')}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Menu Items */}
                                <div className="p-2">
                                    {isGuest ? (
                                        <>
                                            <Link
                                                to="/signup"
                                                onClick={() => setShowProfileMenu(false)}
                                                className="flex items-center gap-3 px-3 py-2.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg transition-colors"
                                            >
                                                <i className="fas fa-user-plus w-5"></i>
                                                <span className="font-medium">Sign Up</span>
                                            </Link>
                                            <Link
                                                to="/login"
                                                onClick={() => setShowProfileMenu(false)}
                                                className="flex items-center gap-3 px-3 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                            >
                                                <i className="fas fa-sign-in-alt w-5"></i>
                                                <span className="font-medium">Login</span>
                                            </Link>
                                        </>
                                    ) : (
                                        <>
                                            <button
                                                className="w-full flex items-center gap-3 px-3 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                            >
                                                <i className="fas fa-user w-5"></i>
                                                <span className="font-medium">My Profile</span>
                                            </button>
                                            <button
                                                className="w-full flex items-center gap-3 px-3 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                            >
                                                <i className="fas fa-cog w-5"></i>
                                                <span className="font-medium">Settings</span>
                                            </button>
                                        </>
                                    )}
                                </div>

                                {/* Logout */}
                                <div className="p-2 border-t border-gray-200 dark:border-slate-700">
                                    <button
                                        onClick={handleLogout}
                                        className="w-full flex items-center gap-3 px-3 py-2.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                                    >
                                        <i className="fas fa-sign-out-alt w-5"></i>
                                        <span className="font-medium">Log Out</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
