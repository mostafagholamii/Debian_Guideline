import { useState } from 'react';
import { Terminal } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle = 'Debian Field Guide',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#EAEAE7] to-[#DCDCD7] dark:from-[#1D1F24] dark:to-[#15171A] text-[#5C6066] dark:text-[#9CA3AF] p-8 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Terminal className="w-8 h-8 text-[#A80030] dark:text-[#E0486A]" aria-hidden="true" />
        <span className="text-sm font-medium text-center">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
