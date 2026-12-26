import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchSellerProfile, fetchSellerProducts } from '@/services/catalog-service';
import { fetchSellerReviews } from '@/services/review-service';
import {
  ShopShowcaseClient,
  type ShopReview,
  type ShopSellerProfile,
} from '@/components/catalog/ShopShowcaseClient';
import type { ProductItem } from '@/context/AppContext';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const seller = (await fetchSellerProfile(id).catch(() => null)) as ShopSellerProfile | null;
  if (!seller) return { title: 'Boutique introuvable' };

  const name =
    seller.shop_name || [seller.prenom, seller.nom].filter(Boolean).join(' ') || 'Boutique UIDT';

  return {
    title: `${name} — Boutique UIDT`,
    description: `Découvrez les articles et avis clients de ${name} sur Campus Market UIDT Thiès.`,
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
  const [rawSeller, rawProducts, rawReviews] = await Promise.all([
    fetchSellerProfile(id).catch(() => null),
    fetchSellerProducts(id).catch(() => []),
    fetchSellerReviews(id).catch(() => []),
  ]);
  const seller = rawSeller as ShopSellerProfile | null;

  if (!seller) {
    notFound();
  }

  const products = (Array.isArray(rawProducts) ? rawProducts : []) as ProductItem[];
  const reviews = (Array.isArray(rawReviews) ? rawReviews : []) as ShopReview[];

  return (
    <ShopShowcaseClient
      seller={seller}
      products={products}
      initialReviews={reviews}
    />
  );
}
