import React, { useState } from 'react';
import { X, CheckCircle, ShieldCheck, MapPin, Calendar, Clock, CreditCard } from 'lucide-react';
import VehicleImage from './vehicle/VehicleImage';

export default function BookingModal({ vehicle, location, duration, onClose, onBookingSuccess }) {
  const [step, setStep] = useState(1);
  const [hours, setHours] = useState(4);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupCity, setPickupCity] = useState(location !== 'all' ? location : 'Mumbai');

  if (!vehicle) return null;

  const hourlyRate = parseInt(vehicle.price, 10) || 99;
  const subtotal = hourlyRate * hours;
  const taxes = Math.round(subtotal * 0.12);
  const total = subtotal + taxes;

  const handleSubmit = (e) => {
    e.preventDefault();
    setStep(2);
    if (onBookingSuccess) {
      onBookingSuccess({
        vehicle: vehicle.name,
        total,
        pickupCity,
        hours
      });
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>

        {step === 1 ? (
          <div>
            <div className="modal-header">
              <span className="modal-tag">CONFIRM BOOKING</span>
              <h2 className="modal-title">{vehicle.name}</h2>
              <p className="modal-subtitle">Instant confirmation • Free cancellation up to 2h before pickup</p>
            </div>

            <div className="modal-grid">
              <div className="modal-vehicle-preview">
                <VehicleImage vehicle={vehicle} alt={vehicle.name} className="modal-vehicle-img" />
                <div className="modal-vehicle-meta">
                  <span><strong>Fuel:</strong> {vehicle.fuel || 'Petrol'}</span>
                  <span><strong>Rate:</strong> ₹{hourlyRate}/hour</span>
                </div>
              </div>

              <form className="modal-form" onSubmit={handleSubmit}>
                <div className="modal-form-group">
                  <label><MapPin size={15} /> Pickup Location</label>
                  <select
                    value={pickupCity}
                    onChange={(e) => setPickupCity(e.target.value)}
                    required
                  >
                    <option value="Mumbai">Mumbai - Bandra / Airport</option>
                    <option value="Delhi">Delhi - Connaught Place</option>
                    <option value="Bangalore">Bangalore - Indiranagar</option>
                    <option value="Pune">Pune - Koregaon Park</option>
                    <option value="Goa">Goa - Panaji / Airport</option>
                    <option value="Hyderabad">Hyderabad - Hitec City</option>
                  </select>
                </div>

                <div className="modal-form-row">
                  <div className="modal-form-group">
                    <label><Clock size={15} /> Duration</label>
                    <select
                      value={hours}
                      onChange={(e) => setHours(Number(e.target.value))}
                    >
                      <option value={1}>1 Hour</option>
                      <option value={2}>2 Hours</option>
                      <option value={4}>4 Hours (Half Day)</option>
                      <option value={8}>8 Hours</option>
                      <option value={24}>24 Hours (Full Day)</option>
                    </select>
                  </div>
                  <div className="modal-form-group">
                    <label><Calendar size={15} /> Start Time</label>
                    <input type="datetime-local" defaultValue={new Date().toISOString().slice(0, 16)} required />
                  </div>
                </div>

                <div className="modal-form-row">
                  <div className="modal-form-group">
                    <label>Your Name</label>
                    <input
                      type="text"
                      placeholder="Enter full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="modal-form-group">
                    <label>Mobile Number</label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="modal-pricing-box">
                  <div className="modal-pricing-row">
                    <span>Base Fare ({hours} hrs @ ₹{hourlyRate})</span>
                    <span>₹{subtotal}</span>
                  </div>
                  <div className="modal-pricing-row">
                    <span>Taxes &amp; Insurance (12%)</span>
                    <span>₹{taxes}</span>
                  </div>
                  <div className="modal-pricing-total">
                    <span>Total Amount</span>
                    <span>₹{total}</span>
                  </div>
                </div>

                <div className="modal-protection-note">
                  <ShieldCheck size={18} color="#0D9488" />
                  <span>Includes comprehensive vehicle insurance and 24/7 roadside assistance.</span>
                </div>

                <button type="submit" className="modal-submit-btn">
                  <CreditCard size={18} />
                  <span>Confirm &amp; Reserve Now (₹{total})</span>
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="modal-success-screen">
            <CheckCircle size={60} color="#10B981" className="modal-success-icon" />
            <h2>Booking Confirmed!</h2>
            <p className="modal-success-text">
              Your ride <strong>{vehicle.name}</strong> is reserved at <strong>{pickupCity}</strong> for <strong>{hours} hours</strong>.
            </p>
            <div className="modal-booking-ref">
              Booking Ref: #CD-{Math.floor(100000 + Math.random() * 900000)}
            </div>
            <p className="modal-instructions">
              Pickup details and the digital vehicle key have been sent to your phone.
            </p>
            <button type="button" className="btn-app" onClick={onClose} style={{ marginTop: '20px' }}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
