'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CAROUSEL_TYPES, DEFAULT_CAROUSEL_SLIDES } from '@/config/announcements';
import { getFallbackStorageUrl, resolveMediaUrl } from '@/utils/image-compressor';

export interface CarouselSlide {
  id: string;
  title: string;
  subtitle?: string | null;
  slide_type?: 'annonce' | 'pub' | 'partenaire' | string;
  badge?: string | null;
  image_url?: string | null;
  link_url?: string | null;
  link_text?: string | null;
  is_active?: boolean;
}

interface AnnouncementCarouselProps {
  slides?: CarouselSlide[];
  onSelectCategory?: (category: string) => void;
}

export function AnnouncementCarousel({
  slides,
  onSelectCategory,
}: AnnouncementCarouselProps) {
  const router = useRouter();
  const activeSlides =
    Array.isArray(slides) && slides.length > 0
      ? slides.filter((s) => s.is_active !== false)
      : (DEFAULT_CAROUSEL_SLIDES as CarouselSlide[]);

  const finalSlides =
    activeSlides.length > 0 ? activeSlides : (DEFAULT_CAROUSEL_SLIDES as CarouselSlide[]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const touchStartX = useRef(0);

  useEffect(() => {
    if (currentIndex >= finalSlides.length) {
      setCurrentIndex(0);
    }
  }, [finalSlides.length, currentIndex]);

  useEffect(() => {
    if (finalSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % finalSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [finalSlides.length]);

  const handleActionClick = (slide: CarouselSlide) => {
    const link = (slide.link_url || '').trim();
    if (!link) return;

    if (link.startsWith('http://') || link.startsWith('https://')) {
      window.open(link, '_blank', 'noopener,noreferrer');
      return;
    }

    if (link === '#partners') {
      const el = document.getElementById('partners-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (link.startsWith('#category/')) {
      const cat = link.replace('#category/', '').trim();
      onSelectCategory?.(cat);
      return;
    }

    if (link === '#catalog') {
      const el = document.getElementById('catalog-products-grid');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (link.startsWith('#')) {
      router.push(`/${link.slice(1)}`);
      return;
    }

    router.push(link);
  };

  return (
    <section
      aria-label="Panneau d’annonces, publicités et partenaires"
      className="w-full relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm border border-slate-200/80 bg-slate-900"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX || 0;
      }}
      onTouchEnd={(e) => {
        const endX = e.changedTouches[0]?.clientX || 0;
        const diff = touchStartX.current - endX;
        if (Math.abs(diff) > 40) {
          setCurrentIndex((prev) =>
            diff > 0
              ? (prev + 1) % finalSlides.length
              : (prev - 1 + finalSlides.length) % finalSlides.length,
          );
        }
      }}
    >
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {finalSlides.map((slide) => {
          const typeCfg =
            CAROUSEL_TYPES[(slide.slide_type as keyof typeof CAROUSEL_TYPES) || 'annonce'] ||
            CAROUSEL_TYPES.annonce;
          const imgSrc = resolveMediaUrl(slide.image_url || '');

          return (
            <div
              key={slide.id}
              role={slide.link_url ? 'button' : undefined}
              tabIndex={slide.link_url ? 0 : undefined}
              aria-label={slide.link_url ? slide.title || 'Voir la diapositive' : undefined}
              onClick={slide.link_url ? () => handleActionClick(slide) : undefined}
              onKeyDown={
                slide.link_url
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActionClick(slide);
                      }
                    }
                  : undefined
              }
              className={`w-full shrink-0 relative aspect-[16/9] bg-gradient-to-br ${typeCfg.gradient} flex items-end ${
                slide.link_url ? 'cursor-pointer' : ''
              }`}
            >
              {imgSrc ? (
                <img
                  src={imgSrc}
                  alt={slide.title || 'Annonce Campus Market'}
                  loading="eager"
                  decoding="sync"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (!target.dataset.fb) {
                      target.dataset.fb = '1';
                      const fallback = getFallbackStorageUrl(imgSrc);
                      if (fallback && fallback !== imgSrc) {
                        target.src = fallback;
                      }
                    }
                  }}
                  className="absolute inset-0 w-full h-full object-cover opacity-100"
                />
              ) : (
                <>
                  <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                  <div className="relative z-10 p-4 sm:p-6 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
                    <div className="space-y-1 max-w-xl">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs ${typeCfg.badgeColor}`}
                      >
                        {slide.badge || typeCfg.defaultBadge}
                      </span>
                      <h2 className="font-heading font-extrabold text-sm sm:text-xl text-white leading-snug line-clamp-2 drop-shadow-xs">
                        {slide.title}
                      </h2>
                      {slide.subtitle && (
                        <p className="hidden sm:block text-xs sm:text-sm text-slate-100 line-clamp-1 drop-shadow-xs">
                          {slide.subtitle}
                        </p>
                      )}
                    </div>
                    {slide.link_url && (
                      <span className="shrink-0 self-start sm:self-end px-3.5 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold shadow-sm">
                        {slide.link_text || 'Découvrir'}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {finalSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() =>
              setCurrentIndex((prev) => (prev - 1 + finalSlides.length) % finalSlides.length)
            }
            aria-label="Slide précédente"
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-black/65 text-white items-center justify-center backdrop-blur-xs"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => (prev + 1) % finalSlides.length)}
            aria-label="Slide suivante"
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-black/65 text-white items-center justify-center backdrop-blur-xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
            {finalSlides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Aller à la diapositive ${idx + 1}`}
                onClick={() => setCurrentIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentIndex
                    ? 'w-5 bg-white'
                    : 'w-1.5 bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
