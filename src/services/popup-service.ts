import { supabase } from '@/services/supabase';

export type PopupAudience = 'all' | 'authenticated' | 'sellers' | 'buyers';
export type PopupArtworkVariant = 'poster-fan' | 'image';

export interface PromoPopup {
  id: string;
  slug: string;
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  cta_label: string;
  cta_url: string;
  secondary_label: string;
  image_url: string;
  artwork_variant: PopupArtworkVariant;
  audience: PopupAudience;
  is_active: boolean;
  priority: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at?: string;
}

export const DEFAULT_PROMO_POPUPS: PromoPopup[] = [
  {
    id: 'default-poster-studio-v1',
    slug: 'poster-studio-v1',
    eyebrow: 'NOUVEAU SUR CAMPUS MARKET',
    title: 'Tes produits, en affiches',
    description:
      'Publie un article ou ouvre ta boutique : son affiche WhatsApp + QR code est prête en un tap.',
    bullets: [
      '6 thèmes créés pour l’UIDT',
      'Prêt pour ton statut WhatsApp (9:16)',
      'QR code direct vers ta fiche produit',
    ],
    cta_label: 'Créer une affiche',
    cta_url: '/seller',
    secondary_label: 'Plus tard',
    image_url: '',
    artwork_variant: 'poster-fan',
    audience: 'all',
    is_active: true,
    priority: 100,
    starts_at: null,
    ends_at: null,
  },
];

export function sanitizePopupUrl(raw?: string | null): string {
  const clean = String(raw || '/').trim();
  if (!clean) return '/';
  if (clean.startsWith('/') && !clean.startsWith('//')) return clean;
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    // URL invalide → repli '/'
  }
  return '/';
}

function normalizePopupRow(row: Record<string, unknown>): PromoPopup {
  const rawBullets = row.bullets;
  const bullets = Array.isArray(rawBullets)
    ? rawBullets.map((b) => String(b || '').trim()).filter(Boolean).slice(0, 5)
    : [];

  return {
    id: String(row.id || ''),
    slug: String(row.slug || row.id || 'popup'),
    eyebrow: String(row.eyebrow || 'NOUVEAU SUR CAMPUS MARKET'),
    title: String(row.title || 'Nouveauté Campus Market'),
    description: String(row.description || ''),
    bullets,
    cta_label: String(row.cta_label || 'Découvrir'),
    cta_url: sanitizePopupUrl(row.cta_url as string | undefined),
    secondary_label: String(row.secondary_label || 'Plus tard'),
    image_url: String(row.image_url || ''),
    artwork_variant: row.artwork_variant === 'image' || row.image_url ? 'image' : 'poster-fan',
    audience: (['all', 'authenticated', 'sellers', 'buyers'].includes(String(row.audience))
      ? String(row.audience)
      : 'all') as PopupAudience,
    is_active: row.is_active !== false,
    priority: Number(row.priority ?? 10) || 0,
    starts_at: row.starts_at ? String(row.starts_at) : null,
    ends_at: row.ends_at ? String(row.ends_at) : null,
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

/**
 * Récupère les pop-ups actives depuis Supabase (`promo_popups`).
 * Repli transparent sur `DEFAULT_PROMO_POPUPS` si la table n'est pas encore migrée.
 */
export async function fetchActivePromoPopups(): Promise<{
  popups: PromoPopup[];
  source: 'database' | 'fallback';
}> {
  try {
    const { data, error } = await supabase
      .from('promo_popups')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      return { popups: DEFAULT_PROMO_POPUPS, source: 'fallback' };
    }

    const now = Date.now();
    const valid = (Array.isArray(data) ? data : [])
      .map((r) => normalizePopupRow(r as Record<string, unknown>))
      .filter((p) => {
        if (p.starts_at && new Date(p.starts_at).getTime() > now) return false;
        if (p.ends_at && new Date(p.ends_at).getTime() < now) return false;
        return true;
      });

    return { popups: valid, source: 'database' };
  } catch {
    return { popups: DEFAULT_PROMO_POPUPS, source: 'fallback' };
  }
}

export async function fetchAllPromoPopupsAdmin(): Promise<{
  popups: PromoPopup[];
  error: string | null;
}> {
  try {
    const { data, error } = await supabase
      .from('promo_popups')
      .select('*')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      return {
        popups: [],
        error:
          "Table promo_popups absente ou inaccessible. Exécutez database/migration_promo_popups_v1.sql dans Supabase SQL Editor.",
      };
    }

    return {
      popups: (Array.isArray(data) ? data : []).map((r) =>
        normalizePopupRow(r as Record<string, unknown>),
      ),
      error: null,
    };
  } catch (err) {
    return {
      popups: [],
      error: err instanceof Error ? err.message : 'Erreur lecture promo_popups.',
    };
  }
}

export async function savePromoPopupAdmin(
  input: Partial<PromoPopup> & { title: string },
): Promise<PromoPopup> {
  const title = input.title.trim();
  if (!title) throw new Error('Le titre de la pop-up est obligatoire.');

  const slugBase = (input.slug || title)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  const payload = {
    slug: input.id ? input.slug || slugBase : `${slugBase || 'popup'}-${Date.now().toString(36).slice(-4)}`,
    eyebrow: (input.eyebrow || 'NOUVEAU SUR CAMPUS MARKET').trim(),
    title,
    description: (input.description || '').trim(),
    bullets: (input.bullets || []).map((b) => b.trim()).filter(Boolean).slice(0, 5),
    cta_label: (input.cta_label || 'Découvrir').trim(),
    cta_url: sanitizePopupUrl(input.cta_url),
    secondary_label: (input.secondary_label || 'Plus tard').trim(),
    image_url: (input.image_url || '').trim(),
    artwork_variant: input.image_url?.trim() ? 'image' : input.artwork_variant || 'poster-fan',
    audience: input.audience || 'all',
    is_active: input.is_active !== false,
    priority: Number.isFinite(Number(input.priority)) ? Number(input.priority) : 10,
    starts_at: input.starts_at ? new Date(input.starts_at).toISOString() : null,
    ends_at: input.ends_at ? new Date(input.ends_at).toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('promo_popups')
      .update(payload)
      .eq('id', input.id)
      .select()
      .single();
    if (error) throw new Error(`Échec mise à jour pop-up : ${error.message}`);
    return normalizePopupRow(data as Record<string, unknown>);
  }

  const { data, error } = await supabase
    .from('promo_popups')
    .insert([payload])
    .select()
    .single();
  if (error) throw new Error(`Échec création pop-up : ${error.message}`);
  return normalizePopupRow(data as Record<string, unknown>);
}

export async function togglePromoPopupAdmin(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase
    .from('promo_popups')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(`Échec mise à jour statut pop-up : ${error.message}`);
}

export async function deletePromoPopupAdmin(id: string): Promise<void> {
  const { error } = await supabase.from('promo_popups').delete().eq('id', id);
  if (error) throw new Error(`Échec suppression pop-up : ${error.message}`);
}
