import React, { useState } from 'react';
import { FolkLotusEmblem } from './MadhubaniMotifs';

interface ResilientFoodImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export function ResilientFoodImage({
  src,
  alt,
  fallbackTitle,
  className = '',
}: ResilientFoodImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F2E5CA] border border-[#2A1E17]/30 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <FolkLotusEmblem className="w-14 h-14 mb-3" />
        <p className="font-display text-lg text-[#1E1612]">{fallbackTitle}</p>
        <p className="text-xs text-[#5A483A] mt-1">Annapurna Kitchen, Sarita Vihar</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
