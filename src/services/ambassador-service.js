/**
 * Service de gestion du module Ambassadeurs Campus Market.
 * Centralise les appels RPC Supabase, la normalisation de code,
 * le calcul des points Sargal / bonus et le formatage WhatsApp.
 */

import { supabase } from './supabase.js';

/**
 * Normalise un code ambassadeur (trim + majuscules).
 * @param {string} [code='']
 * @returns {string}
 */
export function normalizeAmbassadorCode(code = '') {
    return String(code || '').trim().toUpperCase();
}

/**
 * Retourne le mois courant au format YYYY-MM (fuseau Africa/Dakar).
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function getCurrentPeriodMonth(date = new Date()) {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Africa/Dakar',
            year: 'numeric',
            month: '2-digit',
        }).formatToParts(date);
        const year = parts.find((p) => p.type === 'year')?.value;
        const month = parts.find((p) => p.type === 'month')?.value;
        if (year && month) return `${year}-${month}`;
    } catch {}
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
}

/**
 * Calcule la récompense mensuelle (points Sargal + bonus éventuel) avec règle anti-doublon.
 * @param {{ activeBuyersCount?: number, paidSellersCount?: number, upgradedFromActiveBuyerCount?: number }} params
 * @returns {{ pointsSargal: number, bonusLabel: string|null }}
 */
export function computeAmbassadorReward({
    activeBuyersCount = 0,
    paidSellersCount = 0,
    upgradedFromActiveBuyerCount = 0,
} = {}) {
    const activeBuyers = Math.max(0, Number(activeBuyersCount) || 0);
    const paidSellers = Math.max(0, Number(paidSellersCount) || 0);
    const alreadyActiveUpgraded = Math.min(paidSellers, Math.max(0, Number(upgradedFromActiveBuyerCount) || 0));

    const pointsSargal = Math.max(0, activeBuyers * 10 + paidSellers * 30 - alreadyActiveUpgraded * 10);

    let bonusLabel = null;
    if (paidSellers >= 6) {
        bonusLabel = '1 mois Business offert';
    } else if (paidSellers >= 3) {
        bonusLabel = '1 mois Pro offert';
    }

    return { pointsSargal, bonusLabel };
}

/**
 * Formate le classement mensuel des ambassadeurs prêt à être collé sur WhatsApp.
 * @param {{ periodMonth: string, ambassadors: Array<Object> }} params
 * @returns {string}
 */
export function formatAmbassadorsWhatsAppSummary({ periodMonth, ambassadors = [] } = {}) {
    const header = `🏆 *Classement Ambassadeurs Campus Market — ${periodMonth || getCurrentPeriodMonth()}*\n`;
    if (!Array.isArray(ambassadors) || ambassadors.length === 0) {
        return `${header}\nAucun ambassadeur approuvé pour cette période.`;
    }

    const medals = ['🥇', '🥈', '🥉'];
    const lines = ambassadors.map((amb, idx) => {
        const rankBadge = medals[idx] || `#${idx + 1}`;
        const fullName = `${amb.prenom || ''} ${amb.nom || ''}`.trim() || 'Ambassadeur';
        const code = amb.ambassador_code || '—';
        const points = Number(amb.points_sargal ?? amb.pointsSargal ?? 0);
        const bonus = amb.bonus_label || amb.bonusLabel;
        const bonusPart = bonus ? ` | 🎁 ${bonus}` : '';
        return `${rankBadge} *${fullName}* (${code}) — *${points} pts Sargal*${bonusPart}`;
    });

    return `${header}\n${lines.join('\n')}`;
}

/**
 * Permet à l'utilisateur connecté de demander le statut ambassadeur (`pending`).
 * @returns {Promise<{ success: boolean, ambassador_status: string }>}
 */
export async function requestAmbassadorStatus() {
    const { data, error } = await supabase.rpc('request_ambassador_status');
    if (error) {
        throw new Error(error.message || 'Impossible d’envoyer votre demande ambassadeur.');
    }
    return data;
}

/**
 * Valide un code ambassadeur saisi à l'inscription (existence, statut approved, anti-auto-parrainage).
 * @param {{ code: string, email?: string, phone?: string }} params
 * @returns {Promise<{ valid: boolean, code?: string|null, message?: string }>}
 */
export async function validateAmbassadorCode({ code, email = '', phone = '' } = {}) {
    const cleanCode = normalizeAmbassadorCode(code);
    if (!cleanCode) {
        return { valid: true, code: null };
    }

    const { data, error } = await supabase.rpc('validate_ambassador_code', {
        p_code: cleanCode,
        p_email: String(email || '').trim().toLowerCase(),
        p_phone: String(phone || '').trim(),
    });

    if (error) {
        throw new Error(error.message || 'Erreur lors de la vérification du code ambassadeur.');
    }
    return data || { valid: false, message: 'Code ambassadeur invalide.' };
}

/**
 * Charge les demandes en attente et le suivi mensuel pour le SuperAdmin.
 * @param {string} [periodMonth]
 * @returns {Promise<{ period_month: string, pending_requests: Array<Object>, ambassadors: Array<Object> }>}
 */
export async function adminGetAmbassadorsReport(periodMonth = getCurrentPeriodMonth()) {
    const { data, error } = await supabase.rpc('admin_get_ambassadors_report', {
        p_period_month: periodMonth || getCurrentPeriodMonth(),
    });
    if (error) {
        throw new Error(error.message || 'Erreur lors du chargement du suivi ambassadeurs.');
    }
    return {
        period_month: data?.period_month || periodMonth,
        pending_requests: Array.isArray(data?.pending_requests) ? data.pending_requests : [],
        rejected_requests: Array.isArray(data?.rejected_requests) ? data.rejected_requests : [],
        ambassadors: Array.isArray(data?.ambassadors) ? data.ambassadors : [],
    };
}

/**
 * Valide ou refuse une demande ambassadeur (SuperAdmin).
 * @param {string} userId
 * @param {'approved'|'rejected'} decision
 * @returns {Promise<{ success: boolean, ambassador_status: string, ambassador_code?: string }>}
 */
export async function adminReviewAmbassador(userId, decision) {
    const { data, error } = await supabase.rpc('admin_review_ambassador', {
        p_user_id: userId,
        p_decision: decision,
    });
    if (error) {
        throw new Error(error.message || 'Erreur lors du traitement de la demande ambassadeur.');
    }
    return data;
}

/**
 * Met à jour l'état « Versée » d'un ambassadeur pour un mois donné (SuperAdmin).
 * @param {string} ambassadorId
 * @param {string} periodMonth
 * @param {boolean} isPaid
 * @returns {Promise<Object>}
 */
export async function adminToggleAmbassadorPayout(ambassadorId, periodMonth, isPaid) {
    const { data, error } = await supabase.rpc('admin_toggle_ambassador_payout', {
        p_ambassador_id: ambassadorId,
        p_period_month: periodMonth,
        p_is_paid: Boolean(isPaid),
    });
    if (error) {
        throw new Error(error.message || 'Erreur lors de la mise à jour du versement.');
    }
    return data;
}

/**
 * Récupère les statistiques mensuelles personnelles de l'ambassadeur connecté.
 * @param {string} [periodMonth]
 * @returns {Promise<Object|null>}
 */
export async function fetchMyAmbassadorStats(periodMonth = getCurrentPeriodMonth()) {
    const { data, error } = await supabase.rpc('get_my_ambassador_stats', {
        p_period_month: periodMonth || getCurrentPeriodMonth(),
    });
    if (error) {
        throw new Error(error.message || 'Impossible de charger vos statistiques ambassadeur.');
    }
    return data || null;
}

/**
 * Retire le statut et le code ambassadeur d'un utilisateur (SuperAdmin).
 * @param {string} userId
 * @returns {Promise<{ success: boolean, ambassador_status: string }>}
 */
export async function adminRemoveAmbassador(userId) {
    const { data, error } = await supabase.rpc('admin_remove_ambassador', {
        p_user_id: userId,
    });
    if (error) {
        throw new Error(error.message || 'Impossible de supprimer cet ambassadeur.');
    }
    return data;
}
