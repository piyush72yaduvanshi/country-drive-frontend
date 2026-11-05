import { apiClient } from './apiClient';

export const vehicleService = {
  /**
   * Fetch list of available vehicles strictly from backend /api/v1/vehicles
   */
  async getVehicles(filters = {}) {
    try {
      const res = await apiClient.get('/vehicles', filters);
      const rawList = Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : [];
      return {
        vehicles: rawList.map(adaptBackendVehicle),
        isLiveBackend: true,
      };
    } catch (err) {
      console.warn('Backend /vehicles request failed:', err.message);
      return {
        vehicles: [],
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
      return {
        vehicle: adaptBackendVehicle(res.data),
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
      const queryParams = {
        lat,
        lng,
        radiusKm: params.radiusKm || 10,
        category: params.category && params.category !== 'all' ? params.category : undefined,
        fuelType: params.fuelType && params.fuelType !== 'all' ? params.fuelType : undefined,
        sortBy: params.sortBy || 'distance',
      };
      
      console.log('[VehicleService] API query params:', queryParams);
      
      const res = await apiClient.get('/vehicles/nearby', queryParams);
      
      console.log('[VehicleService] API response:', res);
      
      if (Array.isArray(res.data)) {
        const vehicles = res.data.map(adaptBackendVehicle);
        console.log('[VehicleService] Mapped vehicles:', vehicles.length);
        return {
          vehicles,
          isLiveBackend: true,
        };
      }
      
      // Handle wrapped response format
      if (res.data && Array.isArray(res.data.vehicles)) {
        const vehicles = res.data.vehicles.map(adaptBackendVehicle);
        console.log('[VehicleService] Mapped vehicles from data.vehicles:', vehicles.length);
        return {
          vehicles,
          isLiveBackend: true,
        };
      }
      
      console.warn('[VehicleService] Unexpected response format, falling back');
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
function adaptBackendVehicle(bv) {
  const rawMediaImg = bv.media?.[0]?.fileUrl ||
    bv.media?.find((m) => m.type === 'IMAGE')?.fileUrl ||
    bv.media?.[0]?.url ||
    bv.coverImageUrl;

  const mediaImg = rawMediaImg ? rawMediaImg.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : rawMediaImg;

  const categoryName = (bv.category || 'CAR').toLowerCase();

  return {
    id: bv.id,
    name: bv.variant ? `${bv.make} ${bv.model} ${bv.variant}` : `${bv.make} ${bv.model}`,
    make: bv.make,
    model: bv.model,
    variant: bv.variant || '',
    category: categoryName,
    type: bv.category || 'CAR',
    fuel: bv.fuelType || 'Petrol',
    transmission: bv.transmission || 'Automatic',
    seats: bv.seatingCapacity || 5,
    price: Number(bv.hourlyRate) || 99,
    priceUnit: 'hour',
    dailyRate: Number(bv.dailyRate) || 999,
    includedKm: bv.includedKm || 100,
    extraKmRate: Number(bv.extraKmRate) || 12,
    extraHourRate: Number(bv.extraHourRate) || 150,
    securityDeposit: Number(bv.securityDeposit) || 3000,
    city: bv.city || 'Mumbai',
    state: bv.state || '',
    address: bv.address || '',
    latitude: bv.latitude || null,
    longitude: bv.longitude || null,
    description: bv.description || 'Clean, well-maintained self-drive rental vehicle.',
    image: mediaImg || '/uploads/cards/White Modern SUV Studio Render.png',
    allMedia: (bv.media || []).map((m) => ({
      ...m,
      fileUrl: m.fileUrl ? m.fileUrl.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000') : m.fileUrl,
    })),
    rating: bv.rating ? Number(bv.rating) : null,
    reviews: bv.reviewsCount || 0,
    status: bv.status,
    distanceKm: bv.distanceKm ? Number(bv.distanceKm).toFixed(1) : bv.distance ? (Number(bv.distance) / 1000).toFixed(1) : null,
    features: bv.featureMappings?.map((fm) => fm.feature?.name).filter(Boolean) || [
      'Helmet / Child Seat Available',
      'Free Fuel Package Available',
      '24/7 Roadside Assistance',
      'Comprehensive Insurance Included',
    ],
  };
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
