'use client';

import Link from 'next/link';
import { Heart, ShoppingCart, Store } from 'lucide-react';
import { useApp, type ProductItem } from '@/context/AppContext';
import { isProductUnavailable } from '@/services/catalog-service';

interface ProductCardProps {
  product: ProductItem;
}

export function ProductCard({ product }: ProductCardProps) {
  const { cart, favorites, setSelectedProduct } = useApp();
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

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (unavailable) return;
    cart.addItem(product, 1);
  };

  const handleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    favorites.toggleFavorite(product.id);
  };

  return (
    <article className="group bg-white rounded-2xl border border-slate-100 shadow-card hover:shadow-card-hover transition-all overflow-hidden flex flex-col">
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <Link href={`/product/${product.id}`} onClick={() => setSelectedProduct(product)}>
          <img
            src={imageUrl}
            alt={product.title}
            loading="lazy"
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
              unavailable ? 'opacity-55 grayscale' : ''
            }`}
          />
        </Link>

        <button
          type="button"
          onClick={handleFav}
          aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm shadow-sm flex items-center justify-center text-slate-600 hover:text-rose-500 transition-colors"
        >
          <Heart className={`w-4 h-4 ${fav ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>

        {unavailable && (
          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/80 text-white text-[10px] font-semibold">
            Indisponible
          </span>
        )}
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between gap-2">
        <div>
          <Link
            href={`/product/${product.id}`}
            className="font-heading font-semibold text-sm text-slate-900 line-clamp-2 hover:text-primary transition-colors"
          >
            {product.title}
          </Link>

          {product.seller_id ? (
            <Link
              href={`/shop/${product.seller_id}`}
              className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-primary truncate max-w-full"
            >
              <Store className="w-3 h-3 shrink-0" />
              <span className="truncate">{sellerName}</span>
            </Link>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500 truncate">{sellerName}</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="font-heading font-bold text-sm text-primary">
            {Number(product.price || 0).toLocaleString('fr-FR')} FCFA
          </span>

          <button
            type="button"
            disabled={unavailable}
            onClick={handleAdd}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Ajouter</span>
          </button>
        </div>
      </div>
    </article>
  );
}
