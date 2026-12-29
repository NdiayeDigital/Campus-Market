import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, MapPin, Ticket } from 'lucide-react';
import { supabase } from '@/services/supabase';

interface CampusEventRow {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  starts_at?: string | null;
  price_fcfa?: number | null;
  banner_url?: string | null;
  organizer_name?: string | null;
  partner?: { name?: string | null; logo_url?: string | null } | null;
}

async function getApprovedEvent(id: string): Promise<CampusEventRow | null> {
  const cleanId = String(id || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return null;
  const { data } = await supabase
    .from('campus_events')
    .select(
      'id, title, description, location, starts_at, price_fcfa, banner_url, organizer_name, partner:partners(name, logo_url)',
    )
    .eq('id', cleanId)
    .eq('status', 'approved')
    .maybeSingle();
  return (data as CampusEventRow) || null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const event = await getApprovedEvent(id);
  if (!event) return { title: 'Événement introuvable' };

  const image = event.banner_url || event.partner?.logo_url || '/assets/logo-512x512.png';
  const desc =
    event.description?.slice(0, 150) ||
    `Événement étudiant à l'UIDT Thiès : ${event.title}`;

  return {
    title: `${event.title} — Événements UIDT`,
    description: desc,
    openGraph: {
      title: event.title,
      description: desc,
      images: [{ url: image }],
    },
  };
}

export default async function EventSharePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getApprovedEvent(id);
  if (!event) notFound();

  const priceNum = Number(event.price_fcfa) || 0;
  const orgName = event.partner?.name || event.organizer_name || 'Amicale UIDT';

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-5 space-y-5">
      <Link
        href="/events"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Tous les événements</span>
      </Link>

      <article className="bg-white rounded-3xl border border-slate-100 shadow-card overflow-hidden">
        {event.banner_url && (
          <img
            src={event.banner_url}
            alt={event.title}
            className="w-full max-h-80 object-cover"
          />
        )}
        <div className="p-5 sm:p-7 space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-violet-50 text-violet-700 text-xs font-semibold">
            {orgName}
          </span>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900">{event.title}</h1>

          <div className="flex flex-wrap gap-3 text-xs text-slate-600">
            {event.starts_at && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 text-primary" />
                {new Intl.DateTimeFormat('fr-FR', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(event.starts_at))}
              </span>
            )}
            {event.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary" />
                {event.location}
              </span>
            )}
            {priceNum > 0 && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                <Ticket className="w-4 h-4 text-amber-500" />
                {priceNum.toLocaleString('fr-FR')} FCFA
              </span>
            )}
          </div>

          {event.description && (
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          )}
        </div>
      </article>
    </div>
  );
}
