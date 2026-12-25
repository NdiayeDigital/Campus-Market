'use client';

import Link from 'next/link';
import { ArrowLeft, Heart, ShoppingCart, Store } from 'lucide-react';
import { useApp, type ProductItem } from '@/context/AppContext';
import { isProductUnavailable } from '@/services/catalog-service';

export function ProductDetailClient({ product }: { product: ProductItem }) {
  const { cart, favorites, setCartOpen } = useApp();
  const unavailable = isProductUnavailable(product);
  const fav = favorites.isFavorite(product.id);

  const imageUrl =
    product.image_url ||
    (Array.isArray(product.images) && product.images[0]) ||
    '/assets/placeholder.webp';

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
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 space-y-5">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour au catalogue</span>
      </Link>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-card overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <div className="aspect-square bg-slate-100 relative">
          <img
            src={imageUrl}
            alt={product.title}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={() => favorites.toggleFavorite(product.id)}
            aria-label="Favori"
            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 shadow-sm flex items-center justify-center text-slate-600 hover:text-rose-500"
          >
            <Heart className={`w-5 h-5 ${fav ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
        </div>

        <div className="p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            {product.category && (
              <span className="inline-block px-2.5 py-1 rounded-full bg-primary-light text-primary text-[11px] font-semibold uppercase">
                {product.category}
              </span>
            )}
            <h1 className="font-heading font-extrabold text-2xl text-slate-900">
              {product.title}
            </h1>
            <p className="font-heading font-extrabold text-2xl text-primary">
              {Number(product.price || 0).toLocaleString('fr-FR')} FCFA
            </p>
            {product.description && (
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            )}

            {product.seller_id && (
              <Link
                href={`/shop/${product.seller_id}`}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700 hover:border-primary/40 hover:text-primary"
              >
                <Store className="w-4 h-4 text-primary" />
                <span>Voir la boutique : {sellerName}</span>
              </Link>
            )}
          </div>

          <button
            type="button"
            disabled={unavailable}
            onClick={handleAddAndOpen}
            className="w-full py-3.5 px-5 rounded-xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-primary-hover disabled:opacity-50"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{unavailable ? 'Produit indisponible' : 'Ajouter au panier'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
