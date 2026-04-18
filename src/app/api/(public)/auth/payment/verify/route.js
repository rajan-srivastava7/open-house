import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { users, userSubscriptions } from "@/lib/db/schema"
import stripe from "@/lib/stripe"
import { eq } from "drizzle-orm"
import { errorResponse, successResponse } from "@/lib/response.handle"

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get("session_id")

    if (!sessionId) {
    return errorResponse("Missing Session Id", 400)
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId)

    if (!session){
    return errorResponse("No payment ", 404)

    }
    if (session.payment_status !== "paid") {
    return errorResponse("Payment not completed", 400)
    }
    
    return successResponse("Payment Successful", { id: session.id, payment_status: session.payment_status, amount_total: session.amount_total })
  } catch (error) {
    console.error("Payment verification error:", error)
    return errorResponse(error, 500)
  }
}
