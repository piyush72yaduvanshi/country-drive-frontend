import React, { useEffect, useState } from 'react';
import { vendorApi } from '../lib/api';

export default function VendorRecurringBookings() {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    setResult(null);
    setError('');
    vendorApi.getRecurringBookings(page).then((data) => {
      if (!ignore) setResult(data);
    }).catch((err) => {
      if (!ignore) setError(err.message);
    });
    return () => { ignore = true; };
  }, [page, revision]);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-slate-900">Recurring bookings</h2>
        <button type="button" className="text-sm font-semibold text-orange-700" onClick={() => setRevision((value) => value + 1)}>Refresh</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}
      {!error && !result && <p role="status" className="mt-2 text-sm text-slate-600">Loading schedules…</p>}
      {result?.bookings.length === 0 && <p className="mt-2 text-sm text-slate-600">No recurring bookings.</p>}
      {result?.bookings.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-100">
          {result.bookings.map((booking) => (
            <li key={booking.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
              <div>
                <strong>{booking.vehicle?.make} {booking.vehicle?.model}</strong>
                <p className="text-slate-600">{booking.customer?.name} · {booking.recurrencePattern.replaceAll('_', ' ')} · {booking.pickupTime}–{booking.returnTime}</p>
              </div>
              <span className="font-semibold text-slate-700">{booking.status}</span>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || result?.pagination.totalPages > 1) && (
        <div className="mt-3 flex gap-4 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page}</span>
          <button type="button" disabled={!result || page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </section>
  );
}
