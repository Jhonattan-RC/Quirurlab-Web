import { useState } from 'react';
import { Activity } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export function ProductImage({ src, alt, fallbackTitle, className = '' }: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 text-slate-500 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Activity className="w-8 h-8 text-blue-600/70 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-600 line-clamp-2">{fallbackTitle}</span>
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
