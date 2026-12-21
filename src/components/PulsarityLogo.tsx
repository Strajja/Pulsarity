import React, { useEffect, useState } from 'react';

interface PulsarityLogoProps {
  size?: number;
  className?: string;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}

export const PulsarityLogo: React.FC<PulsarityLogoProps> = ({
  size = 28,
  className = '',
  showWordmark = false,
  wordmarkClassName = 'text-base font-bold tracking-tight',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.src = '/assets/aistudio/pulsaritylogo_66ea7d98.png';
    img.onerror = () => setImgFailed(true);
    img.onload = () => setImgFailed(false);
  }, []);

  return (
    <span className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      {imgFailed ? (
        <svg
          width={size}
          height={size}
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M18 4a14 14 0 0 0-12 21M18 32a14 14 0 0 0 12-21"
            stroke="var(--pulsarity-accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M21 5 18 18l11-7M15 31l3-13-11 7"
            stroke="var(--pulsarity-accent)"
            strokeWidth="2.5"
            strokeLinejoin="miter"
          />
        </svg>
      ) : (
        <span
          role="img"
          aria-label="Pulsarity logo"
          className="pulsarity-logo-mask inline-block shrink-0"
          style={{ width: size, height: size }}
        />
      )}
      {showWordmark && (
        <span className={`whitespace-nowrap text-[var(--text-primary)] ${wordmarkClassName}`}>
          Pulsarity
        </span>
      )}
    </span>
  );
};
