import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Fuel, Settings, Star, Trash2, Users } from 'lucide-react';
import VehicleImage from '../vehicle/VehicleImage';

export default function WishlistVehicleCard({ vehicle, onRemove }) {
  return (
    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: 'transform 0.2s, box-shadow 0.2s', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
      <div style={{ position: 'relative', height: '180px', background: '#f8fafc' }}>
        <VehicleImage vehicle={vehicle} alt={vehicle.name} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '16px' }} />
        <button type="button" onClick={() => onRemove(vehicle.id)} title="Remove from saved" style={{ position: 'absolute', top: '12px', right: '12px', background: '#ffffff', border: '1px solid #fee2e2', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626', cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <Trash2 size={16} />
        </button>
        <div style={{ position: 'absolute', bottom: '12px', left: '12px', background: 'rgba(15,23,42,0.75)', color: '#ffffff', padding: '2px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 600 }}>
          {vehicle.type || vehicle.category || 'Vehicle'}
        </div>
      </div>

      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>{vehicle.name}</h3>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FF7A00' }}>
            ₹{vehicle.price}<span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 500 }}>/{vehicle.priceUnit || 'hour'}</span>
          </div>
        </div>
        <VehicleFacts vehicle={vehicle} />
        <div style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <Link to={`/vehicles/${vehicle.id}`} style={{ textAlign: 'center', background: '#f1f5f9', color: '#0f172a', padding: '10px 0', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none' }}>Details</Link>
          <Link to={`/booking/${vehicle.id}`} style={{ background: '#FF7A00', color: '#ffffff', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '8px 14px' }}>
            <span>Book Now</span><ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}

function VehicleFacts({ vehicle }) {
  return (
    <div style={{ display: 'flex', gap: '12px', fontSize: '0.8rem', color: '#64748b', marginBottom: '16px', flexWrap: 'wrap' }}>
      {vehicle.seats && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Users size={13} /> {vehicle.seats} Seats</span>}
      {vehicle.transmission && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Settings size={13} /> {vehicle.transmission}</span>}
      {vehicle.fuel && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Fuel size={13} /> {vehicle.fuel}</span>}
      {vehicle.rating && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#d97706', fontWeight: 600 }}><Star size={13} fill="#d97706" /> {vehicle.rating}</span>}
    </div>
  );
}
