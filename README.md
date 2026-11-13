# CountryDrive Frontend

CountryDrive's frontend repository contains three modern React applications connecting to the unified CountryDrive backend API:

| Portal | Role & Purpose | Local URL | Primary Tech Stack |
| --- | --- | --- | --- |
| **User** | Customer discovery, vehicle catalog, high-accuracy GPS distance calculation, instant checkout, KYC, booking management | <http://localhost:5173> | React 19, Vite, TailwindCSS, React Router |
| **Admin** | Operations panel for fleet approvals, real pickup hub management, customer KYC, booking lifecycle, payments & vendor bank details | <http://localhost:5174> | React, Vite, TailwindCSS |
| **Vendor** | Host Partner Central & Public Host Landing Page: Fleet listings, availability blocking, pre/post inspection hub, 80/20 earnings & bank settlements | <http://localhost:5175> | React 19, TypeScript, Vite, TailwindCSS 4 |

---

## What's New in this Release

### 1. Vendor Completed Rentals & Direct Host Payouts in Admin Portal
- **Completed Rentals & Settlements Hub (`PaymentsView.jsx`)**:
  - Live table of all `COMPLETED` vehicle rentals displaying Gross Rental, 20% CountryDrive Take Rate, and 80% Host Net Payable.
  - Displays host verified receiving bank details directly on each row with 1-click copy utilities for Account Number, IFSC, and UPI ID.
  - Filter pills for `All Completed`, `Pending Payout`, and `Paid`.
  - **1-Click "Pay Host" Modal**: Admin can enter the bank transfer UTR / Transaction Reference and disburse payment immediately. The system generates an `OwnerPayout` batch and updates `OwnerPayable` to `PAID`.
- **Quick Pay Host from Booking Details (`BookingDetailsModal.jsx`)**:
  - In the Commercial Split (80/20 Rule) tab, admin can disburse host earnings directly with one click for any completed booking.

### 2. Vendor Bank Details & One-Click Payout Disbursal in Admin Portal
- **Direct Payout Disbursal Modal**: Added a prominent, dedicated Vendor Bank Details card inside the Admin Disburse Payout modal with:
  - Account Number with 1-click copy button
  - IFSC Code with 1-click copy button
  - Bank Name & Account Holder Name
  - 1-click **"Copy All Details for NEFT / IMPS"** button formatted for immediate pasting into netbanking portals.
- **Auto-Fetching Fresh Bank Information**: Integrated fallback to `usersApi.getById(ownerId)` to automatically decrypt and retrieve the host's primary bank account if not present on the payout record.
- **Host Grid & Dossier Badges**:
  - Each owner card in the Hosts grid displays a clean bank badge (`SBI (••8080)`).
  - Clicking any host opens an expanded dossier with full account number, IFSC, UPI ID, and 1-click copy utilities.

### 2. Clean, Minimal & High-Conversion Host Landing Page
- **Clean Images Without Text Overlays**:
  - Removed clutter and text overlay badges overlapping `vendor-hero.png`. The panoramic hero illustration renders cleanly in an elegant rounded frame.
  - The 4-step workflow graphic `Vendor-Process.png` is displayed cleanly without redundant overlapping tags.
- **Simplified & Rewarding Earnings Calculator**:
  - Removed confusing platform commission deductions, math fine print, and formula clutter.
  - Simple selection: Car vs Two-Wheeler with clean category cards (Hatchback, Sedan, SUV, Scooty, Bike).
  - Single intuitive slider: **Days Available per Month** (4 to 30 days).
  - Big, bold estimated monthly earnings: **₹36,000 / month** with direct solid orange CTA: *"Start Listing Your Vehicle"*.
- **Official 3D Glossy Icons**:
  - Upgraded flat SVG icons to CountryDrive's official high-resolution 3D glossy icons (`Bright Orange Front-Facing Car Icon.png`, `Glowing Neon Orange Scooter Icon.png`, `Glossy Blue Rupee Icon1.png`, `Glossy Neon Orange Calendar Icon.png`, `Blue Shield Verification Badge1.png`, `Minimal Blue Headset Icon.png`, `Blue Steering Wheel Badge2.png`).
- **Solid User-Portal Style Buttons**:
  - Solid `#FF7900` Primary CTAs with `#E86B00` hover, active scaling, and subtle orange drop shadows.
  - Solid `#102A43` Dark Navy Secondary CTAs matching the User portal design standard.

### 3. User Portal & Platform Integrity
- **MySubscriptionCard Conflict Resolution**: Cleaned up merge conflict markers in `Frontend/User/src/components/MySubscriptionCard.jsx` to ensure clean zero-error production builds across all 3 portals.
- **High-Accuracy GPS Distance Calculation**: Fresh real-time GPS coordinate capture and distance calculation relative to the vehicle's assigned pickup hub with manual refresh.

---

## Repository Structure

```text
Frontend/
├── Admin/                     # Admin operations React portal
├── Country-Drive-Assests/     # Original source branding assets & infographics
│   └── vendor/
│       ├── vendor-hero.png
│       └── Vendor-Process.png
├── User/                      # Customer-facing rental web app
│   └── public/uploads/        # Static banners, vehicle images, and 3D icons
└── Vendor/                    # Host Partner Central & Public Host Portal
    └── public/uploads/        # Deployed hero, process illustrations & glossy icons
```

---

## Local Development Setup

### Prerequisites
- Node.js (v18+ recommended)
- Unified CountryDrive Backend API running on `http://localhost:4000`

### Starting the Applications

1. **User Portal**:
   ```bash
   cd Frontend/User
   npm install
   npm run dev
   # Runs on http://localhost:5173
   ```

2. **Admin Operations Portal**:
   ```bash
   cd Frontend/Admin
   npm install
   npm run dev
   # Runs on http://localhost:5174
   ```

3. **Vendor Host Portal & Landing Page**:
   ```bash
   cd Frontend/Vendor
   npm install
   npm run dev
   # Runs on http://localhost:5175
   ```

### Building for Production
```bash
npm --prefix Frontend/User run build
npm --prefix Frontend/Admin run build
npm --prefix Frontend/Vendor run build
```

---

## Brand Guidelines & Color Tokens

| Token | Hex Code | Purpose |
| --- | --- | --- |
| Primary Orange | `#FF7900` | Primary CTAs, active highlights, badges |
| Orange Hover | `#E86B00` | Button hover and pressed states |
| Soft Orange | `#FFF3E8` | Pill backgrounds, subtle badge fills |
| Dark Navy | `#102A43` | Headings, hero banners, dark contrast cards |
| Background | `#F7F9FC` | Clean neutral page canvas |
| Surface White | `#FFFFFF` | Card backgrounds, elevated components |
| Success Green | `#059669` | Earnings, verified status badges |
| Trust Blue | `#2563EB` | Customer safety & digital inspections |
