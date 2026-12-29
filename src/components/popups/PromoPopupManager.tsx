'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { fetchActivePromoPopups, type PromoPopup } from '@/services/popup-service';
import { PromoPopupModal } from '@/components/popups/PromoPopupModal';

const STORAGE_PREFIX = 'campus_market_popup_seen_';

function hasSeenPopup(id: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${id}`) === '1';
  } catch {
    return false;
  }
}

function markPopupSeen(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${id}`, '1');
  } catch {
    // Stockage indisponible
  }
}

export function PromoPopupManager() {
  const pathname = usePathname();
  const { user, profile, authLoading, isCartOpen, isCheckoutOpen, isAuthModalOpen } = useApp();
  const [activePopup, setActivePopup] = useState<PromoPopup | null>(null);

  useEffect(() => {
    // Afficher uniquement sur la page d'accueil pour ne jamais interrompre un checkout ou un dashboard
    if (pathname !== '/' || authLoading) return;
    if (isCartOpen || isCheckoutOpen || isAuthModalOpen) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      const { popups } = await fetchActivePromoPopups();
      if (cancelled) return;

      const role = profile?.role || '';
      const candidate = popups.find((p) => {
        if (!p.is_active || hasSeenPopup(p.id)) return false;
        if (p.audience === 'authenticated' && !user) return false;
        if (p.audience === 'sellers' && role !== 'vendeur' && role !== 'superadmin') return false;
        if (p.audience === 'buyers' && role === 'vendeur') return false;
        return true;
      });

      if (candidate) setActivePopup(candidate);
    }, 1100);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pathname, authLoading, user, profile, isCartOpen, isCheckoutOpen, isAuthModalOpen]);

  if (!activePopup || pathname !== '/') return null;

  const handleDismiss = () => {
    markPopupSeen(activePopup.id);
    setActivePopup(null);
  };

  return (
    <PromoPopupModal
      popup={activePopup}
      onDismiss={handleDismiss}
      onCtaClick={() => markPopupSeen(activePopup.id)}
    />
  );
}
