'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, MapPin, ArrowRight } from 'lucide-react';
import { fetchPublishedEvents } from '@/services/campus-life-service';

interface EventItem {
  id: string;
  title: string;
  location?: string | null;
  starts_at?: string | null;
  banner_url?: string | null;
  price_fcfa?: number | null;
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPublishedEvents()
      .then((res: EventItem[]) => setEvents(Array.isArray(res) ? res : []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CalendarDays className="w-6 h-6 text-violet-600" />
          <div>
            <h1 className="font-heading font-extrabold text-xl text-slate-900">
              Événements Campus UIDT
            </h1>
            <p className="text-xs text-slate-500">
              Conférences, tournois et sorties organisés par les amicales.
            </p>
          </div>
        </div>
        <Link
          href="/amicale"
          className="px-3.5 py-2 rounded-xl bg-violet-50 text-violet-700 text-xs font-semibold hover:bg-violet-100"
        >
          Espace Amicale
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 rounded-2xl shimmer-placeholder" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center text-sm text-slate-500">
          Aucun événement publié pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {events.map((ev) => (
            <Link
              key={ev.id}
              href={`/evenement/${ev.id}`}
              className="group bg-white rounded-2xl border border-slate-100 shadow-card hover:shadow-card-hover overflow-hidden flex flex-col"
            >
              {ev.banner_url && (
                <img
                  src={ev.banner_url}
                  alt={ev.title}
                  className="w-full h-40 object-cover"
                />
              )}
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <h2 className="font-heading font-bold text-base text-slate-900 group-hover:text-primary">
                    {ev.title}
                  </h2>
                  {ev.location && (
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{ev.location}</span>
                    </p>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  <span>Voir les détails</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
