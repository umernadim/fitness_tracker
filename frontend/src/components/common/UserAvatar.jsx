import React, { useState, useEffect } from 'react';
import { User } from 'lucide-react';

const getInitials = (name) => {
  if (!name || typeof name !== 'string') return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const UserAvatar = ({
  src,
  name = '',
  alt = 'User avatar',
  size = 40,
  isOnline = true,
  borderWidth = 2,
  className = '',
  onImageError
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const hasValidImage = Boolean(src && typeof src === 'string' && src.trim() && !imgError);
  const initials = getInitials(name);
  const numericSize = typeof size === 'number' ? size : 40;

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}
    >
      {hasValidImage ? (
        <img
          src={src}
          alt={alt}
          onError={() => {
            setImgError(true);
            if (onImageError) onImageError();
          }}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            objectFit: 'cover',
            border: borderWidth > 0 ? `${borderWidth}px solid var(--primary-teal)` : 'none'
          }}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            border: borderWidth > 0 ? `${borderWidth}px solid var(--primary-teal)` : 'none',
            background:
              'linear-gradient(135deg, rgba(22, 184, 176, 0.24) 0%, var(--bg-card-secondary) 100%)',
            color: 'var(--primary-teal)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-heading)',
            fontWeight: 700,
            fontSize: `${Math.max(12, Math.round(numericSize * 0.36))}px`,
            letterSpacing: '0.5px',
            userSelect: 'none'
          }}
        >
          {initials || <User size={Math.max(16, Math.round(numericSize * 0.5))} strokeWidth={2} />}
        </div>
      )}

      {isOnline && (
        <span
          style={{
            position: 'absolute',
            bottom: '1px',
            right: '1px',
            width: Math.max(8, Math.round(numericSize * 0.25)),
            height: Math.max(8, Math.round(numericSize * 0.25)),
            borderRadius: '50%',
            backgroundColor: '#10B981',
            border: '2px solid var(--bg-card)'
          }}
        />
      )}
    </div>
  );
};
