import React, { useState } from 'react';
import DriverSettings, { driverSettingsPayload, getDriverSettings } from './DriverSettings';
import {
  X,
  Car,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Image as ImageIcon,
  Upload,
  ShieldCheck,
  DollarSign,
  MapPin,
  Calendar,
  AlertTriangle,
  Loader2,
  FileText,
  Camera
} from 'lucide-react';
import { INDIAN_STATES_AND_CITIES, ALL_INDIAN_STATES } from '../data/indianLocations';
import LocationMapPicker from './common/LocationMapPicker';
import LiveCameraModal from './common/LiveCameraModal';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export default function AddVehicleModal({ onClose, onAddVehicle }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [previews, setPreviews] = useState({});
  const [liveCameraTarget, setLiveCameraTarget] = useState(null);

  // Zero fabricated defaults. Inputs remain empty until entered by vendor.
  const [formData, setFormData] = useState({
    ...getDriverSettings(),
    // Step 1: Specs
    make: '',
    model: '',
    variant: '',
    category: 'SUV',
    fuelType: 'PETROL',
    transmission: 'Manual',
    seatingCapacity: '',
    manufacturingYear: '',
    registrationYear: '',
    color: '',
    engineCapacity: '',
    batteryCapacity: '',
    description: '',

    // Step 2: Location
    state: '',
    city: '',
    area: '',
    addressLine: '',
    landmark: '',
    pincode: '',
    latitude: '',
    longitude: '',

    // Step 3: Regulatory
    registrationNumber: '',
    chassisNumber: '',
    engineNumber: '',
    fastagId: '',
    rcExpiryAt: '',
    insuranceExpiryAt: '',
    pucExpiryAt: '',
    fitnessExpiryAt: '',

    // Step 4: Pricing & Commercials
    hourlyRate: '',
    dailyRate: '',
    securityDeposit: '',
    includedKm: '',
    extraKmRate: '',
    extraHourRate: '',
    odometerReading: '',

    // Step 5: Files
    frontPhoto: null,
    rearPhoto: null,
    leftPhoto: null,
    rightPhoto: null,
    interiorPhoto: null,
    dashboardPhoto: null,
    rcFile: null,
    insuranceFile: null,
    pucFile: null,
    fitnessFile: null,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleStateSelect = (e) => {
    const nextState = e.target.value;
    setFormData((prev) => ({
      ...prev,
      state: nextState,
      city: '',
      latitude: '',
      longitude: '',
    }));
  };

  const handleCitySelect = (e) => {
    const val = e.target.value;
    setFormData((prev) => ({ ...prev, city: val, latitude: '', longitude: '' }));
  };

  const handleCoordinatesChange = (newLat, newLng) => {
    setFormData((prev) => ({
      ...prev,
      latitude: String(newLat),
      longitude: String(newLng),
    }));
  };

  const handleAddressDetected = (info) => {
    setFormData((prev) => ({
      ...prev,
      city: info.city || prev.city,
      state: info.state || prev.state,
      area: info.area || prev.area,
      addressLine: info.displayName || prev.addressLine,
      pincode: info.postcode || prev.pincode,
      latitude: info.lat !== undefined && info.lat !== null ? String(info.lat) : prev.latitude,
      longitude: info.lng !== undefined && info.lng !== null ? String(info.lng) : prev.longitude,
    }));
  };

  const handleFileChange = (e, fieldKey) => {
    const file = e.target.files?.[0];
    setError('');
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setError('File size must be 10 MB or less.');
      return;
    }
    setFormData((prev) => ({ ...prev, [fieldKey]: file }));

    if (file.type.startsWith('image/')) {
      const objUrl = URL.createObjectURL(file);
      setPreviews((prev) => ({ ...prev, [fieldKey]: objUrl }));
    }
  };

  const handleNextStep = () => {
    setError('');

    // Step 1 validation
    if (currentStep === 1) {
      if (!formData.make.trim()) {
        setError('Please enter Make / Manufacturer (e.g. Honda, Maruti, Hyundai).');
        return;
      }
      if (!formData.model.trim()) {
        setError('Please enter Vehicle Model (e.g. Activa, City, Swift).');
        return;
      }
      if (!formData.category) {
        setError('Please select a Vehicle Category.');
        return;
      }
      if (!formData.fuelType) {
        setError('Please select a Fuel Type.');
        return;
      }
    }

    // Step 2 validation
    if (currentStep === 2) {
      if (!formData.city.trim() || formData.city.trim().length < 2) {
        setError('Please specify a valid City (at least 2 characters).');
        return;
      }
      if (!formData.state.trim() || formData.state.trim().length < 2) {
        setError('Please specify a valid State (at least 2 characters).');
        return;
      }
      if (!formData.latitude || !formData.longitude) {
        setError('Set the exact pickup point using GPS or the map search so customers can navigate to it.');
        return;
      }
    }

    // Step 3 validation
    if (currentStep === 3) {
      const cleanReg = formData.registrationNumber.trim().toUpperCase();
      if (!cleanReg || cleanReg.length < 4) {
        setError('Registration Number is required (minimum 4 characters).');
        return;
      }
    }

    // Step 4 validation
    if (currentStep === 4) {
      try {
        driverSettingsPayload(formData);
      } catch (err) {
        setError(err.message);
        return;
      }
      if (!formData.hourlyRate || Number(formData.hourlyRate) <= 0) {
        setError('Please enter a valid hourly rate greater than 0.');
        return;
      }
    }

    setCurrentStep((prev) => Math.min(prev + 1, 6));
  };

  const handlePrevStep = () => {
    setError('');
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setSubmitting(true);

      const make = formData.make.trim();
      const model = formData.model.trim();
      const regNumber = formData.registrationNumber.trim().toUpperCase();

      const newVehiclePayload = {
        make,
        model,
        variant: formData.variant.trim(),
        registrationNumber: regNumber,
        category: formData.category,
        fuelType: formData.fuelType,
        transmission: formData.transmission || 'Manual',
        seatingCapacity: formData.seatingCapacity ? Number(formData.seatingCapacity) : undefined,
        manufacturingYear: formData.manufacturingYear ? Number(formData.manufacturingYear) : undefined,
        registrationYear: formData.registrationYear ? Number(formData.registrationYear) : undefined,
        color: formData.color.trim() || undefined,
        engineCapacity: formData.engineCapacity ? Number(formData.engineCapacity) : undefined,
        batteryCapacity: formData.batteryCapacity ? Number(formData.batteryCapacity) : undefined,
        description: (() => {
          let desc = formData.description ? formData.description.trim() : '';
          const pickupTag = `[Pickup Hub: ${formData.area || formData.city || 'Certified Hub'} | Address: ${formData.addressLine || ''} | Landmark: ${formData.landmark || ''} | Pincode: ${formData.pincode || ''}]`;
          return desc.includes('[Pickup Hub:') ? desc : `${pickupTag} ${desc}`.trim();
        })(),

        // Location
        city: formData.city.trim(),
        state: formData.state.trim(),
        latitude: formData.latitude ? Number(formData.latitude) : undefined,
        longitude: formData.longitude ? Number(formData.longitude) : undefined,

        // Regulatory & Compliance
        chassisNumber: formData.chassisNumber.trim() || undefined,
        engineNumber: formData.engineNumber.trim() || undefined,
        fastagId: formData.fastagId.trim() || undefined,
        rcExpiryAt: formData.rcExpiryAt || undefined,
        insuranceExpiryAt: formData.insuranceExpiryAt || undefined,
        pucExpiryAt: formData.pucExpiryAt || undefined,
        fitnessExpiryAt: formData.fitnessExpiryAt || undefined,

        // Commercials
        hourlyRate: Number(formData.hourlyRate),
        ...driverSettingsPayload(formData),
        dailyRate: formData.dailyRate ? Number(formData.dailyRate) : undefined,
        securityDeposit: formData.securityDeposit ? Number(formData.securityDeposit) : undefined,
        includedKm: formData.includedKm ? Number(formData.includedKm) : undefined,
        extraKmRate: formData.extraKmRate ? Number(formData.extraKmRate) : undefined,
        extraHourRate: formData.extraHourRate ? Number(formData.extraHourRate) : undefined,
        odometerReading: formData.odometerReading ? Number(formData.odometerReading) : undefined,

        // Files
        photoFiles: [
          formData.frontPhoto,
          formData.rearPhoto,
          formData.leftPhoto,
          formData.rightPhoto,
          formData.interiorPhoto,
          formData.dashboardPhoto,
        ].filter((f) => f && typeof f === 'object'),

        documentFiles: {
          rcFile: formData.rcFile,
          insuranceFile: formData.insuranceFile,
          pucFile: formData.pucFile,
          fitnessFile: formData.fitnessFile,
        },
      };

      await onAddVehicle(newVehiclePayload);
    } catch (err) {
      setError(err?.message || 'Failed to submit vehicle listing. Please check required fields.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#FF7A00] focus:ring-1 focus:ring-[#FF7A00]';

  const labelClass = 'mb-1 block text-xs font-semibold text-slate-700';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-50 text-[#FF7A00] border border-orange-100">
              <Car size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                List New Vehicle on Fleet
              </h3>
              <p className="text-[11px] text-slate-500">
                Step {currentStep} of 6 • Complete vehicle data, compliance dates & upload documents
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Wizard Step Indicator */}
        <div className="grid grid-cols-6 border-b border-slate-200 bg-slate-50/50 text-[11px] font-semibold text-center">
          {[
            { step: 1, label: 'Specs' },
            { step: 2, label: 'Location' },
            { step: 3, label: 'Regulatory' },
            { step: 4, label: 'Pricing' },
            { step: 5, label: 'Media' },
            { step: 6, label: 'Review' },
          ].map((s) => (
            <div
              key={s.step}
              className={`py-2 border-b-2 transition ${
                currentStep === s.step
                  ? 'border-[#FF7A00] text-[#FF7A00] bg-white font-bold'
                  : currentStep > s.step
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-slate-400'
              }`}
            >
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Wizard Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle size={15} className="shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Specs & Identity */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b">
                <Car size={15} className="text-[#FF7A00]" /> Vehicle Specifications
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>Make / Manufacturer *</label>
                  <input
                    type="text"
                    required
                    name="make"
                    value={formData.make}
                    onChange={handleChange}
                    placeholder="e.g. Honda, Maruti, Hyundai, Tata"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Model *</label>
                  <input
                    type="text"
                    required
                    name="model"
                    value={formData.model}
                    onChange={handleChange}
                    placeholder="e.g. Activa, Swift, Creta, City"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Variant / Trim</label>
                  <input
                    type="text"
                    name="variant"
                    value={formData.variant}
                    onChange={handleChange}
                    placeholder="e.g. 5g, VXi, SX(O), Standard"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Vehicle Category *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="HATCHBACK">HATCHBACK</option>
                    <option value="SEDAN">SEDAN</option>
                    <option value="SUV">SUV</option>
                    <option value="SCOOTY">SCOOTY (Two-Wheeler)</option>
                    <option value="MOTORBIKE">MOTORBIKE (Two-Wheeler)</option>
                    <option value="LUXURY">LUXURY</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Fuel Type *</label>
                  <select
                    name="fuelType"
                    value={formData.fuelType}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="PETROL">PETROL</option>
                    <option value="DIESEL">DIESEL</option>
                    <option value="EV">EV (Electric Vehicle)</option>
                    <option value="CNG">CNG</option>
                    <option value="HYBRID">HYBRID</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Transmission</label>
                  <select
                    name="transmission"
                    value={formData.transmission}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="Manual">Manual</option>
                    <option value="Automatic">Automatic</option>
                    <option value="CVT">CVT</option>
                    <option value="AMT">AMT</option>
                    <option value="Direct Drive">Direct Drive (EV)</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Seating Capacity</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    name="seatingCapacity"
                    value={formData.seatingCapacity}
                    onChange={handleChange}
                    placeholder="e.g. 5 (or 2 for Bike/Scooty)"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Body Color</label>
                  <input
                    type="text"
                    name="color"
                    value={formData.color}
                    onChange={handleChange}
                    placeholder="e.g. White, Black, Silver, Pearl Blue"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Manufacturing Year</label>
                  <input
                    type="number"
                    min="2000"
                    max={new Date().getFullYear() + 1}
                    name="manufacturingYear"
                    value={formData.manufacturingYear}
                    onChange={handleChange}
                    placeholder="e.g. 2023"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Registration Year</label>
                  <input
                    type="number"
                    min="2000"
                    max={new Date().getFullYear() + 1}
                    name="registrationYear"
                    value={formData.registrationYear}
                    onChange={handleChange}
                    placeholder="e.g. 2023"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Engine Capacity (cc)</label>
                  <input
                    type="number"
                    name="engineCapacity"
                    value={formData.engineCapacity}
                    onChange={handleChange}
                    placeholder="e.g. 1498 (Leave empty for EV)"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Battery Capacity (kWh)</label>
                  <input
                    type="number"
                    step="0.1"
                    name="batteryCapacity"
                    value={formData.batteryCapacity}
                    onChange={handleChange}
                    placeholder="e.g. 40.5 (For EV / Hybrid)"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Description & Features</label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe your vehicle features, audio system, condition, and pickup guidelines..."
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {/* STEP 2: Location & Hub */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b">
                <MapPin size={15} className="text-[#FF7A00]" /> Vehicle Location &amp; Pickup Station Hub
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* State Selection */}
                <div>
                  <label className={labelClass}>State / Union Territory *</label>
                  <select
                    name="state"
                    value={formData.state}
                    onChange={handleStateSelect}
                    className={inputClass}
                    required
                  >
                    <option value="">-- Select State --</option>
                    {ALL_INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* City Selection */}
                <div>
                  <label className={labelClass}>Operating City *</label>
                  {INDIAN_STATES_AND_CITIES[formData.state]?.cities ? (
                    <select
                      value={formData.city}
                      onChange={handleCitySelect}
                      className={inputClass}
                      required
                    >
                      <option value="">-- Select City in {formData.state} --</option>
                      {INDIAN_STATES_AND_CITIES[formData.state].cities.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                      <option value="CUSTOM">Other / Custom City</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="e.g. Jaipur, Mumbai, Bengaluru"
                      className={inputClass}
                    />
                  )}
                </div>

                {/* Custom city input if other is chosen */}
                {formData.city === 'CUSTOM' && (
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Custom City Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Enter city name..."
                      onChange={(e) => setFormData((p) => ({ ...p, city: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                )}

                {/* Pickup Area / Hub Name */}
                <div>
                  <label className={labelClass}>Pickup Area / Hub Name *</label>
                  <input
                    type="text"
                    required
                    name="area"
                    value={formData.area}
                    onChange={handleChange}
                    placeholder="e.g. Malviya Nagar, Airport Terminal 2, Indiranagar Hub"
                    className={inputClass}
                  />
                </div>

                {/* Pincode */}
                <div>
                  <label className={labelClass}>Pincode / Postal Code</label>
                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleChange}
                    placeholder="e.g. 302017"
                    maxLength={6}
                    className={inputClass}
                  />
                </div>

                {/* Detailed Street Address */}
                <div className="sm:col-span-2">
                  <label className={labelClass}>Full Street Address / Station Point</label>
                  <input
                    type="text"
                    name="addressLine"
                    value={formData.addressLine}
                    onChange={handleChange}
                    placeholder="e.g. Plot No 42, Opposite Metro Pillar 110, Main Road"
                    className={inputClass}
                  />
                </div>

                {/* Landmark */}
                <div className="sm:col-span-2">
                  <label className={labelClass}>Nearby Landmark</label>
                  <input
                    type="text"
                    name="landmark"
                    value={formData.landmark}
                    onChange={handleChange}
                    placeholder="e.g. Near World Trade Park / Railway Station Gate 3"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Interactive OpenStreetMap Coordinate Picker */}
              <LocationMapPicker
                latitude={formData.latitude}
                longitude={formData.longitude}
                initialAddress={`${formData.area ? formData.area + ', ' : ''}${formData.city ? formData.city + ', ' : ''}${formData.state || ''}`}
                onCoordinatesChange={handleCoordinatesChange}
                onAddressDetected={handleAddressDetected}
              />
            </div>
          )}

          {/* STEP 3: Regulatory Numbers & Expiries */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b">
                <ShieldCheck size={15} className="text-[#FF7A00]" /> Regulatory Numbers & Compliance Dates
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>Registration Number *</label>
                  <input
                    type="text"
                    required
                    name="registrationNumber"
                    value={formData.registrationNumber}
                    onChange={handleChange}
                    placeholder="e.g. DL-01-AB-1234"
                    className={`${inputClass} font-mono font-bold uppercase`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Chassis Number (VIN)</label>
                  <input
                    type="text"
                    maxLength={100}
                    name="chassisNumber"
                    value={formData.chassisNumber}
                    onChange={handleChange}
                    placeholder="e.g. MA1TA2BK8391024"
                    className={`${inputClass} font-mono uppercase`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Engine Number</label>
                  <input
                    type="text"
                    maxLength={100}
                    name="engineNumber"
                    value={formData.engineNumber}
                    onChange={handleChange}
                    placeholder="e.g. ENG-782194"
                    className={`${inputClass} font-mono uppercase`}
                  />
                </div>

                <div>
                  <label className={labelClass}>FASTag Tag ID</label>
                  <input
                    type="text"
                    maxLength={100}
                    name="fastagId"
                    value={formData.fastagId}
                    onChange={handleChange}
                    placeholder="e.g. FT-34982104"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div>
                  <label className={labelClass}>RC Valid Until</label>
                  <input
                    type="date"
                    name="rcExpiryAt"
                    value={formData.rcExpiryAt}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Insurance Expiry Date</label>
                  <input
                    type="date"
                    name="insuranceExpiryAt"
                    value={formData.insuranceExpiryAt}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>PUC Certificate Expiry</label>
                  <input
                    type="date"
                    name="pucExpiryAt"
                    value={formData.pucExpiryAt}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Fitness Certificate Expiry</label>
                  <input
                    type="date"
                    name="fitnessExpiryAt"
                    value={formData.fitnessExpiryAt}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Pricing & Commercials */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <DriverSettings values={formData} onChange={(key, value) => setFormData((previous) => ({ ...previous, [key]: value }))} />
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b">
                <DollarSign size={15} className="text-[#FF7A00]" /> Commercial Rental Rates & Deposit
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>Hourly Rental Rate (₹/hr) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    name="hourlyRate"
                    value={formData.hourlyRate}
                    onChange={handleChange}
                    placeholder="e.g. 250"
                    className={`${inputClass} font-bold font-mono`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Daily Rate (₹/day, 24h Commercial)</label>
                  <input
                    type="number"
                    min="1"
                    name="dailyRate"
                    value={formData.dailyRate}
                    onChange={handleChange}
                    placeholder="e.g. 2500"
                    className={`${inputClass} font-bold font-mono text-[#E56A00]`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Security Deposit (₹ Refundable)</label>
                  <input
                    type="number"
                    min="0"
                    name="securityDeposit"
                    value={formData.securityDeposit}
                    onChange={handleChange}
                    placeholder="e.g. 1000"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Included KM Allowance (KM/day)</label>
                  <input
                    type="number"
                    min="0"
                    name="includedKm"
                    value={formData.includedKm}
                    onChange={handleChange}
                    placeholder="e.g. 10"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Extra KM Rate (₹/KM)</label>
                  <input
                    type="number"
                    min="1"
                    name="extraKmRate"
                    value={formData.extraKmRate}
                    onChange={handleChange}
                    placeholder="e.g. 15"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Extra Hour Rate (₹/hr)</label>
                  <input
                    type="number"
                    min="1"
                    name="extraHourRate"
                    value={formData.extraHourRate}
                    onChange={handleChange}
                    placeholder="e.g. 350"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Current Odometer Reading (KM)</label>
                  <input
                    type="number"
                    min="0"
                    name="odometerReading"
                    value={formData.odometerReading}
                    onChange={handleChange}
                    placeholder="e.g. 12000"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Photos & Compliance Documents */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b">
                <ImageIcon size={15} className="text-[#FF7A00]" /> Vehicle Photos & Mandatory Documents
              </h4>

              {/* Photo Uploads */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { key: 'frontPhoto', label: 'Front Angle (Primary)' },
                  { key: 'rearPhoto', label: 'Rear Angle' },
                  { key: 'leftPhoto', label: 'Left Side' },
                  { key: 'rightPhoto', label: 'Right Side' },
                  { key: 'interiorPhoto', label: 'Interior Cabin' },
                  { key: 'dashboardPhoto', label: 'Dashboard / Odometer' },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="relative border border-dashed border-slate-300 rounded-xl p-2.5 bg-slate-50 text-center hover:bg-slate-100/70 transition flex flex-col justify-between h-36"
                  >
                    {previews[item.key] ? (
                      <div className="h-20 w-full rounded-lg overflow-hidden bg-white mb-1.5 border border-slate-200">
                        <img
                          src={previews[item.key]}
                          alt={item.label}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center flex-1 py-1 text-slate-400">
                        <Upload size={18} className="mb-1 text-slate-400" />
                        <span className="text-[10px] text-slate-500 font-medium">{item.label}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-1 justify-center mt-1">
                      <button
                        type="button"
                        onClick={() => setLiveCameraTarget({ key: item.key, label: item.label, isDoc: false })}
                        className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-[#E56A00] bg-orange-50 border border-orange-200 py-1 px-1.5 rounded hover:bg-orange-100 transition shadow-xs"
                        title="Live camera capture"
                      >
                        <Camera size={10} />
                        <span>Live</span>
                      </button>

                      <label className="cursor-pointer text-[9.5px] font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 py-1 px-1.5 rounded shadow-xs">
                        {formData[item.key] ? 'Change' : 'File'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileChange(e, item.key)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              {/* Document Uploads */}
              <div className="pt-2 border-t space-y-2">
                <span className="text-[11px] font-bold text-slate-800 block">
                  Compliance Document Scans (PDF / JPG)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: 'rcFile', label: 'Registration Certificate (RC)' },
                    { key: 'insuranceFile', label: 'Commercial Insurance Policy' },
                    { key: 'pucFile', label: 'PUC Certificate' },
                    { key: 'fitnessFile', label: 'Fitness Certificate (Commercial)' },
                  ].map((doc) => (
                    <div
                      key={doc.key}
                      className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <div className="flex items-center gap-2">
                        <FileText size={16} className="text-[#FF7A00] shrink-0" />
                        <div>
                          <p className="text-[11px] font-semibold text-slate-800">{doc.label}</p>
                          <p className="text-[10px] text-slate-400 truncate max-w-[130px]">
                            {formData[doc.key] ? (formData[doc.key].name || 'Document Saved') : 'Not selected'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setLiveCameraTarget({ key: doc.key, label: doc.label, isDoc: true })}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E56A00] bg-orange-50 border border-orange-200 py-1 px-2 rounded-lg hover:bg-orange-100 transition shadow-xs"
                          title="Capture document live with camera"
                        >
                          <Camera size={11} />
                          <span>Live</span>
                        </button>

                        <label className="cursor-pointer text-[10px] font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 py-1 px-2.5 rounded-lg shadow-xs">
                          {formData[doc.key] ? 'Replace' : 'Upload'}
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => handleFileChange(e, doc.key)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: Review & Final Submission */}
          {currentStep === 6 && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b">
                <CheckCircle2 size={15} className="text-emerald-600" /> Review Vehicle Listing Details
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">Make & Model</span>
                  <span className="font-bold text-slate-900">{formData.make} {formData.model}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">Registration #</span>
                  <span className="font-mono font-bold text-[#E56A00]">{formData.registrationNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">Category</span>
                  <span className="font-semibold text-slate-800">{formData.category}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">Fuel & Transmission</span>
                  <span className="font-semibold text-slate-800">{formData.fuelType} • {formData.transmission}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">Operating City</span>
                  <span className="font-semibold text-slate-800">{formData.city}, {formData.state}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">Hourly Rate</span>
                  <span className="font-bold text-emerald-700">₹{formData.hourlyRate} / hr</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">Daily Rate</span>
                  <span className="font-bold text-slate-800">{formData.dailyRate ? `₹${formData.dailyRate} / day` : 'Not set'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">Security Deposit</span>
                  <span className="font-bold text-slate-800">{formData.securityDeposit ? `₹${formData.securityDeposit}` : 'Not set (backend default applies)'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">Chassis / VIN</span>
                  <span className="font-mono text-slate-700">{formData.chassisNumber || 'Not provided'}</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-[11px] flex items-start gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-600 mt-0.5" />
                <div>
                  <span className="font-bold block">Ready for backend submission</span>
                  <span>
                    Your vehicle listing will be created with status DRAFT / PENDING_VERIFICATION. Once photos and documents are uploaded, Admin will inspect compliance before listing goes live.
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Wizard Footer Controls */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handlePrevStep}
                disabled={submitting}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700 font-semibold hover:bg-slate-50 transition flex items-center gap-1"
              >
                <ChevronLeft size={14} /> Back
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700 font-semibold hover:bg-slate-50 transition"
              >
                Cancel
              </button>
            )}

            {currentStep < 6 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="px-5 py-2 cd-vendor-brand-gradient text-white rounded-lg font-semibold hover:opacity-95 transition flex items-center gap-1 shadow-sm"
              >
                Next Step <ChevronRight size={14} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 disabled:opacity-50 transition flex items-center gap-1.5 shadow-sm"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                <span>{submitting ? 'Creating Listing & Uploading...' : 'Submit Vehicle Listing'}</span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Live Camera Modal for Fleet Photos & Documents */}
      <LiveCameraModal
        isOpen={Boolean(liveCameraTarget)}
        onClose={() => setLiveCameraTarget(null)}
        title={liveCameraTarget ? `Live Capture: ${liveCameraTarget.label}` : 'Live Camera Capture'}
        guidanceText={
          liveCameraTarget?.isDoc
            ? 'Align the physical document flat and clearly inside the frame.'
            : 'Capture a clear, well-lit photo of the vehicle angle.'
        }
        defaultFacingMode="environment"
        filenamePrefix={liveCameraTarget?.key || 'vehicle_media'}
        themeColor="#FF7900"
        onCapture={(file, dataUrl) => {
          if (liveCameraTarget) {
            setFormData((prev) => ({ ...prev, [liveCameraTarget.key]: file }));
            setPreviews((prev) => ({ ...prev, [liveCameraTarget.key]: dataUrl }));
          }
          setLiveCameraTarget(null);
        }}
      />
    </div>
  );
}
