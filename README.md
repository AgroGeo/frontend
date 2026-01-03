# AgroGenius React Frontend

Modern React.js frontend for AgroGenius - AI-powered agricultural intelligence platform.

## Features

- ⚛️ **React 18** with hooks and functional components
- 🎨 **Tailwind CSS** for modern, responsive UI
- 🌐 **Multi-language support** (English, Arabic, Hindi, Urdu)
- 🌓 **Dark mode** with persistent theme
- 📊 **Interactive charts** with Chart.js
- 🗺️ **Map integration** with Leaflet
- 🔄 **Real-time updates** via WebSocket
- 📱 **Fully responsive** design
- ⚡ **Fast builds** with Vite
- 🎯 **Type-safe** API calls with axios

## Tech Stack

- **React** 18.2+ - UI library
- **React Router** 6+ - Client-side routing
- **Tailwind CSS** 3+ - Utility-first CSS
- **Axios** - HTTP client
- **Chart.js** - Data visualization
- **Leaflet** - Interactive maps
- **Vite** - Build tool
- **React Query** (optional) - Data fetching

## Getting Started

### Prerequisites

- Node.js 16+ and npm/yarn
- Backend API running (Django on PythonAnywhere or localhost)

### Installation

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Update .env with your API URL if needed
```

### Development

```bash
# Start development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

## Project Structure

```
src/
├── components/          # React components
│   ├── Overview/       # Dashboard/landing page
│   ├── YieldForecasting/  # Yield prediction
│   ├── CropAdvisor/    # AI crop analysis
│   ├── WeatherInsights/   # Weather forecasts
│   └── common/         # Shared components
├── contexts/           # React Context providers
│   ├── AppContext.jsx  # Theme, language, sidebar
│   ├── LocationContext.jsx  # GPS location
│   ├── WeatherContext.jsx   # Weather data
│   └── NotificationContext.jsx  # Notifications
├── hooks/              # Custom React hooks
│   ├── useApi.js       # API calls
│   ├── useWebSocket.js # WebSocket connection
│   ├── usePolling.js   # Polling hook
│   └── useGeoLocation.js  # GPS location
├── services/           # Service layers
│   ├── api.js          # API methods
│   ├── websocket.js    # WebSocket service
│   └── storage.js      # localStorage helpers
├── utils/              # Utilities
│   ├── translations.js # i18n translations
│   └── charts.js       # Chart helpers
├── App.jsx             # Main app component
└── main.jsx            # Entry point
```

## Environment Variables

Create `.env` file in the root directory:

```env
# API Configuration
VITE_API_BASE_URL=http://localhost:8000/api

# WebSocket Configuration (optional)
VITE_WS_BASE_URL=ws://localhost:8000/ws
```

For production (Netlify), create `.env.production`:

```env
VITE_API_BASE_URL=https://your-backend.pythonanywhere.com/api
VITE_WS_BASE_URL=wss://your-backend.pythonanywhere.com/ws
```

## Deployment

### Netlify

1. **Connect repository** to Netlify
2. **Build settings:**
   - Build command: `npm run build`
   - Publish directory: `dist`
3. **Environment variables:** Add `VITE_API_BASE_URL` in Netlify dashboard
4. **Deploy!**

### Manual Deployment

```bash
# Build for production
npm run build

# Deploy the 'dist' folder to your hosting service
```

## Features Overview

### 1. Overview Page
- Hero banner with quick stats
- Feature highlights
- Weather forecast preview
- AI chat assistant
- Interactive charts

### 2. Yield Forecasting
- Interactive map with location selection
- Environmental data analysis
- AI-powered yield predictions
- Historical data upload
- PDF report generation

### 3. Crop Advisor
- Image upload for crop analysis
- AI-powered disease detection
- Pest identification
- Crop health recommendations
- Chat interface

### 4. Weather Insights
- 7-day weather forecast
- Smart weather alerts
- Crop recommendations
- Farming activity suggestions
- Real-time updates

## Real-time Features

The app supports real-time updates via WebSocket for:

- Weather data updates
- Notifications
- Live chat responses

WebSocket connections are optional and will fall back to polling if unavailable.

## Multi-language Support

Supported languages:
- English (en)
- Arabic (ar) - RTL support
- Hindi (hi)
- Urdu (ur) - RTL support

Language is persisted in localStorage and automatically applied on app load.

## Dark Mode

Dark mode is fully supported across all components with:
- Automatic theme detection
- Manual theme toggle
- Persistent theme preference

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Performance

- Code splitting for optimal loading
- Lazy loading of routes
- Image optimization
- Caching strategies
- Minimal bundle size

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

This project is part of AgroGenius platform.

## Support

For issues and questions, please open an issue on GitHub.

