# CountryDrive Vendor Panel – Backend API Inventory

This document provides a comprehensive inventory of all backend API endpoints available to Hosts / Vendors in the CountryDrive platform, their HTTP methods, authentication requirements, request/response formats, and exact mapping to frontend components.

---

## 1. Authentication & Profile Management

| Endpoint | Method | Auth / Role | Frontend Service Method | Purpose & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/auth/login` | `POST` | Public (`loginRateLimiter`: 5 req / 15 min) | `vendorApi.login(phone, password)` | Authenticate host using phone and password. Returns JWT token and User entity. |
| `/api/v1/auth/me` | `GET` | Bearer Token (`HOST`, `ADMIN`) | `vendorApi.getProfile()` | Retrieve authenticated host profile, email, business name, and KYC status. Used for smart token validation to avoid hitting login rate limit. |
| `/api/v1/auth/me` | `PATCH` | Bearer Token (`HOST`) | `vendorApi.updateProfile(data)` | Update host display name, email, or profile metadata. |
| `/api/v1/auth/change-password` | `POST` | Bearer Token (`HOST`) | `vendorApi.changePassword(old, new)` | Host password update. |
| `/api/v1/auth/logout` | `POST` | Bearer Token (`HOST`) | `vendorApi.logout()` | Invalidate server session & clear `vendor_token` in local storage. |

---

## 2. Vehicle Fleet Management

| Endpoint | Method | Auth / Role | Frontend Service Method | Purpose & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/vehicles/my-listings` | `GET` | Bearer Token (`HOST`) | `vendorApi.getVehicles()` | Retrieves all vehicles owned by the authenticated host (`where: { ownerId, deletedAt: null }`), including media photos and compliance documents. |
| `/api/v1/vehicles/:id` | `GET` | Public / Bearer Token | `vendorApi.getVehicle(id)` | Retrieves full vehicle specs, location coordinates, pricing rules, media gallery, and feature mappings. |
| `/api/v1/vehicles` | `POST` | Bearer Token (`HOST`) | `vendorApi.createVehicle(payload)` | Creates a new vehicle listing draft. Requires registration number, make, model, category, fuel type, transmission, hourly rate, security deposit, and city. |
| `/api/v1/vehicles/:id` | `PATCH` | Bearer Token (`HOST`, `ADMIN`) | `vendorApi.updateVehicle(id, payload)` | Updates vehicle pricing (hourly rate, daily rate, extra km rate), status (`AVAILABLE`, `MAINTENANCE`), telemetry, or specs. |
| `/api/v1/vehicles/:id` | `DELETE` | Bearer Token (`HOST`) | `vendorApi.deleteVehicle(id)` | **Backend Gap**: Backend does not register a `DELETE /vehicles/:id` route for hosts. Frontend invokes this, and on 404/405 falls back to `PATCH /vehicles/:id { status: 'MAINTENANCE' }` (deactivation) and records the issue. |

---

## 3. Storage, Photos & Vehicle Documents

| Endpoint | Method | Auth / Role | Frontend Service Method | Purpose & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/uploads/presigned-url` | `POST` | Bearer Token | `vendorApi.getPresignedUrl(options)` | Generates pre-signed MinIO / S3 PUT URL for direct binary upload. Supports categories `VEHICLE_PHOTO`, `VEHICLE_DOCUMENT`, `KYC_DOCUMENT`, `KYC_SELFIE`. |
| MinIO Pre-signed `uploadUrl` | `PUT` | Public S3 SigV4 | `vendorApi.uploadBinary(uploadUrl, file, type)` | Direct binary upload to MinIO storage bucket (`rental-vehicle-assets`). |
| `/api/v1/vehicles/:id/photos` | `POST` | Bearer Token (`HOST`) | `vendorApi.attachVehiclePhotos(id, photos)` | Persists uploaded photos to `VehicleMedia` in PostgreSQL. Accepts array of `{ fileUrl, storageKey, isPrimary, sortOrder }`. Minimum 4, maximum 10 photos per vehicle. |
| `/api/v1/vehicles/:id/photos/:photoId` | `DELETE` | Bearer Token (`HOST`) | `vendorApi.deleteVehiclePhoto(id, photoId)` | Deletes a listing photo from `VehicleMedia` and updates photo compliance count. |
| `/api/v1/vehicles/:id/documents` | `GET` | Bearer Token (`HOST`, `ADMIN`) | `vendorApi.getVehicleDocuments(id)` | Lists all uploaded compliance documents (RC, Insurance, PUC, Fitness) and returns `complianceChecklist` with verification statuses. |
| `/api/v1/vehicles/:id/documents` | `POST` | Bearer Token (`HOST`) | `vendorApi.uploadVehicleDocument(id, doc)` | Uploads RC, Insurance, or PUC document with document number, expiry date, and storageKey. |
| `/api/v1/vehicles/:id/documents/:docId` | `DELETE` | Bearer Token (`HOST`) | `vendorApi.deleteVehicleDocument(id, docId)` | Deletes a vehicle compliance document prior to admin approval. |

---

## 4. Bookings, Trips & Rentals

| Endpoint | Method | Auth / Role | Frontend Service Method | Purpose & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/bookings` | `GET` | Bearer Token (`HOST`) | `vendorApi.getBookings()` | Retrieves host-owned bookings (`where: { ownerId: userId }`), including pricing snapshots, vehicle details, rental sessions, and security deposits. |
| `/api/v1/bookings/:id` | `GET` | Bearer Token (`HOST`) | `vendorApi.getBooking(id)` | Detailed booking information, pricing breakdown, and pickup/return timestamps. |
| `/api/v1/bookings/:id/cancellation-quote` | `GET` | Bearer Token (`HOST`) | `vendorApi.getCancellationQuote(id)` | Preview cancellation fee and refundable amount prior to cancelling. |
| `/api/v1/bookings/:id/cancel` | `POST` | Bearer Token (`HOST`) | `vendorApi.cancelBooking(id, reason)` | Confirms booking cancellation with host cancellation reason. |
| `/api/v1/bookings/extensions/:id/approve` | `POST` | Bearer Token (`HOST`) | `vendorApi.approveExtension(id, approved, reason)` | Host accepts or rejects customer trip extension requests. |
| `/api/v1/rentals/:bookingId` | `GET` | Bearer Token (`HOST`) | `vendorApi.getRentalDetails(bookingId)` | Detailed rental session including start/end odometer, fuel levels, and inspection reports. |
| `/api/v1/rentals/:bookingId/pickup` | `POST` | Bearer Token (`HOST`) | `vendorApi.startPickupInspection(id, data)` | Pickup inspection: records start odometer, fuel level, and activates the live rental session. |
| `/api/v1/rentals/:bookingId/return` | `POST` | Bearer Token (`HOST`) | `vendorApi.completeInspection(id, data)` | Return inspection: records end odometer, fuel %, damages, triggers deposit release, and completes trip. |
| `/api/v1/rentals/:bookingId/gps/latest` | `GET` | Bearer Token (`HOST`) | `vendorApi.getGpsLatest(bookingId)` | Fetches real-time GPS telemetry (latitude, longitude, speed, heading, timestamp) for active rentals. |

---

## 5. Payments, Settlements & 80/20 Splits

| Endpoint | Method | Auth / Role | Frontend Service Method | Purpose & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/payments/booking/:bookingId` | `GET` | Bearer Token (`HOST`) | `vendorApi.getBookingPayment(bookingId)` | Retrieves payment records, security deposit status, and `ownerPayable` containing exact 80% host payout and 20% platform fee. |

---

## 6. Reviews & Customer Feedback

| Endpoint | Method | Auth / Role | Frontend Service Method | Purpose & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/vehicles/:vehicleId/reviews` | `GET` | Public / Bearer Token | `vendorApi.getVehicleReviews(vehicleId)` | Retrieves all verified customer reviews, average star rating, and rating distribution for a vehicle. |
| `/api/v1/rentals/:bookingId/reviews` | `GET` | Bearer Token (`HOST`) | `vendorApi.getBookingReview(bookingId)` | Retrieves review submitted for a specific completed booking. |
| `/api/v1/reviews/:reviewId/response` | `POST` | Bearer Token (`HOST`) | `vendorApi.respondToReview(reviewId, text)` | Host submits an official public response to a customer review. |

---

## 7. Support Tickets & Disputes

| Endpoint | Method | Auth / Role | Frontend Service Method | Purpose & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/support/tickets` | `GET` | Bearer Token (`HOST`) | `vendorApi.getSupportTickets()` | Lists support tickets created by the authenticated host. |
| `/api/v1/support/tickets` | `POST` | Bearer Token (`HOST`) | `vendorApi.createSupportTicket(payload)` | Creates a new support ticket with subject, description, category, and priority. |
| `/api/v1/support/tickets/:id` | `GET` | Bearer Token (`HOST`) | `vendorApi.getSupportTicketDetails(id)` | Retrieves ticket details and full conversation history. |
| `/api/v1/support/tickets/:id/messages` | `POST` | Bearer Token (`HOST`) | `vendorApi.addSupportTicketMessage(id, text)` | Adds host reply message to an existing support ticket thread. |
| `/api/v1/disputes` | `GET` | Bearer Token (`HOST`) | `vendorApi.getDisputes()` | Lists dispute mediation threads involving the host's bookings. |
| `/api/v1/rentals/:bookingId/disputes` | `POST` | Bearer Token (`HOST`) | `vendorApi.raiseDispute(bookingId, payload)` | Host files a formal dispute for damage, late return, or cleaning violations. |

---

## 8. Real-Time Notifications

| Endpoint | Method | Auth / Role | Frontend Service Method | Purpose & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/notifications` | `GET` | Bearer Token (`HOST`) | `vendorApi.getNotifications()` | Fetches paginated in-app notifications for bookings, payouts, and compliance. |
| `/api/v1/notifications/unread-count` | `GET` | Bearer Token (`HOST`) | `vendorApi.getUnreadNotificationCount()` | Returns numeric count of unread notifications for badge display in the sidebar. |
| `/api/v1/notifications/:id/read` | `PATCH` | Bearer Token (`HOST`) | `vendorApi.markNotificationAsRead(id)` | Marks a single notification as read. |
| `/api/v1/notifications/read-all` | `PATCH` | Bearer Token (`HOST`) | `vendorApi.markAllNotificationsAsRead()` | Clears all unread notification badges. |

---

## 9. Host KYC & Compliance Verification

| Endpoint | Method | Auth / Role | Frontend Service Method | Purpose & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/kyc/status` | `GET` | Bearer Token (`HOST`) | `vendorApi.getKycStatus()` | Retrieves overall KYC verification state, missing document checklist, and booking eligibility. |
| `/api/v1/kyc/documents` | `GET` | Bearer Token (`HOST`) | `vendorApi.getKycDocuments()` | Lists host's uploaded Driving Licence, Aadhaar, PAN, and passport documents. |
| `/api/v1/kyc/documents` | `POST` | Bearer Token (`HOST`) | `vendorApi.uploadKycDocument(doc)` | Registers uploaded identity document in backend KYC registry. |
| `/api/v1/kyc/documents/:docId` | `DELETE` | Bearer Token (`HOST`) | `vendorApi.deleteKycDocument(docId)` | Deletes a KYC document before final admin review. |
| `/api/v1/kyc/selfie` | `GET` | Bearer Token (`HOST`) | `vendorApi.getKycSelfie()` | Checks facial liveness match and selfie verification status. |
| `/api/v1/kyc/selfie` | `POST` | Bearer Token (`HOST`) | `vendorApi.uploadKycSelfie(data)` | Submits live selfie photo for facial biometric match. |
