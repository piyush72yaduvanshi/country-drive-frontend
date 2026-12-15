import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingService } from '../../services/bookingService';

const PAYMENT_MODES = [
  {
    value: 'PAY_PER_OCCURRENCE',
    title: 'Pay Per Trip',
    subtitle: 'No upfront charge. Pay separately before each scheduled trip.',
  },
  {
    value: 'PREPAID_FULL',
    title: 'Pay Full Upfront',
    subtitle: 'Pay total schedule amount now via Razorpay; all trips auto-confirm.',
  },
  {
    value: 'WALLET_AUTO_DEDUCT',
    title: 'Wallet Auto-Deduct (Daily)',
    subtitle: 'Pay total now into your CountryDrive Wallet; each trip deducts daily automatically.',
  },
];

function getBulkDiscountPct(trips) {
  if (trips >= 30) return 20;
  if (trips >= 20) return 15;
  if (trips >= 10) return 10;
  if (trips >= 5) return 5;
  return 0;
}

export default function RecurringBookingForm({ vehicleId, hourlyRate = 0 }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [createdInfo, setCreatedInfo] = useState(null);
  const [paymentMode, setPaymentMode] = useState('PAY_PER_OCCURRENCE');
  const [pickupTime, setPickupTime] = useState('09:00');
  const [returnTime, setReturnTime] = useState('18:00');
  const [trips, setTrips] = useState(5);

  const estimate = useMemo(() => {
    if (!hourlyRate || !pickupTime || !returnTime || returnTime <= pickupTime) return null;
    const [ph, pm] = pickupTime.split(':').map(Number);
    const [rh, rm] = returnTime.split(':').map(Number);
    const hours = (rh * 60 + rm - (ph * 60 + pm)) / 60;
    const count = Math.max(5, Math.min(180, Number(trips) || 5));
    const subtotal = hourlyRate * hours * count;
    const discountPct = getBulkDiscountPct(count);
    const discount = (subtotal * discountPct) / 100;
    return {
      hours,
      count,
      discountPct,
      total: Math.round((subtotal - discount) * 100) / 100,
    };
  }, [hourlyRate, pickupTime, returnTime, trips]);

  const openRazorpayForSchedule = (schedule) => {
    return new Promise((resolve, reject) => {
      bookingService
        .createRecurringPaymentOrder(schedule.id)
        .then((order) => {
          if (!window.Razorpay) {
            reject(new Error('Razorpay SDK not loaded. You can complete payment from My Bookings.'));
            return;
          }
          const rzp = new window.Razorpay({
            key: order.keyId,
            amount: order.amountInPaise || Math.round(Number(order.amount) * 100),
            currency: order.currency || 'INR',
            name: 'CountryDrive Recurring Schedule',
            description:
              schedule.paymentMode === 'WALLET_AUTO_DEDUCT'
                ? 'Schedule Wallet Top-up (Daily Auto-Deduct)'
                : 'Prepaid Full Recurring Schedule',
            order_id: order.orderId,
            handler: async (response) => {
              try {
                const verified = await bookingService.verifyRecurringPayment(schedule.id, {
                  orderId: response.razorpay_order_id,
                  paymentId: response.razorpay_payment_id,
                  signature: response.razorpay_signature,
                });
                resolve(verified);
              } catch (err) {
                reject(err);
              }
            },
            modal: {
              ondismiss: () => {
                reject(new Error('Schedule created, but payment was cancelled. Complete payment from My Bookings.'));
              },
            },
            theme: { color: '#FF7A00' },
          });
          rzp.on('payment.failed', (resp) => {
            reject(new Error(resp.error?.description || 'Payment failed. Complete payment from My Bookings.'));
          });
          rzp.open();
        })
        .catch(reject);
    });
  };

  const createSchedule = async (event) => {
    event.preventDefault();
    if (saving || createdInfo) return;
    const values = new FormData(event.currentTarget);
    const formPickup = values.get('pickupTime');
    const formReturn = values.get('returnTime');
    if (formReturn <= formPickup) {
      setError('Return time must be after pickup time.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const schedule = await bookingService.createRecurringBooking({
        vehicleId,
        recurrencePattern: values.get('pattern'),
        startDate: new Date(`${values.get('startDate')}T00:00:00Z`).toISOString(),
        maxOccurrences: Number(values.get('trips')),
        pickupTime: formPickup,
        returnTime: formReturn,
        paymentMode,
      });

      if (paymentMode === 'PREPAID_FULL' || paymentMode === 'WALLET_AUTO_DEDUCT') {
        const verified = await openRazorpayForSchedule(schedule);
        setCreatedInfo({
          mode: paymentMode,
          amount: Number(schedule.totalEstimatedCost || 0),
          walletBalance: verified?.walletBalance,
        });
      } else {
        setCreatedInfo({ mode: 'PAY_PER_OCCURRENCE' });
      }
    } catch (err) {
      setError(err.message || 'Failed to create schedule');
    } finally {
      setSaving(false);
    }
  };

  return (
    <details className="customer-recurring-bookings">
      <summary>Schedule repeat trips</summary>
      {createdInfo ? (
        <p role="status">
          {createdInfo.mode === 'WALLET_AUTO_DEDUCT'
            ? `Schedule created & ₹${createdInfo.amount.toLocaleString('en-IN')} added to your Wallet! Each trip will auto-deduct daily. `
            : createdInfo.mode === 'PREPAID_FULL'
            ? `Schedule created & ₹${createdInfo.amount.toLocaleString('en-IN')} paid upfront! All trips are pre-paid. `
            : 'Schedule created (Pay Per Trip). '}
          <Link to="/my-bookings">View in My Bookings</Link>
        </p>
      ) : (
        <form className="recurring-booking-form" onSubmit={createSchedule}>
          <label>
            Repeat
            <select name="pattern" defaultValue="WEEKDAYS">
              <option value="DAILY">Daily</option>
              <option value="WEEKDAYS">Monday to Friday</option>
              <option value="WEEKDAYS_SATURDAY">Monday to Saturday</option>
              <option value="MONTHLY">Monthly</option>
            </select>
          </label>
          <label>
            Start date <input type="date" name="startDate" required />
          </label>
          <label>
            Pickup time{' '}
            <input
              type="time"
              name="pickupTime"
              value={pickupTime}
              onChange={(e) => setPickupTime(e.target.value)}
              required
            />
          </label>
          <label>
            Return time{' '}
            <input
              type="time"
              name="returnTime"
              value={returnTime}
              onChange={(e) => setReturnTime(e.target.value)}
              required
            />
          </label>
          <label>
            Number of trips{' '}
            <input
              type="number"
              name="trips"
              min="5"
              max="180"
              value={trips}
              onChange={(e) => setTrips(e.target.value)}
              required
            />
          </label>

          <fieldset style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '10px 12px', margin: '8px 0' }}>
            <legend style={{ fontSize: '12px', fontWeight: 700, padding: '0 4px', color: '#334155' }}>
              Payment Option
            </legend>
            {PAYMENT_MODES.map((opt) => (
              <label
                key={opt.value}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  marginBottom: '8px',
                  cursor: 'pointer',
                  fontSize: '13px',
                }}
              >
                <input
                  type="radio"
                  name="paymentMode"
                  value={opt.value}
                  checked={paymentMode === opt.value}
                  onChange={() => setPaymentMode(opt.value)}
                  style={{ marginTop: '3px', width: 'auto' }}
                />
                <span>
                  <strong style={{ display: 'block', color: '#0F172A' }}>{opt.title}</strong>
                  <small style={{ color: '#64748B', display: 'block' }}>{opt.subtitle}</small>
                </span>
              </label>
            ))}
          </fieldset>

          {estimate && (
            <p style={{ fontSize: '12px', color: '#0F172A', background: '#F8FAFC', padding: '8px 10px', borderRadius: '8px', margin: '6px 0' }}>
              Estimated Total ({estimate.count} trips × {estimate.hours.toFixed(1)}h
              {estimate.discountPct > 0 ? `, ${estimate.discountPct}% bulk discount` : ''}):{' '}
              <strong>₹{estimate.total.toLocaleString('en-IN')}</strong>
            </p>
          )}

          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={saving}>
            {saving
              ? 'Processing…'
              : paymentMode === 'PAY_PER_OCCURRENCE'
              ? 'Create schedule'
              : 'Create schedule & Pay now'}
          </button>
        </form>
      )}
    </details>
  );
}
