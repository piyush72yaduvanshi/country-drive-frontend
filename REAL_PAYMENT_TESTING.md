# 💳 Real Payment Testing Guide

## ✅ Test Routes Removed

Test routes (`/dev/razorpay-test`) ko completely remove kar diya gaya hai kyunki aap real Razorpay keys se test kar rahe ho.

---

## 🔑 Configured Real Razorpay Keys

```env
RAZORPAY_KEY_ID=rzp_test_TqnCg4VYTQZTCB
RAZORPAY_KEY_SECRET=Io78nk1tM9FhWBZyHdciYDJS
```

**Note**: Yeh real test keys hain jo actual Razorpay integration test karte hain.

---

## 🚀 How to Test Real Payment Flow

### Step 1: Start Backend
```bash
cd d:\Contry_drive\rental-vehicle-backend
npm run dev
```

✅ Backend running at: http://localhost:4000

---

### Step 2: Start User Frontend
```bash
cd d:\Contry_drive\Country-drive\User
npm run dev
```

✅ User frontend at: http://localhost:5173

---

### Step 3: Complete Real Payment Flow

#### A. Register/Login
1. Open: http://localhost:5173
2. Register with phone: +91XXXXXXXXXX
3. Create password & login
4. ✅ JWT token stored in localStorage

#### B. Browse & Select Vehicle
1. Browse available vehicles
2. Select pickup/return dates
3. Choose a vehicle
4. ✅ Vehicle details loaded

#### C. Create Booking
1. Fill booking form
2. Upload KYC documents (if required)
3. Click "Create Booking"
4. ✅ Booking created with status: `PAYMENT_PENDING`

#### D. Complete Payment
1. Click "Proceed to Payment"
2. **Real API call**: `POST /api/v1/payments/create-order`
3. Razorpay checkout modal opens
4. Enter test card details:
   - **Card**: 4111 1111 1111 1111
   - **CVV**: 123
   - **Expiry**: 12/25
5. Click "Pay"
6. **Real API call**: `POST /api/v1/payments/verify`
7. ✅ Booking confirmed!

---

## 💳 Test Cards (Razorpay Test Mode)

### ✅ Successful Payment
```
Card:   4111 1111 1111 1111
CVV:    123
Expiry: 12/25
```

### ❌ Failed Payment
```
Card:   4000 0000 0000 0002
CVV:    123
Expiry: 12/25
```

### 🔒 3D Secure (OTP Required)
```
Card:   4000 0027 6000 0016
CVV:    123
Expiry: 12/25
OTP:    123456
```

---

## 📝 Real API Endpoints

### 1. Create Payment Order (Authenticated)
```http
POST /api/v1/payments/create-order
Authorization: Bearer <JWT-token>
Content-Type: application/json

{
  "bookingId": "booking-uuid"
}

Response:
{
  "success": true,
  "data": {
    "orderId": "order_NXabc123def456",
    "amount": 5000,
    "amountInPaise": 500000,
    "currency": "INR",
    "keyId": "rzp_test_TqnCg4VYTQZTCB"
  }
}
```

---

### 2. Verify Payment (Authenticated)
```http
POST /api/v1/payments/verify
Authorization: Bearer <JWT-token>
Content-Type: application/json

{
  "bookingId": "booking-uuid",
  "razorpayOrderId": "order_NXabc123def456",
  "razorpayPaymentId": "pay_ABCxyz789012",
  "razorpaySignature": "a1b2c3d4e5f6..."
}

Response:
{
  "success": true,
  "message": "Payment verified and booking confirmed"
}
```

---

### 3. Get Payment Details (Authenticated)
```http
GET /api/v1/payments/booking/{bookingId}
Authorization: Bearer <JWT-token>

Response:
{
  "success": true,
  "data": {
    "totalAmount": 5000,
    "platformFee": 1000,
    "ownerEarnings": 4000,
    "securityDeposit": 2000,
    "payments": [...]
  }
}
```

---

## 🔍 Payment Flow Verification

### Backend Logs (Watch for these)
```
✅ Payment order created: order_NXabc123def456
✅ Payment verified successfully
✅ Booking confirmed: BK-2024-001
✅ Vehicle status updated: BOOKED
✅ Ledger entries created
```

### Database Check
```sql
-- Check payment record
SELECT * FROM payments 
WHERE booking_id = 'your-booking-id' 
ORDER BY created_at DESC;

-- Check booking status
SELECT id, booking_number, status, total_amount 
FROM bookings 
WHERE id = 'your-booking-id';

-- Check vehicle status
SELECT id, registration_number, status 
FROM vehicles 
WHERE id = 'your-vehicle-id';
```

---

## 🔐 Security Features (Already Active)

✅ **JWT Authentication** - Har payment API authenticated hai  
✅ **HMAC Signature Verification** - Payment tampering prevention  
✅ **Webhook Signature** - Razorpay webhook verified  
✅ **Payment Timeout** - 30 minutes expiry  
✅ **Double-Entry Accounting** - Platform fee + owner earnings tracked  
✅ **CORS Protection** - Only whitelisted origins allowed  

---

## 🧪 Testing Scenarios

### Scenario 1: Successful Payment
1. Create booking ✅
2. Initiate payment ✅
3. Use card: 4111 1111 1111 1111 ✅
4. Complete payment ✅
5. **Result**: Booking status = `CONFIRMED`, Vehicle status = `BOOKED`

---

### Scenario 2: Failed Payment
1. Create booking ✅
2. Initiate payment ✅
3. Use card: 4000 0000 0000 0002 ❌
4. Payment fails ❌
5. **Result**: Booking status = `PAYMENT_PENDING`, User can retry

---

### Scenario 3: Payment Timeout
1. Create booking ✅
2. Initiate payment ✅
3. DON'T complete payment ⏳
4. Wait 30 minutes ⏰
5. **Result**: Booking auto-cancelled, status = `CANCELLED`

---

### Scenario 4: Multiple Bookings
1. Create booking 1 ✅
2. Complete payment 1 ✅
3. Create booking 2 ✅
4. Complete payment 2 ✅
5. **Result**: Both bookings confirmed independently

---

## 🐛 Common Issues & Solutions

### Issue 1: "Token not found" Error
**Solution**: Login first, token auto-stored in localStorage

### Issue 2: "Booking not found"
**Solution**: Create booking first using `POST /api/v1/bookings`

### Issue 3: "Order verification failed"
**Solution**: 
- Check backend logs for signature mismatch
- Ensure Razorpay key secret is correct in backend `.env`

### Issue 4: CORS Error
**Solution**: 
- Check backend CORS config has frontend URL
- Restart backend after `.env` changes

### Issue 5: "Payment already completed"
**Solution**: Booking already paid, create new booking

---

## 📊 Postman Testing

### Import Collection
**File**: `rental-vehicle-backend/doc/payments.postman_collection.json`

### Test Sequence
1. **POST** `/auth/register` → Get token
2. **POST** `/bookings` → Get bookingId  
3. **POST** `/payments/create-order` → Get orderId
4. **Manually complete payment** on Razorpay checkout
5. **POST** `/payments/verify` → Booking confirmed

---

## 🎯 Quick Test Commands

### Test Health
```bash
curl http://localhost:4000/api/v1/health
```

### Test Create Order (Needs valid token & bookingId)
```bash
curl -X POST http://localhost:4000/api/v1/payments/create-order \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"bookingId":"YOUR_BOOKING_ID"}'
```

---

## ✅ Removed Files

| File | Status |
|------|--------|
| `src/modules/payments/razorpay-test.routes.ts` | ❌ Deleted |
| `public/razorpay-test.html` | ❌ Deleted |
| Import in `src/modules/index.ts` | ❌ Removed |
| Shortcuts in `src/app.ts` | ❌ Removed |

**Test routes completely removed. Sirf real payment endpoints available hain.**

---

## 🚀 Production Checklist

Before deploying to production:

- [ ] Update `NODE_ENV=production`
- [ ] Replace test keys with **LIVE keys**:
  ```env
  RAZORPAY_KEY_ID=rzp_live_XXXXXXXXXX
  RAZORPAY_KEY_SECRET=LIVE_SECRET_KEY
  RAZORPAY_WEBHOOK_SECRET=LIVE_WEBHOOK_SECRET
  ```
- [ ] Update frontend `.env` files with live key ID
- [ ] Enable HTTPS
- [ ] Set `COOKIE_SECURE=true`
- [ ] Test end-to-end on staging environment
- [ ] Configure Razorpay webhook URL in dashboard

---

## 📞 Quick Reference

### Test Card (Success)
```
4111 1111 1111 1111 | 123 | 12/25
```

### API Base URLs
```
Backend:  http://localhost:4000/api/v1
User:     http://localhost:5173
Admin:    http://localhost:5174
Vendor:   http://localhost:3000
```

### Real Payment Endpoints
```
POST /api/v1/payments/create-order    (Auth required)
POST /api/v1/payments/verify          (Auth required)
POST /api/v1/payments/webhook         (Razorpay webhook)
GET  /api/v1/payments/booking/:id     (Auth required)
```

---

**Ab sirf real payment flow use karo! Test routes removed.** ✅

Frontend se complete booking aur payment test karo properly authentication ke saath. 🚀
