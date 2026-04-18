"use client"

import React, { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import z from "zod"

import { AuthLayout } from "@/components/auth-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import Loader from "@/components/loader"
import { AlertCircle, Loader2 } from "lucide-react"

// phone input
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input"
import { cn } from "@/lib/utils";
// ⚠️ Make sure the CSS is imported globally (e.g. in app/layout.tsx or _app.tsx):
// import "react-phone-number-input/style.css"

const SIGNUP_ERRORS = {
  email_exists: "An account with this email already exists. Please try logging in instead.",
  invalid_plan: "The selected subscription plan is invalid. Please choose another plan from the pricing page.",
  default: "An unknown error occurred during signup. Please try again.",
}

const signupSchema = z
  .object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    email: z.string().email("Please enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    phone: z
      .string()
      .min(1, "Phone number is required")
      .refine((val) => isValidPhoneNumber(val), {
        message: "Please enter a valid phone number",
      }),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "You must accept the terms and conditions",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  })

export default function SignupPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false)
  const [error, setError] = useState("")

  const planType = searchParams.get("plan")
  const billingCycle = searchParams.get("billing")

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      acceptTerms: false,
      phone: "",
    },
  })

  useEffect(() => {
    const errorCode = searchParams.get("error")
    if (errorCode) {
      const errorMessage = SIGNUP_ERRORS[errorCode] || SIGNUP_ERRORS.default
      setError(errorMessage)
    }
  }, [searchParams])

  const acceptTerms = watch("acceptTerms")

  const handleCheckboxChange = (checked) => {
    setValue("acceptTerms", checked, { shouldValidate: true })
  }

  const onSubmit = async (data) => {
    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          planType,
          billingCycle,
        }),
      })

      const result = await response.json()

      if (!result.success) {
        setError(result.message)
        setIsLoading(false)
        return
      }

      if (result.data) {
        window.location.href = result.data
      }
    } catch (error) {
      setError(error ? error.message : "Something went wrong")
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleSignup = async () => {
    setIsLoadingGoogle(true)
    setError("")

    try {
      const params = new URLSearchParams({
        action: "signup",
        plan: planType || "",
        billing: billingCycle || "",
      })
      window.location.href = `/api/auth/google?${params.toString()}`
    } catch (err) {
      setError("Failed to initialize Google signup")
      setIsLoadingGoogle(false)
    }
  }

  if (!planType || !billingCycle) {
    router.push("/#pricing")
  }

  const isDisabled = isLoading || isLoadingGoogle

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader />
        </div>
      }
    >
      <AuthLayout>
        <div className="space-y-6">
          <div className="text-right text-sm">
            <span>Already Have an Account? </span>
            <Link href="/login" className="hover:underline font-bold">
              Sign in
            </Link>
          </div>

          <Image alt="Logo" src="/logo.png" width={30} height={30} />
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">Register Now!</h1>
            <p className="text-sm">
              Create your account, choose a plan, and start managing your open houses with ease. Get instant access to your personal dashboard and lead tools.
            </p>
          </div>

          <div>
            <div>
              {error && (
                <Alert className="p-0" variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
            </div>

            <div>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName" className="text-muted-foreground">
                      Firstname
                    </Label>
                    <Input
                      id="firstName"
                      placeholder="John"
                      {...register("firstName")}
                    />
                    {errors.firstName && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.firstName.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lastName" className="text-muted-foreground">
                      Lastname
                    </Label>
                    <Input
                      id="lastName"
                      placeholder="Doe"
                      {...register("lastName")}
                    />
                    {errors.lastName && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.lastName.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-muted-foreground">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@example.com"
                    {...register("email")}
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {/* PHONE INPUT USING react-phone-number-input */}
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-muted-foreground">
                    Phone Number
                  </Label>
                  <div className={cn("phone-input-wrapper")}>

                  <Controller
                    name="phone"
                    control={control}
                    render={({ field: { onChange, value } }) => (
                      
                      <PhoneInput
                        id="phone"
                        international
                        defaultCountry="US" // America as default
                        value={value || ""}
                        onChange={(val) => onChange(val || "")}
                        // optional props:
                        countryCallingCodeEditable={false}
                        className="flex h-13 w-full rounded-md border border-input px-3 py-2 text-sm"
                      />
                    )}
                  />
                  </div>
                  {errors.phone && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.phone.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-muted-foreground">
                    Password
                  </Label>
                  <Input
                    id="password"
                    placeholder="••••••••"
                    type="password"
                    {...register("password")}
                  />
                  {errors.password && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-muted-foreground">
                    Confirm Password
                  </Label>
                  <Input
                    id="confirmPassword"
                    placeholder="••••••••"
                    type="password"
                    {...register("confirmPassword")}
                  />
                  {errors.confirmPassword && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="acceptTerms"
                    checked={acceptTerms}
                    onCheckedChange={handleCheckboxChange}
                  />
                  <div className="grid gap-1.5 leading-none">
                    <Label
                      htmlFor="acceptTerms"
                      className="text-sm font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      I agree to the{" "}
                      <Link href="/terms" className="text-blue-600 hover:underline font-bold">
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link href="/privacy" className="text-blue-600 hover:underline font-bold">
                        Privacy Policy
                      </Link>
                    </Label>
                    {errors.acceptTerms && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.acceptTerms.message}
                      </p>
                    )}
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="default"
                  size="lg"
                  disabled={isDisabled}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Signing up...
                    </>
                  ) : (
                    "Sign up"
                  )}
                </Button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">
                      Or sign up with Google
                    </span>
                  </div>
                </div>

                <Button
                  size="lg"
                  variant="ghost"
                  onClick={handleGoogleSignup}
                  disabled={isDisabled}
                  className="w-full"
                >
                  {isLoadingGoogle ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <>
                      <Image
                        alt="Google Image"
                        src="/google.svg"
                        width={25}
                        height={25}
                        className="w-4 h-4 mr-2"
                      />
                      Sign up with Google
                    </>
                  )}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </AuthLayout>
    </Suspense>
  )
}
