import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw';
import 'leaflet-draw/dist/leaflet.draw.css';

// Fix Leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const MapComponent = ({
  selectedLocation,
  onLocationSelect,
  onAreaDrawn,
  isMaximized,
  currentView = 'standard'
}) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const drawnLayersRef = useRef(null);
  const drawControlRef = useRef(null);
  const baseLayersRef = useRef({});
  const isDrawingRef = useRef(false);
  const currentDrawHandlerRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Create map
    const map = L.map(mapRef.current, {
      attributionControl: false,
      maxZoom: 19,
    }).setView([selectedLocation.lat, selectedLocation.lng], 13);

    mapInstanceRef.current = map;

    // Create base layers
    baseLayersRef.current.standard = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution: false,
      }
    );

    // Satellite layer with labels
    baseLayersRef.current.satellite = L.layerGroup([
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19, attribution: false }
      ),
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        opacity: 0.4,
        attribution: false,
      }),
    ]);

    baseLayersRef.current.terrain = L.tileLayer(
      'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 17,
        attribution: false,
      }
    );

    // Add default layer
    baseLayersRef.current.standard.addTo(map);

    // Add marker
    markerRef.current = L.marker([selectedLocation.lat, selectedLocation.lng]).addTo(map);

    // Initialize drawn layers for Leaflet.Draw
    drawnLayersRef.current = new L.FeatureGroup();
    map.addLayer(drawnLayersRef.current);

    // Map click event - only update location when NOT drawing
    map.on('click', (e) => {
      // Skip if we're in drawing mode (to allow polygon creation)
      if (isDrawingRef.current) return;

      const { lat, lng } = e.latlng;

      // Update marker
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      }

      // Call parent callback
      if (onLocationSelect) {
        onLocationSelect({ lat, lng });
      }
    });

    // Draw events
    map.on(L.Draw.Event.DRAWSTART, () => {
      isDrawingRef.current = true;
      setIsDrawing(true);
    });

    map.on(L.Draw.Event.CREATED, (event) => {
      const layer = event.layer;
      drawnLayersRef.current.addLayer(layer);

      // Calculate area
      if (layer instanceof L.Polygon) {
        const latlngs = layer.getLatLngs()[0];
        const areaInSquareMeters = L.GeometryUtil.geodesicArea(latlngs);
        const areaInHectares = (areaInSquareMeters / 10000).toFixed(2);

        if (onAreaDrawn) {
          onAreaDrawn({
            area: areaInHectares,
            coordinates: latlngs,
          });
        }
      }

      currentDrawHandlerRef.current = null;
      isDrawingRef.current = false;
      setIsDrawing(false);
    });

    map.on(L.Draw.Event.DRAWSTOP, () => {
      currentDrawHandlerRef.current = null;
      isDrawingRef.current = false;
      setIsDrawing(false);
    });

    // Handle deleted event from Leaflet.Draw edit toolbar
    map.on(L.Draw.Event.DELETED, (e) => {
      // If all layers are deleted, notify parent
      if (drawnLayersRef.current && Object.keys(drawnLayersRef.current._layers).length === 0) {
        if (onAreaDrawn) {
          onAreaDrawn(null);
        }
      }
    });

    // Cleanup
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update marker when location changes
  useEffect(() => {
    if (markerRef.current && mapInstanceRef.current) {
      markerRef.current.setLatLng([selectedLocation.lat, selectedLocation.lng]);
      // Preserve current zoom level instead of resetting to 13
      const currentZoom = mapInstanceRef.current.getZoom();
      mapInstanceRef.current.setView([selectedLocation.lat, selectedLocation.lng], currentZoom);
    }
  }, [selectedLocation.lat, selectedLocation.lng]);

  // Switch map view
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Remove all tile layers
    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer || layer instanceof L.LayerGroup) {
        if (layer !== drawnLayersRef.current) {
          map.removeLayer(layer);
        }
      }
    });

    // Add selected layer
    if (baseLayersRef.current[currentView]) {
      baseLayersRef.current[currentView].addTo(map);
    }
  }, [currentView]);

  // Start drawing mode
  const startDrawing = () => {
    if (!mapInstanceRef.current) return;

    // Create new polygon draw handler with permissive settings
    const drawHandler = new L.Draw.Polygon(mapInstanceRef.current, {
      shapeOptions: {
        color: '#10b981',
        fillColor: '#10b981',
        fillOpacity: 0.3,
        weight: 3,
      },
      // Allow intersection to prevent blocking additional points
      allowIntersection: true,
      showArea: true,
      // Make clicking easier
      guidelineDistance: 15,
      // Increase touch tolerance for easier mobile use
      touchIcon: new L.DivIcon({
        className: 'leaflet-draw-guide-icon',
        iconSize: new L.Point(20, 20),
      }),
    });

    currentDrawHandlerRef.current = drawHandler;
    drawHandler.enable();
    isDrawingRef.current = true;
    setIsDrawing(true);
  };

  // Cancel drawing mode and clear in-progress points
  const cancelDrawing = () => {
    if (!mapInstanceRef.current) return;

    // Disable the current draw handler to clear in-progress points
    if (currentDrawHandlerRef.current) {
      currentDrawHandlerRef.current.disable();
      currentDrawHandlerRef.current = null;
    }

    isDrawingRef.current = false;
    setIsDrawing(false);
  };

  // Toggle drawing mode
  const toggleDrawing = () => {
    if (isDrawing) {
      cancelDrawing();
    } else {
      startDrawing();
    }
  };

  // Invalidate size when maximized state changes
  useEffect(() => {
    if (mapInstanceRef.current) {
      setTimeout(() => {
        mapInstanceRef.current.invalidateSize();
      }, 300);
    }
  }, [isMaximized]);

  // Clear all drawn areas (DELETE button)
  const clearDrawnAreas = () => {
    // Cancel any in-progress drawing first
    if (currentDrawHandlerRef.current) {
      currentDrawHandlerRef.current.disable();
      currentDrawHandlerRef.current = null;
    }

    // Clear all drawn layers
    if (drawnLayersRef.current) {
      drawnLayersRef.current.clearLayers();
    }

    // Reset drawing state
    isDrawingRef.current = false;
    setIsDrawing(false);

    // Notify parent that area is cleared
    if (onAreaDrawn) {
      onAreaDrawn(null);
    }
  };

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchContainerRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setSearchResults([]);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const performSearch = async (query) => {
    if (!query || query.length < 3) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsSearching(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`, {
        signal: controller.signal
      });
      const data = await response.json();
      setSearchResults(data);
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error("Search failed", error);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsSearching(false);
      }
    }
  };

  // Debounced autocomplete
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.length >= 3) {
        performSearch(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    performSearch(searchQuery);
  };

  const selectSearchResult = (result) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);

    // Update map view
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([lat, lng], 13);
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      }
    }

    // Notify parent
    if (onLocationSelect) {
      onLocationSelect({ lat, lng });
    }

    setSearchResults([]);
    setSearchQuery(''); // Optional: clear search after select, or keep it. I'll clear it.
  };

  return (
    <div className={`relative ${isMaximized ? 'h-full w-full' : ''}`}>
      {/* Search Bar */}
      <div ref={searchContainerRef} className="absolute top-2 left-12 z-[1000] w-64 md:w-80">
        <form onSubmit={handleSearch} className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search location..."
            className="w-full px-4 py-2 pl-10 rounded-lg shadow-lg border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-sm"
          />
          <button
            type="submit"
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-400"
          >
            {isSearching ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-search"></i>}
          </button>

          {/* Clear button if query exists */}
          {searchQuery && (
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setSearchResults([]); }}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
            >
              <i className="fas fa-times"></i>
            </button>
          )}
        </form>

        {/* Search Results Dropdown */}
        {searchResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-gray-200 dark:border-slate-700 max-h-60 overflow-y-auto">
            {searchResults.map((result, index) => (
              <button
                key={index}
                onClick={() => selectSearchResult(result)}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 border-b border-gray-100 dark:border-slate-700 last:border-0"
              >
                {result.display_name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Draw Area Controls */}
      <div className="absolute top-2 right-2 z-[1000] flex gap-2">
        <button
          onClick={toggleDrawing}
          className={`px-3 py-2 rounded-lg font-medium text-sm shadow-lg transition-all ${isDrawing
            ? 'bg-red-500 hover:bg-red-600 text-white'
            : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
        >
          <i className={`fas ${isDrawing ? 'fa-times' : 'fa-draw-polygon'} mr-2`}></i>
          {isDrawing ? 'Cancel' : 'Draw Area'}
        </button>
        <button
          onClick={clearDrawnAreas}
          className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium text-sm shadow-lg transition-all flex items-center gap-2"
          title="Delete all drawn areas"
        >
          <i className="fas fa-trash"></i>
          <span className="hidden sm:inline">Clear</span>
        </button>
      </div>

      {/* Map Container */}
      <div
        ref={mapRef}
        className={`rounded-lg border-2 border-gray-300 dark:border-gray-600 transition-all ${isMaximized ? 'h-full w-full rounded-none border-0' : 'h-64 md:h-96'
          }`}
      />

      {/* Drawing Instructions - pointer-events-none so it doesn't block map clicks */}
      {isDrawing && (
        <div className="absolute bottom-2 left-2 right-2 z-[1000] bg-green-500 text-white text-sm py-2 px-4 rounded-lg shadow-lg text-center pointer-events-none">
          <i className="fas fa-info-circle mr-2"></i>
          Click on the map to add points (unlimited). Click the <strong>first point</strong> to close the polygon.
        </div>
      )}
    </div>
  );
};

export default MapComponent;
