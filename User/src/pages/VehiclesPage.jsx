import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { vehicleService } from '../services/vehicleService';
import VehicleCard from '../components/vehicle/VehicleCard';
import TripDateTimePicker from '../components/common/TripDateTimePicker';
import { VehicleCardSkeleton } from '../components/common/SkeletonCard';
import { useToast } from '../context/ToastContext';
import { friendlyError } from '../utils/errorMessages';
import { formatLocalTripTime, readTripDates } from '../utils/tripDates';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Car,
  MapPin,
  Navigation,
  X,
  Sparkles,
  Zap,
  ChevronDown,
  ArrowUpDown,
  Check
} from 'lucide-react';

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const CATEGORY_TABS = [
  { id: 'all', label: 'All Rides', icon: Sparkles },
  { id: 'scooty', label: 'Scooty', icon: null },
  { id: 'bike', label: 'Bikes', icon: null },
  { id: 'car', label: 'Cars', icon: Car },
  { id: 'ev', label: 'Electric EV', icon: Zap },
];

const CAR_CATEGORIES = ['hatchback', 'sedan', 'suv', 'luxury', 'car'];

const PRICE_PRESETS = [
  { label: 'Any', min: '', max: '' },
  { label: 'Under ₹100/hr', min: '', max: '100' },
  { label: '₹100 - ₹300', min: '100', max: '300' },
  { label: '₹300 - ₹800', min: '300', max: '800' },
  { label: '₹800+', min: '800', max: '' },
];

export default function VehiclesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const trip = readTripDates(searchParams);
  const tripQuery = trip ? `?${new URLSearchParams(trip)}` : '';
  const [pickup, setPickup] = useState(trip?.start ?? '');
  const [dropoff, setDropoff] = useState(trip?.end ?? '');
  const [dateError, setDateError] = useState('');
  const currentLocalTime = formatLocalTripTime(new Date());
  const earliestDropoff = pickup ? formatLocalTripTime(new Date(new Date(pickup).getTime() + 60_000)) : currentLocalTime;
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [city, setCity] = useState(searchParams.get('city') || 'all');
  const [fuel, setFuel] = useState(searchParams.get('fuel') || 'all');
  const [transmission, setTransmission] = useState('all');
  const [seats, setSeats] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('popular');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Geolocation / Near Me state
  const [locating, setLocating] = useState(false);
  const [isNearbyActive, setIsNearbyActive] = useState(false);
  const [userCoords, setUserCoords] = useState(null);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { timeout: 8000 }
    );
  }, []);

  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
  }, [searchParams]);

  const saveTripDates = (event) => {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    next.set('start', pickup);
    next.set('end', dropoff);
    if (!readTripDates(next) || pickup < formatLocalTripTime(new Date())) {
      setDateError('Choose a future pickup and a drop-off after pickup.');
      return;
    }
    setDateError('');
    setSearchParams(next, { replace: true });
  };

  const clearTripDates = () => {
    setPickup('');
    setDropoff('');
    setDateError('');
    const next = new URLSearchParams(searchParams);
    next.delete('start');
    next.delete('end');
    setSearchParams(next, { replace: true });
  };

  // Lock body scroll when mobile filter sheet is open
  useEffect(() => {
    if (mobileFiltersOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileFiltersOpen]);

  const activeFilterCount = (category !== 'all' ? 1 : 0) +
    (fuel !== 'all' ? 1 : 0) +
    (transmission !== 'all' ? 1 : 0) +
    (seats !== 'all' ? 1 : 0) +
    (city !== 'all' ? 1 : 0) +
    (minPrice !== '' || maxPrice !== '' ? 1 : 0) +
    (isNearbyActive ? 1 : 0);

  const { showToast } = useToast();

  const apiCategory = category === 'bike' ? 'MOTORBIKE' : category === 'ev' || category === 'all' ? undefined : category.toUpperCase();
  const apiFuel = fuel !== 'all' ? fuel.toUpperCase() : category === 'ev' ? 'EV' : undefined;

  const fetchFleet = async () => {
    try {
      setLoading(true);
      const res = await vehicleService.getVehicles({
        city: !isNearbyActive && city !== 'all' ? city : undefined,
        category: apiCategory,
        fuelType: apiFuel,
        minPrice: minPrice !== '' ? minPrice : undefined,
        maxPrice: maxPrice !== '' ? maxPrice : undefined,
        sortBy: sortBy !== 'popular' ? sortBy : undefined,
      });
      setVehicles(res.vehicles || []);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isNearbyActive) {
      fetchFleet();
    }
  }, [category, city, fuel, minPrice, maxPrice, sortBy, isNearbyActive]);

  useEffect(() => {
    if (isNearbyActive) setIsNearbyActive(false);
  }, [city, category, fuel, minPrice, maxPrice]);

  const handleLocateNearMe = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await vehicleService.getNearbyVehicles({
            lat: latitude,
            lng: longitude,
            radiusKm: 25,
            category: category === 'car' ? undefined : apiCategory,
            fuelType: apiFuel,
            minPrice: minPrice !== '' ? minPrice : undefined,
            maxPrice: maxPrice !== '' ? maxPrice : undefined,
            sortBy: sortBy !== 'popular' ? sortBy : 'distance',
          });
          
          if (res.vehicles && res.vehicles.length > 0) {
            setVehicles(res.vehicles);
            setIsNearbyActive(true);
            showToast(`Found ${res.vehicles.length} vehicles near you!`, 'success');
          } else {
            showToast('No vehicles found within 25km of your location', 'info');
            setIsNearbyActive(false);
          }
        } catch (err) {
          showToast('Unable to fetch nearby vehicles: ' + err.message, 'error');
          setIsNearbyActive(false);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        showToast('Location permission denied or unavailable.', 'warning');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleResetFilters = () => {
    setPickup('');
    setDropoff('');
    setDateError('');
    setSearchQuery('');
    setCategory('all');
    setCity('all');
    setFuel('all');
    setTransmission('all');
    setSeats('all');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('popular');
    setIsNearbyActive(false);
    setSearchParams({});
    fetchFleet();
  };

  // Dynamic list of available cities from fleet listings + major hubs
  const availableCities = useMemo(() => {
    const set = new Set(['Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Goa', 'Hyderabad', 'Jaipur', 'Ahmedabad', 'Chennai', 'Kolkata', 'Chandigarh', 'Noida', 'Gurgaon']);
    vehicles.forEach((v) => {
      if (v.city && v.city.trim()) {
        set.add(v.city.trim());
      }
    });
    return Array.from(set).sort();
  }, [vehicles]);

  // Filter & sort logic
  const filteredVehicles = useMemo(() => {
    return vehicles
      .map((v) => {
        if (!v.distanceKm && userCoords && v.latitude && v.longitude) {
          const d = haversineKm(userCoords.lat, userCoords.lng, Number(v.latitude), Number(v.longitude));
          return { ...v, distanceKm: d.toFixed(1) };
        }
        return v;
      })
      .filter((v) => {
        if (v.status && v.status !== 'AVAILABLE') return false;
        if (v.isAvailable === false) return false;

        // Query text match
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matches =
            v.name?.toLowerCase().includes(q) ||
            v.make?.toLowerCase().includes(q) ||
            v.model?.toLowerCase().includes(q) ||
            v.category?.toLowerCase().includes(q) ||
            v.fuel?.toLowerCase().includes(q) ||
            v.city?.toLowerCase().includes(q) ||
            v.area?.toLowerCase().includes(q);
          if (!matches) return false;
        }

        // City filter
        if (city !== 'all') {
          if (v.city?.toLowerCase() !== city.toLowerCase()) {
            return false;
          }
        }

        // Category filter
        if (category !== 'all') {
          const vehicleCategory = (v.category || v.type || '').toLowerCase();
          if (category === 'car') {
            if (!CAR_CATEGORIES.includes(vehicleCategory)) return false;
          } else if (category === 'bike') {
            if (!['motorbike', 'bike'].includes(vehicleCategory)) return false;
          } else if (category === 'ev') {
            if (v.fuel?.toLowerCase() !== 'ev') return false;
          } else if (vehicleCategory !== category) {
            return false;
          }
        }

        // Fuel filter
        if (fuel !== 'all') {
          if (v.fuel?.toLowerCase() !== fuel.toLowerCase()) {
            return false;
          }
        }

        // Transmission filter
        if (transmission !== 'all') {
          if (v.transmission?.toLowerCase() !== transmission.toLowerCase()) {
            return false;
          }
        }

        // Seats filter
        if (seats !== 'all') {
          if (Number(v.seats) !== Number(seats)) {
            return false;
          }
        }

        const hourlyPrice = Number(v.price || 0);
        if (minPrice !== '' && hourlyPrice < Number(minPrice)) return false;
        if (maxPrice !== '' && hourlyPrice > Number(maxPrice)) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'distance' || isNearbyActive) {
          if (a.distanceKm && b.distanceKm) return Number(a.distanceKm) - Number(b.distanceKm);
        }
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        return 0;
      });
  }, [vehicles, searchQuery, category, city, fuel, transmission, seats, minPrice, maxPrice, sortBy, userCoords, isNearbyActive]);

  return (
    <div className="vehicles-page-container">
      {/* Page Title & Search Header */}
      <section className="vehicles-hero-header">
        <div className="section-inner">
          <div className="vehicles-hero-titles">
            <div className="vehicles-hero-copy">
              <span className="hero-eyebrow">EXPLORE THE FLEET</span>
              <h1 className="vehicles-page-title">Find Your Perfect Ride</h1>
              <p className="vehicles-page-desc">
                Browse verified self-drive cars, bikes &amp; scooters with transparent hourly pricing.
              </p>
            </div>
            <img className="vehicles-hero-art" src="/countrydrive-art/fleet.webp" alt="" decoding="async" />
          </div>

          {/* Unified Modern Search & Location Panel */}
          <div className="vehicles-search-panel">
            <div className="search-input-box">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Search car, bike, scooter, or model..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="search-clear-btn"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="search-controls-row">
              <div className="city-select-box">
                <MapPin size={15} className="city-pin-icon" />
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setIsNearbyActive(false);
                  }}
                  aria-label="Select location city"
                >
                  <option value="all">All Cities</option>
                  {availableCities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="city-select-chevron" />
              </div>

              <button
                type="button"
                className={`nearby-gps-btn ${isNearbyActive ? 'active' : ''}`}
                onClick={handleLocateNearMe}
                disabled={locating}
                title="Find vehicles closest to your current GPS position"
              >
                <Navigation size={14} className={locating ? 'spin-anim' : ''} />
                <span>{locating ? 'Locating...' : isNearbyActive ? 'Near Me (Active)' : 'Near Me'}</span>
              </button>
            </div>
          </div>
          <form className="cd-trip-date-form" onSubmit={saveTripDates} noValidate>
            <div className="cd-trip-date-slots">
              <div><span className="cd-trip-group-label">Pickup</span>
                <TripDateTimePicker label="Pickup" value={pickup} minDateTime={currentLocalTime}
                  onChange={(value) => { setPickup(value); setDateError(''); }} />
              </div>
              <div><span className="cd-trip-group-label">Drop-off</span>
                <TripDateTimePicker label="Drop-off" value={dropoff} minDateTime={earliestDropoff}
                  onChange={(value) => { setDropoff(value); setDateError(''); }} />
              </div>
            </div>
            <div className="cd-trip-date-actions">
              <button type="submit" className="btn-app"><span>Use these times</span></button>
              {trip && <button type="button" onClick={clearTripDates}>Clear dates</button>}
            </div>
            {dateError && <p role="alert" className="cd-trip-date-error">{dateError}</p>}
            {trip && <p role="status">Times saved for booking. These results are not filtered by live availability.</p>}
          </form>
        </div>
      </section>

      {/* Horizontal Quick Category Tabs (Instant 1-Tap Filter) */}
      <div className="quick-categories-bar">
        <div className="section-inner">
          <div className="quick-categories-scroll">
            {CATEGORY_TABS.map((cat) => {
              const Icon = cat.icon;
              const isActive = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`quick-category-pill ${isActive ? 'active' : ''}`}
                  onClick={() => setCategory(cat.id)}
                >
                  {Icon && <Icon size={14} />}
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Filter & Catalog Section */}
      <div className="section-inner vehicles-layout-grid">
        {/* Mobile Filter Toggle Button Bar */}
        <div className="mobile-filter-bar">
          <button
            type="button"
            className={`mobile-filter-toggle-btn ${activeFilterCount > 0 ? 'has-active' : ''}`}
            onClick={() => setMobileFiltersOpen(true)}
            aria-label="Open filter options"
          >
            <SlidersHorizontal size={16} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="mobile-filter-badge">{activeFilterCount}</span>
            )}
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              className="mobile-filter-reset-chip"
              onClick={handleResetFilters}
              aria-label="Reset all filters"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Active Filter Removable Pills Strip */}
        {activeFilterCount > 0 && (
          <div className="active-filters-strip">
            <span className="active-label">Active:</span>
            <div className="active-pills-list">
              {category !== 'all' && (
                <span className="active-filter-pill">
                  Type: {category}
                  <button type="button" onClick={() => setCategory('all')} aria-label="Clear category filter">
                    <X size={12} />
                  </button>
                </span>
              )}
              {city !== 'all' && (
                <span className="active-filter-pill">
                  City: {city}
                  <button type="button" onClick={() => setCity('all')} aria-label="Clear city filter">
                    <X size={12} />
                  </button>
                </span>
              )}
              {fuel !== 'all' && (
                <span className="active-filter-pill">
                  Fuel: {fuel}
                  <button type="button" onClick={() => setFuel('all')} aria-label="Clear fuel filter">
                    <X size={12} />
                  </button>
                </span>
              )}
              {transmission !== 'all' && (
                <span className="active-filter-pill">
                  Trans: {transmission}
                  <button type="button" onClick={() => setTransmission('all')} aria-label="Clear transmission filter">
                    <X size={12} />
                  </button>
                </span>
              )}
              {seats !== 'all' && (
                <span className="active-filter-pill">
                  {seats} Seats
                  <button type="button" onClick={() => setSeats('all')} aria-label="Clear seats filter">
                    <X size={12} />
                  </button>
                </span>
              )}
              {(minPrice !== '' || maxPrice !== '') && (
                <span className="active-filter-pill">
                  ₹{minPrice || 0} - ₹{maxPrice || '∞'}
                  <button type="button" onClick={() => { setMinPrice(''); setMaxPrice(''); }} aria-label="Clear price filter">
                    <X size={12} />
                  </button>
                </span>
              )}
              {isNearbyActive && (
                <span className="active-filter-pill active-pill-gps">
                  Near Me
                  <button type="button" onClick={() => setIsNearbyActive(false)} aria-label="Disable GPS near me filter">
                    <X size={12} />
                  </button>
                </span>
              )}
              <button type="button" className="active-clear-all-btn" onClick={handleResetFilters}>
                <RotateCcw size={11} /> Clear All
              </button>
            </div>
          </div>
        )}

        {/* Left Filter Sidebar (Desktop View) */}
        <aside className="filters-sidebar">
          <div className="filters-sidebar-header">
            <h3><SlidersHorizontal size={18} /> Filters {activeFilterCount > 0 && <span className="sidebar-filter-badge">({activeFilterCount})</span>}</h3>
            {activeFilterCount > 0 && (
              <button className="reset-btn" onClick={handleResetFilters}>
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div className="filter-group">
            <label className="filter-label">Vehicle Type</label>
            <div className="filter-options-stack">
              {[
                { id: 'all', label: 'All Vehicles' },
                { id: 'scooty', label: 'Scooty / Scooter' },
                { id: 'bike', label: 'Motorcycles / Bikes' },
                { id: 'car', label: 'Cars & SUVs' },
                { id: 'ev', label: 'Electric Vehicles (EV)' },
              ].map((c) => (
                <label key={c.id} className="radio-option">
                  <input
                    type="radio"
                    name="category"
                    checked={category === c.id}
                    onChange={() => setCategory(c.id)}
                  />
                  <span>{c.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Fuel Filter */}
          <div className="filter-group">
            <label className="filter-label">Fuel / Energy</label>
            <div className="filter-chips-grid">
              {['all', 'Petrol', 'Diesel', 'EV', 'Hybrid'].map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`filter-chip ${fuel === f.toLowerCase() ? 'active' : ''}`}
                  onClick={() => setFuel(f.toLowerCase())}
                >
                  {f === 'all' ? 'Any Fuel' : f}
                </button>
              ))}
            </div>
          </div>

          {/* Transmission */}
          <div className="filter-group">
            <label className="filter-label">Transmission</label>
            <div className="filter-chips-grid">
              {['all', 'Automatic', 'Manual'].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`filter-chip ${transmission === t.toLowerCase() ? 'active' : ''}`}
                  onClick={() => setTransmission(t.toLowerCase())}
                >
                  {t === 'all' ? 'All' : t}
                </button>
              ))}
            </div>
          </div>

          {/* Seating */}
          <div className="filter-group">
            <label className="filter-label">Seating Capacity</label>
            <div className="filter-chips-grid">
              {['all', '2', '5', '7'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`filter-chip ${seats === s ? 'active' : ''}`}
                  onClick={() => setSeats(s)}
                >
                  {s === 'all' ? 'Any' : `${s} Seats`}
                </button>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div className="filter-group">
            <label className="filter-label">Hourly Price Range (₹/hr)</label>
            <div className="filter-price-inputs-grid">
              <label>
                <span>Min ₹</span>
                <input
                  type="number"
                  min="0"
                  value={minPrice}
                  onChange={(event) => setMinPrice(event.target.value)}
                  placeholder="0"
                  aria-label="Minimum hourly price"
                />
              </label>
              <label>
                <span>Max ₹</span>
                <input
                  type="number"
                  min={minPrice || 0}
                  value={maxPrice}
                  onChange={(event) => setMaxPrice(event.target.value)}
                  placeholder="Any"
                  aria-label="Maximum hourly price"
                />
              </label>
            </div>
          </div>
        </aside>

        {/* Results Area */}
        <main className="vehicles-results-area">
          <div className="results-top-bar">
            <div className="results-count-text">
              <strong>{filteredVehicles.length}</strong> {filteredVehicles.length === 1 ? 'vehicle' : 'vehicles'}
              {city !== 'all' && <span> in <strong>{city}</strong></span>}
            </div>

            <div className="sort-dropdown-wrap">
              <label htmlFor="vehicle-sort">Sort by</label>
              <select id="vehicle-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="popular">Recommended</option>
                {(userCoords || isNearbyActive) && (
                  <option value="distance">Nearest to Me (GPS Distance)</option>
                )}
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="vehicles-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <VehicleCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className="empty-results-box">
              <h3>No vehicles match your selected filters</h3>
              <p>Try resetting filters or searching a different category/city.</p>
              <button className="btn-app" onClick={handleResetFilters} style={{ margin: '16px auto 0' }}>
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="vehicles-grid">
              {filteredVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  tripQuery={tripQuery}
                  onBookNow={(v) => navigate(`/booking/${v.id}${tripQuery}`)}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Modern Mobile Filter Drawer / Bottom Sheet Modal */}
      {mobileFiltersOpen && (
        <div className="mobile-filter-modal-backdrop" onClick={() => setMobileFiltersOpen(false)}>
          <div className="mobile-filter-drawer-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            
            <div className="sheet-header">
              <div className="sheet-title-group">
                <h3>Filters</h3>
                {activeFilterCount > 0 && (
                  <span className="sheet-active-badge">{activeFilterCount} Active</span>
                )}
              </div>
              <div className="sheet-header-actions">
                {activeFilterCount > 0 && (
                  <button type="button" className="sheet-reset-btn" onClick={handleResetFilters}>
                    <RotateCcw size={12} /> Reset
                  </button>
                )}
                <button
                  type="button"
                  className="sheet-close-btn"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="sheet-content-scroll">
              {/* Category */}
              <div className="sheet-filter-group">
                <label className="sheet-filter-label">Vehicle Type</label>
                <div className="sheet-chips-grid">
                  {CATEGORY_TABS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`sheet-chip ${category === c.id ? 'active' : ''}`}
                      onClick={() => setCategory(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fuel */}
              <div className="sheet-filter-group">
                <label className="sheet-filter-label">Fuel / Energy</label>
                <div className="sheet-chips-grid">
                  {['all', 'Petrol', 'Diesel', 'EV', 'Hybrid'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={`sheet-chip ${fuel === f.toLowerCase() ? 'active' : ''}`}
                      onClick={() => setFuel(f.toLowerCase())}
                    >
                      {f === 'all' ? 'Any Fuel' : f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transmission */}
              <div className="sheet-filter-group">
                <label className="sheet-filter-label">Transmission</label>
                <div className="sheet-chips-grid">
                  {['all', 'Automatic', 'Manual'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`sheet-chip ${transmission === t.toLowerCase() ? 'active' : ''}`}
                      onClick={() => setTransmission(t.toLowerCase())}
                    >
                      {t === 'all' ? 'All' : t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Seating */}
              <div className="sheet-filter-group">
                <label className="sheet-filter-label">Seating Capacity</label>
                <div className="sheet-chips-grid">
                  {['all', '2', '5', '7'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`sheet-chip ${seats === s ? 'active' : ''}`}
                      onClick={() => setSeats(s)}
                    >
                      {s === 'all' ? 'Any' : `${s} Seats`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="sheet-filter-group">
                <label className="sheet-filter-label">Hourly Price Range (₹/hr)</label>
                <div className="sheet-chips-grid" style={{ marginBottom: 10 }}>
                  {PRICE_PRESETS.map((p) => {
                    const isSelected = minPrice === p.min && maxPrice === p.max;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        className={`sheet-chip ${isSelected ? 'active' : ''}`}
                        onClick={() => { setMinPrice(p.min); setMaxPrice(p.max); }}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <div className="sheet-price-inputs-row">
                  <div className="sheet-price-input-box">
                    <span>Min ₹</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                    />
                  </div>
                  <div className="sheet-price-input-box">
                    <span>Max ₹</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="Any"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* City Location */}
              <div className="sheet-filter-group">
                <label className="sheet-filter-label">City / Hub</label>
                <div className="sheet-city-select-box">
                  <MapPin size={16} color="#FF7A00" />
                  <select
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      setIsNearbyActive(false);
                    }}
                  >
                    <option value="all">All Cities</option>
                    {availableCities.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="chevron" />
                </div>
              </div>
            </div>

            <div className="sheet-footer">
              <button
                type="button"
                className="sheet-apply-btn"
                onClick={() => setMobileFiltersOpen(false)}
              >
                View {filteredVehicles.length} {filteredVehicles.length === 1 ? 'Available Ride' : 'Available Rides'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
