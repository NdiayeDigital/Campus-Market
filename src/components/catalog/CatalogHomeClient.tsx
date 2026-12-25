'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { Store, ArrowRight } from 'lucide-react';
import { useApp, type ProductItem } from '@/context/AppContext';
import {
  CATEGORIES,
  fetchActiveProducts,
  fetchTopShops,
  searchProducts,
} from '@/services/catalog-service';
import { fetchCarouselSlides, fetchPartners } from '@/services/admin-service';
import { CAMPUS_SERVICES } from '@/config/navigation';
import { ProductCard } from '@/components/catalog/ProductCard';
import {
  AnnouncementCarousel,
  type CarouselSlide,
} from '@/components/catalog/AnnouncementCarousel';
import { PartnersSection, type PartnerItem } from '@/components/catalog/PartnersSection';

interface TopShop {
  id: string;
  shop_name?: string;
  prenom?: string;
  nom?: string;
  avatar_url?: string | null;
  pavillon?: string | null;
  productCount?: number;
}

export function CatalogHomeClient() {
  const { searchQuery, favorites } = useApp();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [topShops, setTopShops] = useState<TopShop[]>([]);
  const [slides, setSlides] = useState<CarouselSlide[]>([]);
  const [partners, setPartners] = useState<PartnerItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([fetchCarouselSlides(false), fetchPartners(false)]).then(
      ([slidesRes, partnersRes]) => {
        if (slidesRes.status === 'fulfilled' && Array.isArray(slidesRes.value)) {
          setSlides(slidesRes.value as CarouselSlide[]);
        }
        if (partnersRes.status === 'fulfilled' && Array.isArray(partnersRes.value)) {
          setPartners(partnersRes.value as PartnerItem[]);
        }
      },
    );
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('favorites') === '1') {
        setOnlyFavorites(true);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchActiveProducts({ category: selectedCategory })
      .then(async (list: ProductItem[]) => {
        if (!active) return;
        setProducts(Array.isArray(list) ? list : []);
        const shops = await fetchTopShops(list);
        if (active) setTopShops(Array.isArray(shops) ? shops.slice(0, 8) : []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const [searchedProducts, setSearchedProducts] = useState<ProductItem[] | null>(null);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchedProducts(null);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      searchProducts(q, selectedCategory).then((res: ProductItem[]) => {
        if (active) setSearchedProducts(Array.isArray(res) ? res : []);
      });
    }, 220);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedCategory]);

  const displayedProducts = useMemo(() => {
    const base = searchedProducts !== null ? searchedProducts : products;
    if (!onlyFavorites) return base;
    return base.filter((p) => favorites.isFavorite(p.id));
  }, [products, searchedProducts, onlyFavorites, favorites]);

  const quickServices = CAMPUS_SERVICES.filter((s) => s.showInGrid).slice(0, 6);

  const serviceHref = (view: string) => {
    switch (view) {
      case 'housing':
        return '/housing';
      case 'events':
        return '/events';
      case 'donations':
        return '/donations';
      case 'student-ad':
        return '/student-ad';
      default:
        return '/';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-6">
      {/* Carrousel 16:9 Annonces, Publicités & Partenaires */}
      <AnnouncementCarousel
        slides={slides}
        onSelectCategory={(cat) => {
          setOnlyFavorites(false);
          setSelectedCategory(cat);
        }}
      />

      {/* Grille Services Campus */}
      <section aria-label="Services Campus">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {quickServices.map((srv) => (
            <Link
              key={srv.id}
              href={serviceHref(srv.view)}
              className="flex flex-col items-center text-center p-3 rounded-2xl bg-white border border-slate-100 shadow-card hover:shadow-card-hover transition-all"
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-2 ${srv.colorClass}`}
              >
                <i className={`fa-solid ${srv.icon} text-sm`} />
              </div>
              <span className="text-[11px] font-semibold text-slate-800 leading-tight line-clamp-2">
                {srv.shortLabel || srv.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Top Boutiques */}
      {topShops.length > 0 && (
        <section aria-label="Boutiques populaires" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
              <Store className="w-4 h-4 text-primary" />
              Boutiques du campus
            </h2>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {topShops.map((shop) => {
              const name =
                shop.shop_name || [shop.prenom, shop.nom].filter(Boolean).join(' ') || 'Boutique';
              return (
                <Link
                  key={shop.id}
                  href={`/shop/${shop.id}`}
                  className="shrink-0 w-36 p-3 rounded-2xl bg-white border border-slate-100 shadow-card hover:border-primary/40 transition-all flex flex-col items-center text-center gap-2"
                >
                  <img
                    src={shop.avatar_url || '/assets/logo.webp'}
                    alt={name}
                    className="w-12 h-12 rounded-full object-cover border border-slate-200"
                  />
                  <div className="w-full">
                    <p className="text-xs font-bold text-slate-900 truncate">{name}</p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {shop.pavillon || 'Campus UIDT'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Filtres Catégories & Favoris */}
      <section id="catalog-products-grid" className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => {
              setOnlyFavorites(false);
              setSelectedCategory('all');
            }}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              !onlyFavorites && selectedCategory === 'all'
                ? 'bg-primary text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Tout
          </button>
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              onlyFavorites
                ? 'bg-rose-500 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Favoris ({favorites.count})
          </button>
          {CATEGORIES.filter((c: { id: string }) => c.id !== 'all').map(
            (cat: { id: string; label: string }) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setOnlyFavorites(false);
                  setSelectedCategory(cat.id);
                }}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  !onlyFavorites && selectedCategory === cat.id
                    ? 'bg-primary text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            ),
          )}
        </div>

        {/* Grille Produits */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-60 rounded-2xl shimmer-placeholder border border-slate-100"
              />
            ))}
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-100 p-8 text-center">
            <p className="font-heading font-semibold text-slate-800">
              Aucun article trouvé pour cette sélection.
            </p>
            <button
              type="button"
              onClick={() => {
                setOnlyFavorites(false);
                setSelectedCategory('all');
              }}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <span>Réinitialiser les filtres</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Bande défilante Partenaires */}
      <PartnersSection partners={partners} />
    </div>
  );
}
