import { headers } from "next/headers";
import { NextResponse } from "next/server";
import stripe from "@/lib/stripe";
import { db } from "@/lib/db";
import { users, userSubscriptions, plans, userAddOns, addOns, agentSettings } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { STRIPE_WEBHOOK_SECRET } from "@/lib/constants";

export async function POST(request) {
  const body = await request.text();
  const headersList = await headers(); 
  const signature = headersList.get("stripe-signature");

  if (!signature || !STRIPE_WEBHOOK_SECRET) {
    return new NextResponse("Missing signature or secret", { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error(`Webhook Error: ${err.message}`);
    return new NextResponse(`Webhook Error: ${err.message}`, { status: 400 });
  }

  const session = event.data.object;

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        await handleCheckoutSessionCompleted(session);
        break;
      }
      case "customer.subscription.updated": {
        await handleSubscriptionUpdated(session);
        break;
      }
      case "customer.subscription.deleted": {
        await handleSubscriptionDeleted(session);
        break;
      }
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  } catch (error) {
    console.error("Error processing webhook:", error);
    return new NextResponse("Webhook handler failed", { status: 500 });
  }

  return new NextResponse("Webhook handled", { status: 200 });
}


async function handleCheckoutSessionCompleted(session) {
  const { metadata } = session;
  
  if (metadata?.isSignup === "true" || metadata?.planType) {
    await handleNewUserSignup(session);
    return;
  }

  if (metadata?.userId) {
    await handleAddOnPurchase(session);
    return;
  }
}

async function handleNewUserSignup(session) {
  const { metadata, customer, subscription: subscriptionId } = session;
  const { email, firstName, lastName, hashedPassword, phone, planType, billingCycle } = metadata;

  console.log("Processing signup for:", email, "Plan:", planType);

  const plan = await db.query.plans.findFirst({
    where: and(eq(plans.type, planType), eq(plans.billingCycle, billingCycle))
  });

  if (!plan) throw new Error("Plan not found");

  let userId;
  let user = await db.query.users.findFirst({ where: eq(users.email, email) });

  if (!user) {
    const [newUser] = await db.insert(users).values({
      email,
      firstName,
      lastName,
      password: hashedPassword,
      phone,
      stripeCustomerId: customer,
      isTeamOwner: planType === "team",
    }).returning({ id: users.id });

    userId = newUser.id;

    await db.insert(agentSettings).values({ agentId: userId });
  } else {

    userId = user.id;
    if (!user.stripeCustomerId)
      await db.update(users).set({ stripeCustomerId: customer }).where(eq(users.id, userId));
  }

  const openHouseCredits = planType === "lite" ? 1 : 0;
  const maxAgents = planType === "team" ? 5 : 1;

  let periodEnd = null;
  if (subscriptionId) {
    const now = new Date();
    if (billingCycle === 'monthly') now.setMonth(now.getMonth() + 1);
    else if (billingCycle === 'yearly') now.setFullYear(now.getFullYear() + 1);
    periodEnd = now;
  }
  const [sub] = await db.insert(userSubscriptions).values({
    planId: plan.id,
    stripeSubscriptionId: subscriptionId || null,
    status: subscriptionId ? "active" : "lifetime",
    openHouseCredits,
    maxAgentsAllowed: maxAgents,
    currentPeriodStart: new Date(),
    currentPeriodEnd: periodEnd,
  }).returning({ id: userSubscriptions.id });

  await db.update(users).set({
    subscriptionId: sub.id
  }).where(eq(users.id, userId));
  
  console.log(`✅ User ${userId} successfully subscribed to ${plan.name}`);
}

async function handleAddOnPurchase(session) {
  const { metadata, payment_intent } = session;
  const userId = parseInt(metadata.userId);
  const addonType = metadata.addonType;

  console.log(`Processing add-on ${addonType} for user ${userId}`);

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    with: {
      subscription: true
    },
  });

  if (!user)
    throw new Error("User not found");

  const usersub = user?.subscription?.id

  if (addonType === 'open_house_credit') {
    await db.update(userSubscriptions)
      .set({ openHouseCredits: user.subscription.openHouseCredits + 1 })
      .where(eq(userSubscriptions.id, usersub));

  } else if (addonType === 'additional_agent') {
    await db.update(userSubscriptions)
      .set({ maxAgentsAllowed: user.subscription.maxAgentsAllowed + 1 })
      .where(eq(userSubscriptions.id, usersub));

  } else if (addonType === 'custom_video_followup') {
    await db.update(userSubscriptions)
      .set({ isVideoAddonEnabled: true })
      .where(eq(userSubscriptions.id, usersub));

  }
}

async function handleSubscriptionUpdated(subscription) {
  const stripeSubId = subscription.id;
  const status = subscription.status;

  const userSub = await db.query.userSubscriptions.findMany({
    where: eq(userSubscriptions.stripeSubscriptionId, stripeSubId),
  });

  if (!userSub) return;

  await db.update(userSubscriptions)
    .set({
      status: status === 'active' ? 'active' : 'inactive',
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    })
    .where(eq(userSubscriptions.id, userSub.id));

}

async function handleSubscriptionDeleted(subscription) {
  const stripeSubId = subscription.id;

  await db.update(userSubscriptions)
    .set({
      status: 'cancelled',
      cancelledAt: new Date(),
    })
    .where(eq(userSubscriptions.stripeSubscriptionId, stripeSubId));
}