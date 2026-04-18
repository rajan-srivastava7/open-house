"use client";

import { useState } from "react";
import { LenderForm } from "@/components/Forms/LenderForm";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export default function AddLenderPage() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleCreateLender = async (data) => {
    if (!data.imageS3Key) {
          setIsLoading(false);
        throw new Error("A headshot image is required.");
      }
    try {
      const response = await api('/api/agent/lenders/create', {
        method: 'POST',
        body: data,
      });
      if (!response.success) {
        throw new Error(response.message || "Failed to add lender.");
      }
      toast.success("Lender added successfully!");
      router.push('/agent/lenders'); 
    } catch (error) {
      setIsLoading(false); 
      throw error;
    }
    finally {
    setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6">
      <LenderForm
        setIsLoading={setIsLoading}
        submittingbutton="Adding..."
        onFormSubmit={handleCreateLender}
        isLoading={isLoading}
        submitButtonText="Add Lender"
      />
    </div>
  );
}