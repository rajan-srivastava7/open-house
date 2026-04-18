import { NextRequest, NextResponse } from 'next/server';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';
import stripe from "@/lib/stripe";
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// Define your Stripe Price IDs here or import from constants
const PRICE_IDS = {
  open_house_credit: process.env.STRIPE_OPEN_HOUSE_CREDIT_PRICE_ID, // $9 One-time
  custom_video_followup: process.env.STRIPE_VIDEO_ADDON_PRICE_ID,   // $99 Yearly (Subscription)
};

export async function POST(request) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return errorResponse('Unauthorized', 401);
    }

    const body = await request.json();
    const { addonType } = body; // 'open_house_credit' or 'custom_video_followup'

    if (!addonType || !PRICE_IDS[addonType]) {
      return errorResponse('Invalid add-on type.', 400);
    }

    // Fetch user
    const [user] = await db.select().from(users).where(eq(users.id, agentId));
    if (!user) return errorResponse('User not found', 404);

    const priceId = PRICE_IDS[addonType];
    const isSubscription = addonType === 'custom_video_followup';

    // Build params object conditionally so we never include BOTH customer and customer_email
    const sessionParams = {
      line_items: [{ price: priceId, quantity: 1 }],
      mode: isSubscription ? 'subscription' : 'payment',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/agent/add-ons?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/agent/add-ons?canceled=true`,
      metadata: {
        userId: agentId.toString(),
        addonType: addonType,
      },
    };

    if (user.stripeCustomerId && String(user.stripeCustomerId).trim() !== '') {
      // Use existing Stripe customer
      sessionParams.customer = String(user.stripeCustomerId);
    } else if (user.email) {
      // No customer: provide email to create a temporary customer
      sessionParams.customer_email = String(user.email);
    }

    // Optional: debug log the params (remove in production)
    console.log('Creating checkout session with params:', {
      ...sessionParams,
      // avoid logging sensitive info in production
    });

    const session = await stripe.checkout.sessions.create(sessionParams);

    return successResponse('Checkout session created', { url: session.url });
  } catch (error) {
    console.error('Error creating add-on checkout:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}
