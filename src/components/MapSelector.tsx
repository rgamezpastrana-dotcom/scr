import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Search,
  Crosshair,
  Key,
  Layers,
  Info,
  ChevronDown,
  Navigation,
  Globe,
  ZoomIn,
  ZoomOut,
  Copy,
  Check,
  Compass,
  CornerDownRight,
  Loader2,
  X,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { Coordinates, LocationAnalysis } from '../types';
import { PRESET_LOCATIONS, PresetLocation } from '../geodesy/studyPurposes';
import { utmToLatLng } from '../geodesy/engine';
import { searchLocalities, LocalityResult } from '../geodesy/localityDatabase';

interface MapSelectorProps {
  locationAnalysis: LocationAnalysis;
  onCoordinatesChange: (coords: Coordinates) => void;
}

type GoogleLayerType = 'google_hybrid' | 'google_satellite' | 'google_roadmap' | 'google_terrain';

interface LayerOption {
  id: GoogleLayerType;
  label: string;
  iconLabel: string;
  url: string;
  attribution: string;
  description: string;
}

const GOOGLE_LAYERS: Record<GoogleLayerType, LayerOption> = {
  google_hybrid: {
    id: 'google_hybrid',
    label: 'Google Satélite Híbrido',
    iconLabel: '🛰️ Satélite + Vías',
    url: 'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    attribution: '&copy; Google Maps Satélite & Cartografía',
    description: 'Imágenes satelitales de alta resolución con nombres de lugares y red vial.',
  },
  google_satellite: {
    id: 'google_satellite',
    label: 'Google Satélite Puro',
    iconLabel: '📷 Satélite Puro',
    url: 'https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    attribution: '&copy; Google Maps Satélite',
    description: 'Ortofotografía aérea satelital pura sin superposición de texto.',
  },
  google_roadmap: {
    id: 'google_roadmap',
    label: 'Google Callejero',
    iconLabel: '🗺️ Callejero',
    url: 'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    attribution: '&copy; Google Maps',
    description: 'Mapa vectorial de calles, límites administrativos y carreteras.',
  },
  google_terrain: {
    id: 'google_terrain',
    label: 'Google Terreno',
    iconLabel: '⛰️ Relieve',
    url: 'https://mt{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
    attribution: '&copy; Google Maps Relieve Topográfico',
    description: 'Modelo sombreado de relieve con curvas de nivel e hidrografía.',
  },
};

// SVG custom pinpoint icon generator showing both UTM and Geographic coords
const createCustomPinIcon = (
  lat: number,
  lng: number,
  zone: number,
  hemisphere: 'N' | 'S',
  easting: number,
  northing: number
) => {
  const formattedX = Math.round(easting).toLocaleString('es-ES');
  const formattedY = Math.round(northing).toLocaleString('es-ES');

  return L.divIcon({
    className: 'custom-geodetic-marker',
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); pointer-events: none; user-select: none;">
        <div style="background-color: rgba(15, 23, 42, 0.94); color: #38bdf8; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 8px; border: 1px solid rgba(56, 189, 248, 0.4); box-shadow: 0 4px 10px rgba(0,0,0,0.5); white-space: nowrap; margin-bottom: 2px; text-align: center;">
          <div style="color: #4ade80;">UTM ${zone}${hemisphere} • X: ${formattedX} m | Y: ${formattedY} m</div>
          <div style="color: #94a3b8; font-size: 9px;">${lat.toFixed(5)}°, ${lng.toFixed(5)}°</div>
        </div>
        <div style="position: relative; width: 34px; height: 38px; display: flex; align-items: center; justify-content: center;">
          <svg width="34" height="38" viewBox="0 0 34 38" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 4px 6px rgba(0,0,0,0.45));">
            <path d="M17 0C7.61 0 0 7.61 0 17C0 27.2 17 38 17 38C17 38 34 27.2 34 17C34 7.61 26.39 0 17 0Z" fill="#E11D48"/>
            <circle cx="17" cy="15" r="7" fill="#FFFFFF"/>
            <circle cx="17" cy="15" r="4" fill="#0F172A"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
};

export const MapSelector: React.FC<MapSelectorProps> = ({
  locationAnalysis,
  onCoordinatesChange,
}) => {
  // Check for API key from environment variable (VITE_GOOGLE_MAPS_API_KEY) or local storage
  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return (
        (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY ||
        localStorage.getItem('user_google_maps_api_key') ||
        ''
      );
    } catch {
      return (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || '';
    }
  });
  const [showKeyConfig, setShowKeyConfig] = useState<boolean>(false);
  const [keyInput, setKeyInput] = useState<string>(apiKey);
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Locality Search State with Multi-Match Suggestions
  const [searchResults, setSearchResults] = useState<LocalityResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [showResultsList, setShowResultsList] = useState<boolean>(false);
  const [selectedLocality, setSelectedLocality] = useState<LocalityResult | null>({
    id: 'loc-orizaba-veracruz',
    name: 'Orizaba',
    displayName: 'Orizaba, Veracruz, México',
    state: 'Veracruz',
    country: 'México',
    countryCode: 'MX',
    lat: 18.849722,
    lng: -97.103611,
    type: 'Ciudad / Municipio',
    utmZone: 14,
    hemisphere: 'N',
    flag: '🇲🇽',
  });
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  
  // Coordinate input mode: 'geo' (Decimal degrees) or 'utm' (Zone, Easting X, Northing Y)
  const [coordInputMode, setCoordInputMode] = useState<'geo' | 'utm'>('geo');
  
  // Geographic inputs
  const [manualLat, setManualLat] = useState<string>(locationAnalysis.lat.toFixed(6));
  const [manualLng, setManualLng] = useState<string>(locationAnalysis.lng.toFixed(6));

  // UTM inputs
  const [manualUtmZone, setManualUtmZone] = useState<number>(locationAnalysis.utmZone);
  const [manualUtmHemi, setManualUtmHemi] = useState<'N' | 'S'>(locationAnalysis.hemisphere);
  const [manualUtmX, setManualUtmX] = useState<string>(locationAnalysis.utmEasting.toFixed(2));
  const [manualUtmY, setManualUtmY] = useState<string>(locationAnalysis.utmNorthing.toFixed(2));

  const [showPresetsDropdown, setShowPresetsDropdown] = useState<boolean>(false);
  const [selectedLayer, setSelectedLayer] = useState<GoogleLayerType>('google_hybrid');
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [currentZoom, setCurrentZoom] = useState<number>(12);

  // Copy feedback states
  const [copiedUtmFull, setCopiedUtmFull] = useState<boolean>(false);
  const [copiedX, setCopiedX] = useState<boolean>(false);
  const [copiedY, setCopiedY] = useState<boolean>(false);

  // References for Leaflet map instance
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerInstanceRef = useRef<L.Marker | null>(null);
  const tileLayerInstanceRef = useRef<L.TileLayer | null>(null);

  // Close search results dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowResultsList(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  // Keep manual coordinate inputs synced with locationAnalysis updates
  useEffect(() => {
    setManualLat(locationAnalysis.lat.toFixed(6));
    setManualLng(locationAnalysis.lng.toFixed(6));
    setManualUtmZone(locationAnalysis.utmZone);
    setManualUtmHemi(locationAnalysis.hemisphere);
    setManualUtmX(locationAnalysis.utmEasting.toFixed(2));
    setManualUtmY(locationAnalysis.utmNorthing.toFixed(2));
  }, [
    locationAnalysis.lat,
    locationAnalysis.lng,
    locationAnalysis.utmZone,
    locationAnalysis.hemisphere,
    locationAnalysis.utmEasting,
    locationAnalysis.utmNorthing,
  ]);

  // Initialize Leaflet Map with Google Satellite layer
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [locationAnalysis.lat, locationAnalysis.lng],
        zoom: 12,
        zoomControl: false,
        attributionControl: false,
      });

      // Custom attribution control placed bottom-right
      L.control
        .attribution({
          position: 'bottomright',
          prefix: '<span class="text-[10px] text-slate-300 font-sans">Google Satellite XYZ</span>',
        })
        .addTo(map);

      // Google Satellite Tile Layer
      const initialLayer = GOOGLE_LAYERS[selectedLayer];
      const tileLayer = L.tileLayer(initialLayer.url, {
        maxZoom: 20,
        subdomains: ['0', '1', '2', '3'],
        attribution: initialLayer.attribution,
      }).addTo(map);

      // Custom interactive pin showing UTM coordinates
      const marker = L.marker([locationAnalysis.lat, locationAnalysis.lng], {
        draggable: true,
        icon: createCustomPinIcon(
          locationAnalysis.lat,
          locationAnalysis.lng,
          locationAnalysis.utmZone,
          locationAnalysis.hemisphere,
          locationAnalysis.utmEasting,
          locationAnalysis.utmNorthing
        ),
      }).addTo(map);

      // Drag event
      marker.on('dragend', () => {
        const latLng = marker.getLatLng();
        onCoordinatesChange({
          lat: Number(latLng.lat.toFixed(6)),
          lng: Number(latLng.lng.toFixed(6)),
        });
      });

      // Map click event
      map.on('click', (e: L.LeafletMouseEvent) => {
        onCoordinatesChange({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      });

      // Track zoom level
      map.on('zoomend', () => {
        setCurrentZoom(map.getZoom());
      });

      mapInstanceRef.current = map;
      markerInstanceRef.current = marker;
      tileLayerInstanceRef.current = tileLayer;

      const resizeTimer = setTimeout(() => {
        if (mapInstanceRef.current === map) {
          map.invalidateSize();
        }
      }, 150);

      return () => {
        clearTimeout(resizeTimer);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
          markerInstanceRef.current = null;
          tileLayerInstanceRef.current = null;
        }
      };
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerInstanceRef.current = null;
        tileLayerInstanceRef.current = null;
      }
    };
  }, []);

  // Update marker position and tooltip when coordinates change
  useEffect(() => {
    if (mapInstanceRef.current && markerInstanceRef.current) {
      const targetLatLng: L.LatLngTuple = [locationAnalysis.lat, locationAnalysis.lng];
      markerInstanceRef.current.setLatLng(targetLatLng);
      markerInstanceRef.current.setIcon(
        createCustomPinIcon(
          locationAnalysis.lat,
          locationAnalysis.lng,
          locationAnalysis.utmZone,
          locationAnalysis.hemisphere,
          locationAnalysis.utmEasting,
          locationAnalysis.utmNorthing
        )
      );

      const center = mapInstanceRef.current.getCenter();
      const distLat = Math.abs(center.lat - locationAnalysis.lat);
      const distLng = Math.abs(center.lng - locationAnalysis.lng);

      if (distLat > 0.0005 || distLng > 0.0005) {
        mapInstanceRef.current.panTo(targetLatLng, { animate: true, duration: 0.5 });
      }
    }
  }, [
    locationAnalysis.lat,
    locationAnalysis.lng,
    locationAnalysis.utmZone,
    locationAnalysis.hemisphere,
    locationAnalysis.utmEasting,
    locationAnalysis.utmNorthing,
  ]);

  // Update tile layer when user switches between Google Satellite / Hybrid / Roadmap / Terrain
  useEffect(() => {
    if (mapInstanceRef.current && tileLayerInstanceRef.current) {
      mapInstanceRef.current.removeLayer(tileLayerInstanceRef.current);
      const layerConfig = GOOGLE_LAYERS[selectedLayer];
      const newTileLayer = L.tileLayer(layerConfig.url, {
        maxZoom: 20,
        subdomains: ['0', '1', '2', '3'],
        attribution: layerConfig.attribution,
      }).addTo(mapInstanceRef.current);

      tileLayerInstanceRef.current = newTileLayer;
    }
  }, [selectedLayer]);

  // Center view on current pin
  const handleCenterOnPoint = (targetZoom?: number) => {
    if (mapInstanceRef.current) {
      const zoom = targetZoom !== undefined ? targetZoom : mapInstanceRef.current.getZoom();
      mapInstanceRef.current.flyTo([locationAnalysis.lat, locationAnalysis.lng], zoom, {
        duration: 0.8,
      });
    }
  };

  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  };

  const handleSaveApiKey = () => {
    const trimmed = keyInput.trim();
    setApiKey(trimmed);
    try {
      localStorage.setItem('user_google_maps_api_key', trimmed);
    } catch {
      // Ignore storage restrictions in sandboxed iframes
    }
    setShowKeyConfig(false);
  };

  // Apply geographic coordinates
  const handleApplyManualCoords = (e: React.FormEvent) => {
    e.preventDefault();
    setGeoError(null);
    const latNum = parseFloat(manualLat);
    const lngNum = parseFloat(manualLng);
    if (!isNaN(latNum) && !isNaN(lngNum)) {
      if (latNum >= -90 && latNum <= 90 && lngNum >= -180 && lngNum <= 180) {
        onCoordinatesChange({ lat: latNum, lng: lngNum });
        handleCenterOnPoint();
      } else {
        setGeoError('Latitud debe estar entre -90° y 90°, y Longitud entre -180° y 180°.');
      }
    } else {
      setGeoError('Ingrese números válidos para Latitud y Longitud.');
    }
  };

  // Apply projected UTM coordinates (Zone, Hemisphere, Easting X, Northing Y)
  const handleApplyUtmCoords = (e: React.FormEvent) => {
    e.preventDefault();
    setGeoError(null);
    const xNum = parseFloat(manualUtmX);
    const yNum = parseFloat(manualUtmY);
    const zoneNum = Number(manualUtmZone);

    if (isNaN(xNum) || isNaN(yNum) || isNaN(zoneNum)) {
      setGeoError('Ingrese valores numéricos válidos para Este (X), Norte (Y) y Huso.');
      return;
    }

    if (zoneNum < 1 || zoneNum > 60) {
      setGeoError('El Huso UTM debe estar entre 1 y 60.');
      return;
    }

    if (xNum < 100000 || xNum > 900000) {
      setGeoError('La coordenada Este (X) de UTM debe estar típicamente entre 100.000 m y 900.000 m.');
      return;
    }

    if (manualUtmHemi === 'N' && (yNum < 0 || yNum > 9500000)) {
      setGeoError('En el Hemisferio Norte, la coordenada Norte (Y) debe estar entre 0 m y 9.500.000 m.');
      return;
    }

    if (manualUtmHemi === 'S' && (yNum < 1000000 || yNum > 10000000)) {
      setGeoError('En el Hemisferio Sur, la coordenada Norte (Y) debe estar entre 1.000.000 m y 10.000.000 m.');
      return;
    }

    // Convert UTM to Lat / Lng
    const geo = utmToLatLng(xNum, yNum, zoneNum, manualUtmHemi);
    onCoordinatesChange(geo);
    handleCenterOnPoint();
  };

  const handlePresetSelect = (preset: PresetLocation) => {
    onCoordinatesChange({ lat: preset.lat, lng: preset.lng });
    setShowPresetsDropdown(false);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([preset.lat, preset.lng], 9, { duration: 1.0 });
    }
  };

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocalización no soportada por el navegador.');
      return;
    }
    setIsLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onCoordinatesChange({ lat, lng });
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lng], 13, { duration: 1.2 });
        }
      },
      (err) => {
        setIsLocating(false);
        setGeoError(`No se pudo obtener la ubicación: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelectLocality = (loc: LocalityResult, closeDropdown = true) => {
    setSelectedLocality(loc);
    setSearchQuery(loc.name);
    if (closeDropdown) {
      setShowResultsList(false);
    }
    setGeoError(null);
    onCoordinatesChange({ lat: loc.lat, lng: loc.lng });

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([loc.lat, loc.lng], 13, { duration: 1.2 });
    }
  };

  const handleExecuteSearch = async (queryText?: string) => {
    const rawQuery = (queryText !== undefined ? queryText : searchQuery).trim();
    if (!rawQuery) return;

    setGeoError(null);

    // Direct check for numeric coordinates like "40.4168, -3.7038" or "40.4168 -3.7038"
    const coordParts = rawQuery.split(/[,;\s]+/).map((s) => parseFloat(s.trim()));
    if (coordParts.length >= 2 && !isNaN(coordParts[0]) && !isNaN(coordParts[1])) {
      const [lat, lng] = coordParts;
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        onCoordinatesChange({ lat, lng });
        setSelectedLocality({
          id: `coord-${lat}-${lng}`,
          name: `Coordenadas: ${lat.toFixed(5)}°, ${lng.toFixed(5)}°`,
          displayName: `Punto geográfico directo (${lat.toFixed(5)}°, ${lng.toFixed(5)}°)`,
          lat,
          lng,
          country: 'Fijado por coordenadas',
          utmZone: Math.floor(((lng + 180) % 360) / 6) + 1,
          hemisphere: lat >= 0 ? 'N' : 'S',
        });
        setShowResultsList(false);
        setSearchResults([]);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lng], 13, { duration: 1.0 });
        }
        return;
      }
    }

    setIsSearching(true);
    setShowResultsList(true);

    try {
      const results = await searchLocalities(rawQuery);
      setSearchResults(results);

      if (results.length === 0) {
        setGeoError(
          `No se encontraron localidades para "${rawQuery}". Pruebe con el nombre de la ciudad o municipio (ej: Sevilla, Medellín, Córdoba, Valencia) o ingrese coordenadas Lat, Lon.`
        );
      } else if (results.length === 1) {
        // Un solo resultado: seleccionar y centrar directamente
        handleSelectLocality(results[0], false);
      } else {
        // Múltiples resultados similares: desplegar la lista para que el usuario elija
        setShowResultsList(true);
      }
    } catch (err: any) {
      console.error('Error buscando localidades:', err);
      setGeoError('Ocurrió un error al buscar localidades. Intente nuevamente.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    handleExecuteSearch();
  };

  const handleCopyText = (text: string, type: 'full' | 'x' | 'y') => {
    navigator.clipboard.writeText(text);
    if (type === 'full') {
      setCopiedUtmFull(true);
      setTimeout(() => setCopiedUtmFull(false), 2000);
    } else if (type === 'x') {
      setCopiedX(true);
      setTimeout(() => setCopiedX(false), 2000);
    } else if (type === 'y') {
      setCopiedY(true);
      setTimeout(() => setCopiedY(false), 2000);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
      {/* Header and Controls */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                1. Ubicación y Georreferenciación del Proyecto
              </label>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Google Satellite Activo
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Globe className="w-5 h-5 text-indigo-600" />
              Visor Cartográfico Satelital con Coordenadas UTM
            </h2>
            <p className="text-xs text-slate-500">
              Haga clic o arrastre el marcador sobre la ortofotografía de Google para situar el punto geográfico y obtener coordenadas UTM en metros
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Presets Button */}
            <div className="relative">
              <button
                id="btn-toggle-presets"
                type="button"
                onClick={() => setShowPresetsDropdown(!showPresetsDropdown)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors shadow-2xs cursor-pointer"
              >
                <span>Ubicaciones Predefinidas</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {showPresetsDropdown && (
                <div className="absolute right-0 mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-[1100] max-h-72 overflow-y-auto">
                  <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Sistemas Oficiales Destacados
                  </div>
                  {PRESET_LOCATIONS.map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() => handlePresetSelect(preset)}
                      className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex flex-col border-b border-slate-50 last:border-0 transition-colors cursor-pointer"
                    >
                      <span className="font-semibold text-slate-800">{preset.name}</span>
                      <span className="text-[11px] text-indigo-600">{preset.highlight}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Geolocation Button */}
            <button
              id="btn-geolocate-me"
              type="button"
              onClick={handleGeolocate}
              disabled={isLocating}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors shadow-2xs disabled:opacity-60 cursor-pointer"
              title="Obtener coordenadas de mi dispositivo"
            >
              <Crosshair className={`w-3.5 h-3.5 text-slate-600 ${isLocating ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Mi Ubicación</span>
            </button>

            {/* API Key Modal Toggle */}
            <button
              id="btn-toggle-apikey-config"
              type="button"
              onClick={() => setShowKeyConfig(!showKeyConfig)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                apiKey
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
              }`}
              title="Configuración opcional de Google Maps Platform API Key"
            >
              <Key className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{apiKey ? 'API Key: Lista' : 'Clave Opcional'}</span>
            </button>
          </div>
        </div>

        {/* API Key Configuration Panel */}
        {showKeyConfig && (
          <div className="mt-3 p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 text-xs shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-bold text-slate-900 mb-1">
                  Google Maps Platform API Key (Opcional)
                </p>
                <p className="text-slate-600 text-xs leading-relaxed mb-2.5">
                  La capa <strong className="text-slate-800">Google Satellite</strong> se encuentra activa de forma nativa. Si dispone de una clave propia de Google Cloud o una{' '}
                  <strong className="text-slate-800">Maps Demo Key</strong> gratuita para proyectos de producción, puede ingresarla a continuación.
                </p>
              </div>
              <a
                href="https://mapsplatform.google.com/maps-demo-key?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold underline shrink-0"
              >
                Obtener Demo Key →
              </a>
            </div>
            <div className="flex gap-2">
              <input
                id="input-maps-api-key"
                type="password"
                placeholder="Pegue aquí su VITE_GOOGLE_MAPS_API_KEY o Demo Key..."
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
              <button
                id="btn-save-maps-key"
                onClick={handleSaveApiKey}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs transition-colors shadow-xs cursor-pointer"
              >
                Guardar
              </button>
              {apiKey && (
                <button
                  id="btn-remove-maps-key"
                  onClick={() => {
                    setApiKey('');
                    setKeyInput('');
                    try {
                      localStorage.removeItem('user_google_maps_api_key');
                    } catch {
                      // Ignore storage restrictions in sandboxed iframes
                    }
                  }}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs cursor-pointer"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>
        )}

        {/* Quick Locality Search & Dual-Format Coordinate Input Form (Geographic & UTM) */}
        <div className="mt-3.5 flex flex-col gap-2.5">
          {/* Top line: Search with Multi-Locality Dropdown and Mode Selector Tabs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            {/* Search input with multi-locality selector dropdown */}
            <div className="relative flex-1" ref={searchContainerRef}>
              <form onSubmit={handleQuickSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    id="input-location-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (geoError) setGeoError(null);
                    }}
                    onFocus={() => {
                      if (searchResults.length > 0) {
                        setShowResultsList(true);
                      }
                    }}
                    placeholder="Buscar localidad, ciudad o municipio (ej: Orizaba, Córdoba, Xalapa, Puebla, CDMX)..."
                    className="w-full pl-9 pr-14 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden text-slate-800 placeholder:text-slate-400"
                  />

                  {/* Clear and loading indicator */}
                  <div className="absolute right-2.5 top-2 flex items-center gap-1">
                    {isSearching && (
                      <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                    )}
                    {searchQuery && !isSearching && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSearchResults([]);
                          setShowResultsList(false);
                          setGeoError(null);
                        }}
                        className="p-0.5 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
                        title="Borrar texto"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <button
                  id="btn-search-location"
                  type="submit"
                  disabled={isSearching || !searchQuery.trim()}
                  className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors shadow-xs shrink-0 cursor-pointer flex items-center gap-1.5"
                >
                  {isSearching ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Buscando...</span>
                    </>
                  ) : (
                    <span>Buscar</span>
                  )}
                </button>
              </form>

              {/* Multi-Match Locality Selection List */}
              {showResultsList && searchResults.length > 0 && (
                <div
                  id="locality-results-dropdown"
                  className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-[1200] max-h-84 flex flex-col animate-in fade-in slide-in-from-top-1 duration-150"
                >
                  {/* Header of results */}
                  <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        Localidades similares ({searchResults.length})
                      </span>
                      <span className="text-[11px] text-slate-500 hidden sm:inline">
                        — Haga clic en la deseada para centrar el visor
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowResultsList(false)}
                      className="text-slate-400 hover:text-slate-700 p-0.5 rounded cursor-pointer"
                      title="Cerrar lista"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* List of matches */}
                  <div className="overflow-y-auto divide-y divide-slate-100 divide-dotted max-h-64">
                    {searchResults.map((loc, idx) => {
                      const isCurrentlyActive =
                        Math.abs(loc.lat - locationAnalysis.lat) < 0.001 &&
                        Math.abs(loc.lng - locationAnalysis.lng) < 0.001;

                      return (
                        <button
                          key={`${loc.id}-${idx}`}
                          type="button"
                          onClick={() => handleSelectLocality(loc)}
                          className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3 group cursor-pointer ${
                            isCurrentlyActive
                              ? 'bg-indigo-50/90 text-indigo-950'
                              : 'hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div
                              className={`mt-0.5 p-1.5 rounded-lg shrink-0 transition-colors ${
                                isCurrentlyActive
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                              }`}
                            >
                              <MapPin className="w-3.5 h-3.5" />
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-xs text-slate-900 group-hover:text-indigo-600 transition-colors">
                                  {loc.name}
                                </span>
                                {loc.flag && <span className="text-sm">{loc.flag}</span>}
                                {loc.type && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                    {loc.type}
                                  </span>
                                )}
                                {isCurrentlyActive && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-semibold flex items-center gap-1">
                                    <CheckCircle2 className="w-2.5 h-2.5" /> Activo
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate mt-0.5 max-w-xs sm:max-w-md">
                                {loc.displayName}
                              </p>
                            </div>
                          </div>

                          {/* UTM Zone & Lat/Lng capsule */}
                          <div className="text-right shrink-0">
                            <div className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200/80">
                              <span>UTM {loc.utmZone}{loc.hemisphere}</span>
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                              {loc.lat >= 0 ? `${loc.lat.toFixed(4)}°N` : `${Math.abs(loc.lat).toFixed(4)}°S`},{' '}
                              {loc.lng >= 0 ? `${loc.lng.toFixed(4)}°E` : `${Math.abs(loc.lng).toFixed(4)}°W`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dropdown footer info */}
                  <div className="px-3 py-1.5 bg-slate-50/70 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between">
                    <span>Haga clic para actualizar mapa, coordenadas UTM y recomendación SRC</span>
                    <span>{searchResults.length} resultados</span>
                  </div>
                </div>
              )}
            </div>

            {/* Coordinate Entry Mode Toggle Tabs */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setCoordInputMode('geo')}
                className={`px-3 py-1.5 font-semibold rounded-md transition-all cursor-pointer ${
                  coordInputMode === 'geo'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Geográficas (Lat / Lon)
              </button>
              <button
                type="button"
                onClick={() => setCoordInputMode('utm')}
                className={`px-3 py-1.5 font-semibold rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                  coordInputMode === 'utm'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Proyectadas UTM (X / Y)</span>
              </button>
            </div>
          </div>

          {/* Coordinate Form (Switches between Geographic and UTM) */}
          {coordInputMode === 'geo' ? (
            <form onSubmit={handleApplyManualCoords} className="flex flex-wrap sm:flex-nowrap items-center gap-2 bg-slate-50/60 p-2 rounded-xl border border-slate-200">
              <div className="flex-1 bg-white p-1.5 px-3 rounded-lg border border-slate-200 flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Lat:</span>
                <input
                  id="input-manual-lat"
                  type="text"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  className="w-full text-xs font-mono font-bold text-slate-800 bg-transparent focus:outline-hidden"
                  placeholder="18.849722"
                />
                <span className="text-[10px] text-slate-400 font-mono">°</span>
              </div>
              <div className="flex-1 bg-white p-1.5 px-3 rounded-lg border border-slate-200 flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Lon:</span>
                <input
                  id="input-manual-lng"
                  type="text"
                  value={manualLng}
                  onChange={(e) => setManualLng(e.target.value)}
                  className="w-full text-xs font-mono font-bold text-slate-800 bg-transparent focus:outline-hidden"
                  placeholder="-97.103611"
                />
                <span className="text-[10px] text-slate-400 font-mono">°</span>
              </div>
              <button
                id="btn-apply-coords-geo"
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-2xs shrink-0 cursor-pointer"
              >
                Fijar Grados
              </button>
            </form>
          ) : (
            <form onSubmit={handleApplyUtmCoords} className="flex flex-wrap lg:flex-nowrap items-center gap-2 bg-indigo-50/40 p-2 rounded-xl border border-indigo-100">
              {/* UTM Zone */}
              <div className="w-24 bg-white p-1.5 px-2.5 rounded-lg border border-slate-200 flex items-center gap-1.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Huso:</span>
                <input
                  id="input-manual-utm-zone"
                  type="number"
                  min="1"
                  max="60"
                  value={manualUtmZone}
                  onChange={(e) => setManualUtmZone(Number(e.target.value))}
                  className="w-full text-xs font-mono font-bold text-indigo-600 bg-transparent focus:outline-hidden"
                />
              </div>

              {/* Hemisphere */}
              <div className="w-28 bg-white p-1 rounded-lg border border-slate-200 flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setManualUtmHemi('N')}
                  className={`flex-1 py-1 text-center font-bold rounded ${
                    manualUtmHemi === 'N' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Norte
                </button>
                <button
                  type="button"
                  onClick={() => setManualUtmHemi('S')}
                  className={`flex-1 py-1 text-center font-bold rounded ${
                    manualUtmHemi === 'S' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Sur
                </button>
              </div>

              {/* Easting X */}
              <div className="flex-1 min-w-[140px] bg-white p-1.5 px-3 rounded-lg border border-slate-200 flex items-center gap-2">
                <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider font-mono">X (Este):</span>
                <input
                  id="input-manual-utm-x"
                  type="text"
                  value={manualUtmX}
                  onChange={(e) => setManualUtmX(e.target.value)}
                  className="w-full text-xs font-mono font-bold text-slate-800 bg-transparent focus:outline-hidden"
                  placeholder="440291.28"
                />
                <span className="text-[10px] text-slate-400 font-mono">m</span>
              </div>

              {/* Northing Y */}
              <div className="flex-1 min-w-[140px] bg-white p-1.5 px-3 rounded-lg border border-slate-200 flex items-center gap-2">
                <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider font-mono">Y (Norte):</span>
                <input
                  id="input-manual-utm-y"
                  type="text"
                  value={manualUtmY}
                  onChange={(e) => setManualUtmY(e.target.value)}
                  className="w-full text-xs font-mono font-bold text-slate-800 bg-transparent focus:outline-hidden"
                  placeholder="4474254.60"
                />
                <span className="text-[10px] text-slate-400 font-mono">m</span>
              </div>

              <button
                id="btn-apply-coords-utm"
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors shadow-2xs shrink-0 cursor-pointer"
              >
                Fijar Coordenadas UTM
              </button>
            </form>
          )}
        </div>

        {/* Helper bar when multiple matches were returned and user closed dropdown */}
        {searchResults.length > 1 && !showResultsList && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-indigo-50/70 border border-indigo-100 rounded-lg text-xs text-indigo-950">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span className="truncate">
                {selectedLocality ? (
                  <>
                    Localidad fijada: <strong className="font-semibold text-indigo-900">{selectedLocality.name}</strong> ({selectedLocality.state ? `${selectedLocality.state}, ` : ''}{selectedLocality.country})
                  </>
                ) : (
                  <>Se encontraron {searchResults.length} localidades similares</>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowResultsList(true)}
              className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 underline cursor-pointer shrink-0"
            >
              Ver las {searchResults.length} opciones similares en la lista →
            </button>
          </div>
        )}

        {geoError && (
          <p className="mt-2 text-xs text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
            {geoError}
          </p>
        )}
      </div>

      {/* Main Map Display Container with Google Satellite Layer */}
      <div className="relative h-96 sm:h-[460px] w-full bg-slate-900 overflow-hidden isolate">
        {/* Leaflet DOM container */}
        <div
          ref={mapContainerRef}
          id="google-satellite-map"
          className="w-full h-full cursor-crosshair z-0"
          style={{ minHeight: '380px' }}
        />

        {/* Top-Right: Google Layer Switcher (Satellite, Hybrid, Roadmap, Terrain) */}
        <div className="absolute top-3 right-3 z-[1000] flex flex-wrap gap-1 bg-slate-950/85 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/80 shadow-lg">
          {(Object.keys(GOOGLE_LAYERS) as GoogleLayerType[]).map((layerKey) => {
            const isSelected = selectedLayer === layerKey;
            const layer = GOOGLE_LAYERS[layerKey];
            return (
              <button
                key={layerKey}
                type="button"
                onClick={() => setSelectedLayer(layerKey)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
                title={layer.description}
              >
                <span>{layer.iconLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Top-Left: Overlay Capsule with Active UTM Coordinates & Layer Name */}
        <div className="absolute top-3 left-3 z-[1000] hidden sm:flex items-center gap-2.5 bg-slate-950/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700/80 shadow-md text-xs text-slate-200 font-medium pointer-events-auto">
          <div className="flex items-center gap-1.5 text-indigo-300 font-bold">
            <Compass className="w-3.5 h-3.5 text-indigo-400" />
            <span>UTM {locationAnalysis.utmZone}{locationAnalysis.hemisphere}</span>
          </div>
          <span className="text-slate-600">|</span>
          <div className="font-mono text-emerald-400 font-bold flex items-center gap-2">
            <span>X: {Math.round(locationAnalysis.utmEasting).toLocaleString('es-ES')} m</span>
            <span className="text-slate-500">•</span>
            <span>Y: {Math.round(locationAnalysis.utmNorthing).toLocaleString('es-ES')} m</span>
          </div>
          <span className="text-slate-600">|</span>
          <span className="text-[11px] text-slate-400 font-mono">Zoom {currentZoom}x</span>
        </div>

        {/* Floating Quick Action Map Controls (Bottom-Right) */}
        <div className="absolute bottom-4 right-4 z-[1000] flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => handleCenterOnPoint()}
            className="p-2.5 bg-slate-900/90 hover:bg-slate-800 text-white rounded-xl shadow-lg border border-slate-700 backdrop-blur-xs transition-colors cursor-pointer group"
            title="Centrar mapa en el punto UTM seleccionado"
          >
            <Crosshair className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            className="p-2.5 bg-slate-900/90 hover:bg-slate-800 text-white rounded-xl shadow-lg border border-slate-700 backdrop-blur-xs transition-colors cursor-pointer"
            title="Acercar (Zoom In)"
          >
            <ZoomIn className="w-4 h-4 text-slate-200" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="p-2.5 bg-slate-900/90 hover:bg-slate-800 text-white rounded-xl shadow-lg border border-slate-700 backdrop-blur-xs transition-colors cursor-pointer"
            title="Alejar (Zoom Out)"
          >
            <ZoomOut className="w-4 h-4 text-slate-200" />
          </button>
        </div>

        {/* Bottom-Left Quick Zoom Shortcuts (Cadastral / Regional / Macro) */}
        <div className="absolute bottom-4 left-4 z-[1000] hidden md:flex items-center gap-1.5 bg-slate-950/85 backdrop-blur-md p-1 rounded-xl border border-slate-700/80 shadow-md text-xs">
          <button
            type="button"
            onClick={() => handleCenterOnPoint(5)}
            className="px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg font-semibold transition-colors cursor-pointer"
            title="Vista regional amplia"
          >
            Regional (5x)
          </button>
          <button
            type="button"
            onClick={() => handleCenterOnPoint(12)}
            className="px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg font-semibold transition-colors cursor-pointer"
            title="Vista urbana o predial"
          >
            Urbano (12x)
          </button>
          <button
            type="button"
            onClick={() => handleCenterOnPoint(17)}
            className="px-2.5 py-1 text-emerald-400 hover:text-emerald-300 hover:bg-slate-800 rounded-lg font-bold transition-colors cursor-pointer"
            title="Vista de máximo detalle satelital"
          >
            Alta Resolución (17x)
          </button>
        </div>
      </div>

      {/* Geodetic Telemetry Dashboard with Complete UTM Projection Coordinates */}
      <div className="p-4 sm:p-5 bg-slate-950 text-slate-100 border-t border-slate-800 font-mono space-y-3.5">
        {/* Banner with Full UTM String and One-Click Copy */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 bg-slate-900/90 rounded-xl border border-indigo-500/30">
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-[10px] font-bold uppercase tracking-wider font-sans">
              Posición UTM (WGS 84 / Transversa de Mercator)
            </span>
            <span className="text-emerald-400 font-bold text-xs sm:text-sm">
              {locationAnalysis.utmGridString}
            </span>
          </div>

          <button
            id="btn-copy-utm-full"
            type="button"
            onClick={() =>
              handleCopyText(
                `UTM Zona ${locationAnalysis.utmZone}${locationAnalysis.hemisphere} X: ${locationAnalysis.utmEasting.toFixed(2)} m E, Y: ${locationAnalysis.utmNorthing.toFixed(2)} m N (WGS 84)`,
                'full'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg border border-slate-700 transition-colors shadow-2xs cursor-pointer shrink-0 font-sans"
            title="Copiar coordenadas UTM al portapapeles"
          >
            {copiedUtmFull ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">¡Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copiar Coordenadas UTM</span>
              </>
            )}
          </button>
        </div>

        {/* 6-Metric Geodetic Grid with Prominent UTM Easting and Northing */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {/* Card 1: UTM Easting X */}
          <div className="bg-slate-900/90 p-3 rounded-xl border border-emerald-500/30 flex flex-col justify-between group hover:border-emerald-500/60 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-emerald-400 font-sans font-bold uppercase tracking-wider">
                UTM Este (X)
              </span>
              <button
                type="button"
                onClick={() => handleCopyText(locationAnalysis.utmEasting.toFixed(2), 'x')}
                className="text-slate-400 hover:text-emerald-400 transition-colors p-0.5"
                title="Copiar coordenada X"
              >
                {copiedX ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            <div className="font-black text-emerald-400 text-base mt-1 tracking-tight truncate">
              {locationAnalysis.utmFormattedX}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
              <span>Falso Este (E₀)</span>
              <span className="text-slate-300 font-semibold">500.000 m</span>
            </div>
          </div>

          {/* Card 2: UTM Northing Y */}
          <div className="bg-slate-900/90 p-3 rounded-xl border border-emerald-500/30 flex flex-col justify-between group hover:border-emerald-500/60 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-emerald-400 font-sans font-bold uppercase tracking-wider">
                UTM Norte (Y)
              </span>
              <button
                type="button"
                onClick={() => handleCopyText(locationAnalysis.utmNorthing.toFixed(2), 'y')}
                className="text-slate-400 hover:text-emerald-400 transition-colors p-0.5"
                title="Copiar coordenada Y"
              >
                {copiedY ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            <div className="font-black text-emerald-400 text-base mt-1 tracking-tight truncate">
              {locationAnalysis.utmFormattedY}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
              <span>Falso Norte (N₀)</span>
              <span className="text-slate-300 font-semibold">
                {locationAnalysis.hemisphere === 'N' ? '0 m' : '10.000.000 m'}
              </span>
            </div>
          </div>

          {/* Card 3: UTM Zone & Hemisphere */}
          <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
            <span className="text-[10px] text-slate-400 font-sans font-bold uppercase tracking-wider">
              Huso UTM (1..60)
            </span>
            <div className="font-bold text-indigo-300 text-sm mt-1">
              Zona {locationAnalysis.utmZone} {locationAnalysis.hemisphere}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Hemisferio {locationAnalysis.hemisphere === 'N' ? 'Boreal (N)' : 'Austral (S)'}
            </div>
          </div>

          {/* Card 4: Central Meridian & Delta */}
          <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
            <span className="text-[10px] text-slate-400 font-sans font-bold uppercase tracking-wider">
              Meridiano Central
            </span>
            <div className="font-bold text-indigo-300 text-sm mt-1">
              {locationAnalysis.utmCentralMeridian}°
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Δλ = {locationAnalysis.deltaMeridian.toFixed(2)}° del eje
            </div>
          </div>

          {/* Card 5: Geographic Lat/Lng */}
          <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
            <span className="text-[10px] text-slate-400 font-sans font-bold uppercase tracking-wider">
              Geográficas (WGS 84)
            </span>
            <div className="font-bold text-slate-200 text-xs mt-1 truncate">
              {locationAnalysis.lat.toFixed(6)}°, {locationAnalysis.lng.toFixed(6)}°
            </div>
            <div className="text-[9px] text-slate-400 mt-1 truncate">
              {locationAnalysis.latDMS}
            </div>
          </div>

          {/* Card 6: Scale Factor & Jurisdiction */}
          <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 flex flex-col justify-between">
            <span className="text-[10px] text-slate-400 font-sans font-bold uppercase tracking-wider">
              Factor Escala (k)
            </span>
            <div className="font-bold text-amber-400 text-sm mt-1">
              k = {locationAnalysis.estimatedScaleFactor.toFixed(5)}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 truncate">
              {locationAnalysis.countryName || 'Internacional'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
