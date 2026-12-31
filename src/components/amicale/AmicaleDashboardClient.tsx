'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Building2,
  CalendarDays,
  Check,
  Download,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Share2,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { DashboardMobileDrawer } from '@/components/layout/DashboardMobileDrawer';
import { SUPPORT_CONFIG } from '@/config/support';
import { supabase } from '@/services/supabase';
import {
  DONATION_CATEGORIES,
  DONATION_STATUS_META,
  EVENT_CATEGORIES,
  EVENT_STATUS_META,
  HOUSING_STATUS_META,
  HOUSING_TYPES,
  deleteAmicaleHousing,
  fetchMyAmicaleContext,
  saveAmicaleDonation,
  saveAmicaleEvent,
  saveAmicaleHousing,
  updateAmicaleEventStatus,
  updateDonationPledgeStatus,
  updateEventRegistrationStatus,
  updateMyAmicaleCoordinates,
} from '@/services/campus-life-service';
import { uploadMediaFile } from '@/services/storage-service';
import { downloadCSV } from '@/utils/export-csv';
import { getDonationWhatsAppShareUrl, getEventWhatsAppShareUrl } from '@/utils/share';
import { formatSenegalPhone } from '@/utils/security';

interface PartnerInfo {
  id: string;
  name?: string;
  description?: string;
  whatsapp_phone?: string;
  wave_phone?: string;
  om_phone?: string;
  bureau_location?: string;
  region_or_ufr?: string;
  perk?: string;
  logo_url?: string | null;
  is_verified?: boolean;
}

interface HousingRow {
  id: string;
  title?: string;
  neighborhood?: string;
  housing_type?: string;
  price_fcfa?: number;
  available_spots?: number;
  description?: string;
  contact_name?: string;
  contact_phone?: string;
  status?: string;
}

interface EventRow {
  id: string;
  title?: string;
  category?: string;
  description?: string;
  banner_url?: string;
  location?: string;
  starts_at?: string;
  price_fcfa?: number;
  max_capacity?: number;
  contact_name?: string;
  contact_whatsapp?: string;
  payment_wave_phone?: string;
  payment_om_phone?: string;
  status?: string;
}

interface RegistrationRow {
  id: string;
  event_id?: string;
  student_name?: string;
  student_phone?: string;
  student_email?: string;
  status?: string;
  created_at?: string;
}

interface DonationRow {
  id: string;
  title?: string;
  description?: string;
  category?: string;
  banner_url?: string;
  goal_amount_fcfa?: number;
  contact_name?: string;
  contact_whatsapp?: string;
  payment_wave_phone?: string;
  payment_om_phone?: string;
  payment_instructions?: string;
  status?: string;
  ends_at?: string | null;
  created_at?: string;
}

interface DonationPledgeRow {
  id: string;
  donation_id?: string;
  reference?: string;
  donor_name?: string;
  donor_phone?: string;
  amount_fcfa?: number;
  is_anonymous?: boolean;
  payment_method?: string;
  message?: string;
  status?: string;
  created_at?: string;
}

type AmicaleTab = 'overview' | 'housings' | 'events' | 'registrations' | 'donations' | 'settings';

const TAB_META: Record<AmicaleTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Aperçu de l’amicale',
    subtitle: 'Suivez vos logements, événements, inscriptions et collectes solidaires.',
  },
  housings: {
    title: 'Logements & chambres',
    subtitle: 'Publiez et mettez à jour les places disponibles près de l’UIDT.',
  },
  events: {
    title: 'Événements campus',
    subtitle: 'Organisez vos sorties, tournois, soirées et conférences avec affiche.',
  },
  registrations: {
    title: 'Inscriptions',
    subtitle: 'Filtrez par événement, exportez la liste en CSV et validez les demandes.',
  },
  donations: {
    title: 'Dons & solidarité',
    subtitle: 'Pilotez vos campagnes de caisse sociale et validez les promesses Wave / OM.',
  },
  settings: {
    title: 'Paramètres & sécurité',
    subtitle: 'Coordonnées publiques, numéros Wave / Orange Money et mot de passe.',
  },
};

const housingTypeEntries = Object.entries(HOUSING_TYPES) as Array<
  [string, { id: string; label: string; icon?: string }]
>;
const eventCategoryEntries = Object.entries(EVENT_CATEGORIES) as Array<
  [string, { id: string; label: string; icon?: string; badgeClass?: string }]
>;
const donationCategoryEntries = Object.entries(DONATION_CATEGORIES) as Array<
  [string, { id: string; label: string; icon?: string }]
>;
const housingStatusMap = HOUSING_STATUS_META as Record<
  string,
  { label?: string; className?: string }
>;
const eventStatusMap = EVENT_STATUS_META as Record<
  string,
  { label?: string; className?: string }
>;
const donationStatusMap = DONATION_STATUS_META as Record<
  string,
  { label?: string; className?: string }
>;

function toLocalDateTimeInputValue(isoStr?: string | null): string {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AmicaleDashboardClient() {
  const router = useRouter();
  const { user, profile, authLoading, setAuthModalOpen, signOut } = useApp();
  const [tab, setTab] = useState<AmicaleTab>('overview');
  const [partner, setPartner] = useState<PartnerInfo | null>(null);
  const [housings, setHousings] = useState<HousingRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRow[]>([]);
  const [donations, setDonations] = useState<DonationRow[]>([]);
  const [donationPledges, setDonationPledges] = useState<DonationPledgeRow[]>([]);
  const [selectedEventFilter, setSelectedEventFilter] = useState<string>('all');
  const [selectedDonationFilter, setSelectedDonationFilter] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Formulaire logement
  const [showHousingForm, setShowHousingForm] = useState(false);
  const [editingHousingId, setEditingHousingId] = useState<string | null>(null);
  const [hTitle, setHTitle] = useState('');
  const [hNeighborhood, setHNeighborhood] = useState('');
  const [hType, setHType] = useState('maison_amicale');
  const [hPrice, setHPrice] = useState('0');
  const [hSpots, setHSpots] = useState('1');
  const [hContactName, setHContactName] = useState('');
  const [hContactPhone, setHContactPhone] = useState('');
  const [hDesc, setHDesc] = useState('');
  const [hStatus, setHStatus] = useState('available');
  const [savingHousing, setSavingHousing] = useState(false);
  const [confirmDelHousing, setConfirmDelHousing] = useState<string | null>(null);

  // Formulaire événement
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eTitle, setETitle] = useState('');
  const [eCategory, setECategory] = useState('autre');
  const [eLocation, setELocation] = useState('');
  const [eStartsAt, setEStartsAt] = useState('');
  const [ePrice, setEPrice] = useState('0');
  const [eCapacity, setECapacity] = useState('0');
  const [eDesc, setEDesc] = useState('');
  const [eContactName, setEContactName] = useState('');
  const [eWhatsapp, setEWhatsapp] = useState('');
  const [eWave, setEWave] = useState('');
  const [eOm, setEOm] = useState('');
  const [eBannerUrl, setEBannerUrl] = useState('');
  const [eBannerFile, setEBannerFile] = useState<File | null>(null);
  const [eBannerPreview, setEBannerPreview] = useState('');
  const [eRemoveBanner, setERemoveBanner] = useState(false);
  const eBannerInputRef = useRef<HTMLInputElement | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);

  // Formulaire campagne de don
  const [showDonationForm, setShowDonationForm] = useState(false);
  const [editingDonationId, setEditingDonationId] = useState<string | null>(null);
  const [dTitle, setDTitle] = useState('');
  const [dCategory, setDCategory] = useState('social');
  const [dGoal, setDGoal] = useState('0');
  const [dEndsAt, setDEndsAt] = useState('');
  const [dContactName, setDContactName] = useState('');
  const [dWhatsapp, setDWhatsapp] = useState('');
  const [dWave, setDWave] = useState('');
  const [dOm, setDOm] = useState('');
  const [dInstructions, setDInstructions] = useState('');
  const [dDesc, setDDesc] = useState('');
  const [dStatus, setDStatus] = useState('active');
  const [dBannerUrl, setDBannerUrl] = useState('');
  const [dBannerFile, setDBannerFile] = useState<File | null>(null);
  const [dBannerPreview, setDBannerPreview] = useState('');
  const [dRemoveBanner, setDRemoveBanner] = useState(false);
  const dBannerInputRef = useRef<HTMLInputElement | null>(null);
  const [savingDonation, setSavingDonation] = useState(false);

  // Formulaire coordonnées
  const [coordDesc, setCoordDesc] = useState('');
  const [coordWhatsapp, setCoordWhatsapp] = useState('');
  const [coordWave, setCoordWave] = useState('');
  const [coordOm, setCoordOm] = useState('');
  const [coordBureau, setCoordBureau] = useState('');
  const [coordRegion, setCoordRegion] = useState('');
  const [coordPerk, setCoordPerk] = useState('');
  const [savingCoords, setSavingCoords] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const partnerId = (profile?.partner_id as string | undefined) || undefined;
  const isAmicale = profile?.role === 'amicale' || profile?.role === 'superadmin';

  const loadContext = useCallback(
    async (silent = false) => {
      if (!partnerId || !isAmicale) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const res = (await fetchMyAmicaleContext(partnerId)) as {
          partner?: PartnerInfo | null;
          housings?: HousingRow[];
          events?: EventRow[];
          registrations?: RegistrationRow[];
          donations?: DonationRow[];
          donationPledges?: DonationPledgeRow[];
        } | null;
        const p = res?.partner || null;
        setPartner(p);
        setHousings(Array.isArray(res?.housings) ? res.housings : []);
        setEvents(Array.isArray(res?.events) ? res.events : []);
        setRegistrations(Array.isArray(res?.registrations) ? res.registrations : []);
        setDonations(Array.isArray(res?.donations) ? res.donations : []);
        setDonationPledges(Array.isArray(res?.donationPledges) ? res.donationPledges : []);
        if (p) {
          setCoordDesc(p.description || '');
          setCoordWhatsapp(p.whatsapp_phone || '');
          setCoordWave(p.wave_phone || '');
          setCoordOm(p.om_phone || '');
          setCoordBureau(p.bureau_location || '');
          setCoordRegion(p.region_or_ufr || '');
          setCoordPerk(p.perk || '');
        }
      } catch {
        setFeedback({ type: 'error', text: "Impossible de charger les données de l'amicale." });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [partnerId, isAmicale],
  );

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const selectTab = (next: AmicaleTab) => {
    setTab(next);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetHousingForm = () => {
    setEditingHousingId(null);
    setHTitle('');
    setHNeighborhood('');
    setHType('maison_amicale');
    setHPrice('0');
    setHSpots('1');
    setHContactName('');
    setHContactPhone('');
    setHDesc('');
    setHStatus('available');
    setShowHousingForm(false);
  };

  const openEditHousing = (h: HousingRow) => {
    setEditingHousingId(h.id);
    setHTitle(h.title || '');
    setHNeighborhood(h.neighborhood || '');
    setHType(h.housing_type || 'maison_amicale');
    setHPrice(String(h.price_fcfa ?? 0));
    setHSpots(String(h.available_spots ?? 0));
    setHContactName(h.contact_name || '');
    setHContactPhone(h.contact_phone || '');
    setHDesc(h.description || '');
    setHStatus(h.status || 'available');
    setShowHousingForm(true);
    selectTab('housings');
  };

  const clearEventBannerFile = () => {
    if (eBannerPreview.startsWith('blob:')) URL.revokeObjectURL(eBannerPreview);
    setEBannerFile(null);
    setEBannerPreview('');
    if (eBannerInputRef.current) eBannerInputRef.current.value = '';
  };

  const resetEventForm = () => {
    clearEventBannerFile();
    setEditingEventId(null);
    setETitle('');
    setECategory('autre');
    setELocation('');
    setEStartsAt('');
    setEPrice('0');
    setECapacity('0');
    setEDesc('');
    setEContactName('');
    setEWhatsapp('');
    setEWave('');
    setEOm('');
    setEBannerUrl('');
    setERemoveBanner(false);
    setShowEventForm(false);
  };

  const openEditEvent = (ev: EventRow) => {
    clearEventBannerFile();
    setEditingEventId(ev.id);
    setETitle(ev.title || '');
    setECategory(ev.category || 'autre');
    setELocation(ev.location || '');
    setEStartsAt(toLocalDateTimeInputValue(ev.starts_at));
    setEPrice(String(ev.price_fcfa ?? 0));
    setECapacity(String(ev.max_capacity ?? 0));
    setEDesc(ev.description || '');
    setEContactName(ev.contact_name || '');
    setEWhatsapp(ev.contact_whatsapp || '');
    setEWave(ev.payment_wave_phone || '');
    setEOm(ev.payment_om_phone || '');
    setEBannerUrl(ev.banner_url || '');
    setERemoveBanner(false);
    setShowEventForm(true);
    selectTab('events');
  };

  const clearDonationBannerFile = () => {
    if (dBannerPreview.startsWith('blob:')) URL.revokeObjectURL(dBannerPreview);
    setDBannerFile(null);
    setDBannerPreview('');
    if (dBannerInputRef.current) dBannerInputRef.current.value = '';
  };

  const resetDonationForm = () => {
    clearDonationBannerFile();
    setEditingDonationId(null);
    setDTitle('');
    setDCategory('social');
    setDGoal('0');
    setDEndsAt('');
    setDContactName('');
    setDWhatsapp(partner?.whatsapp_phone || '');
    setDWave(partner?.wave_phone || '');
    setDOm(partner?.om_phone || '');
    setDInstructions('');
    setDDesc('');
    setDStatus('active');
    setDBannerUrl('');
    setDRemoveBanner(false);
    setShowDonationForm(false);
  };

  const openEditDonation = (don: DonationRow) => {
    clearDonationBannerFile();
    setEditingDonationId(don.id);
    setDTitle(don.title || '');
    setDCategory(don.category || 'social');
    setDGoal(String(don.goal_amount_fcfa ?? 0));
    setDEndsAt(toLocalDateTimeInputValue(don.ends_at));
    setDContactName(don.contact_name || '');
    setDWhatsapp(don.contact_whatsapp || '');
    setDWave(don.payment_wave_phone || '');
    setDOm(don.payment_om_phone || '');
    setDInstructions(don.payment_instructions || '');
    setDDesc(don.description || '');
    setDStatus(don.status || 'active');
    setDBannerUrl(don.banner_url || '');
    setDRemoveBanner(false);
    setShowDonationForm(true);
    selectTab('donations');
  };

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-slate-500 flex flex-col items-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <span>Chargement de l’espace amicale…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-primary-light border border-blue-200 text-primary flex items-center justify-center mx-auto">
          <GraduationCap className="w-7 h-7" />
        </div>
        <h1 className="font-heading font-extrabold text-xl text-slate-900">Espace Amicale</h1>
        <p className="text-sm text-slate-500">
          Connectez-vous avec votre compte amicale pour gérer vos logements et événements.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors"
        >
          Se connecter
        </button>
      </div>
    );
  }

  if (!isAmicale) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-2">
        <h1 className="font-heading font-extrabold text-xl text-slate-900">Accès réservé</h1>
        <p className="text-sm text-slate-600">
          Cet espace est réservé aux responsables d’amicales validés.
        </p>
      </div>
    );
  }

  if (!partnerId) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 text-teal-600 flex items-center justify-center mx-auto">
          <GraduationCap className="w-7 h-7" />
        </div>
        <h1 className="font-heading font-extrabold text-xl text-slate-900">
          Compte non rattaché à une amicale
        </h1>
        <p className="text-sm text-slate-600">
          Votre profil n’est pas encore lié à une fiche amicale/partenaire.
          {profile?.role === 'superadmin' &&
            ' En tant que SuperAdmin, supervisez toutes les amicales depuis la console.'}
        </p>
        <div className="flex justify-center gap-2">
          {profile?.role === 'superadmin' && (
            <Link
              href="/admin"
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Console SuperAdmin
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.replace('/');
            }}
            className="px-5 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold"
          >
            Déconnexion
          </button>
        </div>
      </div>
    );
  }

  const totalSpots = housings.reduce((acc, h) => acc + (Number(h.available_spots) || 0), 0);
  const pendingRegs = registrations.filter(
    (r) => r.status !== 'confirmed' && r.status !== 'cancelled',
  ).length;
  const eventMap = new Map(events.map((ev) => [ev.id, ev.title || 'Événement']));
  const donationMap = new Map(donations.map((d) => [d.id, d.title || 'Collecte']));
  const confirmedPledges = donationPledges.filter((p) => p.status === 'confirmed');
  const pendingPledges = donationPledges.filter((p) => p.status === 'pending').length;
  const totalConfirmedDonations = confirmedPledges.reduce(
    (acc, p) => acc + (Number(p.amount_fcfa) || 0),
    0,
  );
  const filteredRegistrations =
    selectedEventFilter === 'all'
      ? registrations
      : registrations.filter((r) => r.event_id === selectedEventFilter);
  const filteredPledges =
    selectedDonationFilter === 'all'
      ? donationPledges
      : donationPledges.filter((p) => p.donation_id === selectedDonationFilter);

  const handleSaveHousing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHousing(true);
    setFeedback(null);
    try {
      await saveAmicaleHousing(partnerId, {
        id: editingHousingId || undefined,
        amicale_name: partner?.name || '',
        title: hTitle,
        neighborhood: hNeighborhood,
        housing_type: hType,
        price_fcfa: Number(hPrice) || 0,
        available_spots: Number(hSpots) || 0,
        contact_name: hContactName,
        contact_phone: hContactPhone,
        description: hDesc,
        status: hStatus,
      });
      resetHousingForm();
      setFeedback({ type: 'success', text: 'Logement enregistré avec succès.' });
      await loadContext(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur enregistrement logement.',
      });
    } finally {
      setSavingHousing(false);
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);
    setFeedback(null);
    try {
      const existing = editingEventId ? events.find((ev) => ev.id === editingEventId) : null;
      let bannerUrl = existing && !eRemoveBanner ? eBannerUrl || existing.banner_url || '' : '';
      if (eBannerFile) {
        bannerUrl = (await uploadMediaFile(eBannerFile, {
          folder: 'events',
          filename: 'event_banner',
          maxWidth: 1200,
          maxHeight: 1600,
          quality: 0.78,
        })) as string;
      }
      await saveAmicaleEvent(partnerId, {
        id: editingEventId || undefined,
        organizer_name: partner?.name || '',
        title: eTitle,
        category: eCategory,
        location: eLocation,
        starts_at: eStartsAt,
        price_fcfa: Number(ePrice) || 0,
        max_capacity: Number(eCapacity) || 0,
        description: eDesc,
        banner_url: bannerUrl,
        contact_name: eContactName,
        contact_whatsapp: eWhatsapp,
        payment_wave_phone: eWave,
        payment_om_phone: eOm,
        status: existing?.status === 'cancelled' ? 'cancelled' : 'approved',
      });
      resetEventForm();
      setFeedback({ type: 'success', text: 'Événement enregistré avec succès.' });
      await loadContext(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur enregistrement événement.',
      });
    } finally {
      setSavingEvent(false);
    }
  };

  const handleSaveDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDonation(true);
    setFeedback(null);
    try {
      const existing = editingDonationId
        ? donations.find((d) => d.id === editingDonationId)
        : null;
      let bannerUrl = existing && !dRemoveBanner ? dBannerUrl || existing.banner_url || '' : '';
      if (dBannerFile) {
        bannerUrl = (await uploadMediaFile(dBannerFile, {
          folder: 'events',
          filename: 'donation_banner',
          maxWidth: 1200,
          maxHeight: 1600,
          quality: 0.78,
        })) as string;
      }
      await saveAmicaleDonation(partnerId, {
        id: editingDonationId || undefined,
        title: dTitle,
        category: dCategory,
        goal_amount_fcfa: Number(dGoal) || 0,
        ends_at: dEndsAt || null,
        contact_name: dContactName,
        contact_whatsapp: dWhatsapp,
        payment_wave_phone: dWave,
        payment_om_phone: dOm,
        payment_instructions: dInstructions,
        description: dDesc,
        banner_url: bannerUrl,
        status: dStatus,
      });
      resetDonationForm();
      setFeedback({ type: 'success', text: 'Campagne solidaire enregistrée avec succès.' });
      await loadContext(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur enregistrement campagne de don.',
      });
    } finally {
      setSavingDonation(false);
    }
  };

  const handleExportRegistrationsCsv = () => {
    const label =
      selectedEventFilter === 'all'
        ? 'tous-evenements'
        : (eventMap.get(selectedEventFilter) || 'evenement')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');
    downloadCSV(
      `inscriptions-${label}.csv`,
      filteredRegistrations.map((r) => [
        eventMap.get(r.event_id || '') || 'Événement',
        r.student_name || 'Étudiant',
        r.student_phone || '',
        r.student_email || '',
        r.status === 'confirmed'
          ? 'Confirmée'
          : r.status === 'cancelled'
            ? 'Annulée'
            : 'En attente',
        r.created_at ? new Date(r.created_at).toLocaleString('fr-FR') : '',
      ]),
      ['Événement', 'Étudiant', 'Téléphone', 'Email', 'Statut', 'Date'],
    );
    setFeedback({
      type: 'success',
      text: `Export CSV généré (${filteredRegistrations.length} inscription${filteredRegistrations.length > 1 ? 's' : ''}).`,
    });
  };

  const handleExportPledgesCsv = () => {
    const label =
      selectedDonationFilter === 'all'
        ? 'toutes-collectes'
        : (donationMap.get(selectedDonationFilter) || 'collecte')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');
    downloadCSV(
      `dons-${label}.csv`,
      filteredPledges.map((p) => [
        p.reference || '',
        donationMap.get(p.donation_id || '') || 'Collecte',
        p.donor_name || '',
        p.donor_phone || '',
        Number(p.amount_fcfa) || 0,
        p.payment_method === 'wave'
          ? 'Wave'
          : p.payment_method === 'om'
            ? 'Orange Money'
            : p.payment_method === 'cash'
              ? 'Espèces'
              : 'Autre',
        p.is_anonymous ? 'Oui' : 'Non',
        p.message || '',
        p.status === 'confirmed'
          ? 'Confirmé'
          : p.status === 'cancelled'
            ? 'Annulé'
            : 'En attente',
        p.created_at ? new Date(p.created_at).toLocaleString('fr-FR') : '',
      ]),
      [
        'Référence',
        'Campagne',
        'Donateur',
        'Téléphone',
        'Montant (FCFA)',
        'Méthode',
        'Anonyme',
        'Message',
        'Statut',
        'Date',
      ],
    );
    setFeedback({
      type: 'success',
      text: `Export CSV généré (${filteredPledges.length} don${filteredPledges.length > 1 ? 's' : ''}).`,
    });
  };

  const handleSaveCoords = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCoords(true);
    setFeedback(null);
    try {
      await updateMyAmicaleCoordinates(partnerId, {
        description: coordDesc,
        whatsapp_phone: coordWhatsapp,
        wave_phone: coordWave,
        om_phone: coordOm,
        bureau_location: coordBureau,
        region_or_ufr: coordRegion,
        perk: coordPerk,
      });
      setFeedback({ type: 'success', text: 'Coordonnées mises à jour.' });
      await loadContext(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de mettre à jour.',
      });
    } finally {
      setSavingCoords(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 8) {
      setPasswordFeedback({
        type: 'error',
        text: 'Le nouveau mot de passe doit contenir au moins 8 caractères.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        text: 'Les deux mots de passe ne correspondent pas.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({
        type: 'success',
        text: 'Mot de passe mis à jour avec succès.',
      });
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de modifier le mot de passe.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const navGroups: Array<{
    group: string;
    items: Array<{
      id: AmicaleTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
      badgeTone?: string;
    }>;
  }> = [
    {
      group: 'Pilotage',
      items: [{ id: 'overview', label: 'Aperçu', icon: LayoutDashboard }],
    },
    {
      group: 'Gestion Campus',
      items: [
        {
          id: 'housings',
          label: 'Logements',
          icon: Building2,
          badge: housings.length || undefined,
        },
        {
          id: 'events',
          label: 'Événements',
          icon: CalendarDays,
          badge: events.length || undefined,
        },
        {
          id: 'registrations',
          label: 'Inscriptions',
          icon: Users,
          badge: pendingRegs || registrations.length || undefined,
          badgeTone: pendingRegs > 0 ? 'bg-amber-400 text-slate-950' : undefined,
        },
        {
          id: 'donations',
          label: 'Dons',
          icon: HeartHandshake,
          badge: pendingPledges || donations.length || undefined,
          badgeTone: pendingPledges > 0 ? 'bg-rose-500 text-white' : undefined,
        },
      ],
    },
    {
      group: 'Organisation',
      items: [{ id: 'settings', label: 'Paramètres', icon: Settings }],
    },
  ];

  const flatNavItems = navGroups.flatMap((g) => g.items);
  const currentMeta = TAB_META[tab];

  const fieldCls =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm focus:outline-none focus:border-primary/40 transition-colors';
  const labelCls = 'block text-xs font-bold text-slate-700 mb-1';

  return (
    <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 sm:py-6 overflow-x-clip">
      <div className="flex flex-col lg:grid lg:grid-cols-[256px_minmax(0,1fr)] gap-5 items-start w-full min-w-0">
        {/* Sidebar Desktop moderne */}
        <aside
          aria-label="Navigation Amicale"
          className="hidden lg:flex flex-col w-64 shrink-0 bg-primary text-white rounded-3xl p-4 shadow-lg border border-primary-dark/30 sticky top-20"
        >
          <div className="flex items-center gap-3 px-2 py-2 pb-4 border-b border-white/15">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0 overflow-hidden">
              {partner?.logo_url ? (
                <img
                  src={partner.logo_url}
                  alt={partner.name || 'Logo Amicale'}
                  className="w-full h-full object-cover bg-white"
                />
              ) : (
                <GraduationCap className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-heading font-extrabold text-sm text-white leading-tight truncate">
                {partner?.name || 'Espace Amicale'}
              </p>
              <p className="text-[11px] text-blue-100 truncate">
                {partner?.region_or_ufr || 'UIDT Thiès'}
              </p>
            </div>
          </div>

          <nav className="flex-1 py-4 space-y-5">
            {navGroups.map((section) => (
              <div key={section.group} className="space-y-1">
                <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-blue-200/80 mb-1.5">
                  {section.group}
                </p>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        active
                          ? 'bg-white text-primary shadow-xs font-bold'
                          : 'text-blue-50 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${active ? 'text-primary' : 'text-blue-100'}`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`shrink-0 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold tabular-nums flex items-center justify-center ${
                            item.badgeTone ||
                            (active
                              ? 'bg-primary/15 text-primary'
                              : 'bg-white/20 text-white')
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="pt-3 border-t border-white/15 px-1 space-y-1.5">
            <Link
              href="/housing"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-semibold text-blue-50 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-blue-100 shrink-0" />
                <span>Page Logements</span>
              </span>
              <ExternalLink className="w-3 h-3 text-blue-200" />
            </Link>
            <Link
              href="/events"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-semibold text-blue-50 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <CalendarDays className="w-4 h-4 text-blue-100 shrink-0" />
                <span>Page Événements</span>
              </span>
              <ExternalLink className="w-3 h-3 text-blue-200" />
            </Link>
            <Link
              href="/donations"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-semibold text-blue-50 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <HeartHandshake className="w-4 h-4 text-blue-100 shrink-0" />
                <span>Page Dons</span>
              </span>
              <ExternalLink className="w-3 h-3 text-blue-200" />
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.replace('/');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-xs font-semibold text-white transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Déconnexion</span>
            </button>
          </div>
        </aside>

        {/* Zone principale */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          {/* Menu hamburger mobile (remplace la rangée d'onglets horizontale) */}
          {(() => {
            const activeItem = flatNavItems.find((i) => i.id === tab) || flatNavItems[0];
            return (
              <DashboardMobileDrawer
                variant="primary"
                title={partner?.name || 'Espace Amicale'}
                subtitle={partner?.region_or_ufr || 'UIDT Thiès'}
                logoUrl={partner?.logo_url}
                HeaderIcon={GraduationCap}
                activeId={tab}
                activeLabel={activeItem?.label || 'Aperçu'}
                activeBadge={activeItem?.badge}
                ActiveIcon={activeItem?.icon}
                groups={navGroups}
                onSelect={(id) => selectTab(id as AmicaleTab)}
                footerLinks={[
                  { href: '/housing', label: 'Page Logements', icon: Building2 },
                  { href: '/events', label: 'Page Événements', icon: CalendarDays },
                  { href: '/donations', label: 'Page Dons', icon: HeartHandshake },
                ]}
                onSignOut={async () => {
                  await signOut();
                  router.replace('/');
                }}
              />
            );
          })()}

          {/* En-tête de section */}
          <header className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="lg:hidden text-[11px] font-bold text-teal-700 uppercase tracking-wider mb-0.5 truncate">
                {partner?.name || 'Espace Amicale'}
              </p>
              <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-slate-900 tracking-tight">
                {currentMeta.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{currentMeta.subtitle}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => loadContext(true)}
                disabled={refreshing || loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Actualiser</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  router.replace('/');
                }}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Déconnexion</span>
              </button>
            </div>
          </header>

          {feedback && (
            <div
              className={`px-4 py-3 rounded-2xl text-xs font-semibold border flex items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <span className="flex items-center gap-2">
                {feedback.type === 'success' ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                {feedback.text}
              </span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Fermer"
                className="opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 flex flex-col items-center justify-center gap-3 text-xs text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
              <span>Chargement des données…</span>
            </div>
          ) : tab === 'overview' ? (
            <div className="space-y-5">
              {/* KPIs */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                {[
                  {
                    label: 'Logements',
                    value: housings.length,
                    hint: `${totalSpots} place(s) · ${housings.filter((h) => h.status === 'available').length} dispo`,
                    icon: Building2,
                    tone: 'bg-teal-50 text-teal-700',
                  },
                  {
                    label: 'Événements',
                    value: events.length,
                    hint: `${events.filter((e) => e.status !== 'cancelled').length} actif(s)`,
                    icon: CalendarDays,
                    tone: 'bg-violet-50 text-violet-700',
                  },
                  {
                    label: 'Inscriptions',
                    value: registrations.length,
                    hint: `${pendingRegs} en attente`,
                    icon: Users,
                    tone: 'bg-amber-50 text-amber-700',
                  },
                  {
                    label: 'Dons confirmés',
                    value: `${totalConfirmedDonations.toLocaleString('fr-FR')} F`,
                    hint: `${donations.filter((d) => d.status === 'active').length} collecte(s) · ${pendingPledges} en attente`,
                    icon: HeartHandshake,
                    tone: 'bg-rose-50 text-rose-700',
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${kpi.tone}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                      </div>
                      <div>
                        <p className="font-heading font-extrabold text-2xl text-slate-900 tabular-nums tracking-tight">
                          {kpi.value}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">{kpi.hint}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Actions rapides */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    resetHousingForm();
                    setShowHousingForm(true);
                    selectTab('housings');
                  }}
                  className="bg-teal-50/70 hover:bg-teal-50 border border-teal-200 rounded-2xl p-4 flex items-center gap-3 text-left transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
                    <Plus className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">Publier un logement</p>
                    <p className="text-xs text-slate-500 truncate">Chambre, studio ou maison</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetEventForm();
                    setShowEventForm(true);
                    selectTab('events');
                  }}
                  className="bg-violet-50/70 hover:bg-violet-50 border border-violet-200 rounded-2xl p-4 flex items-center gap-3 text-left transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
                    <Plus className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">Créer un événement</p>
                    <p className="text-xs text-slate-500 truncate">Sortie, tournoi ou conférence</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetDonationForm();
                    setShowDonationForm(true);
                    selectTab('donations');
                  }}
                  className="bg-rose-50/70 hover:bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center gap-3 text-left transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">Lancer une collecte</p>
                    <p className="text-xs text-slate-500 truncate">Caisse sociale ou solidarité</p>
                  </div>
                </button>
              </div>

              {/* Synthèse 2 colonnes */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <section className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-heading font-bold text-sm text-slate-900">
                      Logements récents
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectTab('housings')}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Tout voir →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {housings.length === 0 ? (
                      <p className="p-5 text-xs text-slate-500">
                        Aucun logement publié pour le moment.
                      </p>
                    ) : (
                      housings.slice(0, 4).map((h) => {
                        const st = housingStatusMap[h.status || 'available'];
                        return (
                          <div
                            key={h.id}
                            className="px-5 py-3 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {h.title}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate tabular-nums">
                                {h.neighborhood} · {Number(h.price_fcfa || 0).toLocaleString('fr-FR')} F ·{' '}
                                {h.available_spots ?? 0} place(s)
                              </p>
                            </div>
                            <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-bold">
                              {st?.label || h.status}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>

                <section className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-heading font-bold text-sm text-slate-900">
                      Dernières inscriptions
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectTab('registrations')}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Tout voir →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {registrations.length === 0 ? (
                      <p className="p-5 text-xs text-slate-500">
                        Aucune inscription reçue pour le moment.
                      </p>
                    ) : (
                      registrations.slice(0, 4).map((reg) => (
                        <div
                          key={reg.id}
                          className="px-5 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {reg.student_name || 'Étudiant'}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {eventMap.get(reg.event_id || '') || 'Événement'}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              reg.status === 'confirmed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : reg.status === 'cancelled'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {reg.status === 'confirmed'
                              ? 'Confirmée'
                              : reg.status === 'cancelled'
                                ? 'Annulée'
                                : 'En attente'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </div>
          ) : tab === 'housings' ? (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (showHousingForm) resetHousingForm();
                    else setShowHousingForm(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                >
                  {showHousingForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{showHousingForm ? 'Fermer le formulaire' : 'Ajouter un logement'}</span>
                </button>
              </div>

              {showHousingForm && (
                <form
                  onSubmit={handleSaveHousing}
                  className="bg-white rounded-3xl border border-teal-200 p-5 sm:p-6 space-y-4"
                >
                  <h2 className="font-heading font-bold text-base text-slate-900">
                    {editingHousingId ? 'Modifier le logement' : 'Nouveau logement'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelCls}>Titre *</label>
                      <input
                        required
                        value={hTitle}
                        onChange={(e) => setHTitle(e.target.value)}
                        placeholder="Ex: Chambre amicale Médina Fall"
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Quartier *</label>
                      <input
                        required
                        value={hNeighborhood}
                        onChange={(e) => setHNeighborhood(e.target.value)}
                        placeholder="Ex: Quartier 10e, Grand Standing…"
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Type de logement</label>
                      <select
                        value={hType}
                        onChange={(e) => setHType(e.target.value)}
                        className={fieldCls}
                      >
                        {housingTypeEntries.map(([val, meta]) => (
                          <option key={val} value={val}>
                            {meta?.label || val}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Statut</label>
                      <select
                        value={hStatus}
                        onChange={(e) => setHStatus(e.target.value)}
                        className={fieldCls}
                      >
                        <option value="available">Disponible</option>
                        <option value="full">Complet</option>
                        <option value="paused">En pause</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Loyer mensuel (FCFA)</label>
                      <input
                        type="number"
                        min={0}
                        value={hPrice}
                        onChange={(e) => setHPrice(e.target.value)}
                        className={`${fieldCls} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Places disponibles</label>
                      <input
                        type="number"
                        min={0}
                        value={hSpots}
                        onChange={(e) => setHSpots(e.target.value)}
                        className={`${fieldCls} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Responsable</label>
                      <input
                        value={hContactName}
                        onChange={(e) => setHContactName(e.target.value)}
                        placeholder="Nom du responsable"
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Téléphone contact (9 chiffres) *</label>
                      <input
                        required
                        value={hContactPhone}
                        onChange={(e) => setHContactPhone(e.target.value)}
                        placeholder="Ex: 77 123 45 67"
                        className={fieldCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Description & conditions</label>
                    <textarea
                      rows={3}
                      value={hDesc}
                      onChange={(e) => setHDesc(e.target.value)}
                      placeholder="Équipements, distance campus, conditions d’accès…"
                      className={fieldCls}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingHousing}
                      className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {savingHousing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Enregistrer</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetHousingForm}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}

              {housings.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2">
                  <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">Aucun logement publié</p>
                  <p className="text-xs text-slate-500">
                    Ajoutez votre première chambre ou maison d’amicale pour les étudiants.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {housings.map((h) => {
                    const st = housingStatusMap[h.status || 'available'];
                    return (
                      <article
                        key={h.id}
                        className="bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-heading font-bold text-base text-slate-900 leading-snug">
                              {h.title}
                            </h3>
                            <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-bold">
                              {st?.label || h.status || 'Disponible'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span>{h.neighborhood}</span>
                          </p>
                          <div className="flex items-baseline gap-3 pt-1">
                            <span className="font-heading font-extrabold text-lg text-slate-900 tabular-nums">
                              {Number(h.price_fcfa || 0).toLocaleString('fr-FR')} FCFA
                            </span>
                            <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                              {h.available_spots ?? 0} place{(h.available_spots ?? 0) > 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => openEditHousing(h)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Modifier</span>
                          </button>
                          {confirmDelHousing === h.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteAmicaleHousing(h.id, partnerId);
                                setConfirmDelHousing(null);
                                setFeedback({ type: 'success', text: 'Logement supprimé.' });
                                await loadContext(true);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                            >
                              Confirmer
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDelHousing(h.id)}
                              className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                              aria-label="Supprimer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : tab === 'events' ? (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (showEventForm) resetEventForm();
                    else setShowEventForm(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
                >
                  {showEventForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{showEventForm ? 'Fermer le formulaire' : 'Ajouter un événement'}</span>
                </button>
              </div>

              {showEventForm && (
                <form
                  onSubmit={handleSaveEvent}
                  className="bg-white rounded-3xl border border-violet-200 p-5 sm:p-6 space-y-4"
                >
                  <h2 className="font-heading font-bold text-base text-slate-900">
                    {editingEventId ? "Modifier l'événement" : 'Nouvel événement'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelCls}>Titre *</label>
                      <input
                        required
                        value={eTitle}
                        onChange={(e) => setETitle(e.target.value)}
                        placeholder="Ex: Journée d’intégration UFR SET"
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Catégorie</label>
                      <select
                        value={eCategory}
                        onChange={(e) => setECategory(e.target.value)}
                        className={fieldCls}
                      >
                        {eventCategoryEntries.map(([val, meta]) => (
                          <option key={val} value={val}>
                            {meta?.label || val}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Lieu *</label>
                      <input
                        required
                        value={eLocation}
                        onChange={(e) => setELocation(e.target.value)}
                        placeholder="Ex: Amphithéâtre C, Terrain UIDT…"
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Date et heure *</label>
                      <input
                        required
                        type="datetime-local"
                        value={eStartsAt}
                        onChange={(e) => setEStartsAt(e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Tarif (FCFA, 0 = gratuit)</label>
                      <input
                        type="number"
                        min={0}
                        value={ePrice}
                        onChange={(e) => setEPrice(e.target.value)}
                        className={`${fieldCls} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Capacité max (0 = illimité)</label>
                      <input
                        type="number"
                        min={0}
                        value={eCapacity}
                        onChange={(e) => setECapacity(e.target.value)}
                        className={`${fieldCls} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Nom du contact</label>
                      <input
                        value={eContactName}
                        onChange={(e) => setEContactName(e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>WhatsApp</label>
                      <input
                        value={eWhatsapp}
                        onChange={(e) => setEWhatsapp(e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Numéro Wave</label>
                      <input
                        value={eWave}
                        onChange={(e) => setEWave(e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Numéro Orange Money</label>
                      <input
                        value={eOm}
                        onChange={(e) => setEOm(e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Affiche / bannière de l’événement (optionnel)</label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-violet-200 bg-violet-50 hover:bg-violet-100/70 text-violet-700 text-xs font-bold cursor-pointer w-fit transition-colors">
                        <ImagePlus className="w-4 h-4" />
                        <span>
                          {eBannerFile
                            ? eBannerFile.name
                            : eBannerUrl && !eRemoveBanner
                              ? 'Remplacer l’affiche'
                              : 'Choisir une image'}
                        </span>
                        <input
                          ref={eBannerInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="sr-only"
                          onChange={(ev) => {
                            const file = ev.target.files?.[0] || null;
                            if (eBannerPreview.startsWith('blob:')) {
                              URL.revokeObjectURL(eBannerPreview);
                            }
                            setEBannerFile(file);
                            setEBannerPreview(file ? URL.createObjectURL(file) : '');
                            if (file) setERemoveBanner(false);
                          }}
                        />
                      </label>
                      {(eBannerPreview || (eBannerUrl && !eRemoveBanner)) && (
                        <button
                          type="button"
                          onClick={() => {
                            clearEventBannerFile();
                            setERemoveBanner(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 w-fit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Retirer l’affiche</span>
                        </button>
                      )}
                    </div>
                    {(eBannerPreview || (eBannerUrl && !eRemoveBanner)) && (
                      <div className="mt-2.5 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 max-w-xs">
                        <img
                          src={eBannerPreview || eBannerUrl}
                          alt="Aperçu affiche événement"
                          className="w-full max-h-48 object-cover"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Description</label>
                    <textarea
                      rows={3}
                      value={eDesc}
                      onChange={(e) => setEDesc(e.target.value)}
                      placeholder="Programme, invités, modalités d’inscription…"
                      className={fieldCls}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingEvent}
                      className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {savingEvent && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Enregistrer</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetEventForm}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}

              {events.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2">
                  <CalendarDays className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">Aucun événement créé</p>
                  <p className="text-xs text-slate-500">
                    Annoncez votre prochain événement à tous les étudiants de l’UIDT.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {events.map((ev) => {
                    const st = eventStatusMap[ev.status || 'approved'];
                    const regCount = registrations.filter((r) => r.event_id === ev.id).length;
                    const waUrl = getEventWhatsAppShareUrl({ ...ev, partner });
                    return (
                      <article
                        key={ev.id}
                        className="bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5">
                          {ev.banner_url ? (
                            <img
                              src={ev.banner_url}
                              alt={ev.title || 'Affiche'}
                              className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-slate-200"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-2xl bg-violet-50 border border-violet-200 text-violet-700 flex items-center justify-center shrink-0">
                              <CalendarDays className="w-6 h-6" />
                            </div>
                          )}
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-heading font-bold text-base text-slate-900 leading-snug">
                                {ev.title}
                              </h3>
                              <span
                                className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                  ev.status === 'cancelled'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-violet-50 text-violet-700 border-violet-200'
                                }`}
                              >
                                {st?.label || ev.status || 'Publié'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">
                              {ev.location}
                              {ev.starts_at
                                ? ` · ${new Date(ev.starts_at).toLocaleDateString('fr-FR', {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}`
                                : ''}
                            </p>
                            <div className="flex items-center gap-3 text-xs pt-0.5 flex-wrap">
                              <span className="font-extrabold text-slate-900 tabular-nums">
                                {Number(ev.price_fcfa || 0) === 0
                                  ? 'Gratuit'
                                  : `${Number(ev.price_fcfa).toLocaleString('fr-FR')} FCFA`}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedEventFilter(ev.id);
                                  selectTab('registrations');
                                }}
                                className="text-violet-700 font-bold hover:underline tabular-nums"
                              >
                                {regCount} inscrit{regCount > 1 ? 's' : ''}
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap pt-3 border-t border-slate-100">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 text-emerald-700 text-xs font-bold transition-colors"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                            <Link
                              href={`/evenement/${ev.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Voir</span>
                            </Link>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditEvent(ev)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Modifier</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const next = ev.status === 'cancelled' ? 'approved' : 'cancelled';
                                await updateAmicaleEventStatus(partnerId, ev.id, next);
                                await loadContext(true);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                            >
                              {ev.status === 'cancelled' ? 'Réactiver' : 'Annuler'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : tab === 'registrations' ? (
            <section className="w-full max-w-full min-w-0 bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <label htmlFor="amicale-reg-filter" className="text-xs font-bold text-slate-600 shrink-0">
                    Événement :
                  </label>
                  <select
                    id="amicale-reg-filter"
                    value={selectedEventFilter}
                    onChange={(e) => setSelectedEventFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 max-w-full min-w-0"
                  >
                    <option value="all">Tous ({registrations.length})</option>
                    {events.map((ev) => {
                      const cnt = registrations.filter((r) => r.event_id === ev.id).length;
                      return (
                        <option key={ev.id} value={ev.id}>
                          {ev.title} ({cnt})
                        </option>
                      );
                    })}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleExportRegistrationsCsv}
                  disabled={filteredRegistrations.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 transition-colors shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exporter CSV</span>
                </button>
              </div>
              {filteredRegistrations.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <Users className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">Aucune inscription</p>
                  <p className="text-xs text-slate-500">
                    Les inscriptions étudiantes apparaîtront ici en temps réel.
                  </p>
                </div>
              ) : (
                <div className="w-full max-w-full min-w-0 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Étudiant</th>
                        <th className="px-5 py-3 hidden sm:table-cell">Événement</th>
                        <th className="px-5 py-3">Statut</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredRegistrations.map((reg) => {
                        const phone = formatSenegalPhone(reg.student_phone || '');
                        return (
                          <tr key={reg.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3">
                              <p className="font-bold text-slate-900">
                                {reg.student_name || 'Étudiant'}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                                <span>{reg.student_phone || reg.student_email || '—'}</span>
                                {phone && (
                                  <>
                                    <a
                                      href={`tel:${phone}`}
                                      aria-label="Appeler"
                                      className="text-emerald-600 hover:underline"
                                    >
                                      <Phone className="w-3 h-3 inline" />
                                    </a>
                                    <a
                                      href={`https://wa.me/${phone}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label="WhatsApp"
                                      className="text-emerald-600 hover:underline"
                                    >
                                      <MessageCircle className="w-3 h-3 inline" />
                                    </a>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="px-5 py-3 text-slate-600 hidden sm:table-cell">
                              {eventMap.get(reg.event_id || '') || 'Événement'}
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                  reg.status === 'confirmed'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : reg.status === 'cancelled'
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {reg.status === 'confirmed'
                                  ? 'Confirmée'
                                  : reg.status === 'cancelled'
                                    ? 'Annulée'
                                    : 'En attente'}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right">
                              <div className="inline-flex gap-1.5">
                                {reg.status !== 'confirmed' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await updateEventRegistrationStatus(reg.id, 'confirmed');
                                      await loadContext(true);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                                  >
                                    Confirmer
                                  </button>
                                )}
                                {reg.status !== 'cancelled' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await updateEventRegistrationStatus(reg.id, 'cancelled');
                                      await loadContext(true);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-semibold"
                                  >
                                    Annuler
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : tab === 'donations' ? (
            <div className="space-y-5">
              {partner && partner.is_verified === false && (
                <div className="px-4 py-3 rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 text-xs font-semibold flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Votre amicale doit être marquée comme vérifiée par l’administration Campus Market
                    avant de pouvoir publier une nouvelle collecte de dons.
                  </span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (showDonationForm) resetDonationForm();
                    else {
                      resetDonationForm();
                      setShowDonationForm(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  {showDonationForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>
                    {showDonationForm ? 'Fermer le formulaire' : 'Nouvelle campagne de don'}
                  </span>
                </button>
              </div>

              {showDonationForm && (
                <form
                  onSubmit={handleSaveDonation}
                  className="bg-white rounded-3xl border border-rose-200 p-5 sm:p-6 space-y-4"
                >
                  <h2 className="font-heading font-bold text-base text-slate-900">
                    {editingDonationId ? 'Modifier la collecte' : 'Nouvelle collecte solidaire'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelCls}>Titre de la campagne *</label>
                      <input
                        required
                        value={dTitle}
                        onChange={(e) => setDTitle(e.target.value)}
                        placeholder="Ex: Caisse sociale Ramadan 2026"
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Catégorie</label>
                      <select
                        value={dCategory}
                        onChange={(e) => setDCategory(e.target.value)}
                        className={fieldCls}
                      >
                        {donationCategoryEntries.map(([val, meta]) => (
                          <option key={val} value={val}>
                            {meta?.label || val}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Objectif (FCFA, 0 = libre)</label>
                      <input
                        type="number"
                        min={0}
                        value={dGoal}
                        onChange={(e) => setDGoal(e.target.value)}
                        className={`${fieldCls} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Date de fin (optionnel)</label>
                      <input
                        type="datetime-local"
                        value={dEndsAt}
                        onChange={(e) => setDEndsAt(e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Responsable / contact</label>
                      <input
                        value={dContactName}
                        onChange={(e) => setDContactName(e.target.value)}
                        placeholder="Ex: Trésorier UFR SET"
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>WhatsApp</label>
                      <input
                        value={dWhatsapp}
                        onChange={(e) => setDWhatsapp(e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Numéro Wave</label>
                      <input
                        value={dWave}
                        onChange={(e) => setDWave(e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Numéro Orange Money</label>
                      <input
                        value={dOm}
                        onChange={(e) => setDOm(e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    {editingDonationId && (
                      <div>
                        <label className={labelCls}>Statut</label>
                        <select
                          value={dStatus}
                          onChange={(e) => setDStatus(e.target.value)}
                          className={fieldCls}
                        >
                          <option value="active">Active</option>
                          <option value="paused">En pause</option>
                          <option value="completed">Clôturée</option>
                        </select>
                      </div>
                    )}
                    <div>
                      <label className={labelCls}>Instructions de paiement</label>
                      <input
                        value={dInstructions}
                        onChange={(e) => setDInstructions(e.target.value)}
                        placeholder="Ex: Indiquer la référence en motif Wave"
                        className={fieldCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Visuel de la collecte (optionnel)</label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100/70 text-rose-700 text-xs font-bold cursor-pointer w-fit transition-colors">
                        <ImagePlus className="w-4 h-4" />
                        <span>
                          {dBannerFile
                            ? dBannerFile.name
                            : dBannerUrl && !dRemoveBanner
                              ? 'Remplacer le visuel'
                              : 'Choisir une image'}
                        </span>
                        <input
                          ref={dBannerInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="sr-only"
                          onChange={(ev) => {
                            const file = ev.target.files?.[0] || null;
                            if (dBannerPreview.startsWith('blob:')) {
                              URL.revokeObjectURL(dBannerPreview);
                            }
                            setDBannerFile(file);
                            setDBannerPreview(file ? URL.createObjectURL(file) : '');
                            if (file) setDRemoveBanner(false);
                          }}
                        />
                      </label>
                      {(dBannerPreview || (dBannerUrl && !dRemoveBanner)) && (
                        <button
                          type="button"
                          onClick={() => {
                            clearDonationBannerFile();
                            setDRemoveBanner(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 w-fit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Retirer</span>
                        </button>
                      )}
                    </div>
                    {(dBannerPreview || (dBannerUrl && !dRemoveBanner)) && (
                      <div className="mt-2.5 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 max-w-xs">
                        <img
                          src={dBannerPreview || dBannerUrl}
                          alt="Aperçu visuel collecte"
                          className="w-full max-h-48 object-cover"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Description & objectif social</label>
                    <textarea
                      rows={3}
                      value={dDesc}
                      onChange={(e) => setDDesc(e.target.value)}
                      placeholder="Expliquez à quoi serviront les fonds collectés…"
                      className={fieldCls}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingDonation}
                      className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {savingDonation && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Enregistrer</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetDonationForm}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}

              {donations.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2">
                  <HeartHandshake className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">Aucune campagne de don</p>
                  <p className="text-xs text-slate-500">
                    Lancez une collecte solidaire pour les étudiants et suivez chaque don Wave / OM.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {donations.map((don) => {
                    const st = donationStatusMap[don.status || 'active'];
                    const donPledges = donationPledges.filter((p) => p.donation_id === don.id);
                    const donConfirmed = donPledges
                      .filter((p) => p.status === 'confirmed')
                      .reduce((s, p) => s + (Number(p.amount_fcfa) || 0), 0);
                    const donPendingCount = donPledges.filter((p) => p.status === 'pending').length;
                    const goal = Number(don.goal_amount_fcfa) || 0;
                    const pct = goal > 0 ? Math.min(100, Math.round((donConfirmed / goal) * 100)) : 0;
                    const waUrl = getDonationWhatsAppShareUrl({ ...don, partner });
                    return (
                      <article
                        key={don.id}
                        className="bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-heading font-bold text-base text-slate-900 leading-snug">
                              {don.title}
                            </h3>
                            <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                              {st?.label || don.status || 'Active'}
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex items-baseline justify-between gap-2 text-xs">
                              <span className="font-extrabold text-slate-900 tabular-nums">
                                {donConfirmed.toLocaleString('fr-FR')} FCFA
                              </span>
                              <span className="text-slate-500 tabular-nums">
                                {goal > 0 ? `/ ${goal.toLocaleString('fr-FR')} FCFA (${pct}%)` : 'Objectif libre'}
                              </span>
                            </div>
                            {goal > 0 && (
                              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full bg-rose-500 rounded-full transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {donPledges.filter((p) => p.status === 'confirmed').length} don(s) confirmé(s)
                              {donPendingCount > 0 ? ` · ${donPendingCount} en attente` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 flex-wrap pt-3 border-t border-slate-100">
                          <div className="flex items-center gap-1.5">
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 text-emerald-700 text-xs font-bold"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedDonationFilter(don.id)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100/70 text-rose-700 text-xs font-bold"
                            >
                              Promesses ({donPledges.length})
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditDonation(don)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Modifier</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Table des promesses de dons */}
              <section className="w-full max-w-full min-w-0 bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <label
                      htmlFor="amicale-don-filter"
                      className="text-xs font-bold text-slate-600 shrink-0"
                    >
                      Collecte :
                    </label>
                    <select
                      id="amicale-don-filter"
                      value={selectedDonationFilter}
                      onChange={(e) => setSelectedDonationFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 max-w-full min-w-0"
                    >
                      <option value="all">Toutes ({donationPledges.length})</option>
                      {donations.map((don) => {
                        const cnt = donationPledges.filter((p) => p.donation_id === don.id).length;
                        return (
                          <option key={don.id} value={don.id}>
                            {don.title} ({cnt})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportPledgesCsv}
                    disabled={filteredPledges.length === 0}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exporter CSV</span>
                  </button>
                </div>

                {filteredPledges.length === 0 ? (
                  <p className="p-8 text-center text-xs text-slate-500">
                    Aucune promesse de don reçue pour le moment.
                  </p>
                ) : (
                  <div className="w-full max-w-full min-w-0 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Donateur</th>
                          <th className="px-5 py-3 hidden sm:table-cell">Collecte</th>
                          <th className="px-5 py-3">Montant</th>
                          <th className="px-5 py-3">Statut</th>
                          <th className="px-5 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredPledges.map((pl) => {
                          const phone = formatSenegalPhone(pl.donor_phone || '');
                          return (
                            <tr key={pl.id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3">
                                <p className="font-bold text-slate-900">
                                  {pl.donor_name || 'Donateur'}
                                  {pl.is_anonymous ? ' (anonyme)' : ''}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                                  <span>{pl.donor_phone || pl.reference || '—'}</span>
                                  {phone && (
                                    <>
                                      <a
                                        href={`tel:${phone}`}
                                        aria-label="Appeler"
                                        className="text-emerald-600 hover:underline"
                                      >
                                        <Phone className="w-3 h-3 inline" />
                                      </a>
                                      <a
                                        href={`https://wa.me/${phone}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label="WhatsApp"
                                        className="text-emerald-600 hover:underline"
                                      >
                                        <MessageCircle className="w-3 h-3 inline" />
                                      </a>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td className="px-5 py-3 text-slate-600 hidden sm:table-cell">
                                {donationMap.get(pl.donation_id || '') || 'Collecte'}
                              </td>
                              <td className="px-5 py-3 font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                                {Number(pl.amount_fcfa || 0).toLocaleString('fr-FR')} F
                              </td>
                              <td className="px-5 py-3">
                                <span
                                  className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                    pl.status === 'confirmed'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : pl.status === 'cancelled'
                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}
                                >
                                  {pl.status === 'confirmed'
                                    ? 'Confirmé'
                                    : pl.status === 'cancelled'
                                      ? 'Annulé'
                                      : 'En attente'}
                                </span>
                              </td>
                              <td className="px-5 py-3 text-right">
                                <div className="inline-flex gap-1.5">
                                  {pl.status !== 'confirmed' && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await updateDonationPledgeStatus(pl.id, 'confirmed');
                                        await loadContext(true);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                                    >
                                      Confirmer
                                    </button>
                                  )}
                                  {pl.status !== 'cancelled' && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await updateDonationPledgeStatus(pl.id, 'cancelled');
                                        await loadContext(true);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-semibold"
                                    >
                                      Annuler
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <>
            <form
              onSubmit={handleSaveCoords}
              className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4 max-w-3xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelCls}>Région / UFR</label>
                  <input
                    value={coordRegion}
                    onChange={(e) => setCoordRegion(e.target.value)}
                    placeholder="Ex: UFR SET, Thiès…"
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Emplacement du bureau</label>
                  <input
                    value={coordBureau}
                    onChange={(e) => setCoordBureau(e.target.value)}
                    placeholder="Ex: Campus social, Pavillon B"
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>WhatsApp</label>
                  <input
                    value={coordWhatsapp}
                    onChange={(e) => setCoordWhatsapp(e.target.value)}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Avantage membres</label>
                  <input
                    value={coordPerk}
                    onChange={(e) => setCoordPerk(e.target.value)}
                    placeholder="Ex: Réduction sur les sorties"
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Numéro Wave</label>
                  <input
                    value={coordWave}
                    onChange={(e) => setCoordWave(e.target.value)}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Numéro Orange Money</label>
                  <input
                    value={coordOm}
                    onChange={(e) => setCoordOm(e.target.value)}
                    className={fieldCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Présentation de l’amicale</label>
                <textarea
                  rows={4}
                  value={coordDesc}
                  onChange={(e) => setCoordDesc(e.target.value)}
                  placeholder="Mission, activités, horaires de permanence…"
                  className={fieldCls}
                />
              </div>
              <button
                type="submit"
                disabled={savingCoords}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {savingCoords ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Enregistrer les coordonnées</span>
              </button>
            </form>

            <form
              id="amicale-password-section"
              onSubmit={handleChangePassword}
              className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4 max-w-3xl mt-5"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm text-slate-900">
                    Changer le mot de passe
                  </h3>
                  <p className="text-xs text-slate-500">
                    Minimum 8 caractères. Protégez l’accès partagé de votre amicale.
                  </p>
                </div>
              </div>

              {passwordFeedback && (
                <div
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
                    passwordFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {passwordFeedback.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelCls} htmlFor="amicale-new-password">
                    Nouveau mot de passe
                  </label>
                  <input
                    id="amicale-new-password"
                    type="password"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 caractères"
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="amicale-confirm-password">
                    Confirmer le mot de passe
                  </label>
                  <input
                    id="amicale-confirm-password"
                    type="password"
                    minLength={8}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Répétez le mot de passe"
                    className={fieldCls}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold disabled:opacity-50 transition-colors"
              >
                {savingPassword ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                <span>Mettre à jour le mot de passe</span>
              </button>
            </form>

            {/* Carte Service client & Support WhatsApp bien visible */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-5 sm:p-6 max-w-3xl mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="font-heading font-extrabold text-sm text-emerald-950">
                    Service client Campus Market
                  </h3>
                  <p className="text-xs text-emerald-800 leading-snug">
                    Besoin d’aide pour vos logements, événements, dons ou votre compte amicale ? Écrivez-nous sur WhatsApp ({SUPPORT_CONFIG.phoneDisplay}).
                  </p>
                </div>
              </div>
              <a
                href={`https://wa.me/${SUPPORT_CONFIG.phoneRaw}?text=${encodeURIComponent(
                  `Bonjour le service client Campus Market ! Je contacte le support pour l’amicale (${partner?.name || 'Espace Amicale'}).`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-extrabold shadow-xs transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Contacter le support</span>
              </a>
            </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
