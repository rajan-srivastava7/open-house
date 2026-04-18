"use client";

import { useState, useEffect } from "react";
import { LenderForm } from "@/components/Forms/LenderForm";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useRouter, useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import Loader from "@/components/loader";

export default function EditLenderPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [lenderData, setLenderData] = useState(null);
  const router = useRouter();
  const params = useParams();
  const lenderId = params.id;

  useEffect(() => {
    if (!lenderId) return;
    const fetchLender = async () => {
      try {
        const { data, success, message } = await api(`/api/agent/lenders/${lenderId}`);
        if (!success) throw new Error(message);
        setLenderData(data);
      } catch (error) {
        toast.error(error.message || "Failed to fetch lender data.");
      } finally {
        setIsFetching(false);
      }
    };
    fetchLender();
  }, [lenderId]);

  const handleUpdateLender = async (data) => {
    setIsLoading(true);
    try {
      const response = await api(`/api/agent/lenders/${lenderId}`, {
        method: 'PATCH',
        body: data,
      });
      if (!response.success) {
        throw new Error(response.message || "Failed to update lender.");
      }
      toast.success("Lender updated successfully!");
      router.push('/agent/lenders');
    } catch (error) {
      setIsLoading(false);
      throw error; 
    }
    setIsLoading(false);
  };

  if (isFetching) {
    return <div className="p-10 text-center"><Loader /></div>;
  }
  
  if (!lenderData) {
     return <div className="p-10 text-center text-red-500">Lender not found.</div>;
  }

  return (
    <div className="min-h-screen p-6">
      <LenderForm
        setIsLoading={setIsLoading}
        submittingbutton="Updating..."
        onFormSubmit={handleUpdateLender}
        isLoading={isLoading}
        submitButtonText="Update Lender"
        defaultValues={lenderData}
      />
    </div>
  );
}