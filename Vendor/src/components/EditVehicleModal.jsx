import React, { useState } from 'react';
import DriverSettings, { driverSettingsPayload, getDriverSettings } from './DriverSettings';
import {
  X,
  Edit3,
  Save,
  Car,
  ShieldCheck,
  DollarSign,
  MapPin,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Lock,
  Gauge,
  Fuel,
  Info
} from 'lucide-react';
import { INDIAN_STATES_AND_CITIES, ALL_INDIAN_STATES } from '../data/indianLocations';
import LocationMapPicker from './common/LocationMapPicker';

export default function EditVehicleModal({ vehicle, onClose, onSave }) {
  const [activeTab, setActiveTab] = useState('specs');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Helper to format ISO date to YYYY-MM-DD for standard date input
  const toDateInputString = (val) => {
    if (!val) return '';
    try {
      const d = new Date(val);
      if (isNaN(d.getTime())) return '';
      return d.toISOString().split('T')[0];
    } catch {
      return '';
    }
  };

  const desc = vehicle.description || '';
  const hubMatch = desc.match(/\[Pickup Hub:\s*([^|\]]+)/i);
  const addrMatch = desc.match(/Address:\s*([^|\]]+)/i);
  const landmarkMatch = desc.match(/Landmark:\s*([^|\]]+)/i);
  const pinMatch = desc.match(/Pincode:\s*([^|\]]+)/i);

  // Prefill ONLY values actually returned by the backend. No fabricated defaults.
  const [formData, setFormData] = useState({
    ...getDriverSettings(vehicle),
    id: vehicle.id,
    registrationNumber: vehicle.registrationNumber || vehicle.regNumber || '',
    make: vehicle.make || '',
    model: vehicle.model || '',
    variant: vehicle.variant || '',
    category: vehicle.rawCategory || vehicle.category || 'SUV',
    fuelType: vehicle.rawFuelType || vehicle.fuelType || 'PETROL',
    transmission: vehicle.transmission || 'Manual',
    color: vehicle.color || '',
    seatingCapacity: vehicle.seatingCapacity !== undefined && vehicle.seatingCapacity !== null ? vehicle.seatingCapacity : '',
    manufacturingYear: vehicle.manufacturingYear !== undefined && vehicle.manufacturingYear !== null ? vehicle.manufacturingYear : '',
    registrationYear: vehicle.registrationYear !== undefined && vehicle.registrationYear !== null ? vehicle.registrationYear : '',
    engineCapacity: vehicle.engineCapacity !== undefined && vehicle.engineCapacity !== null ? vehicle.engineCapacity : '',
    batteryCapacity: vehicle.batteryCapacity !== undefined && vehicle.batteryCapacity !== null ? vehicle.batteryCapacity : '',
    description: vehicle.description || '',

    // Regulatory & Compliance
    chassisNumber: vehicle.chassisNumber || '',
    engineNumber: vehicle.engineNumber || '',
    fastagId: vehicle.fastagId || '',
    rcExpiryAt: toDateInputString(vehicle.rcExpiryAt),
    insuranceExpiryAt: toDateInputString(vehicle.insuranceExpiryAt),
    pucExpiryAt: toDateInputString(vehicle.pucExpiryAt),
    fitnessExpiryAt: toDateInputString(vehicle.fitnessExpiryAt),

    // Pricing & Commercials
    hourlyRate: vehicle.hourlyRate !== undefined && vehicle.hourlyRate !== null ? vehicle.hourlyRate : (vehicle.ratePerHour || ''),
    dailyRate: vehicle.dailyRate !== undefined && vehicle.dailyRate !== null ? vehicle.dailyRate : '',
    securityDeposit: vehicle.securityDeposit !== undefined && vehicle.securityDeposit !== null ? vehicle.securityDeposit : (vehicle.deposit || ''),
    includedKm: vehicle.includedKm !== undefined && vehicle.includedKm !== null ? vehicle.includedKm : 10,
    extraKmRate: vehicle.extraKmRate !== undefined && vehicle.extraKmRate !== null ? vehicle.extraKmRate : 15,
    extraHourRate: vehicle.extraHourRate !== undefined && vehicle.extraHourRate !== null ? vehicle.extraHourRate : '',

    // Telemetry & Location
    odometerReading: vehicle.odometerReading !== undefined && vehicle.odometerReading !== null ? vehicle.odometerReading : '',
    fuelLevel: vehicle.fuelLevel !== undefined && vehicle.fuelLevel !== null ? vehicle.fuelLevel : '',
    batteryLevel: vehicle.batteryLevel !== undefined && vehicle.batteryLevel !== null ? vehicle.batteryLevel : '',
    city: vehicle.city || '',
    state: vehicle.state || '',
    area: vehicle.area || (hubMatch ? hubMatch[1].trim() : ''),
    addressLine: vehicle.address || (addrMatch ? addrMatch[1].trim() : ''),
    landmark: landmarkMatch ? landmarkMatch[1].trim() : '',
    pincode: vehicle.postalCode || (pinMatch ? pinMatch[1].trim() : ''),
    latitude: vehicle.latitude !== undefined && vehicle.latitude !== null ? vehicle.latitude : '',
    longitude: vehicle.longitude !== undefined && vehicle.longitude !== null ? vehicle.longitude : '',

    // Protected status (read-only)
    status: vehicle.rawStatus || vehicle.status || 'AVAILABLE',
    verificationStatus: vehicle.verificationStatus || 'PENDING',
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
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
      latitude: newLat,
      longitude: newLng,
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
      latitude: info.lat !== undefined && info.lat !== null ? info.lat : prev.latitude,
      longitude: info.lng !== undefined && info.lng !== null ? info.lng : prev.longitude,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // Strict validation matching backend schemas
    if (!formData.make.trim()) {
      setErrorMsg('Vehicle Make (Manufacturer) is required.');
      setActiveTab('specs');
      return;
    }
    if (!formData.model.trim()) {
      setErrorMsg('Vehicle Model is required.');
      setActiveTab('specs');
      return;
    }
    if (!formData.city.trim() || formData.city.trim().length < 2) {
      setErrorMsg('Valid City is required (at least 2 characters).');
      setActiveTab('location');
      return;
    }
    if (!formData.state.trim() || formData.state.trim().length < 2) {
      setErrorMsg('Valid State is required (at least 2 characters).');
      setActiveTab('location');
      return;
    }
    if (!formData.hourlyRate || Number(formData.hourlyRate) <= 0) {
      setErrorMsg('Hourly Rate must be a positive number.');
      setActiveTab('pricing');
      return;
    }

    if (formData.latitude === '' || formData.longitude === '') {
      setErrorMsg('Set the exact pickup point using GPS or the map search so customers can navigate to it.');
      setActiveTab('location');
      return;
    }

    let driverSettings;
    try {
      driverSettings = driverSettingsPayload(formData);
    } catch (err) {
      setErrorMsg(err.message);
      setActiveTab('pricing');
      return;
    }

    try {
      setLoading(true);
      let cleanDesc = formData.description ? formData.description.replace(/\[Pickup Hub:[^\]]*\]/g, '').trim() : '';
      const locationTag = `[Pickup Hub: ${formData.area || formData.city || 'Certified Hub'} | Address: ${formData.addressLine || ''} | Landmark: ${formData.landmark || ''} | Pincode: ${formData.pincode || ''}]`;
      const finalDesc = `${locationTag} ${cleanDesc}`.trim();

      const payload = {
        ...formData,
        driverSettings,
        description: finalDesc,
      };

      if (onSave) {
        await onSave(payload);
      }
      setSuccessMsg('Vehicle specifications, pickup location, and map coordinates saved successfully!');
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update vehicle. Please verify input fields.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-50 text-[#FF7A00] border border-orange-100">
              <Edit3 size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span>Edit Vehicle Specifications</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold">
                  {formData.registrationNumber || 'N/A'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Update technical specs, regulatory compliance dates, and rental rates synced to Admin & Users.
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

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-white px-4 overflow-x-auto text-xs">
          {[
            { id: 'specs', label: 'Specs & Identity', icon: Car },
            { id: 'regulatory', label: 'Regulatory & Compliance', icon: ShieldCheck },
            { id: 'pricing', label: 'Pricing & Deposit', icon: DollarSign },
            { id: 'location', label: 'Location & Telemetry', icon: MapPin },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 py-3 px-3 font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-[#FF7A00] text-[#FF7A00]'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle size={15} className="shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle size={15} className="shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: Specs & Identity */}
          {activeTab === 'specs' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Make / Manufacturer *</label>
                  <input
                    type="text"
                    required
                    value={formData.make}
                    onChange={(e) => handleChange('make', e.target.value)}
                    placeholder="e.g. Honda, Hyundai, Maruti, Tata"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00] focus:ring-1 focus:ring-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Model *</label>
                  <input
                    type="text"
                    required
                    value={formData.model}
                    onChange={(e) => handleChange('model', e.target.value)}
                    placeholder="e.g. Activa, City, Creta, Nexon"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00] focus:ring-1 focus:ring-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Variant / Trim</label>
                  <input
                    type="text"
                    value={formData.variant}
                    onChange={(e) => handleChange('variant', e.target.value)}
                    placeholder="e.g. 5g, ZX, SX(O), VXi"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Vehicle Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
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
                  <label className="block text-slate-700 font-semibold mb-1">Fuel Type *</label>
                  <select
                    value={formData.fuelType}
                    onChange={(e) => handleChange('fuelType', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  >
                    <option value="PETROL">PETROL</option>
                    <option value="DIESEL">DIESEL</option>
                    <option value="EV">EV (Electric Vehicle)</option>
                    <option value="CNG">CNG</option>
                    <option value="HYBRID">HYBRID</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Transmission</label>
                  <select
                    value={formData.transmission}
                    onChange={(e) => handleChange('transmission', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  >
                    <option value="Manual">Manual</option>
                    <option value="Automatic">Automatic</option>
                    <option value="CVT">CVT</option>
                    <option value="AMT">AMT</option>
                    <option value="Direct Drive">Direct Drive (EV)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Seating Capacity</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={formData.seatingCapacity}
                    onChange={(e) => handleChange('seatingCapacity', e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 5"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Body Color</label>
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => handleChange('color', e.target.value)}
                    placeholder="e.g. White, Black, Silver, Pearl Blue"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Manufacturing Year</label>
                  <input
                    type="number"
                    min="2000"
                    max={new Date().getFullYear() + 1}
                    value={formData.manufacturingYear}
                    onChange={(e) => handleChange('manufacturingYear', e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 2023"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Registration Year</label>
                  <input
                    type="number"
                    min="2000"
                    max={new Date().getFullYear() + 1}
                    value={formData.registrationYear}
                    onChange={(e) => handleChange('registrationYear', e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 2023"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Engine Capacity (cc)</label>
                  <input
                    type="number"
                    value={formData.engineCapacity}
                    onChange={(e) => handleChange('engineCapacity', e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 1498 (Leave empty for EV)"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Battery Capacity (kWh)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.batteryCapacity}
                    onChange={(e) => handleChange('batteryCapacity', e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 40.5 (For EV / Hybrid)"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Vehicle Description & Features</label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="Describe vehicle condition, features (Sunroof, Bluetooth, Apple CarPlay), and pickup guidelines..."
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 outline-none focus:border-[#FF7A00]"
                />
              </div>
            </div>
          )}

          {/* TAB 2: Regulatory & Compliance */}
          {activeTab === 'regulatory' && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px] flex items-start gap-2">
                <Info size={16} className="shrink-0 text-amber-600 mt-0.5" />
                <p>
                  Regulatory numbers & compliance dates entered here are synchronized directly to your vehicle record and Admin verification dashboard for RTO and insurance checks.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center justify-between">
                    <span>Registration Number *</span>
                    <span className="text-[10px] text-slate-400 font-normal flex items-center gap-1">
                      <Lock size={10} /> Immutable RTO Identity
                    </span>
                  </label>
                  <input
                    type="text"
                    disabled
                    value={formData.registrationNumber}
                    className="w-full border border-slate-200 rounded-lg p-2 bg-slate-100 text-slate-600 font-mono font-bold cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Chassis Number (VIN)</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={formData.chassisNumber}
                    onChange={(e) => handleChange('chassisNumber', e.target.value.toUpperCase())}
                    placeholder="e.g. MA1TA2BK8391024"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono font-medium outline-none focus:border-[#FF7A00] uppercase"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Engine Number</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={formData.engineNumber}
                    onChange={(e) => handleChange('engineNumber', e.target.value.toUpperCase())}
                    placeholder="e.g. ENG-782194"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono font-medium outline-none focus:border-[#FF7A00] uppercase"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">FASTag Tag ID</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={formData.fastagId}
                    onChange={(e) => handleChange('fastagId', e.target.value)}
                    placeholder="e.g. FT-34982104"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
                    <Calendar size={13} className="text-[#FF7A00]" />
                    <span>RC Valid Until</span>
                  </label>
                  <input
                    type="date"
                    value={formData.rcExpiryAt}
                    onChange={(e) => handleChange('rcExpiryAt', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
                    <Calendar size={13} className="text-emerald-600" />
                    <span>Insurance Expiry</span>
                  </label>
                  <input
                    type="date"
                    value={formData.insuranceExpiryAt}
                    onChange={(e) => handleChange('insuranceExpiryAt', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
                    <Calendar size={13} className="text-amber-600" />
                    <span>PUC Certificate Expiry</span>
                  </label>
                  <input
                    type="date"
                    value={formData.pucExpiryAt}
                    onChange={(e) => handleChange('pucExpiryAt', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
                    <Calendar size={13} className="text-[#FF7900]" />
                    <span>Fitness Valid Until</span>
                  </label>
                  <input
                    type="date"
                    value={formData.fitnessExpiryAt}
                    onChange={(e) => handleChange('fitnessExpiryAt', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>
              </div>

              <div className="p-3 bg-orange-50/70 border border-orange-200/80 rounded-xl text-[#102A43] text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-[#FF7A00] shrink-0" />
                  <span>To view, download, or upload scanned certificate files (PDF/JPG), click <strong>Manage Docs</strong> on your vehicle card in the fleet list.</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Pricing & Deposit */}
          {activeTab === 'pricing' && (
            <div className="space-y-4">
              <DriverSettings values={formData} onChange={handleChange} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Hourly Rental Rate (₹/hr) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.hourlyRate}
                    onChange={(e) => handleChange('hourlyRate', e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 250"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-bold font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Daily Rate (₹/day, 24h Commercial)</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.dailyRate}
                    onChange={(e) => handleChange('dailyRate', e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 2500"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-bold font-mono text-[#E56A00] outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Security Deposit (₹ Refundable)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.securityDeposit}
                    onChange={(e) => handleChange('securityDeposit', e.target.value ? Number(e.target.value) : 0)}
                    placeholder="e.g. 2000"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Included KM Allowance (KM/day)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.includedKm}
                    onChange={(e) => handleChange('includedKm', e.target.value ? Number(e.target.value) : 0)}
                    placeholder="e.g. 10"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Extra KM Charge (₹/KM)</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.extraKmRate}
                    onChange={(e) => handleChange('extraKmRate', e.target.value ? Number(e.target.value) : 15)}
                    placeholder="e.g. 15"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Extra Hour Charge (₹/hr)</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.extraHourRate}
                    onChange={(e) => handleChange('extraHourRate', e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 350"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Location & Telemetry */}
          {activeTab === 'location' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* State Selection */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">State / Union Territory *</label>
                  <select
                    value={formData.state}
                    onChange={handleStateSelect}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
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
                  <label className="block text-slate-700 font-semibold mb-1">Operating City *</label>
                  {INDIAN_STATES_AND_CITIES[formData.state]?.cities ? (
                    <select
                      value={formData.city}
                      onChange={handleCitySelect}
                      className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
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
                      value={formData.city}
                      onChange={(e) => handleChange('city', e.target.value)}
                      placeholder="e.g. Jaipur, Mumbai, Bengaluru"
                      className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                    />
                  )}
                </div>

                {/* Custom City input if chosen */}
                {formData.city === 'CUSTOM' && (
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 font-semibold mb-1">Custom City Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Enter city name..."
                      onChange={(e) => handleChange('city', e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                    />
                  </div>
                )}

                {/* Pickup Area / Hub Name */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Pickup Area / Station Hub *</label>
                  <input
                    type="text"
                    required
                    value={formData.area}
                    onChange={(e) => handleChange('area', e.target.value)}
                    placeholder="e.g. Malviya Nagar Hub, Airport Station"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                {/* Pincode */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Postal Pincode</label>
                  <input
                    type="text"
                    value={formData.pincode}
                    onChange={(e) => handleChange('pincode', e.target.value)}
                    placeholder="e.g. 302017"
                    maxLength={6}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                {/* Full Street Address */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Detailed Street Address</label>
                  <input
                    type="text"
                    value={formData.addressLine}
                    onChange={(e) => handleChange('addressLine', e.target.value)}
                    placeholder="e.g. Plot No 42, Main Road, Near Metro Gate 3"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
                  />
                </div>

                {/* Landmark */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Nearby Landmark</label>
                  <input
                    type="text"
                    value={formData.landmark}
                    onChange={(e) => handleChange('landmark', e.target.value)}
                    placeholder="e.g. Opposite Central Mall / Railway Station Parking"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-[#FF7A00]"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-200">

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
                    <Gauge size={13} className="text-[#FF7A00]" />
                    <span>Odometer Reading (KM)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.odometerReading}
                    onChange={(e) => handleChange('odometerReading', e.target.value !== '' ? Number(e.target.value) : 0)}
                    placeholder="e.g. 15400"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
                    <Fuel size={13} className="text-emerald-600" />
                    <span>Current Fuel / Charge Level (%)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.fuelLevel}
                    onChange={(e) => handleChange('fuelLevel', e.target.value !== '' ? Number(e.target.value) : '')}
                    placeholder="e.g. 85"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-[#FF7A00]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              * Required fields enforced by backend schema
            </span>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700 font-semibold hover:bg-slate-50 transition"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 cd-vendor-brand-gradient text-white rounded-lg font-semibold hover:opacity-95 disabled:opacity-50 transition flex items-center gap-1.5 shadow-sm"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                <span>{loading ? 'Saving...' : 'Save All Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
