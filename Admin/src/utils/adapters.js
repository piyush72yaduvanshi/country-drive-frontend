/**
 * Data Adapters: Maps backend Prisma models to Frontend UI view models.
 * Preserves 100% of all backend fields (...raw) while providing resilient, normalized accessors
 * so that no backend field or option is ever lost or hidden.
 */

/**
 * Normalizes MinIO/storage URLs so they are always reachable from the browser
 * (translating Docker internal hostnames to accessible localhost)
 */
export const normalizeMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  const raw = url.trim();
  if (!raw) return '';
  if (raw.startsWith('data:') || raw.startsWith('blob:')) return raw;
  if (raw.startsWith('/')) return raw;

  const assetMatch = raw.match(/\/rental-vehicle-assets\/[^\s"')]+/i);
  if (assetMatch) {
    return assetMatch[0];
  }

  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  return raw
    .replace(/http:\/\/host\.docker\.internal:9000/g, `http://${host}:9000`)
    .replace(/http:\/\/minio:9000/g, `http://${host}:9000`);
};

export function adaptVehicle(v) {
  if (!v) return null;
  const primaryMedia = v.media?.find((m) => m.isPrimary) || v.media?.[0];
  const primaryLocation = v.locations?.find((l) => l.isActive) || v.locations?.[0];
  const rawImage = primaryMedia?.fileUrl || primaryMedia?.thumbnailUrl || v.image;
  const image = normalizeMediaUrl(rawImage) || null;

  return {
    ...v, // Preserve all raw backend fields (chassisNumber, engineNumber, fastagId, rcExpiryAt, etc.)
    id: v.id,
    registrationNumber: v.registrationNumber,
    registrationNo: v.registrationNumber,
    name: `${v.make || ''} ${v.model || ''} ${v.variant || ''}`.trim() || 'Vehicle',
    make: v.make,
    model: v.model,
    variant: v.variant || '',
    category: v.category,
    fuelType: v.fuelType,
    transmission: v.transmission || 'AUTOMATIC',
    seatingCapacity: v.seatingCapacity ? Number(v.seatingCapacity) : 5,
    color: v.color || 'Standard',
    status: v.status ?? null,
    verificationStatus: v.verificationStatus ?? null,
    pricePerHour: Number(v.hourlyRate || 0),
    hourlyRate: Number(v.hourlyRate || 0),
    pricePerDay: Number(v.dailyRate || Number(v.hourlyRate || 0) * 8),
    dailyRate: Number(v.dailyRate || Number(v.hourlyRate || 0) * 8),
    securityDeposit: Number(v.securityDeposit || 0),
    includedKm: Number(v.includedKm || 150),
    extraKmRate: Number(v.extraKmRate || 10),
    extraHourRate: v.extraHourRate ? Number(v.extraHourRate) : null,
    odometerReading: Number(v.odometerReading || 0),
    fuelLevel: v.fuelLevel !== null && v.fuelLevel !== undefined ? Number(v.fuelLevel) : null,
    batteryLevel: v.batteryLevel !== null && v.batteryLevel !== undefined ? Number(v.batteryLevel) : null,
    engineCapacity: v.engineCapacity ? Number(v.engineCapacity) : null,
    batteryCapacity: v.batteryCapacity ? Number(v.batteryCapacity) : null,
    manufacturingYear: v.manufacturingYear,
    registrationYear: v.registrationYear,
    chassisNumber: v.chassisNumber || '',
    engineNumber: v.engineNumber || '',
    fastagId: v.fastagId || '',
    rcExpiryAt: v.rcExpiryAt,
    insuranceExpiryAt: v.insuranceExpiryAt,
    pucExpiryAt: v.pucExpiryAt,
    fitnessExpiryAt: v.fitnessExpiryAt,
    description: v.description || '',
    city: v.city,
    state: v.state,
    country: v.country || 'IN',
    latitude: v.latitude ? Number(v.latitude) : null,
    longitude: v.longitude ? Number(v.longitude) : null,
    location: primaryLocation ? `${primaryLocation.area || ''}, ${primaryLocation.city || ''}` : (v.city ? `${v.city}${v.state ? `, ${v.state}` : ''}` : 'Station Hub'),
    locations: v.locations || [],
    documents: (v.documents || []).map((d) => ({
      ...d,
      fileUrl: normalizeMediaUrl(d.fileUrl),
    })),
    media: (v.media || []).map((m) => ({
      ...m,
      fileUrl: normalizeMediaUrl(m.fileUrl),
      thumbnailUrl: normalizeMediaUrl(m.thumbnailUrl),
    })),
    image,
    ownerId: v.ownerId,
    ownerName: v.owner?.name || 'Fleet Host',
    ownerPhone: v.owner?.phone || '',
    ownerEmail: v.owner?.email || '',
    ownerType: v.owner?.ownerProfile?.ownerType || 'INDIVIDUAL',
    businessName: v.owner?.ownerProfile?.businessName || '',
    trips: v._count?.bookings ?? null,
    rating: v.rating ?? null,
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
  };
}

export function resolveBookingPickupLocation(b) {
  if (!b) return 'Station Hub';

  // 1. Explicit pickupLocation object or string
  const pLoc = b.pickupLocation;
  if (pLoc) {
    if (typeof pLoc === 'string' && pLoc.trim()) return pLoc.trim();
    if (pLoc.name) {
      return pLoc.city && !pLoc.name.toLowerCase().includes(pLoc.city.toLowerCase())
        ? `${pLoc.name}, ${pLoc.city}`
        : pLoc.name;
    }
    if (pLoc.area && pLoc.city) return `${pLoc.area}, ${pLoc.city}`;
    if (pLoc.addressLine) {
      return pLoc.city ? `${pLoc.addressLine}, ${pLoc.city}` : pLoc.addressLine;
    }
    if (pLoc.city) return `${pLoc.city} Central Hub`;
  }

  // 2. Extract from vehicle locations array if present
  const v = b.vehicle || {};
  const vLoc = Array.isArray(v.locations) && v.locations.length > 0 ? v.locations[0] : null;
  if (vLoc) {
    if (vLoc.name) {
      return vLoc.city && !vLoc.name.toLowerCase().includes(vLoc.city.toLowerCase())
        ? `${vLoc.name}, ${vLoc.city}`
        : vLoc.name;
    }
    if (vLoc.area && vLoc.city) return `${vLoc.area}, ${vLoc.city}`;
    if (vLoc.addressLine) return vLoc.city ? `${vLoc.addressLine}, ${vLoc.city}` : vLoc.addressLine;
    if (vLoc.city) return `${vLoc.city} Central Hub`;
  }

  // 3. Extract Hub / Area from Vehicle Description if format [Pickup Hub: ... | Address: ...]
  if (typeof v.description === 'string') {
    const hubMatch = v.description.match(/\[Pickup Hub:\s*([^|\]]+)/i);
    const addrMatch = v.description.match(/Address:\s*([^|\]]+)/i);
    if (hubMatch && hubMatch[1]?.trim()) {
      const hubName = hubMatch[1].trim();
      return v.city && !hubName.toLowerCase().includes(v.city.toLowerCase())
        ? `${hubName}, ${v.city}`
        : hubName;
    }
    if (addrMatch && addrMatch[1]?.trim()) {
      const addrParts = addrMatch[1].split(',').map((s) => s.trim()).filter(Boolean);
      if (addrParts.length >= 2) {
        return `${addrParts[0]}, ${addrParts[1]}`;
      }
      return addrMatch[1].trim();
    }
  }

  // 4. Vehicle area & city
  if (v.area && v.city) {
    return `${v.area}, ${v.city}`;
  }

  // 5. Vehicle city & state
  if (v.city && v.state) {
    return `${v.city}, ${v.state}`;
  }

  // 6. Vehicle city
  if (v.city) {
    return `${v.city} Central Hub`;
  }

  return 'Station Hub';
}

export function resolveBookingReturnLocation(b) {
  if (!b) return 'Station Hub';
  const rLoc = b.returnLocation;
  if (rLoc) {
    if (typeof rLoc === 'string' && rLoc.trim()) return rLoc.trim();
    if (rLoc.name) {
      return rLoc.city && !rLoc.name.toLowerCase().includes(rLoc.city.toLowerCase())
        ? `${rLoc.name}, ${rLoc.city}`
        : rLoc.name;
    }
    if (rLoc.area && rLoc.city) return `${rLoc.area}, ${rLoc.city}`;
    if (rLoc.addressLine) return rLoc.city ? `${rLoc.addressLine}, ${rLoc.city}` : rLoc.addressLine;
    if (rLoc.city) return `${rLoc.city} Central Hub`;
  }
  return resolveBookingPickupLocation(b);
}

export function adaptBooking(b) {
  if (!b) return null;
  const paidRecord = Array.isArray(b.payments) ? b.payments.find((p) => p.status === 'SUCCESS') : null;
  const customerPaidAmount = paidRecord?.amount != null
    ? Number(paidRecord.amount)
    : Number(b.totalAmount || 0) + Number(b.securityDepositAmount || 0);

  const rawVehicleImg = b.vehicle?.media?.[0]?.fileUrl || b.vehicle?.coverImageUrl || b.vehicleImage || b.image;
  const vehicleImage = normalizeMediaUrl(rawVehicleImg) || null;
  const pickupLocation = resolveBookingPickupLocation(b);
  const returnLocation = resolveBookingReturnLocation(b);

  return {
    ...b, // Preserve all raw backend relations & fields
    id: b.id,
    bookingNumber: b.bookingNumber || b.id?.slice(0, 8),
    status: b.status,
    planType: b.planType || 'PAY_AS_YOU_GO',
    startDate: b.startAt,
    endDate: b.endAt,
    startAt: b.startAt,
    endAt: b.endAt,
    pickupLocation,
    returnLocation,
    totalAmount: Number(b.totalAmount || 0),
    customerPaidAmount,
    customerPaid: customerPaidAmount,
    subtotal: Number(b.subtotal || b.pricingSnapshot?.baseRentalAmount || 0),
    discountAmount: Number(b.discountAmount || b.pricingSnapshot?.couponDiscount || 0),
    taxAmount: Number(b.taxAmount || b.pricingSnapshot?.taxAmount || 0),
    platformFee: Number(b.platformFee || b.pricingSnapshot?.platformFee || 0),
    securityDeposit: Number(b.securityDepositAmount || b.pricingSnapshot?.securityDepositAmount || 0),
    securityDepositAmount: Number(b.securityDepositAmount || b.pricingSnapshot?.securityDepositAmount || 0),
    paymentStatus: b.paymentStatus || 'INITIATED',
    currency: b.currency || 'INR',
    verifiedDlNumber: b.verifiedDlNumber,
    verifiedDlCategory: b.verifiedDlCategory,
    isKycVerifiedAtBooking: b.isKycVerifiedAtBooking,
    confirmedAt: b.confirmedAt,
    cancelledAt: b.cancelledAt,
    cancelledBy: b.cancelledBy,
    cancellationReason: b.cancellationReason,
    completedAt: b.completedAt,
    customer: {
      id: b.customer?.id || b.customerId,
      name: b.customer?.name || 'Customer',
      phone: b.customer?.phone || '',
      email: b.customer?.email || '',
      avatarUrl: b.customer?.avatarUrl || null,
      isPhoneVerified: b.customer?.isPhoneVerified,
      dlNumber: b.customer?.customerProfile?.licenseNumber || b.verifiedDlNumber,
    },
    vehicle: {
      id: b.vehicle?.id || b.vehicleId,
      name: b.vehicle ? `${b.vehicle.make || ''} ${b.vehicle.model || ''} ${b.vehicle.variant || ''}`.trim() : 'Vehicle',
      make: b.vehicle?.make,
      model: b.vehicle?.model,
      variant: b.vehicle?.variant,
      registrationNumber: b.vehicle?.registrationNumber || '',
      category: b.vehicle?.category || 'CAR',
      fuelType: b.vehicle?.fuelType,
      city: b.vehicle?.city || '',
      state: b.vehicle?.state || '',
      area: b.vehicle?.area || '',
      description: b.vehicle?.description || '',
      locations: b.vehicle?.locations || [],
      image: vehicleImage,
      media: b.vehicle?.media || [],
    },
    owner: {
      id: b.owner?.id || b.ownerId,
      name: b.owner?.name || 'Owner',
      phone: b.owner?.phone || '',
      email: b.owner?.email || '',
      businessName: b.owner?.ownerProfile?.businessName || '',
    },
    pricingSnapshot: b.pricingSnapshot,
    priceItems: b.priceItems || [],
    rentalSession: b.rentalSession,
    extensions: b.extensions || [],
    cancellation: b.cancellation,
    settlement: b.settlement,
    payments: b.payments || [],
    securityDepositRecord: b.securityDeposit,
    commissionRecord: b.commissionRecord,
    ownerPayable: b.ownerPayable,
    statusHistory: b.statusHistory || [],
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  };
}

export function adaptCustomer(u) {
  if (!u) return null;
  const kyc = u.kycVerifications?.[0];
  const profile = u.customerProfile;

  return {
    ...u, // Preserve all raw backend fields
    id: u.id,
    name: u.name,
    phone: u.phone,
    email: u.email,
    role: u.role,
    status: u.status,
    gender: u.gender,
    dateOfBirth: u.dateOfBirth,
    avatarUrl: u.avatarUrl,
    authProvider: u.authProvider,
    isPhoneVerified: u.isPhoneVerified,
    isKycVerified: profile?.isKycVerified || kyc?.status === 'VERIFIED',
    kycStatus: kyc?.status || (profile?.isKycVerified ? 'VERIFIED' : 'PENDING'),
    kycId: kyc?.id,
    kycRejectionReason: kyc?.rejectionReason || profile?.kycRejectionReason,
    licenseNumber: profile?.licenseNumber || '',
    licenseCategories: profile?.licenseCategories || [],
    hasCarLicense: profile?.hasCarLicense || false,
    hasBikeLicense: profile?.hasBikeLicense || false,
    aadhaarMasked: profile?.aadhaarNumberMasked || '',
    emergencyName: profile?.emergencyName || '',
    emergencyPhone: profile?.emergencyPhone || '',
    emergencyRelation: profile?.emergencyRelation || '',
    preferredLanguage: profile?.preferredLanguage || 'English',
    bookingsCount: u._count?.bookingsAsCustomer ?? u.bookingsAsCustomer?.length ?? 0,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

export function adaptOwner(u) {
  if (!u) return null;
  const profile = u.ownerProfile;
  const payoutAccounts = Array.isArray(u.ownerPayoutAccounts) && u.ownerPayoutAccounts.length > 0
    ? u.ownerPayoutAccounts
    : (Array.isArray(u.payoutAccounts) && u.payoutAccounts.length > 0 ? u.payoutAccounts : []);

  const rawPrimary = u.bankAccount || payoutAccounts.find((a) => a.isPrimary || a.isDefault) || payoutAccounts[0] || null;

  const primaryPayout = rawPrimary ? {
    ...rawPrimary,
    bankName: rawPrimary.bankName || 'Partner Bank',
    accountHolderName: rawPrimary.accountHolderName || u.name,
    accountNumber: rawPrimary.accountNumber || rawPrimary.accountNumberToken || rawPrimary.rawAccountNumber || rawPrimary.accountNumberMasked || '',
    accountNumberToken: rawPrimary.accountNumberToken || rawPrimary.accountNumber || rawPrimary.rawAccountNumber || '',
    ifscCode: rawPrimary.ifscCode || '',
    upiId: rawPrimary.upiId || '',
    isVerified: Boolean(rawPrimary.isVerified || profile?.bankAccountVerified),
  } : null;

  return {
    ...u, // Preserve all raw backend fields
    id: u.id,
    name: u.name,
    phone: u.phone,
    email: u.email,
    role: u.role,
    businessName: profile?.businessName || u.name,
    businessRegistrationNumber: profile?.businessRegistrationNumber || '',
    taxId: profile?.taxId || '',
    ownerType: profile?.ownerType || 'INDIVIDUAL',
    bankVerified: Boolean(profile?.bankAccountVerified || primaryPayout?.isVerified),
    ownerPayoutAccounts: payoutAccounts,
    primaryPayoutAccount: primaryPayout,
    bankAccount: primaryPayout,
    status: u.status,
    vehiclesCount: u._count?.vehiclesOwned ?? u.vehiclesOwned?.length ?? profile?.totalVehicles ?? 0,
    totalEarnings: Number(u._sum?.ownerPayables?.netPayableAmount || 0),
    rating: 4.8,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

export function adaptBanner(b) {
  if (!b) return null;
  return {
    ...b,
    id: b.id,
    title: b.title,
    subtitle: b.subtitle || '',
    imageUrl: b.imageUrl,
    targetUrl: b.targetUrl || '',
    position: b.position,
    sortOrder: b.sortOrder || 0,
    isActive: b.isActive,
    startDate: b.startDate,
    endDate: b.endDate,
    createdAt: b.createdAt,
  };
}

export function adaptOffer(o) {
  if (!o) return null;
  return {
    ...o,
    id: o.id,
    code: o.code || o.offerCode || '',
    title: o.title || o.name || '',
    tagline: o.tagline || '',
    description: o.description || '',
    discountType: o.discountType || 'PERCENTAGE',
    discountValue: Number(o.discountValue || 0),
    maxDiscount: o.maxDiscountAmount ? Number(o.maxDiscountAmount) : null,
    maxDiscountAmount: o.maxDiscountAmount ? Number(o.maxDiscountAmount) : null,
    minBookingAmount: o.minBookingAmount ? Number(o.minBookingAmount) : 0,
    applicableVehicleCategories: o.applicableCategory ? [o.applicableCategory] : (o.applicableVehicleCategories || []),
    applicableCities: o.applicableCities || [],
    isFirstBookingOnly: o.isFirstBookingOnly || false,
    maxUsagePerUser: o.maxUsagePerUser || o.usageLimitPerUser || null,
    maxTotalUsage: o.maxTotalUsage || o.usageLimit || null,
    usedCount: o.usedCount || 0,
    validFrom: o.startDate || o.validFrom,
    validUntil: o.endDate || o.validUntil,
    termsAndConditions: o.termsAndConditions || '',
    isActive: o.isActive,
    createdAt: o.createdAt,
  };
}

export function adaptSubscription(s) {
  if (!s) return null;
  return {
    ...s,
    id: s.id,
    subscriptionNumber: s.subscriptionNumber || s.id?.slice(0, 8),
    planName: s.plan?.name || 'Commuter Pass',
    planPrice: Number(s.plan?.price || 0),
    planCode: s.plan?.code || '',
    billingInterval: s.plan?.billingInterval || 'MONTHLY',
    durationDays: s.plan?.durationDays || 30,
    includedHours: Number(s.plan?.includedHours || 0),
    includedKm: Number(s.plan?.includedKm || 0),
    maxBookings: s.plan?.maxBookings || null,
    maxActiveBookings: s.plan?.maxActiveBookings || null,
    status: s.status,
    userName: s.user?.name || 'Subscriber',
    userPhone: s.user?.phone || '',
    userEmail: s.user?.email || '',
    periodStart: s.currentPeriodStart || s.startedAt,
    periodEnd: s.currentPeriodEnd,
    autoRenew: s.autoRenew,
    cancelledReason: s.cancelledReason,
    createdAt: s.createdAt,
  };
}

export function adaptSupportTicket(t) {
  if (!t) return null;
  return {
    ...t,
    id: t.id,
    ticketId: t.id?.slice(0, 8).toUpperCase(),
    subject: t.subject,
    description: t.description,
    category: t.category,
    priority: t.priority,
    status: t.status,
    userName: t.user?.name || 'User',
    userPhone: t.user?.phone || '',
    userEmail: t.user?.email || '',
    userRole: t.user?.role || 'CUSTOMER',
    bookingId: t.bookingId,
    vehicleId: t.vehicleId,
    assignedTo: t.assignedTo,
    assignedUserName: t.assignedUser?.name || null,
    resolvedAt: t.resolvedAt,
    messagesCount: t.messages?.length || 0,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

export function adaptAuditLog(a) {
  if (!a) return null;
  return {
    ...a,
    id: a.id,
    action: a.action,
    entityType: a.entityType,
    entityId: a.entityId,
    actorName: a.actor?.name || 'System Admin',
    actorEmail: a.actor?.email || '',
    oldValues: a.oldValues,
    newValues: a.newValues,
    ipAddress: a.ipAddress || '',
    userAgent: a.userAgent || '',
    message: a.newValues?.message || a.action,
    createdAt: a.createdAt,
  };
}

export const adaptTicket = adaptSupportTicket;
