// Frontend/Vendor/components/KycTab.js
import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Upload,
  CheckCircle2,
  FileText,
  AlertTriangle,
  Trash2,
  Camera,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { vendorApi } from '../lib/api';
import LiveCameraModal from './common/LiveCameraModal';

const pendingLoads = new Map();

function loadKycData(hostId) {
  if (pendingLoads.has(hostId)) return pendingLoads.get(hostId);
  const request = (async () => {
    const results = [];
    for (const load of [vendorApi.getKycStatus, vendorApi.getKycDocuments, vendorApi.getKycSelfie]) {
      try {
        results.push({ status: 'fulfilled', value: await load() });
      } catch (reason) {
        results.push({ status: 'rejected', reason });
        if (reason?.status === 401 || reason?.status === 429) break;
      }
    }
    return results;
  })().finally(() => pendingLoads.delete(hostId));
  pendingLoads.set(hostId, request);
  return request;
}

export default function KycTab({ currentHost }) {
  const [loading, setLoading] = useState(true);
  const [kycStatus, setKycStatus] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [selfie, setSelfie] = useState(null);
  const [documentsLoaded, setDocumentsLoaded] = useState(false);
  const [selfieLoaded, setSelfieLoaded] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [selfieFile, setSelfieFile] = useState(null);
  const [uploadingSelfie, setUploadingSelfie] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [docType, setDocType] = useState('DRIVING_LICENSE_FRONT');
  const [docNumber, setDocNumber] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [cameraModalTarget, setCameraModalTarget] = useState(null);

  const applyKycData = ([statusRes, docsRes, selfieRes]) => {
    if (statusRes?.status === 'fulfilled') setKycStatus(statusRes.value);
    if (docsRes?.status === 'fulfilled') {
      const list = Array.isArray(docsRes.value) ? docsRes.value : docsRes.value?.documents;
      if (Array.isArray(list)) {
        setDocuments(list);
        setDocumentsLoaded(true);
      }
      else setFeedback({ type: 'error', message: 'KYC documents response was not in the expected format.' });
    }
    if (selfieRes?.status === 'fulfilled') {
      setSelfie(selfieRes.value?.selfie || null);
      setSelfieLoaded(true);
    }
    const rateLimit = [statusRes, docsRes, selfieRes].find((result) => result?.reason?.status === 429);
    if (rateLimit) {
      const wait = rateLimit.reason.retryAfterMs;
      setRetryAt(Date.now() + wait);
      setFeedback({ type: 'error', message: `Too many requests. Try refreshing KYC in ${Math.ceil(wait / 1000)} seconds.` });
      return;
    }
    const errors = [statusRes, docsRes, selfieRes]
      .filter((result) => result?.status === 'rejected')
      .map((result) => result.reason?.message || 'KYC information request failed.');
    if (errors.length) setFeedback({ type: 'error', message: [...new Set(errors)].join(' ') });
  };

  const fetchKycData = async () => {
    try {
      applyKycData(await loadKycData(currentHost?.id));
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Could not load KYC information.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    loadKycData(currentHost?.id)
      .then((data) => {
        if (active) applyKycData(data);
      })
      .catch((err) => {
        if (active) setFeedback({ type: 'error', message: err?.message || 'Could not load KYC information.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentHost?.id]);

  useEffect(() => {
    if (!retryAt) return;
    const timer = window.setTimeout(() => setRetryAt(0), Math.max(0, retryAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [retryAt]);

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ type: 'error', message: 'Please select a document file to upload.' });
      return;
    }

    try {
      setUploading(true);
      setFeedback({ type: '', message: '' });

      // Upload file to MinIO
      const uploadRes = await vendorApi.uploadFile(selectedFile, {
        category: 'KYC_DOCUMENT',
      });

      if (!uploadRes?.fileUrl || !uploadRes?.storageKey) {
        throw new Error('Storage upload failed to return valid file reference.');
      }

      // Record document in backend KYC registry
      await vendorApi.uploadKycDocument({
        documentType: docType,
        documentNumber: docNumber.trim() || undefined,
        fileUrl: uploadRes.fileUrl,
        storageKey: uploadRes.storageKey,
        mimeType: selectedFile.type || undefined,
        fileSize: selectedFile.size,
      });

      setFeedback({ type: 'success', message: 'KYC document uploaded successfully for review!' });
      setSelectedFile(null);
      setDocNumber('');
      await fetchKycData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Document upload failed. Please try again.' });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      setLoading(true);
      await vendorApi.deleteKycDocument(docId);
      setFeedback({ type: 'success', message: 'Document deleted successfully.' });
      await fetchKycData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete document.' });
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSelfie = async () => {
    if (!selfieFile) {
      setFeedback({ type: 'error', message: 'Select a selfie image before uploading.' });
      return;
    }
    try {
      setUploadingSelfie(true);
      setFeedback({ type: '', message: '' });
      const upload = await vendorApi.uploadFile(selfieFile, { category: 'KYC_SELFIE' });
      if (!upload?.fileUrl || !upload?.storageKey) throw new Error('Storage upload did not return a valid selfie reference.');
      await vendorApi.uploadKycSelfie({ selfieUrl: upload.fileUrl, storageKey: upload.storageKey });
      setSelfieFile(null);
      setFeedback({ type: 'success', message: 'Selfie submitted for backend verification.' });
      await fetchKycData();
    } catch (error) {
      setFeedback({ type: 'error', message: error?.message || 'Selfie upload failed.' });
    } finally {
      setUploadingSelfie(false);
    }
  };

  const handleRefresh = () => {
    if (loading || retryAt > Date.now()) return;
    setFeedback({ type: '', message: '' });
    setLoading(true);
    fetchKycData();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Partner KYC & Trust Compliance</h2>
          <p className="mt-1 text-xs text-slate-500">
            Verify your government identity, driving licence, and business records for vehicle listing approval.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
              kycStatus?.overallStatus === 'VERIFIED' || kycStatus?.kycStatus === 'VERIFIED' || currentHost?.kycStatus === 'VERIFIED'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            {kycStatus?.overallStatus || kycStatus?.kycStatus || currentHost?.kycStatus || 'STATUS UNAVAILABLE'}
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || retryAt > 0}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-50"
            title="Refresh KYC Status"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {feedback.message && (
        <div
          className={`rounded-xl border p-4 text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 text-rose-600" />}
          {feedback.message}
        </div>
      )}

      {/* KYC Checklist Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Identity Status</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-lg font-bold text-slate-900">
            {(kycStatus?.kycStatus || kycStatus?.overallStatus) === 'VERIFIED' ? 'Identity Confirmed' : (kycStatus?.kycStatus || kycStatus?.overallStatus) === 'REJECTED' ? 'Verification Rejected' : kycStatus ? 'Verification Under Review' : 'Status unavailable'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {(kycStatus?.kycStatus || kycStatus?.overallStatus) === 'VERIFIED'
              ? 'All government documents have been authenticated.'
              : kycStatus?.rejectionReason || 'Government ID verification ensures safety and marketplace trust.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Driving Licence</span>
            <FileText className="h-4 w-4 text-[#FF7A00]" />
          </div>
          <p className="text-lg font-bold text-slate-900">
            {!documentsLoaded ? 'Status unavailable' : documents.some((d) => d.documentType?.includes('LICENSE')) ? 'Uploaded & Logged' : 'Upload Required'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Valid Commercial or Non-Transport DL is mandatory for self-drive vehicle hosts.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Selfie Verification</span>
            <Camera className="h-4 w-4 text-[#FF7900]" />
          </div>
          <p className="text-lg font-bold text-slate-900">
            {!selfieLoaded ? 'Status unavailable' : selfie?.status === 'VERIFIED' ? 'Facial Match Verified' : selfie?.status === 'REJECTED' ? 'Selfie Rejected' : selfie ? 'Under Review' : 'Not Submitted'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Submit a selfie image for the backend verification workflow.
          </p>
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setCameraModalTarget({ type: 'selfie', label: 'Vendor Live Selfie', facingMode: 'user' })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 border border-orange-200 px-3 py-1.5 text-[11px] font-semibold text-[#E56A00] hover:bg-orange-100 transition shadow-xs"
            >
              <Camera size={13} />
              <span>Live Selfie Camera</span>
            </button>
            <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs">
              <Upload size={13} />
              <span>{selfieFile ? 'Change File' : 'Upload File'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setSelfieFile(e.target.files?.[0] || null)} className="hidden" />
            </label>
            {selfieFile && (
              <button type="button" disabled={uploadingSelfie} onClick={handleUploadSelfie} className="rounded-lg cd-vendor-brand-gradient px-3.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50 shadow-xs">
                {uploadingSelfie ? 'Uploading…' : 'Submit Selfie'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Upload New Document Form */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/50 px-5 py-4 flex items-center gap-2">
          <Upload className="h-4 w-4 text-[#FF7A00]" />
          <h3 className="text-sm font-bold text-slate-900">Upload New KYC Document</h3>
        </div>

        <form onSubmit={handleUploadDocument} className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Document Type *</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 outline-none focus:border-[#FF7A00]"
              >
                <option value="DRIVING_LICENSE_FRONT">Driving Licence (Front)</option>
                <option value="DRIVING_LICENSE_BACK">Driving Licence (Back)</option>
                <option value="AADHAAR_FRONT">Aadhaar Card (Front)</option>
                <option value="AADHAAR_BACK">Aadhaar Card (Back)</option>
                <option value="PASSPORT_FRONT">Passport</option>
                <option value="VOTER_ID">Voter ID</option>
                <option value="OTHER">PAN Card / Business GSTIN / Other</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Document Number (Optional)</label>
              <input
                type="text"
                placeholder="e.g. DL-0420110023412"
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 uppercase outline-none focus:border-[#FF7A00]"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Select File (Image or PDF) *</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCameraModalTarget({ type: 'doc', label: 'KYC Document Scan', facingMode: 'environment' })}
                  className="inline-flex items-center gap-1 rounded-lg bg-orange-50 border border-orange-200 px-2.5 py-1.5 text-xs font-semibold text-[#E56A00] hover:bg-orange-100 transition shadow-xs shrink-0"
                >
                  <Camera size={13} />
                  <span>Live Scan</span>
                </button>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                  required={!selectedFile}
                />
              </div>
              {selectedFile && (
                <p className="text-[10px] text-emerald-600 font-semibold mt-1">Ready: {selectedFile.name}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="inline-flex items-center gap-1.5 rounded-lg cd-vendor-brand-gradient px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Uploading to MinIO...
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" /> Submit Document
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Uploaded Documents List */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/50 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#FF7A00]" />
            <h3 className="text-sm font-bold text-slate-900">Uploaded KYC Records</h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">{documents.length} documents</span>
        </div>

        <div className="divide-y divide-slate-100">
          {documents.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <FileText className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">No KYC documents uploaded yet</p>
              <p className="text-xs text-slate-500 mt-1">Upload your Driving Licence or Govt ID above.</p>
            </div>
          ) : (
            documents.map((doc) => (
              <div key={doc.id} className="p-4 flex items-center justify-between hover:bg-slate-50/80 transition">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-orange-50 text-[#FF7A00] flex items-center justify-center font-bold text-xs">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{doc.documentType?.replace(/_/g, ' ')}</p>
                    <p className="text-[11px] text-slate-500">
                      {doc.documentNumber ? `ID: ${doc.documentNumber}` : 'Standard Upload'} • Uploaded on{' '}
                      {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString('en-IN') : 'Date unavailable'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      doc.verificationStatus === 'VERIFIED'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : doc.verificationStatus === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {doc.verificationStatus || 'UNDER_REVIEW'}
                  </span>

                  {doc.fileUrl && (
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-[#FF7A00] hover:bg-slate-100"
                      title="View Document"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={doc.verificationStatus === 'VERIFIED'}
                    onClick={() => handleDeleteDocument(doc.id)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                    title={doc.verificationStatus === 'VERIFIED' ? 'Verified documents cannot be deleted' : 'Delete Document'}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Live Camera Modal for Vendor Selfie & Documents */}
      <LiveCameraModal
        isOpen={Boolean(cameraModalTarget)}
        onClose={() => setCameraModalTarget(null)}
        title={cameraModalTarget?.label || 'Live Camera Capture'}
        guidanceText={
          cameraModalTarget?.type === 'selfie'
            ? 'Align your face in the center and click capture.'
            : 'Align the physical document flat and clearly inside the frame.'
        }
        defaultFacingMode={cameraModalTarget?.facingMode || 'environment'}
        filenamePrefix={cameraModalTarget?.type === 'selfie' ? 'vendor_selfie' : 'vendor_kyc'}
        themeColor="#FF7900"
        onCapture={(file) => {
          if (cameraModalTarget?.type === 'selfie') {
            setSelfieFile(file);
          } else {
            setSelectedFile(file);
          }
          setCameraModalTarget(null);
        }}
      />
    </div>
  );
}
