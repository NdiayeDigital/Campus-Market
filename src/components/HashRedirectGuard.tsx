'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { resolveRoute } from '@/utils/router';

interface ResolvedRouteResult {
  view: string;
  params?: Record<string, string | undefined>;
}

/**
 * Préserve 100 % de compatibilité avec les anciens liens en fragment (#hash)
 * déjà partagés sur WhatsApp ou les réseaux sociaux (ex: #product/UUID, #shop/UUID, #seller).
 */
export function HashRedirectGuard() {
  const router = useRouter();

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      const search = window.location.search;
      if (!hash && !search) return;

      const resolved = resolveRoute(hash, search) as ResolvedRouteResult | null;
      if (!resolved || !resolved.view) return;

      if (!hash && !search.includes('shop=') && !search.includes('product=')) {
        return;
      }

      const params = resolved.params || {};

      switch (resolved.view) {
        case 'product':
          if (params.productId) {
            router.replace(`/product/${encodeURIComponent(params.productId)}`);
          }
          break;
        case 'shop':
          if (params.sellerId) {
            router.replace(`/shop/${encodeURIComponent(params.sellerId)}`);
          }
          break;
        case 'seller':
          router.replace(
            params.subTab ? `/seller?tab=${encodeURIComponent(params.subTab)}` : '/seller',
          );
          break;
        case 'admin':
          router.replace('/admin');
          break;
        case 'orders':
          router.replace('/orders');
          break;
        case 'profile':
          router.replace('/profile');
          break;
        case 'housing':
          router.replace('/housing');
          break;
        case 'events':
          router.replace('/events');
          break;
        case 'donations':
          router.replace('/donations');
          break;
        case 'student-ad':
          router.replace('/student-ad');
          break;
        case 'legal':
          router.replace('/legal');
          break;
        default:
          break;
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [router]);

  return null;
}
