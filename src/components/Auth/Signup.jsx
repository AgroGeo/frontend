import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUser } from '@contexts/UserContext';
import { useApp } from '@contexts/AppContext';

/**
 * Signup Page - User registration
 */
const Signup = () => {
    const { register, isAuthenticated, isGuest, isLoading, error, clearError } = useUser();
    const { isDarkMode } = useApp();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        first_name: '',
        last_name: ''
    });
    const [formError, setFormError] = useState('');

    // Redirect if already authenticated
    useEffect(() => {
        if (isAuthenticated || isGuest) {
            navigate('/dashboard', { replace: true });
        }
    }, [isAuthenticated, isGuest, navigate]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setFormError('');
        clearError?.();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');

        // Validation
        if (!formData.username || !formData.email || !formData.password) {
            setFormError('Please fill in all required fields');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setFormError('Passwords do not match');
            return;
        }

        if (formData.password.length < 6) {
            setFormError('Password must be at least 6 characters');
            return;
        }

        const result = await register(formData);

        if (!result.success) {
            setFormError(result.message || 'Registration failed');
        }
    };

    return (
        <div className={`min-h-screen flex items-center justify-center p-4 ${isDarkMode ? 'bg-slate-950' : 'bg-gradient-to-br from-gray-50 to-emerald-50/30'}`}>
            <div className="w-full max-w-md">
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

                {/* Signup Form */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-100 dark:border-slate-800 p-6">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                        Create Account
                    </h2>
                    <p className="text-gray-500 dark:text-slate-400 text-sm mb-5">
                        Join AgroGenius and start smart farming
                    </p>

                    {(formError || error) && (
                        <div className="mb-4 p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl text-red-600 dark:text-red-400 text-sm">
                            <i className="fas fa-exclamation-circle mr-2"></i>
                            {formError || error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-3">
                        {/* Name Fields */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                                    First Name
                                </label>
                                <input
                                    type="text"
                                    name="first_name"
                                    value={formData.first_name}
                                    onChange={handleChange}
                                    placeholder="John"
                                    className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                                    Last Name
                                </label>
                                <input
                                    type="text"
                                    name="last_name"
                                    value={formData.last_name}
                                    onChange={handleChange}
                                    placeholder="Doe"
                                    className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                                Username <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                placeholder="Enter username"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                                Email <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="john@example.com"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                                Password <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="At least 6 characters"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                                Confirm Password <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder="Confirm your password"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold rounded-lg shadow-md shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm mt-2"
                        >
                            {isLoading ? (
                                <span><i className="fas fa-spinner fa-spin mr-2"></i>Creating account...</span>
                            ) : (
                                <span><i className="fas fa-user-plus mr-2"></i>Create Account</span>
                            )}
                        </button>
                    </form>

                    {/* Login Link */}
                    <p className="mt-4 text-center text-gray-500 dark:text-slate-400 text-sm">
                        Already have an account?{' '}
                        <Link to="/login" className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
                            Sign In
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

export default Signup;
