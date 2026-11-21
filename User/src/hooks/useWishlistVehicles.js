import { useEffect, useState } from 'react';
import { vehicleService } from '../services/vehicleService';

export function useWishlistVehicles(wishlist) {
  const [savedVehicleData, setSavedVehicleData] = useState({ key: '', vehicles: [], hasError: false });
  const wishlistKey = wishlist.map(({ id }) => id).join('|');

  useEffect(() => {
    if (!wishlistKey) return undefined;

    let cancelled = false;
    Promise.allSettled(wishlist.map(({ id }) => vehicleService.getVehicleById(id))).then((results) => {
      if (cancelled) return;
      const vehicles = results.flatMap((result) => {
        if (result.status === 'fulfilled') return [result.value.vehicle];
        console.warn('Unable to load saved vehicle details:', result.reason);
        return [];
      });
      setSavedVehicleData({ key: wishlistKey, vehicles, hasError: vehicles.length !== results.length });
    });

    return () => { cancelled = true; };
  }, [wishlist, wishlistKey]);

  return {
    loading: wishlist.length > 0 && savedVehicleData.key !== wishlistKey,
    savedVehicles: savedVehicleData.key === wishlistKey ? savedVehicleData.vehicles : [],
    loadError: savedVehicleData.key === wishlistKey && savedVehicleData.hasError,
  };
}
