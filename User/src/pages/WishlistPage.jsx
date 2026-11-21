import React from 'react';
import EmptyWishlist from '../components/wishlist/EmptyWishlist';
import WishlistHeader from '../components/wishlist/WishlistHeader';
import WishlistVehicleCard from '../components/wishlist/WishlistVehicleCard';
import { useWishlist } from '../context/WishlistContext';
import { useWishlistVehicles } from '../hooks/useWishlistVehicles';

export default function WishlistPage() {
  const { wishlist, removeFromWishlist, clearWishlist } = useWishlist();
  const { loading, savedVehicles, loadError } = useWishlistVehicles(wishlist);

  return (
    <div className="wishlist-page-container" style={{ minHeight: '80vh', padding: '120px 20px 60px', maxWidth: '1280px', margin: '0 auto' }}>
      <WishlistHeader count={wishlist.length} onClear={clearWishlist} />

      {wishlist.length === 0 ? (
        <EmptyWishlist />
      ) : loading ? (
        <p role="status" style={{ color: '#64748b' }}>Loading current vehicle details…</p>
      ) : (
        <>
          {loadError && (
            <div role="alert" style={{ color: '#9a3412', background: '#fff7ed', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
              Some saved vehicles are no longer available and could not be loaded. Clear your saved list to remove them.
            </div>
          )}
          {savedVehicles.length === 0 ? (
            <div role="status" style={{ color: '#64748b' }}>No saved vehicles are currently available.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
              {savedVehicles.map((vehicle) => (
                <WishlistVehicleCard key={vehicle.id} vehicle={vehicle} onRemove={removeFromWishlist} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
