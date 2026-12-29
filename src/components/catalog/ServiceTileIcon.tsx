'use client';

import React from 'react';

interface ServiceTileIconProps {
  id: string;
}

export function ServiceTileIcon({ id }: ServiceTileIconProps) {
  switch (id) {
    case 'housing':
      return (
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-100/80 border border-teal-200/70 shadow-2xs flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="w-7 h-7"
            aria-hidden="true"
          >
            {/* Toit géométrique campus */}
            <path
              d="M5 14.5L16 5.5L27 14.5"
              stroke="#0F766E"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Corps du bâtiment */}
            <path
              d="M8 13.5V25C8 26.1 8.9 27 10 27H22C23.1 27 24 26.1 24 25V13.5"
              fill="#CCFBF1"
              stroke="#0F766E"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Porte voûtée */}
            <path
              d="M13.5 27V21.5C13.5 20.12 14.62 19 16 19C17.38 19 18.5 20.12 18.5 21.5V27"
              fill="#0D9488"
            />
            {/* Fenêtre soleil */}
            <circle cx="16" cy="14" r="2.2" fill="#F59E0B" />
            {/* Poignée / étincelle */}
            <circle cx="24.5" cy="8.5" r="2" fill="#14B8A6" opacity="0.8" />
          </svg>
        </div>
      );

    case 'events':
      return (
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-50 to-fuchsia-100/70 border border-violet-200/70 shadow-2xs flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="w-7 h-7"
            aria-hidden="true"
          >
            {/* Ticket d'événement incliné avec encoches */}
            <g transform="rotate(-8 16 16)">
              <path
                d="M5 11.5C5 10.4 5.9 9.5 7 9.5H25C26.1 9.5 27 10.4 27 11.5V13.7C25.7 13.9 24.7 14.9 24.7 16.25C24.7 17.6 25.7 18.6 27 18.8V21C27 22.1 26.1 23 25 23H7C5.9 23 5 22.1 5 21V18.8C6.3 18.6 7.3 17.6 7.3 16.25C7.3 14.9 6.3 13.9 5 13.7V11.5Z"
                fill="#EDE9FE"
                stroke="#6D28D9"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Ligne de découpe pointillée */}
              <path
                d="M20.5 11.5V21"
                stroke="#8B5CF6"
                strokeWidth="1.6"
                strokeDasharray="2 2"
                strokeLinecap="round"
              />
              {/* Étoile centrale */}
              <path
                d="M13.2 12.6L14.2 14.8L16.6 15.1L14.8 16.7L15.3 19.1L13.2 17.9L11.1 19.1L11.6 16.7L9.8 15.1L12.2 14.8L13.2 12.6Z"
                fill="#7C3AED"
              />
            </g>
            {/* Sparkle festif */}
            <circle cx="25.5" cy="7.5" r="2" fill="#F59E0B" />
          </svg>
        </div>
      );

    case 'donations':
      return (
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-50 to-orange-50/90 border border-rose-200/70 shadow-2xs flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="w-7 h-7"
            aria-hidden="true"
          >
            {/* Cœur solidaire */}
            <path
              d="M16 18.8C16 18.8 10 14.9 10 10.6C10 8.5 11.6 7 13.5 7C14.7 7 15.6 7.6 16 8.4C16.4 7.6 17.3 7 18.5 7C20.4 7 22 8.5 22 10.6C22 14.9 16 18.8 16 18.8Z"
              fill="#F43F5E"
            />
            {/* Reflet subtil sur le cœur */}
            <path
              d="M12.5 10.5C12.5 9.6 13.1 9 13.8 9"
              stroke="#FFE4E6"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Deux mains stylisées en coupe */}
            <path
              d="M5.5 19.5C7 19.5 8.5 20.5 10 22C11.4 23.4 13.4 24.5 16 24.5C18.6 24.5 20.6 23.4 22 22C23.5 20.5 25 19.5 26.5 19.5"
              stroke="#BE123C"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M9.5 24.8C11.5 26.1 13.7 26.8 16 26.8C18.3 26.8 20.5 26.1 22.5 24.8"
              stroke="#FDA4AF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );

    case 'student-ad':
      return (
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-50 to-yellow-100/80 border border-amber-200/80 shadow-2xs flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="w-7 h-7"
            aria-hidden="true"
          >
            {/* Pavillon mégaphone */}
            <path
              d="M8.5 14.5L21 9V22.5L8.5 17V14.5Z"
              fill="#F59E0B"
              stroke="#B45309"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Embout arrière */}
            <rect
              x="5"
              y="13.8"
              width="3.8"
              height="4.4"
              rx="1.5"
              fill="#0F172A"
            />
            {/* Poignée */}
            <path
              d="M11 18L12.6 23.5C12.8 24.2 13.5 24.6 14.2 24.4C14.9 24.2 15.3 23.5 15.1 22.8L13.9 19"
              fill="#D97706"
              stroke="#B45309"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Ondes de diffusion */}
            <path
              d="M24 12.2C25.2 13.1 26 14.3 26 15.7C26 17.1 25.2 18.4 24 19.3"
              stroke="#D97706"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M26.2 9.5C28.1 11 29.3 13.2 29.3 15.7C29.3 18.2 28.1 20.5 26.2 22"
              stroke="#F59E0B"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );

    default:
      return (
        <div className="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
          <span className="w-3 h-3 rounded-full bg-primary" />
        </div>
      );
  }
}
