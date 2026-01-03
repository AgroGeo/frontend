import { Navigate, useLocation } from 'react-router-dom';
import { useUser } from '@contexts/UserContext';
import LoadingSpinner from '@components/common/LoadingSpinner';

/**
 * AuthGuard - Protects routes that require authentication
 * Redirects to login page if user is not authenticated
 */
const AuthGuard = ({ children }) => {
    const { isAuthenticated, isGuest, isLoading } = useUser();
    const location = useLocation();

    // Show loading while checking auth state
    if (isLoading) {
        return <LoadingSpinner fullScreen message="Checking authentication..." />;
    }

    // Allow both registered users and guests
    if (isAuthenticated || isGuest) {
        return children;
    }

    // Redirect to login, preserving the intended destination
    return <Navigate to="/login" state={{ from: location }} replace />;
};

export default AuthGuard;
