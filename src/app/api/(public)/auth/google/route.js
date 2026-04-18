import { NextResponse } from "next/server"
import { redirect } from "next/navigation"
import { errorResponse } from "@/lib/response.handle"
import { GOOGLE_CLIENT_ID, NEXT_PUBLIC_APP_URL } from "@/lib/constants"


const GOOGLE_REDIRECT_URI = `${NEXT_PUBLIC_APP_URL}/api/auth/google/callback`

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const planType = searchParams.get("plan")
    const billingCycle = searchParams.get("billing")
    const action = searchParams.get("action");

    if (!action) {
      return errorResponse("Action parameter is missing", 400);
    }

    const state = {
      action,
      planType: searchParams.get("plan"),
      billingCycle: searchParams.get("billing"),
    };
    const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth")
    googleAuthUrl.searchParams.set("client_id", GOOGLE_CLIENT_ID)
    googleAuthUrl.searchParams.set("redirect_uri", GOOGLE_REDIRECT_URI)
    googleAuthUrl.searchParams.set("response_type", "code")
    googleAuthUrl.searchParams.set("scope", "openid email profile")
    googleAuthUrl.searchParams.set("state", JSON.stringify(state));

    return NextResponse.redirect(googleAuthUrl.toString(), 307)
  } catch (error) {
    console.error("Google OAuth error:", error)
    return errorResponse("Failed to initialize Google OAuth", 500)
  }
}