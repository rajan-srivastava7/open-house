"use client";
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { Bath, Bed, TriangleRight, Loader2, AlertCircle, Clock, CheckCircle, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Countdown from "react-countdown";

import Image from "next/image";

import { ImageGallery } from "@/components/shared/listings/ImageGallery";
import { ListingMediaSection } from "@/components/shared/listings/MediaSection";
import { StatusCard } from '@/components/shared/guest/open-house/StatusCard';
import { SimpleNavbar } from '@/components/shared/guest/open-house/Navbar';
import { RegistrationModal } from '@/components/shared/guest/open-house/RegisterationModal';
import { ActiveOpenHouse } from '@/components/shared/guest/open-house/ActiveOpenHouse';
import Loader from '@/components/loader';

const guestSchema = z.object({
  guestName: z.string().min(1, "Name is required"),
  guestEmail: z.string().email("Invalid email address"),
  guestPhone: z.string().min(10, "Invalid phone number"),
  hasAgent: z.boolean({ required_error: "Please select an option." }),
  answers: z.record(z.string(), z.boolean()).default({}),
});

export default function GuestOpenHousePage() {
  const params = useParams();
  const listingId = params.id;

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const viewLogged = useRef(false);


  useEffect(() => {
    if (!listingId) return;

    const logPageView = async (id) => {
      if (viewLogged.current) return;
      viewLogged.current = true;

      try {
        await fetch(`/api/guest/open-houses/${id}`, {
          method: 'PATCH',
        });
        console.log("View logged.");
      } catch (viewError) {
        console.error("Failed to log page view:", viewError);
      }
    };

    const fetchListing = async () => {
      setIsLoading(true);
      setError(null);
      try {
      const result = await fetch(`/api/guest/open-houses/${listingId}`);
      const response = await result.json();

        if (!response.success) {
          throw new Error(result.message || "Failed to load data.");
        }
        setData(response.data);
        
        if (response.data.status === 'active') {
          setIsModalOpen(true);
          logPageView(listingId);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchListing();
  }, [listingId]);

  const renderContent = () => {
    if (isLoading) {
      return <div className="p-10 text-center"><Loader /></div>;
    }
    if (error) {
      return <StatusCard icon={<AlertCircle size={48} />} title="Error" message={error} />;
    }
    if (!data) {
      return <StatusCard icon={<AlertCircle size={48} />} title="Not Found" message="Listing not found." />;
    }

    switch (data.status) {
      case 'sold':
        return <StatusCard icon={<CheckCircle size={48} />} title="Property Sold" message="This property is no longer on the market." />;
      case 'for-sale':
        return <StatusCard icon={<XCircle size={48} />} title="Not an Open House" message="This property is not currently scheduled for an open house." />;
      case 'closed':
        return <StatusCard icon={<XCircle size={48} />} title="Open House Ended" message="This open house has already finished." />;
      case 'inactive':
        return <CountdownTimer startTime={data.startTime} />;
      case 'active':
        return (
          <ActiveOpenHouse
            listing={data.listing}
            agent={data.agent}
            lender={data.lender}
            questions={data.questions}
            giveawayText={data.giveawayText}
          />
        );
      default:
        return <StatusCard icon={<AlertCircle size={48} />} title="Error" message="An unknown error occurred." />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <SimpleNavbar onRegisterClick={() => setIsModalOpen(true)} />
      <main className="p-4">
        {renderContent()}
      </main>
      {isModalOpen && data?.status === 'active' && (
        <RegistrationModal
          onClose={() => setIsModalOpen(false)}
          agentId={data.agent.id}
          questions={data.questions}
          giveawayText={data.giveawayText}
          listingId={listingId}
        />
      )}
    </div>
  );
}


function CountdownTimer({ startTime }) {
  return (
    <Card className="max-w-md mx-auto mt-20 p-8 text-center flex flex-col items-center gap-4">
      <div className="text-yellow-500"><Clock size={48} /></div>
      <h1 className="text-2xl font-bold">Open House Not Started</h1>
      <p className="text-gray-600">This open house will begin in:</p>
      <div className="text-3xl font-bold text-gray-800 mt-2"><Countdown date={startTime} /></div>
    </Card>
  );
}



