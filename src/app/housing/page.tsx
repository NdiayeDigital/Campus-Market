'use client';

import { useEffect, useState } from 'react';
import { Building2, MapPin, Phone } from 'lucide-react';
import { fetchPublishedHousings } from '@/services/campus-life-service';

interface HousingItem {
  id: string;
  title?: string;
  housing_type?: string;
  location?: string;
  price_fcfa?: number;
  contact_phone?: string;
  description?: string;
}

export default function HousingPage() {
  const [housings, setHousings] = useState<HousingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPublishedHousings()
      .then((res: HousingItem[]) => setHousings(Array.isArray(res) ? res : []))
      .catch(() => setHousings([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 space-y-5">
      <div className="flex items-center gap-2.5">
        <Building2 className="w-6 h-6 text-teal-600" />
        <div>
          <h1 className="font-heading font-extrabold text-xl text-slate-900">
            Logements & Maisons d’Amicales
          </h1>
          <p className="text-xs text-slate-500">
            Chambres, colocations et places d’amicales vérifiées près de l’UIDT Thiès.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl shimmer-placeholder" />
          ))}
        </div>
      ) : housings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center text-sm text-slate-500">
          Aucune offre de logement disponible pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {housings.map((h) => (
            <article
              key={h.id}
              className="bg-white rounded-2xl border border-slate-100 shadow-card p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-heading font-bold text-base text-slate-900">
                  {h.title || 'Logement étudiant'}
                </h2>
                {h.price_fcfa ? (
                  <span className="shrink-0 text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
                    {Number(h.price_fcfa).toLocaleString('fr-FR')} FCFA/mois
                  </span>
                ) : null}
              </div>
              {h.location && (
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{h.location}</span>
                </p>
              )}
              {h.description && (
                <p className="text-xs text-slate-600 line-clamp-3">{h.description}</p>
              )}
              {h.contact_phone && (
                <a
                  href={`tel:${h.contact_phone}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline pt-1"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{h.contact_phone}</span>
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
