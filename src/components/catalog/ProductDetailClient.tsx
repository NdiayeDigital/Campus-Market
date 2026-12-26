'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Heart,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import { useApp, type ProductItem } from '@/context/AppContext';
import { getCategoryLabel, isProductUnavailable } from '@/services/catalog-service';
import { ProductCard } from '@/components/catalog/ProductCard';
import { PosterGeneratorModal } from '@/components/poster/PosterGeneratorModal';

interface ProductDetailClientProps {
  product: ProductItem;
  sameSeller?: ProductItem[];
  similarProducts?: ProductItem[];
}

export function ProductDetailClient({
  product,
  sameSeller = [],
  similarProducts = [],
}: ProductDetailClientProps) {
  const { cart, favorites, setCartOpen } = useApp();
  const unavailable = isProductUnavailable(product);
  const fav = favorites.isFavorite(product.id);

  const gallery =
    Array.isArray(product.images) && product.images.filter(Boolean).length > 0
      ? product.images.filter(Boolean)
      : [product.image_url || '/assets/placeholder.webp'];
  const [activeIdx, setActiveIdx] = useState(0);
  const [posterOpen, setPosterOpen] = useState(false);
  const activeImage = gallery[activeIdx] || gallery[0] || '/assets/placeholder.webp';

  const priceNum = Number(product.price || 0);
  const oldPriceNum = product.old_price ? Number(product.old_price) : 0;
  const hasDiscount = oldPriceNum > priceNum && priceNum > 0;
  const discountPct = hasDiscount
    ? Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100)
    : 0;

  const sellerName =
    product.seller?.shop_name ||
    [product.seller?.prenom, product.seller?.nom].filter(Boolean).join(' ') ||
    'Boutique UIDT';

  const handleAddAndOpen = () => {
    if (unavailable) return;
    cart.addItem(product, 1);
    setCartOpen(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour au catalogue</span>
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <div className="flex flex-col bg-slate-100">
          <div className="aspect-square relative flex items-center justify-center">
            <img
              src={activeImage}
              alt={product.title}
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.fb) {
                  target.dataset.fb = '1';
                  target.src = '/assets/placeholder.webp';
                }
              }}
              className="w-full h-full object-contain p-3"
            />
            {hasDiscount && discountPct > 0 && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-rose-700 text-white text-xs font-heading font-bold tabular-nums shadow-xs">
                -{discountPct}%
              </span>
            )}
            <button
              type="button"
              onClick={() => favorites.toggleFavorite(product.id)}
              aria-pressed={fav}
              aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 shadow-sm flex items-center justify-center text-slate-600 hover:text-rose-500 transition-colors"
            >
              <Heart className={`w-5 h-5 ${fav ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>

            {/* Signature Campus Market sur la photo produit */}
            <span
              aria-hidden="true"
              className="keep-light absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-xs shadow-sm border border-slate-200/70 pointer-events-none flex items-center"
            >
              <img
                src="/assets/logo.webp"
                alt=""
                className="h-5 w-auto object-contain"
              />
            </span>
          </div>
          {gallery.length > 1 && (
            <div className="flex items-center gap-2 p-3 bg-white border-t border-slate-100 overflow-x-auto">
              {gallery.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                    idx === activeIdx
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-slate-200 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.title} ${idx + 1}`}
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fb) {
                        target.dataset.fb = '1';
                        target.src = '/assets/placeholder.webp';
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="space-y-1.5">
              {product.category && (
                <span className="inline-block text-xs font-bold text-primary">
                  {getCategoryLabel(product.category)}
                </span>
              )}
              <h1 className="font-heading font-extrabold text-2xl text-slate-900 leading-tight">
                {product.title}
              </h1>
            </div>

            <div className="flex items-baseline gap-3">
              <p className="font-heading font-extrabold text-2xl text-slate-900 tabular-nums">
                {priceNum.toLocaleString('fr-FR')}{' '}
                <span className="text-sm font-semibold text-slate-500">FCFA</span>
              </p>
              {hasDiscount && (
                <span className="text-sm text-slate-400 line-through tabular-nums">
                  {oldPriceNum.toLocaleString('fr-FR')} FCFA
                </span>
              )}
            </div>

            {/* Badges garanties campus */}
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                <Truck className="w-3.5 h-3.5" />
                Livraison gratuite sur le campus
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-primary border border-blue-200/70">
                <ShieldCheck className="w-3.5 h-3.5" />
                Paiement à la remise
              </span>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
              <h2 className="text-xs font-bold text-slate-800 mb-1.5">Description</h2>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {product.description?.trim() ||
                  "Le vendeur n’a pas encore ajouté de description détaillée. Visitez la boutique pour en savoir plus."}
              </p>
            </div>

            {product.seller_id && (
              <Link
                href={`/shop/${product.seller_id}`}
                className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl bg-white border border-slate-200/80 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{sellerName}</p>
                    {product.seller?.pavillon && (
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                        <span className="truncate">{product.seller.pavillon}</span>
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-xs font-bold text-primary shrink-0">Visiter →</span>
              </Link>
            )}
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={unavailable}
              onClick={handleAddAndOpen}
              className="w-full py-3.5 px-5 rounded-xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-primary-hover disabled:opacity-50 transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{unavailable ? 'Produit indisponible' : 'Ajouter au panier'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPosterOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>Créer une affiche WhatsApp + QR code</span>
            </button>
          </div>
        </div>
      </div>

      {sameSeller.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-slate-200/70">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-extrabold text-base text-slate-900">
              Du même vendeur
            </h2>
            {product.seller_id && (
              <Link
                href={`/shop/${product.seller_id}`}
                className="text-xs font-bold text-primary hover:underline"
              >
                Voir la boutique →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {sameSeller.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {similarProducts.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-slate-200/70">
          <h2 className="font-heading font-extrabold text-base text-slate-900">
            Articles similaires
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {similarProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      <PosterGeneratorModal
        open={posterOpen}
        product={{
          id: product.id,
          title: product.title,
          price: Number(product.price || 0),
          old_price: product.old_price,
          category: product.category,
          image_url: product.image_url,
          images: product.images,
          shop_name: product.seller?.shop_name,
          seller_name: sellerName,
          pavillon: product.seller?.pavillon,
        }}
        onClose={() => setPosterOpen(false)}
      />
    </div>
  );
}
