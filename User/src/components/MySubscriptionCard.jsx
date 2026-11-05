import React, { useState, useEffect } from 'react';
import { Crown, Calendar, Clock, MapPin, TrendingUp, AlertCircle, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { subscriptionService } from '../services/subscriptionService';
import { useToast } from '../context/ToastContext';

export default function MySubscriptionCard() {
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState(false);
  const [debugInfo, setDebugInfo] = useState(null); // Debug state
  const { showToast } = useToast();

  const loadSubscription = async () => {
    try {
      setLoading(true);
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubscription();
  }, []);

  const handleCancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? This action cannot be undone.')) {
      return;
    }

    try {
      setCanceling(true);
      await subscriptionService.cancelSubscription(subscription.id);
      showToast('Subscription canceled successfully', 'success');
      await loadSubscription();
    } catch (error) {
      showToast(error.message || 'Failed to cancel subscription', 'error');
    } finally {
      setCanceling(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <RefreshCw size={32} className="spin" style={{ color: '#CBD5E1' }} />
        <p style={{ marginTop: '12px', fontSize: '14px', color: '#64748B' }}>Loading subscription...</p>
      </div>
    );
  }

  if (!subscription) {
    return (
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
  const usedHours = latestUsage?.totalHours || 0;
  const usedKm = latestUsage?.totalKm || 0;

  const isActive = status === 'ACTIVE';
  const isPaused = status === 'PAUSED';
  const isCancelled = status === 'CANCELLED';
  const isExpired = status === 'EXPIRED';

  const statusConfig = {
    ACTIVE: { color: '#059669', bg: '#D1FAE5', icon: CheckCircle2, label: 'Active' },
    PAUSED: { color: '#D97706', bg: '#FEF3C7', icon: AlertCircle, label: 'Paused' },
    CANCELLED: { color: '#DC2626', bg: '#FEE2E2', icon: XCircle, label: 'Cancelled' },
    EXPIRED: { color: '#64748B', bg: '#F1F5F9', icon: XCircle, label: 'Expired' },
    PAYMENT_FAILED: { color: '#DC2626', bg: '#FEE2E2', icon: AlertCircle, label: 'Payment Failed' },
  };

  const statusInfo = statusConfig[status] || statusConfig.ACTIVE;
  const StatusIcon = statusInfo.icon;

  const remainingHours = (plan.includedHours || 0) - usedHours;
  const remainingKm = (plan.includedKm || 0) - usedKm;
  const hoursUsagePercent = plan.includedHours ? Math.min((usedHours / plan.includedHours) * 100, 100) : 0;
  const kmUsagePercent = plan.includedKm ? Math.min((usedKm / plan.includedKm) * 100, 100) : 0;

  const daysRemaining = currentPeriodEnd ? Math.max(0, Math.ceil((new Date(currentPeriodEnd) - new Date()) / (1000 * 60 * 60 * 24))) : 0;

  return (
    <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '2px solid #FCD34D', padding: '0', boxShadow: '0 10px 30px rgba(252, 211, 77, 0.2)', overflow: 'hidden' }}>
      {/* Header with gradient */}
      <div style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)', padding: '24px 28px', color: '#78350F' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Crown size={24} color="#FFFFFF" />
            </div>
            <div>
              <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
                {plan.name}
              </h3>
              <p style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.9)', margin: '2px 0 0 0' }}>
                {plan.description}
              </p>
            </div>
          </div>

          <div style={{ background: statusInfo.bg, color: statusInfo.color, padding: '8px 16px', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700 }}>
            <StatusIcon size={16} />
            <span>{statusInfo.label}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '28px' }}>
        {/* Subscription Info Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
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
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <TrendingUp size={16} color="#64748B" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Discount</span>
            </div>
            <p style={{ fontSize: '18px', fontWeight: 800, color: '#059669', margin: 0 }}>
              {plan.discountValue || 0}% OFF
            </p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 0 0' }}>
              On all bookings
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
        {isActive && (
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
                    {usedHours.toFixed(1)} / {plan.includedHours || 0} hrs
                  </span>
                </div>
                <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${hoursUsagePercent}%`, background: 'linear-gradient(90deg, #FBBF24 0%, #F59E0B 100%)', transition: 'width 0.3s ease' }} />
                </div>
                <p style={{ fontSize: '11px', color: '#64748B', marginTop: '6px' }}>
                  {remainingHours > 0 ? `${remainingHours.toFixed(1)} hours remaining` : 'All hours used'}
                </p>
              </div>

              {/* Kilometers Usage */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={14} /> Free Kilometers
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 800, color: '#10B981' }}>
                    {usedKm.toFixed(0)} / {plan.includedKm || 0} km
                  </span>
                </div>
                <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${kmUsagePercent}%`, background: 'linear-gradient(90deg, #34D399 0%, #10B981 100%)', transition: 'width 0.3s ease' }} />
                </div>
                <p style={{ fontSize: '11px', color: '#64748B', marginTop: '6px' }}>
                  {remainingKm > 0 ? `${remainingKm.toFixed(0)} km remaining` : 'All kilometers used'}
                </p>
              </div>
            </div>
          </>
        )}

        {/* Benefits List */}
        <div style={{ background: '#FFFBEB', borderRadius: '12px', padding: '20px', border: '1px solid #FEF3C7', marginBottom: '20px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 800, color: '#92400E', marginBottom: '12px' }}>
            Your Subscription Benefits
          </h4>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '8px' }}>
            <li style={{ fontSize: '13px', color: '#78350F', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} color="#F59E0B" />
              <span>{plan.discountValue || 0}% discount on all bookings</span>
            </li>
            <li style={{ fontSize: '13px', color: '#78350F', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} color="#F59E0B" />
              <span>{plan.includedHours || 0} free rental hours included</span>
            </li>
            <li style={{ fontSize: '13px', color: '#78350F', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} color="#F59E0B" />
              <span>{plan.includedKm || 0} km free distance included</span>
            </li>
            <li style={{ fontSize: '13px', color: '#78350F', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} color="#F59E0B" />
              <span>Up to {plan.maxActiveBookings || 'Unlimited'} concurrent bookings</span>
            </li>
            <li style={{ fontSize: '13px', color: '#78350F', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} color="#F59E0B" />
              <span>Priority customer support</span>
            </li>
          </ul>
        </div>

        {/* Actions */}
        {isActive && (
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <a
              href="/subscriptions"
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
              <span>Upgrade Plan</span>
            </a>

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
      </div>
    </div>
  );
}
