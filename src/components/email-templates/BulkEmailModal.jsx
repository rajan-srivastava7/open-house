"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Mail, Send, Users } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

export function BulkEmailModal({ isOpen, onClose, recipients, sender, view }) {

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSubject("");
      setMessage("");
    }
  }, [isOpen]);

  const handleSend = async () => {
    if (!subject.trim() || !message.trim()) {
      toast.error("Please enter a subject and message.");
      return;
    }

    setIsSending(true);
    try {
      const recipientIds = recipients.map(r => r.id);
      const response = await api('/api/admin/communication/email', {
        method: 'POST',
        body: {
          recipientIds: recipientIds,
          recipientType: view === 'agents' ? 'agents' : 'leads',
          subject,
          message 
        }
      });

      if (!response.success) throw new Error(response.message);

      toast.success(`Email sent successfully to ${recipients.length} recipient(s)!`);
      onClose();
    } catch (error) {
      toast.error(error.message || "Failed to send emails.");
    } finally {
      setIsSending(false);
    }
  };

  if (!recipients || recipients.length === 0 || !sender) return null;

  const senderDisplayName = `${sender.firstName} ${sender.lastName} <${sender.email}>`;

  const getRecipientDisplay = () => {
    const count = recipients.length;
    if (count === 1) {
      return `${recipients[0].name} <${recipients[0].email}>`;
    } else if (count <= 3) {
      return recipients.map(r => r.name).join(", ");
    } else {
      const firstTwo = recipients.slice(0, 2).map(r => r.name).join(", ");
      return `${firstTwo}, +${count - 2} others`;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] w-[95vw] max-h-[90vh] flex flex-col p-0 gap-0">
        
        <DialogHeader className="px-6 py-4 border-b bg-gray-50 shrink-0">
          <DialogTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            {recipients.length > 1 ? <Users className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
            {recipients.length > 1 ? "Bulk Message" : "New Message"}
          </DialogTitle>
        </DialogHeader>
        
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          
          <div className="grid gap-1.5">
            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">From</Label>
            <div className="px-3 py-2 bg-gray-100 border border-gray-200 rounded-md text-sm text-gray-700 truncate">
              {senderDisplayName}
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">To</Label>
            <div className="px-3 py-2 bg-gray-100 border border-gray-200 rounded-md text-sm text-gray-700 font-medium truncate">
              {getRecipientDisplay()}
            </div>
            {recipients.length > 1 && (
              <p className="text-xs text-gray-400 mt-1">
                Emails will be sent individually. Recipients will not see each other.
              </p>
            )}
          </div>

          <div className="h-px bg-gray-100 my-2"></div>

          <div className="grid gap-1.5">
            <Label htmlFor="subject" className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Subject</Label>
            <Input
              id="subject"
              placeholder="Enter email subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="focus-visible:ring-yellow-400 font-medium"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="message" className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Message</Label>
            <Textarea
              id="message"
              placeholder="Write your message here..."
              className="min-h-[250px] focus-visible:ring-yellow-400 resize-y text-base leading-relaxed p-4" 
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-2 shrink-0">
          <Button variant="outline" onClick={onClose} disabled={isSending}>
            Cancel
          </Button>
          <Button 
            onClick={handleSend} 
            disabled={isSending} 
            className="bg-yellow-400 text-black hover:bg-yellow-500 font-semibold min-w-[140px]"
          >
            {isSending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            {recipients.length > 1 ? `Send to ${recipients.length}` : "Send Email"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}