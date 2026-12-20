import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
}

export function SmartImage({
  src,
  alt,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  fallbackLabel,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#23181c] via-[#171215] to-[#2c1d18] text-[#b9a9a4] ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="mb-2 h-7 w-7 opacity-70" />
        <span className="max-w-[80%] text-center text-xs tracking-wide opacity-80">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#151113] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
