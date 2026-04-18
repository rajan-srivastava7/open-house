"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Video, Plus, CheckCircle, Zap } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

export default function AddOnsPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [purchasingType, setPurchasingType] = useState(null);

  const hasVideoAddon = user?.subscription?.isVideoAddonEnabled;
  const isLitePlan = user?.subscription?.plan?.type === 'lite';

  const handlePurchase = async (addonType) => {
    setPurchasingType(addonType);
    try {
      const response = await api("/api/agent/add-ons/checkout", {
        method: "POST",
        body: { addonType },
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to initiate checkout");
      }

      // Redirect to Stripe
      window.location.href = response.data.url;
    } catch (err) {
      toast.error(err.message);
      setPurchasingType(null);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Add-ons & Extras</h1>
        <p className="text-gray-500">Supercharge your workflow with these powerful additions.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

        {/* --- Card 1: Open House Credit --- */}
        {isLitePlan &&

          <Card className="flex flex-col border-2 hover:border-yellow-400 transition-colors shadow-sm">
            <CardHeader>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mb-4 text-yellow-600">
                <Plus className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl">Open House Credit</CardTitle>
              <CardDescription>
                Add 1 more Open House to your account. Perfect for Lite plan users who need flexibility without a monthly commitment.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500" /> One-time purchase</li>
                <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500" /> Never expires</li>
                <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500" /> Instant activation</li>
              </ul>
            </CardContent>
            <CardFooter className="flex flex-col items-start gap-4 border-t pt-6 bg-gray-50/50">
              <div className="flex items-end gap-1">
                <span className="text-3xl font-bold text-gray-900">$9</span>
                <span className="text-gray-500 mb-1">/ credit</span>
              </div>
              <Button
                className="w-full bg-black text-white hover:bg-gray-800"
                onClick={() => handlePurchase('open_house_credit')}
                disabled={purchasingType === 'open_house_credit'}
              >
                {purchasingType === 'open_house_credit' ? <Loader2 className="h-4 w-4 animate-spin" /> : "Buy 1 Credit"}
              </Button>
            </CardFooter>
          </Card>
        }

        {/* --- Card 2: Custom Video Landing Page --- */}
        {!isLitePlan &&
          <Card className={`flex flex-col border-2 shadow-sm ${hasVideoAddon ? "border-green-200 bg-green-50/10" : "hover:border-blue-400 transition-colors"}`}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 text-blue-600">
                  <Video className="h-6 w-6" />
                </div>
                {hasVideoAddon && <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200">Active</Badge>}
              </div>
              <CardTitle className="text-xl">Video Follow-Up Page</CardTitle>
              <CardDescription>
                Create a personalized video landing page for your leads. Includes lender branding and pre-approval links.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-blue-500" /> Personalized Agent Video</li>
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-blue-500" /> Preferred Lender Co-branding</li>
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-blue-500" /> Increase lead conversion</li>
              </ul>
            </CardContent>
            <CardFooter className="flex flex-col items-start gap-4 border-t pt-6 bg-gray-50/50">
              <div className="flex items-end gap-1">
                <span className="text-3xl font-bold text-gray-900">$99</span>
                <span className="text-gray-500 mb-1">/ year</span>
              </div>
              {hasVideoAddon ? (
                <Button className="w-full" variant="outline" disabled>
                  You already own this
                </Button>
              ) : (
                <Button
                  className="w-full bg-blue-600 text-white hover:bg-blue-700"
                  onClick={() => handlePurchase('custom_video_followup')}
                  disabled={purchasingType === 'custom_video_followup'}
                >
                  {purchasingType === 'custom_video_followup' ? <Loader2 className="h-4 w-4 animate-spin" /> : "Unlock Feature"}
                </Button>
              )}
            </CardFooter>
          </Card>
        }
      </div>
    </div>
  );
}