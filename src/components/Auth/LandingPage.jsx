import { Link } from 'react-router-dom';
import { useApp } from '@contexts/AppContext';

/**
 * LandingPage - Entry point for unauthenticated users
 * Showcases AgroGenius features and provides login/signup options
 */
const LandingPage = () => {
    const { isDarkMode } = useApp();

    const features = [
        {
            icon: 'fa-satellite',
            title: 'Real-Time Monitoring',
            description: 'Track crop health, soil moisture, and weather using satellite data from Google Earth Engine.',
            gradient: 'from-blue-500 to-cyan-500'
        },
        {
            icon: 'fa-brain',
            title: 'AI-Powered Insights',
            description: 'Get smart crop recommendations and yield predictions powered by advanced machine learning.',
            gradient: 'from-purple-500 to-pink-500'
        },
        {
            icon: 'fa-tractor',
            title: 'Farm Management',
            description: 'Register farms, track crop lifecycle stages, and log all your farming activities in one place.',
            gradient: 'from-amber-500 to-orange-500'
        },
        {
            icon: 'fa-cloud-sun',
            title: 'Weather Intelligence',
            description: 'Receive proactive weather alerts and farming tips tailored to your location.',
            gradient: 'from-sky-500 to-blue-500'
        },
        {
            icon: 'fa-comments',
            title: 'Smart Assistant',
            description: 'Chat with our AI advisor for instant answers to your farming questions.',
            gradient: 'from-emerald-500 to-teal-500'
        }
    ];

    return (
        <div className={`min-h-screen ${isDarkMode ? 'bg-slate-950' : 'bg-gradient-to-br from-gray-50 to-emerald-50/30'}`}>
            {/* Header */}
            <header className="container mx-auto px-4 py-4 sm:py-6 flex justify-between items-center">
                <div className="flex items-center gap-2 sm:gap-3">
                    <img
                        src="/agrogenius-logo.png"
                        alt="AgroGenius"
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl shadow-lg object-cover"
                    />
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">AgroGenius</h1>
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 hidden sm:block">Smart Agriculture</p>
                    </div>
                </div>
                {/* Desktop Navigation */}
                <div className="hidden sm:flex gap-3">
                    <Link
                        to="/login"
                        className="px-4 sm:px-5 py-2 sm:py-2.5 text-gray-700 dark:text-gray-300 font-semibold hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all text-sm sm:text-base"
                    >
                        Login
                    </Link>
                    <Link
                        to="/signup"
                        className="px-4 sm:px-5 py-2 sm:py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all text-sm sm:text-base"
                    >
                        Get Started
                    </Link>
                </div>
                {/* Mobile Navigation */}
                <div className="flex sm:hidden gap-2">
                    <Link
                        to="/login"
                        className="px-3 py-2 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-all text-sm"
                    >
                        Login
                    </Link>
                    <Link
                        to="/signup"
                        className="px-3 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-medium rounded-lg shadow-md text-sm"
                    >
                        Start
                    </Link>
                </div>
            </header>

            {/* Hero Section */}
            <section className="container mx-auto px-4 py-8 sm:py-12 text-center">
                <div className="max-w-3xl mx-auto">
                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4 leading-tight">
                        Transform Your Farm with
                        <span className="block bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
                            AI-Powered Intelligence
                        </span>
                    </h2>
                    <p className="text-base sm:text-lg text-gray-600 dark:text-slate-400 mb-6 sm:mb-8 max-w-xl mx-auto px-2">
                        Monitor crops, predict yields, and receive smart recommendations - all powered by satellite data and AI.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                        <Link
                            to="/signup"
                            className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:scale-105 transition-all text-center"
                        >
                            <i className="fas fa-rocket mr-2"></i>
                            Get Started
                        </Link>
                        <Link
                            to="/login?guest=true"
                            className="w-full sm:w-auto px-6 py-3 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-bold rounded-xl shadow-lg border border-gray-200 dark:border-slate-700 hover:shadow-md hover:scale-105 transition-all text-center"
                        >
                            <i className="fas fa-user mr-2"></i>
                            Try as Guest
                        </Link>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="container mx-auto px-4 py-10">
                <h3 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-8">
                    Everything You Need to Succeed
                </h3>
                <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {features.map((feature, index) => (
                        <div
                            key={index}
                            className="p-5 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-gray-100 dark:border-slate-800 hover:scale-105 transition-all duration-300"
                        >
                            <div className={`w-12 h-12 bg-gradient-to-br ${feature.gradient} rounded-lg flex items-center justify-center shadow-md mb-3`}>
                                <i className={`fas ${feature.icon} text-white text-xl`}></i>
                            </div>
                            <h4 className="text-base font-bold text-gray-900 dark:text-white mb-1.5">
                                {feature.title}
                            </h4>
                            <p className="text-gray-600 dark:text-slate-400 text-sm leading-relaxed">
                                {feature.description}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* CTA Section */}
            <section className="container mx-auto px-4 py-10">
                <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl p-8 text-center shadow-xl">
                    <h3 className="text-2xl md:text-3xl font-bold text-white mb-3">
                        Ready to Maximize Your Yield?
                    </h3>
                    <p className="text-emerald-100 mb-6 max-w-lg mx-auto">
                        Join thousands of farmers using AgroGenius to make data-driven decisions.
                    </p>
                    <Link
                        to="/signup"
                        className="inline-block px-6 py-3 bg-white text-emerald-600 font-bold rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all"
                    >
                        Get Started Now
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="container mx-auto px-4 py-10 border-t border-gray-200 dark:border-slate-800">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                    <p className="text-gray-500 dark:text-slate-500">
                        © 2024 AgroGenius. Powered by AI & Satellite Technology.
                    </p>
                    <div className="flex gap-6 text-gray-500 dark:text-slate-500">
                        <a href="#" className="hover:text-emerald-500 transition-colors">Privacy</a>
                        <a href="#" className="hover:text-emerald-500 transition-colors">Terms</a>
                        <a href="#" className="hover:text-emerald-500 transition-colors">Contact</a>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;
