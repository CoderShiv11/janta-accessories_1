"use client";

import React, { useEffect, useState } from "react";
import { isSafeImageSource } from "@/lib/url";

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackText?: string;
  fallbackClassName?: string;
  fallbackIcon?: React.ReactNode;
}

export function SafeImage({
  src,
  alt,
  className = "",
  fallbackText = "JA",
  fallbackClassName = "",
  fallbackIcon,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);
  const validSrc = isSafeImageSource(src);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!validSrc || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 text-amber-300 font-bold select-none ${fallbackClassName} ${className}`}
      >
        {fallbackIcon ?? <span>{fallbackText.slice(0, 2).toUpperCase()}</span>}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
