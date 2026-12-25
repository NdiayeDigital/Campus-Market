import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, MapPin, Store } from 'lucide-react';
import { fetchSellerProfile, fetchSellerProducts } from '@/services/catalog-service';
import { ProductCard } from '@/components/catalog/ProductCard';
import type { ProductItem } from '@/context/AppContext';

interface SellerProfile {
  id: string;
  shop_name?: string;
  prenom?: string;
  nom?: string;
  avatar_url?: string | null;
  pavillon?: string | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const seller = (await fetchSellerProfile(id).catch(() => null)) as SellerProfile | null;
  if (!seller) return { title: 'Boutique introuvable' };

  const name =
    seller.shop_name || [seller.prenom, seller.nom].filter(Boolean).join(' ') || 'Boutique UIDT';

  return {
    title: `${name} — Boutique UIDT`,
    description: `Découvrez les articles de ${name} sur Campus Market UIDT Thiès.`,
    openGraph: {
      title: `${name} — Campus Market UIDT`,
      images: [{ url: seller.avatar_url || '/assets/logo-512x512.png' }],
    },
  };
}

export default async function ShopPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [rawSeller, products] = await Promise.all([
    fetchSellerProfile(id).catch(() => null),
    fetchSellerProducts(id).catch(() => []),
  ]);
  const seller = rawSeller as SellerProfile | null;

  if (!seller) {
    notFound();
  }

  const name =
    seller.shop_name || [seller.prenom, seller.nom].filter(Boolean).join(' ') || 'Boutique UIDT';
  const list = (Array.isArray(products) ? products : []) as ProductItem[];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour au catalogue</span>
      </Link>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-card p-5 sm:p-7 flex items-center gap-4">
        <img
          src={seller.avatar_url || '/assets/logo.webp'}
          alt={name}
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
        />
        <div>
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-primary" />
            <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-slate-900">
              {name}
            </h1>
          </div>
          {seller.pavillon && (
            <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{seller.pavillon}</span>
            </p>
          )}
          <p className="mt-1 text-xs font-semibold text-primary">
            {list.length} article{list.length > 1 ? 's' : ''} en ligne
          </p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center text-sm text-slate-500">
          Cette boutique n’a pas encore publié d’articles actifs.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {list.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
