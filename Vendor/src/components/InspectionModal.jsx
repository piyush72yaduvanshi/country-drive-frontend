import React, { useState } from 'react';
import { AlertTriangle, Camera, CheckCircle2, FileCheck, X, Upload } from 'lucide-react';
import { vendorApi } from '../lib/api';
import LiveCameraModal from './common/LiveCameraModal';

const PICKUP_CATEGORIES = [
  ['FRONT', 'Front exterior'],
  ['REAR', 'Rear exterior'],
  ['LEFT', 'Left exterior'],
  ['RIGHT', 'Right exterior'],
  ['INTERIOR_DASHBOARD', 'Interior dashboard'],
  ['INTERIOR_SEATS', 'Interior seats'],
];

export default function InspectionModal({ booking, onClose, onConfirm, onConfirmPickup }) {
  const isPickup = booking.status === 'CONFIRMED';
  const [odometer, setOdometer] = useState('');
  const [fuelLevel, setFuelLevel] = useState('');
  const [notes, setNotes] = useState('');
  const [damageType, setDamageType] = useState('');
  const [damageSeverity, setDamageSeverity] = useState('MINOR');
  const [damageDescription, setDamageDescription] = useState('');
  const [damageCost, setDamageCost] = useState('');
  const [pickupFiles, setPickupFiles] = useState({});
  const [returnFiles, setReturnFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [liveCameraCategory, setLiveCameraCategory] = useState(null);

  const uploadPhotos = async (files, categoryForFile) => {
    const uploads = [];
    for (const item of files) {
      const { file, category } = categoryForFile(item);
      const uploaded = await vendorApi.uploadFile(file, { category: 'VEHICLE_PHOTO', vehicleId: booking.vehicleId });
      if (!uploaded?.fileUrl) throw new Error(`Could not upload ${file.name}.`);
      uploads.push({
        category,
        fileUrl: uploaded.fileUrl,
        storageKey: uploaded.storageKey,
        description: file.name,
      });
    }
    return uploads;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const reading = Number(odometer);
    const fuel = Number(fuelLevel);
    if (!Number.isFinite(reading) || reading < 0) {
      setError('Enter the actual odometer reading.');
      return;
    }
    if (!Number.isFinite(fuel) || fuel < 0 || fuel > 100) {
      setError('Enter the actual fuel level from 0 to 100%.');
      return;
    }
    if (!isPickup && damageDescription.trim() && !damageType) {
      setError('Select a damage type for the reported damage.');
      return;
    }

    setBusy(true);
    try {
      if (isPickup) {
        const missing = PICKUP_CATEGORIES.filter(([category]) => !pickupFiles[category]);
        if (missing.length) throw new Error('Upload all four exterior and two interior inspection photos.');
        const files = PICKUP_CATEGORIES.map(([category]) => ({ category, file: pickupFiles[category] }));
        const photos = await uploadPhotos(files, (item) => item);
        await onConfirmPickup({ odometerReading: reading, fuelLevel: fuel, photos, notes });
      } else {
        const photos = await uploadPhotos(returnFiles, (file) => ({ file, category: 'OTHER' }));
        const damages = damageDescription.trim() ? [{
          damageType,
          severity: damageSeverity,
          description: damageDescription.trim(),
          ...(damageCost !== '' ? { estimatedCost: Number(damageCost) } : {}),
        }] : [];
        await onConfirm({ odometerReading: reading, fuelLevel: fuel, photos, damages, notes });
      }
    } catch (submitError) {
      setError(submitError?.message || 'Inspection could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 p-4">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
              <FileCheck className="h-5 w-5 text-[#FF7A00]" />
              {isPickup ? 'Pickup inspection' : 'Return inspection'}
            </h3>
            <p className="mt-1 text-[11px] text-slate-500">Booking: {booking.id}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} className="rounded-lg p-1 text-slate-400 hover:text-slate-700 disabled:opacity-50" aria-label="Close inspection">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5 text-xs text-slate-600">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-sm font-bold text-slate-900">{booking.vehicleName}</p>
            <p className="mt-0.5 text-slate-600">Customer: {booking.customerName || 'Unavailable'}</p>
            <p className="mt-0.5 text-slate-600">Start: {booking.pickupTime || 'Unavailable'} · Return: {booking.returnTime || 'Unavailable'}</p>
          </div>

          {isPickup && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>Pickup requires all six real inspection photos and actual odometer/fuel readings. Handover is recorded only after the backend accepts the inspection.</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="font-semibold text-slate-700">
              {isPickup ? 'Pickup odometer (km)' : 'Return odometer (km)'} *
              <input type="number" min="0" step="any" required value={odometer} onChange={(e) => setOdometer(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-mono text-slate-900" />
            </label>
            <label className="font-semibold text-slate-700">
              {isPickup ? 'Pickup fuel (%)' : 'Return fuel (%)'} *
              <input type="number" min="0" max="100" step="any" required value={fuelLevel} onChange={(e) => setFuelLevel(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-mono text-slate-900" />
            </label>
          </div>

          {!isPickup && (
            <div className="space-y-3 rounded-xl border border-slate-200 p-3">
              <p className="font-bold text-slate-800">Damage report (optional)</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="font-semibold text-slate-700">
                  Damage type
                  <select value={damageType} onChange={(e) => setDamageType(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-slate-900">
                    <option value="">No damage / not recorded</option>
                    {['SCRATCH', 'DENT', 'BROKEN_PART', 'TYRE', 'GLASS', 'INTERIOR', 'MECHANICAL', 'ELECTRICAL', 'OTHER'].map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}
                  </select>
                </label>
                <label className="font-semibold text-slate-700">
                  Severity
                  <select value={damageSeverity} onChange={(e) => setDamageSeverity(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-slate-900">
                    {['MINOR', 'MODERATE', 'MAJOR', 'CRITICAL'].map((severity) => <option key={severity} value={severity}>{severity}</option>)}
                  </select>
                </label>
              </div>
              <label className="block font-semibold text-slate-700">
                Description
                <textarea rows={2} maxLength={2000} value={damageDescription} onChange={(e) => setDamageDescription(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-normal text-slate-900" />
              </label>
              <label className="block font-semibold text-slate-700">
                Estimated damage cost (if known)
                <input type="number" min="0" step="any" value={damageCost} onChange={(e) => setDamageCost(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-mono text-slate-900" />
              </label>
            </div>
          )}

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="flex items-center gap-1.5 font-bold text-slate-800">
              <Camera className="h-4 w-4 text-[#FF7A00]" />
              {isPickup ? 'Required pickup photos' : 'Return condition photos'}
            </p>
            {isPickup ? PICKUP_CATEGORIES.map(([category, label]) => (
              <div key={category} className="flex items-center justify-between gap-3 rounded-lg bg-white p-2 border border-slate-200">
                <span className="text-xs font-medium text-slate-800">{label}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLiveCameraCategory({ category, label })}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E56A00] bg-orange-50 border border-orange-200 py-1 px-2 rounded-lg hover:bg-orange-100 transition shadow-xs"
                    title="Live camera capture"
                  >
                    <Camera size={11} />
                    <span>Live</span>
                  </button>

                  <label className="cursor-pointer text-[10px] font-semibold text-slate-700 bg-slate-50 border border-slate-200 py-1 px-2 rounded-lg shadow-xs hover:bg-slate-100">
                    {pickupFiles[category] ? 'Change' : 'File'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setPickupFiles((prev) => ({ ...prev, [category]: e.target.files?.[0] || null }))}
                      className="hidden"
                    />
                  </label>

                  {pickupFiles[category] && (
                    <span className="text-[10px] font-bold text-emerald-600">✓ Ready</span>
                  )}
                </div>
              </div>
            )) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLiveCameraCategory({ category: 'return_condition', label: 'Return Vehicle Condition' })}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#E56A00] bg-orange-50 border border-orange-200 py-1.5 px-3 rounded-lg hover:bg-orange-100 transition shadow-xs"
                  >
                    <Camera size={13} />
                    <span>Live Capture</span>
                  </button>

                  <label className="cursor-pointer text-xs font-semibold text-slate-700 bg-white border border-slate-200 py-1.5 px-3 rounded-lg shadow-xs hover:bg-slate-50">
                    <span>Upload Files ({returnFiles.length})</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setReturnFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
                      className="hidden"
                    />
                  </label>
                </div>
                {returnFiles.length > 0 && (
                  <p className="text-[11px] text-emerald-600 font-semibold">{returnFiles.length} photo(s) selected</p>
                )}
              </div>
            )}
          </div>

          <label className="block font-semibold text-slate-700">
            Inspection notes
            <textarea rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-normal text-slate-900" />
          </label>

          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-700">{error}</p>}

          <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl cd-vendor-brand-gradient py-2.5 font-bold text-white shadow-sm hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60">
            <CheckCircle2 className="h-4 w-4" />
            {busy ? 'Saving inspection…' : isPickup ? 'Confirm pickup & start rental' : 'Confirm return inspection'}
          </button>
        </form>
      </div>

      {/* Live Inspection Camera Modal */}
      <LiveCameraModal
        isOpen={Boolean(liveCameraCategory)}
        onClose={() => setLiveCameraCategory(null)}
        title={liveCameraCategory ? `Capture: ${liveCameraCategory.label}` : 'Live Inspection Photo'}
        guidanceText="Position camera clearly to inspect vehicle condition."
        defaultFacingMode="environment"
        filenamePrefix={liveCameraCategory?.category?.toLowerCase() || 'inspection'}
        themeColor="#FF7900"
        onCapture={(file) => {
          if (liveCameraCategory) {
            if (isPickup) {
              setPickupFiles((prev) => ({ ...prev, [liveCameraCategory.category]: file }));
            } else {
              setReturnFiles((prev) => [...prev, file]);
            }
          }
          setLiveCameraCategory(null);
        }}
      />
    </div>
  );
}
