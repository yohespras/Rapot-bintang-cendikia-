import React, { useState } from 'react';
import { BintangCrest } from './BintangCrest';

interface InstitutionLogoProps {
  logoDataUrl?: string | null;
  institutionName?: string;
  className?: string;
}

export const InstitutionLogo: React.FC<InstitutionLogoProps> = ({
  logoDataUrl,
  institutionName = 'Bintang Cendekia',
  className = 'w-10 h-10',
}) => {
  const [imgError, setImgError] = useState(false);

  if (logoDataUrl && !imgError) {
    return (
      <img
        src={logoDataUrl}
        alt={`Logo ${institutionName}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className} object-contain rounded-lg shrink-0`}
      />
    );
  }

  return <BintangCrest className={`${className} shrink-0`} />;
};
