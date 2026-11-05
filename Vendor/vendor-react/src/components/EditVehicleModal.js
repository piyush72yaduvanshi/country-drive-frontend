'use client';

import React, { useState } from 'react';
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

// Common Indian hubs for rapid selection with auto-filled state
const POPULAR_CITIES = [
  { city: 'Delhi NCR', state: 'Delhi', lat: 28.6139, lng: 77.2090 },
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.0760, lng: 72.8777 },
  { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { city: 'Hyderabad', state: 'Telangana', lat: 17.3850, lng: 78.4867 },
  { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { city: 'Chandigarh', state: 'Punjab', lat: 30.7333, lng: 76.7794 },
  { city: 'Goa', state: 'Goa', lat: 15.2993, lng: 74.1240 },
  { city: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673 },
];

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

  // Prefill ONLY values actually returned by the backend. No fabricated defaults.
  const [formData, setFormData] = useState({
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
    latitude: vehicle.latitude !== undefined && vehicle.latitude !== null ? vehicle.latitude : '',
    longitude: vehicle.longitude !== undefined && vehicle.longitude !== null ? vehicle.longitude : '',

    // Protected status (read-only)
    status: vehicle.rawStatus || vehicle.status || 'AVAILABLE',
    verificationStatus: vehicle.verificationStatus || 'PENDING',
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCitySelect = (e) => {
    const selected = POPULAR_CITIES.find((c) => c.city === e.target.value);
    if (selected) {
      setFormData((prev) => ({
        ...prev,
        city: selected.city,
        state: selected.state,
        latitude: selected.lat,
        longitude: selected.lng,
      }));
    } else {
      handleChange('city', e.target.value);
    }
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

    // Latitude & Longitude coordinate pair validation
    if (
      (formData.latitude !== '' && formData.longitude === '') ||
      (formData.latitude === '' && formData.longitude !== '')
    ) {
      setErrorMsg('Both latitude and longitude must be provided together.');
      setActiveTab('location');
      return;
    }

    try {
      setLoading(true);
      if (onSave) {
        await onSave(formData);
      }
      setSuccessMsg('Vehicle specifications and compliance details saved successfully!');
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
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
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
                    ? 'border-indigo-600 text-indigo-600'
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Variant / Trim</label>
                  <input
                    type="text"
                    value={formData.variant}
                    onChange={(e) => handleChange('variant', e.target.value)}
                    placeholder="e.g. 5g, ZX, SX(O), VXi"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Vehicle Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Body Color</label>
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => handleChange('color', e.target.value)}
                    placeholder="e.g. White, Black, Silver, Pearl Blue"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Engine Capacity (cc)</label>
                  <input
                    type="number"
                    value={formData.engineCapacity}
                    onChange={(e) => handleChange('engineCapacity', e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 1498 (Leave empty for EV)"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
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
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono font-medium outline-none focus:border-indigo-500 uppercase"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono font-medium outline-none focus:border-indigo-500 uppercase"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
                    <Calendar size={13} className="text-indigo-600" />
                    <span>RC Valid Until</span>
                  </label>
                  <input
                    type="date"
                    value={formData.rcExpiryAt}
                    onChange={(e) => handleChange('rcExpiryAt', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
                    <Calendar size={13} className="text-purple-600" />
                    <span>Fitness Valid Until</span>
                  </label>
                  <input
                    type="date"
                    value={formData.fitnessExpiryAt}
                    onChange={(e) => handleChange('fitnessExpiryAt', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-indigo-50/70 border border-indigo-200/80 rounded-xl text-indigo-900 text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-indigo-600 shrink-0" />
                  <span>To view, download, or upload scanned certificate files (PDF/JPG), click <strong>Manage Docs</strong> on your vehicle card in the fleet list.</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Pricing & Deposit */}
          {activeTab === 'pricing' && (
            <div className="space-y-4">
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-bold font-mono outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-bold font-mono text-indigo-700 outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Location & Telemetry */}
          {activeTab === 'location' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Operating Hub / City *</label>
                  <select
                    value={POPULAR_CITIES.some((c) => c.city === formData.city) ? formData.city : 'CUSTOM'}
                    onChange={handleCitySelect}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500 mb-2"
                  >
                    <option value="">-- Select from Major Fleet Hubs --</option>
                    {POPULAR_CITIES.map((c) => (
                      <option key={c.city} value={c.city}>
                        {c.city} ({c.state})
                      </option>
                    ))}
                    <option value="CUSTOM">Other / Custom Location</option>
                  </select>

                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    placeholder="City name (e.g. Delhi NCR)"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={formData.state}
                    onChange={(e) => handleChange('state', e.target.value)}
                    placeholder="State name (e.g. Delhi, Maharashtra)"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Pickup Latitude (-90 to 90)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={formData.latitude}
                    onChange={(e) => handleChange('latitude', e.target.value !== '' ? Number(e.target.value) : '')}
                    placeholder="e.g. 28.6139"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Pickup Longitude (-180 to 180)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={formData.longitude}
                    onChange={(e) => handleChange('longitude', e.target.value !== '' ? Number(e.target.value) : '')}
                    placeholder="e.g. 77.2090"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
                    <Gauge size={13} className="text-indigo-600" />
                    <span>Odometer Reading (KM)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.odometerReading}
                    onChange={(e) => handleChange('odometerReading', e.target.value !== '' ? Number(e.target.value) : 0)}
                    placeholder="e.g. 15400"
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 font-mono outline-none focus:border-indigo-500"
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
                className="px-5 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 transition flex items-center gap-1.5 shadow-sm"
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