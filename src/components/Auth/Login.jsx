import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useUser } from '@contexts/UserContext';
import { useApp } from '@contexts/AppContext';

/**
 * Login Page - User authentication
 */
const Login = () => {
    const { login, guestLogin, isAuthenticated, isGuest, isLoading, error, clearError } = useUser();
    const { isDarkMode } = useApp();
    const navigate = useNavigate();
    const location = useLocation();

    const [formData, setFormData] = useState({
        username: '',
        password: ''
    });
    const [formError, setFormError] = useState('');

    // Check for guest query param
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        if (params.get('guest') === 'true') {
            handleGuestLogin();
        }
    }, [location]);

    // Redirect if already authenticated
    useEffect(() => {
        if (isAuthenticated || isGuest) {
            const from = location.state?.from?.pathname || '/dashboard';
            navigate(from, { replace: true });
        }
    }, [isAuthenticated, isGuest, navigate, location]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setFormError('');
        clearError();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');

        if (!formData.username || !formData.password) {
            setFormError('Please fill in all fields');
            return;
        }

        const result = await login(formData.username, formData.password);

        if (!result.success) {
            setFormError(result.message || 'Login failed');
        }
    };

    const handleGuestLogin = async () => {
        await guestLogin();
    };

    return (
        <div className={`min-h-screen flex items-center justify-center p-4 ${isDarkMode ? 'bg-slate-950' : 'bg-gradient-to-br from-gray-50 to-emerald-50/30'}`}>
            <div className="w-full max-w-sm">
                {/* Logo */}
                <div className="text-center mb-6">
                    <Link to="/" className="inline-flex items-center gap-2">
                        <img
                            src="/agrogenius-logo.png"
                            alt="AgroGenius"
                            className="w-11 h-11 rounded-xl shadow-lg object-cover"
                        />
                        <div className="text-left">
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white">AgroGenius</h1>
                            <p className="text-xs text-gray-500 dark:text-slate-400">Smart Agriculture</p>
                        </div>
                    </Link>
                </div>

                {/* Login Form */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-100 dark:border-slate-800 p-6">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                        Welcome Back
                    </h2>
                    <p className="text-gray-500 dark:text-slate-400 text-sm mb-5">
                        Sign in to access your dashboard
                    </p>

                    {(formError || error) && (
                        <div className="mb-4 p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl text-red-600 dark:text-red-400 text-sm">
                            <i className="fas fa-exclamation-circle mr-2"></i>
                            {formError || error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-3">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                                Username
                            </label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                placeholder="Enter your username"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                                Password
                            </label>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Enter your password"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold rounded-lg shadow-md shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        >
                            {isLoading ? (
                                <span><i className="fas fa-spinner fa-spin mr-2"></i>Signing in...</span>
                            ) : (
                                <span><i className="fas fa-sign-in-alt mr-2"></i>Sign In</span>
                            )}
                        </button>
                    </form>

                    {/* Divider */}
                    <div className="flex items-center my-4">
                        <div className="flex-1 border-t border-gray-200 dark:border-slate-700"></div>
                        <span className="px-3 text-gray-400 dark:text-slate-500 text-xs">or</span>
                        <div className="flex-1 border-t border-gray-200 dark:border-slate-700"></div>
                    </div>

                    {/* Guest Login */}
                    <button
                        onClick={handleGuestLogin}
                        disabled={isLoading}
                        className="w-full py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 font-semibold rounded-lg border border-gray-200 dark:border-slate-700 hover:bg-gray-200 dark:hover:bg-slate-700 hover:scale-[1.02] transition-all disabled:opacity-50 text-sm"
                    >
                        <i className="fas fa-user mr-2"></i>
                        Continue as Guest
                    </button>

                    {/* Sign Up Link */}
                    <p className="mt-4 text-center text-gray-500 dark:text-slate-400 text-sm">
                        Don't have an account?{' '}
                        <Link to="/signup" className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
                            Sign Up
                        </Link>
                    </p>
                </div>

                {/* Back to home */}
                <p className="mt-4 text-center">
                    <Link to="/" className="text-gray-500 dark:text-slate-400 hover:text-emerald-500 transition-colors text-sm">
                        <i className="fas fa-arrow-left mr-1"></i>
                        Back to Home
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
