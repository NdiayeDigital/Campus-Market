'use client';

import { useEffect, useState, useCallback } from 'react';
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
  is_suspended?: boolean;
  must_change_password?: boolean;
  [key: string]: unknown;
}

export function useAuthSession() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async (uid: string | undefined) => {
    if (!uid) {
      setProfile(null);
      return null;
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    setProfile((data as UserProfile) || null);
    return data as UserProfile | null;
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
      setUser(sessionUser);
      if (sessionUser?.id) {
        await refreshProfile(sessionUser.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, [refreshProfile]);

  return {
    user,
    profile,
    loading,
    refreshProfile: () => refreshProfile(user?.id),
    signOut: () => supabase.auth.signOut(),
  };
}
