'use client';

import React from 'react';
import { AppProvider } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { NewYearBanner } from '@/components/layout/NewYearBanner';
import { BottomNav } from '@/components/layout/BottomNav';
import { CartModal } from '@/components/cart/CartModal';
import { CheckoutModal } from '@/components/cart/CheckoutModal';
import { BuyerAuthModal } from '@/components/auth/BuyerAuthModal';
import { PromoPopupManager } from '@/components/popups/PromoPopupManager';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col bg-background">
        <NewYearBanner />
        <Header />
        <main className="flex-1 min-w-0 overflow-x-clip pb-safe-content sm:pb-12">{children}</main>
        <BottomNav />
        <CartModal />
        <CheckoutModal />
        <BuyerAuthModal />
        <PromoPopupManager />
      </div>
    </AppProvider>
  );
}
