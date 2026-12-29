'use client';

import { useEffect, useState } from 'react';

const END_DATE_ISO = '2027-01-06T23:59:59Z';

/**
 * Frise décorative SVG 8px de thème Nouvel An 2027 (inspirée d'une guirlande discrète),
 * aux couleurs Campus Market (bleu nuit + confettis or & bleu ciel).
 * S'affiche uniquement jusqu'au 6 janvier 2027 inclus.
 */
export function NewYearBanner() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    try {
      setActive(Date.now() <= new Date(END_DATE_ISO).getTime());
    } catch {
      setActive(false);
    }
  }, []);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="w-full h-2 overflow-hidden bg-[#0F2557] border-b border-amber-400/25 shrink-0"
    >
      <svg
        className="w-full h-2 block"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="cm-ny-frise-pattern"
            x="0"
            y="0"
            width="28"
            height="8"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="5" cy="4" r="1.8" fill="#FBBF24" />
            <circle cx="14" cy="4" r="1.2" fill="#93C5FD" />
            <polygon points="22,1.5 24,4 22,6.5 20,4" fill="#FDE68A" />
          </pattern>
        </defs>
        <rect width="100%" height="8" fill="url(#cm-ny-frise-pattern)" />
      </svg>
    </div>
  );
}
