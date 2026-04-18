"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Error({ error, reset }) {
  const router = useRouter();

  useEffect(() => {
    console.error("Application Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
      <div className="space-y-6 max-w-lg w-full bg-white">
        
        <div className="flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 bg-red-100 rounded-full animate-pulse"></div>
            <div className="relative h-24 w-24 bg-red-50 rounded-full flex items-center justify-center ring-8 ring-white">
              <AlertTriangle className="h-10 w-10 text-red-500" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
            Something went wrong!
          </h1>
          <p className="text-gray-500">
            We apologize for the inconvenience. An unexpected error has occurred while processing your request.
          </p>
        </div>

        {process.env.NODE_ENV === 'development' && (
           <div className="bg-gray-100 p-4 rounded-lg text-left overflow-auto max-h-32 text-xs font-mono text-red-800 border border-red-200">
             {error.message || "Unknown error occurred"}
           </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
          <Button 
            onClick={reset} 
            size="lg"
            className="bg-black text-white hover:bg-gray-800 font-semibold w-full sm:w-auto"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
          
          <Button 
            onClick={() => router.push('/')} 
            variant="outline" 
            size="lg"
            className="w-full sm:w-auto"
          >
            <Home className="mr-2 h-4 w-4" />
            Go to Home
          </Button>
        </div>
      </div>
    </div>
  );
}