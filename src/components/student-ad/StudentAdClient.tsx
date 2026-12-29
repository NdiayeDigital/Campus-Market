'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Megaphone,
  Upload,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { STUDENT_AD_CONFIG } from '@/config/announcements';
import { SUPPORT_CONFIG } from '@/config/support';
import { isValidSenegalPhone } from '@/utils/security';
import { compressImageToBlob } from '@/utils/image-compressor';
import { uploadMediaFile } from '@/services/storage-service';
import { supabase } from '@/services/supabase';

export function StudentAdClient() {
  const { setCartOpen, setCheckoutOpen } = useApp();

  const [step, setStep] = useState<'form' | 'payment_confirm' | 'submitted'>('form');
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [operator, setOperator] = useState('Wave');
  const [txnRef, setTxnRef] = useState('');
  const [createdAdId, setCreatedAdId] = useState<string | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Ferme toute modale panier / checkout restée ouverte à l'arrivée sur /student-ad
  useEffect(() => {
    setCartOpen(false);
    setCheckoutOpen(false);
  }, [setCartOpen, setCheckoutOpen]);

  const handleFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Veuillez sélectionner un fichier image valide (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("L'image ne doit pas dépasser 8 Mo.");
      return;
    }
    setError('');
    setImageFile(file);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (prenom.trim().length < 2) {
      setError('Veuillez renseigner votre prénom.');
      return;
    }
    if (nom.trim().length < 2) {
      setError('Veuillez renseigner votre nom.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail.trim())) {
      setError('Veuillez renseigner une adresse email valide.');
      return;
    }
    if (!isValidSenegalPhone(telephone.trim())) {
      setError('Numéro sénégalais à 9 chiffres requis (ex: 77 123 45 67).');
      return;
    }
    if (!imageFile) {
      setError("L'affiche 16:9 est obligatoire.");
      return;
    }

    // Pré-ouverture synchrone pour éviter le blocage anti-popup iOS/Android
    let payWin: Window | null = null;
    try {
      payWin = window.open('about:blank', '_blank');
    } catch {
      payWin = null;
    }

    setSubmitting(true);
    try {
      let blob: Blob = imageFile;
      try {
        const res = await compressImageToBlob(imageFile, {
          maxWidth: 1280,
          maxHeight: 720,
          quality: 0.8,
          format: 'webp',
        });
        blob = res.blob;
      } catch {
        blob = imageFile;
      }

      let uploadedUrl = '';
      try {
        uploadedUrl =
          (await uploadMediaFile(blob, {
            folder: 'student_announcements',
            filename: `ad_${nom.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}_${Date.now()}`,
            maxWidth: 1280,
            maxHeight: 720,
            quality: 0.8,
            context: 'carousel',
          })) || '';
      } catch {
        const path = `student_announcements/${Date.now()}_ad.webp`;
        const { error: upErr } = await supabase.storage
          .from('product-images')
          .upload(path, blob, { contentType: 'image/webp', upsert: true });
        if (!upErr) {
          const { data } = supabase.storage.from('product-images').getPublicUrl(path);
          uploadedUrl = data?.publicUrl || '';
        }
      }

      const insertedId = crypto.randomUUID();
      const payload = {
        id: insertedId,
        nom: nom.trim(),
        prenom: prenom.trim(),
        student_email: studentEmail.trim(),
        telephone: telephone.trim(),
        title: title.trim() || `Annonce ${prenom.trim()} ${nom.trim()}`,
        description: description.trim() || null,
        image_url: uploadedUrl,
        duration_days: STUDENT_AD_CONFIG.durationDays,
        amount: STUDENT_AD_CONFIG.price,
        payment_link: STUDENT_AD_CONFIG.paymentLink,
        status: 'paiement_en_attente',
        payment_status: 'pending',
      };

      const { error: insErr } = await supabase
        .from('student_announcements')
        .insert([payload]);

      if (insErr) {
        const isColErr =
          insErr.code === '42703' ||
          /telephone|payment_status|column|schema cache/i.test(insErr.message || '');
        if (!isColErr) throw insErr;
        const { error: legErr } = await supabase.from('student_announcements').insert([
          {
            id: insertedId,
            nom: payload.nom,
            prenom: payload.prenom,
            student_email: payload.student_email,
            title: payload.title,
            description: payload.description || `Tél: ${payload.telephone}`,
            image_url: payload.image_url,
            duration_days: payload.duration_days,
            amount: payload.amount,
            payment_link: payload.payment_link,
            status: payload.status,
          },
        ]);
        if (legErr) throw legErr;
      }

      setCreatedAdId(insertedId);
      setStep('payment_confirm');

      if (payWin && !payWin.closed) {
        try {
          payWin.opener = null;
          payWin.location.href = STUDENT_AD_CONFIG.paymentLink;
          setPopupBlocked(false);
        } catch {
          setPopupBlocked(true);
        }
      } else {
        setPopupBlocked(true);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (payWin && !payWin.closed) {
        try {
          payWin.close();
        } catch {}
      }
      setError(
        err instanceof Error
          ? `Erreur lors de l'enregistrement : ${err.message}`
          : "Impossible d'enregistrer votre annonce pour le moment.",
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdAdId) return;
    setError('');
    setSubmitting(true);
    try {
      const { error: rpcErr } = await supabase.rpc('confirm_student_ad_payment', {
        p_ad_id: createdAdId,
        p_txn_ref: txnRef.trim() || null,
        p_operator: operator,
      });
      if (rpcErr) throw rpcErr;
      setStep('submitted');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const ref = createdAdId.slice(0, 8).toUpperCase();
      setError(
        `Confirmation automatique indisponible (${err instanceof Error ? err.message : 'erreur'}). Envoyez la référence #${ref} sur WhatsApp.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const shortRef = createdAdId ? createdAdId.slice(0, 8).toUpperCase() : '';
  const waMsg = encodeURIComponent(
    `Bonjour Campus Market ! Aide paiement annonce (réf: ${shortRef || 'en cours'}, 250 FCFA).`,
  );

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-6 py-6 space-y-5">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour au catalogue</span>
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-7 space-y-5">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
          <div className="w-11 h-11 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-heading font-extrabold text-xl text-slate-900">
              Faire passer une annonce
            </h1>
            <p className="text-xs text-slate-500">
              Carrousel 16:9 d’accueil • 250 FCFA pour 5 jours
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1.5"
          >
            <p>{error}</p>
            <a
              href={`https://wa.me/${SUPPORT_CONFIG.phoneRaw}?text=${waMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-bold text-emerald-700 hover:underline"
            >
              Contacter le support WhatsApp →
            </a>
          </div>
        )}

        {step === 'submitted' ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h2 className="font-heading font-extrabold text-lg text-slate-900">
                Annonce transmise à l’administrateur
              </h2>
              <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
                Elle sera diffusée sur le carrousel 16:9 pendant 5 jours dès validation du paiement.
              </p>
            </div>
            <Link
              href="/"
              className="inline-block px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold"
            >
              Retour aux offres
            </Link>
          </div>
        ) : step === 'payment_confirm' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
              <p className="font-bold text-sm">
                Étape 2 : Finalisez votre paiement (250 FCFA)
              </p>
              <p>
                {popupBlocked
                  ? 'Le navigateur a bloqué l’ouverture automatique de SasPay. Cliquez sur le bouton ci-dessous.'
                  : 'Si SasPay ne s’est pas ouvert, utilisez le bouton ci-dessous puis confirmez votre référence.'}
              </p>
              {shortRef && <p className="font-bold">Référence annonce : #{shortRef}</p>}
            </div>

            <a
              href={STUDENT_AD_CONFIG.paymentLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-heading font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Payer 250 FCFA sur SasPay</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(STUDENT_AD_CONFIG.paymentLink);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch {}
                }}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copied ? 'Lien copié !' : 'Copier le lien'}</span>
              </button>
              <a
                href={`https://wa.me/${SUPPORT_CONFIG.phoneRaw}?text=${waMsg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center"
              >
                Aide WhatsApp
              </a>
            </div>

            <form
              onSubmit={handleConfirm}
              className="pt-3 border-t border-slate-100 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={operator}
                  onChange={(e) => setOperator(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50"
                >
                  <option value="Wave">Wave</option>
                  <option value="Orange Money">Orange Money</option>
                  <option value="SasPay">SasPay</option>
                </select>
                <input
                  value={txnRef}
                  onChange={(e) => setTxnRef(e.target.value)}
                  placeholder="Référence transaction (optionnel)"
                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>J’ai payé 250 FCFA — Envoyer à l’admin</span>
              </button>
            </form>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Prénom *</label>
                <input
                  required
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nom *</label>
                <input
                  required
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email étudiant *
                </label>
                <input
                  required
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="nom@univ-thies.sn"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Téléphone *
                </label>
                <input
                  required
                  type="tel"
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  placeholder="77 123 45 67"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Titre de l’annonce
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Tournoi de football UFR SES"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description (optionnel)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Affiche 16:9 *
              </label>
              <label className="block relative w-full aspect-[16/9] rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-primary cursor-pointer overflow-hidden flex items-center justify-center">
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleFile(e.target.files?.[0] || null)}
                />
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Aperçu de l’affiche"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-4 space-y-1.5">
                    <Upload className="w-6 h-6 text-amber-600 mx-auto" />
                    <p className="text-xs font-bold text-slate-800">
                      Appuyez pour choisir votre affiche 16:9
                    </p>
                    <p className="text-[11px] text-slate-500">PNG, JPG ou WebP • max 8 Mo</p>
                  </div>
                )}
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-heading font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Lancer l’annonce (250 FCFA)</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
