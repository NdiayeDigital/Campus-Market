/**
 * Endpoint serverless Vercel : /api/event-share
 * Sert les balises Open Graph / Twitter Card dynamiques pour les liens d'événements partagés
 * (WhatsApp, Facebook, Telegram, X...) afin d'afficher l'affiche/photo de l'événement
 * au lieu du logo générique de Campus Market, puis redirige les visiteurs vers la SPA.
 */

import { createClient } from '@supabase/supabase-js';
import { getSupabaseEnv } from './_lib/supabase-auth.js';

const DEFAULT_OG_IMAGE = 'https://campusmarket-uidt.com/assets/logo-512x512.png';
const SITE_ORIGIN = 'https://campusmarket-uidt.com';

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatEventSummary(event) {
    if (!event) {
        return "Découvrez les événements étudiants organisés par les amicales de l'UIDT Thiès sur Campus Market.";
    }
    const parts = [];
    if (event.starts_at) {
        try {
            const formatted = new Intl.DateTimeFormat('fr-FR', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
            }).format(new Date(event.starts_at));
            parts.push(`📅 ${formatted}`);
        } catch {}
    }
    if (event.location) {
        parts.push(`📍 ${event.location}`);
    }
    const orgName = event.partner?.name || event.organizer_name;
    if (orgName) {
        parts.push(`🎓 ${orgName}`);
    }
    const priceNum = Number(event.price_fcfa) || 0;
    if (priceNum > 0) {
        parts.push(`🎟️ ${priceNum.toLocaleString('fr-FR')} FCFA`);
    }
    if (event.description) {
        parts.push(String(event.description).trim().slice(0, 120));
    }
    return parts.join(' · ') || "Événement étudiant sur Campus Market UIDT.";
}

export default async function handler(req, res) {
    const rawId = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id;
    const cleanId = String(rawId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');

    let event = null;
    if (cleanId) {
        try {
            const { supabaseUrl, anonKey } = getSupabaseEnv();
            const supabase = createClient(supabaseUrl, anonKey);
            const { data } = await supabase
                .from('campus_events')
                .select('id, title, description, location, starts_at, price_fcfa, banner_url, organizer_name, partner:partners(name, logo_url)')
                .eq('id', cleanId)
                .eq('status', 'approved')
                .maybeSingle();
            if (data) {
                event = data;
            }
        } catch (err) {
            console.warn('[event-share] Erreur lecture événement:', err?.message || err);
        }
    }

    const title = event?.title
        ? `${event.title} — Campus Market UIDT`
        : 'Événements Campus — Campus Market UIDT';
    const description = formatEventSummary(event);
    const image = event?.banner_url || event?.partner?.logo_url || DEFAULT_OG_IMAGE;
    const canonicalUrl = cleanId
        ? `${SITE_ORIGIN}/evenement/${encodeURIComponent(cleanId)}`
        : `${SITE_ORIGIN}/#evenements`;
    const redirectPath = cleanId
        ? `/#evenements?id=${encodeURIComponent(cleanId)}`
        : '/#evenements';

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

    return res.status(200).send(`<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Campus Market UIDT" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:secure_url" content="${escapeHtml(image)}" />
    <meta property="og:image:alt" content="${escapeHtml(event?.title || 'Campus Market UIDT')}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <meta http-equiv="refresh" content="0;url=${escapeHtml(redirectPath)}" />
</head>
<body>
    <p>Redirection vers l'événement... <a href="${escapeHtml(redirectPath)}">Cliquez ici</a></p>
    <script>window.location.replace(${JSON.stringify(redirectPath)});</script>
</body>
</html>`);
}
