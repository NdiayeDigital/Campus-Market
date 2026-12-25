import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchProductById } from '@/services/catalog-service';
import { ProductDetailClient } from '@/components/catalog/ProductDetailClient';
import type { ProductItem } from '@/context/AppContext';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = (await fetchProductById(id).catch(() => null)) as ProductItem | null;
  if (!product) {
    return { title: 'Produit introuvable' };
  }

  const price = Number(product.price || 0).toLocaleString('fr-FR');
  const image = product.image_url || '/assets/logo-512x512.png';

  return {
    title: `${product.title} — ${price} FCFA`,
    description:
      product.description?.slice(0, 150) ||
      `Commandez ${product.title} à ${price} FCFA sur Campus Market UIDT Thiès.`,
    openGraph: {
      title: `${product.title} — ${price} FCFA`,
      description:
        product.description?.slice(0, 150) ||
        `Disponible sur Campus Market UIDT Thiès (${price} FCFA).`,
      images: [{ url: image }],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = (await fetchProductById(id).catch(() => null)) as ProductItem | null;

  if (!product) {
    notFound();
  }

  return <ProductDetailClient product={product} />;
}
