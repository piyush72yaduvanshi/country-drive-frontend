import { useCallback, useEffect, useState } from 'react';
import { subscriptionService } from '../services/subscriptionService';

export function useSubscriptions({ isAuthenticated, openAuthModal, showToast }) {
  const [plans, setPlans] = useState([]);
  const [mySubscription, setMySubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [plansError, setPlansError] = useState('');
  const [subscribingId, setSubscribingId] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    try {
      setLoading(true);
      setPlansError('');
      const [plansResult, subscriptionResult] = await Promise.allSettled([
        subscriptionService.getActivePlans(),
        isAuthenticated ? subscriptionService.getMySubscription() : Promise.resolve(null),
      ]);

      if (plansResult.status === 'fulfilled') {
        setPlans(plansResult.value);
      } else {
        console.warn('Failed to load subscription plans:', plansResult.reason);
        setPlans([]);
        setPlansError(plansResult.reason?.message || 'Unable to load subscription plans. Please try again later.');
      }
      setMySubscription(subscriptionResult.status === 'fulfilled' && subscriptionResult.value
        ? subscriptionResult.value
        : null);
    } catch (error) {
      console.warn('Error loading subscription data:', error);
      setPlans([]);
      setPlansError(error.message || 'Unable to load subscription plans. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => { loadSubscriptions(); }, [loadSubscriptions]);

  const subscribe = async (plan) => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    try {
      setSubscribingId(plan.id);
      const order = await subscriptionService.createOrder({ planId: plan.id, autoRenew: false });
      if (order?.isMock) throw new Error('Membership payments are not configured yet. Please try again later.');

      const razorpayOrderId = order?.razorpayOrderId || order?.orderId;
      if (!window.Razorpay) throw new Error('Payment gateway could not be loaded. Please refresh the page and try again.');
      if (!razorpayOrderId || !order.keyId || !Number.isFinite(Number(order.amount)) || Number(order.amount) <= 0) {
        throw new Error('The payment order was incomplete. Please try again or contact support.');
      }

      const payment = new window.Razorpay({
        key: order.keyId,
        amount: order.amountInPaise || Math.round(Number(order.amount) * 100),
        currency: order.currency || 'INR',
        name: 'CountryDrive Membership',
        description: `Subscription: ${plan.name}`,
        order_id: razorpayOrderId,
        handler: async (response) => {
          try {
            await subscriptionService.verifyPayment({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            showToast('Membership activated successfully! Enjoy your perks.', 'success');
            await loadSubscriptions();
          } catch (error) {
            showToast(error.message || 'Payment verification failed', 'error');
          }
        },
        theme: { color: '#FF7A00' },
      });
      payment.on('payment.failed', (response) => {
        showToast(response.error?.description || 'Membership payment failed. Please try again.', 'error');
      });
      payment.open();
    } catch (error) {
      showToast(error.message || 'Failed to initiate membership order', 'error');
    } finally {
      setSubscribingId(null);
    }
  };

  const cancel = async () => {
    if (!mySubscription?.id) return;
    if (!window.confirm('Are you sure you want to cancel your active membership? You will retain perks until the end of the billing period.')) return;
    try {
      setCancelling(true);
      await subscriptionService.cancelSubscription(mySubscription.id, { reason: 'Customer initiated cancellation' });
      showToast('Membership cancelled successfully', 'info');
      loadSubscriptions();
    } catch (error) {
      showToast(error.message || 'Failed to cancel subscription', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return { plans, mySubscription, loading, plansError, subscribingId, cancelling, subscribe, cancel };
}
