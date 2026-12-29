'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  ChevronRight,
  Heart,
  LayoutGrid,
  Layers,
  Megaphone,
  ShieldCheck,
  Store,
  Tag,
  Truck,
} from 'lucide-react';
import { useApp, type ProductItem } from '@/context/AppContext';
import {
  CATEGORIES,
  fetchActiveProducts,
  fetchTopShops,
  groupProductsByCategory,
  isProductUnavailable,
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
import { ServiceTileIcon } from '@/components/catalog/ServiceTileIcon';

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
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>('default');
  const [layoutMode, setLayoutMode] = useState<'grouped' | 'grid'>('grouped');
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
    const filtered = base.filter((p) => {
      if (onlyFavorites && !favorites.isFavorite(p.id)) return false;
      if (inStockOnly && isProductUnavailable(p)) return false;
      return true;
    });
    const copy = [...filtered];
    if (sortBy === 'price-asc') {
      copy.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === 'price-desc') {
      copy.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return copy;
  }, [products, searchedProducts, onlyFavorites, inStockOnly, sortBy, favorites]);

  const canGroup =
    !searchQuery.trim() &&
    selectedCategory === 'all' &&
    !onlyFavorites &&
    sortBy === 'default';
  const showGrouped = canGroup && layoutMode === 'grouped';

  const promoDeals = useMemo(() => {
    if (!showGrouped) return [];
    const now = Date.now();
    return displayedProducts.filter((p) => {
      if (isProductUnavailable(p)) return false;
      const isPromoted = Boolean(
        p.is_promoted && (!p.promoted_until || new Date(p.promoted_until).getTime() > now),
      );
      const hasDiscount = Boolean(
        p.old_price && Number(p.old_price) > Number(p.price || 0),
      );
      return isPromoted || hasDiscount;
    });
  }, [displayedProducts, showGrouped]);

  const categoryShelves = useMemo(() => {
    if (!showGrouped) return [];
    return groupProductsByCategory(displayedProducts) as Array<{
      id: string;
      label: string;
      icon: string;
      products: ProductItem[];
    }>;
  }, [displayedProducts, showGrouped]);

  const ESSENTIAL_SERVICE_IDS = ['housing', 'events', 'student-ad', 'donations'];
  const quickServices = CAMPUS_SERVICES.filter((s) =>
    ESSENTIAL_SERVICE_IDS.includes(s.id),
  );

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
      case 'orders':
        return '/orders';
      case 'profile':
        return '/seller';
      default:
        return '/';
    }
  };

  const SERVICE_SUBTITLES: Record<string, string> = {
    housing: 'Chambres & maisons d’amicales',
    events: 'Sorties, tournois & soirées',
    donations: 'Caisses sociales & solidarité',
    'student-ad': 'Bannière 16:9 • 250 F / 5j',
  };

  const selectCategoryAndScroll = (catId: string) => {
    setOnlyFavorites(false);
    setSelectedCategory(catId);
    const el = document.getElementById('catalog-products-grid');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-5">
      {/* Hero Bento : Rayons à gauche + Carrousel 16:9 net + 2 cartes rapides à droite */}
      <section
        aria-label="À la une sur Campus Market"
        className="grid grid-cols-1 lg:grid-cols-[225px_minmax(0,1fr)_248px] gap-4 items-stretch"
      >
        {/* Menu rayons vertical (desktop uniquement, façon Jumia/Amazon) */}
        <aside className="hidden lg:flex flex-col bg-white rounded-3xl border border-slate-200/80 shadow-xs p-2.5 overflow-hidden">
          <p className="px-2.5 pt-1 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Rayons du campus
          </p>
          <div className="flex-1 flex flex-col gap-0.5 overflow-y-auto no-scrollbar">
            {CATEGORIES.map((cat: { id: string; label: string; icon?: string }) => {
              const active = !onlyFavorites && selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategoryAndScroll(cat.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-left transition-colors ${
                    active
                      ? 'bg-primary/10 text-primary font-bold'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-primary'
                  }`}
                >
                  <i
                    className={`fa-solid ${cat.icon || 'fa-box'} w-4 text-center text-[11px] ${
                      active ? 'text-primary' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{cat.id === 'all' ? 'Toutes les offres' : cat.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Carrousel 16:9 net pleine colonne centrale */}
        <div className="min-w-0 w-full flex items-center">
          <AnnouncementCarousel
            slides={slides}
            onSelectCategory={(cat) => selectCategoryAndScroll(cat)}
          />
        </div>

        {/* Colonne droite : raccourcis rapides & réassurance (desktop uniquement) */}
        <div className="hidden lg:flex flex-col gap-3 min-w-0">
          <Link
            href="/student-ad"
            className="flex-1 group bg-primary hover:bg-primary-hover text-white rounded-3xl p-4 flex flex-col justify-between border border-primary-dark/30 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 text-amber-300 flex items-center justify-center shrink-0">
                <Megaphone className="w-4 h-4" />
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold tabular-nums">
                250 F / 5j
              </span>
            </div>
            <div className="space-y-1">
              <h2 className="font-heading font-extrabold text-sm leading-snug text-white">
                Passer une annonce
              </h2>
              <p className="text-[11px] text-blue-100 leading-snug">
                Affichez votre bannière 16:9 devant tout le campus.
              </p>
              <span className="inline-flex items-center gap-1 pt-1 text-[11px] font-bold text-amber-300 group-hover:translate-x-0.5 transition-transform">
                Publier <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>

          <Link
            href="/seller"
            className="flex-1 group bg-white hover:border-primary/40 rounded-3xl p-4 flex flex-col justify-between border border-slate-200/80 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200/80 text-primary flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                Gratuit
              </span>
            </div>
            <div className="space-y-1">
              <h2 className="font-heading font-extrabold text-sm text-slate-900 leading-snug">
                Vendre sur Campus
              </h2>
              <p className="text-[11px] text-slate-500 leading-snug">
                Ouvrez votre boutique étudiante en 2 minutes.
              </p>
              <span className="inline-flex items-center gap-1 pt-1 text-[11px] font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                Ouvrir ma boutique <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Bandeau Services Campus pleine largeur (4 cartes horizontales sur desktop) */}
      <section aria-label="Services Campus" className="w-full">
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {quickServices.map((srv) => (
            <Link
              key={srv.id}
              href={serviceHref(srv.view)}
              className="group flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left p-2.5 sm:p-4 sm:gap-3.5 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 hover:shadow-xs transition-all"
            >
              <div className="mb-1.5 sm:mb-0 shrink-0">
                <ServiceTileIcon id={srv.id} />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[11px] sm:text-sm font-heading font-bold text-slate-900 leading-tight line-clamp-1">
                  {srv.shortLabel || srv.label}
                </span>
                <span className="hidden sm:block text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                  {SERVICE_SUBTITLES[srv.id] || srv.description}
                </span>
              </div>
              <ChevronRight className="hidden md:block w-4 h-4 text-slate-300 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Barre fine de réassurance (desktop uniquement) */}
      <div className="hidden lg:flex items-center justify-between gap-4 px-5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600">
        <span className="inline-flex items-center gap-2 font-medium">
          <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
          Livraison gratuite au pavillon et en chambre
        </span>
        <span className="inline-flex items-center gap-2 font-medium">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
          Paiement sécurisé à la remise (Wave, Orange Money, Espèces)
        </span>
        <span className="inline-flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
          Marchands étudiants vérifiés de l’UIDT Thiès
        </span>
      </div>

      {/* Barre catégories + contrôles */}
      <section id="catalog-products-grid" className="space-y-4">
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
            Toutes les offres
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

        {/* Barre titre + Rayons/Grille + Favoris + En stock + Tri */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-slate-900 tracking-tight">
              {onlyFavorites
                ? 'Mes favoris'
                : searchQuery.trim()
                  ? `Résultats pour « ${searchQuery.trim()} »`
                  : showGrouped
                    ? 'Explorer par catégorie'
                    : 'Offres disponibles'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {loading
                ? 'Chargement des offres…'
                : `${displayedProducts.length} article${displayedProducts.length > 1 ? 's' : ''}`}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {canGroup && (
              <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setLayoutMode('grouped')}
                  aria-pressed={showGrouped}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                    showGrouped ? 'bg-white text-primary shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span>Rayons</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('grid')}
                  aria-pressed={!showGrouped}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                    !showGrouped ? 'bg-white text-primary shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  <span>Grille</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              aria-pressed={onlyFavorites}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                onlyFavorites
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300 hover:text-rose-600'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-white' : ''}`} />
              <span>Favoris{favorites.count > 0 ? ` (${favorites.count})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => setInStockOnly((v) => !v)}
              aria-pressed={inStockOnly}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                inStockOnly
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>En stock</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'default' | 'price-asc' | 'price-desc')
                }
                aria-label="Trier les offres"
                className="bg-transparent focus:outline-none text-xs font-bold text-slate-800 cursor-pointer"
              >
                <option value="default">Pertinence</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
              </select>
            </label>
          </div>
        </div>

        {/* Contenu : Squelette / Vide / Rayons / Grille */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="h-64 rounded-2xl shimmer-placeholder border border-slate-100"
              />
            ))}
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200/80 p-8 text-center">
            <p className="font-heading font-semibold text-slate-800">
              Aucun article trouvé pour cette sélection.
            </p>
            <button
              type="button"
              onClick={() => {
                setOnlyFavorites(false);
                setInStockOnly(false);
                setSortBy('default');
                setSelectedCategory('all');
              }}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <span>Réinitialiser les filtres</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : showGrouped ? (
          <div className="space-y-6">
            {/* Accent unique : Promos & bons plans */}
            {promoDeals.length > 0 && (
              <section className="space-y-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 sm:p-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Tag className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="font-heading font-extrabold text-base text-slate-900 leading-tight">
                      Promos &amp; bons plans
                    </h2>
                    <p className="text-xs text-amber-900/80">
                      {promoDeals.length} offre{promoDeals.length > 1 ? 's' : ''} en vedette
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory lg:grid lg:grid-cols-5 lg:overflow-visible">
                  {promoDeals.slice(0, 5).map((product) => (
                    <div
                      key={product.id}
                      className="w-[172px] sm:w-[195px] shrink-0 snap-start lg:w-auto lg:shrink"
                    >
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Rayons ouverts sur le canvas avec filets fins */}
            {categoryShelves.map((shelf, idx) => (
              <div key={shelf.id} className="space-y-6">
                <section
                  className={`space-y-3 ${idx > 0 ? 'pt-5 border-t border-slate-200/70' : ''}`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <i className={`fa-solid ${shelf.icon || 'fa-box'} text-primary text-sm`} />
                      <h2 className="font-heading font-extrabold text-base sm:text-lg text-slate-900 truncate">
                        {shelf.label}
                      </h2>
                      <span className="text-xs text-slate-500 shrink-0">
                        {shelf.products.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(shelf.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      <span>Voir tout</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory lg:grid lg:grid-cols-5 lg:overflow-visible">
                    {shelf.products.slice(0, 5).map((product) => (
                      <div
                        key={product.id}
                        className="w-[172px] sm:w-[195px] shrink-0 snap-start lg:w-auto lg:shrink"
                      >
                        <ProductCard product={product} />
                      </div>
                    ))}
                  </div>
                </section>

                {/* Top Boutiques après les 2 premiers rayons */}
                {idx === 1 && topShops.length > 0 && (
                  <section
                    aria-label="Boutiques populaires"
                    className="space-y-2.5 pt-5 border-t border-slate-200/70"
                  >
                    <h2 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
                      <Store className="w-4 h-4 text-primary" />
                      Boutiques du campus
                    </h2>
                    <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                      {topShops.map((shop) => {
                        const name =
                          shop.shop_name ||
                          [shop.prenom, shop.nom].filter(Boolean).join(' ') ||
                          'Boutique';
                        return (
                          <Link
                            key={shop.id}
                            href={`/shop/${shop.id}`}
                            className="shrink-0 w-36 p-3 rounded-2xl bg-white border border-slate-200/80 hover:border-primary/40 transition-all flex flex-col items-center text-center gap-2"
                          >
                            {shop.avatar_url ? (
                              <img
                                src={shop.avatar_url}
                                alt={name}
                                className="w-12 h-12 rounded-full border border-slate-200 bg-slate-50 object-cover"
                              />
                            ) : (
                              <>
                                <img
                                  src="/assets/logo.webp"
                                  alt={name}
                                  className="w-12 h-12 rounded-full border border-slate-200 bg-slate-50 object-contain p-1 block dark:hidden"
                                />
                                <img
                                  src="/assets/logo-dark.webp"
                                  alt={name}
                                  className="w-12 h-12 rounded-full border border-slate-700 bg-slate-900 object-contain p-1 hidden dark:block"
                                />
                              </>
                            )}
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
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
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
