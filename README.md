# CountryDrive Frontend

CountryDrive's frontend repository contains three modern React applications connecting to the unified CountryDrive backend API:

| Portal | Role & Purpose | Local URL | Primary Tech Stack |
| --- | --- | --- | --- |
| **User** | Customer discovery, vehicle catalog, high-accuracy GPS distance calculation, instant checkout, KYC, booking management | <http://localhost:5173> | React 19, Vite, TailwindCSS, React Router |
| **Admin** | Operations panel for fleet approvals, real pickup hub management, customer KYC, booking lifecycle, payments & vendor bank details | <http://localhost:5174> | React, Vite, TailwindCSS |
| **Vendor** | Host Partner Central & Public Host Landing Page: Fleet listings, availability blocking, pre/post inspection hub, 80/20 earnings & bank settlements | <http://localhost:5175> | React 19, TypeScript, Vite, TailwindCSS 4 |

---

## What's New in this Release

### 1. Premium Public Host Landing Page (`/host` & `/`)
- **Brand Harmonization**: Redesigned to strictly match the CountryDrive User Website visual language using `#FF7900` (Primary Orange), `#102A43` (Dark Navy), `#FFF3E8` (Soft Orange), and `#F7F9FC` (Background). All legacy purple/violet gradients have been completely replaced.
- **Official Host Assets**:
  - `vendor-hero.png`: Features an Indian host partner with the live host app, a white SUV, blue scooter, and 3D status widgets.
  - `Vendor-Process.png`: Official 4-stage visual infographic (Register &rarr; Upload Specs & Photos &rarr; Verification Alerts &rarr; Key Handover & 80% Payout).
- **13 High-Conversion Sections**:
  1. Sticky Navigation Bar with responsive drawer & auth status detection.
  2. Hero Section with dynamic benefit badges.
  3. Real Backend Capabilities & Trust Strip.
  4. 4 Why Host With Us feature pillars.
  5. Interactive Host Earnings Calculator (Cars & Two-Wheelers with 80% net take-home and 20% platform charge).
  6. 4-Step Process Timeline with visual infographic.
  7. Supported Vehicle Categories (Hatchback, Sedan, SUV, Luxury, Scooty, Motorbike, EV).
  8. Real Host Dashboard Showcase Tabs (Overview, Fleet, Bookings, Inspections, Settlements).
  9. Comprehensive Requirements & Document Checklist (RC, Insurance, PUC, 6 Photos, Aadhaar/PAN KYC, Bank A/C).
  10. Partner Trust & Standards.
  11. 16-Question Searchable & Categorized FAQ Accordion.
  12. High-Impact Call to Action Banner.
  13. Complete Legal & Support Footer.
- **Seamless Auth Integration**: One-click switching between Landing Page, Registration (`/register`), Login (`/login`), and authenticated Vendor Dashboard (`/`) with full browser history (`popstate`) support.

### 2. User Portal Improvements
- **Real Backend Media Fetching**: Normalized MinIO/S3 storage URL resolution across vehicle cards, booking details, and customer reservation histories without broken placeholders.
- **High-Accuracy GPS Distance Calculation**: Fresh real-time GPS coordinate capture and distance calculation relative to the vehicle's assigned pickup hub with manual refresh.
- **Become a Host Integration**: Direct link in customer footer connecting to the Vendor Host portal.

### 3. Admin & Operational Sync
- **Pickup Hub Resolution**: Real location resolution across bookings and vehicle management.
- **Vendor Bank Account Visibility**: Secure display of vendor bank account numbers, account holder names, and IFSC codes for payment verification and settlements.
- **Data Synchronization**: Unified price calculation, coupon discounts, and deposit tracking matching backend database records.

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
│   └── public/uploads/        # Static banners, vehicle images, and vendor assets
├── Vendor/                    # Host Partner Central & Public Host Portal
│   ├── public/uploads/vendor/ # Deployed hero & process illustrations
│   └── src/
│       ├── components/
│       │   ├── HostLandingPage.jsx          # Public Host Landing Page
│       │   ├── VendorAuthScreen.jsx         # Host Login & Registration
│       │   ├── VendorSidebar.jsx            # Unified navy/orange navigation
│       │   ├── OverviewTab.jsx              # Earnings & fleet statistics
│       │   ├── VehiclesTab.jsx              # Fleet management
│       │   ├── BookingTab.jsx               # Active & upcoming bookings
│       │   ├── EarningsTab.jsx              # 80/20 earnings & bank details
│       │   ├── SettlementsTab.jsx           # Bank withdrawal & payout logs
│       │   ├── InspectionModal.jsx          # Digital pre-trip & return inspections
│       │   └── VendorLegalPage.jsx          # Partner terms & policies
│       ├── App.tsx                          # Vendor portal routing & state
│       └── index.css                        # Design tokens & color system
├── start-all.ps1              # Full-stack local dev launcher
└── stop-all.ps1               # Graceful container & service teardown
```

---

## Getting Started

### Prerequisites
- Windows 10/11 with PowerShell
- Node.js 20.19+ or 22.12+
- npm 10+
- Docker Desktop (for Postgres, Redis, MinIO, and Mailpit)
- Backend service running at `http://localhost:4000`

### Installation

Install dependencies in all three portals:

```powershell
cd D:\Downloads\CountryDrive\Frontend\Admin
npm install

cd ..\User
npm install

cd ..\Vendor
npm install
```

---

## Running the Applications

### Quick Start (All Services)
From the repository root:

```powershell
cd D:\Downloads\CountryDrive\Frontend
.\start-all.ps1
```

### Running Portals Individually
Ensure the backend API is running on port `4000`:

```powershell
# Customer Portal (Port 5173)
cd D:\Downloads\CountryDrive\Frontend\User
npm run dev

# Admin Operations Portal (Port 5174)
cd D:\Downloads\CountryDrive\Frontend\Admin
npm run dev

# Host Partner Central & Landing Page (Port 5175)
cd D:\Downloads\CountryDrive\Frontend\Vendor
npm run dev
```

---

## Production Build & Verification

Each application compiles with 0 errors:

```powershell
# Build User Portal
npm --prefix User run build

# Build Admin Portal
npm --prefix Admin run build

# Build Vendor Portal
npm --prefix Vendor run build
```

---

## Default Local Ports

| Service | Port | Endpoint |
| --- | --- | --- |
| User Frontend | `5173` | <http://localhost:5173> |
| Admin Frontend | `5174` | <http://localhost:5174> |
| Vendor Frontend | `5175` | <http://localhost:5175> |
| Public Host Landing | `5175` | <http://localhost:5175/host> |
| Backend API | `4000` | <http://localhost:4000/api/v1> |
| MinIO Storage Console | `9001` | <http://localhost:9001> |
| PostgreSQL | `5435` | `localhost:5435` |
| Redis | `6379` | `localhost:6379` |

---

## License & Copyright

&copy; 2026 CountryDrive Technologies. All rights reserved.
