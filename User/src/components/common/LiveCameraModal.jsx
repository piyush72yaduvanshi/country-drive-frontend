import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, X, Check, RotateCcw, Upload, AlertCircle } from 'lucide-react';

/**
 * Reusable Live Camera Capture Modal for Documents & Vehicle Photos.
 * Works seamlessly across desktop webcams and mobile back/front cameras.
 */
export default function LiveCameraModal({
  isOpen,
  onClose,
  onCapture,
  title = 'Live Camera Capture',
  guidanceText = 'Align the subject clearly within the guide frame and press capture.',
  defaultFacingMode = 'environment',
  filenamePrefix = 'capture',
  themeColor = 'var(--orange-primary, #FF5F00)',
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

  // Check for available video inputs to enable camera flipping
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

    // Stop existing stream if any
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }

    try {
      let mediaStream;
      try {
        // Try requesting preferred facingMode with ideal resolution
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode || facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
      } catch {
        // Fallback without resolution constraints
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

  // Capture snapshot from video stream to canvas
  const handleSnap = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // If front camera, mirror image for natural selfie look
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedImage(dataUrl);

    // Pause stream while reviewing
    stopStream();
  };

  // Retake photo
  const handleRetake = () => {
    setCapturedImage(null);
    startCamera(facingMode);
  };

  // Confirm photo and convert DataURL to File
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
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(15, 23, 42, 0.85)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        style={{
          width: '100%',
          maxWidth: '560px',
          background: '#FFFFFF',
          borderRadius: '20px',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '92vh',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#F8FAFC',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: 'rgba(255, 95, 0, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: themeColor,
              }}
            >
              <Camera size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#0F172A' }}>
                {title}
              </h3>
              <p style={{ margin: 0, fontSize: '11px', color: '#64748B' }}>
                {capturedImage ? 'Review your captured photo' : guidanceText}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#64748B',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Viewport Area */}
        <div
          style={{
            position: 'relative',
            background: '#090D16',
            minHeight: '320px',
            maxHeight: '460px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {/* Captured Preview */}
          {capturedImage ? (
            <img
              src={capturedImage}
              alt="Captured Preview"
              style={{
                width: '100%',
                maxHeight: '460px',
                objectFit: 'contain',
              }}
            />
          ) : (
            /* Live Camera Stream */
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  maxHeight: '460px',
                  objectFit: 'cover',
                  transform: facingMode === 'user' ? 'scaleX(-1)' : 'none',
                  display: cameraLoading || cameraError ? 'none' : 'block',
                }}
              />

              {/* Guide Overlay Frame */}
              {!cameraLoading && !cameraError && (
                <div
                  style={{
                    position: 'absolute',
                    inset: '18px',
                    border: '2px dashed rgba(255, 255, 255, 0.45)',
                    borderRadius: '16px',
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    padding: '12px',
                  }}
                >
                  <span
                    style={{
                      background: 'rgba(15, 23, 42, 0.75)',
                      backdropFilter: 'blur(4px)',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '4px 12px',
                      borderRadius: '999px',
                      letterSpacing: '0.3px',
                    }}
                  >
                    Keep within frame &bull; Steady hold
                  </span>
                </div>
              )}
            </>
          )}

          {/* Loading Indicator */}
          {cameraLoading && !capturedImage && (
            <div style={{ textAlign: 'center', color: '#FFFFFF', padding: '24px' }}>
              <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 10px', color: themeColor }} />
              <p style={{ margin: 0, fontSize: '13px', fontWeight: 600 }}>Starting camera...</p>
            </div>
          )}

          {/* Error Notice */}
          {cameraError && !capturedImage && (
            <div
              style={{
                padding: '24px',
                textAlign: 'center',
                maxWidth: '400px',
                color: '#FFFFFF',
              }}
            >
              <div
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  background: 'rgba(239, 68, 68, 0.2)',
                  color: '#EF4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 12px',
                }}
              >
                <AlertCircle size={24} />
              </div>
              <h4 style={{ margin: '0 0 6px', fontSize: '14px', fontWeight: 700 }}>Camera Unavailable</h4>
              <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#94A3B8', lineHeight: 1.5 }}>
                {cameraError}
              </p>
              <button
                type="button"
                onClick={() => fileFallbackRef.current?.click()}
                style={{
                  background: themeColor,
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '9px 18px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Upload size={14} />
                <span>Upload from Device Instead</span>
              </button>
            </div>
          )}
        </div>

        {/* Hidden Fallback Input */}
        <input
          ref={fileFallbackRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFallbackFileChange}
        />

        {/* Footer Actions */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: '1px solid #E2E8F0',
            background: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          {capturedImage ? (
            /* Review Mode Actions */
            <>
              <button
                type="button"
                onClick={handleRetake}
                style={{
                  background: '#F1F5F9',
                  color: '#475569',
                  border: '1px solid #CBD5E1',
                  borderRadius: '12px',
                  padding: '10px 18px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <RotateCcw size={15} />
                <span>Retake</span>
              </button>

              <button
                type="button"
                onClick={handleConfirm}
                style={{
                  background: themeColor,
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '10px 22px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(255, 95, 0, 0.25)',
                }}
              >
                <Check size={16} />
                <span>Use This Photo</span>
              </button>
            </>
          ) : (
            /* Live Stream Actions */
            <>
              <button
                type="button"
                onClick={() => fileFallbackRef.current?.click()}
                style={{
                  background: '#F8FAFC',
                  color: '#64748B',
                  border: '1px solid #E2E8F0',
                  borderRadius: '10px',
                  padding: '9px 14px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Upload size={13} />
                <span>Choose File</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {hasMultipleCameras && (
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    disabled={cameraLoading || !!cameraError}
                    title="Switch Camera (Front / Back)"
                    style={{
                      background: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      borderRadius: '50%',
                      width: '42px',
                      height: '42px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: '#0F172A',
                    }}
                  >
                    <RefreshCw size={16} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSnap}
                  disabled={cameraLoading || !!cameraError}
                  style={{
                    background: themeColor,
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '10px 22px',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: cameraLoading || cameraError ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    opacity: cameraLoading || cameraError ? 0.6 : 1,
                    boxShadow: '0 4px 14px rgba(255, 95, 0, 0.3)',
                  }}
                >
                  <Camera size={16} />
                  <span>Take Photo</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
