'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  MapPin,
  MessageCircle,
  PackageOpen,
  Phone,
  Search,
  Share2,
  Star,
  Store,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useApp, type ProductItem } from '@/context/AppContext';
import { getCategoryLabel, isProductUnavailable } from '@/services/catalog-service';
import { BackButton } from '@/components/layout/BackBar';
import { getSellerRatingStats, submitReview } from '@/services/review-service';
import { formatSenegalPhone } from '@/utils/security';
import { ProductCard } from '@/components/catalog/ProductCard';

export interface ShopSellerProfile {
  id: string;
  shop_name?: string;
  prenom?: string;
  nom?: string;
  avatar_url?: string | null;
  pavillon?: string | null;
  is_open?: boolean;
  is_suspended?: boolean;
  role?: string | null;
  telephone?: string | null;
}

export interface ShopReview {
  id: string;
  rating: number;
  comment?: string | null;
  created_at?: string | null;
  order_id?: string | null;
  buyer_id?: string | null;
  buyer_name?: string | null;
  buyer?: {
    prenom?: string | null;
    nom?: string | null;
  } | null;
}

interface SellerRatingStats {
  avgRating: number;
  totalReviews: number;
  distribution: Record<number, number>;
  recommendationRate: number;
}

interface ShopShowcaseClientProps {
  seller: ShopSellerProfile;
  products: ProductItem[];
  initialReviews: ShopReview[];
}

export function ShopShowcaseClient({
  seller,
  products,
  initialReviews,
}: ShopShowcaseClientProps) {
  const { user, profile, setAuthModalOpen } = useApp();
  const [activeTab, setActiveTab] = useState<'products' | 'reviews'>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [reviews, setReviews] = useState<ShopReview[]>(initialReviews);
  const [copied, setCopied] = useState(false);

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  useEffect(() => {
    if (reviewModalOpen && !buyerName) {
      const defaultName =
        profile?.full_name ||
        [profile?.prenom, profile?.nom].filter(Boolean).join(' ') ||
        user?.email?.split('@')[0] ||
        '';
      if (defaultName) setBuyerName(defaultName);
    }
  }, [reviewModalOpen, buyerName, profile, user]);

  useEffect(() => {
    if (!reviewModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReviewModalOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [reviewModalOpen]);

  const [avatarIsFallback, setAvatarIsFallback] = useState(!seller.avatar_url);

  const shopName =
    seller.shop_name ||
    [seller.prenom, seller.nom].filter(Boolean).join(' ') ||
    'Boutique UIDT';
  const ownerName = [seller.prenom, seller.nom].filter(Boolean).join(' ');
  const isSuspended =
    seller.is_suspended === true ||
    seller.role === 'suspendu' ||
    seller.role === 'vendeur_desactive';
  const isOpen = !isSuspended && seller.is_open !== false;
  const cleanPhone = formatSenegalPhone(seller.telephone || '');

  const stats = useMemo(
    () => getSellerRatingStats(reviews) as SellerRatingStats,
    [reviews],
  );

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((p) => (p.category || '').trim()).filter(Boolean)),
    );
    return ['all', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && (p.category || '').trim() !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const title = (p.title || '').toLowerCase();
      const desc = (p.description || '').toLowerCase();
      const catLabel = getCategoryLabel(p.category || '').toLowerCase();
      return title.includes(q) || desc.includes(q) || catLabel.includes(q);
    });

    const available = list.filter((p) => !isProductUnavailable(p));
    const unavailable = list.filter((p) => isProductUnavailable(p));
    return [...available, ...unavailable];
  }, [products, selectedCategory, searchQuery]);

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${shopName} — Campus Market UIDT`,
          text: `Découvrez la boutique ${shopName} sur Campus Market UIDT Thiès.`,
          url,
        });
        return;
      }
    } catch {
      // L'utilisateur a annulé ou share indisponible : repli vers le presse-papiers
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      // Silence
    }
  };

  const openReviewModal = () => {
    setReviewError(null);
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setReviewModalOpen(true);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setReviewModalOpen(false);
      setAuthModalOpen(true);
      return;
    }
    setReviewError(null);
    setSubmittingReview(true);
    try {
      const created = (await submitReview({
        sellerId: seller.id,
        rating,
        comment,
        buyerName: buyerName.trim(),
      })) as ShopReview;
      setReviews((prev) => [created, ...prev]);
      setComment('');
      setRating(5);
      setReviewSuccess(true);
      setActiveTab('reviews');
      setTimeout(() => {
        setReviewSuccess(false);
        setReviewModalOpen(false);
      }, 900);
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : "Impossible d'enregistrer votre avis.",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-5 space-y-6 overflow-x-hidden">
      <div className="flex items-center justify-between gap-3">
        <BackButton label="Retour" fallback="/" />
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <BadgeCheck className="w-4 h-4 text-emerald-600" />
          Vitrine étudiante UIDT
        </span>
      </div>

      {/* Hero boutique */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <img
              src={seller.avatar_url || '/assets/logo.webp'}
              alt={shopName}
              onError={(e) => {
                const target = e.currentTarget;
                if (
                  !target.dataset.r2fb &&
                  target.src.includes('pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev')
                ) {
                  target.dataset.r2fb = '1';
                  target.src = target.src.replace(
                    'https://pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev/',
                    'https://fqulqgdjusfzhcjpvyay.supabase.co/storage/v1/object/public/',
                  );
                } else if (!target.dataset.fb) {
                  target.dataset.fb = '1';
                  target.src = '/assets/logo.webp';
                  setAvatarIsFallback(true);
                }
              }}
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border border-slate-200 bg-slate-50 ${
                avatarIsFallback ? 'object-contain p-1.5' : 'object-cover'
              }`}
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Store className="w-4 h-4 text-primary shrink-0" />
              <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-slate-900 leading-tight">
                {shopName}
              </h1>
              {isSuspended ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                  Suspendue
                </span>
              ) : isOpen ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Boutique ouverte
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  En pause
                </span>
              )}
            </div>

            {ownerName && ownerName !== shopName && (
              <p className="text-xs text-slate-500 font-medium">
                Marchand étudiant • {ownerName}
              </p>
            )}

            <div className="flex items-center gap-2 flex-wrap pt-0.5">
              {seller.pavillon && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>{seller.pavillon}</span>
                </span>
              )}
              <span className="text-xs font-semibold text-primary">
                {products.length} article{products.length > 1 ? 's' : ''}
              </span>
            </div>

            {/* Note et résumé avis (strictement gardé par totalReviews > 0) */}
            <div className="flex items-center gap-2.5 flex-wrap pt-1">
              {stats.totalReviews > 0 ? (
                <>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200/80 text-xs font-extrabold text-slate-900 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    {stats.avgRating.toFixed(1)}
                    <span className="text-slate-400 font-normal">/ 5</span>
                  </span>
                  <span className="text-xs text-slate-600 font-medium">
                    {stats.totalReviews} avis client{stats.totalReviews > 1 ? 's' : ''}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 tabular-nums">
                    <ThumbsUp className="w-3 h-3" />
                    {stats.recommendationRate}% satisfaction
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200/70 text-xs font-semibold text-slate-600">
                  Nouvelle boutique • Pas encore d’avis
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Actions directes */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:flex-wrap w-full lg:w-auto shrink-0">
          {cleanPhone && (
            <>
              <a
                href={`tel:${cleanPhone}`}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors min-h-[40px] whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Appeler</span>
              </a>
              <a
                href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Bonjour ${seller.prenom || shopName} ! Je vous contacte depuis votre boutique Campus Market UIDT.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors min-h-[40px] whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp</span>
              </a>
            </>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold transition-colors min-h-[40px] whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Lien copié</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>Partager</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={openReviewModal}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition-colors min-h-[40px] whitespace-nowrap"
          >
            <Star className="w-3.5 h-3.5 shrink-0" />
            <span>Donner un avis</span>
          </button>
        </div>
      </section>

      {/* Navigation Articles / Avis + Recherche interne */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-colors ${
              activeTab === 'products'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>Articles</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                activeTab === 'products'
                  ? 'bg-slate-800 text-slate-100'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {products.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-colors ${
              activeTab === 'reviews'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Star className="w-3.5 h-3.5 text-amber-400" />
            <span>Avis clients</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                activeTab === 'reviews'
                  ? 'bg-slate-800 text-slate-100'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {reviews.length}
            </span>
          </button>
        </div>

        {activeTab === 'products' && products.length > 0 && (
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Chercher chez ${seller.prenom || shopName}...`}
              aria-label="Rechercher dans cette boutique"
              className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200/90 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Effacer la recherche"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Contenu de l'onglet actif */}
      {activeTab === 'products' ? (
        <section className="space-y-4 min-w-0 w-full">
          {categories.length > 2 && (
            <div className="w-full max-w-full min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                    selectedCategory === cat
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat === 'all' ? 'Tous les articles' : getCategoryLabel(cat)}
                </button>
              ))}
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <PackageOpen className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-base text-slate-900">
                  {searchQuery || selectedCategory !== 'all'
                    ? 'Aucun article correspondant'
                    : 'Aucun article en vente'}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {searchQuery
                    ? `Aucun résultat pour « ${searchQuery} » dans cette boutique.`
                    : 'Cette boutique n’a pas encore publié d’articles actifs.'}
                </p>
              </div>
              {(searchQuery || selectedCategory !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className="mt-1 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                >
                  Réinitialiser les filtres
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={{
                    ...product,
                    seller: product.seller || {
                      id: seller.id,
                      prenom: seller.prenom,
                      nom: seller.nom,
                      shop_name: seller.shop_name,
                      pavillon: seller.pavillon ?? undefined,
                      is_open: seller.is_open,
                      avatar_url: seller.avatar_url,
                    },
                  }}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-6">
          {/* Récapitulatif notes */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-col items-center text-center min-w-[140px]">
              <span className="font-heading font-black text-4xl sm:text-5xl text-slate-900 tabular-nums tracking-tight">
                {stats.totalReviews > 0 ? stats.avgRating.toFixed(1) : '—'}
              </span>
              <div className="flex items-center gap-0.5 mt-1.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      stats.totalReviews > 0 && s <= Math.round(stats.avgRating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-slate-500 font-semibold mt-1.5">
                {stats.totalReviews > 0
                  ? `Basé sur ${stats.totalReviews} avis`
                  : 'Aucun avis pour le moment'}
              </span>
            </div>

            <div className="flex-1 w-full max-w-sm space-y-2">
              {[5, 4, 3, 2, 1].map((level) => {
                const count = stats.distribution[level] || 0;
                const pct =
                  stats.totalReviews > 0 ? Math.round((count / stats.totalReviews) * 100) : 0;
                return (
                  <div key={level} className="flex items-center gap-2.5 text-xs text-slate-600">
                    <span className="w-7 font-bold text-right tabular-nums">{level} ★</span>
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-7 text-[11px] text-slate-400 text-right tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col items-center text-center pt-4 md:pt-0 md:pl-6 border-t md:border-t-0 md:border-l border-slate-100 w-full md:w-auto">
              <button
                type="button"
                onClick={openReviewModal}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold transition-colors"
              >
                <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
                <span>Donner mon avis</span>
              </button>
              <span className="text-[11px] text-slate-400 mt-2">
                Partagez votre expérience avec le campus
              </span>
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center flex flex-col items-center gap-2.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center">
                <Star className="w-6 h-6" />
              </div>
              <h3 className="font-heading font-bold text-sm text-slate-900">
                Aucun avis pour le moment
              </h3>
              <p className="text-xs text-slate-500">
                Soyez le premier étudiant à évaluer cette boutique.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {reviews.map((rev) => {
                const rawName =
                  rev.buyer_name ||
                  [rev.buyer?.prenom, rev.buyer?.nom].filter(Boolean).join(' ').trim();
                const displayName = rawName || 'Étudiant Campus';
                const parts = displayName.split(/\s+/).filter(Boolean);
                const initials = (
                  (parts[0]?.[0] || 'E') + (parts[1]?.[0] || '')
                ).toUpperCase();
                const note = Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 5)));
                const dateStr = rev.created_at
                  ? new Date(rev.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Récemment';

                return (
                  <article
                    key={rev.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 font-heading font-extrabold text-xs flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-heading font-bold text-xs text-slate-900 truncate">
                              {displayName}
                            </span>
                            {rev.order_id && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                                <Check className="w-2.5 h-2.5" />
                                Achat vérifié
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {dateStr}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= note ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <p
                      className={`text-xs leading-relaxed ${
                        rev.comment ? 'text-slate-700' : 'italic text-slate-400'
                      }`}
                    >
                      {rev.comment || 'A laissé une évaluation sans commentaire écrit.'}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Modale dépôt d'avis */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden pb-safe"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2
                id="review-modal-title"
                className="font-heading font-extrabold text-base text-slate-900"
              >
                Évaluer {shopName}
              </h2>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                aria-label="Fermer"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="p-5 space-y-4">
              <div className="flex flex-col items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Votre note</span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`${value} étoile${value > 1 ? 's' : ''}`}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          value <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-buyer-name"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Votre prénom / nom
                </label>
                <input
                  id="review-buyer-name"
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Ex: Moussa Diop"
                  maxLength={60}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Commentaire (optionnel)
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Qualité des articles, ponctualité de la livraison..."
                  maxLength={500}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 resize-none"
                />
              </div>

              {reviewError && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {reviewError}
                </p>
              )}

              {reviewSuccess && (
                <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  Merci ! Votre avis a bien été publié.
                </p>
              )}

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold disabled:opacity-50 transition-colors"
              >
                {submittingReview ? 'Publication...' : 'Publier mon avis'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
