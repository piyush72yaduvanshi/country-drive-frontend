import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, Search, ExternalLink, Loader2, CheckCircle2, Crosshair } from 'lucide-react';
import { searchAddressOSM, reverseGeocodeOSM } from '../../data/indianLocations';

export default function LocationMapPicker({
  latitude,
  longitude,
  onCoordinatesChange,
  onAddressDetected,
  initialAddress = '',
}) {
  const [lat, setLat] = useState(latitude !== '' && latitude != null ? Number(latitude) : 20.5937);
  const [lng, setLng] = useState(longitude !== '' && longitude != null ? Number(longitude) : 78.9629);
  const [hasCoordinates, setHasCoordinates] = useState(latitude !== '' && latitude != null && longitude !== '' && longitude != null);
  const [zoomOffset, setZoomOffset] = useState(0.02);
  const [searchQuery, setSearchQuery] = useState(initialAddress);
  const [searching, setSearching] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (latitude !== '' && latitude != null && longitude !== '' && longitude != null) {
      setLat(Number(latitude));
      setLng(Number(longitude));
      setHasCoordinates(true);
    } else {
      setHasCoordinates(false);
    }
  }, [latitude, longitude]);

  const updateCoordinates = (newLat, newLng, autoDetectInfo = true) => {
    const fixedLat = parseFloat(Number(newLat).toFixed(6));
    const fixedLng = parseFloat(Number(newLng).toFixed(6));
    setLat(fixedLat);
    setLng(fixedLng);
    setHasCoordinates(true);
    if (onCoordinatesChange) {
      onCoordinatesChange(fixedLat, fixedLng);
    }

    if (autoDetectInfo) {
      reverseGeocodeOSM(fixedLat, fixedLng).then((res) => {
        if (res && onAddressDetected) {
          onAddressDetected(res);
          setStatusMessage(`Located: ${res.area ? res.area + ', ' : ''}${res.city || ''}`);
          setTimeout(() => setStatusMessage(''), 4000);
        }
      });
    }
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setDetectingGps(true);
    setStatusMessage('Acquiring high-accuracy GPS coordinates...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetectingGps(false);
        const { latitude: gLat, longitude: gLng } = pos.coords;
        updateCoordinates(gLat, gLng, true);
        setStatusMessage('Current GPS coordinates captured successfully!');
        setTimeout(() => setStatusMessage(''), 4000);
      },
      (err) => {
        setDetectingGps(false);
        setStatusMessage('Could not fetch GPS location. Please check browser permissions.');
        setTimeout(() => setStatusMessage(''), 4000);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    try {
      const results = await searchAddressOSM(searchQuery);
      setSuggestions(results);
      if (results.length === 0) {
        setStatusMessage('No locations found for this query. Try a different city or landmark.');
      }
    } catch (error) {
      setSuggestions([]);
      setStatusMessage(error?.message || 'Location search failed. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSuggestion = (sugg) => {
    setSuggestions([]);
    setSearchQuery(sugg.displayName);
    updateCoordinates(sugg.lat, sugg.lng, false);
    if (onAddressDetected) {
      onAddressDetected({
        city: sugg.city,
        state: sugg.state,
        area: sugg.area,
        postcode: sugg.postcode,
        displayName: sugg.displayName,
        lat: sugg.lat,
        lng: sugg.lng,
      });
    }
    setStatusMessage(`Location set to: ${sugg.displayName.slice(0, 45)}...`);
    setTimeout(() => setStatusMessage(''), 4000);
  };

  // Nudge pin coordinates
  const handleNudge = (dLat, dLng) => {
    updateCoordinates(lat + dLat, lng + dLng, true);
  };

  const bbox = `${lng - zoomOffset * 1.5},${lat - zoomOffset},${lng + zoomOffset * 1.5},${lat + zoomOffset}`;
  const iframeSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik${hasCoordinates ? `&marker=${lat}%2C${lng}` : ''}`;

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <MapPin size={14} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-800 block">Interactive Pickup Map &amp; Geocoding</span>
            <span className="text-[10px] text-slate-500 block">Pinpoint the exact station where customer will collect this vehicle</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDetectGps}
          disabled={detectingGps}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition shadow-xs disabled:opacity-50 self-start sm:self-auto"
        >
          {detectingGps ? <Loader2 size={13} className="animate-spin" /> : <Navigation size={13} />}
          <span>{detectingGps ? 'Locating...' : 'Use My GPS Location'}</span>
        </button>
      </div>

      {/* Address Search Bar */}
      <div className="relative">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search area, landmark, metro station, airport (e.g. Malviya Nagar Jaipur)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-3.5 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition flex items-center gap-1 disabled:opacity-50"
          >
            {searching ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
            <span>Locate</span>
          </button>
        </form>

        {/* Suggestion Dropdown */}
        {suggestions.length > 0 && (
          <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto">
            {suggestions.map((sugg, i) => (
              <div
                key={i}
                onClick={() => handleSelectSuggestion(sugg)}
                className="p-2.5 text-xs hover:bg-indigo-50 cursor-pointer flex items-start gap-2 text-slate-700 transition"
              >
                <MapPin size={13} className="text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-900 text-[11px]">{sugg.city || sugg.area || 'Location Result'}</strong>
                  <span className="text-[10px] text-slate-500 line-clamp-1">{sugg.displayName}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {statusMessage && (
        <div className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
          <CheckCircle2 size={13} />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Map Embed Frame with Overlaid Pin */}
      <div className="relative rounded-xl border border-slate-300 overflow-hidden bg-slate-200" style={{ height: '220px' }}>
        <iframe
          title="OpenStreetMap Vehicle Location"
          width="100%"
          height="100%"
          frameBorder="0"
          scrolling="no"
          marginHeight="0"
          marginWidth="0"
          src={iframeSrc}
          className="w-full h-full"
          loading="lazy"
        />

        {/* Floating Pin Indicator overlay */}
        {hasCoordinates && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="relative -top-3 flex flex-col items-center animate-bounce">
              <div className="bg-rose-600 text-white p-1.5 rounded-full shadow-lg border-2 border-white">
                <MapPin size={18} fill="currentColor" />
              </div>
              <div className="w-2 h-1 bg-black/40 rounded-full blur-[1px] mt-0.5"></div>
            </div>
          </div>
        )}

        {/* Floating Map Zoom & Adjust Controls */}
        <div className="absolute right-2 top-2 z-10 flex flex-col gap-1 bg-white/95 backdrop-blur-sm rounded-lg p-1 border border-slate-200 shadow-sm">
          <button
            type="button"
            title="Zoom In"
            onClick={() => setZoomOffset((z) => Math.max(0.005, z * 0.6))}
            className="w-6 h-6 flex items-center justify-center text-xs font-bold text-slate-700 hover:bg-slate-100 rounded"
          >
            +
          </button>
          <button
            type="button"
            title="Zoom Out"
            onClick={() => setZoomOffset((z) => Math.min(0.1, z * 1.5))}
            className="w-6 h-6 flex items-center justify-center text-xs font-bold text-slate-700 hover:bg-slate-100 rounded"
          >
            −
          </button>
        </div>

        {/* Micro Direction Adjusters */}
        <div className="absolute left-2 bottom-2 z-10 flex items-center gap-1 bg-white/95 backdrop-blur-sm rounded-lg p-1 border border-slate-200 shadow-sm text-[10px] font-bold text-slate-600">
          <span className="px-1 text-[9px] text-slate-400">Adjust pin:</span>
          <button type="button" disabled={!hasCoordinates} onClick={() => handleNudge(0.001, 0)} className="px-1.5 py-0.5 hover:bg-slate-100 rounded disabled:opacity-40">↑ N</button>
          <button type="button" disabled={!hasCoordinates} onClick={() => handleNudge(-0.001, 0)} className="px-1.5 py-0.5 hover:bg-slate-100 rounded disabled:opacity-40">↓ S</button>
          <button type="button" disabled={!hasCoordinates} onClick={() => handleNudge(0, -0.001)} className="px-1.5 py-0.5 hover:bg-slate-100 rounded disabled:opacity-40">← W</button>
          <button type="button" disabled={!hasCoordinates} onClick={() => handleNudge(0, 0.001)} className="px-1.5 py-0.5 hover:bg-slate-100 rounded disabled:opacity-40">→ E</button>
        </div>
      </div>

      {/* Coordinate Readout & External Verification Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-[11px] text-slate-600">
        <div className="flex items-center gap-3">
          {hasCoordinates ? (
            <>
              <span className="font-mono bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-800">
                Latitude: <strong>{Number(lat).toFixed(6)}</strong>
              </span>
              <span className="font-mono bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-800">
                Longitude: <strong>{Number(lng).toFixed(6)}</strong>
              </span>
            </>
          ) : <span>Set the exact pickup point with GPS or search above.</span>}
        </div>

        <a
          href={`https://www.google.com/maps?q=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-semibold text-[11px]"
        >
          <span>Verify in Google Maps</span>
          <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
}
