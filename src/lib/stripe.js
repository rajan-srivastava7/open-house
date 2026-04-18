import Stripe from "stripe"
import { NEXT_PUBLIC_APP_URL, STRIPE_LITE_PRICE_ID, STRIPE_PRO_MONTHLY_PRICE_ID, STRIPE_PRO_YEARLY_PRICE_ID, STRIPE_SECRET_KEY, STRIPE_TEAM_PRICE_ID } from "./constants"

const stripe = new Stripe(STRIPE_SECRET_KEY)

export async function createCheckoutSession({ priceId, planType, billingCycle, email, firstName=null, lastName=null,  hashedPassword=null, phone=null}) {
  try {
    const isLitePlan = planType === "lite"
    const mode = isLitePlan ? "payment" : "subscription"

    const sessionConfig = {
      customer_email: email,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode,
      success_url: `${NEXT_PUBLIC_APP_URL}/payment?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${NEXT_PUBLIC_APP_URL}/signup?plan=${planType}&billing=${billingCycle}`,
      metadata: {
        email,
        firstName,
        lastName,
        hashedPassword,
        phone,
        planType,
        billingCycle,
      },
    }

    if (!isLitePlan) {
      sessionConfig.subscription_data = {
        metadata: {
          email,
          firstName,
          lastName,
          hashedPassword,
          phone,
          planType,
          billingCycle,
        },
      }
    }

    const session = await stripe.checkout.sessions.create(sessionConfig)
    return session
  } catch (error) {
    console.error("Error creating checkout session:", error)
    throw error
  }
}


export const PRICE_IDS = {
  lite: STRIPE_LITE_PRICE_ID, 
  pro_monthly: STRIPE_PRO_MONTHLY_PRICE_ID,
  pro_yearly: STRIPE_PRO_YEARLY_PRICE_ID,
  team: STRIPE_TEAM_PRICE_ID,
}

export default stripe