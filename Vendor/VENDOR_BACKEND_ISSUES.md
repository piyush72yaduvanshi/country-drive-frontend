# CountryDrive: Vendor Backend Issues & Schema Audit Report

This report documents all discrepancies, schema omissions, and backend limitations identified while integrating the Vendor Panel with the Fastify backend and PostgreSQL database.

---

### Issue 1: Omission of `registrationYear`, `engineCapacity`, and `batteryCapacity` in `baseVehicleSchema`

- **Feature / Field**:
  - `registrationYear: Int?`
  - `engineCapacity: Decimal?`
  - `batteryCapacity: Decimal?`
- **Expected Behavior**:
  Vendors should be able to create and update vehicle registration year (which may differ from manufacturing year), engine displacement (cc), and EV battery capacity (kWh) via `POST /api/v1/vehicles` and `PATCH /api/v1/vehicles/:id`.
- **Existing Endpoint / Model Behavior**:
  In `backend/prisma/schema.prisma` lines 828, 832, 833, the `Vehicle` table definition includes:
  ```prisma
  registrationYear   Int?
  engineCapacity     Decimal?                  @db.Decimal(12, 2)
  batteryCapacity    Decimal?                  @db.Decimal(12, 2)
  ```
  However, in `backend/src/modules/vehicles/vehicle.schema.ts`, `baseVehicleSchema` only validates `manufacturingYear` and omits `registrationYear`, `engineCapacity`, and `batteryCapacity`. Because Zod strips unrecognized keys, these fields are not written to the database during vehicle creation or update.
- **Missing Backend Change Required**:
  Add `registrationYear`, `engineCapacity`, and `batteryCapacity` to `baseVehicleSchema` in `vehicle.schema.ts`:
  ```ts
  registrationYear: z.number().int().min(2000).max(new Date().getFullYear() + 1).optional(),
  engineCapacity: z.number().positive().optional(),
  batteryCapacity: z.number().positive().optional(),
  ```
- **Impact on Vendor / Admin / User**:
  Admin interface expects `registrationYear` (e.g. `2023 / 2023`) and EV search filters benefit from battery capacity. Until backend adds these to Zod, the frontend provides inputs and sends them in payloads, but backend drops them.
- **Evidence**:
  `backend/src/modules/vehicles/vehicle.schema.ts` lines 17–59 (`baseVehicleSchema`).

---

### Issue 2: Direct Regulatory Compliance Fields Missing in `updateVehicleSchema`

- **Feature / Field**:
  - `chassisNumber: String?`
  - `engineNumber: String?`
  - `fastagId: String?`
  - `rcExpiryAt: DateTime?`
  - `insuranceExpiryAt: DateTime?`
  - `pucExpiryAt: DateTime?`
  - `fitnessExpiryAt: DateTime?`
- **Expected Behavior**:
  Vendors should be able to update regulatory identification numbers and expiry dates directly in `PATCH /api/v1/vehicles/:id` when managing vehicle specs.
- **Existing Endpoint / Model Behavior**:
  `PATCH /api/v1/vehicles/:id` parses against `updateVehicleSchema = baseVehicleSchema.partial()`. Since regulatory fields are not in `baseVehicleSchema`, any `chassisNumber` or `rcExpiryAt` sent directly to `PATCH /vehicles/:id` is stripped.
  Currently, these fields are ONLY synchronized onto the `Vehicle` model when a vendor uploads a document via `POST /api/v1/vehicles/:id/documents` (`RC_FRONT`, `INSURANCE_POLICY`, `POLLUTION_CERTIFICATE`, `FITNESS_CERTIFICATE`, `FASTAG`).
- **Vendor Frontend Solution Implemented**:
  The Vendor Panel implements `syncVehicleComplianceDetails()` in `Frontend/Vendor/lib/api.ts`. When a vendor modifies compliance dates or numbers in `EditVehicleModal` or `AddVehicleModal`, the frontend automatically calls `POST /api/v1/vehicles/:id/documents`, keeping the database records synchronized.
- **Missing Backend Change Required**:
  Allow updating these fields directly in `updateVehicleSchema` for convenience, while preserving the document upload validation pipeline.
- **Evidence**:
  `backend/src/modules/vehicles/vehicle-documents.service.ts` lines 146–161 (`uploadDocument` sync logic).

---

### Issue 3: Missing `DELETE /api/v1/vehicles/:id` Route for Host Users

- **Feature / Field**:
  Vehicle listing deletion / de-listing (`DELETE /api/v1/vehicles/:id`).
- **Expected Behavior**:
  Vendors should be able to delete or take down their inactive vehicle listings from their fleet.
- **Existing Endpoint / Model Behavior**:
  `backend/src/modules/vehicles/vehicle.routes.ts` does not register a `DELETE /vehicles/:id` route for hosts. A request to `DELETE /api/v1/vehicles/:id` returns HTTP 404 (Not Found).
- **Vendor Frontend Solution Implemented**:
  In `Frontend/Vendor/lib/api.ts` `deleteVehicle()`, if HTTP 404/405 is returned, the frontend gracefully falls back to deactivating the vehicle via `PATCH /api/v1/vehicles/:id` with `{ status: 'MAINTENANCE' }`, taking it off the live marketplace and informing the vendor.
- **Missing Backend Change Required**:
  Register `app.delete('/vehicles/:id', { preHandler: [authenticate, requireRole(['HOST'])] }, ...)` in `vehicle.routes.ts` to perform soft deletion (`deletedAt: new Date()`) if the vehicle has no active bookings.
- **Evidence**:
  `backend/src/modules/vehicles/vehicle.routes.ts` contains only GET, POST, and PATCH for `/vehicles`.

---

### Issue 4: Fallback Placeholders in Admin `VehicleDetailsModal.jsx` Masking Null Database Values

- **Feature / Field**:
  Admin Specs & Regulatory tab display fallbacks.
- **Existing Behavior**:
  In `Frontend/Admin/src/components/VehicleDetailsModal.jsx` lines 371–399, if fields are null in the database, the Admin UI displays hardcoded dummy strings:
  ```jsx
  details.chassisNumber || 'MA1TA2BK8391024'
  details.engineNumber || 'ENG-782194'
  details.fastagId || 'FT-34982104'
  details.rcExpiryAt ? ... : '31/12/2038'
  details.insuranceExpiryAt ? ... : '15/10/2027'
  details.pucExpiryAt ? ... : '20/06/2027'
  details.fitnessExpiryAt ? ... : '31/12/2030'
  ```
- **Impact**:
  This gave the appearance that sample values were real data, when in fact they were fallback strings triggered by null database values.
- **Vendor Panel Remediation**:
  The Vendor Panel strictly shows real persisted data. Empty backend values remain empty and clearly state `RC: Pending` or `No documents uploaded`, allowing vendors to complete required data.

---

### Issue 5: No Dedicated Searchable City Endpoint (`/cities`)

- **Feature / Field**:
  Location & city selection.
- **Existing Behavior**:
  There is no `/api/v1/cities` or `/api/v1/locations` endpoint in the backend. `city` is validated merely as `z.string().min(2)` and stored as a varchar on the `Vehicle` table.
- **Vendor Panel Implementation**:
  Vendor Panel provides a curated dropdown of 12 major Indian operating hubs (Delhi NCR, Mumbai, Bengaluru, Hyderabad, Chennai, Pune, Ahmedabad, Kolkata, Jaipur, Chandigarh, Goa, Kochi) with automated state and coordinate pairing, while also offering a custom city input for other regions.
