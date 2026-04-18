import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function AddNoteForm({ leadId, onNoteAdded }) {
  const [noteText, setNoteText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await api(`/api/agent/leads/${leadId}/notes`, {
        method: 'POST',
        body: { noteText },
      });
      if (!res.success) throw new Error(res.message);
      toast.success("Note saved!");
      setNoteText("");
      onNoteAdded();
    } catch (err) {
      toast.error(err.message || "Failed to save note.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSaveNote} className="space-y-4">
      <h3 className="font-semibold">Add Notes</h3>
      <Textarea
        placeholder="Private notes about lead..."
        value={noteText}
        onChange={(e) => setNoteText(e.target.value)}
        rows={5}
        className="min-h-[150px]"
      />
      <Button type="submit" size="lg" disabled={isSubmitting} className="">
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading...
          </>
          ) : (
            <span className="font-semibold">
              Save Notes
            </span>
            )}
      </Button>
    </form>
  );
}
