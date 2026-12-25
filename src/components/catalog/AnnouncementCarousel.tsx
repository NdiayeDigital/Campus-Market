'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Megaphone } from 'lucide-react';
import { CAROUSEL_TYPES, DEFAULT_CAROUSEL_SLIDES } from '@/config/announcements';
import { resolveMediaUrl } from '@/utils/image-compressor';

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
      className="w-full relative rounded-3xl overflow-hidden shadow-glass border border-slate-200/70 bg-slate-900"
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
              className={`w-full shrink-0 relative aspect-[16/9] sm:aspect-[21/9] bg-gradient-to-br ${typeCfg.gradient} flex items-end`}
            >
              {imgSrc && (
                <img
                  src={imgSrc}
                  alt={slide.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-55"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />

              <div className="relative z-10 p-4 sm:p-7 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1.5 max-w-xl">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${typeCfg.badgeColor}`}
                  >
                    {slide.badge || typeCfg.defaultBadge}
                  </span>
                  <h2 className="font-heading font-extrabold text-base sm:text-2xl text-white leading-snug line-clamp-2">
                    {slide.title}
                  </h2>
                  {slide.subtitle && (
                    <p className="text-xs sm:text-sm text-slate-200 line-clamp-2">
                      {slide.subtitle}
                    </p>
                  )}
                </div>

                {slide.link_url && (
                  <button
                    type="button"
                    onClick={() => handleActionClick(slide)}
                    className="shrink-0 self-start sm:self-end px-4 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-amber-300 transition-colors shadow-sm"
                  >
                    {slide.link_text || 'Découvrir'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bouton Passer une annonce rapide */}
      <button
        type="button"
        onClick={() => router.push('/student-ad')}
        className="hidden sm:inline-flex items-center gap-1.5 absolute top-3 right-3 z-20 px-3 py-1.5 rounded-full bg-amber-400/95 text-slate-950 text-[11px] font-bold hover:bg-amber-300 shadow-sm"
      >
        <Megaphone className="w-3.5 h-3.5" />
        <span>Annonce 250 F</span>
      </button>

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
