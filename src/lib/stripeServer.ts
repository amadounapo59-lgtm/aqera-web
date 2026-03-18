import Stripe from 'stripe';

// Server-only Stripe client.
// Required env vars:
// - STRIPE_SECRET_KEY
// Optional:
// - STRIPE_WEBHOOK_SECRET

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY manquant');
  return new Stripe(key, {
    apiVersion: '2025-01-27' as any,
    typescript: true,
  });
}

export const BILLING_PLANS = {
  BRAND: {
    STARTER: { label: 'Brand Starter', amountCents: 7900 },
    PRO: { label: 'Brand Pro', amountCents: 14900 },
    ELITE: { label: 'Brand Elite', amountCents: 24900 },
  },
  AGENCY: {
    STARTER: { label: 'Agency Starter', amountCents: 19900 },
    PRO: { label: 'Agency Pro', amountCents: 24900 },
    ELITE: { label: 'Agency Elite', amountCents: 49900 },
  },
} as const;

// Prefer Price IDs if you create prices in Stripe Dashboard.
// If absent, we will create a product+price on the fly (test/dev friendly).
export const PRICE_ID_ENV = {
  BRAND_STARTER: process.env.STRIPE_PRICE_BRAND_STARTER,
  BRAND_PRO: process.env.STRIPE_PRICE_BRAND_PRO,
  BRAND_ELITE: process.env.STRIPE_PRICE_BRAND_ELITE,
  AGENCY_STARTER: process.env.STRIPE_PRICE_AGENCY_STARTER,
  AGENCY_PRO: process.env.STRIPE_PRICE_AGENCY_PRO,
  AGENCY_ELITE: process.env.STRIPE_PRICE_AGENCY_ELITE,
} as const;

export type BillingPlanKey = keyof typeof PRICE_ID_ENV;

export function getPlanFromKey(key: BillingPlanKey) {
  switch (key) {
    case 'BRAND_STARTER':
      return BILLING_PLANS.BRAND.STARTER;
    case 'BRAND_PRO':
      return BILLING_PLANS.BRAND.PRO;
    case 'BRAND_ELITE':
      return BILLING_PLANS.BRAND.ELITE;
    case 'AGENCY_STARTER':
      return BILLING_PLANS.AGENCY.STARTER;
    case 'AGENCY_PRO':
      return BILLING_PLANS.AGENCY.PRO;
    case 'AGENCY_ELITE':
      return BILLING_PLANS.AGENCY.ELITE;
  }
}
