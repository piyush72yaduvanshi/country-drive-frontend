import React, { useState, useEffect, useMemo } from 'react';
import { getVehicleImage, normalizeMediaUrl } from '../../services/vehicleService';

/**
 * Clean SVG fallback for vehicle categories when media is loading or missing
 */
function VehicleFallbackGraphic({ vehicle, alt, className, style }) {
  const category = (vehicle?.category || vehicle?.type || '').toLowerCase();
  const isTwoWheeler =
    category.includes('scooter') ||
    category.includes('bike') ||
    category.includes('motorcycle') ||
    category.includes('two');

  return (
    <div
      className={`${className || ''} vehicle-fallback-graphic`.trim()}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
        borderRadius: '10px',
        padding: '12px',
        color: '#64748b',
        boxSizing: 'border-box',
        ...style,
      }}
      role="img"
      aria-label={`${alt || 'Vehicle'} preview`}
    >
      <svg
        width="44"
        height="44"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {isTwoWheeler ? (
          <>
            <circle cx="5.5" cy="17.5" r="3.5" />
            <circle cx="18.5" cy="17.5" r="3.5" />
            <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5L9 9l3-3h3" />
            <path d="M9 17.5h5.5l3.5-7.5h-4" />
          </>
        ) : (
          <>
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
            <circle cx="7" cy="17" r="2" />
            <path d="M9 17h6" />
            <circle cx="17" cy="17" r="2" />
          </>
        )}
      </svg>
      <span
        style={{
          marginTop: '6px',
          fontSize: '11px',
          fontWeight: 600,
          color: '#64748b',
          textAlign: 'center',
          maxWidth: '100%',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {alt || vehicle?.make || 'CountryDrive Fleet'}
      </span>
    </div>
  );
}

export default function VehicleImage({ vehicle, src, alt, className, style, loading }) {
  // Collect all potential candidate image URLs
  const candidateUrls = useMemo(() => {
    const urls = [];

    const addCandidate = (raw) => {
      if (!raw || typeof raw !== 'string') return;
      const trimmed = raw.trim();
      if (!trimmed) return;

      // Extract storage path if it references rental-vehicle-assets
      const assetMatch = trimmed.match(/\/rental-vehicle-assets\/[^\s"')]+/i);
      if (assetMatch) {
        const rootPath = assetMatch[0];
        // 1. Root-relative URL (proxied by Vite or served by backend/Nginx)
        if (!urls.includes(rootPath)) {
          urls.push(rootPath);
        }

        // 2. Direct IPv4 MinIO loopback
        const ipUrl = `http://127.0.0.1:9000${rootPath}`;
        if (!urls.includes(ipUrl)) {
          urls.push(ipUrl);
        }

        // 3. Direct localhost MinIO loopback
        const localUrl = `http://localhost:9000${rootPath}`;
        if (!urls.includes(localUrl)) {
          urls.push(localUrl);
        }

        // 4. Backend port 4000 streaming fallback
        const backendUrl = `http://127.0.0.1:4000${rootPath}`;
        if (!urls.includes(backendUrl)) {
          urls.push(backendUrl);
        }

        // 5. If browser has a distinct hostname (e.g. LAN IP 192.168.x.x)
        if (
          typeof window !== 'undefined' &&
          window.location.hostname &&
          window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1'
        ) {
          const lanMinio = `http://${window.location.hostname}:9000${rootPath}`;
          if (!urls.includes(lanMinio)) {
            urls.push(lanMinio);
          }
        }
      }

      // Also add normalized form if not already present
      const normalized = normalizeMediaUrl(trimmed);
      if (normalized && !urls.includes(normalized)) {
        urls.push(normalized);
      }
    };

    // 1. Explicit src passed in
    if (src) addCandidate(src);

    // 2. vehicle.image
    if (vehicle?.image) addCandidate(vehicle.image);

    // 3. Computed primary from getVehicleImage
    const computed = getVehicleImage(vehicle);
    if (computed) addCandidate(computed);

    // 4. coverImageUrl / coverImage / imageUrl
    if (vehicle?.coverImageUrl) addCandidate(vehicle.coverImageUrl);
    if (vehicle?.coverImage) addCandidate(vehicle.coverImage);
    if (vehicle?.imageUrl) addCandidate(vehicle.imageUrl);

    // 5. media items array
    if (Array.isArray(vehicle?.media)) {
      vehicle.media.forEach((m) => {
        if (typeof m === 'string') addCandidate(m);
        else if (m) {
          addCandidate(m.fileUrl);
          addCandidate(m.url);
          addCandidate(m.thumbnailUrl);
        }
      });
    }

    // 6. allMedia items array
    if (Array.isArray(vehicle?.allMedia)) {
      vehicle.allMedia.forEach((m) => {
        if (typeof m === 'string') addCandidate(m);
        else if (m) {
          addCandidate(m.fileUrl);
          addCandidate(m.url);
          addCandidate(m.thumbnailUrl);
        }
      });
    }

    // 7. images / photos array
    if (Array.isArray(vehicle?.images)) {
      vehicle.images.forEach((img) => addCandidate(typeof img === 'string' ? img : img?.url || img?.fileUrl));
    }
    if (Array.isArray(vehicle?.photos)) {
      vehicle.photos.forEach((img) => addCandidate(typeof img === 'string' ? img : img?.url || img?.fileUrl));
    }

    return urls;
  }, [vehicle, src]);

  if (candidateUrls.length === 0) {
    return <VehicleFallbackGraphic vehicle={vehicle} alt={alt} className={className} style={style} />;
  }

  return (
    <MultiUrlImage
      urls={candidateUrls}
      vehicle={vehicle}
      alt={alt}
      className={className}
      style={style}
      loading={loading}
    />
  );
}

function MultiUrlImage({ urls, vehicle, alt, className, style, loading }) {
  const [index, setIndex] = useState(0);

  // CRITICAL: Reset index when candidate URLs or vehicle change
  useEffect(() => {
    setIndex(0);
  }, [urls.join('|')]);

  // If all candidate URLs failed
  if (index >= urls.length) {
    return <VehicleFallbackGraphic vehicle={vehicle} alt={alt} className={className} style={style} />;
  }

  const currentUrl = urls[index];

  return (
    <img
      key={currentUrl}
      src={currentUrl}
      alt={alt || 'Vehicle'}
      className={className}
      style={{
        aspectRatio: '16 / 10',
        objectFit: 'contain',
        transition: 'opacity 0.2s ease',
        ...style,
      }}
      loading={loading || 'lazy'}
      decoding="async"
      onError={() => {
        // Try next candidate URL
        setIndex((prev) => prev + 1);
      }}
    />
  );
}
