import Stripe from 'stripe';

// Server-only Stripe client.
// Required env vars:
// - STRIPE_SECRET_KEY
// Optional:
// - STRIPE_WEBHOOK_SECRET
// - STRIPE_PRICE_ID (Price Stripe unique, ex. 49 CAD/mois)

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY manquant');
  return new Stripe(key, {
    apiVersion: '2025-01-27' as any,
    typescript: true,
  });
}

/** Un seul plan : même prix pour toutes les organisations (marque ou agence). */
export const SINGLE_PLAN = {
  key: 'AQERA_SUBSCRIPTION' as const,
  label: 'Abonnement AQERA',
  amountCents: 4900,
  currency: 'cad' as const,
};

// Prefer Price ID from Stripe Dashboard (prod / test).
// If absent, checkout uses price_data (dev-friendly).
export const PRICE_ID_ENV = {
  AQERA_SUBSCRIPTION: process.env.STRIPE_PRICE_ID,
} as const;

export type BillingPlanKey = keyof typeof PRICE_ID_ENV;

export function getPlanFromKey(_key: BillingPlanKey) {
  return SINGLE_PLAN;
}

export function trialDays(): number {
  const raw = process.env.STRIPE_TRIAL_DAYS;
  const n = raw ? parseInt(raw, 10) : 7;
  return Number.isFinite(n) && n >= 0 ? n : 7;
}
