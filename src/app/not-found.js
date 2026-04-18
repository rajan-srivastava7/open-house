"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FileQuestion, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 text-center">
      <div className="space-y-6 max-w-md w-full">
        <div className="flex justify-center">
          <div className="h-24 w-24 bg-yellow-100 rounded-full flex items-center justify-center">
            <FileQuestion className="h-12 w-12 text-yellow-600" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">
            Page Not Found
          </h1>
          <p className="text-gray-500 text-lg">
             Sorry, we couldn&apos;t find the page you&apos;re looking for. It might have been moved, deleted, or never existed.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Button 
            onClick={() => router.back()} 
            variant="outline" 
            size="lg"
            className="w-full sm:w-auto"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go Back
          </Button>
          
          <Button 
            onClick={() => router.push('/')} 
            size="lg"
            className="w-full sm:w-auto bg-yellow-400 text-black hover:bg-yellow-500 font-semibold"
          >
            <Home className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
        </div>
      </div>

      <div className="absolute bottom-8 text-xs text-gray-400">
        OpenHouseBuddy © {new Date().getFullYear()}
      </div>
    </div>
  );
}