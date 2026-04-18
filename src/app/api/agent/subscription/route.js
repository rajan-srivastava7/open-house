import { NextResponse } from "next/server";
import { eq } from "drizzle-orm"; 
import stripe from "@/lib/stripe";
import { users } from "@/lib/db/schema";
import { db } from "@/lib/db";
import { errorResponse, successResponse } from "@/lib/response.handle";
import { NEXT_PUBLIC_APP_URL } from "@/lib/constants";

export async function POST(request) {
  try {
    const agentIdHeader = request.headers.get("x-user-id");
    const agentId = parseInt(agentIdHeader, 10);

    if (!agentId) {
      return errorResponse.json("Unauthorized", 401 );
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, agentId))
      .limit(1);

    if (!user) {
      return errorResponse("Stripe customer not found", 404);
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${NEXT_PUBLIC_APP_URL}/agent/dashboard`,
    });

    return successResponse("Success", {url: session.url} );
  } catch (error) {
    console.error("Error creating Stripe portal session:", error);
    return errorResponse("Internal Server Error");
  }
}
