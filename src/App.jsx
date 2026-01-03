import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Context Providers
import { AppProvider } from '@contexts/AppContext';
import { LocationProvider } from '@contexts/LocationContext';
import { FarmProvider } from '@contexts/FarmContext';
import { WeatherProvider } from '@contexts/WeatherContext';
import { NotificationProvider } from '@contexts/NotificationContext';
import { UserProvider, useUser } from '@contexts/UserContext';

// Common Components
import ErrorBoundary from '@components/common/ErrorBoundary';
import Sidebar from '@components/common/Sidebar';
import Header from '@components/common/Header';
import AuthGuard from '@components/common/AuthGuard';

// Page Components (lazy loaded)
import { lazy, Suspense } from 'react';
import LoadingSpinner from '@components/common/LoadingSpinner';

// Auth Pages
const LandingPage = lazy(() => import('@components/Auth/LandingPage'));
const Login = lazy(() => import('@components/Auth/Login'));
const Signup = lazy(() => import('@components/Auth/Signup'));

// Dashboard Pages
const Overview = lazy(() => import('@components/Overview/Overview'));
const YieldForecasting = lazy(() => import('@components/YieldForecasting/YieldForecasting'));
const CropAdvisor = lazy(() => import('@components/CropAdvisor/CropAdvisor'));
const WeatherInsights = lazy(() => import('@components/WeatherInsights/WeatherInsights'));
const FarmManagement = lazy(() => import('@components/FarmManagement/FarmManagement'));

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30000, // 30 seconds
    },
  },
});

/**
 * DashboardLayout - Layout for authenticated pages with Sidebar and Header
 */
const DashboardLayout = ({ children }) => {
  return (
    <div className="flex h-screen overflow-hidden bg-gradient-to-br from-gray-50 to-emerald-50/30 dark:bg-slate-950 dark:bg-none">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden md:ml-72">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-gradient-to-br from-gray-50 via-white to-emerald-50/20 dark:bg-slate-950 dark:bg-none">
          {children}
        </main>
      </div>
    </div>
  );
};

/**
 * AppRoutes - Route configuration with auth protection
 */
const AppRoutes = () => {
  return (
    <Suspense fallback={<LoadingSpinner fullScreen message="Loading..." />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Protected Routes - Wrapped in DashboardLayout */}
        <Route path="/dashboard" element={
          <AuthGuard>
            <DashboardLayout>
              <Overview />
            </DashboardLayout>
          </AuthGuard>
        } />
        <Route path="/overview" element={<Navigate to="/dashboard" replace />} />

        <Route path="/yield-forecasting" element={
          <AuthGuard>
            <DashboardLayout>
              <YieldForecasting />
            </DashboardLayout>
          </AuthGuard>
        } />

        <Route path="/crop-advisor" element={
          <AuthGuard>
            <DashboardLayout>
              <CropAdvisor />
            </DashboardLayout>
          </AuthGuard>
        } />

        <Route path="/weather-insights" element={
          <AuthGuard>
            <DashboardLayout>
              <WeatherInsights />
            </DashboardLayout>
          </AuthGuard>
        } />

        <Route path="/farm-management" element={
          <AuthGuard>
            <DashboardLayout>
              <FarmManagement />
            </DashboardLayout>
          </AuthGuard>
        } />

        {/* Catch all - redirect to landing */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppProvider>
          <UserProvider>
            <LocationProvider>
              <FarmProvider>
                <WeatherProvider>
                  <NotificationProvider>
                    <Router>
                      <AppRoutes />
                    </Router>
                  </NotificationProvider>
                </WeatherProvider>
              </FarmProvider>
            </LocationProvider>
          </UserProvider>
        </AppProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
