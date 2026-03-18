import { NextRequest, NextResponse } from 'next/server';
import { getStripe, getPlanFromKey, PRICE_ID_ENV, BillingPlanKey } from '@/lib/stripeServer';

// POST /api/stripe/checkout
// Body: { planKey: 'BRAND_STARTER' | ... }
// Creates a Stripe Checkout Session with a 14-day trial.

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const planKey = body?.planKey as BillingPlanKey;
    if (!planKey || !(planKey in PRICE_ID_ENV)) {
      return NextResponse.json({ error: 'planKey invalide' }, { status: 400 });
    }

    const stripe = getStripe();
    const plan = getPlanFromKey(planKey);
    const priceId = PRICE_ID_ENV[planKey];

    // URLs
    const origin = req.nextUrl.origin;
    const successUrl = `${origin}/billing/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/billing?canceled=1`;

    let lineItem: { price?: string; price_data?: any; quantity: number };
    if (priceId) {
      lineItem = { price: priceId, quantity: 1 };
    } else {
      // Dev-friendly: create price dynamically (requires secret key with permissions).
      lineItem = {
        quantity: 1,
        price_data: {
          currency: 'cad',
          unit_amount: plan.amountCents,
          product_data: { name: plan.label },
          recurring: { interval: 'month' },
        },
      };
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [lineItem as any],
      success_url: successUrl,
      cancel_url: cancelUrl,
      subscription_data: {
        trial_period_days: 14,
      },
      // You can attach metadata to link it later to a Brand/Agency account.
      metadata: {
        planKey,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Stripe error' }, { status: 500 });
  }
}
