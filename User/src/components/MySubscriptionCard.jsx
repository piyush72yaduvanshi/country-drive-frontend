import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Calendar, Clock, MapPin, TrendingUp, AlertCircle, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { subscriptionService } from '../services/subscriptionService';
import { useToast } from '../context/ToastContext';

export default function MySubscriptionCard() {
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState(false);
<<<<<<< HEAD
  const [debugInfo, setDebugInfo] = useState(null); // Debug state
=======
  const [loadError, setLoadError] = useState('');
>>>>>>> 40e35fc225cd12e4ddb4604cc528f75cf3098d96
  const { showToast } = useToast();

  const loadSubscription = async () => {
    try {
      setLoading(true);
<<<<<<< HEAD
      console.log('🔍 MySubscriptionCard: Fetching subscription...');
      
      // Check if user is authenticated
      const token = localStorage.getItem('cd_user_token');
      console.log('🔑 JWT Token present:', token ? `Yes (${token.substring(0, 20)}...)` : 'No');
      
      if (!token) {
        setDebugInfo({ error: 'NO_TOKEN', message: 'JWT token not found in localStorage' });
        console.error('❌ No JWT token found! User might not be logged in.');
        setLoading(false);
        return;
      }
      
      const response = await subscriptionService.getMySubscription();
      console.log('📦 MySubscriptionCard: Full API Response:', response);
      
      // Backend can return in two formats:
      // Format 1: { success: true, data: subscription }
      // Format 2: Direct subscription object
      let subscriptionData = null;
      
      if (response?.data) {
        // Format 1: Wrapped response
        subscriptionData = response.data;
        console.log('✨ Format 1: Extracted from response.data');
      } else if (response?.id && response?.plan) {
        // Format 2: Direct subscription object (current case!)
        subscriptionData = response;
        console.log('✨ Format 2: Direct subscription object');
      }
      
      console.log('🎯 Final subscription data:', subscriptionData);
      
      setSubscription(subscriptionData);
      
      if (!subscriptionData) {
        console.warn('⚠️ MySubscriptionCard: No subscription data found in response');
        setDebugInfo({ 
          warning: true, 
          message: 'Could not extract subscription data from response',
          response: JSON.stringify(response, null, 2)
        });
      } else {
        console.log('✅ MySubscriptionCard: Subscription loaded successfully!');
        console.log('📊 Plan:', subscriptionData.plan?.name);
        console.log('📊 Status:', subscriptionData.status);
        setDebugInfo(null); // Clear debug info on success
      }
    } catch (error) {
      console.error('❌ MySubscriptionCard: Failed to load subscription:', error);
      console.error('Error details:', error.response || error.message);
      
      setDebugInfo({
        error: true,
        errorType: error.name,
        errorMessage: error.message,
        errorStatus: error.status,
        errorCode: error.code,
        errorDetails: error.response ? JSON.stringify(error.response, null, 2) : 'No response details'
      });
=======
      setLoadError('');
      const response = await subscriptionService.getMySubscription();
      setSubscription(response?.data || null);
    } catch (error) {
      console.error('Failed to load subscription:', error);
      setLoadError(error.message || 'Unable to load subscription details. Please try again.');
>>>>>>> 40e35fc225cd12e4ddb4604cc528f75cf3098d96
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubscription();
  }, []);

  const handleCancelSubscription = async () => {
    if (!window.confirm('Cancel this membership now? The backend will mark it as cancelled immediately and its benefits will no longer apply.')) {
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
        <button type="button" onClick={loadSubscription} style={{ border: 0, borderRadius: '10px', padding: '10px 16px', background: '#EA580C', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
          Try Again
        </button>
      </div>
    );
  }

  if (!subscription) {
    return (
<<<<<<< HEAD
      <div>
        <div style={{ background: 'linear-gradient(135deg, #FFF7ED 0%, #FFFBEB 100%)', borderRadius: '16px', padding: '32px', textAlign: 'center', border: '1px dashed #FED7AA' }}>
          <Crown size={48} style={{ color: '#F59E0B', marginBottom: '16px' }} />
          <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#92400E', marginBottom: '8px' }}>
            No Active Subscription
          </h3>
          <p style={{ fontSize: '14px', color: '#78350F', marginBottom: '20px', lineHeight: 1.6 }}>
            Subscribe to unlock exclusive discounts, free hours, and priority support.
          </p>
          <a
            href="/subscriptions"
            className="btn-app"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 24px' }}
          >
            <Crown size={18} />
            <span>View Subscription Plans</span>
          </a>
        </div>

        {/* Debug Information Panel */}
        {debugInfo && (
          <div style={{ 
            marginTop: '20px', 
            background: '#1E293B', 
            border: '2px solid #DC2626', 
            borderRadius: '12px', 
            padding: '20px',
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#FFFFFF'
          }}>
            <h4 style={{ color: '#EF4444', marginBottom: '12px', fontSize: '14px', fontWeight: 'bold' }}>
              🐛 DEBUG INFORMATION (For Developer)
            </h4>
            
            {debugInfo.error === 'NO_TOKEN' && (
              <div style={{ marginBottom: '12px', padding: '12px', background: '#DC2626', borderRadius: '8px' }}>
                <strong>❌ JWT Token Missing!</strong>
                <p style={{ marginTop: '8px', lineHeight: 1.6 }}>
                  User is not authenticated. Please logout and login again.
                </p>
              </div>
            )}
            
            {debugInfo.error && debugInfo.error !== 'NO_TOKEN' && (
              <div style={{ marginBottom: '12px', padding: '12px', background: '#DC2626', borderRadius: '8px' }}>
                <strong>❌ API Error!</strong>
                <p style={{ marginTop: '4px' }}>Type: {debugInfo.errorType}</p>
                <p>Message: {debugInfo.errorMessage}</p>
                <p>Status: {debugInfo.errorStatus || 'N/A'}</p>
                <p>Code: {debugInfo.errorCode || 'N/A'}</p>
                {debugInfo.errorDetails && (
                  <pre style={{ marginTop: '8px', padding: '8px', background: '#0F172A', borderRadius: '4px', overflow: 'auto', maxHeight: '200px' }}>
                    {debugInfo.errorDetails}
                  </pre>
                )}
              </div>
            )}
            
            {debugInfo.warning && (
              <div style={{ marginBottom: '12px', padding: '12px', background: '#D97706', borderRadius: '8px' }}>
                <strong>⚠️ Warning: {debugInfo.message}</strong>
                {debugInfo.response && (
                  <pre style={{ marginTop: '8px', padding: '8px', background: '#0F172A', borderRadius: '4px', overflow: 'auto', maxHeight: '200px' }}>
                    {debugInfo.response}
                  </pre>
                )}
              </div>
            )}
            
            {debugInfo.success && (
              <div style={{ marginBottom: '12px', padding: '12px', background: '#059669', borderRadius: '8px' }}>
                <strong>✅ API Success But No Data</strong>
                <p style={{ marginTop: '8px' }}>Data Path: {debugInfo.dataPath}</p>
                <p>Data Value: {JSON.stringify(debugInfo.dataValue)}</p>
                {debugInfo.response && (
                  <pre style={{ marginTop: '8px', padding: '8px', background: '#0F172A', borderRadius: '4px', overflow: 'auto', maxHeight: '200px' }}>
                    {debugInfo.response}
                  </pre>
                )}
              </div>
            )}
            
            <p style={{ marginTop: '12px', fontSize: '11px', color: '#94A3B8' }}>
              💡 Check browser console (F12) for detailed logs
            </p>
          </div>
        )}
=======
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
>>>>>>> 40e35fc225cd12e4ddb4604cc528f75cf3098d96
      </div>
    );
  }

  const {
    plan,
    status,
    startedAt,
    currentPeriodStart,
    currentPeriodEnd,
    autoRenew,
    usage = [],
  } = subscription;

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
    : 'No plan discount';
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
    <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #E2E8F0', padding: '0', boxShadow: '0 14px 36px rgba(15, 23, 42, 0.08)', overflow: 'hidden' }}>
      {/* Header with gradient */}
      <div style={{ background: 'linear-gradient(125deg, #111827 0%, #263449 68%, #7C2D12 100%)', padding: '26px 28px', color: '#FFFFFF' }}>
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
            <button type="button" onClick={loadSubscription} title="Refresh membership" aria-label="Refresh membership" style={{ width: '36px', height: '36px', display: 'grid', placeItems: 'center', borderRadius: '50%', border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.1)', color: '#FFFFFF', cursor: 'pointer' }}>
              <RefreshCw size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '28px' }}>
        {/* Subscription Info Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Crown size={16} color="#64748B" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Plan Price</span>
            </div>
            <p style={{ fontSize: '18px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {plan.currency || 'INR'} {Number(plan.price || 0).toLocaleString('en-IN')}
            </p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 0' }}>
              {plan.billingInterval?.toLowerCase() || `${plan.durationDays || 0} days`}
            </p>
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Calendar size={16} color="#64748B" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Valid Until</span>
            </div>
            <p style={{ fontSize: '18px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {currentPeriodEnd ? new Date(currentPeriodEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}
            </p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 0 0' }}>
              {daysRemaining > 0 ? `${daysRemaining} days remaining` : 'Expired'}
            </p>
            {currentPeriodStart && (
              <p style={{ fontSize: '11px', color: '#64748B', margin: '4px 0 0' }}>
                Started {new Date(currentPeriodStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            )}
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Calendar size={16} color="#64748B" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Subscription ID</span>
            </div>
            <p style={{ fontSize: '14px', fontWeight: 800, color: '#0F172A', margin: 0, overflowWrap: 'anywhere' }}>
              {subscription.subscriptionNumber || '—'}
            </p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 0' }}>
              Started {startedAt ? new Date(startedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
            </p>
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <TrendingUp size={16} color="#64748B" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Discount</span>
            </div>
            <p style={{ fontSize: '18px', fontWeight: 800, color: '#059669', margin: 0 }}>
              {discountText}
            </p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 0 0' }}>
              {plan.discountType === 'FIXED' ? 'Fixed discount per eligible booking' : 'On eligible bookings'}
            </p>
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <RefreshCw size={16} color="#64748B" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Auto Renew</span>
            </div>
            <p style={{ fontSize: '18px', fontWeight: 800, color: autoRenew ? '#059669' : '#DC2626', margin: 0 }}>
              {autoRenew ? 'Enabled' : 'Disabled'}
            </p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 0 0' }}>
              {autoRenew ? 'Will auto-renew' : 'Manual renewal needed'}
            </p>
          </div>
        </div>

        {/* Usage Stats */}
        {(isActive || status === 'PENDING') && (
          <>
            <h4 style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={18} color="#F59E0B" />
              Usage Statistics
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '24px' }}>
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
