import React, { useEffect, useState } from 'react';
import { bookingService } from '../../services/bookingService';

const PAYMENT_MODE_LABELS = {
  PAY_PER_OCCURRENCE: 'Pay Per Trip',
  PREPAID_FULL: 'Prepaid Full',
  PREPAID_PARTIAL: 'Prepaid Partial',
  WALLET_AUTO_DEDUCT: 'Wallet Auto-Deduct (Daily)',
};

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

  const handleCompletePayment = async (booking) => {
    setSaving(true);
    setError('');
    try {
      const order = await bookingService.createRecurringPaymentOrder(booking.id);
      if (!window.Razorpay) {
        throw new Error('Razorpay SDK not loaded. Please refresh and try again.');
      }
      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountInPaise || Math.round(Number(order.amount) * 100),
        currency: order.currency || 'INR',
        name: 'CountryDrive Recurring Schedule',
        description:
          booking.paymentMode === 'WALLET_AUTO_DEDUCT'
            ? 'Schedule Wallet Top-up (Daily Auto-Deduct)'
            : 'Prepaid Full Recurring Schedule',
        order_id: order.orderId,
        handler: async (response) => {
          try {
            await bookingService.verifyRecurringPayment(booking.id, {
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            setResult(null);
            setRevision((v) => v + 1);
          } catch (err) {
            setError(err.message || 'Payment verification failed');
          } finally {
            setSaving(false);
          }
        },
        modal: {
          ondismiss: () => setSaving(false),
        },
        theme: { color: '#FF7A00' },
      });
      rzp.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Payment failed');
        setSaving(false);
      });
      rzp.open();
    } catch (err) {
      setError(err.message || 'Failed to initiate payment');
      setSaving(false);
    }
  };

  return (
    <section className="customer-recurring-bookings" aria-label="Recurring bookings">
      <h2>Recurring bookings</h2>
      {error && <p role="alert">{error}</p>}
      {!error && !result && <p role="status">Loading schedules…</p>}
      {result?.bookings?.length === 0 && <p>No recurring bookings yet.</p>}
      {result?.bookings?.map((booking) => {
        const needsUpfrontPayment =
          (booking.paymentMode === 'PREPAID_FULL' || booking.paymentMode === 'WALLET_AUTO_DEDUCT') &&
          Number(booking.prepaidAmount || 0) <= 0 &&
          booking.status === 'ACTIVE';

        return (
          <article key={booking.id}>
            <h3>{booking.vehicle?.make} {booking.vehicle?.model}</h3>
            <p>
              {booking.recurrencePattern.replaceAll('_', ' ')} · {booking.pickupTime}–{booking.returnTime} · {booking.status}
            </p>
            <p style={{ fontSize: '13px', color: '#475569' }}>
              Payment: <strong>{PAYMENT_MODE_LABELS[booking.paymentMode] || booking.paymentMode}</strong> · Total: ₹{Number(booking.totalEstimatedCost || 0).toLocaleString('en-IN')}
              {Number(booking.prepaidAmount || 0) > 0
                ? booking.paymentMode === 'WALLET_AUTO_DEDUCT'
                  ? ` (₹${Number(booking.prepaidAmount).toLocaleString('en-IN')} added to Wallet)`
                  : ` (₹${Number(booking.prepaidAmount).toLocaleString('en-IN')} Paid Upfront)`
                : needsUpfrontPayment
                ? ' (Payment Pending)'
                : ''}
            </p>
            {needsUpfrontPayment && (
              <button type="button" disabled={saving} onClick={() => handleCompletePayment(booking)}>
                Pay ₹{Number(booking.totalEstimatedCost || 0).toLocaleString('en-IN')} Now
              </button>
            )}
            {booking.status === 'ACTIVE' && <button type="button" disabled={saving} onClick={() => updateSchedule('pauseRecurringBooking', booking.id)}>Pause</button>}
            {booking.status === 'PAUSED' && <button type="button" disabled={saving} onClick={() => updateSchedule('resumeRecurringBooking', booking.id)}>Resume</button>}
            {['ACTIVE', 'PAUSED'].includes(booking.status) && (
              <button type="button" disabled={saving} onClick={() => {
                if (window.confirm('Cancel this recurring schedule?')) updateSchedule('cancelRecurringBooking', booking.id);
              }}>Cancel schedule</button>
            )}
          </article>
        );
      })}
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
