import { apiClient } from './apiClient';

/**
 * Checks whether a vehicle is currently available for rental.
 * Returns false if the vehicle is booked, in active rental, maintenance, suspended, or inactive.
 */
export function isVehicleCurrentlyAvailable(v) {
  if (!v) return false;
  if (v.status && v.status !== 'AVAILABLE') return false;
  if (v.isAvailable === false) return false;
  if (v.deletedAt) return false;

  // Check active booking collisions if booking records are attached
  if (Array.isArray(v.bookings)) {
    const now = new Date();
    const hasActiveBooking = v.bookings.some((b) => {
      if (!['CONFIRMED', 'ACTIVE', 'PAYMENT_PENDING'].includes(b.status)) return false;
      const start = new Date(b.startAt);
      const end = new Date(b.endAt);
      return start <= now && end >= now;
    });
    if (hasActiveBooking) return false;
  }

  // Check active availability blocks if attached
  if (Array.isArray(v.availabilityBlocks)) {
    const now = new Date();
    const hasActiveBlock = v.availabilityBlocks.some((blk) => {
      if (blk.status !== 'ACTIVE') return false;
      const start = new Date(blk.startAt);
      const end = new Date(blk.endAt);
      return start <= now && end >= now;
    });
    if (hasActiveBlock) return false;
  }

  return true;
}

export const vehicleService = {
  /**
   * Fetch list of available vehicles strictly from backend /api/v1/vehicles.
   * Booked, active rental, and maintenance vehicles are filtered out so
   * other users do not see or attempt to book vehicles currently in use.
   */
  async getVehicles(filters = {}) {
    try {
      // Map frontend sortBy values to backend expected values
      let backendSortBy = filters.sortBy;
      if (filters.sortBy === 'price_asc') backendSortBy = 'price';
      if (filters.sortBy === 'price_desc') backendSortBy = 'priceDesc';
      
      const queryParams = {
        city: filters.city && filters.city !== 'all' ? filters.city : undefined,
        category: filters.category && filters.category !== 'all' ? filters.category : undefined,
        fuelType: filters.fuelType && filters.fuelType !== 'all' ? filters.fuelType : undefined,
        minPrice: filters.minPrice ? Number(filters.minPrice) : undefined,
        maxPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
        sortBy: backendSortBy && backendSortBy !== 'popular' ? backendSortBy : undefined,
      };
      
      const res = await apiClient.get('/vehicles', queryParams);
      const rawList = Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : [];
      const adaptedList = rawList.map(adaptBackendVehicle);
      const availableOnly = adaptedList.filter(isVehicleCurrentlyAvailable);

      return {
        vehicles: availableOnly,
        allVehicles: adaptedList,
        isLiveBackend: true,
      };
    } catch (err) {
      console.warn('Backend /vehicles request failed:', err.message);
      return {
        vehicles: [],
        allVehicles: [],
        isLiveBackend: false,
        error: err.message,
      };
    }
  },

  /**
   * Fetch single vehicle details by ID
   */
  async getVehicleById(id) {
    const res = await apiClient.get(`/vehicles/${id}`);
    if (res.data) {
      const vehicle = adaptBackendVehicle(res.data);
      return {
        vehicle,
        isLiveBackend: true,
      };
    }
    throw new Error('Vehicle not found');
  },


  /**
   * PostGIS Nearby Geolocation Vehicle Search
   * GET /api/v1/vehicles/nearby
   */
  async getNearbyVehicles(params = {}) {
    const lat = Number(params.lat);
    const lng = Number(params.lng);
    
    console.log('[VehicleService] getNearbyVehicles called with:', params);
    console.log('[VehicleService] Parsed coordinates:', { lat, lng });
    
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      console.warn('[VehicleService] Invalid coordinates, falling back to getVehicles');
      return this.getVehicles(params);
    }

    try {
      const now = new Date();
      const fourHoursAhead = new Date(now.getTime() + 4 * 60 * 60 * 1000);

      // Map frontend sortBy values to backend expected values
      let backendSortBy = params.sortBy || 'distance';
      if (params.sortBy === 'price_asc') backendSortBy = 'price';
      if (params.sortBy === 'price_desc') backendSortBy = 'priceDesc';

      const queryParams = {
        lat,
        lng,
        radiusKm: params.radiusKm || 10,
        category: params.category && params.category !== 'all' ? params.category : undefined,
        fuelType: params.fuelType && params.fuelType !== 'all' ? params.fuelType : undefined,
        minPrice: params.minPrice ? Number(params.minPrice) : undefined,
        maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
        sortBy: backendSortBy,
        startDate: params.startDate || now.toISOString(),
        endDate: params.endDate || fourHoursAhead.toISOString(),
      };
      
      console.log('[VehicleService] API query params:', queryParams);
      
      const res = await apiClient.get('/vehicles/nearby', queryParams);
      
      console.log('[VehicleService] API response:', res);
      
      let rawList = [];
      if (Array.isArray(res.data)) {
        rawList = res.data;
      } else if (res.data && Array.isArray(res.data.vehicles)) {
        rawList = res.data.vehicles;
      }

      if (rawList.length > 0) {
        const vehicles = rawList.map(adaptBackendVehicle).filter(isVehicleCurrentlyAvailable);
        console.log('[VehicleService] Available nearby vehicles:', vehicles.length);
        return {
          vehicles,
          isLiveBackend: true,
        };
      }
      
      console.warn('[VehicleService] Unexpected response format or empty, falling back');
      return this.getVehicles(params);
    } catch (err) {
      console.error('[VehicleService] Nearby search failed:', err);
      console.warn('Falling back to standard vehicle list');
      return this.getVehicles(params);
    }
  },
};

/**
 * Normalizes backend Prisma vehicle schema to frontend component format
 */
export function adaptBackendVehicle(bv) {
  const sortedMedia = sortVehicleMedia(bv.media);
  const rawMediaImg = getVehicleImage({ ...bv, media: sortedMedia });
  const mediaImg = normalizeMediaUrl(rawMediaImg);

  const categoryName = (bv.category || '').toLowerCase();

  const desc = bv.description || '';
  const hubMatch = desc.match(/\[Pickup Hub:\s*([^|\]]+)/i);
  const addrMatch = desc.match(/Address:\s*([^|\]]+)/i);
  const landmarkMatch = desc.match(/Landmark:\s*([^|\]]+)/i);
  const pinMatch = desc.match(/Pincode:\s*([^|\]]+)/i);

  const cleanDescription = desc.replace(/\[Pickup Hub:[^\]]*\]/g, '').trim();
  const areaName = bv.area || (hubMatch ? hubMatch[1].trim() : '');
  const streetAddr = bv.address || (addrMatch ? addrMatch[1].trim() : '');
  const landmarkText = landmarkMatch ? landmarkMatch[1].trim() : '';
  const postalCode = bv.postalCode || (pinMatch ? pinMatch[1].trim() : '');
  const cityName = bv.city || '';

  return {
    ...bv,
    id: bv.id,
    name: bv.variant ? `${bv.make} ${bv.model} ${bv.variant}` : `${bv.make} ${bv.model}`,
    make: bv.make,
    model: bv.model,
    variant: bv.variant || '',
    category: categoryName,
    type: bv.category || '',
    fuel: bv.fuelType || '',
    transmission: bv.transmission || '',
    seats: bv.seatingCapacity ?? null,
    price: Number(bv.hourlyRate),
    priceUnit: 'hour',
    dailyRate: bv.dailyRate == null ? null : Number(bv.dailyRate),
    includedKm: Number(bv.includedKm),
    extraKmRate: Number(bv.extraKmRate),
    extraHourRate: bv.extraHourRate == null ? null : Number(bv.extraHourRate),
    securityDeposit: Number(bv.securityDeposit),
    city: cityName,
    state: bv.state || '',
    area: areaName,
    address: streetAddr,
    landmark: landmarkText,
    postalCode: postalCode,
    pickupHub: bv.pickupHub || areaName || '',
    latitude: bv.latitude ? Number(bv.latitude) : null,
    longitude: bv.longitude ? Number(bv.longitude) : null,
    locations: bv.locations || [],
    description: cleanDescription || desc,
    image: mediaImg || null,
    availabilityType: bv.availabilityType,
    driverHourlyRate: bv.driverHourlyRate ?? null,
    driverMinimumHours: bv.driverMinimumHours ?? null,
    securityDepositWithDriver: bv.securityDepositWithDriver ?? null,
    allMedia: sortedMedia.map((m) => ({
      ...m,
      fileUrl: normalizeMediaUrl(m.fileUrl),
      thumbnailUrl: normalizeMediaUrl(m.thumbnailUrl),
    })),
    media: sortedMedia.map((m) => ({
      ...m,
      fileUrl: normalizeMediaUrl(m.fileUrl),
      thumbnailUrl: normalizeMediaUrl(m.thumbnailUrl),
    })),
    rating: bv.rating ? Number(bv.rating) : null,
    reviews: bv.reviewsCount || 0,
    status: bv.status || '',
    isAvailable: isVehicleCurrentlyAvailable(bv),
    bookings: bv.bookings || [],
    availabilityBlocks: bv.availabilityBlocks || [],
    distanceKm: bv.distanceKm ? Number(bv.distanceKm).toFixed(1) : bv.distance ? (Number(bv.distance) / 1000).toFixed(1) : null,
    features: bv.featureMappings?.map((fm) => fm.feature?.name).filter(Boolean) || [],
  };
}

export function getVehicleImage(vehicle) {
  if (!vehicle) return null;

  const rawMedia = vehicle.media?.length ? vehicle.media : (vehicle.allMedia || vehicle.images || vehicle.photos || []);
  const media = sortVehicleMedia(rawMedia);
  const primaryImage = media.find((item) =>
    (item.mediaType || item.type || 'IMAGE') === 'IMAGE' && (item.isPrimary || item.isCover)
  );
  const firstImage = media.find((item) =>
    (item.mediaType || item.type || 'IMAGE') === 'IMAGE'
  );
  const selectedMedia = primaryImage || firstImage || media[0];

  const rawUrl = selectedMedia?.fileUrl
    || selectedMedia?.url
    || selectedMedia?.imageUrl
    || selectedMedia?.secureUrl
    || selectedMedia?.thumbnailUrl
    || selectedMedia?.storageKey && normalizeMediaUrl(`/storage/${selectedMedia.storageKey}`)
    || vehicle.coverImageUrl
    || vehicle.coverImage
    || vehicle.imageUrl
    || vehicle.image
    || vehicle.thumbnailUrl
    || vehicle.photoUrl
    || null;

  return normalizeMediaUrl(rawUrl);
}

function sortVehicleMedia(media) {
  if (!Array.isArray(media)) return [];

  return [...media].sort((a, b) => {
    if (Boolean(a.isPrimary) !== Boolean(b.isPrimary)) {
      return a.isPrimary ? -1 : 1;
    }
    return (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER);
  });
}

export function normalizeMediaUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const raw = url.trim();
  if (!raw) return null;

  if (raw.startsWith('data:') || raw.startsWith('blob:')) return raw;

  const pageHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const pageProto = typeof window !== 'undefined' ? window.location.protocol : 'http:';

  // Relative API/static paths
  if (raw.startsWith('/')) {
    if (typeof window !== 'undefined' && raw.startsWith('/uploads')) {
      return `${window.location.origin}${raw}`;
    }
    return raw;
  }

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname;
    const isLocalMinio = (host === '127.0.0.1' || host === 'localhost' || host === 'host.docker.internal' || host === 'minio')
      && (parsed.port === '9000' || parsed.port === '9001' || parsed.pathname.includes('/rental-vehicle-assets/'));

    if (isLocalMinio) {
      // In web apps, return root-relative path '/rental-vehicle-assets/...'
      // This routes through Vite proxy (dev) or Backend / Nginx (prod)
      // seamlessly without CORS, port 9000 firewall blocks, or mobile localhost issues!
      return `${parsed.pathname}${parsed.search}`;
    }

    return parsed.toString();
  } catch {
    return raw;
  }
}

function filterMockVehicles(list, filters) {
  let result = [...list];
  if (filters.category && filters.category !== 'all') {
    result = result.filter(
      (v) =>
        v.category.toLowerCase() === filters.category.toLowerCase() ||
        v.type.toLowerCase() === filters.category.toLowerCase()
    );
  }
  if (filters.fuelType && filters.fuelType !== 'all') {
    result = result.filter(
      (v) => v.fuel.toLowerCase() === filters.fuelType.toLowerCase()
    );
  }
  if (filters.city && filters.city !== 'all') {
    result = result.filter((v) => !v.city || v.city.toLowerCase() === filters.city.toLowerCase());
  }
  return result;
}
