'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Download,
  Loader2,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { getCategoryLabel } from '@/services/catalog-service';
import { getFallbackStorageUrl, resolveMediaUrl } from '@/utils/image-compressor';

export interface PosterProductData {
  id: string;
  title: string;
  price: number;
  old_price?: number | null;
  category?: string;
  image_url?: string | null;
  images?: string[] | null;
  seller_name?: string;
  shop_name?: string;
  pavillon?: string | null;
}

interface PosterGeneratorModalProps {
  open: boolean;
  product: PosterProductData | null;
  onClose: () => void;
}

type PosterFormat = 'status' | 'print';
type PosterTemplateId = 'magazine' | 'wax' | 'street' | 'gourmet' | 'minimal' | 'flash';

interface PosterTemplateMeta {
  id: PosterTemplateId;
  name: string;
  hint: string;
  swatch: string;
}

const POSTER_TEMPLATES: PosterTemplateMeta[] = [
  {
    id: 'magazine',
    name: 'Magazine',
    hint: 'Mode & beauté',
    swatch: 'linear-gradient(135deg, #0C0A09 45%, #D97706 100%)',
  },
  {
    id: 'wax',
    name: 'Teranga Wax',
    hint: 'Artisanal & local',
    swatch: 'linear-gradient(135deg, #1E1B4B 30%, #F59E0B 65%, #10B981 100%)',
  },
  {
    id: 'street',
    name: 'Street Drop',
    hint: 'Tech & sneakers',
    swatch: 'linear-gradient(135deg, #0A0A0A 55%, #A3E635 100%)',
  },
  {
    id: 'gourmet',
    name: 'Gourmet',
    hint: 'Plats & boissons',
    swatch: 'linear-gradient(135deg, #431407 40%, #F59E0B 100%)',
  },
  {
    id: 'minimal',
    name: 'Épure Studio',
    hint: 'Chic & sobre',
    swatch: 'linear-gradient(135deg, #FFFFFF 50%, #CBD5E1 100%)',
  },
  {
    id: 'flash',
    name: 'Flash Promo',
    hint: 'Bons plans',
    swatch: 'linear-gradient(135deg, #991B1B 45%, #FACC15 100%)',
  },
];

const QUICK_TAGLINES = ['', 'Livraison rapide', 'Stock limité', 'Nouveau', 'Prix campus'];

interface RenderCtx {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  isStatus: boolean;
  product: PosterProductData;
  shopLabel: string;
  categoryLabel: string;
  priceText: string;
  oldPriceText: string | null;
  discountPct: number;
  tagline: string;
  img: HTMLImageElement | null;
  qrImg: HTMLImageElement | null;
  logoImg: HTMLImageElement | null;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  fallbackBg = '#E2E8F0',
  fallbackTextColor = '#64748B',
) {
  if (!img) {
    ctx.fillStyle = fallbackBg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fallbackTextColor;
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Campus Market UIDT', x + w / 2, y + h / 2);
    ctx.textAlign = 'left';
    return;
  }
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let dw = w;
  let dh = h;
  let dx = x;
  let dy = y;
  if (imgRatio > boxRatio) {
    dw = h * imgRatio;
    dx = x - (dw - w) / 2;
  } else {
    dh = w / imgRatio;
    dy = y - (dh - h) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const candidate = cur ? `${cur} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= maxW) {
      cur = candidate;
    } else {
      if (cur) lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let last = rest;
        while (ctx.measureText(last).width > maxW && last.length > 3) {
          last = `${last.slice(0, -2)}…`;
        }
        lines.push(last);
        return lines;
      }
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function drawQrStrip(
  rc: RenderCtx,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: {
    bg: string;
    border?: string;
    titleColor: string;
    subColor: string;
    accentColor: string;
    radius?: number;
  },
) {
  const { ctx, qrImg } = rc;
  const r = opts.radius ?? 28;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = opts.bg;
  ctx.fill();
  if (opts.border) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = opts.border;
    ctx.stroke();
  }

  const qrSize = h - 36;
  const qx = x + 18;
  const qy = y + 18;
  roundRect(ctx, qx, qy, qrSize, qrSize, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  if (qrImg) {
    ctx.drawImage(qrImg, qx + 8, qy + 8, qrSize - 16, qrSize - 16);
  }

  const tx = qx + qrSize + 28;
  const maxTw = x + w - tx - 22;
  ctx.textBaseline = 'top';
  ctx.fillStyle = opts.titleColor;
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Scanne pour commander', tx, y + Math.round(h * 0.2));

  ctx.fillStyle = opts.subColor;
  ctx.font = '500 22px "Inter", system-ui, sans-serif';
  const lines = wrapLines(ctx, 'Livraison au pavillon · Wave, OM ou Espèces', maxTw, 2);
  let ly = y + Math.round(h * 0.44);
  lines.forEach((l) => {
    ctx.fillText(l, tx, ly);
    ly += 28;
  });

  ctx.fillStyle = opts.accentColor;
  ctx.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('campusmarket-uidt.com', tx, y + h - 42);

  // Vrai logo Campus Market en signature dans le pied de page QR
  if (rc.logoImg && rc.logoImg.width > 0 && rc.logoImg.height > 0) {
    const logoH = 38;
    const logoW = Math.min(130, (rc.logoImg.width / rc.logoImg.height) * logoH);
    const pillW = logoW + 20;
    const pillH = logoH + 14;
    const px = x + w - pillW - 18;
    const py = y + h - pillH - 18;
    roundRect(ctx, px, py, pillW, pillH, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(15,23,42,0.12)';
    ctx.stroke();
    ctx.drawImage(rc.logoImg, px + 10, py + 7, logoW, logoH);
  }
}

/**
 * Pose une signature discrète avec le vrai logo Campus Market dans le coin inférieur droit de la photo.
 */
function drawPhotoLogoWatermark(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  rightX: number,
  bottomY: number,
  logoH = 34,
) {
  if (!logoImg || logoImg.width <= 0 || logoImg.height <= 0) return;
  const logoW = Math.min(128, (logoImg.width / logoImg.height) * logoH);
  const pillW = logoW + 22;
  const pillH = logoH + 14;
  const x = rightX - pillW;
  const y = bottomY - pillH;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 12;
  roundRect(ctx, x, y, pillW, pillH, pillH / 2);
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.drawImage(logoImg, x + 11, y + 7, logoW, logoH);
  ctx.restore();
}

// ============================================================================
// 1. MAGAZINE LUXE — Pleine photo éditoriale + cadre or fin
// ============================================================================
function renderMagazine(rc: RenderCtx) {
  const { ctx, W, H, isStatus, img, shopLabel, categoryLabel, priceText, oldPriceText, discountPct, tagline, product } = rc;
  const pad = 64;

  // Fond noir chaud
  ctx.fillStyle = '#0C0A09';
  ctx.fillRect(0, 0, W, H);

  // Grande photo pleine largeur en haut (62% de la hauteur)
  const photoH = Math.round(H * (isStatus ? 0.62 : 0.56));
  ctx.save();
  drawCoverImage(ctx, img, 0, 0, W, photoH, '#1C1917', '#A8A29E');
  ctx.restore();

  // Fondu cinématique en bas et en haut de la photo
  const topFade = ctx.createLinearGradient(0, 0, 0, 300);
  topFade.addColorStop(0, 'rgba(12,10,9,0.88)');
  topFade.addColorStop(0.55, 'rgba(12,10,9,0.45)');
  topFade.addColorStop(1, 'rgba(12,10,9,0)');
  ctx.fillStyle = topFade;
  ctx.fillRect(0, 0, W, 300);

  const botFade = ctx.createLinearGradient(0, photoH - 360, 0, photoH + 20);
  botFade.addColorStop(0, 'rgba(12,10,9,0)');
  botFade.addColorStop(1, '#0C0A09');
  ctx.fillStyle = botFade;
  ctx.fillRect(0, photoH - 360, W, 380);

  // Fin cadre or champagne
  ctx.strokeStyle = 'rgba(217,164,65,0.5)';
  ctx.lineWidth = 3;
  roundRect(ctx, 28, 28, W - 56, H - 56, 32);
  ctx.stroke();

  // En-tête éditorial
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#F5D08A';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CAMPUS MARKET · UIDT THIÈS', pad, 62);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(shopLabel.slice(0, 26), pad, 96);

  if (discountPct > 0 || tagline) {
    const pillTxt = discountPct > 0 ? `-${discountPct}%` : tagline.toUpperCase();
    ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
    const pw = ctx.measureText(pillTxt).width + 44;
    roundRect(ctx, W - pad - pw, 62, pw, 54, 27);
    ctx.fillStyle = discountPct > 0 ? '#BE123C' : 'rgba(245,208,138,0.95)';
    ctx.fill();
    ctx.fillStyle = discountPct > 0 ? '#FFFFFF' : '#0C0A09';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillTxt, W - pad - pw + 22, 89);
  }

  // Bloc texte bas
  let y = photoH - (isStatus ? 75 : 55);
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#F5D08A';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    tagline ? `${categoryLabel.toUpperCase()}  ·  ${tagline.toUpperCase()}` : categoryLabel.toUpperCase(),
    pad,
    y,
  );
  y += 42;

  ctx.fillStyle = '#FAFAF9';
  const tSize = isStatus ? 68 : 52;
  ctx.font = `700 ${tSize}px Georgia, "Times New Roman", serif`;
  const lines = wrapLines(ctx, product.title, W - pad * 2, 2);
  lines.forEach((l) => {
    ctx.fillText(l, pad, y);
    y += tSize * 1.12;
  });

  // Ligne or + Prix
  y += 22;
  ctx.fillStyle = 'rgba(245,208,138,0.45)';
  ctx.fillRect(pad, y, 120, 3);
  y += 24;

  ctx.fillStyle = '#F5D08A';
  ctx.font = '800 62px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(priceText, pad, y);
  if (oldPriceText) {
    const pw = ctx.measureText(priceText).width;
    ctx.font = '500 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#A8A29E';
    const ox = pad + pw + 28;
    const ow = ctx.measureText(oldPriceText).width;
    ctx.fillText(oldPriceText, ox, y + 18);
    ctx.strokeStyle = '#A8A29E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox - 4, y + 36);
    ctx.lineTo(ox + ow + 4, y + 36);
    ctx.stroke();
  }

  // QR strip
  const fH = isStatus ? 210 : 185;
  drawQrStrip(rc, pad, H - fH - 58, W - pad * 2, fH, {
    bg: 'rgba(255,255,255,0.07)',
    border: 'rgba(245,208,138,0.35)',
    titleColor: '#FAFAF9',
    subColor: '#D6D3D1',
    accentColor: '#F5D08A',
    radius: 26,
  });
}

// ============================================================================
// 2. TERANGA WAX — Motifs Kente/Wax + Polaroid incliné + sticker prix
// ============================================================================
function renderWax(rc: RenderCtx) {
  const { ctx, W, H, isStatus, img, shopLabel, categoryLabel, priceText, oldPriceText, discountPct, tagline, product } = rc;
  const pad = 64;

  // Fond indigo profond
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1E1B4B');
  bg.addColorStop(1, '#312E81');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Bordures géométriques Wax haut & bas
  const bandH = 38;
  const tileW = W / 12;
  const waxColors = ['#F59E0B', '#10B981', '#E11D48', '#FDE047'];
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = waxColors[i % waxColors.length];
    ctx.fillRect(i * tileW, 0, tileW + 1, bandH);
    ctx.fillStyle = waxColors[(i + 2) % waxColors.length];
    ctx.beginPath();
    ctx.moveTo(i * tileW, bandH);
    ctx.lineTo(i * tileW + tileW / 2, 0);
    ctx.lineTo((i + 1) * tileW, bandH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = waxColors[(i + 1) % waxColors.length];
    ctx.fillRect(i * tileW, H - bandH, tileW + 1, bandH);
    ctx.fillStyle = waxColors[(i + 3) % waxColors.length];
    ctx.beginPath();
    ctx.moveTo(i * tileW, H - bandH);
    ctx.lineTo(i * tileW + tileW / 2, H);
    ctx.lineTo((i + 1) * tileW, H - bandH);
    ctx.closePath();
    ctx.fill();
  }

  // En-tête
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FDE68A';
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(shopLabel.toUpperCase().slice(0, 28), W / 2, isStatus ? 82 : 64);
  if (product.pavillon) {
    ctx.fillStyle = '#C7D2FE';
    ctx.font = '600 23px "Inter", system-ui, sans-serif';
    ctx.fillText(`${product.pavillon} · UIDT Thiès`, W / 2, isStatus ? 120 : 100);
  }
  ctx.textAlign = 'left';

  // Cadre Polaroid blanc légèrement incliné
  const polaroidW = isStatus ? 760 : 540;
  const polaroidH = isStatus ? 860 : 590;
  const cx = W / 2;
  const cy = isStatus ? 615 : 445;

  // Carte décorative dorée derrière le Polaroid
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.06);
  roundRect(ctx, -polaroidW / 2, -polaroidH / 2, polaroidW, polaroidH, 24);
  ctx.fillStyle = '#F59E0B';
  ctx.fill();
  ctx.restore();

  // Polaroid principal incliné à gauche
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.035);
  ctx.shadowColor = 'rgba(0,0,0,0.38)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, -polaroidW / 2, -polaroidH / 2, polaroidW, polaroidH, 22);
  ctx.fillStyle = '#FFFDF7';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.035);
  const innerPad = 28;
  const imgBoxH = polaroidH - 120;
  roundRect(ctx, -polaroidW / 2 + innerPad, -polaroidH / 2 + innerPad, polaroidW - innerPad * 2, imgBoxH, 12);
  ctx.clip();
  drawCoverImage(ctx, img, -polaroidW / 2 + innerPad, -polaroidH / 2 + innerPad, polaroidW - innerPad * 2, imgBoxH);
  ctx.restore();

  // Légende sous la photo Polaroid (calée à gauche pour laisser place au sticker prix)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.035);
  ctx.fillStyle = '#1E1B4B';
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText((tagline || categoryLabel).slice(0, 20), -polaroidW / 2 + 30, polaroidH / 2 - 46);
  ctx.restore();

  // Sticker prix incliné en bas à droite du Polaroid (sans chevaucher la légende)
  ctx.save();
  ctx.translate(cx + polaroidW * 0.34, cy + polaroidH * (isStatus ? 0.30 : 0.24));
  ctx.rotate(0.08);
  ctx.font = '900 46px "Plus Jakarta Sans", system-ui, sans-serif';
  const sw = ctx.measureText(priceText).width + 64;
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 24;
  roundRect(ctx, -sw / 2, -46, sw, 92, 46);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#1E1B4B';
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#1E1B4B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(priceText, 0, 2);
  ctx.restore();

  // Badge promo éventuel
  if (discountPct > 0) {
    ctx.save();
    ctx.translate(cx - polaroidW * 0.36, cy - polaroidH * 0.36);
    ctx.rotate(-0.14);
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fillStyle = '#E11D48';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFFDF7';
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 40px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`-${discountPct}%`, 0, 2);
    ctx.restore();
  }

  // Titre centré sous le Polaroid
  let y = isStatus ? 1140 : 810;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  const tSize = isStatus ? 56 : 44;
  ctx.font = `800 ${tSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const lines = wrapLines(ctx, product.title, W - pad * 2, 2);
  lines.forEach((l) => {
    ctx.fillText(l, W / 2, y);
    y += tSize * 1.15;
  });
  if (oldPriceText) {
    ctx.fillStyle = '#C7D2FE';
    ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Au lieu de ${oldPriceText}`, W / 2, y + 8);
  }
  ctx.textAlign = 'left';

  // Footer QR clair
  const fH = isStatus ? 225 : 190;
  drawQrStrip(rc, pad, H - fH - 82, W - pad * 2, fH, {
    bg: '#FFFFFF',
    titleColor: '#1E1B4B',
    subColor: '#475569',
    accentColor: '#059669',
    radius: 30,
  });
}

// ============================================================================
// 3. STREET DROP — Noir charbon + néon lime + offset shadow brutaliste
// ============================================================================
function renderStreet(rc: RenderCtx) {
  const { ctx, W, H, isStatus, img, shopLabel, categoryLabel, priceText, oldPriceText, discountPct, tagline, product } = rc;
  const pad = 64;

  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, W, H);

  // Bande diagonale lime électrique en fond
  ctx.save();
  ctx.fillStyle = '#A3E635';
  ctx.beginPath();
  ctx.moveTo(0, isStatus ? 520 : 340);
  ctx.lineTo(W, isStatus ? 300 : 180);
  ctx.lineTo(W, isStatus ? 460 : 310);
  ctx.lineTo(0, isStatus ? 680 : 470);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Filigrane géant "DROP"
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.font = '900 260px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('DROP', W / 2, isStatus ? 80 : 30);
  ctx.restore();

  // Top bar
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#A3E635';
  ctx.font = '900 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`● ${shopLabel.toUpperCase().slice(0, 22)}`, pad, 60);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E4E4E7';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('UIDT · THIÈS', W - pad, 62);
  ctx.textAlign = 'left';

  // Cadre photo brutaliste avec ombre franche lime
  const photoSize = isStatus ? 840 : 540;
  const px = (W - photoSize) / 2;
  const py = isStatus ? 165 : 130;

  ctx.fillStyle = '#A3E635';
  ctx.fillRect(px + 22, py + 22, photoSize, photoSize);

  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, photoSize, photoSize);
  ctx.clip();
  drawCoverImage(ctx, img, px, py, photoSize, photoSize, '#18181B', '#71717A');
  ctx.restore();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#FFFFFF';
  ctx.strokeRect(px, py, photoSize, photoSize);
  drawPhotoLogoWatermark(ctx, rc.logoImg, px + photoSize - 18, py + photoSize - 18, 30);

  // Badge angulaire en haut à gauche
  if (discountPct > 0 || tagline) {
    const label = (discountPct > 0 ? `PROMO -${discountPct}%` : tagline).toUpperCase();
    ctx.font = '900 28px "Plus Jakarta Sans", system-ui, sans-serif';
    const bw = ctx.measureText(label).width + 44;
    ctx.fillStyle = '#09090B';
    ctx.fillRect(px, py, bw, 62);
    ctx.fillStyle = '#A3E635';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + 22, py + 31);
  }

  // Titre & bloc prix franc
  let y = py + photoSize + (isStatus ? 85 : 64);
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#A3E635';
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`// ${categoryLabel.toUpperCase()}`, pad, y);
  y += 40;

  ctx.fillStyle = '#FFFFFF';
  const tSize = isStatus ? 62 : 48;
  ctx.font = `900 ${tSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const lines = wrapLines(ctx, product.title.toUpperCase(), W - pad * 2, 2);
  lines.forEach((l) => {
    ctx.fillText(l, pad, y);
    y += tSize * 1.1;
  });

  y += 28;
  ctx.font = '900 56px "Plus Jakarta Sans", system-ui, sans-serif';
  const priceW = ctx.measureText(priceText).width + 58;
  ctx.fillStyle = '#A3E635';
  ctx.fillRect(pad, y, priceW, 90);
  ctx.fillStyle = '#09090B';
  ctx.textBaseline = 'middle';
  ctx.fillText(priceText, pad + 29, y + 46);

  if (oldPriceText) {
    ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#71717A';
    const ox = pad + priceW + 26;
    const ow = ctx.measureText(oldPriceText).width;
    ctx.fillText(oldPriceText, ox, y + 46);
    ctx.strokeStyle = '#71717A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ox - 4, y + 46);
    ctx.lineTo(ox + ow + 4, y + 46);
    ctx.stroke();
  }

  // Footer QR tranchant
  const fH = isStatus ? 225 : 185;
  drawQrStrip(rc, pad, H - fH - 64, W - pad * 2, fH, {
    bg: '#18181B',
    border: '#A3E635',
    titleColor: '#FFFFFF',
    subColor: '#A1A1AA',
    accentColor: '#A3E635',
    radius: 12,
  });
}

// ============================================================================
// 4. GOURMET — Ambiance food espresso/crème + arche circulaire façon menu
// ============================================================================
function renderGourmet(rc: RenderCtx) {
  const { ctx, W, H, isStatus, img, shopLabel, categoryLabel, priceText, oldPriceText, discountPct, tagline, product } = rc;
  const pad = 68;

  // Fond crème chaud + header espresso
  ctx.fillStyle = '#FFF7ED';
  ctx.fillRect(0, 0, W, H);

  const heroH = isStatus ? 760 : 500;
  ctx.fillStyle = '#29150E';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, heroH - 120);
  ctx.quadraticCurveTo(W / 2, heroH + 60, 0, heroH - 120);
  ctx.closePath();
  ctx.fill();

  // En-tête centré
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FDBA74';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`CAMPUS MARKET · ${categoryLabel.toUpperCase()}`, W / 2, 58);
  ctx.fillStyle = '#FFF7ED';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText(shopLabel.slice(0, 26), W / 2, 92);

  // Assiette circulaire photo avec double anneau doré
  const r = isStatus ? 350 : 230;
  const cx = W / 2;
  const cy = isStatus ? 565 : 410;

  ctx.beginPath();
  ctx.arc(cx, cy, r + 22, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(245,158,11,0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = 'rgba(41,21,14,0.32)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 8, 0, Math.PI * 2);
  ctx.clip();
  drawCoverImage(ctx, img, cx - r, cy - r, r * 2, r * 2, '#FED7AA', '#9A3412');
  ctx.restore();

  // Badge prix rond terracotta/or
  ctx.save();
  const badgeR = isStatus ? 115 : 88;
  const bx = cx + r * 0.72;
  const by = cy + r * 0.56;
  ctx.beginPath();
  ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = '#C2410C';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#FFF7ED';
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${isStatus ? 34 : 26}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillText(priceText.replace(' FCFA', ''), bx, by - 12);
  ctx.font = `700 ${isStatus ? 24 : 20}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#FED7AA';
  ctx.fillText('FCFA', bx, by + 22);
  ctx.restore();

  // Titre & détails
  let y = cy + r + (isStatus ? 82 : 52);
  ctx.fillStyle = '#C2410C';
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText((tagline || categoryLabel).toUpperCase(), W / 2, y);
  y += 44;

  ctx.fillStyle = '#29150E';
  const tSize = isStatus ? 62 : 48;
  ctx.font = `800 ${tSize}px Georgia, serif`;
  const lines = wrapLines(ctx, product.title, W - pad * 2, 2);
  lines.forEach((l) => {
    ctx.fillText(l, W / 2, y);
    y += tSize * 1.15;
  });

  if (oldPriceText || discountPct > 0) {
    ctx.fillStyle = '#78350F';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    const note = [
      discountPct > 0 ? `Économise -${discountPct}%` : '',
      oldPriceText ? `(au lieu de ${oldPriceText})` : '',
    ]
      .filter(Boolean)
      .join(' ');
    ctx.fillText(note, W / 2, y + 10);
  }
  ctx.textAlign = 'left';

  // Footer QR espresso
  const fH = isStatus ? 225 : 190;
  drawQrStrip(rc, pad, H - fH - 64, W - pad * 2, fH, {
    bg: '#29150E',
    titleColor: '#FFF7ED',
    subColor: '#FED7AA',
    accentColor: '#F59E0B',
    radius: 30,
  });
}

// ============================================================================
// 5. ÉPURE STUDIO — Minimaliste blanc/perle façon affiche Apple
// ============================================================================
function renderMinimal(rc: RenderCtx) {
  const { ctx, W, H, isStatus, img, shopLabel, categoryLabel, priceText, oldPriceText, discountPct, tagline, product } = rc;
  const pad = 74;

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, W, H);

  // Header minimaliste
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(shopLabel.slice(0, 26), pad, 68);
  ctx.fillStyle = '#64748B';
  ctx.font = '500 24px "Inter", system-ui, sans-serif';
  ctx.fillText(product.pavillon ? `${product.pavillon} · UIDT Thiès` : 'Campus Market UIDT', pad, 112);

  ctx.fillStyle = '#1D4ED8';
  ctx.textAlign = 'right';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(categoryLabel.toUpperCase(), W - pad, 76);
  ctx.textAlign = 'left';

  // Grande carte produit blanche flottante
  const cardY = isStatus ? 190 : 170;
  const cardH = isStatus ? 940 : 580;
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.08)';
  ctx.shadowBlur = 45;
  ctx.shadowOffsetY = 20;
  roundRect(ctx, pad, cardY, W - pad * 2, cardH, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, pad + 18, cardY + 18, W - pad * 2 - 36, cardH - 36, 36);
  ctx.clip();
  drawCoverImage(ctx, img, pad + 18, cardY + 18, W - pad * 2 - 36, cardH - 36, '#F1F5F9', '#64748B');
  ctx.restore();
  drawPhotoLogoWatermark(ctx, rc.logoImg, W - pad - 34, cardY + cardH - 34, 30);

  if (discountPct > 0 || tagline) {
    const txt = discountPct > 0 ? `-${discountPct}%` : tagline;
    ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
    const tw = ctx.measureText(txt).width + 44;
    roundRect(ctx, pad + 42, cardY + 42, tw, 56, 28);
    ctx.fillStyle = discountPct > 0 ? '#0F172A' : '#EFF6FF';
    ctx.fill();
    ctx.fillStyle = discountPct > 0 ? '#FFFFFF' : '#1D4ED8';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, pad + 64, cardY + 70);
  }

  // Titre + prix épurés
  let y = cardY + cardH + (isStatus ? 64 : 42);
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#0F172A';
  const tSize = isStatus ? 60 : 48;
  ctx.font = `800 ${tSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const lines = wrapLines(ctx, product.title, W - pad * 2, 2);
  lines.forEach((l) => {
    ctx.fillText(l, pad, y);
    y += tSize * 1.14;
  });

  y += 22;
  ctx.fillStyle = '#1D4ED8';
  ctx.font = '900 60px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(priceText, pad, y);
  if (oldPriceText) {
    const pw = ctx.measureText(priceText).width;
    ctx.font = '600 34px "Inter", system-ui, sans-serif';
    ctx.fillStyle = '#94A3B8';
    const ox = pad + pw + 26;
    const ow = ctx.measureText(oldPriceText).width;
    ctx.fillText(oldPriceText, ox, y + 18);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox - 4, y + 36);
    ctx.lineTo(ox + ow + 4, y + 36);
    ctx.stroke();
  }

  // Ligne fine + Footer QR
  const fH = isStatus ? 220 : 185;
  drawQrStrip(rc, pad, H - fH - 64, W - pad * 2, fH, {
    bg: '#FFFFFF',
    border: '#E2E8F0',
    titleColor: '#0F172A',
    subColor: '#64748B',
    accentColor: '#1D4ED8',
    radius: 30,
  });
}

// ============================================================================
// 6. FLASH PROMO — Rayons soleil rouge/corail + macaron étoile jaune
// ============================================================================
function renderFlash(rc: RenderCtx) {
  const { ctx, W, H, isStatus, img, shopLabel, priceText, oldPriceText, discountPct, tagline, product } = rc;
  const pad = 64;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#991B1B');
  bg.addColorStop(0.55, '#BE123C');
  bg.addColorStop(1, '#4C0519');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Rayons sunburst subtils centrés derrière la photo
  const cx = W / 2;
  const cy = isStatus ? 640 : 450;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(254,240,138,0.09)';
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-90, -1200);
    ctx.lineTo(90, -1200);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Ruban haut
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 0, W, 86);
  ctx.fillStyle = '#4C0519';
  ctx.font = '900 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `${(tagline || 'BON PLAN CAMPUS').toUpperCase()}  •  ${shopLabel.toUpperCase().slice(0, 18)}`,
    W / 2,
    44,
  );
  ctx.textAlign = 'left';

  // Grande photo encadrée blanc
  const pSize = isStatus ? 820 : 530;
  const px = (W - pSize) / 2;
  const py = isStatus ? 165 : 135;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, px, py, pSize, pSize, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, px + 14, py + 14, pSize - 28, pSize - 28, 30);
  ctx.clip();
  drawCoverImage(ctx, img, px + 14, py + 14, pSize - 28, pSize - 28);
  ctx.restore();
  drawPhotoLogoWatermark(ctx, rc.logoImg, px + pSize - 28, py + pSize - 28, 30);

  // Macaron étoile promo en haut à droite
  ctx.save();
  const sx = px + pSize - 42;
  const sy = py + 58;
  ctx.translate(sx, sy);
  ctx.rotate(0.14);
  ctx.beginPath();
  const spikes = 14;
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? 96 : 76;
    const angle = (i * Math.PI) / spikes;
    if (i === 0) ctx.moveTo(Math.cos(angle) * rad, Math.sin(angle) * rad);
    else ctx.lineTo(Math.cos(angle) * rad, Math.sin(angle) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.fillStyle = '#4C0519';
  ctx.font = '900 42px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(discountPct > 0 ? `-${discountPct}%` : 'TOP', 0, 2);
  ctx.restore();

  // Titre & prix impactant centré
  let y = py + pSize + (isStatus ? 56 : 36);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  const tSize = isStatus ? 62 : 48;
  ctx.font = `900 ${tSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const lines = wrapLines(ctx, product.title, W - pad * 2, 2);
  lines.forEach((l) => {
    ctx.fillText(l, W / 2, y);
    y += tSize * 1.12;
  });

  y += 24;
  ctx.font = '900 66px "Plus Jakarta Sans", system-ui, sans-serif';
  const pw = ctx.measureText(priceText).width + 82;
  roundRect(ctx, (W - pw) / 2, y, pw, 106, 53);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.fillStyle = '#4C0519';
  ctx.textBaseline = 'middle';
  ctx.fillText(priceText, W / 2, y + 54);

  if (oldPriceText) {
    ctx.fillStyle = '#FECDD3';
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Ancien prix : ${oldPriceText}`, W / 2, y + 132);
  }
  ctx.textAlign = 'left';

  // Footer QR ticket blanc
  const fH = isStatus ? 225 : 185;
  drawQrStrip(rc, pad, H - fH - 64, W - pad * 2, fH, {
    bg: '#FFFFFF',
    titleColor: '#4C0519',
    subColor: '#64748B',
    accentColor: '#BE123C',
    radius: 30,
  });
}

async function loadImageSafe(url: string): Promise<HTMLImageElement | null> {
  if (!url) return null;

  const tryFetchBlob = async (targetUrl: string): Promise<HTMLImageElement | null> => {
    try {
      const res = await fetch(targetUrl, { mode: 'cors' });
      if (!res.ok) return null;
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const img = await new Promise<HTMLImageElement | null>((resolve) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => resolve(null);
        el.src = objUrl;
      });
      if (!img) URL.revokeObjectURL(objUrl);
      return img;
    } catch {
      return null;
    }
  };

  const resolved = resolveMediaUrl(url);
  const supabaseMirror = getFallbackStorageUrl(resolved);

  if (supabaseMirror && supabaseMirror !== resolved) {
    const fromSupabase = await tryFetchBlob(supabaseMirror);
    if (fromSupabase) return fromSupabase;
  }

  return tryFetchBlob(resolved);
}

export function PosterGeneratorModal({
  open,
  product,
  onClose,
}: PosterGeneratorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [format, setFormat] = useState<PosterFormat>('status');
  const [templateId, setTemplateId] = useState<PosterTemplateId>('magazine');
  const [tagline, setTagline] = useState('Livraison rapide');
  const [rendering, setRendering] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [imageWarn, setImageWarn] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !product) return;
    let cancelled = false;
    const objectUrls: string[] = [];

    const drawPoster = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      setRendering(true);
      setImageWarn(false);
      setShareNote('');

      const W = 1080;
      const H = format === 'status' ? 1920 : 1350;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rawImg =
        product.image_url ||
        (Array.isArray(product.images) && product.images[0]) ||
        '';
      const origin =
        typeof window !== 'undefined' && window.location.origin.includes('campusmarket-uidt')
          ? window.location.origin
          : 'https://campusmarket-uidt.com';
      const productUrl = `${origin}/product/${product.id}`;

      const [loadedImg, qrDataUrl, logoImg] = await Promise.all([
        rawImg ? loadImageSafe(rawImg) : Promise.resolve(null),
        QRCode.toDataURL(productUrl, {
          width: 300,
          margin: 1,
          color: { dark: '#0F172A', light: '#FFFFFF' },
        }),
        new Promise<HTMLImageElement | null>((resolve) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => resolve(null);
          el.src = '/assets/logo.webp';
        }),
      ]);

      if (loadedImg?.src.startsWith('blob:')) objectUrls.push(loadedImg.src);
      if (cancelled) {
        objectUrls.forEach((u) => URL.revokeObjectURL(u));
        return;
      }
      if (rawImg && !loadedImg) setImageWarn(true);

      const qrImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => resolve(null);
        el.src = qrDataUrl;
      });
      if (cancelled) {
        objectUrls.forEach((u) => URL.revokeObjectURL(u));
        return;
      }

      const priceNum = Number(product.price || 0);
      const oldPriceNum = product.old_price ? Number(product.old_price) : 0;
      const hasDiscount = oldPriceNum > priceNum && priceNum > 0;
      const rc: RenderCtx = {
        ctx,
        W,
        H,
        isStatus: format === 'status',
        product,
        shopLabel: product.shop_name || product.seller_name || 'Boutique UIDT',
        categoryLabel: getCategoryLabel(product.category || ''),
        priceText: `${priceNum.toLocaleString('fr-FR').replace(/\u202f/g, ' ')} FCFA`,
        oldPriceText: hasDiscount
          ? `${oldPriceNum.toLocaleString('fr-FR').replace(/\u202f/g, ' ')} F`
          : null,
        discountPct: hasDiscount
          ? Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100)
          : 0,
        tagline: tagline.trim(),
        img: loadedImg,
        qrImg,
        logoImg,
      };

      switch (templateId) {
        case 'wax':
          renderWax(rc);
          break;
        case 'street':
          renderStreet(rc);
          break;
        case 'gourmet':
          renderGourmet(rc);
          break;
        case 'minimal':
          renderMinimal(rc);
          break;
        case 'flash':
          renderFlash(rc);
          break;
        case 'magazine':
        default:
          renderMagazine(rc);
          break;
      }

      objectUrls.forEach((u) => URL.revokeObjectURL(u));
      setRendering(false);
    };

    drawPoster();

    return () => {
      cancelled = true;
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [open, product, format, templateId, tagline]);

  if (!open || !product) return null;

  const slugName = (product.title || 'produit')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const fileName = `campus-market-${slugName}-${templateId}-${format}.png`;

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDownloading(true);
    try {
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2200);
    } finally {
      setDownloading(false);
    }
  };

  const handleShareWhatsApp = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setShareNote('');
    const shareText = `${product.title} — ${Number(product.price || 0).toLocaleString('fr-FR')} FCFA sur Campus Market UIDT !\nhttps://campusmarket-uidt.com/product/${product.id}`;

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png', 1.0),
      );
      if (blob && typeof navigator !== 'undefined' && navigator.canShare) {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: product.title,
            text: shareText,
          });
          return;
        }
      }
    } catch {
      // Annulé ou non supporté
    }

    await handleDownload();
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      '_blank',
      'noopener,noreferrer',
    );
    setShareNote('Affiche téléchargée — ajoutez-la à votre statut WhatsApp !');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Générateur d'affiche WhatsApp"
        className="w-full sm:max-w-4xl max-h-[94vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading font-extrabold text-base text-slate-900 truncate">
                Studio d’affiches WhatsApp
              </h2>
              <p className="text-xs text-slate-500 truncate">
                6 modèles designer avec QR code scannable
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_330px] gap-0">
          {/* Aperçu Canvas */}
          <div className="bg-slate-100 p-4 sm:p-6 flex flex-col items-center justify-center min-h-[240px] sm:min-h-[340px] overflow-hidden relative">
            {rendering && (
              <div className="absolute inset-0 bg-slate-100/70 flex items-center justify-center z-10">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            )}
            <canvas
              ref={canvasRef}
              className={`rounded-2xl shadow-xl border border-slate-200/80 max-w-full ${
                format === 'status'
                  ? 'max-h-[300px] md:max-h-[490px]'
                  : 'max-h-[280px] md:max-h-[440px]'
              } w-auto h-auto`}
            />
            {imageWarn && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 mt-2">
                La photo distante bloque le téléchargement direct (CORS).
              </p>
            )}
          </div>

          {/* Panneau de personnalisation */}
          <div className="p-5 flex flex-col justify-between gap-4 border-t md:border-t-0 md:border-l border-slate-100">
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">Format</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'status', label: 'Statut 9:16' },
                    { id: 'print', label: 'Affiche 4:5' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFormat(f.id as PosterFormat)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                        format === f.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">Modèle (6 styles)</p>
                <div className="grid grid-cols-2 gap-2">
                  {POSTER_TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTemplateId(t.id)}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${
                        templateId === t.id
                          ? 'border-primary ring-2 ring-primary/20 bg-blue-50/40'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-lg border border-black/10 shrink-0"
                        style={{ background: t.swatch }}
                      />
                      <span className="min-w-0">
                        <span className="block text-[11.5px] font-bold text-slate-900 leading-tight truncate">
                          {t.name}
                        </span>
                        <span className="block text-[10px] text-slate-500 truncate">
                          {t.hint}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="poster-tagline-input"
                  className="block text-xs font-bold text-slate-700"
                >
                  Badge accroche (optionnel)
                </label>
                <input
                  id="poster-tagline-input"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  maxLength={24}
                  placeholder="Ex: Stock limité"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary/50"
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TAGLINES.map((tag) => (
                    <button
                      key={tag || 'none'}
                      type="button"
                      onClick={() => setTagline(tag)}
                      className={`px-2 py-1 rounded-full text-[10px] font-semibold border transition-colors ${
                        tagline === tag
                          ? 'bg-primary text-white border-primary'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tag || 'Aucun'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100">
              {shareNote && (
                <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  {shareNote}
                </p>
              )}
              <button
                type="button"
                disabled={rendering}
                onClick={handleShareWhatsApp}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Partager sur WhatsApp</span>
              </button>
              <button
                type="button"
                disabled={rendering || downloading}
                onClick={handleDownload}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                {downloaded ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>PNG téléchargé !</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Télécharger en PNG HD</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
