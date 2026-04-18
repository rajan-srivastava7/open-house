"use client"
import { Button } from "@/components/ui/button"

export const SubscriptionCard = ({planLabel = "YEARLY", planPrice = "$19/mo", planDescription = "Unlimited open house. Upgrade plan for more benefits"}) => {
  return (
    <div className="p-4 border-t border-gray-700">
      <div className="bg-white text-black rounded-lg p-4 text-center mb-4">
        <div className="text-xs font-semibold">{planLabel}</div>
        <div className="text-lg font-bold">{planPrice}</div>
        <p className="text-xs text-gray-500 mt-1">
          {planDescription.split(".")[0]} <br />
          {planDescription.split(".")[1]}
        </p>
        <Button
          className="mt-3 bg-yellow-400 text-black hover:bg-yellow-500 px-4 py-1 h-auto text-xs font-medium"
          size="sm"
        >
          Get Started
        </Button>
      </div>
    </div>
  )
}

