// Frontend/Vendor/data.js
// Production clean state connected to live backend database

export const VENDOR_DATA = {
  pricingRules: {
    ownerPercentage: 0.80,
    platformPercentage: 0.20,
    extraKmRate: 15,
    lateFeePerHour: 150
  },

  stats: {
    totalRevenue: 0,
    ownerEarnings: 0,
    platformCommission: 0,
    activeRentals: 0,
    totalVehicles: 0,
    pendingSettlement: 0
  },

  // Live database holds vehicles, bookings and ledger
  vehicles: [],
  bookings: [],
  ledger: []
};

export const calculateRevenueSplit = (grossAmount) => {
  const gross = Number(grossAmount) || 0;
  const ownerShare = Math.round(gross * 0.80 * 100) / 100;
  const platformShare = Math.round(gross * 0.20 * 100) / 100;
  return {
    gross,
    ownerShare,
    platformShare
  };
};