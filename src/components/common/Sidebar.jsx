import { NavLink } from 'react-router-dom';
import { useApp } from '@contexts/AppContext';
import useTranslation from '@utils/translations';
import UserProfile from './UserProfile';

const Sidebar = () => {
    const { sidebarOpen, toggleSidebar, isDarkMode, toggleTheme, language, setLanguage } = useApp();
    const { t } = useTranslation();

    const navItems = [
        { path: '/dashboard', icon: 'fa-home', label: 'Overview', gradient: 'from-blue-500 to-cyan-500' },
        { path: '/yield-forecasting', icon: 'fa-chart-line', label: 'Yield Forecasting', gradient: 'from-emerald-500 to-teal-500' },
        { path: '/farm-management', icon: 'fa-tractor', label: 'Farm Management', gradient: 'from-amber-500 to-orange-500' },
        { path: '/crop-advisor', icon: 'fa-seedling', label: 'Crop Advisor', gradient: 'from-purple-500 to-pink-500' },
        { path: '/weather-insights', icon: 'fa-cloud-sun', label: 'Weather Insights', gradient: 'from-orange-500 to-red-500' },
    ];

    const handleLanguageChange = (e) => {
        const newLang = e.target.value;
        setLanguage(newLang);
        document.documentElement.dir = ['ar', 'ur'].includes(newLang) ? 'rtl' : 'ltr';
    };

    return (
        <>
            {/* Overlay for mobile */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden"
                    onClick={toggleSidebar}
                />
            )}

            {/* Clean White/Dark Sidebar */}
            <aside
                className={`fixed left-0 top-0 h-full w-72 z-50 transform transition-transform duration-300 
                    ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} 
                    md:translate-x-0 flex flex-col
                    bg-white dark:bg-slate-900
                    border-r border-gray-200 dark:border-slate-800
                    shadow-xl`}
            >
                {/* Logo */}
                <div className="p-5 border-b border-gray-200 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <img
                            src="/agrogenius-logo.png"
                            alt="AgroGenius"
                            className="w-11 h-11 rounded-xl shadow-lg object-cover"
                        />
                        <div>
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                                AgroGenius
                            </h1>
                            <p className="text-sm text-gray-500 dark:text-slate-500">Smart Agriculture</p>
                        </div>
                    </div>
                </div>

                {/* Navigation - Premium Card Style */}
                <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
                    <p className="text-sm font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider px-3 mb-3">Main Menu</p>
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={() => window.innerWidth < 768 && toggleSidebar()}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group relative
                                ${isActive
                                    ? 'bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-500/15 dark:to-teal-500/15 shadow-md border border-emerald-200 dark:border-emerald-500/30'
                                    : 'hover:bg-gray-100 dark:hover:bg-slate-800 hover:shadow-sm'
                                }`
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br ${item.gradient} shadow-lg group-hover:scale-110 transition-transform duration-200`}>
                                        <i className={`fas ${item.icon} text-white text-base`}></i>
                                    </div>
                                    <span className={`text-base font-semibold ${isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-gray-700 dark:text-gray-300'}`}>
                                        {item.label}
                                    </span>
                                    {isActive && (
                                        <div className="absolute right-3 w-1.5 h-8 bg-emerald-500 rounded-full"></div>
                                    )}
                                </>
                            )}
                        </NavLink>
                    ))}
                </nav>

                {/* User Profile Section */}
                <div className="p-4 border-t border-gray-200 dark:border-slate-800">
                    <UserProfile />
                </div>

                {/* Settings Footer */}
                <div className="p-4 border-t border-gray-200 dark:border-slate-800 space-y-3">
                    {/* Theme Toggle */}
                    <button
                        onClick={toggleTheme}
                        className="w-full flex items-center justify-between px-4 py-3 rounded-xl 
                            bg-gray-100 dark:bg-slate-800 
                            hover:bg-gray-200 dark:hover:bg-slate-700 hover:shadow-md
                            transition-all duration-200"
                    >
                        <span className="text-base text-gray-700 dark:text-slate-300 flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDarkMode ? 'bg-indigo-500/20' : 'bg-amber-500/20'}`}>
                                <i className={`fas ${isDarkMode ? 'fa-moon text-indigo-500' : 'fa-sun text-amber-500'}`}></i>
                            </div>
                            <span className="font-semibold">Theme</span>
                        </span>
                        <div className={`w-12 h-6 rounded-full transition-all duration-300 ${isDarkMode ? 'bg-emerald-500' : 'bg-gray-300'} relative shadow-inner`}>
                            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-lg transition-all duration-300 ${isDarkMode ? 'right-0.5' : 'left-0.5'}`}></div>
                        </div>
                    </button>

                    {/* Language Selector */}
                    <div>
                        <select
                            value={language}
                            onChange={handleLanguageChange}
                            className="w-full px-4 py-3 rounded-xl 
                                bg-gray-100 dark:bg-slate-800 
                                text-gray-900 dark:text-white text-base font-semibold
                                border border-gray-200 dark:border-slate-700 
                                hover:shadow-md
                                focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none 
                                transition-all cursor-pointer"
                        >
                            <option value="en">🌐 English</option>
                            <option value="ar">🌐 العربية</option>
                            <option value="hi">🌐 हिंदी</option>
                            <option value="ur">🌐 اردو</option>
                        </select>
                    </div>

                    {/* System Status */}
                    <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 
                        bg-emerald-50 dark:bg-emerald-500/15 
                        px-4 py-3 rounded-xl shadow-sm
                        border border-emerald-200 dark:border-emerald-500/30">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-lg shadow-emerald-500/50"></div>
                        <span className="font-semibold">System Online</span>
                    </div>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
