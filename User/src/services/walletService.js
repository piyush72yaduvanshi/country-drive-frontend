import { apiClient } from './apiClient';

export const walletService = {
  /**
   * GET /api/v1/wallet
   * Get wallet balance, currency, status, and summary stats
   */
  async getWallet() {
    const res = await apiClient.get('/wallet');
    return res.data;
  },

  /**
   * POST /api/v1/wallet/add-money
   * Create Razorpay payment order for wallet top-up
   * @param {number} amount - Amount in INR (min 100, max 50000)
   */
  async addMoney(amount) {
    const res = await apiClient.post('/wallet/add-money', {
      amount: Number(amount),
    });
    return res.data;
  },

  /**
   * POST /api/v1/wallet/verify-payment
   * Verify Razorpay payment signature and credit wallet
   */
  async verifyPayment({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
    const res = await apiClient.post('/wallet/verify-payment', {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });
    return res.data;
  },

  /**
   * POST /api/v1/wallet/withdraw
   * Submit withdrawal request to bank account
   */
  async requestWithdrawal({ amount, bankAccountId }) {
    const res = await apiClient.post('/wallet/withdraw', {
      amount: Number(amount),
      bankAccountId: bankAccountId || undefined,
    });
    return res.data;
  },

  /**
   * GET /api/v1/wallet/transactions
   * Get paginated transaction history with optional type filter
   */
  async getTransactions(params = {}) {
    const res = await apiClient.get('/wallet/transactions', params);
    return res.data;
  },
};

