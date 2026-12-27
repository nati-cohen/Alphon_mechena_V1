import React, { useState, useEffect, useRef } from 'react';
import { getHebrewInitials } from '../utils/hebrewDate';

interface AvatarProps {
  name: string;
  imageUrl?: string;
  className?: string;
  sizeClassName?: string;
  onClick?: (e: React.MouseEvent) => void;
  alt?: string;
}

// מטמון בזיכרון של תמונות שכבר נטענו, כדי שלא ייעלמו בחזרה מניווט
const loadedImageUrls = new Set<string>();

export const Avatar: React.FC<AvatarProps> = ({
  name,
  imageUrl,
  className = '',
  sizeClassName = '',
  onClick,
  alt
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(() =>
    Boolean(imageUrl && loadedImageUrls.has(imageUrl))
  );

  useEffect(() => {
    setHasError(false);
    if (!imageUrl) {
      setIsLoaded(false);
      return;
    }
    if (loadedImageUrls.has(imageUrl)) {
      setIsLoaded(true);
      return;
    }
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      loadedImageUrls.add(imageUrl);
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [imageUrl]);
  
  // נבדוק האם יש תמונה אמיתית (שאינה ui-avatars הישן)
  const isGenericOrMissing = !imageUrl || imageUrl.includes('ui-avatars.com') || hasError;
  const initials = getHebrewInitials(name);

  if (isGenericOrMissing) {
    return (
      <div
        onClick={onClick}
        className={`rounded-full bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-bold flex items-center justify-center border border-stone-300/70 dark:border-stone-700 select-none shrink-0 ${sizeClassName} ${className}`}
        title={name}
        aria-label={alt || name}
      >
        <span className="tracking-tight">{initials}</span>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`relative rounded-full overflow-hidden bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-bold flex items-center justify-center border border-stone-200 dark:border-stone-700 select-none shrink-0 ${sizeClassName} ${className}`}
      title={name}
    >
      <span className="tracking-tight" aria-hidden={isLoaded}>
        {initials}
      </span>
      <img
        ref={imgRef}
        src={imageUrl}
        alt={alt || name}
        onLoad={() => {
          if (imageUrl) loadedImageUrls.add(imageUrl);
          setIsLoaded(true);
        }}
        onError={() => {
          if (imageUrl) loadedImageUrls.delete(imageUrl);
          setHasError(true);
        }}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};

export default Avatar;
