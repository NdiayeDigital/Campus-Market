import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  fetchActiveProducts,
  fetchProductById,
  fetchSellerProducts,
  getCategoryLabel,
  isProductUnavailable,
} from '@/services/catalog-service';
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

  const [sellerItems, allItems] = await Promise.all([
    product.seller_id
      ? (fetchSellerProducts(product.seller_id).catch(() => []) as Promise<ProductItem[]>)
      : Promise.resolve([] as ProductItem[]),
    fetchActiveProducts({ category: 'all' }).catch(() => []) as Promise<ProductItem[]>,
  ]);

  const sortAvailFirst = (items: ProductItem[]) => [
    ...items.filter((p) => !isProductUnavailable(p)),
    ...items.filter((p) => isProductUnavailable(p)),
  ];

  const sameSeller = sortAvailFirst(
    (Array.isArray(sellerItems) ? sellerItems : []).filter((item) => item.id !== product.id),
  ).slice(0, 4);
  const sameSellerIds = new Set(sameSeller.map((item) => item.id));
  const targetCat = getCategoryLabel(product.category || '').toLowerCase();

  const similarProducts = sortAvailFirst(
    (Array.isArray(allItems) ? allItems : []).filter(
      (item) =>
        item.id !== product.id &&
        !sameSellerIds.has(item.id) &&
        getCategoryLabel(item.category || '').toLowerCase() === targetCat,
    ),
  ).slice(0, 4);

  return (
    <ProductDetailClient
      product={product}
      sameSeller={sameSeller}
      similarProducts={similarProducts}
    />
  );
}
