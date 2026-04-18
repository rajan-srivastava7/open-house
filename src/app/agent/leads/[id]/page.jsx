"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, User, Mail, Phone, Trash, Share2, FileText, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import Loader from "@/components/loader";
import SavedNotes from "@/components/shared/leads/SavedNotes";
import AddNoteForm from "@/components/shared/leads/AddNoteForm";
import { SendEmailModal } from "@/components/email-templates/SendEmailModal";
import { useAuth } from "@/context/AuthContext";

export default function LeadDetailPage() {
  const router = useRouter();
  const params = useParams();
  const leadId = params.id;
  const { user: agent } = useAuth();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("answers");
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const fetchLeadData = async () => {
    try {
      const response = await api(`/api/agent/leads/${leadId}`);
      if (!response.success) {
        throw new Error(response.message || "Failed to load lead details.");
      }
      setData(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (leadId) fetchLeadData();
  }, [leadId]);

  const handleShare = async () => {
    if (navigator.share && data?.lead) {
      try {
        await navigator.share({
          title: `Lead: ${data.lead.guestName}`,
          text: `Contact information for ${data.lead.guestName}:\nEmail: ${data.lead.guestEmail}\nPhone: ${data.lead.guestPhone}`,
        });
      } catch (err) {
        console.error("Share failed:", err);
      }
    } else {
      toast.info("Share not supported on this device, or data not loaded.");
    }
  };

  const handleDelete = async () => {
    const toastId = toast.loading("Deleting lead...");

    try {
      const res = await api(`/api/agent/leads/${leadId}`, { method: 'DELETE' });
      if (!res.success)
        throw new Error(res.message || "Failed to delete lead");
      toast.success("Lead deleted successfully.", { id: toastId });
      router.push('/agent/leads');
    } catch (err) {
      toast.error(err.message, { id: toastId });
    }
  };

  if (isLoading) {
    return <div className="p-10 text-center"><Loader /></div>;
  }
  if (error) {
    return <div className="p-10 text-center text-red-500">Error: {error}</div>;
  }
  if (!data) {
    return <div className="p-10 text-center text-gray-500">Lead not found.</div>;
  }

  const { lead, answers, notes } = data;

  return (
    <div className="pb-6 px-6 space-y-6">
      <Card className="p-6">
        <div className="mb-10 space-y-4">
          <div className="flex justify-between items-start">

            <div className="space-y-2">
              <div className="flex items-center gap-3 text-sm">
                <User className="h-5 w-5" />
                <h1 className="font-semibold text-lg">{lead.guestName}</h1>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-5 w-5" />
                <h1 className="text-sm">{lead.guestEmail}</h1>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-5 w-5" />
                <h1 className="text-sm">{lead.guestPhone}</h1>
              </div>
            </div>

            <div className="flex gap-2">
              <Button className="bg-transparent shadow-none hover:text-gray-600 hover:bg-transparent" size="icon" onClick={handleShare}>
                <Share2 />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button className="bg-transparent shadow-none hover:text-gray-600 hover:bg-transparent" size="icon">
                    <Trash />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. It will permanently delete this lead and all their answers and notes.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-red-500 text-white hover:bg-red-600">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          <hr />
        </div>

        <hr />

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full pb-2 ">
           <TabsList className="grid w-full grid-cols-3">
             <TabsTrigger className="cursor-pointer flex flex-col justify-center items-center font-bold border-b-2 border-gray-200 border-l-0 border-r-0 border-t-0  data-[state=active]:pb-1" value="answers">
              <MessageSquare className="h-5 w-5 " />
              <span className="text-sm font-bold">Answers</span>
            </TabsTrigger>
             <TabsTrigger className="cursor-pointer flex flex-col justify-center items-center font-bold border-b-2 border-gray-200 border-l-0 border-r-0 border-t-0  data-[state=active]:pb-1" value="notes">
              <FileText className="h-5 w-5" />
              <span className="text-sm font-bold">Notes</span>
            </TabsTrigger>

            <TabsTrigger
                className="cursor-pointer flex flex-col justify-center items-center font-bold border-b-2 border-gray-200 border-l-0 border-r-0 border-t-0 data-[state=active]:pb-1"
                value="email"
              onClick={(e) => {
                e.preventDefault();
                setIsEmailModalOpen(true);
              }}
            >
              <Mail className="h-5 w-5" /> <span className="text-sm font-bold">Send Email</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="answers" className="mt-10 space-y-4">
            <div>
              <div className="text-sm font-bold">Are you currently working with an agent?</div>
              <div className="text-sm">{lead.hasAgent ? 'Yes' : 'No'}</div>
            </div>

            {answers.map((item, index) => (
              <div key={index}>
                <div className="text-sm font-bold">{item.questionText}</div>
                <div className="text-sm">{item.answer ? 'Yes' : 'No'}</div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="notes" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <AddNoteForm leadId={leadId} onNoteAdded={fetchLeadData} />
              <SavedNotes notes={notes} />
            </div>
          </TabsContent>

        </Tabs>
      </Card>

      <SendEmailModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        leads={[lead]}
        agent={agent}
      />
    </div>
  );
}

