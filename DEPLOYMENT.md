# AgroGenius React - Deployment Guide

## Quick Start

### 1. Install Dependencies

```bash
cd Agrogeo/frontend/agro-genius-react
npm install
```

### 2. Configure Environment

Create `.env` file:

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_WS_BASE_URL=ws://localhost:8000/ws
```

### 3. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:3000`

## Production Deployment

### Build for Production

```bash
npm run build
```

This creates an optimized `dist/` folder ready for deployment.

### Deploy to Netlify

#### Option A: Drag & Drop

1. Build the project: `npm run build`
2. Go to [Netlify](https://app.netlify.com)
3. Drag the `dist/` folder to Netlify dashboard
4. Done!

#### Option B: Git Integration (Recommended)

1. **Push to GitHub:**

```bash
git add .
git commit -m "React frontend conversion"
git push origin main
```

2. **Connect to Netlify:**
   - Go to Netlify dashboard
   - Click "Add new site" → "Import an existing project"
   - Connect to GitHub
   - Select your repository

3. **Build Settings:**
   - **Base directory:** `Agrogeo/frontend/agro-genius-react`
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`

4. **Environment Variables:**
   Add in Netlify dashboard (Site settings → Environment variables):
   ```
   VITE_API_BASE_URL=https://vickyrpatle2002.pythonanywhere.com/api
   VITE_WS_BASE_URL=wss://vickyrpatle2002.pythonanywhere.com/ws
   ```

5. **Deploy!**

### Custom Domain (Optional)

1. Go to Site settings → Domain management
2. Add custom domain
3. Configure DNS records as instructed

## Backend Configuration

Ensure your Django backend (PythonAnywhere) has CORS configured:

```python
# settings.py
CORS_ALLOWED_ORIGINS = [
    'https://your-app.netlify.app',
    'http://localhost:3000',  # for development
]
```

## Testing Deployment

1. **Check API Connection:**
   - Open browser console
   - Look for API base URL log
   - Verify no CORS errors

2. **Test Features:**
   - ✅ Theme toggle (light/dark)
   - ✅ Language switching
   - ✅ Location detection
   - ✅ Weather data loading
   - ✅ Yield forecasting
   - ✅ Crop advisor image upload
   - ✅ Chat functionality

3. **Performance:**
   - Run Lighthouse audit
   - Check bundle size
   - Verify lazy loading

## Troubleshooting

### Issue: Blank Page

**Solution:**
- Check browser console for errors
- Verify `VITE_API_BASE_URL` is set correctly
- Ensure `dist/index.html` exists

### Issue: API Calls Failing

**Solution:**
- Verify backend CORS configuration
- Check network tab in browser dev tools
- Confirm API URL is correct

### Issue: 404 on Routes

**Solution:**
- Verify `netlify.toml` has redirect rule
- Check build output includes all files

### Issue: Environment Variables Not Working

**Solution:**
- Ensure variables start with `VITE_`
- Rebuild after changing env vars
- Check Netlify dashboard for correct values

## Performance Optimization

### Code Splitting

Already configured in `vite.config.js`:
- Vendor bundle (React, Router)
- Charts bundle (Chart.js)
- Maps bundle (Leaflet)

### Lazy Loading

All page components are lazy loaded:
```jsx
const Overview = lazy(() => import('@components/Overview/Overview'));
```

### Caching

React Query configured with:
- 30s stale time
- Automatic refetch on mount
- Background updates

## Monitoring

### Netlify Analytics

Enable in Netlify dashboard for:
- Page views
- Unique visitors
- Top pages
- Bandwidth usage

### Error Tracking (Optional)

Integrate Sentry:

```bash
npm install @sentry/react
```

```jsx
// src/main.jsx
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "your-sentry-dsn",
  environment: import.meta.env.MODE,
});
```

## Rollback

If deployment fails:

1. **Netlify:** Go to Deploys → Previous deploys → Publish
2. **Git:** Revert commit and redeploy

## CI/CD (Optional)

Netlify automatically deploys on:
- Push to main branch
- Pull request previews

Configure in `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "18"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

## Security

1. **HTTPS:** Automatically enabled by Netlify
2. **Headers:** Configured in `netlify.toml`
3. **API Keys:** Never commit to Git
4. **CORS:** Restrict to specific origins

## Support

For issues:
1. Check browser console
2. Review Netlify deploy logs
3. Verify backend is running
4. Check CORS configuration

## Next Steps

After successful deployment:

1. ✅ Test all features
2. ✅ Run performance audit
3. ✅ Configure custom domain (optional)
4. ✅ Set up monitoring
5. ✅ Share with team!

## Resources

- [Vite Documentation](https://vitejs.dev/)
- [React Documentation](https://react.dev/)
- [Netlify Documentation](https://docs.netlify.com/)
- [Tailwind CSS](https://tailwindcss.com/)

