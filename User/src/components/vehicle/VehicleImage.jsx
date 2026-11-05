import React, { useState } from 'react';
import { getVehicleImage } from '../../services/vehicleService';

export default function VehicleImage({ vehicle, src, alt, className, style, loading }) {
  const imageUrl = src || getVehicleImage(vehicle);

  if (!imageUrl) {
    return (
      <div
        className={`${className || ''} vehicle-image-unavailable`.trim()}
        style={style}
        role="img"
        aria-label={`${alt || 'Vehicle'} image unavailable`}
      >
        Image unavailable
      </div>
    );
  }

  return (
    <ImageWithFallback
      key={imageUrl}
      imageUrl={imageUrl}
      alt={alt}
      className={className}
      style={style}
      loading={loading}
    />
  );
}

function ImageWithFallback({ imageUrl, alt, className, style, loading }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className || ''} vehicle-image-unavailable`.trim()}
        style={style}
        role="img"
        aria-label={`${alt || 'Vehicle'} image unavailable`}
      >
        Image unavailable
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt || 'Vehicle'}
      className={className}
      style={style}
      loading={loading}
      onError={() => setFailed(true)}
    />
  );
}
