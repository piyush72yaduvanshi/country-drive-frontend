import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Calendar, Clock, MapPin, TrendingUp, AlertCircle, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { subscriptionService, getMembershipStatus } from '../services/subscriptionService';
import { useToast } from '../context/ToastContext';

export default function MySubscriptionCard() {
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState(false);
  const [loadError, setLoadError] = useState('');
  const { showToast } = useToast();

  const loadSubscription = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const token = localStorage.getItem('cd_user_token');
      if (!token) {
        setSubscription(null);
        setLoading(false);
        return;
      }
      const response = await subscriptionService.getMySubscription();
      let subscriptionData = null;
      if (response?.data) {
        subscriptionData = response.data;
      } else if (response?.id && response?.plan) {
        subscriptionData = response;
      }
      setSubscription(subscriptionData);
    } catch (error) {
      console.error('Failed to load subscription:', error);
      setLoadError(error.message || 'Unable to load subscription details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubscription();
  }, []);

  const handleCancelSubscription = async () => {
    if (!window.confirm('Cancel this membership now? Your benefits will end immediately and the plan will be marked as cancelled.')) {
      return;
    }

    try {
      setCanceling(true);
      await subscriptionService.cancelSubscription(subscription.id, {
        reason: 'Cancelled by customer from My Subscription',
      });
      showToast('Membership cancelled successfully', 'success');
      await loadSubscription();
    } catch (error) {
      showToast(error.message || 'Failed to cancel subscription', 'error');
    } finally {
      setCanceling(false);
    }
  };

  if (loading) {
    return (
      <div role="status" style={{ padding: '40px', textAlign: 'center', background: '#F8FAFC', borderRadius: '18px', border: '1px solid #E2E8F0' }}>
        <RefreshCw size={28} className="spin" style={{ color: '#F97316' }} />
        <p style={{ marginTop: '12px', fontSize: '14px', color: '#64748B' }}>Loading your membership from CountryDrive...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div role="alert" style={{ padding: '28px', textAlign: 'center', background: '#FFF7ED', borderRadius: '18px', border: '1px solid #FED7AA' }}>
        <AlertCircle size={30} style={{ color: '#EA580C', marginBottom: '10px' }} />
        <p style={{ fontSize: '14px', color: '#9A3412', margin: '0 0 16px' }}>{loadError}</p>
        <button type="button" onClick={loadSubscription} style={{ border: 0, borderRadius: '10px', padding: '10px 16px', background: 'var(--cd-action-orange)', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
          Try Again
        </button>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div style={{ background: 'linear-gradient(135deg, #FFF7ED 0%, #FFFFFF 100%)', borderRadius: '20px', padding: '36px 28px', textAlign: 'center', border: '1px dashed #FDBA74' }}>
        <div style={{ width: '62px', height: '62px', display: 'grid', placeItems: 'center', borderRadius: '18px', background: '#FFEDD5', margin: '0 auto 16px' }}>
          <Crown size={32} style={{ color: '#EA580C' }} />
        </div>
        <h3 style={{ fontSize: '21px', fontWeight: 800, color: '#7C2D12', margin: '0 0 8px' }}>
          No Current Membership
        </h3>
        <p style={{ fontSize: '14px', color: '#9A3412', margin: '0 auto 20px', maxWidth: '440px', lineHeight: 1.6 }}>
          Choose an active plan to get the benefits configured by CountryDrive.
        </p>
        <Link to="/subscriptions" className="btn-app" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 24px', textDecoration: 'none' }}>
          <Crown size={18} />
          <span>Explore Membership Plans</span>
        </Link>
      </div>
    );
  }

  const {
    plan,
    startedAt,
    currentPeriodStart,
    currentPeriodEnd,
    autoRenew,
    usage = [],
  } = subscription;

  const status = getMembershipStatus(subscription);

  // Extract usage stats from latest usage period
  const latestUsage = usage && usage.length > 0 ? usage[0] : null;
  const usedHours = Number(latestUsage?.usedHours || 0);
  const usedKm = Number(latestUsage?.usedKm || 0);
  const usedBookings = Number(latestUsage?.usedBookings || 0);

  const isActive = status === 'ACTIVE';
  const includedHours = Number(plan.includedHours || 0);
  const includedKm = Number(plan.includedKm || 0);
  const maxBookings = Number(plan.maxBookings || 0);
  const maxActiveBookings = Number(plan.maxActiveBookings || 0);
  const remainingHours = Math.max(0, includedHours - usedHours);
  const remainingKm = Math.max(0, includedKm - usedKm);
  const remainingBookings = Math.max(0, maxBookings - usedBookings);
  const hoursUsagePercent = includedHours ? Math.min((usedHours / includedHours) * 100, 100) : 0;
  const kmUsagePercent = includedKm ? Math.min((usedKm / includedKm) * 100, 100) : 0;
  const bookingsUsagePercent = maxBookings ? Math.min((usedBookings / maxBookings) * 100, 100) : 0;

  const daysRemaining = currentPeriodEnd ? Math.max(0, Math.ceil((new Date(currentPeriodEnd) - new Date()) / (1000 * 60 * 60 * 24))) : 0;
  const discountText = plan.discountValue
    ? `${plan.discountType === 'FIXED' ? `₹${Number(plan.discountValue).toLocaleString('en-IN')}` : `${Number(plan.discountValue)}%`} OFF`
    : 'No separate discount';
  const planBenefits = Array.isArray(plan.benefits)
    ? plan.benefits.map((benefit) => benefit.description).filter(Boolean)
    : [];
  const benefitRows = [
    ...(plan.discountValue ? [`${discountText} on eligible bookings`] : []),
    ...(includedHours > 0 ? [`${includedHours} complimentary rental hours`] : []),
    ...(includedKm > 0 ? [`${includedKm} included kilometres`] : []),
    ...(maxBookings > 0 ? [`Up to ${maxBookings} eligible bookings per billing period`] : []),
    ...(maxActiveBookings > 0 ? [`Up to ${maxActiveBookings} concurrent bookings`] : []),
    ...planBenefits,
  ];
  const statusConfig = {
    ACTIVE: { color: '#047857', bg: '#D1FAE5', icon: CheckCircle2, label: 'Active' },
    PENDING: { color: '#B45309', bg: '#FEF3C7', icon: AlertCircle, label: 'Payment pending' },
    PAUSED: { color: '#B45309', bg: '#FEF3C7', icon: AlertCircle, label: 'Paused' },
    CANCELLED: { color: '#B91C1C', bg: '#FEE2E2', icon: XCircle, label: 'Cancelled' },
    EXPIRED: { color: '#475569', bg: '#F1F5F9', icon: XCircle, label: 'Expired' },
    PAYMENT_FAILED: { color: '#B91C1C', bg: '#FEE2E2', icon: AlertCircle, label: 'Payment failed' },
  };
  const statusInfo = statusConfig[status] || { color: '#475569', bg: '#F1F5F9', icon: AlertCircle, label: status || 'Unknown' };
  const StatusIcon = statusInfo.icon;

  return (
    <div className="cd-membership-card">
      {/* Header with gradient */}
      <div className="cd-membership-hero">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Crown size={24} color="#FDBA74" />
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '10px', fontWeight: 800, color: '#FDBA74', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: '4px' }}>
                CountryDrive Membership
              </span>
              <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
                {plan.name}
              </h3>
              <p style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.9)', margin: '2px 0 0 0' }}>
                {plan.description}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: statusInfo.bg, color: statusInfo.color, padding: '8px 14px', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 800 }}>
              <StatusIcon size={16} />
              <span>{statusInfo.label}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="cd-membership-body">
        <dl className="cd-membership-facts">
          <div><dt>Plan price</dt><dd>{plan.currency || 'INR'} {Number(plan.price || 0).toLocaleString('en-IN')}</dd><small>{plan.billingInterval?.toLowerCase() || `${plan.durationDays || 0} days`}</small></div>
          <div><dt>Valid until</dt><dd>{currentPeriodEnd ? new Date(currentPeriodEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</dd><small>{currentPeriodEnd ? (daysRemaining > 0 ? `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} remaining` : 'Period ended') : '—'}</small></div>
          <div><dt>Booking discount</dt><dd>{discountText}</dd><small>{plan.discountValue ? 'On eligible bookings' : 'Separate from plan allowances'}</small></div>
        </dl>
        <div className="cd-membership-meta">
          <span>Subscription <strong>{subscription.subscriptionNumber || '—'}</strong></span>
          <span>Auto-renew <strong>{autoRenew ? 'Enabled' : 'Disabled'}</strong></span>
          {(currentPeriodStart || startedAt) && <span>Started <strong>{new Date(currentPeriodStart || startedAt).toLocaleDateString('en-IN')}</strong></span>}
        </div>
        {status === 'EXPIRED' && (
          <div className="cd-membership-note" role="status">
            Your membership period has ended. Any unused allowances are from the previous period.
            <div><Link to="/subscriptions" className="account-primary-btn mt-3">Browse plans</Link></div>
          </div>
        )}
        {isActive && (includedHours > 0 || includedKm > 0) && (
          <p className="cd-membership-note">Included hours and kilometres are currently unavailable at checkout and return settlement. Any eligible plan discount is applied automatically.</p>
        )}

        {/* Usage Stats */}
        {(isActive || status === 'PENDING') && (
          <>
            <h4 style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={18} color="#F59E0B" />
              Usage Statistics
            </h4>

            <div className="cd-membership-usage">
              {/* Hours Usage */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={14} /> Free Hours
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 800, color: '#F59E0B' }}>
                    {usedHours.toFixed(1)} / {includedHours} hrs
                  </span>
                </div>
                <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${hoursUsagePercent}%`, background: 'linear-gradient(90deg, #FBBF24 0%, #F59E0B 100%)', transition: 'width 0.3s ease' }} />
                </div>
                <p style={{ fontSize: '11px', color: '#64748B', marginTop: '6px' }}>
                  {includedHours > 0 ? `${remainingHours.toFixed(1)} hours remaining` : 'No included hour allowance'}
                </p>
              </div>

              {/* Kilometers Usage */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={14} /> Free Kilometers
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 800, color: '#10B981' }}>
                    {usedKm.toFixed(0)} / {includedKm} km
                  </span>
                </div>
                <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${kmUsagePercent}%`, background: 'linear-gradient(90deg, #34D399 0%, #10B981 100%)', transition: 'width 0.3s ease' }} />
                </div>
                <p style={{ fontSize: '11px', color: '#64748B', marginTop: '6px' }}>
                  {includedKm > 0 ? `${remainingKm.toFixed(0)} km remaining` : 'No included distance allowance'}
                </p>
              </div>

              {maxBookings > 0 && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={14} /> Eligible Bookings
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: '#6366F1' }}>
                      {usedBookings} / {maxBookings}
                    </span>
                  </div>
                  <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${bookingsUsagePercent}%`, background: 'linear-gradient(90deg, #818CF8 0%, #4F46E5 100%)', transition: 'width 0.3s ease' }} />
                  </div>
                  <p style={{ fontSize: '11px', color: '#64748B', marginTop: '6px' }}>
                    {remainingBookings} eligible bookings remaining
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Benefits List */}
        <div style={{ background: '#FFFBEB', borderRadius: '12px', padding: '20px', border: '1px solid #FEF3C7', marginBottom: '20px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 800, color: '#92400E', marginBottom: '12px' }}>
            Plan Benefits
          </h4>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '8px' }}>
            {benefitRows.length > 0 ? benefitRows.map((benefit, index) => (
              <li key={`${benefit}-${index}`} style={{ fontSize: '13px', color: '#78350F', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={16} color="#F59E0B" />
                <span>{benefit}</span>
              </li>
            )) : (
              <li style={{ fontSize: '13px', color: '#78350F' }}>No additional benefits are listed for this plan.</li>
            )}
          </ul>
        </div>

        {/* Actions */}
        {isActive && (
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link
              to="/subscriptions"
              style={{
                flex: '1',
                minWidth: '200px',
                padding: '12px 20px',
                borderRadius: '12px',
                border: '2px solid #F59E0B',
                background: '#FFFFFF',
                color: '#F59E0B',
                fontSize: '14px',
                fontWeight: 700,
                textAlign: 'center',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
              }}
            >
              <Crown size={16} />
              <span>Browse Plans</span>
            </Link>

            <button
              type="button"
              onClick={handleCancelSubscription}
              disabled={canceling}
              style={{
                flex: '1',
                minWidth: '200px',
                padding: '12px 20px',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                background: '#F8FAFC',
                color: '#64748B',
                fontSize: '14px',
                fontWeight: 700,
                cursor: canceling ? 'not-allowed' : 'pointer',
                opacity: canceling ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
              }}
            >
              <XCircle size={16} />
              <span>{canceling ? 'Canceling...' : 'Cancel Subscription'}</span>
            </button>
          </div>
        )}
        {status === 'PENDING' && (
          <div role="status" style={{ padding: '14px 16px', borderRadius: '12px', background: '#FFFBEB', color: '#92400E', border: '1px solid #FDE68A', fontSize: '13px' }}>
            Payment is pending. Your membership benefits will become available after payment is confirmed.
          </div>
        )}
      </div>
    </div>
  );
}
