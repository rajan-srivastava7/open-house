"use client"

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, Loader2, AlertCircle } from "lucide-react"
import Loader from "@/components/loader"

export default function DashboardPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [paymentStatus, setPaymentStatus] = useState(null)

  const sessionId = searchParams.get("session_id")
  
  useEffect(() => {
    const checkPaymentStatus = async () => {
      if (sessionId) {
        try {
          const response = await fetch(`/api/auth/payment/verify?session_id=${sessionId}`)
          const data = await response.json()

          if (data.success) {
            setPaymentStatus("success")
          } else {
            setPaymentStatus("failed")
          }

        } catch (error) {
          console.error("Error verifying payment:", error)
          setPaymentStatus("failed")
        }
      } else {
        setPaymentStatus("failed") 
      }

      setIsLoading(false) 
    }

    checkPaymentStatus()
  }, [sessionId])



  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-6">
          <Loader/>
          <p>Processing your payment...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          {paymentStatus === "success" && (
            <>
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <CardTitle className="text-2xl text-green-600">Payment Successful!</CardTitle>
              <CardDescription>Welcome to Open House Buddy! Your account has been activated.</CardDescription>
            </>
          )}

          {paymentStatus === "failed" && (
            <>
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <CardTitle className="text-2xl text-red-600">Payment Failed</CardTitle>
              <CardDescription>There was an issue processing your payment. Please try again.</CardDescription>
            </>
          )}
        </CardHeader>

        <CardContent>
          {paymentStatus === "success" && (
            <div className="space-y-4">
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Account created
                </AlertDescription>
              </Alert>

              <Button onClick={() => router.push("/login")} className="w-full">
                Go to Login Page
              </Button>
            </div>
          )}

          {paymentStatus === "failed" && (
            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Your payment could not be processed. Please contact support or try again.
                </AlertDescription>
              </Alert>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => router.push("/signup")} className="flex-1">
                  Try Again
                </Button>
                <Button variant="outline" onClick={() => router.push("/contact")} className="flex-1">
                  Contact Support
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
