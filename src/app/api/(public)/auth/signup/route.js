import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { hashPassword } from "@/lib/auth"
import { createCheckoutSession, PRICE_IDS } from "@/lib/stripe"
import { eq } from "drizzle-orm"
import { errorResponse, successResponse } from "@/lib/response.handle"

function getStripePriceId(planType) {
  const priceIdMap = {
    'lite': PRICE_IDS.lite,
    'pro_monthly': PRICE_IDS.pro_monthly,
    'pro_yearly': PRICE_IDS.pro_yearly,
    'team': PRICE_IDS.team
  };

  return priceIdMap[planType];
}

export async function POST(request) {
  try {
    const body = await request.json()
    const { firstName, lastName, email, password, phone, planType, billingCycle } = body
    const existingUser = await db.select().from(users).where(eq(users.email, email)).limit(1)

    if (existingUser.length > 0) {
      return errorResponse("User already exists with this email address", 400)
    }

    const hashedPassword = await hashPassword(password)

    const priceId = getStripePriceId(planType)

    if (!priceId) {
      return errorResponse("Invalid Plan Selected", 400)
    }

    const checkoutSession = await createCheckoutSession({
      firstName,
      lastName,
      email,
      hashedPassword,
      phone,
      priceId,
      planType,
      billingCycle,
      isSignup: "true"
    })

    return successResponse("Checkout session created", checkoutSession.url)

  } catch (error) {
    return errorResponse("Internal server error. Please try again later.");
  }
}