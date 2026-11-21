import { useEffect, useMemo, useState } from 'react';
import { vehicleService } from '../services/vehicleService';

const HOME_FLEET_LIMIT = 12;

function matchesCategory(vehicle, category) {
  if (category === 'all') return true;

  const normalizedCategory = category.toLowerCase();
  return [vehicle.category, vehicle.type, vehicle.fuel].some(
    (value) => value?.toLowerCase() === normalizedCategory,
  );
}

export function useHomeVehicles(selectedCategory) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadVehicles() {
      try {
        setLoading(true);
        const data = await vehicleService.getVehicles();
        setVehicles(data.vehicles);
      } catch (error) {
        console.error('Error loading vehicles on home page:', error);
      } finally {
        setLoading(false);
      }
    }

    loadVehicles();
  }, []);

  const featuredVehicles = useMemo(
    () => vehicles.filter((vehicle) => matchesCategory(vehicle, selectedCategory)).slice(0, HOME_FLEET_LIMIT),
    [selectedCategory, vehicles],
  );

  return { vehicles, featuredVehicles, loading };
}
