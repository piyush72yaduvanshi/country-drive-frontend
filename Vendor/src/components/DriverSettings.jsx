import React from 'react';

const fields = [
  ['driverName', 'Driver name', 'text'],
  ['driverPhone', 'Driver phone', 'tel'],
  ['driverLicenseNumber', 'Driver licence number', 'text'],
  ['driverLicenseExpiry', 'Licence expiry', 'date'],
  ['driverHourlyRate', 'Driver hourly rate (₹)', 'number'],
  ['driverMinimumHours', 'Minimum driver hours', 'number'],
  ['securityDepositWithDriver', 'Driver booking deposit (₹)', 'number'],
];

export function getDriverSettings(vehicle = {}) {
  return {
    ...Object.fromEntries(fields.map(([key]) => [key, vehicle[key] ?? ''])),
    availabilityType: vehicle.availabilityType || 'SELF_DRIVE_ONLY',
    driverLicenseExpiry: vehicle.driverLicenseExpiry?.slice(0, 10) || '',
    driverMinimumHours: vehicle.driverMinimumHours ?? 8,
  };
}

export function driverSettingsPayload(values) {
  const availabilityType = values.availabilityType || 'SELF_DRIVE_ONLY';
  if (availabilityType === 'SELF_DRIVE_ONLY') return { availabilityType };

  const { driverLicenseExpiry } = values;
  const driverName = values.driverName.trim();
  const driverPhone = values.driverPhone.trim();
  const driverLicenseNumber = values.driverLicenseNumber.trim();
  const driverHourlyRate = Number(values.driverHourlyRate);
  const driverMinimumHours = Number(values.driverMinimumHours);
  const securityDepositWithDriver = values.securityDepositWithDriver === ''
    ? undefined : Number(values.securityDepositWithDriver);

  if (driverName.length < 2 || driverName.length > 150 || !/^\+?\d{10,15}$/.test(driverPhone) ||
      !driverLicenseNumber || driverLicenseNumber.length > 100) {
    throw new Error('Enter the driver name, valid phone number and licence number.');
  }
  if (!(Date.parse(driverLicenseExpiry) > Date.now())) throw new Error('Enter a future licence expiry date.');
  if (!Number.isFinite(driverHourlyRate) || driverHourlyRate <= 0) throw new Error('Enter a positive driver hourly rate.');
  if (!Number.isInteger(driverMinimumHours) || driverMinimumHours < 1 || driverMinimumHours > 24) {
    throw new Error('Minimum driver hours must be between 1 and 24.');
  }
  if (securityDepositWithDriver !== undefined && (!Number.isFinite(securityDepositWithDriver) || securityDepositWithDriver < 0)) {
    throw new Error('Driver deposit must be zero or more.');
  }
  return {
    availabilityType, driverName, driverPhone, driverLicenseNumber, driverLicenseExpiry,
    driverHourlyRate, driverMinimumHours, securityDepositWithDriver,
  };
}

export default function DriverSettings({ values, onChange }) {
  const inputClass = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm';
  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 p-3">
      <legend className="px-1 text-sm font-bold text-slate-800">Driver service</legend>
      <label className="block text-sm text-slate-700">
        Available booking options
        <select className={inputClass} value={values.availabilityType} onChange={(event) => onChange('availabilityType', event.target.value)}>
          <option value="SELF_DRIVE_ONLY">Self-drive only</option>
          <option value="WITH_DRIVER_ONLY">With driver only</option>
          <option value="BOTH">Self-drive and with driver</option>
        </select>
      </label>
      {values.availabilityType !== 'SELF_DRIVE_ONLY' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map(([name, label, type]) => (
            <label key={name} className="block text-sm text-slate-700">
              {label}
              <input className={inputClass} type={type} step={type === 'number' ? 'any' : undefined}
                value={values[name]} onChange={(event) => onChange(name, event.target.value)} />
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}
