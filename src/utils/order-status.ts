export interface StatusBadgeInfo {
  label: string;
  className: string;
}

const ORDER_STATUS_MAP: Record<string, StatusBadgeInfo> = {
  pending: {
    label: 'En attente',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  en_attente: {
    label: 'En attente',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  confirmed: {
    label: 'Confirmée',
    className: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  processing: {
    label: 'En préparation',
    className: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  shipped: {
    label: 'En livraison',
    className: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  delivered: {
    label: 'Livrée',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  livree: {
    label: 'Livrée',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  cancelled: {
    label: 'Annulée',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  annulee: {
    label: 'Annulée',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export function getOrderStatusBadge(status?: string | null): StatusBadgeInfo {
  const key = String(status || 'pending').trim().toLowerCase();
  return (
    ORDER_STATUS_MAP[key] || {
      label: status ? String(status) : 'En attente',
      className: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  );
}

export function getPaymentMethodLabel(method?: string | null): string {
  switch (String(method || '').trim().toLowerCase()) {
    case 'wave':
      return 'Wave';
    case 'om':
    case 'orange_money':
      return 'Orange Money';
    case 'cash':
    default:
      return 'Espèces';
  }
}

export function getRoleLabel(role?: string | null): string {
  switch (String(role || '').trim().toLowerCase()) {
    case 'superadmin':
      return 'SuperAdmin';
    case 'vendeur':
      return 'Vendeur';
    case 'vendeur_pending':
      return 'Vendeur en attente';
    case 'amicale':
      return 'Amicale';
    case 'amicale_suspendue':
      return 'Amicale suspendue';
    case 'vendeur_desactive':
    case 'suspendu':
      return 'Suspendu';
    default:
      return 'Étudiant';
  }
}

/**
 * Retourne la route du tableau de bord dédié après connexion selon le rôle.
 * Les acheteurs restent sur le catalogue / la page courante (`null`).
 */
export function getDashboardPathForRole(role?: string | null): string | null {
  switch (String(role || '').trim().toLowerCase()) {
    case 'superadmin':
      return '/admin';
    case 'vendeur':
      return '/seller';
    case 'amicale':
      return '/amicale';
    default:
      return null;
  }
}

export function isCancellableOrderStatus(status?: string | null): boolean {
  const key = String(status || '').trim().toLowerCase();
  return key === 'pending' || key === 'en_attente' || key === 'confirmed' || key === 'processing';
}

export function isDeliveredOrderStatus(status?: string | null): boolean {
  const key = String(status || '').trim().toLowerCase();
  return key === 'delivered' || key === 'livree';
}

export function isCancelledOrderStatus(status?: string | null): boolean {
  const key = String(status || '').trim().toLowerCase();
  return key === 'cancelled' || key === 'annulee';
}
