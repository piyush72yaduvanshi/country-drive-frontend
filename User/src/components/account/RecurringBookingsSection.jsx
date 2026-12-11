import React, { useEffect, useState } from 'react';
import { bookingService } from '../../services/bookingService';

export default function RecurringBookingsSection() {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ignore = false;
    setResult(null);
    setError('');
    bookingService.getRecurringBookings({ page }).then((data) => {
      if (!ignore) setResult(data);
    }).catch((err) => {
      if (!ignore) setError(err.message);
    });
    return () => { ignore = true; };
  }, [page, revision]);

  const updateSchedule = async (method, id) => {
    setSaving(true);
    setError('');
    try {
      await bookingService[method](id);
      setResult(null);
      setRevision((value) => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="customer-recurring-bookings" aria-label="Recurring bookings">
      <h2>Recurring bookings</h2>
      {error && <p role="alert">{error}</p>}
      {!error && !result && <p role="status">Loading schedules…</p>}
      {result?.bookings?.length === 0 && <p>No recurring bookings yet.</p>}
      {result?.bookings?.map((booking) => (
        <article key={booking.id}>
          <h3>{booking.vehicle?.make} {booking.vehicle?.model}</h3>
          <p>{booking.recurrencePattern.replaceAll('_', ' ')} · {booking.pickupTime}–{booking.returnTime} · {booking.status}</p>
          {booking.status === 'ACTIVE' && <button type="button" disabled={saving} onClick={() => updateSchedule('pauseRecurringBooking', booking.id)}>Pause</button>}
          {booking.status === 'PAUSED' && <button type="button" disabled={saving} onClick={() => updateSchedule('resumeRecurringBooking', booking.id)}>Resume</button>}
          {booking.paymentMode === 'PAY_PER_OCCURRENCE' && ['ACTIVE', 'PAUSED'].includes(booking.status) && (
            <button type="button" disabled={saving} onClick={() => {
              if (window.confirm('Cancel this recurring schedule?')) updateSchedule('cancelRecurringBooking', booking.id);
            }}>Cancel schedule</button>
          )}
        </article>
      ))}
      {(page > 1 || result?.pagination?.totalPages > 1) && (
        <div>
          <button type="button" disabled={saving || page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span> Page {page} </span>
          <button type="button" disabled={saving || !result || page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </section>
  );
}
