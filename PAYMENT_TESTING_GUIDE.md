# 💳 Razorpay Payment Testing Guide

## 🔑 Razorpay Test Credentials

```
Test Key ID:     rzp_test_TqnCg4VYTQZTCB
Test Key Secret: Io78nk1tM9FhWBZyHdciYDJS
```

**⚠️ Note**: Yeh **TEST mode** keys hain. Real payments nahi honge, sirf testing ke liye hain.

---

## ✅ Configuration Status

### Backend Configuration
**File**: `rental-vehicle-backend/.env`
```env
RAZORPAY_KEY_ID=rzp_test_TqnCg4VYTQZTCB
RAZORPAY_KEY_SECRET=Io78nk1tM9FhWBZyHdciYDJS
RAZORPAY_WEBHOOK_SECRET=YOUR_WEBHOOK_SECRET_HERE
PAYMENT_CURRENCY=INR
PAYMENT_TIMEOUT_MINUTES=30
```
✅ **Configured**

### User Frontend Configuration
**File**: `Country-drive/User/.env`
```env
VITE_API_BASE_URL=http://localhost:4000/api/v1
VITE_RAZORPAY_KEY_ID=rzp_test_TqnCg4VYTQZTCB
```
✅ **Configured**

### Admin Frontend Configuration
**File**: `Country-drive/Admin/.env`
```env
VITE_API_BASE_URL=/api/v1
VITE_RAZORPAY_KEY_ID=rzp_test_TqnCg4VYTQZTCB
```
✅ **Configured**

### Vendor Frontend Configuration
**File**: `Country-drive/Vendor/.env.local`
```env
NEXT_PUBLIC_API_URL=/api/v1
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_TqnCg4VYTQZTCB
```
✅ **Configured**

---

## 🧪 Test Payment Cards (Razorpay Test Mode)

### ✅ Successful Payment
```
Card Number:    4111 1111 1111 1111
CVV:            123
Expiry:         Any future date (e.g., 12/25)
Name:           Any name
```

### ❌ Failed Payment
```
Card Number:    4000 0000 0000 0002
CVV:            123
Expiry:         Any future date
```

### ⏳ Pending/Timeout Payment
```
Card Number:    4000 0000 0000 0077
CVV:            123
Expiry:         Any future date
```

### 🔒 OTP Required (3D Secure)
```
Card Number:    4000 0027 6000 0016
CVV:            123
Expiry:         Any future date
OTP:            123456 (Always works in test mode)
```

---

## 🚀 Testing Workflow

### Step 1: Start All Services
```bash
# Terminal 1 - Backend
cd rental-vehicle-backend
npm run dev

# Terminal 2 - User Frontend
cd Country-drive/User
npm run dev

# Terminal 3 - Admin Frontend
cd Country-drive/Admin
npm run dev

# Terminal 4 - Vendor Frontend
cd Country-drive/Vendor
npm run dev
```

### Step 2: Test Payment via Backend Direct API
**URL**: http://localhost:4000/api/v1/dev/razorpay-test

Yeh ek test page hai jo directly backend se Razorpay integration test karta hai.

**Shortcut URLs**:
- http://localhost:4000/test-payment
- http://localhost:4000/razorpay

### Step 3: Test Booking + Payment Flow

#### A. User Registration & Login
1. User frontend open karo: http://localhost:5173
2. Register with phone: +91XXXXXXXXXX
3. Login karo

#### B. Vehicle Selection
1. Browse available vehicles
2. Select a vehicle
3. Choose pickup/return dates & times

#### C. Create Booking
1. Booking form fill karo
2. KYC documents upload karo (if required)
3. "Proceed to Payment" click karo

#### D. Payment Process
1. Razorpay checkout modal open hoga
2. Test card details enter karo:
   - **Card**: 4111 1111 1111 1111
   - **CVV**: 123
   - **Expiry**: 12/25
3. "Pay" button click karo
4. Payment success hone par booking confirm ho jayega

---

## 🔍 Payment Flow Architecture

```
User Frontend (5173)
       ↓
    POST /api/v1/payments/create-order
       ↓
Backend (4000) - Creates Razorpay Order
       ↓
    Returns: { orderId, amount, currency, keyId }
       ↓
User Frontend - Opens Razorpay Checkout
       ↓
User enters card details
       ↓
Razorpay processes payment
       ↓
    Returns: { razorpay_payment_id, razorpay_order_id, razorpay_signature }
       ↓
    POST /api/v1/payments/verify
       ↓
Backend - Verifies HMAC Signature
       ↓
    If valid: Booking status → CONFIRMED
    If invalid: Payment rejected
```

---

## 📝 API Endpoints for Payment Testing

### 1. Create Payment Order
```http
POST /api/v1/payments/create-order
Authorization: Bearer <token>
Content-Type: application/json

{
  "bookingId": "booking-uuid-here"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "orderId": "order_xyz123",
    "amount": 5000,
    "amountInPaise": 500000,
    "currency": "INR",
    "keyId": "rzp_test_TqnCg4VYTQZTCB",
    "bookingNumber": "BK-2024-001"
  }
}
```

### 2. Verify Payment
```http
POST /api/v1/payments/verify
Authorization: Bearer <token>
Content-Type: application/json

{
  "bookingId": "booking-uuid-here",
  "razorpayOrderId": "order_xyz123",
  "razorpayPaymentId": "pay_abc456",
  "razorpaySignature": "signature-from-razorpay"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Payment verified and booking confirmed",
  "data": {
    "bookingId": "...",
    "bookingStatus": "CONFIRMED",
    "paymentStatus": "COMPLETED"
  }
}
```

### 3. Get Payment Details
```http
GET /api/v1/payments/booking/{bookingId}
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "data": {
    "bookingId": "...",
    "totalAmount": 5000,
    "platformFee": 1000,
    "ownerEarnings": 4000,
    "securityDeposit": 2000,
    "payments": [
      {
        "id": "...",
        "amount": 5000,
        "status": "COMPLETED",
        "gateway": "RAZORPAY",
        "gatewayOrderId": "order_xyz123",
        "gatewayPaymentId": "pay_abc456"
      }
    ]
  }
}
```

---

## 🧪 Postman Testing

### Import Collection
**File**: `rental-vehicle-backend/doc/payments.postman_collection.json`

1. Postman open karo
2. Import → File → Select `payments.postman_collection.json`
3. Collection me environment variables set karo:
   - `base_url`: http://localhost:4000/api/v1
   - `token`: Login karke token copy karo

### Test Sequence
1. **Register User** → Get token
2. **Create Booking** → Get bookingId
3. **Create Payment Order** → Get orderId, keyId
4. **Simulate Payment** (using test card)
5. **Verify Payment** → Booking confirmed

---

## 🔐 Security Features

### HMAC Signature Verification
Backend har payment ko verify karta hai using:
```
signature = HMAC-SHA256(orderId + "|" + paymentId, secret)
```

Agar signature match nahi karta, payment reject ho jata hai.

### Payment Timeout
- Default timeout: 30 minutes
- Unpaid bookings automatically expire
- Status changes: `PAYMENT_PENDING` → `CANCELLED`

### Webhook Security
Razorpay webhooks verify hote hain using webhook secret:
```env
RAZORPAY_WEBHOOK_SECRET=YOUR_WEBHOOK_SECRET_HERE
```

---

## 🎯 Testing Scenarios

### Scenario 1: Successful Payment
1. Create booking
2. Generate payment order
3. Use card: 4111 1111 1111 1111
4. Payment succeeds
5. Booking status: CONFIRMED ✅

### Scenario 2: Failed Payment
1. Create booking
2. Generate payment order
3. Use card: 4000 0000 0000 0002
4. Payment fails
5. Booking status: PAYMENT_PENDING ⏳
6. User can retry

### Scenario 3: Payment Timeout
1. Create booking
2. Generate payment order
3. DON'T complete payment
4. Wait 30 minutes
5. Booking auto-cancels
6. Status: CANCELLED ❌

### Scenario 4: Invalid Signature
1. Create booking
2. Generate payment order
3. Complete payment on Razorpay
4. Send wrong signature to verify endpoint
5. Payment rejected
6. Booking remains PAYMENT_PENDING

### Scenario 5: Double Payment Prevention
1. Create booking
2. Complete payment successfully
3. Try to pay again with same bookingId
4. Backend rejects: "Booking already paid"

---

## 🐛 Common Issues & Solutions

### Issue 1: "Razorpay key not found"
**Solution**: 
- Check `.env` files me `RAZORPAY_KEY_ID` properly set hai
- Backend restart karo after changing `.env`
- Frontend restart karo after changing `.env`

### Issue 2: "Payment verification failed"
**Solution**:
- Check backend logs for signature mismatch
- Ensure test secret key matches: `Io78nk1tM9FhWBZyHdciYDJS`
- Verify you're using test mode keys, not production

### Issue 3: CORS error during payment
**Solution**:
- Check `helmet.ts` me Razorpay domains allowed hain:
  - `https://checkout.razorpay.com`
  - `https://api.razorpay.com`
- Check CORS configuration allows frontend origin

### Issue 4: "Order not found"
**Solution**:
- Check booking exists and status is `PAYMENT_PENDING`
- Verify user is authenticated
- Check orderId from create-order response matches

### Issue 5: Frontend "keyId undefined"
**Solution**:
- Check frontend `.env` file has `VITE_RAZORPAY_KEY_ID` or `NEXT_PUBLIC_RAZORPAY_KEY_ID`
- Restart dev server after adding env variable
- Check browser console for the actual error

---

## 📊 Payment Monitoring

### Backend Logs
```bash
cd rental-vehicle-backend
npm run dev
```

Watch for:
- ✅ "Payment order created: order_xyz"
- ✅ "Payment verified successfully"
- ❌ "Payment verification failed: signature mismatch"
- ⚠️ "Booking payment timeout: booking_id"

### Database Queries
```sql
-- Check payment records
SELECT * FROM payments WHERE booking_id = 'your-booking-id';

-- Check booking status
SELECT id, booking_number, status, total_amount 
FROM bookings 
WHERE id = 'your-booking-id';

-- Check ledger entries (double-entry accounting)
SELECT * FROM ledger_entries WHERE booking_id = 'your-booking-id';
```

---

## 🎓 Testing Best Practices

1. **Always start with backend** - Frontend needs API to work
2. **Use test cards** - Real cards won't work in test mode
3. **Check browser console** - Frontend errors visible here
4. **Check backend logs** - Server-side errors visible here
5. **Use Postman** - Test APIs directly without frontend
6. **Test all scenarios** - Success, failure, timeout, retry
7. **Clear localStorage** - If login issues occur
8. **Check Network tab** - Verify API calls and responses

---

## 🔗 Useful Links

- **Razorpay Test Page**: http://localhost:4000/test-payment
- **Backend Health**: http://localhost:4000/api/v1/health
- **User App**: http://localhost:5173
- **Admin Panel**: http://localhost:5174
- **Vendor Dashboard**: http://localhost:3000
- **Razorpay Dashboard**: https://dashboard.razorpay.com/

---

## 📞 Quick Reference

### Test Card (Success)
```
4111 1111 1111 1111 | 123 | 12/25
```

### API Endpoints
```
POST /api/v1/payments/create-order
POST /api/v1/payments/verify
GET  /api/v1/payments/booking/:bookingId
```

### Environment Variables
```bash
# Backend
RAZORPAY_KEY_ID=rzp_test_TqnCg4VYTQZTCB
RAZORPAY_KEY_SECRET=Io78nk1tM9FhWBZyHdciYDJS

# Frontend (User/Admin - Vite)
VITE_RAZORPAY_KEY_ID=rzp_test_TqnCg4VYTQZTCB

# Frontend (Vendor - Next.js)
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_TqnCg4VYTQZTCB
```

---

**Happy Testing! 🎉**

Agar koi issue aaye to backend logs aur browser console check karo. Sab details wahan milegi.
