"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Mail, AtSign, Phone, User, Briefcase, Pencil, Eye } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import Loader from "@/components/loader";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext"; 

export default function EmailManagementPage() {
  const router = useRouter();
  const { user, setUser } = useAuth(); 
  const [settings, setSettings] = useState(null);
  const [lender, setLender] = useState({ lender: null });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const { data, success } = await api("/api/agent/lenders/preferred-lender");
        if (success) 
          setLender(data);

        if (user?.agentSettings) {
          setSettings(user.agentSettings);
        } else {
          toast.error("Agent settings not found in user context.");
        }
      } catch (err) {
        toast.error("Failed to load settings.");
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, [user]);

  const handleToggle = async (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));

    try {
      const res = await api("/api/agent/settings", {
        method: "PUT",
        body: { [key]: value },
      });

      if (!res.success) 
        throw new Error(res.message);

      const updatedSettings = res.data;

    setUser((prev) => ({
      ...prev,
      agentSettings: updatedSettings,
    }))

      toast.success("Setting updated");
    } catch (err) {
      toast.error("Failed to save setting.");
      setSettings((prev) => ({ ...prev, [key]: !value }));
    }
  };

  if (isLoading) return <div className="p-10 text-center"><Loader /></div>;

  const emailSettings = [
    { key: "enableEmailFollowUp", label: "Follow up email", description: "Automatically send a welcome email to new leads." },
    { key: "enableEmailPending", label: "Pending status email", description: "Notify leads when a listing goes pending." },
    { key: "enableEmailPriceDrop", label: "Price drop email", description: "Alert leads when the price of a listing drops." },
    { key: "enableEmailSold", label: "Sold status email", description: "Inform leads when a listing is sold." },
    { key: "enableEmailCustom", label: "Custom email", description: "Enable sending custom one-off emails." },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Email Management</h1>
        <p className="text-gray-500">Configure your automated email settings and signatures.</p>
      </div>

       <Card className="p-6">
        <h3 className="text-2xl font-bold ">Email </h3>
        {emailSettings.map((setting) => (
           <div key={setting.key} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between my-1">
            <div className="flex items-start gap-2">
              <div>
                <Label htmlFor={setting.key} className="text-base font-bold cursor-pointer">
                  {setting.label}
                </Label>
                <p className="text-xs text-gray-500 leading-5">{setting.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:ml-auto">
            
              <Switch
                id={setting.key}
                checked={settings?.[setting.key] || false}
                onCheckedChange={(val) => handleToggle(setting.key, val)}
              />
            </div>
          </div>
        ))}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        <Card className="p-6  h-full flex flex-col">
          <div className="flex justify-between items-start">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <User className="h-5 w-5 text-yellow-600" /> Your Signature
            </h3>
            <Button variant="default" size="sm2" onClick={() => router.push("/agent/profile")}>
              Edit
            </Button>
          </div>

          <div className="flex-1 bg-gray-50 rounded-lg p-4 space-y-3 border border-gray-100">
            {user ? (
              <>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Name</p>
                  <p className="font-medium text-gray-900">
                    {user.firstName} {user.lastName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Email</p>
                  <div className="flex items-center gap-2">
                    <AtSign className="h-3 w-3 text-gray-400" />
                    <p className="text-gray-700">{user.email}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Phone</p>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3 w-3 text-gray-400" />
                    <p className="text-gray-700">{user.phone || "Not set"}</p>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-gray-500 text-sm">Agent details not found.</p>
            )}
          </div>
        </Card>

        <Card className="p-6  h-full flex flex-col">
          <div className="flex justify-between items-start">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-yellow-600" /> Lender Signature
            </h3>
            {lender && (
              <Button
                variant="default"
                onClick={() => router.push(`/agent/lenders/edit/${lender.id}`)}
                size="sm2"
              >
                Edit
              </Button>
            )}
          </div>

          <div className="flex-1 bg-gray-50 rounded-lg p-4 space-y-3 border border-gray-100">
            {lender ? (
              <>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Name</p>
                  <p className="font-medium text-gray-900">{lender.name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Email</p>
                  <div className="flex items-center gap-2">
                    <AtSign className="h-3 w-3 text-gray-400" />
                    <p className="text-gray-700">{lender.email}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Phone</p>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3 w-3 text-gray-400" />
                    <p className="text-gray-700">{lender.phone}</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Preferred Lender
                  </span>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-4">
                <p className="text-sm text-gray-500">No preferred lender selected.</p>
                <Button variant="outline" size="sm" onClick={() => router.push("/agent/lenders")}>
                  Select Lender
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
