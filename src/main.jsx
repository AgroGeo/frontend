import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Error handling for development
if (import.meta.env.DEV) {
  console.log('🚀 AgroGenius React App - Development Mode');
  console.log('📍 API Base URL:', import.meta.env.VITE_API_BASE_URL || 'Auto-detected');
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

