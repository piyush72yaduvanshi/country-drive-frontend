import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, X, Check, RotateCcw, Upload, AlertCircle } from 'lucide-react';

/**
 * Reusable Live Camera Capture Modal for Vendor Fleet & Document Uploads.
 * Enables direct camera capture for vehicle inspection, exterior/interior photos,
 * and compliance document scans.
 */
export default function LiveCameraModal({
  isOpen,
  onClose,
  onCapture,
  title = 'Live Camera Capture',
  guidanceText = 'Align the vehicle angle or document clearly within the guide frame.',
  defaultFacingMode = 'environment',
  filenamePrefix = 'vehicle_capture',
  themeColor = '#FF7900', // CountryDrive Primary Orange
}) {
  const [facingMode, setFacingMode] = useState(defaultFacingMode);
  const [stream, setStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const videoRef = useRef(null);
  const fileFallbackRef = useRef(null);

  // Stop camera stream safely
  const stopStream = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      setStream(null);
    }
  }, [stream]);

  // Enumerate devices to check for multiple cameras
  useEffect(() => {
    if (navigator?.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(videoInputs.length > 1);
        })
        .catch(() => setHasMultipleCameras(false));
    }
  }, []);

  // Start video stream
  const startCamera = useCallback(async (mode) => {
    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported by this browser. Please use the file upload option.');
      return;
    }

    setCameraLoading(true);
    setCameraError(null);

    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }

    try {
      let mediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode || facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
      } catch {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode || facingMode },
          audio: false,
        });
      }

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      console.warn('Camera initialization failed:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Camera permission was denied. Please allow camera permissions in your browser or select an image from your device.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera found on this device. Please select an image from your device.');
      } else {
        setCameraError(`Unable to start camera: ${err.message || 'Check camera access'}. You can still upload from files.`);
      }
    } finally {
      setCameraLoading(false);
    }
  }, [facingMode, stream]);

  // Start camera when modal opens
  useEffect(() => {
    if (isOpen) {
      setCapturedImage(null);
      setCameraError(null);
      setFacingMode(defaultFacingMode);
      startCamera(defaultFacingMode);
    } else {
      stopStream();
      setCapturedImage(null);
    }

    return () => {
      stopStream();
    };
  }, [isOpen, defaultFacingMode]);

  // Flip camera between front and environment
  const handleFlipCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  // Capture snapshot from video stream
  const handleSnap = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedImage(dataUrl);
    stopStream();
  };

  // Retake photo
  const handleRetake = () => {
    setCapturedImage(null);
    startCamera(facingMode);
  };

  // Confirm photo and convert to File
  const handleConfirm = () => {
    if (!capturedImage) return;

    try {
      const arr = capturedImage.split(',');
      const mime = arr[0].match(/:(.*?);/)[1] || 'image/jpeg';
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const blob = new Blob([u8arr], { type: mime });
      const filename = `${filenamePrefix}_${Date.now()}.jpg`;
      const file = new File([blob], filename, { type: mime });

      if (onCapture) {
        onCapture(file, capturedImage);
      }
      handleClose();
    } catch (err) {
      console.error('Failed to process captured photo:', err);
    }
  };

  // Fallback file input change
  const handleFallbackFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result;
        if (onCapture) {
          onCapture(file, dataUrl);
        }
        handleClose();
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClose = () => {
    stopStream();
    setCapturedImage(null);
    if (onClose) onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] border border-slate-200">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
              style={{ backgroundColor: themeColor }}
            >
              <Camera size={16} />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">{title}</h3>
              <p className="text-[11px] text-slate-500">
                {capturedImage ? 'Review capture before saving' : guidanceText}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
          >
            <X size={15} />
          </button>
        </div>

        {/* Viewport Area */}
        <div className="relative bg-slate-950 min-h-[300px] max-h-[440px] flex items-center justify-center overflow-hidden">
          {capturedImage ? (
            <img
              src={capturedImage}
              alt="Captured Preview"
              className="w-full max-h-[440px] object-contain"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full max-h-[440px] object-cover ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                } ${cameraLoading || cameraError ? 'hidden' : 'block'}`}
              />

              {/* Guide Frame */}
              {!cameraLoading && !cameraError && (
                <div className="absolute inset-4 border-2 border-dashed border-white/50 rounded-xl pointer-events-none flex items-end justify-center p-3">
                  <span className="bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-semibold px-3 py-1 rounded-full">
                    Keep inside guide frame &bull; Clear lighting
                  </span>
                </div>
              )}
            </>
          )}

          {cameraLoading && !capturedImage && (
            <div className="text-center text-white p-6">
              <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-[#FF7900]" />
              <p className="text-xs font-semibold">Accessing camera...</p>
            </div>
          )}

          {cameraError && !capturedImage && (
            <div className="p-6 text-center max-w-sm text-white">
              <div className="w-10 h-10 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center mx-auto mb-2.5">
                <AlertCircle size={20} />
              </div>
              <h4 className="text-xs font-bold mb-1">Camera Notice</h4>
              <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
                {cameraError}
              </p>
              <button
                type="button"
                onClick={() => fileFallbackRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-xs"
                style={{ backgroundColor: themeColor }}
              >
                <Upload size={13} />
                <span>Upload from Device</span>
              </button>
            </div>
          )}
        </div>

        {/* Hidden Fallback Input */}
        <input
          ref={fileFallbackRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFallbackFileChange}
        />

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-200 bg-white flex items-center justify-between gap-3">
          {capturedImage ? (
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
              >
                <RotateCcw size={13} />
                <span>Retake</span>
              </button>

              <button
                type="button"
                onClick={handleConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 transition"
                style={{ backgroundColor: themeColor }}
              >
                <Check size={14} />
                <span>Use This Photo</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => fileFallbackRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-xs font-semibold hover:bg-slate-100 transition"
              >
                <Upload size={12} />
                <span>Choose File</span>
              </button>

              <div className="flex items-center gap-2">
                {hasMultipleCameras && (
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    disabled={cameraLoading || !!cameraError}
                    title="Switch Camera (Front/Rear)"
                    className="w-8 h-8 rounded-full border border-slate-300 bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200 transition"
                  >
                    <RefreshCw size={13} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSnap}
                  disabled={cameraLoading || !!cameraError}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-50 transition"
                  style={{ backgroundColor: themeColor }}
                >
                  <Camera size={14} />
                  <span>Capture Photo</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
