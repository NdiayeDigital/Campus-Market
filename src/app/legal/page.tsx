import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ABOUT_DATA, TERMS_DATA, PRIVACY_DATA } from '@/content/legal-content';

interface LegalDoc {
  title?: string;
  updatedAt?: string;
  sections?: Array<{ title?: string; heading?: string; content?: string; body?: string }>;
}

export default function LegalPage() {
  const docs: LegalDoc[] = [
    ABOUT_DATA as LegalDoc,
    TERMS_DATA as LegalDoc,
    PRIVACY_DATA as LegalDoc,
  ];

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-6 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour au catalogue</span>
      </Link>

      <h1 className="font-heading font-extrabold text-2xl text-slate-900">
        Mentions légales & Conditions d’utilisation
      </h1>

      <div className="space-y-6">
        {docs.map((doc, idx) => (
          <section
            key={idx}
            className="bg-white rounded-2xl border border-slate-100 shadow-card p-5 space-y-3"
          >
            <h2 className="font-heading font-bold text-lg text-slate-900">{doc.title}</h2>
            {doc.updatedAt && (
              <p className="text-xs text-slate-400">Dernière mise à jour : {doc.updatedAt}</p>
            )}
            <div className="space-y-3">
              {(doc.sections || []).map((sec, sIdx) => (
                <div key={sIdx}>
                  {(sec.title || sec.heading) && (
                    <h3 className="font-semibold text-sm text-slate-800">
                      {sec.title || sec.heading}
                    </h3>
                  )}
                  {(sec.content || sec.body) && (
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line mt-1">
                      {sec.content || sec.body}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
