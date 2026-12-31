'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/services/supabase';

export interface UserProfile {
  id: string;
  role?: string;
  full_name?: string;
  shop_name?: string;
  phone?: string;
  email?: string;
  avatar_url?: string;
  partner_id?: string | null;
  partner_name?: string | null;
  partner_region_or_ufr?: string | null;
  partner_logo_url?: string | null;
  is_suspended?: boolean;
  must_change_password?: boolean;
  [key: string]: unknown;
}

export function useAuthSession() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const profileIdRef = useRef<string | null>(null);

  const refreshProfile = useCallback(async (uid: string | undefined) => {
    if (!uid) {
      profileIdRef.current = null;
      setProfile(null);
      return null;
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    let enrichedProfile = (data as UserProfile) || null;
    if (enrichedProfile && enrichedProfile.role === 'amicale' && enrichedProfile.partner_id) {
      try {
        const { data: partner } = await supabase
          .from('partners')
          .select('name, region_or_ufr, logo_url')
          .eq('id', enrichedProfile.partner_id)
          .maybeSingle();
        if (partner) {
          enrichedProfile = {
            ...enrichedProfile,
            partner_name: partner.name || null,
            partner_region_or_ufr: partner.region_or_ufr || null,
            partner_logo_url: partner.logo_url || null,
          };
        }
      } catch {
        // Keep base profile if partner lookup fails
      }
    }
    profileIdRef.current = enrichedProfile?.id ?? null;
    setProfile(enrichedProfile);
    return enrichedProfile;
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const sessionUser = data?.session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser?.id) {
        await refreshProfile(sessionUser.id);
      }
      if (active) setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const sessionUser = session?.user ?? null;
      const needsProfileLoad = Boolean(
        sessionUser?.id && profileIdRef.current !== sessionUser.id,
      );
      if (needsProfileLoad) {
        setLoading(true);
      }
      setUser(sessionUser);
      if (sessionUser?.id) {
        await refreshProfile(sessionUser.id);
      } else {
        profileIdRef.current = null;
        setProfile(null);
      }
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, [refreshProfile]);

  const signOut = useCallback(async () => {
    // 1. Nettoyage immédiat côté UI et caches locaux (déconnexion garantie même hors-ligne)
    profileIdRef.current = null;
    setUser(null);
    setProfile(null);

    if (typeof window !== 'undefined') {
      const cacheKeys = [
        'campus_market_cached_user',
        'campus_market_cached_seller',
        'campus_market_last_buyer',
      ];
      try {
        cacheKeys.forEach((k) => window.localStorage.removeItem(k));
        Object.keys(window.localStorage).forEach((k) => {
          if (k.startsWith('sb-') && k.includes('auth-token')) {
            window.localStorage.removeItem(k);
          }
        });
        Object.keys(window.sessionStorage).forEach((k) => {
          if (k.startsWith('sb-') && k.includes('auth-token')) {
            window.sessionStorage.removeItem(k);
          }
        });
      } catch {
        // Ignorer les erreurs de stockage privé
      }
    }

    // 2. Déconnexion locale Supabase immédiate (ne bloque jamais sur le réseau)
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Ignorer si la session était déjà expirée
    }

    // 3. Révocation distante best-effort (sans bloquer l'interface)
    void supabase.auth.signOut({ scope: 'global' }).catch(() => {});
  }, []);

  return {
    user,
    profile,
    loading,
    refreshProfile: () => refreshProfile(user?.id),
    signOut,
  };
}
