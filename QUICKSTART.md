# AgroGenius React - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Prerequisites
- Node.js 16+ installed
- Backend API running (Django on PythonAnywhere or localhost)

### Step 1: Install Dependencies

```bash
cd Agrogeo/frontend/agro-genius-react
npm install
```

### Step 2: Start Development Server

```bash
npm run dev
```

Visit **http://localhost:3000** 🎉

That's it! The app should now be running.

## 📋 What You Get

- ✅ **Overview Page** - Dashboard with AI chat assistant
- ✅ **Yield Forecasting** - AI-powered crop yield predictions
- ✅ **Crop Advisor** - Image analysis for crop health
- ✅ **Weather Insights** - 7-day forecast and recommendations

## 🎨 Features

- 🌓 **Dark Mode** - Toggle between light and dark themes
- 🌐 **Multi-language** - English, Arabic, Hindi, Urdu
- 📱 **Responsive** - Works on desktop, tablet, and mobile
- ⚡ **Fast** - Built with Vite for instant hot reload
- 🔄 **Real-time** - WebSocket support for live updates

## 🛠️ Development Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

## 🌍 Environment Configuration

The app automatically detects the environment:

- **Development:** Uses `http://localhost:8000/api`
- **Production:** Uses `https://vickyrpatle2002.pythonanywhere.com/api`

To customize, create `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

## 📦 Project Structure

```
src/
├── components/       # React components
│   ├── Overview/    # Dashboard page
│   ├── YieldForecasting/  # Yield predictions
│   ├── CropAdvisor/ # Crop health analysis
│   ├── WeatherInsights/   # Weather forecasts
│   └── common/      # Shared components
├── contexts/        # React Context (state management)
├── hooks/           # Custom React hooks
├── services/        # API and WebSocket services
├── utils/           # Utilities (translations, charts)
├── App.jsx          # Main app component
└── main.jsx         # Entry point
```

## 🎯 Key Features Explained

### 1. Overview Page
- Hero banner with quick actions
- Real-time weather stats
- AI chat assistant
- Feature highlights

### 2. Yield Forecasting
- Select crop type and area
- AI-powered predictions
- Environmental data analysis
- PDF report generation

### 3. Crop Advisor
- Upload crop images
- AI disease detection
- Pest identification
- Health recommendations

### 4. Weather Insights
- Current weather conditions
- 7-day forecast
- Smart weather alerts
- Crop recommendations

## 🔧 Troubleshooting

### Port Already in Use

```bash
# Change port in vite.config.js or use:
npm run dev -- --port 3001
```

### API Connection Issues

1. Check backend is running
2. Verify API URL in console logs
3. Check CORS configuration on backend

### Build Errors

```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## 📚 Next Steps

1. **Explore the code** - Start with `src/App.jsx`
2. **Read the docs** - Check `README.md` for details
3. **Deploy** - See `DEPLOYMENT.md` for Netlify guide
4. **Customize** - Modify components to fit your needs

## 🤝 Need Help?

- 📖 Read `README.md` for full documentation
- 🚀 Check `DEPLOYMENT.md` for deployment guide
- 📝 Review `MIGRATION_NOTES.md` for architecture details

## 🎉 Success!

You now have a modern React application running! Start exploring and building amazing features.

Happy coding! 🚀

