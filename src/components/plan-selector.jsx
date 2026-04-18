"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Check, AlertCircle } from "lucide-react"
import { buildSignupUrl, validatePlanSelection } from "@/lib/plan-utils"

const plans = [
  {
    id: "lite",
    name: "Lite",
    type: "lite",
    price: 9.0,
    billingCycle: "one_time",
    description: "Pay as you go—unlimited listings, but one open house only.",
    features: [
      "Unlimited property listings",
      "1 open house at a time",
      "QR code generation",
      "Lead capture forms",
      "Basic analytics",
    ],
    cta: "Start with Lite",
    popular: false,
    isPayAsYouGo: true,
  },
  {
    id: "pro_monthly",
    name: "Pro",
    type: "pro_monthly",
    price: 26.0,
    billingCycle: "monthly",
    description: "Unlimited listings, open houses, follow-ups, texts and more",
    features: [
      "Everything in Lite",
      "Unlimited open houses",
      "Follow-up emails",
      "Voice Mail",
    ],
    cta: "Choose Pro",
    popular: true,
  },
  {
    id: "pro_yearly",
    name: "Pro",
    type: "pro_yearly",
    price: 19.0,
    billingCycle: "yearly",
    description: "Billed yearly at $229—unlimited listings, open houses, follow-ups, texts and more",
    features: [
      "Everything in Lite",
      "Unlimited open houses",
      "Follow-up emails",
      "Voice Mail",
    ],
    cta: "Choose Pro",
    popular: true,
  },
  {
    id: "team",
    name: "Team",
    type: "team",
    price: 99.0,
    billingCycle: "monthly",
    description:
      "Register more agents with their own personal dashboard, but same subscription details stored in the database.",
    features: [
      "Everything in Pro",
      "Multi-agent management",
    ],
    cta: "Choose Team",
    popular: false,
    note: "Each additional agent is $49 one-time payment",
  },
]

export default function PlanSelector() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [billingPeriod, setBillingPeriod] = useState("yearly")
  const [error, setError] = useState("")

  const handlePlanSelect = (planType, billingCycle) => {

    const validation = validatePlanSelection(planType, billingCycle)

    if (!validation.isValid) {
      setError("Invalid plan selection. Please try again.")
      return
    }

    else {
      setError("")
      const signupUrl = buildSignupUrl(planType, billingCycle)
      router.push(signupUrl)
    }
  }

  const displayedPlans = plans.filter((plan) => {
    if (plan.type.startsWith("pro")) {
      return billingPeriod === "monthly"
        ? plan.type === "pro_monthly"
        : plan.type === "pro_yearly"
    }
    return true
  })

  return (
    <section id="pricing" className="py-20 bg-yellow-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">Choose Your Plan</h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Start with any plan and scale as your business grows. All plans include our core features with different
            limits and capabilities.
          </p>
        </div>
        <div className="space-y-8">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex justify-center">
            <div className="bg-white p-1 rounded-lg">
              <Button
                variant={billingPeriod === "yearly" ? "default" : "ghost"}
                size="sm"
                onClick={() => setBillingPeriod("yearly")}
                className="relative rounded-lg shadow-none"
              >
                Yearly
                <Badge variant="default" className="ml-2 text-xs">
                  Save 27%
                </Badge>
              </Button>
              <Button
                variant={billingPeriod === "monthly" ? "default" : "ghost"}
                size="sm"
                onClick={() => setBillingPeriod("monthly")}
                className="shadow-none rounded-lg"
              >
                Monthly
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayedPlans.map((plan) => {
              return (
                <Card
                  key={plan.id}
                  className={`relative transition-all duration-200 ${plan.popular
                    ? "border-primary shadow-lg scale-105"
                    : "border-border/40 hover:border-primary/50"
                    }`}
                >
                  {(plan.popular) && (
                    <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground">
                      Recommended
                    </Badge>
                  )}

                  <CardHeader>
                    <CardTitle className="text-xl">{plan.name}</CardTitle>
                    <div className="flex items-baseline">
                      <span className="text-3xl font-bold">${plan.price}</span>
                      <span className="text-sm text-muted-foreground ml-1">
                        {plan.billingCycle === "one_time"
                          ? "one time"
                          : plan.billingCycle === "monthly"
                            ? "per month"
                            : "per month (billed yearly)"}
                      </span>
                    </div>
                    <CardDescription className="text-sm">{plan.description}</CardDescription>
                  </CardHeader>

                  <CardContent className="flex-1">
                    <ul className="space-y-3">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start">
                          <Check className="h-4 w-4 text-primary mt-0.5 mr-3 flex-shrink-0" />
                          <span className="text-sm">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    {plan.note && (
                      <p className="text-xs text-muted-foreground mt-4 p-3 bg-muted/50 rounded-md">{plan.note}</p>
                    )}
                  </CardContent>

                  <CardFooter>
                    <Button
                      className="w-full rounded-3xl"
                      size="lg"
                      variant="secondary"
                      onClick={() => handlePlanSelect(plan.type, plan.billingCycle)}
                    >
                      {plan.cta}
                    </Button>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        </div>
        <div className="mt-12 text-center">
          <p className="text-sm text-muted-foreground mb-4">
            Need custom video follow-up? Add it to any plan for $99/year per agent.
          </p>
        </div>
      </div>
    </section>
  )
}
