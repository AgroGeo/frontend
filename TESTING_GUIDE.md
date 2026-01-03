# Testing Guide - React Frontend

## 🚀 Quick Start Testing

### Prerequisites
1. **Backend Running:** Django server on `http://localhost:8000`
2. **Frontend Running:** React dev server on `http://localhost:3001`

### Start Backend (if not running)
```bash
cd /Users/shubham/Desktop/Dashboard/Agrogeo/backend/agrochat
source venv/bin/activate
python manage.py runserver
```

### Start Frontend (if not running)
```bash
cd /Users/shubham/Desktop/Dashboard/Agrogeo/frontend/agro-genius-react
npm run dev
```

Visit: **http://localhost:3001**

---

## 📋 Test Checklist

### 1. Overview Page (/)

#### Hero Banner
- [ ] Check gradient background displays
- [ ] Verify clock updates every minute
- [ ] Confirm location name displays
- [ ] Click "Get Started" → navigates to Yield Forecasting
- [ ] Click "View Reports" → navigates to Weather Insights

#### Quick Stats Cards
- [ ] Temperature displays (should show °C)
- [ ] Humidity displays (should show %)
- [ ] NDVI displays (should show decimal value)
- [ ] Yield displays (should show kg/ha)
- [ ] "Live" indicator animates (pulse effect)
- [ ] Cards clickable → navigate to relevant pages

#### Feature Highlights
- [ ] 3 cards display (Weather, Yield, Crop Advisor)
- [ ] Gradient backgrounds show
- [ ] Hover animations work (scale up)
- [ ] Arrow icons animate on hover
- [ ] Cards clickable → navigate to pages

#### 7-Day Forecast (if weather data available)
- [ ] Forecast cards display in horizontal scroll
- [ ] Each day shows temperature
- [ ] Precipitation values display
- [ ] Weather icons show

#### Charts
- [ ] Temperature trend chart displays (Line chart)
- [ ] Yield forecast chart displays (Bar chart)
- [ ] Charts are responsive
- [ ] Charts have proper labels

#### AI Chat
- [ ] Input field accepts text
- [ ] Send button clickable
- [ ] Enter key sends message
- [ ] Loading state shows while waiting
- [ ] Response displays below
- [ ] Response properly formatted

---

### 2. Yield Forecasting (/yield-forecasting)

#### Map Section
- [ ] Map loads (Leaflet)
- [ ] Default location shows (Abu Dhabi)
- [ ] Marker displays at location
- [ ] Click map → marker moves
- [ ] Click map → location name updates (reverse geocoding)
- [ ] Map view switcher works:
  - [ ] Standard view
  - [ ] Satellite view
  - [ ] Terrain view
- [ ] Maximize/minimize button works
- [ ] Drawing tool button appears
- [ ] Can draw polygon on map
- [ ] Area calculation shows in hectares

#### Crop Selection
- [ ] Dropdown shows crop categories
- [ ] Can select cereals (Wheat, Rice, Corn, etc.)
- [ ] Can select vegetables
- [ ] Can select legumes
- [ ] Can select fruits
- [ ] "Custom" option shows text input
- [ ] Custom crop name input works
- [ ] Selected crop badge shows

#### Crop Management Form
- [ ] Variety/Hybrid dropdown works
- [ ] "Custom variety" shows text input
- [ ] Planting date picker works
- [ ] Crop stage calculation shows (e.g., "Vegetative stage")
- [ ] Irrigation type dropdown works
- [ ] Fertilizer input dropdown works
- [ ] "Custom fertilizer" shows text input
- [ ] Plant density input accepts numbers

#### Environmental Parameters
- [ ] 16 parameter cards display
- [ ] Each card shows:
  - [ ] Icon
  - [ ] Value
  - [ ] Unit
  - [ ] Label
- [ ] "Edit" button works
- [ ] In edit mode, inputs accept values
- [ ] "Save" button saves changes
- [ ] Loading state shows while fetching

#### Yield Forecast
- [ ] "Upload Previous Yield" expandable section
- [ ] File upload accepts CSV/Excel
- [ ] File name shows after upload
- [ ] "Generate Yield Forecast" button enabled when crop selected
- [ ] Button disabled without crop
- [ ] Loading state shows during generation
- [ ] Forecast report displays after generation
- [ ] Report is properly formatted

#### AI Chat (after forecast)
- [ ] Chat interface appears after forecast
- [ ] Can ask follow-up questions
- [ ] Messages display (user on right, AI on left)
- [ ] Loading spinner shows while AI responds
- [ ] Responses are formatted
- [ ] "Clear" button removes report and chat

---

### 3. Crop Advisor (/crop-advisor)

#### Image Upload
- [ ] Upload area displays with instructions
- [ ] Click to upload opens file picker
- [ ] Drag and drop works
- [ ] Only image files accepted
- [ ] Image preview shows after upload
- [ ] Preview is full-size and clear
- [ ] "Remove Image" button works

#### Analysis Inputs
- [ ] Crop type input shows (optional)
- [ ] Question textarea shows (optional)
- [ ] "Analyze Crop" button enabled with image
- [ ] Button disabled without image

#### Analysis
- [ ] Loading state shows during analysis
- [ ] Analysis result displays
- [ ] Result is properly formatted
- [ ] Includes health assessment
- [ ] Includes disease/pest detection
- [ ] Includes recommendations

#### Follow-up Chat
- [ ] Chat interface appears after analysis
- [ ] Can ask follow-up questions
- [ ] Messages display properly
- [ ] Loading state shows
- [ ] Responses are contextual to the image

---

### 4. Weather Insights (/weather-insights)

#### Current Weather Display
- [ ] Large gradient card shows
- [ ] Temperature displays (large font)
- [ ] Humidity displays
- [ ] Wind speed displays
- [ ] Location name shows
- [ ] Current date/time shows
- [ ] "Refresh" button works
- [ ] Loading spinner shows during refresh

#### 7-Day Forecast
- [ ] 7 forecast cards display
- [ ] Each card shows:
  - [ ] Day number
  - [ ] Weather icon
  - [ ] Temperature
  - [ ] Precipitation
- [ ] Cards have hover effects
- [ ] Grid responsive (2 cols mobile, 7 cols desktop)

#### Weather Alerts
- [ ] Alerts section displays (if alerts exist)
- [ ] Each alert shows:
  - [ ] Severity indicator (color-coded)
  - [ ] Title
  - [ ] Message
  - [ ] Icon
- [ ] High severity = red
- [ ] Medium severity = yellow
- [ ] Low severity = blue

#### Smart Farming Activities
- [ ] Activities section displays (if activities exist)
- [ ] Each activity shows:
  - [ ] Activity type icon
  - [ ] Activity name
  - [ ] Recommendation message
  - [ ] Status color (green=recommended, yellow=caution, red=not-recommended)
- [ ] Grid responsive (1 col mobile, 2 cols desktop)

#### Crop Recommendations
- [ ] Recommendations card displays (if recommendations exist)
- [ ] Text is properly formatted
- [ ] Background has green gradient
- [ ] Text is readable

#### No Data State
- [ ] Shows "No weather data available" when no data
- [ ] "Load Weather Data" button shows
- [ ] Button triggers data fetch

#### Auto-refresh
- [ ] Weather data auto-refreshes every 30 seconds
- [ ] Refresh happens in background (no page reload)

---

### 5. Navigation & Layout

#### Sidebar
- [ ] Sidebar visible on desktop (>= 1024px)
- [ ] Sidebar hidden on mobile (< 1024px)
- [ ] Mobile menu button shows on mobile
- [ ] Clicking menu button toggles sidebar
- [ ] Overlay shows behind sidebar on mobile
- [ ] Clicking overlay closes sidebar
- [ ] Navigation links work:
  - [ ] Overview
  - [ ] Yield Forecasting
  - [ ] Crop Advisor
  - [ ] Weather Insights
- [ ] Active link highlights (green background)
- [ ] Icons display for each link
- [ ] Theme toggle button works (moon/sun icon)
- [ ] Language selector works (4 languages)

#### Header
- [ ] Header displays on all pages
- [ ] Mobile menu button shows on mobile
- [ ] Current location displays in header
- [ ] Theme toggle shows on desktop
- [ ] Language selector shows on desktop

---

### 6. Theme & Language

#### Theme Switching
- [ ] Default theme loads from localStorage
- [ ] Light theme: white backgrounds, dark text
- [ ] Dark theme: dark backgrounds, light text
- [ ] Clicking theme toggle switches immediately
- [ ] All components adapt to theme
- [ ] Charts adapt colors for dark mode
- [ ] Choice persists after page reload

#### Language Switching
- [ ] English (en) - default
- [ ] Arabic (ar) - RTL layout
- [ ] Hindi (hi)
- [ ] Urdu (ur) - RTL layout
- [ ] All text translates
- [ ] Layout direction changes for RTL languages
- [ ] Choice persists after page reload

---

### 7. Responsive Design

#### Desktop (>= 1024px)
- [ ] Sidebar always visible
- [ ] Header compact
- [ ] Multi-column layouts display
- [ ] Charts full-size
- [ ] Maps large

#### Tablet (768px - 1023px)
- [ ] Sidebar hidden, toggle button shows
- [ ] Header full-width
- [ ] 2-column layouts
- [ ] Charts medium-size

#### Mobile (<= 767px)
- [ ] Sidebar hidden
- [ ] Mobile menu button in header
- [ ] Single-column layouts
- [ ] Touch-friendly buttons (larger)
- [ ] Horizontal scrolling for forecast cards
- [ ] Charts stack vertically

---

### 8. Performance

#### Load Times
- [ ] Initial page load < 3 seconds
- [ ] Navigation between pages instant
- [ ] Map loads < 2 seconds
- [ ] API calls complete < 5 seconds

#### Interactions
- [ ] No lag when clicking buttons
- [ ] Smooth animations
- [ ] No jank when scrolling
- [ ] Charts render smoothly

---

### 9. Backend Integration

#### API Endpoints to Test

1. **Location Data** (`/api/earth-engine/location-data/`)
   - [ ] Sends: `latitude`, `longitude`
   - [ ] Receives: Environmental parameters object
   - [ ] Updates: Environmental parameters grid

2. **Yield Prediction** (`/api/predict-yield/`)
   - [ ] Sends: FormData with crop_type, latitude, longitude, area, crop management data, optional file
   - [ ] Receives: Yield forecast report
   - [ ] Displays: Formatted yield report

3. **Image Analysis** (`/api/agro-assistant/analyze/`)
   - [ ] Sends: FormData with image, crop_type, question
   - [ ] Receives: Analysis result
   - [ ] Displays: Formatted analysis

4. **Weather** (`/api/weather/`)
   - [ ] Sends: `lat`, `lon`, `location`
   - [ ] Receives: Weather data object (current, forecast, alerts, activities, recommendations)
   - [ ] Updates: Weather displays

5. **Chat Session** (`/api/chat/`)
   - [ ] POST creates new session
   - [ ] Receives: Session ID
   - [ ] Stores: Session ID for future messages

6. **Chat Message** (`/api/chat/{session_id}/send_message/`)
   - [ ] Sends: `content` (message text)
   - [ ] Receives: AI response
   - [ ] Displays: Response in chat

---

### 10. Error Handling

#### API Errors
- [ ] Network error shows user-friendly message
- [ ] 500 error shows error state
- [ ] Timeout shows retry option
- [ ] CORS error detected and logged

#### Form Validation
- [ ] Empty crop type prevents yield forecast
- [ ] Empty image prevents crop analysis
- [ ] Invalid file types rejected

#### Boundary Errors
- [ ] Component errors caught by ErrorBoundary
- [ ] Reload option shows on error
- [ ] Error details available (dev mode)

---

## 🐛 Known Issues to Watch For

1. **Leaflet Drawing:**
   - Drawing tool may need manual activation
   - Polygon coordinates format might need adjustment

2. **API Response Formats:**
   - Backend might return different field names
   - Adjust field mapping if needed

3. **Image Upload:**
   - Large images (>10MB) might fail
   - Add file size validation if needed

4. **Chart.js:**
   - Charts might not resize on window resize
   - Call `chart.resize()` if needed

5. **Context Updates:**
   - Weather context auto-refresh might cause re-renders
   - Optimize if performance issues

---

## ✅ Success Criteria

### Must Pass:
- [ ] All 4 pages load without errors
- [ ] Navigation works between all pages
- [ ] Backend API calls succeed (when backend is running)
- [ ] Mobile responsive (iPhone/Android tested)
- [ ] Theme switching works
- [ ] Language switching works (at least English + 1 other)

### Nice to Have:
- [ ] All animations smooth
- [ ] All icons display
- [ ] All translations complete
- [ ] Charts look polished
- [ ] Loading states are informative

---

## 🔧 Troubleshooting

### Backend Not Working
```bash
# Check if Django is running
curl http://localhost:8000/api/

# Check CORS settings in settings.py
# Ensure 'http://localhost:3001' is in CORS_ALLOWED_ORIGINS
```

### Frontend Not Working
```bash
# Check dev server
cd /Users/shubham/Desktop/Dashboard/Agrogeo/frontend/agro-genius-react
npm run dev

# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Import Errors
- Check path aliases in `vite.config.js`
- Ensure all imports use `@` prefix (e.g., `@components/...`)

### Styling Issues
- Check Tailwind classes are correct
- Verify dark mode classes work: `dark:bg-slate-800`
- Check browser console for CSS errors

---

**Happy Testing! 🎉**

Report any issues and we'll fix them together.


