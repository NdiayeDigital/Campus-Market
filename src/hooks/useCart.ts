'use client';

import { useEffect, useState } from 'react';
import { cartStore } from '@/services/cart-store';

export interface CartItem {
  id: string;
  title: string;
  price: number;
  quantity: number;
  image_url?: string | null;
  seller_id?: string | null;
  seller_name?: string | null;
  seller_shop_name?: string | null;
  seller_phone?: string | null;
  seller_pavillon?: string | null;
  icon?: string;
  color?: string;
  description?: string;
}

export function useCart() {
  const [state, setState] = useState<{ cart: CartItem[]; total: number; count: number }>({
    cart: [],
    total: 0,
    count: 0,
  });

  useEffect(() => {
    const unsubscribe = cartStore.subscribe((nextState: { cart: CartItem[]; total: number; count: number }) => {
      setState({
        cart: [...(nextState.cart || [])],
        total: nextState.total || 0,
        count: nextState.count || 0,
      });
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  return {
    cart: state.cart,
    total: state.total,
    count: state.count,
    addItem: (product: Record<string, unknown>, qty = 1) =>
      cartStore.addToCart(product, qty),
    updateQuantity: (productId: string, qty: number) =>
      cartStore.updateQuantity(productId, qty),
    removeItem: (productId: string) => cartStore.removeFromCart(productId),
    clearCart: () => cartStore.clearCart(),
  };
}
