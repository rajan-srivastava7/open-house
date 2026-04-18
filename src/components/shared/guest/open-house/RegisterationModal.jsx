import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { api } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, XCircle } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";


const guestSchema = z.object({
  guestName: z.string().min(1, "Name is required"),
  guestEmail: z.string().email("Invalid email address"),
  guestPhone: z.string().min(10, "Invalid phone number"),  
  hasAgent: z.boolean({ required_error: "Please select an option." }), 
  answers: z.record(z.string(), z.boolean()).default({}),
});

export const RegistrationModal= ({ onClose, questions, agentId, giveawayText, listingId })=> {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const AGENT_QUESTION_TEXT = "are you currently working with an agent?";
  const dynamicQuestions = questions.filter(
    q => !q.questionText.toLowerCase().includes(AGENT_QUESTION_TEXT)
  );

  const defaultAnswers = dynamicQuestions.reduce((acc, q) => {
    acc[q.id] = false; 
    return acc;
  }, {});

  const { control, register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      guestName: "",
      guestEmail: "",
      guestPhone: "",
      hasAgent: false,
      answers: defaultAnswers,
    },
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      const agentQuestion = questions.find(
        q => q.questionText.toLowerCase().includes(AGENT_QUESTION_TEXT)
      );

      const answersPayload = { ...data.answers };
      if (agentQuestion) {
        answersPayload[agentQuestion.id] = data.hasAgent;
      }

      const payload = {
        guestName: data.guestName,
        guestEmail: data.guestEmail,
        guestPhone: data.guestPhone,
        hasAgent: data.hasAgent, 
        answers: answersPayload,
        agentId: agentId,
      };

      const result = await api(`/api/guest/open-houses/${listingId}/register`, {
        method: 'POST',
        body: payload,
      });

      if (!result.success) throw new Error(result.message || "An error occurred.");
      toast.success("Thank you for signing in!");
      onClose();

    } catch (error) {
      toast.error("Registration Failed", { description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-1111 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <Card className="bg-white rounded-lg shadow-xl w-full max-w-lg m-4">
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="flex justify-between items-center border-b p-4">
            <h2 className="text-xl font-bold text-gray-800">Your Information</h2>
            <Button variant="ghost" size="icon" type="button" onClick={onClose}><XCircle className="h-5 w-5" /></Button>
          </div>

          <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
            {giveawayText && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md text-center">
                <p className="font-medium text-yellow-800">{giveawayText}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <Label htmlFor="guestName">Name</Label>
                <Input id="guestName" {...register("guestName")} placeholder="Enter name" />
                {errors.guestName && <p className="text-sm text-red-500 mt-1">{errors.guestName.message}</p>}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="guestEmail">Email</Label>
                  <Input id="guestEmail" {...register("guestEmail")} placeholder="Enter email" />
                  {errors.guestEmail && <p className="text-sm text-red-500 mt-1">{errors.guestEmail.message}</p>}
                </div>
                <div>
                  <Label htmlFor="guestPhone">Phone</Label>
                  <Input id="guestPhone" {...register("guestPhone")} placeholder="Enter phone number" />
                  {errors.guestPhone && <p className="text-sm text-red-500 mt-1">{errors.guestPhone.message}</p>}
                </div>
              </div>
            </div>

            {questions && questions.length > 0 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-800">We need to know:</h3>
                <Controller
                  name="hasAgent"
                  control={control}
                  render={({ field }) => (
                    <div className="p-4 border rounded-lg">
                      <Label className="font-medium">Are you currently working with an agent?</Label>
                      <RadioGroup
                        onValueChange={(value) => field.onChange(value === 'yes')}
                        value={field.value === undefined ? '' : (field.value ? 'yes' : 'no')}
                        className="flex gap-6 mt-2"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="yes" id="hasAgent-yes" />
                          <Label htmlFor="hasAgent-yes" className="font-normal">Yes</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="no" id="hasAgent-no" />
                          <Label htmlFor="hasAgent-no" className="font-normal">No</Label>
                        </div>
                      </RadioGroup>
                      {errors.hasAgent && <p className="text-sm text-red-500 mt-1">{errors.hasAgent.message}</p>}
                    </div>
                  )}
                />

                {dynamicQuestions.map((q) => (
                  <Controller
                    key={q.id}
                    name={`answers.${q.id}`}
                    control={control}
                    render={({ field }) => (
                      <div className="p-4 border rounded-lg">
                        <Label className="font-medium">{q.questionText}</Label>
                        <RadioGroup
                          onValueChange={(value) => field.onChange(value === 'yes')}
                          value={field.value ? 'yes' : 'no'}
                          className="flex gap-6 mt-2"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="yes" id={`q-${q.id}-yes`} />
                            <Label htmlFor={`q-${q.id}-yes`} className="font-normal">Yes</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="no" id={`q-${q.id}-no`} />
                            <Label htmlFor={`q-${q.id}-no`} className="font-normal">No</Label>
                          </div>
                        </RadioGroup>
                      </div>
                    )}
                  />
                ))}
              </div>
            )}

            <p className="text-xs text-gray-500">
              By signing in, you agree to receive emails and texts, including giveaway notifications. You can unsubscribe anytime.
            </p>
          </div>

          <div className="border-t p-4 bg-gray-50 rounded-b-lg">
            <Button type="submit" disabled={isSubmitting} className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-semibold">
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign In"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
