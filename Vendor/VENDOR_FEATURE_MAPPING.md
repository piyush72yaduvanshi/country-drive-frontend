# CountryDrive Vendor Panel – Feature Mapping & Component Architecture

This document maps all backend-supported features to their corresponding frontend modules, views, and components in `Frontend/Vendor`.

---

## 1. Architecture Overview

```
Frontend/Vendor/
├── app/
│   ├── layout.tsx                     # Root HTML/Body shell & typography
│   ├── page.tsx                       # Central Dashboard controller & layout shell
│   └── globals.css                    # Tailwind utility definitions
├── components/
│   ├── VendorSidebar.js               # Responsive sidebar navigation (Desktop + Mobile)
│   ├── OverviewTab.js                 # Dashboard Overview metrics & quick actions
│   ├── VehiclesTab.js                 # Fleet management, photo gallery, deletion flow
│   ├── AddVehicleModal.js             # 6-step vehicle onboarding wizard with MinIO uploads
│   ├── EditVehicleModal.js            # Vehicle specs & commercial rates modification
│   ├── BookingTab.js                  # Booking management, status filters, trip details
│   ├── EarningsTab.js                 # 80/20 revenue model & transaction ledger
│   ├── SettlementsTab.js              # Bank disbursements & double-entry settlement batches
│   ├── ReviewsTab.js                  # Customer reviews & official host reply thread
│   ├── NotificationsTab.js            # Real-time alerts feed & unread counters
│   ├── KycTab.js                      # Host identity, DL, Aadhaar, and biometric selfie
│   ├── VendorReportsAndSupportTab.js  # Support tickets, disputes, and fleet analytics
│   ├── VendorProfileAndSettingsTab.js # Partner profile, business credentials, preferences
│   └── InspectionModal.js             # Pickup & return condition audit checklists
└── lib/
    └── api.ts                         # Central API client with rate-limit protection
```

---

## 2. Feature Mapping Matrix

| Backend Domain | Feature Description | Primary Component | Associated Endpoints | Real Data Fields Displayed |
| :--- | :--- | :--- | :--- | :--- |
| **Authentication** | Host Session Management | `VendorSidebar.js`, `app/page.tsx` | `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` | Host Name, Phone, Email, Business Name, Verification State, Live JWT Token |
| **Dashboard Metrics** | High-level business overview | `OverviewTab.js`, `app/page.tsx` | `GET /vehicles/my-listings`, `GET /bookings` | Gross Revenue, 80% Host Share, 20% Platform Fee, Pending Payout, Active Trips |
| **Vehicle Fleet** | Fleet list, search, filters | `VehiclesTab.js` | `GET /vehicles/my-listings` | Make, Model, Variant, Reg Number, Category, Fuel Type, Transmission, Status |
| **Vehicle Creation** | 6-step onboarding wizard | `AddVehicleModal.js` | `POST /vehicles`, `POST /uploads/presigned-url`, `POST /vehicles/:id/photos` | Specs, pricing, security deposit, address, multi-angle photos uploaded to MinIO |
| **Photo Persistence** | Full photo gallery management | `VehiclesTab.js` | `POST /vehicles/:id/photos`, `DELETE /vehicles/:id/photos/:photoId` | High-res image display, primary photo badge, thumbnail slider, delete photo |
| **Vehicle Deletion** | Destructive deletion / deactivation | `VehiclesTab.js`, `app/page.tsx` | `DELETE /vehicles/:id` (fallback `PATCH /vehicles/:id`) | Confirmation modal, active booking safety warning, instant removal from UI |
| **Vehicle Editing** | Modify rates, telemetry & specs | `VehiclesTab.js` | `PATCH /vehicles/:id` | Hourly rate, daily rate, extra km rate, security deposit, odometer, fuel % |
| **Compliance Docs** | RC, Insurance, PUC inspection | `VehiclesTab.js` | `GET /vehicles/:id/documents` | Document type, status, expiry dates, preview modal, compliance checklist |
| **Booking Operations**| Booking list, status tracking | `BookingTab.js` | `GET /bookings`, `GET /bookings/:id` | Booking ID, Customer name, phone, trip dates, status badge, gross & net shares |
| **Active Rentals** | Real-time ongoing trips | `BookingTab.js`, `app/page.tsx` | `GET /rentals/:bookingId`, `GET /rentals/:bookingId/gps/latest` | Odometer, live status, allowed KM, inspect & return trigger, GPS telemetry |
| **Vehicle Inspections**| Handover & return audit | `InspectionModal.js` | `POST /rentals/:bookingId/pickup`, `POST /rentals/:bookingId/return` | Start/end odometer, fuel level, damage notes, extra km charges, late fees |
| **Earnings & 80/20** | Commercial model breakdown | `EarningsTab.js` | `GET /bookings`, `GET /payments/booking/:id` | 80% Host Share, 20% Platform Commission, transaction ledger, gross totals |
| **Settlements** | Bank transfers & ledger | `SettlementsTab.js` | `GET /payments/booking/:id` | Bank name, masked account number, IFSC, settled vs pending batches |
| **Reviews & Ratings** | Customer reviews & responses | `ReviewsTab.js` | `GET /vehicles/:id/reviews`, `POST /reviews/:reviewId/response` | Average rating, star breakdown (1-5), verified trip reviews, host response thread |
| **Notifications** | Alerts feed & unread badge | `NotificationsTab.js`, `VendorSidebar.js` | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | Activity title, message body, relative timestamp, category icon, unread dot |
| **Support & Disputes**| Tickets & resolution center | `VendorReportsAndSupportTab.js`| `GET /support/tickets`, `POST /support/tickets`, `GET /disputes` | Ticket ID, category, subject, status, creation date, raise dispute on booking |
| **Vendor Profile** | Partner identity & credentials | `VendorProfileAndSettingsTab.js` | `GET /auth/me`, `PATCH /auth/me` | Name, email, phone, business registration, GSTIN tax ID, yard address |
| **Host KYC** | Govt ID & biometric verification | `KycTab.js` | `GET /kyc/status`, `GET /kyc/documents`, `POST /kyc/documents`, `GET /kyc/selfie` | Driving licence, Aadhaar, facial liveness match, document upload & delete |

---

## 3. Navigation Structure & Sidebar Routing

The redesigned navigation uses state-driven tab switching preserving active component state and eliminating page reload latency:

```
[VendorSidebar]
├── FLEET & OVERVIEW
│   ├── overview               --> <OverviewTab />
│   ├── vehicles               --> <VehiclesTab />
│   └── add_vehicle_action     --> Opens <AddVehicleModal />
├── BOOKINGS & TRIPS
│   ├── bookings               --> <BookingsTab filter="ALL" />
│   ├── active_rentals         --> <BookingsTab filter="ACTIVE" />
│   └── inspections            --> <BookingsTab filter="INSPECTION" />
├── FINANCIALS
│   ├── earnings               --> <EarningsTab />
│   └── settlements            --> <SettlementsTab />
├── FEEDBACK & SUPPORT
│   ├── reviews                --> <ReviewsTab />
│   ├── notifications          --> <NotificationsTab />
│   └── support                --> <VendorReportsAndSupportTab />
└── ACCOUNT & COMPLIANCE
    ├── profile                --> <VendorProfileAndSettingsTab section="profile" />
    ├── kyc                    --> <KycTab />
    └── settings               --> <VendorProfileAndSettingsTab section="settings" />
```
