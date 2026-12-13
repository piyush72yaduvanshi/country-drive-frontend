import React from 'react';
import { categories } from '../data/mockData';
import { ArrowRight } from 'lucide-react';
import ModernCityPicker from './common/ModernCityPicker';
import ModernDateTimePicker from './common/ModernDateTimePicker';
import ModernDurationPicker from './common/ModernDurationPicker';

export default function BookingBar({
  selectedCategory,
  onSelectCategory,
  selectedLocation,
  onSelectLocation,
  duration,
  onSelectDuration,
  pickupDateTime,
  onSelectDateTime,
  onFindVehicles
}) {
  return (
    <section className="booking-section">
      <div className="booking-inner">
        {/* Categories Bar */}
        <div className="categories-bar">
          {categories.map((cat) => {
            const isActive = selectedCategory.toLowerCase() === cat.name.toLowerCase() ||
              (cat.name === 'All Vehicles' && selectedCategory.toLowerCase() === 'all');
            return (
              <button
                key={cat.id}
                type="button"
                className={`category-btn ${isActive ? 'active' : ''}`}
                onClick={() => onSelectCategory(cat.name.toLowerCase() === 'all vehicles' ? 'all' : cat.name.toLowerCase())}
              >
                <img src={cat.icon} alt={cat.name} className="category-icon" />
                <span className="category-label">{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Floating Booking Panel */}
        <div className="booking-panel">
          {/* Location field */}
          <div className="booking-field">
            <img src="/countrydrive-art/pin.webp" alt="" className="booking-icon" />
            <div className="booking-input-wrap">
              <ModernCityPicker
                value={selectedLocation}
                onChange={onSelectLocation}
                label="Pickup Location"
              />
            </div>
          </div>

          {/* Date & Time field */}
          <div className="booking-field">
            <img src="/countrydrive-art/calendar.webp" alt="" className="booking-icon" />
            <div className="booking-input-wrap">
              <ModernDateTimePicker
                value={pickupDateTime}
                onChange={onSelectDateTime}
                label="Pick Date & Time"
              />
            </div>
          </div>

          {/* Duration field */}
          <div className="booking-field">
            <img src="/countrydrive-art/clock.webp" alt="" className="booking-icon" />
            <div className="booking-input-wrap">
              <ModernDurationPicker
                value={duration}
                onChange={onSelectDuration}
                label="Duration"
              />
            </div>
          </div>

          {/* Find Vehicles Button */}
          <button className="btn-find" type="button" onClick={onFindVehicles}>
            <span>Find Vehicles</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
