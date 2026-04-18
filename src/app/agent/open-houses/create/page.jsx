"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, User, Home, Mail, MessageSquare, Gift, HelpCircle, Ban, AlertCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import Loader from "@/components/loader";
import { toast } from "sonner";
import { Card, CardTitle } from "@/components/ui/card";

const openHouseSchema = z.object({
  openHouseStartTime: z.string().min(1, "Start time is required."),
  openHouseEndTime: z.string().min(1, "End time is required."),
  preferredLenderId: z.string().min(1, "Please select a preferred lender."),
  visitorQuestions: z.record(z.string(), z.boolean()).default({}),
  enableGiveaway: z.boolean().default(false),
  autoFollowUp: z.object({
    email: z.boolean().default(false),
    text: z.boolean().default(false),
  }),
})
  .refine((data) => {
    if (!data.openHouseStartTime || !data.openHouseEndTime) return true;

    const startTime = new Date(data.openHouseStartTime);
    const endTime = new Date(data.openHouseEndTime);

    return endTime > startTime;
  }, {
    message: "End time must be after start time",
    path: ["openHouseEndTime"],
  })
  .refine((data) => {
    if (!data.openHouseStartTime) return true;

    const startTime = new Date(data.openHouseStartTime);
    const now = new Date();

    return startTime >= now;
  }, {
    message: "Start time cannot be in the past",
    path: ["openHouseStartTime"],
  })
  .refine((data) => {
    if (!data.openHouseStartTime || !data.openHouseEndTime) return true;

    const startTime = new Date(data.openHouseStartTime);
    const endTime = new Date(data.openHouseEndTime);
    const diffHours = (endTime - startTime) / (1000 * 60 * 60);

    return diffHours >= 1;
  }, {
    message: "The open house must be at least 1 hour long",
    path: ["openHouseEndTime"],
  });

const FormRow = ({ icon, label, children }) => (
  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border">
    <div className="flex items-center space-x-3">
      {icon}
      <span className="font-medium text-gray-700">{label}</span>
    </div>
    {children}
  </div>
);

const DisabledRow = ({ icon, title, text }) => (
  <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg border">
    {icon}
    <div>
      <h3 className="font-medium text-gray-700">{title}</h3>
      <p className="text-sm text-gray-500">{text}</p>
    </div>
  </div>
);

const formatDateTimeForInput = (date) => {
  return date.toISOString().slice(0, 16);
};

export default function CreateOpenHouseForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const listingId = searchParams.get('listingId');

  const [lenders, setLenders] = useState([]);
  const [settings, setSettings] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [giveaway, setGiveaway] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [error, setError] = useState("");

  const activeQuestions = settings?.enableQuestions
    ? questions.filter(q => q.isActive)
    : [];

  const activeGiveaway = settings?.enableGiveaway && giveaway?.giveawayText ? giveaway : null;
  const { control, register, reset, handleSubmit, formState: { errors }, watch, setError: setFormError } = useForm({
    resolver: zodResolver(openHouseSchema),
    defaultValues: {
      visitorQuestions: (activeQuestions || []).reduce((acc, q) => {
        acc[q.id] = true;
        return acc;
      }, {}),
      enableGiveaway: false,
      autoFollowUp: { email: false, text: false },
    }
  });

  const startTime = watch("openHouseStartTime");
  const endTime = watch("openHouseEndTime");
  const preferredLenderId = watch("preferredLenderId");

  useEffect(() => {
    if (!listingId) {
      setError("No listing ID provided.");
      setIsDataLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        setIsDataLoading(true);
        const [lenderResponse, settingsResponse] = await Promise.all([
          api('/api/agent/lenders'),
          api('/api/agent/settings/questions')
        ]);

        if (!lenderResponse.success) {
          throw new Error(lenderResponse.message || "Failed to load lenders");
        }

        else if (!settingsResponse.success) {
          throw new Error(settingsResponse.message || "Failed to load settings");
        }

        else {
          setLenders(lenderResponse.data || []);
          setSettings(settingsResponse.data.settings);
          setQuestions(settingsResponse.data.questions || []);
          setGiveaway(settingsResponse.data.giveaway);
          const defaultQuestions = settingsResponse.data.settings.enableQuestions
            ? settingsResponse.data.questions
              .filter((q) => q.isActive)
              .reduce((acc, q) => {
                acc[q.id] = true;
                return acc;
              }, {})
            : {};

          reset({ visitorQuestions: defaultQuestions });
        }

      } catch (error) {
        setError(error.message);
      } finally {
        setIsDataLoading(false);
      }
    };
    loadData();
  }, [listingId, reset]);

  useEffect(() => {
    if (startTime && endTime) {
      const start = new Date(startTime);
      const end = new Date(endTime);
      const now = new Date();

      if (start < now) {
        setFormError("openHouseStartTime", {
          type: "manual",
          message: "Start time cannot be in the past"
        });
      } else {
        setFormError("openHouseStartTime", {});
      }

      if (end <= start) {
        setFormError("openHouseEndTime", {
          type: "manual",
          message: "End time must be after start time"
        });
      } else {
        setFormError("openHouseEndTime", {});
      }
    }
  }, [startTime, endTime, setFormError]);

  const onSubmit = async (data) => {
    setIsLoading(true);
    setError("");

    try {
      const selectedQuestionIds = Object.keys(data.visitorQuestions)
        .filter(id => data.visitorQuestions[id])
        .map(Number);

      const selectedGiveawayId = data.enableGiveaway && activeGiveaway ? activeGiveaway.id : null;

      const startTime = new Date(data.openHouseStartTime);
      const endTime = new Date(data.openHouseEndTime);
      const now = new Date();

      if (startTime < now) {
        setError("Start time cannot be in the past.");
        setIsLoading(false);
        return;
      }

      if (endTime <= startTime) {
        setError("End time must be after start time.");
        setIsLoading(false);
        return;
      }

      const payload = {
        listingId: Number(listingId),
        openHouseStartTime: startTime.toISOString(),
        openHouseEndTime: endTime.toISOString(),
        preferredLenderId: parseInt(data.preferredLenderId),
        enableEmailFollowUp: data.autoFollowUp.email,
        enableTextFollowUp: data.autoFollowUp.text,
        selectedQuestionIds,
        selectedGiveawayId,
      };

      const response = await api('/api/agent/open-houses/create', {
        method: 'POST',
        body: payload,
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to create open house");
      }

      toast.success("Open house created successfully.");
      router.push('/agent/open-houses');

    } catch (error) {
      toast.error(error.message);
    }
    finally {
      setIsLoading(false);
    }
  };

  if (isDataLoading) {
    return <div className="p-6 text-center"><Loader /></div>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} >
      <Card className="max-w-3xl mx-auto space-y-2 p-6 ">
        <CardTitle className="font-bold text-lg">Schedule Open House</CardTitle>

        {error && <div className="text-red-600 bg-red-50 p-3 rounded-md">{error}</div>}

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="flex flex-col space-y-1">
              <Label htmlFor="openHouseStartTime">Open House Start Time</Label>
              <Input
                id="openHouseStartTime"
                type="datetime-local"
                {...register("openHouseStartTime")}
                min={formatDateTimeForInput(new Date())}
              />
              {errors.openHouseStartTime && (
                <p className="text-sm text-destructive">{errors.openHouseStartTime.message}</p>
              )}
            </div>

            <div className="flex flex-col space-y-1">
              <Label htmlFor="openHouseEndTime">Open House End Time</Label>
              <Input
                id="openHouseEndTime"
                type="datetime-local"
                {...register("openHouseEndTime")}
                min={startTime || formatDateTimeForInput(new Date())}
              />
              {errors.openHouseEndTime && (
                <p className="text-sm text-destructive">{errors.openHouseEndTime.message}</p>
              )}
            </div>
          </div>
          <div className="flex flex-col space-y-1">
            <Label htmlFor="preferredLenderId">Preferred lender</Label>
            <Controller
              name="preferredLenderId"
              control={control}
              defaultValue="" // Add this to ensure it's never undefined
              render={({ field }) => (
                <>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value} // Use value instead of defaultValue
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="-Select-" />
                    </SelectTrigger>
                    <SelectContent>
                      {lenders.map(lender => (
                        <SelectItem key={lender.id} value={String(lender.id)}>
                          {lender.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.preferredLenderId && (
                    <p className="text-sm text-destructive">{errors.preferredLenderId.message}</p>
                  )}
                </>
              )}
            />
          </div>
        </div>


        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Visitor Questions</h2>
          {!settings?.enableQuestions ? (
            <DisabledRow icon={<Ban size={20} />} title="Questions are disabled" text="Enable this feature in your questions management panel to add questions." />
          ) : activeQuestions.length === 0 ? (
            <DisabledRow icon={<AlertCircle size={20} />} title="No active questions" text="You have not enabled any questions in your management panel." />
          ) : (
            activeQuestions.map((q) => (
              <Controller
                key={q.id}
                name={`visitorQuestions.${q.id}`}
                control={control}
                render={({ field }) => (
                  <FormRow icon={<HelpCircle size={20} />} label={q.questionText}>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormRow>
                )}
              />
            ))
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Auto Follow-up</h2>
          <Controller
            name="autoFollowUp.email"
            control={control}
            render={({ field }) => (
              <FormRow icon={<Mail size={20} />} label="Email follow up">
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormRow>
            )}
          />
          <Controller
            name="autoFollowUp.text"
            control={control}
            render={({ field }) => (
              <FormRow icon={<MessageSquare size={20} />} label="Text message follow up">
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormRow>
            )}
          />
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Giveaways</h2>
          {!settings?.enableGiveaway ? (
            <DisabledRow icon={<Ban size={20} />} title="Giveaways are disabled" text="Enable this feature in your questions management panel to add a giveaway." />
          ) : !activeGiveaway ? (
            <DisabledRow icon={<AlertCircle size={20} />} title="No giveaway set" text="Add your giveaway text in the questions management panel." />
          ) : (
            <Controller
              name="enableGiveaway"
              control={control}
              render={({ field }) => (
                <FormRow icon={<Gift size={20} />} label={activeGiveaway.giveawayText}>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormRow>
              )}
            />
          )}
        </div>

        <Button className="w-fit" type="submit" size="lg" variant="default" disabled={isLoading || isDataLoading}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Adding open house...
            </>
          ) : (
            "Add Open House"
          )}
        </Button>
      </Card>
    </form>
  )
} 