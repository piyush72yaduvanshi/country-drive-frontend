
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
  X,
  ShieldCheck,
  CheckCircle,
  Eye,
  AlertTriangle,
  Upload,
  Edit3,
  Trash2,
  Camera,
  ChevronDown,
  MapPin,
  Lock
} from 'lucide-react';

import { vendorApi } from '../lib/api';
import EditVehicleModal from './EditVehicleModal';
import LiveCameraModal from './common/LiveCameraModal';

const normalizeMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  return url.replace(/http:\/\/host\.docker\.internal:9000/g, 'http://localhost:9000');
};

// =====================================================
// VEHICLE PHOTO HELPER
// =====================================================

const getVehiclePhotos = (vehicle) => {
  if (!vehicle) return [];

  const photos = [];

  const addPhoto = (src, label, id = null, isPrimary = false) => {
    if (!src || typeof src !== 'string') return;

    const normalizedSrc = normalizeMediaUrl(src.trim());

    if (!normalizedSrc) return;

    const alreadyExists = photos.some(
      (photo) => photo.src === normalizedSrc
    );

    if (alreadyExists) return;

    photos.push({
      id,
      src: normalizedSrc,
      label,
      isPrimary: Boolean(isPrimary),
    });
  };

  // 1. Backend media array
  if (Array.isArray(vehicle.media)) {
    vehicle.media.forEach((media, index) => {
      if (typeof media === 'string') {
        addPhoto(media, `Vehicle Photo ${index + 1}`);
        return;
      }

      addPhoto(
        media.fileUrl || media.url || media.src,
        media.label || (
          media.isPrimary
            ? 'Primary Photo'
            : `Vehicle Photo ${index + 1}`
        ),
        media.id || null,
        media.isPrimary
      );
    });
  }

  // 2. Individual photo fields
  const namedPhotos = [
    { key: 'frontPhoto', label: 'Front Photo' },
    { key: 'rearPhoto', label: 'Rear Photo' },
    { key: 'leftPhoto', label: 'Left Side' },
    { key: 'rightPhoto', label: 'Right Side' },
    { key: 'interiorPhoto', label: 'Interior' },
    { key: 'dashboardPhoto', label: 'Dashboard' },
  ];

  namedPhotos.forEach(({ key, label }) => {
    addPhoto(vehicle[key], label);
  });

  // 3. Keep primary image first
  photos.sort(
    (a, b) => Number(b.isPrimary) - Number(a.isPrimary)
  );

  return photos;
};

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function VehiclesTab({
  vehicles = [],
  onOpenAddModal,
  onSaveVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
  onResubmitVehicle,
  onChangeVehicleStatus,
  onRefresh,
}) {

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [openStatusMenuId, setOpenStatusMenuId] = useState(null);
  const [statusError, setStatusError] = useState('');

  const itemsPerPage = 9;

  const changeVehicleStatus = async (vehicle, targetStatus) => {
    if (!onChangeVehicleStatus) return;
    const nextStatus = targetStatus || (vehicle.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE');
    setUpdatingStatusId(vehicle.id);
    setStatusError('');
    try {
      await onChangeVehicleStatus(vehicle.id, nextStatus);
    } catch (error) {
      const message = error?.message || '';
      setStatusError(message.includes('Route PATCH:') && message.includes('/status')
        ? 'Vehicle status updates are currently unavailable.'
        : message || 'Could not update vehicle availability.');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // Gallery states
  const [galleryPhotos, setGalleryPhotos] = useState([]);
  const [galleryVehicle, setGalleryVehicle] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Edit states
  const [editingVehicle, setEditingVehicle] = useState(null);

  // Delete states
  const [vehicleToDelete, setVehicleToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Document states
  const [selectedVehicleDocs, setSelectedVehicleDocs] = useState(null);
  const [activeDocPreview, setActiveDocPreview] = useState(null);
  const [vehicleDocsList, setVehicleDocsList] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [docError, setDocError] = useState('');
  const [docSuccess, setDocSuccess] = useState('');
  const [liveCameraGalleryOpen, setLiveCameraGalleryOpen] = useState(false);
  const [liveCameraDocOpen, setLiveCameraDocOpen] = useState(false);

  const [newDocType, setNewDocType] = useState('RC_FRONT');
  const [newDocNumber, setNewDocNumber] = useState('');
  const [newDocIssuedAt, setNewDocIssuedAt] = useState('');
  const [newDocExpiresAt, setNewDocExpiresAt] = useState('');
  const [newDocChassis, setNewDocChassis] = useState('');
  const [newDocEngine, setNewDocEngine] = useState('');
  const [newDocFastag, setNewDocFastag] = useState('');
  const [newDocFile, setNewDocFile] = useState(null);

  // =====================================================
  // FILTER VEHICLES
  // =====================================================

  const filteredVehicles = useMemo(() => {
    const list = Array.isArray(vehicles) ? vehicles : [];

    return list.filter((v) => {

      const search = searchQuery.toLowerCase();

      const matchesSearch =
        (v.name || '').toLowerCase().includes(search) ||
        (v.make || '').toLowerCase().includes(search) ||
        (v.model || '').toLowerCase().includes(search) ||
        (v.registrationNumber || v.regNumber || '')
          .toLowerCase()
          .includes(search) ||
        (v.city || '').toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === 'ALL' ||
        v.status === statusFilter ||
        (
          statusFilter === 'ACTIVE' &&
          ['AVAILABLE', 'APPROVED'].includes(v.status)
        ) ||
        (
          statusFilter === 'UNAVAILABLE' &&
          ['INACTIVE', 'DRAFT'].includes(v.status)
        );

      return matchesSearch && matchesStatus;
    });

  }, [vehicles, searchQuery, statusFilter]);

  const totalPages =
    Math.ceil(filteredVehicles.length / itemsPerPage) || 1;

  const paginatedVehicles = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;

    return filteredVehicles.slice(
      start,
      start + itemsPerPage
    );
  }, [filteredVehicles, currentPage]);

  const formatCurrency = (amount) =>
    Number(amount || 0).toLocaleString('en-IN');

  // =====================================================
  // GALLERY
  // =====================================================

  const openVehicleGallery = (vehicle, initialIndex = 0) => {

    const photos = getVehiclePhotos(vehicle);

    if (photos.length === 0) return;
    const finalPhotos = photos;

    setGalleryPhotos(finalPhotos);
    setGalleryVehicle(vehicle);

    setCurrentIndex(
      Math.min(
        Math.max(initialIndex, 0),
        finalPhotos.length - 1
      )
    );

    setIsModalOpen(true);
  };

  const handleNext = (e) => {
    e.stopPropagation();

    setCurrentIndex((prev) =>
      (prev + 1) % galleryPhotos.length
    );
  };

  const handlePrev = (e) => {
    e.stopPropagation();

    setCurrentIndex((prev) =>
      (prev - 1 + galleryPhotos.length) %
      galleryPhotos.length
    );
  };

  // =====================================================
  // UPLOAD ADDITIONAL PHOTO
  // =====================================================

  const uploadVehiclePhotoFile = async (file) => {
    if (!file || !galleryVehicle) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('Image size must be 10 MB or less.');
      return;
    }

    try {
      setUploadingPhoto(true);

      const res = await vendorApi.uploadFile(file, {
        category: 'VEHICLE_PHOTO',
        vehicleId: galleryVehicle.id,
      });

      if (!res?.fileUrl) {
        throw new Error('Photo upload failed.');
      }

      const nextIndex = galleryPhotos.length;

      const attachRes = await vendorApi.attachVehiclePhotos(
        galleryVehicle.id,
        [
          {
            fileUrl: res.fileUrl,
            storageKey: res.storageKey,
            isPrimary: nextIndex === 0,
            sortOrder: nextIndex,
          },
        ]
      );

      const returnedMedia =
        attachRes?.media ||
        attachRes?.data?.media ||
        attachRes?.vehicle?.media ||
        [];

      const uploadedPhoto = returnedMedia.find(
        (photo) =>
          photo.fileUrl === res.fileUrl ||
          photo.url === res.fileUrl
      );

      setGalleryPhotos((prev) => [
        ...prev,
        {
          id: uploadedPhoto?.id || null,
          label: `Vehicle Photo ${prev.length + 1}`,
          src: res.fileUrl,
          isPrimary: nextIndex === 0,
        },
      ]);

      if (onRefresh) await onRefresh();

      alert('Photo uploaded successfully!');

    } catch (err) {
      alert(err?.message || 'Failed to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUploadAdditionalPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await uploadVehiclePhotoFile(file);
  };

  // =====================================================
  // DELETE VEHICLE PHOTO
  // =====================================================

  const handleDeletePhoto = async (photo) => {

    if (!photo.id || !galleryVehicle) {
      alert(
        'This photo could not be removed. Please try again.'
      );
      return;
    }

    if (!confirm('Are you sure you want to delete this photo?')) {
      return;
    }

    try {

      await vendorApi.deleteVehiclePhoto(
        galleryVehicle.id,
        photo.id
      );

      const updatedPhotos = galleryPhotos.filter(
        (p) => p.id !== photo.id
      );

      setGalleryPhotos(updatedPhotos);

      setCurrentIndex((prev) =>
        Math.min(prev, Math.max(updatedPhotos.length - 1, 0))
      );

      if (onRefresh) await onRefresh();

      alert('Photo deleted successfully.');

    } catch (err) {

      alert(err?.message || 'Failed to delete photo.');
    }
  };

  // =====================================================
  // DOCUMENT MANAGEMENT
  // =====================================================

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

      const list =
        res?.documents ||
        res?.data?.documents ||
        res?.data ||
        (Array.isArray(res) ? res : []);

      setVehicleDocsList(Array.isArray(list) ? list : []);

    } catch (err) {

      setVehicleDocsList(vehicle.documents || []);

      setDocError(
        err?.message || 'Unable to load documents.'
      );

    } finally {

      setDocsLoading(false);
    }
  };

  const handleUploadDocSubmit = async (e) => {

    e.preventDefault();

    if (!selectedVehicleDocs || !newDocFile) {
      setDocError('Please select a document file.');
      return;
    }

    if (newDocFile.size > 10 * 1024 * 1024) {
      setDocError('Document size must be 10 MB or less.');
      return;
    }

    try {

      setUploadingDoc(true);
      setDocError('');
      setDocSuccess('');

      const uploadRes = await vendorApi.uploadFile(
        newDocFile,
        {
          category: 'VEHICLE_DOCUMENT',
          vehicleId: selectedVehicleDocs.id,
        }
      );

      if (!uploadRes?.fileUrl) {
        throw new Error('Storage upload failed.');
      }

      const payload = {
        documentType: newDocType,
        documentNumber: newDocNumber.trim() || undefined,
        storageKey: uploadRes.storageKey,
        fileUrl: uploadRes.fileUrl,
        issuedAt: newDocIssuedAt || undefined,
        expiresAt: newDocExpiresAt || undefined,

        metadata: {
          chassisNumber: newDocChassis.trim() || undefined,
          engineNumber: newDocEngine.trim() || undefined,
          fastagTagId: newDocFastag.trim() || undefined,
        },
      };

      await vendorApi.uploadVehicleDocument(
        selectedVehicleDocs.id,
        payload
      );

      setDocSuccess(
        `${newDocType.replace(/_/g, ' ')} uploaded successfully.`
      );

      setNewDocFile(null);
      setNewDocNumber('');
      setNewDocExpiresAt('');

      const freshRes = await vendorApi.getVehicleDocuments(
        selectedVehicleDocs.id
      );

      const list =
        freshRes?.documents ||
        freshRes?.data?.documents ||
        freshRes?.data ||
        (Array.isArray(freshRes) ? freshRes : []);

      setVehicleDocsList(Array.isArray(list) ? list : []);

      if (onRefresh) await onRefresh();

    } catch (err) {

      setDocError(
        err?.message || 'Failed to upload document.'
      );

    } finally {

      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId) => {

    if (!selectedVehicleDocs || !docId) return;

    if (!confirm('Remove this compliance document?')) return;

    try {

      setDocsLoading(true);
      setDocError('');

      await vendorApi.deleteVehicleDocument(
        selectedVehicleDocs.id,
        docId
      );

      setVehicleDocsList((prev) =>
        prev.filter((d) => d.id !== docId)
      );

      setDocSuccess('Document removed successfully.');

      if (onRefresh) await onRefresh();

    } catch (err) {

      setDocError(
        err?.message || 'Failed to remove document.'
      );

    } finally {

      setDocsLoading(false);
    }
  };

  // =====================================================
  // DELETE VEHICLE
  // =====================================================

  const confirmDeleteVehicle = async () => {

    if (!vehicleToDelete) return;

    try {

      setDeleting(true);

      if (onDeleteVehicle) {
        await onDeleteVehicle(vehicleToDelete.id);
      }

      setVehicleToDelete(null);

    } catch (err) {

      alert(err?.message || 'Failed to delete vehicle.');

    } finally {

      setDeleting(false);
    }
  };

  // =====================================================
  // MAIN UI
  // =====================================================

  return (

    <div className="w-full space-y-5">

      {/* HEADER */}

      <div className="host-fleet-heading flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">

        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold text-gray-950">
            Vehicle Fleet & Document Management
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Use Maintenance for temporary issues or Unavailable to take a listing off the marketplace. Existing bookings remain in your Bookings tab.
          </p>
        </div>

        <div className="host-fleet-actions flex flex-wrap items-center gap-2 shrink-0">

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-full cd-vendor-brand-gradient px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Vehicle
          </button>

        </div>
      </div>

      {statusError && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{statusError}</div>}

      {/* SEARCH AND FILTER */}

      <div className="host-fleet-filters bg-white p-3 rounded-xl border border-gray-200 shadow-sm">

        <div className="relative w-full min-w-0">

          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />

          <input
            type="text"
            placeholder="Search by make, model, or reg no..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 py-2 text-xs text-gray-800 outline-none focus:border-[#FF7A00] focus:bg-white"
          />

        </div>

        <div className="host-fleet-status flex items-center gap-1.5 min-w-0">

          <Filter className="h-3.5 w-3.5 text-gray-400 shrink-0 hidden sm:block" />

          {[
            'ALL',
            'ACTIVE',
            'MAINTENANCE',
            'UNAVAILABLE',
            'PENDING_VERIFICATION',
            'REJECTED',
          ].map((status) => (

            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setCurrentPage(1);
              }}
              className={`host-filter-chip px-2.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                statusFilter === status
                  ? 'cd-vendor-brand-gradient text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {status.toLowerCase().replace(/_/g, ' ')}
            </button>

          ))}

        </div>
      </div>

      {/* VEHICLE GRID */}

      {filteredVehicles.length === 0 ? (

        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-10 sm:py-12 text-center">

          <Car className="mx-auto h-9 w-9 text-gray-300" />

          <h3 className="mt-4 text-base font-bold text-gray-900">
            No vehicles found
          </h3>

          <p className="mt-1 text-xs text-gray-500">
            Add your first vehicle listing to start receiving bookings.
          </p>

          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full cd-vendor-brand-gradient px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Vehicle
          </button>

        </div>

      ) : (

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {paginatedVehicles.map((vehicle) => {

            const photos = getVehiclePhotos(vehicle);

            const primaryPhoto = photos[0]?.src;

            return (

              <article
                key={vehicle.id}
                className="flex min-w-0 flex-col overflow-visible rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-md"
              >

                {/* MAIN IMAGE */}

                <div
                  className="relative h-44 bg-gray-100 cursor-pointer overflow-hidden group"
                  onClick={() => openVehicleGallery(vehicle, 0)}
                  aria-label={photos.length ? `View photos for ${vehicle.name}` : 'No vehicle photos uploaded'}
                >

                  {primaryPhoto ? (
                    <img
                      src={primaryPhoto}
                      alt={vehicle.name || `${vehicle.make || ''} ${vehicle.model || ''}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                      <ImageIcon className="h-8 w-8" />
                      <span className="text-xs">No vehicle photos uploaded</span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">

                    <span className="text-white text-xs font-semibold flex items-center gap-1">
                      <ImageIcon className="h-3.5 w-3.5" />
                      View Photo Gallery ({photos.length})
                    </span>

                  </div>

                  {/* STATUS */}

                  <div className="absolute right-3 top-3 flex flex-col gap-1 items-end">

                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
                        ['ACTIVE', 'AVAILABLE', 'APPROVED'].includes(vehicle.status)
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : vehicle.status === 'ACTIVE_RENTAL'
                          ? 'border-blue-200 bg-blue-50 text-blue-700'
                          : vehicle.status === 'MAINTENANCE'
                          ? 'border-amber-200 bg-amber-50 text-amber-700'
                          : vehicle.status === 'INACTIVE'
                          ? 'border-slate-300 bg-slate-100 text-slate-700'
                          : vehicle.status === 'REJECTED'
                          ? 'border-rose-200 bg-rose-50 text-rose-700'
                          : 'border-blue-200 bg-blue-50 text-blue-700'
                      }`}
                    >
                      {vehicle.status === 'INACTIVE' ? 'UNAVAILABLE' : vehicle.status || 'PENDING'}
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

                {/* REJECTION MESSAGE */}

                {vehicle.status === 'REJECTED' && vehicle.rejectionReason && (

                  <div className="bg-rose-50 border-b border-rose-100 p-2.5 flex items-start gap-2 text-xs text-rose-800">

                    <AlertCircle className="h-4 w-4 shrink-0" />

                    <p>
                      <strong>Rejected:</strong> {vehicle.rejectionReason}
                    </p>

                  </div>

                )}

                {/* PHOTO GALLERY THUMBNAILS */}

                <div className="px-4 pt-3">

                  <div className="flex items-center justify-between mb-1.5">

                    <button
                      type="button"
                      onClick={() => openVehicleGallery(vehicle, 0)}
                      className="text-xs font-medium text-gray-500 flex items-center gap-1 hover:text-[#FF7A00]"
                    >
                      <ImageIcon className="h-3 w-3" />
                      Gallery ({photos.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => openDocumentsModal(vehicle)}
                      className="text-[11px] font-semibold text-[#FF7A00] hover:underline flex items-center gap-1 bg-orange-50 px-2 py-0.5 rounded"
                    >
                      <FileText className="h-3 w-3" />
                      Manage Docs ({vehicle.documents?.length || 0})
                    </button>

                  </div>

                  <div className="flex gap-1.5 overflow-x-auto pb-2">

                    {photos.length > 0 ? (

                      photos.map((photo, index) => (

                        <div
                          key={photo.id || `${photo.src}-${index}`}
                          onClick={() => openVehicleGallery(vehicle, index)}
                          title={photo.label}
                          className="relative h-12 w-16 shrink-0 rounded-md overflow-hidden border border-gray-200 bg-gray-100 cursor-pointer hover:opacity-80"
                        >

                          <img
                            src={photo.src}
                            alt={photo.label}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />

                          {photo.isPrimary && (
                            <span className="absolute bottom-0 left-0 right-0 cd-vendor-brand-gradient text-white text-[8px] text-center">
                              Primary
                            </span>
                          )}

                        </div>

                      ))

                    ) : (

                      <span className="text-[10px] text-gray-400 py-2">
                        No vehicle photos uploaded
                      </span>

                    )}

                  </div>

                </div>

                {/* CARD BODY */}

                <div className="flex flex-1 flex-col justify-between p-4 pt-2">

                  <div>

                    <div className="flex items-start justify-between gap-2">

                      <div>

                        <h3 className="text-sm font-bold text-gray-900">
                          {vehicle.name || `${vehicle.make || ''} ${vehicle.model || ''}`}
                        </h3>

                        <p className="font-mono text-xs text-gray-500">
                          {vehicle.registrationNumber || vehicle.regNumber}
                        </p>

                      </div>

                      <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1 border border-slate-200">
                        <MapPin className="h-3 w-3 text-[#FF7A00]" />
                        <span>{vehicle.city || 'City unset'}{vehicle.state ? `, ${vehicle.state}` : ''}</span>
                      </span>

                    </div>

                    {/* ATTRIBUTES */}

                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-gray-600">

                      {vehicle.category && (
                        <span className="rounded bg-gray-100 px-2 py-0.5">
                          {vehicle.category}
                        </span>
                      )}

                      {vehicle.fuelType && (
                        <span className="rounded bg-gray-100 px-2 py-0.5">
                          {vehicle.fuelType}
                        </span>
                      )}

                      {vehicle.transmission && (
                        <span className="rounded bg-gray-100 px-2 py-0.5">
                          {vehicle.transmission}
                        </span>
                      )}

                      {vehicle.seatingCapacity && (
                        <span className="rounded bg-gray-100 px-2 py-0.5">
                          {vehicle.seatingCapacity} Seats
                        </span>
                      )}

                    </div>

                    {/* PRICING */}

                    <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">

                      <div className="rounded-lg border border-gray-100 bg-gray-50 p-2">

                        <span className="block text-gray-400 text-[10px] uppercase">
                          Hourly
                        </span>

                        <span className="font-bold text-gray-900">
                          {vehicle.hourlyRate || vehicle.ratePerHour
                            ? `₹${formatCurrency(vehicle.hourlyRate || vehicle.ratePerHour)}`
                            : '--'}
                        </span>

                      </div>

                      <div className="rounded-lg border border-gray-100 bg-gray-50 p-2">

                        <span className="block text-gray-400 text-[10px] uppercase">
                          Daily
                        </span>

                        <span className="font-bold text-[#E56A00]">
                          {vehicle.dailyRate
                            ? `₹${formatCurrency(vehicle.dailyRate)}`
                            : '--'}
                        </span>

                      </div>

                      <div className="rounded-lg border border-gray-100 bg-gray-50 p-2">

                        <span className="block text-gray-400 text-[10px] uppercase">
                          Deposit
                        </span>

                        <span className="font-bold text-gray-900">
                          {vehicle.securityDeposit !== undefined &&
                          vehicle.securityDeposit !== null
                            ? `₹${formatCurrency(vehicle.securityDeposit)}`
                            : '--'}
                        </span>

                      </div>

                    </div>

                    {/* TELEMETRY */}

                    <div className="mt-2.5 flex items-center justify-between rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-1.5 text-[10px] text-slate-600 font-mono">

                      <span>
                        🏁 {vehicle.odometerReading != null
                          ? `${formatCurrency(vehicle.odometerReading)} KM`
                          : '0 KM'}
                      </span>

                      <span>
                        {vehicle.batteryLevel != null
                          ? `⚡ ${vehicle.batteryLevel}%`
                          : vehicle.fuelLevel != null
                          ? `⛽ ${vehicle.fuelLevel}%`
                          : '⛽ --'}
                      </span>

                      <span className={vehicle.rcExpiryAt ? 'text-emerald-700' : 'text-slate-400'}>
                        {vehicle.rcExpiryAt
                          ? `RC: ${new Date(vehicle.rcExpiryAt).toLocaleDateString('en-IN')}`
                          : 'RC: Pending'}
                      </span>

                    </div>

                  </div>

                  {/* CARD ACTIONS */}

                  <div className="border-t border-gray-200 pt-3 mt-3">

                    <div className="flex items-center justify-between gap-2">

                      <button
                        type="button"
                        onClick={() => setEditingVehicle(vehicle)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-xs hover:bg-gray-50 transition"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#FF7A00]" />
                        <span>Edit Details</span>
                      </button>

                      {['ACTIVE_RENTAL', 'BOOKED'].includes(vehicle.status) ? (
                        <div
                          title="Vehicle is currently on an active customer rental trip and cannot be modified until returned."
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700"
                        >
                          <Lock className="h-3 w-3" />
                          <span>On Trip</span>
                        </div>
                      ) : vehicle.verificationStatus === 'VERIFIED' ? (
                        <div className="relative">
                          <button
                            type="button"
                            disabled={updatingStatusId === vehicle.id}
                            onClick={() => setOpenStatusMenuId(openStatusMenuId === vehicle.id ? null : vehicle.id)}
                            className="inline-flex min-w-32 items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-orange-300 hover:bg-orange-50 disabled:cursor-wait disabled:opacity-60"
                            aria-expanded={openStatusMenuId === vehicle.id}
                          >
                            <span className="flex items-center gap-2">
                              <span className={`h-2 w-2 rounded-full ${['AVAILABLE', 'APPROVED'].includes(vehicle.status) ? 'bg-emerald-500' : vehicle.status === 'MAINTENANCE' ? 'bg-amber-500' : 'bg-gray-400'}`} />
                              {updatingStatusId === vehicle.id ? 'Updating…' : ['AVAILABLE', 'APPROVED'].includes(vehicle.status) ? 'Available' : vehicle.status === 'MAINTENANCE' ? 'Maintenance' : 'Unavailable'}
                            </span>
                            <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                          </button>
                          {openStatusMenuId === vehicle.id && (
                            <div className="absolute bottom-full right-0 z-30 mb-1 w-36 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                              {[
                                ['AVAILABLE', 'Available'],
                                ['MAINTENANCE', 'Maintenance'],
                                ['INACTIVE', 'Unavailable'],
                              ].map(([status, label]) => (
                                <button
                                  key={status}
                                  type="button"
                                  onClick={() => {
                                    setOpenStatusMenuId(null);
                                    void changeVehicleStatus(vehicle, status);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-700"
                                >
                                  <span className={`h-2 w-2 rounded-full ${status === 'AVAILABLE' ? 'bg-emerald-500' : status === 'MAINTENANCE' ? 'bg-amber-500' : 'bg-gray-400'}`} />
                                  {label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                          Verification Pending
                        </span>
                      )}

                    </div>

                  </div>

                </div>

              </article>

            );

          })}

        </div>

      )}

      {/* PAGINATION */}

      {filteredVehicles.length > itemsPerPage && (

        <div className="flex items-center justify-between border-t pt-4">

          <span className="text-xs text-gray-500">
            Page {currentPage} of {totalPages}
          </span>

          <div className="flex gap-2">

            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="px-3 py-2 border rounded-lg text-xs disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-3 py-2 border rounded-lg text-xs disabled:opacity-40"
            >
              Next
            </button>

          </div>

        </div>

      )}

      {/* EDIT VEHICLE MODAL */}

      {editingVehicle && (

        <EditVehicleModal
          vehicle={editingVehicle}
          onClose={() => setEditingVehicle(null)}
          onSave={async (updatedData) => {

            if (onSaveVehicle) {
              await onSaveVehicle(updatedData);
            } else if (onUpdateVehicle) {
              await onUpdateVehicle(updatedData);
            }

            setEditingVehicle(null);

          }}
        />

      )}

      {/* DELETE VEHICLE MODAL */}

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

            <p className="mt-2 text-xs text-gray-600">
              Are you sure you want to remove{' '}
              <strong>{vehicleToDelete.name}</strong>?
            </p>

            <p className="mt-2 text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
              Vehicle deletion may be restricted if active bookings exist.
            </p>

            <div className="mt-6 flex justify-end gap-3">

              <button
                type="button"
                disabled={deleting}
                onClick={() => setVehicleToDelete(null)}
                className="px-4 py-2 border rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteVehicle}
                className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>

            </div>

          </div>

        </div>

      )}

      {/* PHOTO GALLERY MODAL */}

      {isModalOpen && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setIsModalOpen(false)}
        >

          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl p-5 overflow-hidden shadow-2xl flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >

            {/* GALLERY HEADER */}

            <div className="w-full flex justify-between items-center gap-2 mb-3">

              <div className="flex flex-wrap items-center gap-2">

                <span className="text-xs font-bold text-gray-900 bg-gray-100 px-3 py-1 rounded-full">
                  {galleryPhotos[currentIndex]?.label} ({currentIndex + 1} of {galleryPhotos.length})
                </span>

                {galleryPhotos[currentIndex]?.isPrimary && (

                  <span className="text-[10px] font-bold text-[#E56A00] bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full">
                    Primary Photo
                  </span>

                )}

              </div>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  onClick={() => setLiveCameraGalleryOpen(true)}
                  disabled={uploadingPhoto}
                  className={`inline-flex items-center gap-1 bg-orange-50 text-[#E56A00] text-xs font-semibold px-3 py-1 rounded-lg border border-orange-200 hover:bg-orange-100 transition shadow-xs ${uploadingPhoto ? 'opacity-50 pointer-events-none' : ''}`}
                  title="Capture live photo with camera"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Live Photo</span>
                </button>

                <label className={`cursor-pointer inline-flex items-center gap-1 bg-white text-slate-700 text-xs font-semibold px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 transition shadow-xs ${uploadingPhoto ? 'opacity-50 pointer-events-none' : ''}`}>

                  <Upload className="h-3.5 w-3.5" />

                  {uploadingPhoto ? 'Uploading...' : 'Upload File'}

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
                    className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 px-2.5 py-1 rounded-lg border border-rose-200"
                    title="Delete current photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                )}

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-gray-900 text-white rounded-lg px-3 py-1 text-xs font-bold"
                >
                  ✕ Close
                </button>

              </div>

            </div>

            {/* MAIN GALLERY IMAGE */}

            <div className="relative w-full flex items-center justify-center bg-black rounded-xl overflow-hidden h-[55vh]">

              <img
                src={galleryPhotos[currentIndex]?.src}
                alt="Vehicle view"
                className="max-h-full max-w-full object-contain"
              />

              {galleryPhotos.length > 1 && (

                <button
                  type="button"
                  onClick={handlePrev}
                  className="absolute left-3 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-md"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

              )}

              {galleryPhotos.length > 1 && (

                <button
                  type="button"
                  onClick={handleNext}
                  className="absolute right-3 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-md"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>

              )}

            </div>

            {/* ALL THUMBNAILS */}

            <div className="w-full flex gap-2 overflow-x-auto pt-3 justify-center">

              {galleryPhotos.map((photo, index) => (

                <button
                  type="button"
                  key={photo.id || `${photo.src}-${index}`}
                  onClick={() => setCurrentIndex(index)}
                  title={photo.label}
                  className={`relative h-12 w-16 shrink-0 rounded-lg overflow-hidden border-2 transition ${
                    currentIndex === index
                      ? 'border-[#FF7A00] scale-105'
                      : 'border-gray-200 opacity-60'
                  }`}
                >

                  <img
                    src={photo.src}
                    alt={photo.label}
                    className="h-full w-full object-cover"
                  />

                </button>

              ))}

            </div>

            <p className="text-[10px] text-gray-400 mt-2">
              {galleryPhotos.length} photo{galleryPhotos.length === 1 ? '' : 's'} in this gallery
            </p>

          </div>

        </div>

      )}

      {/* DOCUMENT MANAGEMENT MODAL */}

      {selectedVehicleDocs && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm"
          onClick={() => setSelectedVehicleDocs(null)}
        >

          <div
            className="relative max-w-2xl w-full bg-white rounded-2xl p-6 overflow-hidden shadow-2xl flex flex-col space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >

            {/* HEADER */}

            <div className="flex items-center justify-between border-b pb-3.5">

              <div className="flex items-center gap-2.5">

                <div className="p-2 rounded-xl bg-orange-50 text-[#FF7A00]">
                  <ShieldCheck size={20} />
                </div>

                <div>

                  <h3 className="text-base font-bold text-gray-900">
                    Vehicle Compliance & Documents
                  </h3>

                  <p className="text-xs text-gray-500">
                    {selectedVehicleDocs.name} • {vehicleDocsList.length} documents
                  </p>

                </div>

              </div>

              <button
                type="button"
                onClick={() => setSelectedVehicleDocs(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>

            </div>

            {/* ERROR / SUCCESS */}

            {docError && (

              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                <AlertTriangle size={15} className="inline mr-2" />
                {docError}
              </div>

            )}

            {docSuccess && (

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs">
                <CheckCircle size={15} className="inline mr-2" />
                {docSuccess}
              </div>

            )}

            {/* DOCUMENT LIST */}

            <div className="space-y-2.5">

              <div className="flex items-center justify-between">

                <h4 className="text-xs font-bold text-gray-800 uppercase">
                  Attached Compliance Documents
                </h4>

                {docsLoading && (

                  <RefreshCw size={13} className="animate-spin text-[#FF7A00]" />

                )}

              </div>

              {vehicleDocsList.length === 0 && !docsLoading ? (

                <div className="p-6 text-center rounded-xl border border-dashed border-gray-200 bg-gray-50 text-gray-500 text-xs">
                  No compliance documents uploaded yet.
                </div>

              ) : (

                <div className="space-y-2 max-h-56 overflow-y-auto">

                  {vehicleDocsList.map((doc) => (

                    <div
                      key={doc.id}
                      className="p-3 rounded-xl border border-gray-200 bg-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >

                      <div className="flex items-start gap-3">

                        <FileText size={16} className="text-[#FF7A00] mt-1" />

                        <div>

                          <span className="text-xs font-bold text-gray-900">
                            {(doc.documentType || 'DOCUMENT').replace(/_/g, ' ')}
                          </span>

                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {doc.documentNumber || 'No document number'}
                          </p>

                          <p className="text-[10px] text-gray-500">
                            Expires: {doc.expiresAt
                              ? new Date(doc.expiresAt).toLocaleDateString('en-IN')
                              : 'No expiry'}
                          </p>

                          {doc.status === 'REJECTED' && doc.rejectionReason && (

                            <p className="text-[10px] text-rose-700 mt-1">
                              {doc.rejectionReason}
                            </p>

                          )}

                        </div>

                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">

                        {doc.fileUrl && (

                          <button
                            type="button"
                            onClick={() => setActiveDocPreview({
                              title: doc.documentType || 'Document',
                              src: normalizeMediaUrl(doc.fileUrl),
                            })}
                            className="flex items-center gap-1 text-xs bg-white text-[#E56A00] border px-2.5 py-1.5 rounded-lg font-semibold"
                          >
                            <Eye size={13} />
                            View
                          </button>

                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id)}
                          disabled={docsLoading}
                          className="flex items-center text-xs bg-white text-rose-700 border border-rose-200 px-2.5 py-1.5 rounded-lg"
                        >
                          <Trash2 size={13} />
                        </button>

                      </div>

                    </div>

                  ))}

                </div>

              )}

            </div>

            {/* UPLOAD DOCUMENT FORM */}

            <form
              onSubmit={handleUploadDocSubmit}
              className="pt-3 border-t space-y-3"
            >

              <h4 className="text-xs font-bold text-gray-800 uppercase">
                Upload Compliance Document
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">

                <div>

                  <label className="block text-gray-700 font-semibold mb-1">
                    Document Type *
                  </label>

                  <select
                    value={newDocType}
                    onChange={(e) => setNewDocType(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2 bg-white text-gray-900"
                  >
                    <option value="RC_FRONT">RC Front</option>
                    <option value="RC_BACK">RC Back</option>
                    <option value="INSURANCE_POLICY">Insurance</option>
                    <option value="POLLUTION_CERTIFICATE">PUC</option>
                    <option value="FITNESS_CERTIFICATE">Fitness</option>
                    <option value="FASTAG">FASTag</option>
                    <option value="COMMERCIAL_PERMIT">Commercial Permit</option>
                    <option value="OWNER_NOC">Owner NOC</option>
                    <option value="OTHER">Other</option>
                  </select>

                </div>

                <div>

                  <label className="block text-gray-700 font-semibold mb-1">
                    Document Number
                  </label>

                  <input
                    type="text"
                    value={newDocNumber}
                    onChange={(e) => setNewDocNumber(e.target.value)}
                    placeholder="Document number"
                    className="w-full border border-gray-300 rounded-lg p-2"
                  />

                </div>

                <div>

                  <label className="block text-gray-700 font-semibold mb-1">
                    Issue Date
                  </label>

                  <input
                    type="date"
                    value={newDocIssuedAt}
                    onChange={(e) => setNewDocIssuedAt(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2"
                  />

                </div>

                <div>

                  <label className="block text-gray-700 font-semibold mb-1">
                    Expiry Date
                  </label>

                  <input
                    type="date"
                    value={newDocExpiresAt}
                    onChange={(e) => setNewDocExpiresAt(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2"
                  />

                </div>

                {(newDocType === 'RC_FRONT' || newDocType === 'RC_BACK') && (

                  <>

                    <div>

                      <label className="block text-gray-700 font-semibold mb-1">
                        Chassis Number
                      </label>

                      <input
                        type="text"
                        value={newDocChassis}
                        onChange={(e) => setNewDocChassis(e.target.value.toUpperCase())}
                        className="w-full border border-gray-300 rounded-lg p-2"
                      />

                    </div>

                    <div>

                      <label className="block text-gray-700 font-semibold mb-1">
                        Engine Number
                      </label>

                      <input
                        type="text"
                        value={newDocEngine}
                        onChange={(e) => setNewDocEngine(e.target.value.toUpperCase())}
                        className="w-full border border-gray-300 rounded-lg p-2"
                      />

                    </div>

                  </>

                )}

                {newDocType === 'FASTAG' && (

                  <div className="sm:col-span-2">

                    <label className="block text-gray-700 font-semibold mb-1">
                      FASTag ID
                    </label>

                    <input
                      type="text"
                      value={newDocFastag}
                      onChange={(e) => setNewDocFastag(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2"
                    />

                  </div>

                )}

              </div>

              {/* FILE INPUT */}

              <div className="border border-dashed border-gray-300 rounded-xl p-3 bg-gray-50 flex items-center justify-between gap-2">

                <div className="flex items-center gap-2 text-xs text-gray-600 min-w-0">
                  <Upload size={16} className="text-[#FF7A00] shrink-0" />
                  <span className="truncate">
                    {newDocFile
                      ? newDocFile.name
                      : 'Select PDF or document image'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setLiveCameraDocOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#E56A00] bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-lg hover:bg-orange-100 transition shadow-xs"
                    title="Scan document live with camera"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Live Scan</span>
                  </button>

                  <label className="cursor-pointer text-xs font-semibold text-slate-700 bg-white border border-gray-200 px-3 py-1.5 rounded-lg shrink-0 hover:bg-gray-50 transition shadow-xs">
                    {newDocFile ? 'Change File' : 'Browse'}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        setNewDocFile(e.target.files?.[0] || null);
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

              </div>

              <p className="text-[10px] text-gray-400">
                Upload your vehicle documents for verification.
              </p>

              <div className="flex justify-end gap-2.5 pt-2">

                <button
                  type="button"
                  onClick={() => setSelectedVehicleDocs(null)}
                  className="px-4 py-2 border rounded-lg text-xs font-semibold text-gray-700"
                >
                  Close
                </button>

                <button
                  type="submit"
                  disabled={uploadingDoc || !newDocFile}
                  className="px-5 py-2 cd-vendor-brand-gradient text-white rounded-lg text-xs font-semibold hover:opacity-95 disabled:opacity-50 flex items-center gap-1.5"
                >
                  {uploadingDoc ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload size={13} />
                      Submit Document
                    </>
                  )}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* DOCUMENT PREVIEW */}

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

              <h4 className="text-sm font-bold text-gray-900">
                {activeDocPreview.title}
              </h4>

              <button
                type="button"
                onClick={() => setActiveDocPreview(null)}
                className="bg-gray-900 text-white rounded-full px-3 py-1 text-xs font-bold"
              >
                ✕ Close
              </button>

            </div>

            <div className="w-full h-[65vh] bg-gray-100 rounded-lg flex items-center justify-center p-2 overflow-hidden">

              {activeDocPreview.src?.toLowerCase().includes('.pdf') ? (

                <iframe
                  src={activeDocPreview.src}
                  title={activeDocPreview.title}
                  className="w-full h-full"
                />

              ) : (

                <img
                  src={activeDocPreview.src}
                  alt={activeDocPreview.title}
                  className="max-h-full max-w-full object-contain"
                />

              )}

            </div>

          </div>

        </div>

      )}

      {/* Live Camera for Vehicle Gallery Photos */}
      <LiveCameraModal
        isOpen={liveCameraGalleryOpen}
        onClose={() => setLiveCameraGalleryOpen(false)}
        title="Live Vehicle Photo"
        guidanceText="Capture a clear live angle of this vehicle."
        defaultFacingMode="environment"
        filenamePrefix="vehicle_gallery"
        themeColor="#FF7900"
        onCapture={(file) => {
          setLiveCameraGalleryOpen(false);
          uploadVehiclePhotoFile(file);
        }}
      />

      {/* Live Camera for Vehicle Documents */}
      <LiveCameraModal
        isOpen={liveCameraDocOpen}
        onClose={() => setLiveCameraDocOpen(false)}
        title="Live Document Scan"
        guidanceText="Position the physical document flat and clearly inside the frame."
        defaultFacingMode="environment"
        filenamePrefix="vehicle_doc"
        themeColor="#FF7900"
        onCapture={(file) => {
          setNewDocFile(file);
          setLiveCameraDocOpen(false);
        }}
      />
    </div>
  );
}
