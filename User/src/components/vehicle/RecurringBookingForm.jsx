import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingService } from '../../services/bookingService';

export default function RecurringBookingForm({ vehicleId }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);

  const createSchedule = async (event) => {
    event.preventDefault();
    if (saving || created) return;
    const values = new FormData(event.currentTarget);
    const pickupTime = values.get('pickupTime');
    const returnTime = values.get('returnTime');
    if (returnTime <= pickupTime) {
      setError('Return time must be after pickup time.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await bookingService.createRecurringBooking({
        vehicleId,
        recurrencePattern: values.get('pattern'),
        startDate: new Date(`${values.get('startDate')}T00:00:00Z`).toISOString(),
        maxOccurrences: Number(values.get('trips')),
        pickupTime,
        returnTime,
        paymentMode: 'PAY_PER_OCCURRENCE',
      });
      setCreated(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <details className="customer-recurring-bookings">
      <summary>Schedule repeat trips</summary>
      {created ? (
        <p role="status">Schedule created. <Link to="/my-bookings">View in My Bookings</Link></p>
      ) : (
        <form className="recurring-booking-form" onSubmit={createSchedule}>
          <p>Pay separately for each trip.</p>
          <label>Repeat
            <select name="pattern" defaultValue="WEEKDAYS">
              <option value="DAILY">Daily</option>
              <option value="WEEKDAYS">Monday to Friday</option>
              <option value="WEEKDAYS_SATURDAY">Monday to Saturday</option>
              <option value="MONTHLY">Monthly</option>
            </select>
          </label>
          <label>Start date <input type="date" name="startDate" required /></label>
          <label>Pickup time <input type="time" name="pickupTime" required /></label>
          <label>Return time <input type="time" name="returnTime" required /></label>
          <label>Number of trips <input type="number" name="trips" min="5" max="180" defaultValue="5" required /></label>
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={saving}>{saving ? 'Creating schedule…' : 'Create schedule'}</button>
        </form>
      )}
    </details>
  );
}
