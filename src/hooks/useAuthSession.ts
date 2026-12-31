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
  const [resolvedUid, setResolvedUid] = useState<string | null>(null);
  const profileIdRef = useRef<string | null>(null);
  const activeRef = useRef(true);

  const refreshProfile = useCallback(async (uid: string | undefined) => {
    if (!uid) {
      profileIdRef.current = null;
      if (activeRef.current) {
        setProfile(null);
        setResolvedUid(null);
      }
      return null;
    }

    let enrichedProfile: UserProfile | null = null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .maybeSingle();

      if (error) {
        console.warn('[useAuthSession] Erreur chargement profil:', error.message);
      }

      enrichedProfile = (data as UserProfile) || null;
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
          // Conserver le profil de base si la lecture du partenaire échoue
        }
      }
    } catch (err) {
      console.warn('[useAuthSession] Exception chargement profil:', err);
    } finally {
      if (activeRef.current) {
        profileIdRef.current = enrichedProfile?.id ?? null;
        setProfile(enrichedProfile);
        setResolvedUid(uid);
        setLoading(false);
      }
    }

    return enrichedProfile;
  }, []);

  useEffect(() => {
    activeRef.current = true;
    let deferredTimer: number | null = null;

    const scheduleProfileRefresh = (uid: string) => {
      if (deferredTimer !== null) {
        window.clearTimeout(deferredTimer);
      }
      // IMPORTANT (@supabase/supabase-js v2) : ne JAMAIS appeler await supabase.*
      // directement dans onAuthStateChange (provoque un deadlock sur navigator.locks).
      deferredTimer = window.setTimeout(() => {
        deferredTimer = null;
        if (!activeRef.current) return;
        void refreshProfile(uid);
      }, 0);
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!activeRef.current) return;
        const sessionUser = data?.session?.user ?? null;
        setUser(sessionUser);
        if (sessionUser?.id) {
          void refreshProfile(sessionUser.id);
        } else {
          setProfile(null);
          setResolvedUid(null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (activeRef.current) {
          setLoading(false);
        }
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!activeRef.current) return;
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);

      if (!sessionUser?.id) {
        if (deferredTimer !== null) {
          window.clearTimeout(deferredTimer);
          deferredTimer = null;
        }
        profileIdRef.current = null;
        setProfile(null);
        setResolvedUid(null);
        setLoading(false);
        return;
      }

      if (profileIdRef.current !== sessionUser.id) {
        setLoading(true);
      }
      scheduleProfileRefresh(sessionUser.id);
    });

    return () => {
      activeRef.current = false;
      if (deferredTimer !== null) {
        window.clearTimeout(deferredTimer);
      }
      sub?.subscription?.unsubscribe();
    };
  }, [refreshProfile]);

  const signOut = useCallback(async () => {
    // 1. Nettoyage immédiat côté UI et caches locaux (déconnexion garantie même hors-ligne)
    profileIdRef.current = null;
    setUser(null);
    setProfile(null);
    setResolvedUid(null);
    setLoading(false);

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

    // 2. Fermeture de session côté Supabase (scopée localement + repli silencieux)
    try {
      await Promise.race([
        supabase.auth.signOut({ scope: 'local' }),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
    } catch {
      // Déconnexion locale déjà effectuée
    }
  }, []);

  const effectiveLoading = loading || Boolean(user?.id && resolvedUid !== user.id);

  return {
    user,
    profile,
    loading: effectiveLoading,
    refreshProfile: () => refreshProfile(user?.id),
    signOut,
  };
}
