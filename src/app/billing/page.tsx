'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { billingCreateCheckoutSession } from '@/lib/api';
import { getUser } from '@/lib/auth';

/**
 * Intégration Stripe :
 * - Recommandé : Payment Link créé dans Stripe Dashboard → variable NEXT_PUBLIC_STRIPE_PAYMENT_LINK_URL
 *   (redirection directe vers buy.stripe.com, aucun appel API Next requis pour ouvrir le checkout).
 * - Alternative : laisser cette variable vide et utiliser /api/stripe/checkout + STRIPE_SECRET_KEY + STRIPE_PRICE_ID.
 */
const PAYMENT_LINK =
  (process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK_URL as string | undefined)?.trim() || '';
const FORCE_API_CHECKOUT = (process.env.NEXT_PUBLIC_STRIPE_FORCE_API_CHECKOUT ?? '0') === '1';

export default function BillingPage() {
  const [loading, setLoading] = useState(false);
  const user = getUser();
  const role = (user?.role || '').toUpperCase();
  const isBusinessAccount = role === 'BRAND' || role === 'BRAND_OWNER' || role === 'BRAND_STAFF' || role === 'AGENCY';
  const canceled = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('canceled') === '1';
  }, []);
  const required = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('required') === '1';
  }, []);

  const startCheckout = async () => {
    setLoading(true);
    try {
      // If FORCE_API_CHECKOUT=1, we always use /api/stripe/checkout (trial managed by code).
      // For brand/agency accounts we prefer backend-auth checkout to enforce one-time trial.
      if (isBusinessAccount) {
        const data = await billingCreateCheckoutSession();
        if (data?.url) window.location.href = data.url;
        return;
      }
      if (PAYMENT_LINK && !FORCE_API_CHECKOUT) {
        window.location.href = PAYMENT_LINK;
        return;
      }
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planKey: 'AQERA_SUBSCRIPTION' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Erreur');
      if (data?.url) window.location.href = data.url;
    } catch (e: any) {
      alert(e?.message ?? 'Impossible de démarrer le paiement');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="aq-main min-h-screen p-6">
      <div className="mx-auto max-w-lg">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900">Abonnement</h1>
          <Link href="/" className="text-sm text-[rgb(var(--aq-accent))] hover:underline">
            Retour
          </Link>
        </div>

        <p className="text-sm text-slate-500 mt-2">
          Un seul plan : <b>49&nbsp;$&nbsp;CAD</b> / mois. Essai gratuit de <b>7 jours</b> (carte requise). Tu peux
          annuler avant la fin de l&apos;essai.
        </p>

        {canceled ? <div className="mt-4 aq-alert-warning">Paiement annulé.</div> : null}
        {required ? (
          <div className="mt-4 aq-alert-warning">
            Un abonnement actif est requis pour utiliser le dashboard marque et créer des campagnes.
          </div>
        ) : null}

        <div className="mt-6 aq-stat-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-extrabold text-slate-900">AQERA</div>
              <div className="text-sm text-slate-500 mt-1">Marques et agences — même formule</div>
            </div>
            <div className="font-black text-slate-900">49$/mois</div>
          </div>

          <button
            onClick={() => startCheckout()}
            disabled={loading}
            className="mt-4 w-full aq-btn-primary"
          >
            {loading ? 'Redirection…' : "Démarrer l'essai gratuit"}
          </button>
        </div>

        {process.env.NODE_ENV === 'development' ? (
          <div className="mt-8 text-xs text-slate-400">
            <div className="font-semibold">Config (dev)</div>
            <ul className="list-disc pl-4 mt-2 space-y-1">
              <li>
                Payment Link : <code className="text-slate-600">NEXT_PUBLIC_STRIPE_PAYMENT_LINK_URL</code>
              </li>
              <li>
                Ou Checkout API : <code className="text-slate-600">STRIPE_SECRET_KEY</code> +{' '}
                <code className="text-slate-600">STRIPE_PRICE_ID</code>
              </li>
            </ul>
          </div>
        ) : null}
      </div>
    </main>
  );
}
