'use client';

import { useEffect, useState } from 'react';
import { favoritesStore } from '@/services/favorites-store';

export function useFavorites() {
  const [state, setState] = useState<{ ids: string[]; count: number }>({
    ids: [],
    count: 0,
  });

  useEffect(() => {
    const unsubscribe = favoritesStore.subscribe((nextState: { ids: string[]; count: number }) => {
      setState({
        ids: [...(nextState.ids || [])],
        count: nextState.count || 0,
      });
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  return {
    ids: state.ids,
    count: state.count,
    isFavorite: (id: string | number) => state.ids.includes(String(id)),
    toggleFavorite: (id: string | number) => favoritesStore.toggleFavorite(id),
  };
}
