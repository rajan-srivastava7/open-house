"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Loader2 } from "lucide-react";
import Loader from "@/components/loader";

export default function CallbackClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [error, setError] = useState(null);

  useEffect(() => {
    const processToken = async () => {
      const token = searchParams.get("token");
      const oauthError = searchParams.get("error");

      if (oauthError) {
        setError("Google authentication failed. Please try again.");
        setTimeout(() => router.push('/login'), 3000);
        return;
      }

      if (token) {
        try {
          const res = await fetch('/api/me', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const result = await res.json();
          if (result.success) {
            login(result.data, token);

            const dashboardUrl = result.data.role === 'admin' 
              ? '/admin/dashboard' 
              : '/agent/dashboard';
            router.push(dashboardUrl);
          } else {
            throw new Error(result.message || "Failed to validate session.");
          }
        } catch (err) {
          setError(err.message);
          setTimeout(() => router.push('/login'), 3000);
        }
      } else {
         setError("Authentication token not found.");
         setTimeout(() => router.push('/login'), 3000);
      }
    };

    processToken();
  }, [searchParams, login, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      {error ? (
        <>
          <p className="text-red-500 mb-4">{error}</p>
          <p>Redirecting you to the login page...</p>
        </>
      ) : (
        <>
          <Loader/>
        </>
      )}
    </div>
  );
}