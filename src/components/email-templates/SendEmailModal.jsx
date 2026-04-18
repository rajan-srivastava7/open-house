"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Send } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

export function SendEmailModal({ isOpen, onClose, leads, agent }) {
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
      const leadIds = leads.map(l => l.id);

      const response = await api('/api/agent/leads/email', {
        method: 'POST',
        body: {
          leadIds: leadIds,
          subject,
          message 
        }
      });

      if (!response.success) throw new Error(response.message);

      toast.success(`Email sent!`);
      onClose();
    } catch (error) {
      toast.error(error.message || "Failed to send email.");
    } finally {
      setIsSending(false);
    }
  };

  if (!leads || leads.length === 0 || !agent) return null;

  const agentDisplayName = `${agent.firstName} ${agent.lastName} <${agent.email}>`;
  
  const leadDisplayName = leads.length === 1 
    ? `${leads[0].guestName} <${leads[0].guestEmail}>`
    : `${leads.length} recipients`;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] w-[95vw] max-h-[90vh] flex flex-col p-0 gap-0">
        
        <DialogHeader className="px-6 py-4 border-b bg-gray-50 shrink-0">
          <DialogTitle className="text-lg font-semibold text-gray-800">
            {leads.length > 1 ? "Bulk Message" : "New Message"}
          </DialogTitle>
        </DialogHeader>
        
        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* From Field */}
          <div className="grid gap-1.5">
            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">From</Label>
            <div className="px-3 py-2 bg-gray-100 border border-gray-200 rounded-md text-sm text-gray-700 truncate">
              {agentDisplayName}
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">To</Label>
            <div className="px-3 py-2 bg-gray-100 border border-gray-200 rounded-md text-sm text-gray-700 truncate font-medium">
              {leadDisplayName}
            </div>
            {leads.length > 1 && (
              <p className="text-xs text-gray-400">
                Each recipient will receive a separate email addressed to them.
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="subject" className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Subject</Label>
            <Input
              id="subject"
              placeholder="Enter email subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="focus-visible:ring-yellow-400"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="message" className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Message</Label>
            <Textarea
              id="message"
              placeholder="Write your message here..."
              className="min-h-[200px] focus-visible:ring-yellow-400 resize-y" 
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
            className="bg-yellow-400 text-black hover:bg-yellow-500 font-semibold min-w-[120px]"
          >
            {isSending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            Send {leads.length > 1 ? `(${leads.length})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}