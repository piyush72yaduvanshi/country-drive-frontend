'use client';

import React, { useState, useMemo } from 'react';
import {
  Plus,
  RefreshCw,
  Car,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
  FileText,
  AlertCircle,
  RotateCcw,
  X,
  ShieldCheck,
  CheckCircle,
  Eye,
  Clock,
  AlertTriangle,
  Upload,
  Edit3,
  Save,
  DollarSign,
  Trash2
} from 'lucide-react';
import { vendorApi } from '../lib/api';
import EditVehicleModal from './EditVehicleModal';


export default function VehiclesTab({
  vehicles = [],
  onOpenAddModal,
  onToggleStatus,
  onSaveVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
  onResubmitVehicle,
  onRefresh,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  // Gallery Modal State
  const [galleryPhotos, setGalleryPhotos] = useState([]);
  const [galleryVehicle, setGalleryVehicle] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Edit Modal State
  const [editingVehicle, setEditingVehicle] = useState(null);

  // Delete Modal State
  const [vehicleToDelete, setVehicleToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Documents Modal State
  const [selectedVehicleDocs, setSelectedVehicleDocs] = useState(null);
  const [activeDocPreview, setActiveDocPreview] = useState(null);
  const [vehicleDocsList, setVehicleDocsList] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docError, setDocError] = useState('');
  const [docSuccess, setDocSuccess] = useState('');

  // Upload Form State in Document Manager
  const [newDocType, setNewDocType] = useState('RC_FRONT');
  const [newDocNumber, setNewDocNumber] = useState('');
  const [newDocIssuedAt, setNewDocIssuedAt] = useState('');
  const [newDocExpiresAt, setNewDocExpiresAt] = useState('');
  const [newDocChassis, setNewDocChassis] = useState('');
  const [newDocEngine, setNewDocEngine] = useState('');
  const [newDocFastag, setNewDocFastag] = useState('');
  const [newDocFile, setNewDocFile] = useState(null);

  const openDocumentsModal = async (vehicle) => {
    setSelectedVehicleDocs(vehicle);
    setDocError('');
    setDocSuccess('');
    setNewDocNumber('');
    setNewDocIssuedAt('');
    setNewDocExpiresAt('');
    setNewDocChassis(vehicle.chassisNumber || '');
    setNewDocEngine(vehicle.engineNumber || '');
    setNewDocFastag(vehicle.fastagId || '');
    setNewDocFile(null);
    setDocsLoading(true);

    try {
      const res = await vendorApi.getVehicleDocuments(vehicle.id);
      const list = res?.documents || res?.data || (Array.isArray(res) ? res : []);
      setVehicleDocsList(list);
    } catch (err) {
      setVehicleDocsList(vehicle.documents || []);
    } finally {
      setDocsLoading(false);
    }
  };

  const handleUploadDocSubmit = async (e) => {
    e.preventDefault();
    if (!selectedVehicleDocs || !newDocFile) {
      setDocError('Please select a document file (image or PDF) to upload.');
      return;
    }

    try {
      setUploadingDoc(true);
      setDocError('');
      setDocSuccess('');

      const uploadRes = await vendorApi.uploadFile(newDocFile, {
        category: 'VEHICLE_DOCUMENT',
        vehicleId: selectedVehicleDocs.id,
      });

      if (!uploadRes?.fileUrl) {
        throw new Error('Storage file upload failed.');
      }

      const payload = {
        documentType: newDocType,
        documentNumber: newDocNumber.trim() || undefined,
        storageKey: uploadRes.storageKey,
        fileUrl: uploadRes.fileUrl,
        issuedAt: newDocIssuedAt ? newDocIssuedAt.split('T')[0] : undefined,
        expiresAt: newDocExpiresAt ? newDocExpiresAt.split('T')[0] : undefined,
        metadata: {
          chassisNumber: newDocChassis.trim() || undefined,
          engineNumber: newDocEngine.trim() || undefined,
          fastagTagId: newDocFastag.trim() || undefined,
        },
      };

      await vendorApi.uploadVehicleDocument(selectedVehicleDocs.id, payload);

      setDocSuccess(`${newDocType.replace('_', ' ')} uploaded successfully and synced with vehicle!`);
      setNewDocFile(null);
      setNewDocNumber('');
      setNewDocExpiresAt('');

      // Refresh documents
      const freshRes = await vendorApi.getVehicleDocuments(selectedVehicleDocs.id);
      const list = freshRes?.documents || freshRes?.data || (Array.isArray(freshRes) ? freshRes : []);
      setVehicleDocsList(list);

      if (onRefresh) onRefresh();
    } catch (err) {
      setDocError(err?.message || 'Failed to upload compliance document.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!selectedVehicleDocs || !docId) return;
    if (!confirm('Are you sure you want to remove this compliance document?')) return;

    try {
      setDocsLoading(true);
      setDocError('');
      await vendorApi.deleteVehicleDocument(selectedVehicleDocs.id, docId);
      setVehicleDocsList((prev) => prev.filter((d) => d.id !== docId));
      setDocSuccess('Document removed successfully.');
      if (onRefresh) onRefresh();
    } catch (err) {
      setDocError(err?.message || 'Failed to remove document.');
    } finally {
      setDocsLoading(false);
    }
  };

  const formatCurrency = (amount) => Number(amount || 0).toLocaleString('en-IN');

  const filteredVehicles = useMemo(() => {
    const list = Array.isArray(vehicles) ? vehicles : [];
    return list.filter((v) => {
      const matchesSearch =
        (v.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.regNumber || v.registrationNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.city || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === 'ALL' ||
        v.status === statusFilter ||
        (statusFilter === 'ACTIVE' && (v.status === 'AVAILABLE' || v.status === 'APPROVED'));

      return matchesSearch && matchesStatus;
    });
  }, [vehicles, searchQuery, statusFilter]);

  const totalPages = Math.ceil(filteredVehicles.length / itemsPerPage) || 1;
  const paginatedVehicles = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredVehicles.slice(start, start + itemsPerPage);
  }, [filteredVehicles, currentPage]);

  const openVehicleGallery = (vehicle, initialIndex = 0) => {
    // Construct complete photo array from media items or fallback photos
    const photos = [];

    if (Array.isArray(vehicle.media) && vehicle.media.length > 0) {
      vehicle.media.forEach((m, idx) => {
        photos.push({
          id: m.id,
          label: m.isPrimary ? 'Primary Photo' : `Vehicle Photo ${idx + 1}`,
          src: m.fileUrl || m.url,
          isPrimary: m.isPrimary,
        });
      });
    }

    // Add named photos if not already present
    const named = [
      { label: 'Front Photo', src: vehicle.frontPhoto || vehicle.image },
      { label: 'Rear Photo', src: vehicle.rearPhoto },
      { label: 'Left Side', src: vehicle.leftPhoto },
      { label: 'Right Side', src: vehicle.rightPhoto },
      { label: 'Interior', src: vehicle.interiorPhoto },
      { label: 'Dashboard', src: vehicle.dashboardPhoto },
    ].filter((p) => p.src && !photos.some((existing) => existing.src === p.src));

    photos.push(...named);

    if (photos.length === 0) {
      photos.push({
        label: 'Default Vehicle View',
        src: vehicle.image || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&q=80',
      });
    }

    setGalleryPhotos(photos);
    setGalleryVehicle(vehicle);
    setCurrentIndex(initialIndex);
    setIsModalOpen(true);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % galleryPhotos.length);
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length);
  };

  const handleUploadAdditionalPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !galleryVehicle) return;

    try {
      setUploadingPhoto(true);
      const res = await vendorApi.uploadFile(file, {
        category: 'VEHICLE_PHOTO',
        vehicleId: galleryVehicle.id,
      });

      if (res?.fileUrl) {
        await vendorApi.attachVehiclePhotos(galleryVehicle.id, [
          {
            fileUrl: res.fileUrl,
            storageKey: res.storageKey,
            isPrimary: galleryPhotos.length === 0,
            sortOrder: galleryPhotos.length,
          },
        ]);

        if (onRefresh) onRefresh();
        setGalleryPhotos((prev) => [
          ...prev,
          {
            label: `Photo ${prev.length + 1}`,
            src: res.fileUrl,
          },
        ]);
        alert('Photo uploaded and attached to vehicle listing successfully!');
      }
    } catch (err) {
      alert(err.message || 'Failed to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeletePhoto = async (photo) => {
    if (!photo.id || !galleryVehicle) {
      alert('This photo cannot be deleted because it is a system reference photo.');
      return;
    }

    if (!confirm('Are you sure you want to delete this vehicle photo?')) return;

    try {
      await vendorApi.deleteVehiclePhoto(galleryVehicle.id, photo.id);
      setGalleryPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      if (onRefresh) onRefresh();
      alert('Photo deleted successfully.');
    } catch (err) {
      alert(err.message || 'Failed to delete photo.');
    }
  };

  const confirmDeleteVehicle = async () => {
    if (!vehicleToDelete) return;
    try {
      setDeleting(true);
      if (onDeleteVehicle) {
        await onDeleteVehicle(vehicleToDelete.id);
      }
      setVehicleToDelete(null);
    } catch (err) {
      alert(err.message || 'Failed to delete vehicle.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full space-y-5">
      {/* Header & Add Button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-950">
            Vehicle Fleet & Document Management
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage your vehicles, verified photos, pricing rules, and compliance documents.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
              title="Refresh Fleet Data"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Add New Vehicle
          </button>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by make, model, or reg no..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 py-2 text-xs text-gray-800 outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <Filter className="h-3.5 w-3.5 text-gray-400 shrink-0 hidden sm:block" />
          {['ALL', 'ACTIVE', 'MAINTENANCE', 'PENDING_VERIFICATION', 'REJECTED'].map((status) => (
            <button
              key={status}
              onClick={() => {
                setStatusFilter(status);
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle Cards Grid */}
      {filteredVehicles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <Car className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-4 text-base font-bold text-gray-900">No vehicles found</h3>
          <p className="mt-1 text-xs text-gray-500 max-w-sm mx-auto">
            {searchQuery
              ? 'Try modifying your search term or status filter.'
              : 'Add your first vehicle listing with mandatory photos and RC to start receiving bookings.'}
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add Vehicle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedVehicles.map((vehicle) => (
            <article
              key={vehicle.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md"
            >
              {/* Primary Vehicle Image & Status Badge */}
              <div
                className="relative h-44 bg-gray-100 cursor-pointer overflow-hidden group"
                onClick={() => openVehicleGallery(vehicle, 0)}
              >
                <img
                  src={vehicle.image || vehicle.frontPhoto || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&q=80'}
                  alt={vehicle.name || 'Vehicle'}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&q=80';
                  }}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                  <span className="text-white text-xs font-semibold flex items-center gap-1">
                    <ImageIcon className="h-3.5 w-3.5" /> View Photo Gallery ({vehicle.media?.length || 1})
                  </span>
                </div>

                <div className="absolute right-3 top-3 flex flex-col gap-1 items-end">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-sm ${
                      vehicle.status === 'ACTIVE' || vehicle.status === 'AVAILABLE'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : vehicle.status === 'MAINTENANCE'
                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                        : vehicle.status === 'REJECTED'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-blue-200 bg-blue-50 text-blue-700'
                    }`}
                  >
                    {vehicle.status || 'PENDING'}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[9px] font-bold shadow-xs ${
                      vehicle.verificationStatus === 'VERIFIED'
                        ? 'border-emerald-300 bg-emerald-600 text-white'
                        : vehicle.verificationStatus === 'REJECTED'
                        ? 'border-rose-300 bg-rose-600 text-white'
                        : 'border-amber-200 bg-amber-500 text-white'
                    }`}
                  >
                    {vehicle.verificationStatus === 'VERIFIED'
                      ? '✓ Verified'
                      : vehicle.verificationStatus === 'REJECTED'
                      ? '✕ Rejected'
                      : '⌛ Pending Verif.'}
                  </span>
                </div>
              </div>

              {/* Rejection Reason Banner */}
              {vehicle.status === 'REJECTED' && vehicle.rejectionReason && (
                <div className="bg-rose-50 border-b border-rose-100 p-2.5 flex items-start gap-2 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <p>
                    <span className="font-bold">Rejected:</span> {vehicle.rejectionReason}
                  </p>
                </div>
              )}

              {/* Multi-Photo Thumbnails & Document Status Trigger */}
              <div className="px-4 pt-3">
                <div className="flex items-center justify-between mb-1.5">
                  <button
                    type="button"
                    onClick={() => openVehicleGallery(vehicle, 0)}
                    className="text-xs font-medium text-gray-500 flex items-center gap-1 hover:text-indigo-600 transition"
                  >
                    <ImageIcon className="h-3 w-3" /> Gallery & Evidence
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDocumentsModal(vehicle);
                    }}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline flex items-center gap-1 bg-indigo-50 px-2 py-0.5 rounded"
                  >
                    <FileText className="h-3 w-3" /> Manage Docs ({vehicle.documents?.length || 0})
                  </button>
                </div>

                {/* Photo Previews */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {(vehicle.media && vehicle.media.length > 0
                    ? vehicle.media.slice(0, 4)
                    : [
                        { fileUrl: vehicle.frontPhoto || vehicle.image },
                        { fileUrl: vehicle.rearPhoto },
                        { fileUrl: vehicle.interiorPhoto },
                      ]
                  )
                    .filter((m) => m?.fileUrl)
                    .map((photo, pIdx) => (
                      <div
                        key={pIdx}
                        onClick={() => openVehicleGallery(vehicle, pIdx)}
                        className="h-10 w-14 shrink-0 rounded-md overflow-hidden border border-gray-200 bg-gray-100 cursor-pointer hover:opacity-80"
                      >
                        <img
                          src={photo.fileUrl}
                          alt="thumb"
                          onError={(e) => {
                            e.currentTarget.src =
                              'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&q=80';
                          }}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-4 pt-2">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">{vehicle.name}</h3>
                      <p className="font-mono text-xs text-gray-500">
                        {vehicle.registrationNumber || vehicle.regNumber}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {vehicle.city || 'City unset'}
                    </span>
                  </div>

                  {/* Attributes Badges */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-gray-600">
                    {vehicle.category && <span className="rounded bg-gray-100 px-2 py-0.5 font-medium">{vehicle.category}</span>}
                    {vehicle.fuelType && <span className="rounded bg-gray-100 px-2 py-0.5 font-medium">{vehicle.fuelType}</span>}
                    {vehicle.transmission && <span className="rounded bg-gray-100 px-2 py-0.5 font-medium">{vehicle.transmission}</span>}
                    {vehicle.seatingCapacity && (
                      <span className="rounded bg-gray-100 px-2 py-0.5 font-medium">
                        {vehicle.seatingCapacity} Seats
                      </span>
                    )}
                  </div>

                  {/* Rates Strip */}
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg border border-gray-100 bg-gray-50 p-2">
                      <span className="block text-gray-400 text-[10px] uppercase font-semibold">Hourly</span>
                      <span className="font-bold text-gray-900">
                        {vehicle.hourlyRate || vehicle.ratePerHour ? `₹${formatCurrency(vehicle.hourlyRate || vehicle.ratePerHour)}` : '--'}
                      </span>
                    </div>

                    <div className="rounded-lg border border-gray-100 bg-gray-50 p-2">
                      <span className="block text-gray-400 text-[10px] uppercase font-semibold">Daily (24h)</span>
                      <span className="font-bold text-indigo-700">
                        {vehicle.dailyRate ? `₹${formatCurrency(vehicle.dailyRate)}` : '--'}
                      </span>
                    </div>

                    <div className="rounded-lg border border-gray-100 bg-gray-50 p-2">
                      <span className="block text-gray-400 text-[10px] uppercase font-semibold">Deposit</span>
                      <span className="font-bold text-gray-900">
                        {vehicle.securityDeposit !== undefined && vehicle.securityDeposit !== null ? `₹${formatCurrency(vehicle.securityDeposit)}` : '--'}
                      </span>
                    </div>
                  </div>

                  {/* Telemetry Strip */}
                  <div className="mt-2.5 flex items-center justify-between rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-1.5 text-[10px] text-slate-600 font-mono">
                    <span title="Odometer reading">🏁 {vehicle.odometerReading !== undefined && vehicle.odometerReading !== null ? `${formatCurrency(vehicle.odometerReading)} KM` : '0 KM'}</span>
                    <span title="Fuel / Battery level">
                      {vehicle.batteryLevel !== null && vehicle.batteryLevel !== undefined
                        ? `⚡ ${vehicle.batteryLevel}%`
                        : vehicle.fuelLevel !== null && vehicle.fuelLevel !== undefined
                        ? `⛽ ${vehicle.fuelLevel}%`
                        : '⛽ --'}
                    </span>
                    <span title="RC Expiry" className={vehicle.rcExpiryAt ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                      {vehicle.rcExpiryAt ? `RC: ${new Date(vehicle.rcExpiryAt).toLocaleDateString('en-IN')}` : 'RC: Pending'}
                    </span>
                  </div>
                </div>

                {/* Card Actions: Edit, Status Toggle, and Delete */}
                <div className="flex items-center justify-between gap-2 border-t border-gray-200 pt-3 mt-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingVehicle(vehicle)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-indigo-600" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleStatus?.(vehicle.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition"
                    >
                      <RefreshCw className="h-3 w-3 text-slate-500" />
                      {vehicle.status === 'ACTIVE' || vehicle.status === 'AVAILABLE' ? 'Set Offline' : 'Set Available'}
                    </button>
                  </div>

                  {/* Destructive Delete Action with Modal Confirmation */}
                  <button
                    type="button"
                    onClick={() => setVehicleToDelete(vehicle)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-100 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                    title="Delete or de-list vehicle"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Edit Vehicle Modal */}
      {editingVehicle && (
        <EditVehicleModal
          vehicle={editingVehicle}
          onClose={() => setEditingVehicle(null)}
          onSave={(updatedData) => {
            if (onSaveVehicle) {
              onSaveVehicle(updatedData);
            } else if (onUpdateVehicle) {
              onUpdateVehicle(updatedData);
            }
            setEditingVehicle(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {vehicleToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setVehicleToDelete(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-4">
              <Trash2 className="h-6 w-6" />
            </div>

            <h3 className="text-base font-bold text-gray-900">
              Delete Vehicle Listing?
            </h3>
            <p className="mt-2 text-xs text-gray-600 leading-relaxed">
              Are you sure you want to remove <span className="font-bold text-gray-900">{vehicleToDelete.name}</span> (Reg: {vehicleToDelete.registrationNumber || vehicleToDelete.regNumber})?
            </p>
            <p className="mt-1 text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
              ⚠️ If this vehicle has active bookings or active rental sessions, deletion is restricted by backend commercial rules.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setVehicleToDelete(null)}
                className="px-4 py-2 border rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteVehicle}
                className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700 disabled:opacity-50 flex items-center gap-1.5"
              >
                {deleting ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Deleting...
                  </>
                ) : (
                  'Confirm Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Resolution Photo Gallery & Upload Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl p-5 overflow-hidden shadow-2xl flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex justify-between items-center mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-900 bg-gray-100 px-3 py-1 rounded-full">
                  {galleryPhotos[currentIndex]?.label} ({currentIndex + 1} of {galleryPhotos.length})
                </span>
                {galleryPhotos[currentIndex]?.isPrimary && (
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                    Primary Marketplace Photo
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* Upload Additional Photo Input */}
                <label className="cursor-pointer inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold px-3 py-1 rounded-lg border border-indigo-200">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingPhoto ? 'Uploading...' : 'Add Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPhoto}
                    onChange={handleUploadAdditionalPhoto}
                    className="hidden"
                  />
                </label>

                {galleryPhotos[currentIndex]?.id && (
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(galleryPhotos[currentIndex])}
                    className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold px-2.5 py-1 rounded-lg border border-rose-200"
                    title="Delete current photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  onClick={() => setIsModalOpen(false)}
                  className="bg-gray-900 text-white rounded-lg px-3 py-1 text-xs font-bold hover:bg-black"
                >
                  ✕ Close
                </button>
              </div>
            </div>

            <div className="relative w-full flex items-center justify-center bg-black rounded-xl overflow-hidden h-[55vh]">
              <img
                src={galleryPhotos[currentIndex]?.src}
                alt="Vehicle view"
                onError={(e) => {
                  e.currentTarget.src =
                    'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&q=80';
                }}
                className="max-h-full max-w-full object-contain"
              />

              {galleryPhotos.length > 1 && (
                <button
                  onClick={handlePrev}
                  className="absolute left-3 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-md transition"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              {galleryPhotos.length > 1 && (
                <button
                  onClick={handleNext}
                  className="absolute right-3 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-md transition"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Thumbnail Strip */}
            <div className="w-full flex gap-2 overflow-x-auto pt-3 justify-center">
              {galleryPhotos.map((p, idx) => (
                <div
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-12 w-16 shrink-0 rounded-lg overflow-hidden border-2 cursor-pointer transition ${
                    currentIndex === idx ? 'border-indigo-600 scale-105' : 'border-gray-200 opacity-60'
                  }`}
                >
                  <img
                    src={p.src}
                    alt="thumb"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src =
                        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&q=80';
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Real Backend Vehicle Documents & Compliance Management Modal */}
      {selectedVehicleDocs && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSelectedVehicleDocs(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white rounded-2xl p-6 overflow-hidden shadow-2xl flex flex-col space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                    <span>Vehicle Compliance & Documents</span>
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-indigo-700 font-bold">
                      {selectedVehicleDocs.registrationNumber || selectedVehicleDocs.regNumber}
                    </span>
                  </h3>
                  <p className="text-xs text-gray-500">
                    {selectedVehicleDocs.name} • {vehicleDocsList.length} compliance document{vehicleDocsList.length === 1 ? '' : 's'} on file
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedVehicleDocs(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Notification Banners */}
            {docError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0 text-rose-600" />
                <span>{docError}</span>
              </div>
            )}

            {docSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs flex items-center gap-2">
                <CheckCircle size={15} className="shrink-0 text-emerald-600" />
                <span>{docSuccess}</span>
              </div>
            )}

            {/* Currently Uploaded Documents List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText size={14} className="text-indigo-600" /> Attached Compliance Documents
                </h4>
                {docsLoading && (
                  <span className="text-[11px] text-indigo-600 font-semibold flex items-center gap-1">
                    <RefreshCw size={12} className="animate-spin" /> Fetching latest records...
                  </span>
                )}
              </div>

              {vehicleDocsList.length === 0 && !docsLoading ? (
                <div className="p-6 text-center rounded-xl border border-dashed border-gray-200 bg-gray-50 text-gray-500 text-xs">
                  No documents attached to this vehicle yet. Upload mandatory documents (RC, Insurance, PUC) below.
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {vehicleDocsList.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-xl border border-gray-200 bg-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-white rounded-lg border border-gray-200 text-indigo-600 mt-0.5">
                          <FileText size={16} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-gray-900">
                              {doc.documentType.replace(/_/g, ' ')}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                doc.status === 'VERIFIED'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : doc.status === 'REJECTED'
                                  ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {doc.status}
                            </span>
                          </div>

                          <p className="text-[11px] text-gray-500 font-mono mt-0.5">
                            {doc.documentNumber && <span>Doc #: {doc.documentNumber} • </span>}
                            <span>Expires: {doc.expiresAt ? new Date(doc.expiresAt).toLocaleDateString('en-IN') : 'No Expiry'}</span>
                          </p>

                          {doc.status === 'REJECTED' && doc.rejectionReason && (
                            <p className="text-[10px] text-rose-700 bg-rose-50 p-1.5 rounded border border-rose-200 mt-1">
                              <strong>Rejection Reason:</strong> {doc.rejectionReason}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {doc.fileUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveDocPreview({
                                title: doc.documentType.replace(/_/g, ' '),
                                src: doc.fileUrl,
                              })
                            }
                            className="flex items-center gap-1 text-xs bg-white text-indigo-700 border border-gray-200 px-2.5 py-1.5 rounded-lg font-semibold hover:bg-indigo-50 shadow-xs"
                          >
                            <Eye size={13} /> View
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id)}
                          disabled={docsLoading}
                          className="flex items-center gap-1 text-xs bg-white text-rose-700 border border-rose-200 px-2.5 py-1.5 rounded-lg font-semibold hover:bg-rose-50 shadow-xs"
                          title="Delete document"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upload New Document Form */}
            <form onSubmit={handleUploadDocSubmit} className="pt-3 border-t space-y-3">
              <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                <Upload size={14} className="text-indigo-600" /> Upload or Replace Compliance Document
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Document Type *</label>
                  <select
                    value={newDocType}
                    onChange={(e) => setNewDocType(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2 bg-white text-gray-900 font-medium outline-none focus:border-indigo-500"
                  >
                    <option value="RC_FRONT">Registration Certificate (RC Front)</option>
                    <option value="RC_BACK">Registration Certificate (RC Back)</option>
                    <option value="INSURANCE_POLICY">Commercial Insurance Policy</option>
                    <option value="POLLUTION_CERTIFICATE">Pollution Under Control (PUC)</option>
                    <option value="FITNESS_CERTIFICATE">Commercial Fitness Certificate</option>
                    <option value="FASTAG">FASTag Tag Copy</option>
                    <option value="COMMERCIAL_PERMIT">Commercial State / All-India Permit</option>
                    <option value="OWNER_NOC">Owner NOC / Authorization</option>
                    <option value="OTHER">Other Compliance Document</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Document / Certificate #</label>
                  <input
                    type="text"
                    value={newDocNumber}
                    onChange={(e) => setNewDocNumber(e.target.value)}
                    placeholder="e.g. Policy #, PUC #, FASTag Tag ID"
                    className="w-full border border-gray-300 rounded-lg p-2 bg-white text-gray-900 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Issue Date (Optional)</label>
                  <input
                    type="date"
                    value={newDocIssuedAt}
                    onChange={(e) => setNewDocIssuedAt(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2 bg-white text-gray-900 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Expiry Date *</label>
                  <input
                    type="date"
                    value={newDocExpiresAt}
                    onChange={(e) => setNewDocExpiresAt(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2 bg-white text-gray-900 outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Conditional RC Fields */}
                {(newDocType === 'RC_FRONT' || newDocType === 'RC_BACK') && (
                  <>
                    <div>
                      <label className="block text-gray-700 font-semibold mb-1">Chassis Number (VIN)</label>
                      <input
                        type="text"
                        value={newDocChassis}
                        onChange={(e) => setNewDocChassis(e.target.value.toUpperCase())}
                        placeholder="e.g. MA1TA2BK8391024"
                        className="w-full border border-gray-300 rounded-lg p-2 bg-white text-gray-900 font-mono uppercase outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 font-semibold mb-1">Engine Number</label>
                      <input
                        type="text"
                        value={newDocEngine}
                        onChange={(e) => setNewDocEngine(e.target.value.toUpperCase())}
                        placeholder="e.g. ENG-782194"
                        className="w-full border border-gray-300 rounded-lg p-2 bg-white text-gray-900 font-mono uppercase outline-none focus:border-indigo-500"
                      />
                    </div>
                  </>
                )}

                {/* Conditional FASTag Field */}
                {newDocType === 'FASTAG' && (
                  <div className="sm:col-span-2">
                    <label className="block text-gray-700 font-semibold mb-1">FASTag Tag ID / Serial #</label>
                    <input
                      type="text"
                      value={newDocFastag}
                      onChange={(e) => setNewDocFastag(e.target.value)}
                      placeholder="e.g. FT-34982104"
                      className="w-full border border-gray-300 rounded-lg p-2 bg-white text-gray-900 font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                )}
              </div>

              {/* Document File Input */}
              <div className="border border-dashed border-gray-300 rounded-xl p-3 bg-gray-50 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <Upload size={16} className="text-indigo-600" />
                  <span className="font-medium">
                    {newDocFile ? newDocFile.name : 'Select PDF scan or clear photo of document'}
                  </span>
                </div>

                <label className="cursor-pointer text-xs font-semibold text-indigo-700 bg-white border border-gray-200 px-3 py-1.5 rounded-lg shadow-xs hover:bg-gray-100">
                  {newDocFile ? 'Change File' : 'Browse File'}
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setNewDocFile(file);
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <p className="text-[10px] text-gray-400">
                ⚡ Uploading an RC, Insurance, PUC, or Fitness certificate automatically updates the corresponding expiry date on your vehicle record in PostgreSQL and notifies Admin for verification.
              </p>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedVehicleDocs(null)}
                  className="px-4 py-2 border rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>

                <button
                  type="submit"
                  disabled={uploadingDoc || !newDocFile}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
                >
                  {uploadingDoc ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" /> Uploading & Syncing...
                    </>
                  ) : (
                    <>
                      <Upload size={13} /> Submit Document
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Image Preview Overlay */}
      {activeDocPreview && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setActiveDocPreview(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white rounded-xl p-4 overflow-hidden flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex justify-between items-center mb-3">
              <h4 className="text-sm font-bold text-gray-900">{activeDocPreview.title}</h4>
              <button
                onClick={() => setActiveDocPreview(null)}
                className="bg-gray-900 text-white rounded-full px-3 py-1 text-xs font-bold hover:bg-black"
              >
                ✕ Close Preview
              </button>
            </div>
            <div className="w-full h-[65vh] bg-gray-100 rounded-lg flex items-center justify-center p-2 overflow-hidden">
              <img
                src={activeDocPreview.src}
                alt={activeDocPreview.title}
                onError={(e) => {
                  e.currentTarget.src =
                    'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&q=80';
                }}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}