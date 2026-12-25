'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, Building2, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { fetchMyAmicaleContext } from '@/services/campus-life-service';

export function AmicaleDashboardClient() {
  const { user, profile, authLoading, setAuthModalOpen } = useApp();
  const [contextData, setContextData] = useState<{
    housings?: Array<{ id: string; title?: string; status?: string }>;
    events?: Array<{ id: string; title?: string; status?: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const partnerId = (profile?.partner_id as string | undefined) || undefined;
  const isAmicale = profile?.role === 'amicale' || profile?.role === 'superadmin';

  useEffect(() => {
    if (!partnerId || !isAmicale) return;
    setLoading(true);
    fetchMyAmicaleContext(partnerId)
      .then((res) => setContextData(res || {}))
      .catch(() => setContextData(null))
      .finally(() => setLoading(false));
  }, [partnerId, isAmicale]);

  if (authLoading) {
    return <div className="p-8 text-center text-sm text-slate-500">Chargement...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center space-y-4">
        <h1 className="font-heading font-bold text-xl text-slate-900">Espace Amicale</h1>
        <p className="text-sm text-slate-600">
          Connectez-vous avec votre compte amicale pour gérer vos logements et événements.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold"
        >
          Se connecter
        </button>
      </div>
    );
  }

  if (!isAmicale) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center text-sm text-slate-600">
        Accès réservé aux responsables d’amicales validés.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 space-y-5">
      <h1 className="font-heading font-extrabold text-xl text-slate-900">
        Tableau de bord Amicale
      </h1>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-teal-700 font-heading font-bold">
              <Building2 className="w-5 h-5" />
              <h2>Logements ({contextData?.housings?.length || 0})</h2>
            </div>
            {(contextData?.housings || []).map((h) => (
              <div key={h.id} className="text-xs text-slate-700 py-1 border-b border-slate-100">
                {h.title} • <span className="text-slate-400">{h.status}</span>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-violet-700 font-heading font-bold">
              <CalendarDays className="w-5 h-5" />
              <h2>Événements ({contextData?.events?.length || 0})</h2>
            </div>
            {(contextData?.events || []).map((e) => (
              <div key={e.id} className="text-xs text-slate-700 py-1 border-b border-slate-100">
                {e.title} • <span className="text-slate-400">{e.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
