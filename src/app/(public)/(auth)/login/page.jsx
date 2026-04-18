"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import z from "zod"

import { useAuth } from "@/context/AuthContext"

import { AuthLayout } from "@/components/auth-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, Loader2 } from "lucide-react"

const OAUTH_ERRORS = {
  no_account_found: "No account is associated with this Google account. Please sign up first.",
  email_exists: "An account with this email already exists. Please log in instead.",
  oauth_callback_failed: "Something went wrong during Google authentication. Please try again.",
  invalid_action: "An invalid authentication action was requested.",
  default: "An unknown error occurred. Please try again.",
}

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
})

export default function LoginPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { login } = useAuth()

  const [isEmailLoading, setIsEmailLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [error, setError] = useState("")

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  })

  useEffect(() => {
    const errorCode = searchParams.get("error")
    if (errorCode) {
      const errorMessage = OAUTH_ERRORS[errorCode] || OAUTH_ERRORS.default
      setError(errorMessage)
    }
  }, [searchParams])

  const onSubmit = async (data) => {
    setIsEmailLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.message || "Login failed.")
      }

      login(result.data.user, result.data.token)

      const dashboardUrl =
        result.data.user.role === "admin"
          ? "/admin/dashboard"
          : "/agent/dashboard"

      router.push(dashboardUrl)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsEmailLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true)
    setError("")
    try {
      window.location.href = "/api/auth/google?action=login"
    } catch (err) {
      setError("Failed to initialize Google login")
      setIsGoogleLoading(false)
    }
  }

  const isAnyLoading = isEmailLoading || isGoogleLoading

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="text-right text-sm">
          <span>New here? </span>
          <Link href="/#pricing" className="hover:underline font-extrabold">
            Sign up
          </Link>
        </div>

        <Image alt="Logo" src="/logo.png" width={30} height={30} />
        <div className="space-y-4">
          <h1 className="text-3xl font-bold">Login</h1>
          <p className="text-sm">
            <span className="text-yellow-400 font-bold">Welcome back!</span> Sign
            in to access your listings, leads, and powerful tools that keep your
            open houses running smoothly.
          </p>
        </div>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive" className="p-0">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-muted-foreground">
                Email
              </Label>
              <Input
                id="email"
                name="email"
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

            <div className="space-y-2">
              <Label htmlFor="password" className="text-muted-foreground">
                Password
              </Label>
              <Input
                id="password"
                placeholder="••••••••"
                name="password"
                type="password"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-sm text-destructive mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="text-right">
              <Link href="/forgot-password" className="text-sm hover:underline">
                Forgot your password?
              </Link>
            </div>

            <Button
              variant="default"
              type="submit"
              size="lg"
              disabled={isAnyLoading}
              className="w-full"
            >
              {isEmailLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-500">
                  Or sign in with Google
                </span>
              </div>
            </div>

            <Button
              size="lg"
              variant="ghost"
              onClick={handleGoogleLogin}
              disabled={isAnyLoading}
              className="w-full"
            >
              {isGoogleLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Signing in...
                </>
              ) : (
                <>
                  <Image
                    alt="Google Image"
                    src="/google.svg"
                    width={25}
                    height={25}
                    className="w-4 h-4 mr-2"
                  />
                  Sign in with Google
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    </AuthLayout>
  )
}