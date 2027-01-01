'use client';

import Link from 'next/link';
import { Heart, MapPin, ShoppingCart, Store } from 'lucide-react';
import { useApp, type ProductItem } from '@/context/AppContext';
import { isProductUnavailable } from '@/services/catalog-service';

interface ProductCardProps {
  product: ProductItem;
}

export function ProductCard({ product }: ProductCardProps) {
  const { cart, favorites, setSelectedProduct, setCartOpen } = useApp();
  const unavailable = isProductUnavailable(product);
  const fav = favorites.isFavorite(product.id);

  const imageUrl =
    product.image_url ||
    (Array.isArray(product.images) && product.images[0]) ||
    '/assets/placeholder.webp';

  const priceNum = Number(product.price || 0);
  const oldPriceNum = product.old_price ? Number(product.old_price) : 0;
  const hasDiscount = oldPriceNum > priceNum && priceNum > 0;
  const discountPct = hasDiscount
    ? Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100)
    : 0;

  const isPromoted = Boolean(
    product.is_promoted &&
      (!product.promoted_until || new Date(product.promoted_until).getTime() > Date.now()),
  );

  const sellerName =
    product.seller?.shop_name ||
    [product.seller?.prenom, product.seller?.nom].filter(Boolean).join(' ') ||
    'Boutique UIDT';

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (unavailable) return;
    cart.addItem(product, 1);
    setCartOpen(true);
  };

  const handleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    favorites.toggleFavorite(product.id);
  };

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 hover:shadow-card transition-all duration-200 overflow-hidden flex flex-col">
      <div className="relative aspect-square bg-slate-100 overflow-hidden">
        <Link href={`/product/${product.id}`} onClick={() => setSelectedProduct(product)}>
          <img
            src={imageUrl}
            alt={product.title}
            loading="lazy"
            onError={(e) => {
              const target = e.currentTarget;
              if (!target.dataset.fb) {
                target.dataset.fb = '1';
                target.src = '/assets/placeholder.webp';
              }
            }}
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
              unavailable ? 'opacity-55 grayscale' : ''
            }`}
          />
        </Link>

        {/* Badges sobres (haut gauche) */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start pointer-events-none">
          {hasDiscount && discountPct > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-rose-700 text-white text-[11px] font-heading font-bold tabular-nums shadow-xs">
              -{discountPct}%
            </span>
          )}
          {!unavailable && isPromoted && (
            <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-heading font-extrabold shadow-xs">
              Promo
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleFav}
          aria-pressed={fav}
          aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm shadow-sm flex items-center justify-center text-slate-600 hover:text-rose-500 transition-colors"
        >
          <Heart className={`w-4 h-4 ${fav ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>

        {unavailable && (
          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/85 text-white text-[10px] font-semibold">
            {product.stock === 0 ? 'Rupture' : 'Fermé'}
          </span>
        )}

        {/* Signature Campus Market discrète */}
        <span
          aria-hidden="true"
          className="keep-light absolute bottom-2 right-2 px-1.5 py-0.5 rounded-full bg-white/90 backdrop-blur-xs shadow-xs border border-slate-200/60 pointer-events-none flex items-center"
        >
          <img
            src="/assets/logo.webp"
            alt=""
            className="h-3.5 w-auto object-contain opacity-90"
          />
        </span>
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1">
            {product.seller_id ? (
              <Link
                href={`/shop/${product.seller_id}`}
                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-primary truncate min-w-0"
              >
                <Store className="w-3 h-3 shrink-0" />
                <span className="truncate">{sellerName}</span>
              </Link>
            ) : (
              <p className="text-[11px] text-slate-500 truncate">{sellerName}</p>
            )}
            {product.seller?.pavillon && (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded shrink-0 max-w-[82px]">
                <MapPin className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                <span className="truncate">{product.seller.pavillon}</span>
              </span>
            )}
          </div>

          <Link
            href={`/product/${product.id}`}
            onClick={() => setSelectedProduct(product)}
            className="font-heading font-semibold text-sm text-slate-900 line-clamp-2 leading-snug hover:text-primary transition-colors"
          >
            {product.title}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
          <div className="flex flex-col min-w-0">
            <span className="font-heading font-extrabold text-sm text-slate-900 tabular-nums leading-none">
              {priceNum.toLocaleString('fr-FR')}{' '}
              <span className="text-[11px] font-semibold text-slate-500">FCFA</span>
            </span>
            {hasDiscount && (
              <span className="text-[11px] text-slate-400 line-through tabular-nums mt-0.5">
                {oldPriceNum.toLocaleString('fr-FR')} F
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={unavailable}
            onClick={handleAdd}
            aria-label={unavailable ? 'Indisponible' : `Ajouter ${product.title} au panier`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ajouter</span>
          </button>
        </div>
      </div>
    </article>
  );
}
