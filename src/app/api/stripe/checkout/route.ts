import { NextRequest, NextResponse } from 'next/server';
import { getStripe, getPlanFromKey, PRICE_ID_ENV, trialDays, type BillingPlanKey } from '@/lib/stripeServer';

// POST /api/stripe/checkout
// Body optionnel : { planKey?: 'AQERA_SUBSCRIPTION' } — un seul plan commercial.

export async function POST(req: NextRequest) {
  try {
    let planKey: BillingPlanKey = 'AQERA_SUBSCRIPTION';
    try {
      const body = await req.json();
      if (body?.planKey && body.planKey in PRICE_ID_ENV) {
        planKey = body.planKey as BillingPlanKey;
      }
    } catch {
      // corps vide ou JSON invalide → plan par défaut
    }

    const stripe = getStripe();
    const plan = getPlanFromKey(planKey);
    const priceId = PRICE_ID_ENV[planKey];

    const origin = req.nextUrl.origin;
    const successUrl = `${origin}/billing/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/billing?canceled=1`;

    let lineItem: { price?: string; price_data?: any; quantity: number };
    if (priceId) {
      lineItem = { price: priceId, quantity: 1 };
    } else {
      lineItem = {
        quantity: 1,
        price_data: {
          currency: plan.currency,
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
        trial_period_days: trialDays(),
        metadata: { planKey },
      },
      metadata: { planKey },
    });

    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Stripe error' }, { status: 500 });
  }
}
