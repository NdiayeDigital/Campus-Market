'use client';

import React, { createContext, useContext, useState } from 'react';
import { useCart } from '@/hooks/useCart';
import { useFavorites } from '@/hooks/useFavorites';
import { useAuthSession, type UserProfile } from '@/hooks/useAuthSession';
import type { User } from '@supabase/supabase-js';

export interface ProductItem {
  id: string;
  title: string;
  price: number;
  old_price?: number | null;
  original_price?: number | null;
  promo_price?: number | null;
  is_promoted?: boolean;
  promoted_until?: string | null;
  category?: string;
  description?: string;
  image_url?: string | null;
  images?: string[] | null;
  stock?: number | null;
  is_available?: boolean;
  seller_id?: string | null;
  seller?: {
    id?: string;
    prenom?: string;
    nom?: string;
    shop_name?: string;
    pavillon?: string;
    is_open?: boolean;
    avatar_url?: string | null;
  } | null;
  [key: string]: unknown;
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  refreshProfile: () => Promise<UserProfile | null>;
  signOut: () => Promise<unknown>;
  cart: ReturnType<typeof useCart>;
  favorites: ReturnType<typeof useFavorites>;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  isCheckoutOpen: boolean;
  setCheckoutOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  selectedProduct: ProductItem | null;
  setSelectedProduct: (product: ProductItem | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, refreshProfile, signOut } = useAuthSession();
  const cart = useCart();
  const favorites = useFavorites();

  const [isCartOpen, setCartOpen] = useState(false);
  const [isCheckoutOpen, setCheckoutOpen] = useState(false);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        authLoading: loading,
        refreshProfile,
        signOut,
        cart,
        favorites,
        isCartOpen,
        setCartOpen,
        isCheckoutOpen,
        setCheckoutOpen,
        isAuthModalOpen,
        setAuthModalOpen,
        selectedProduct,
        setSelectedProduct,
        searchQuery,
        setSearchQuery,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp doit être utilisé à l’intérieur de AppProvider');
  }
  return ctx;
}
