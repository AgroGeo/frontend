import { useUser } from '@contexts/UserContext';

/**
 * UserProfile - Displays user info in Sidebar
 * Shows different UI for guests vs registered users
 * Note: Logout is handled by the Header dropdown
 */
const UserProfile = () => {
    const { user, isGuest, isAuthenticated } = useUser();

    // Get user initials for avatar
    const getInitials = () => {
        if (!user) return 'G';
        const first = user.first_name?.[0] || user.username?.[0] || 'G';
        const last = user.last_name?.[0] || '';
        return (first + last).toUpperCase();
    };

    // Get display name
    const getDisplayName = () => {
        if (!user) return 'Guest';
        if (user.first_name) {
            return user.first_name + (user.last_name ? ` ${user.last_name}` : '');
        }
        return user.username || 'Guest';
    };

    // If not authenticated at all, don't show
    if (!isAuthenticated && !isGuest) {
        return null;
    }

    // Don't show anything for guests - they use Header dropdown instead
    if (isGuest) {
        return null;
    }

    // Registered user UI
    return (
        <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-slate-800 rounded-xl">
            <div className="w-11 h-11 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-emerald-500/25">
                {getInitials()}
            </div>
            <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 dark:text-white truncate">
                    {getDisplayName()}
                </p>
                <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                    {user?.email || 'Farmer'}
                </p>
            </div>
        </div>
    );
};

export default UserProfile;
