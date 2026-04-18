import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { createCheckoutSession, PRICE_IDS } from "@/lib/stripe"
import { eq } from "drizzle-orm"
import { errorResponse, successResponse } from "@/lib/response.handle"
import { generateToken } from "@/lib/auth";
import { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, NEXT_PUBLIC_APP_URL } from "@/lib/constants"

const GOOGLE_REDIRECT_URI = `${NEXT_PUBLIC_APP_URL}/api/auth/google/callback`

function getStripePriceId(planType) {
  const priceIdMap = {
    'lite': PRICE_IDS.lite,
    'pro_monthly': PRICE_IDS.pro_monthly,
    'pro_yearly': PRICE_IDS.pro_yearly,
    'team': PRICE_IDS.team
  };

  return priceIdMap[planType];
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state")
    const error = searchParams.get("error")

    if (error) {
      return Response.redirect(`${NEXT_PUBLIC_APP_URL}/login?error=oauth_error`)
    }

    if (!code) {
      return Response.redirect(`${NEXT_PUBLIC_APP_URL}/login?error=missing_code`)
    }

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        code,
        grant_type: "authorization_code",
        redirect_uri: GOOGLE_REDIRECT_URI,
      }),
    })

    const tokenData = await tokenResponse.json()

    if (!tokenResponse.ok) {
      console.error("Token exchange failed:", tokenData)
      return Response.redirect(`${NEXT_PUBLIC_APP_URL}/login?error=token_exchange_failed`)
    }

    const userResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    })

    const googleUser = await userResponse.json()

    const [existingUser] = await db.select().from(users).where(eq(users.email, googleUser.email)).limit(1);

    const { action, planType, billingCycle } = JSON.parse(state || '{}');

    if (action === 'login') {
      if (!existingUser) {
        return Response.redirect(`${NEXT_PUBLIC_APP_URL}/login?error=no_account_found`);
      }

      const payload = { id: existingUser.id, email: existingUser.email, role: existingUser.role };
      const token = await generateToken(payload);

      const frontendUrl = new URL("/callback", NEXT_PUBLIC_APP_URL);
      frontendUrl.searchParams.set("token", token);
      return Response.redirect(frontendUrl.toString());
    }

    if (action === 'signup') {
      if (existingUser) {
        return Response.redirect(`${NEXT_PUBLIC_APP_URL}/signup?plan=${planType}&billing=${billingCycle}&error=email_exists`);
      }

      const priceId = getStripePriceId(planType);
      if (!priceId) {
        return Response.redirect(`${NEXT_PUBLIC_APP_URL}/signup?error=invalid_plan`);
      }

      const checkoutSession = await createCheckoutSession({
        isSignup: "true",
        firstName: googleUser.given_name,
        lastName: googleUser.family_name,
        email: googleUser.email,
        priceId,
        planType,
        billingCycle,
      });
      return Response.redirect(checkoutSession.url);
    }

    return Response.redirect(`${NEXT_PUBLIC_APP_URL}/login?error=invalid_action`);

  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return Response.redirect(`${NEXT_PUBLIC_APP_URL}/login?error=oauth_callback_failed`);
  }
}