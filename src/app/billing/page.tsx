'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';

type PlanKey =
  | 'BRAND_STARTER'
  | 'BRAND_PRO'
  | 'BRAND_ELITE'
  | 'AGENCY_STARTER'
  | 'AGENCY_PRO'
  | 'AGENCY_ELITE';

const PLANS: { key: PlanKey; title: string; price: string; subtitle: string }[] = [
  { key: 'BRAND_STARTER', title: 'Brand Starter', price: '79$/mois', subtitle: 'Pour 1 marque' },
  { key: 'BRAND_PRO', title: 'Brand Pro', price: '149$/mois', subtitle: 'Plus de missions, reporting' },
  { key: 'BRAND_ELITE', title: 'Brand Élite', price: '249$/mois', subtitle: 'Priorité + options avancées' },
  { key: 'AGENCY_STARTER', title: 'Agency Starter', price: '199$/mois', subtitle: 'Multi-marques (petite agence)' },
  { key: 'AGENCY_PRO', title: 'Agency Pro', price: '249$/mois', subtitle: 'Optimisation + reporting' },
  { key: 'AGENCY_ELITE', title: 'Agency Élite', price: '499$/mois', subtitle: 'Gros volume + support premium' },
];

export default function BillingPage() {
  const [loadingKey, setLoadingKey] = useState<PlanKey | null>(null);
  const canceled = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('canceled') === '1';
  }, []);

  const startCheckout = async (planKey: PlanKey) => {
    setLoadingKey(planKey);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Erreur');
      if (data?.url) window.location.href = data.url;
    } catch (e: any) {
      alert(e?.message ?? 'Impossible de démarrer le paiement');
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <main className="aq-main min-h-screen p-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-white">Abonnements</h1>
          <Link href="/" className="text-sm text-[rgb(var(--aq-accent))] hover:underline">
            Retour
          </Link>
        </div>

        <p className="text-sm text-white/60 mt-2">
          Trial <b>14 jours</b> avec carte bancaire (Stripe). Annulation possible avant la fin du trial.
        </p>

        {canceled ? (
          <div className="mt-4 aq-alert-warning">
            Paiement annulé.
          </div>
        ) : null}

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {PLANS.map((p) => (
            <div key={p.key} className="aq-stat-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-extrabold text-white">{p.title}</div>
                  <div className="text-sm text-white/60 mt-1">{p.subtitle}</div>
                </div>
                <div className="font-black text-white">{p.price}</div>
              </div>

              <button
                onClick={() => startCheckout(p.key)}
                disabled={loadingKey !== null}
                className="mt-4 w-full aq-btn-primary"
              >
                {loadingKey === p.key ? 'Redirection…' : 'Démarrer le trial'}
              </button>
            </div>
          ))}
        </div>

        <div className="mt-8 text-xs text-white/50">
          <div className="font-semibold">Config Stripe (web)</div>
          <ul className="list-disc pl-4 mt-2 space-y-1">
            <li>STRIPE_SECRET_KEY (server)</li>
            <li>NEXT_PUBLIC_API_BASE_URL (client → backend)</li>
            <li>Optionnel : PRICE_ID_* (si tu crées tes Prices dans Stripe)</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
