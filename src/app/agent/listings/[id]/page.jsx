"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, Camera } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import Loader from "@/components/loader";
import { ListingOverviewSection } from "@/components/shared/listings/ListingOverviewSection";
import { ListingMediaSection } from "@/components/shared/listings/MediaSection";
import { toast } from "sonner";
import { ImageGallery } from "@/components/shared/listings/ImageGallery";

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = params.id;

  const [listingData, setListingData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  

  useEffect(() => {
    if (!listingId) return;

    const fetchListing = async () => {
      setIsLoading(true);
      try {
        const response = await api(`/api/agent/listings/${listingId}`);
        if (!response.success) {
          throw new Error(
            response.message || "Failed to load listing details."
          );
        }
        setListingData(response.data);
      } catch (error) {
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchListing();
  }, [listingId]);


  const handleEditMedia = () => {
    if (listingData) {
      router.push(`/agent/listings/${listingData.id}/edit/media`);
    }
  };

  const handleAddOpenHouse = () => {
    if (listingData) {
        router.push(`/agent/open-houses/create?listingId=${listingData.id}`);
    }
};

  const handleShare = () => {
    if (!listingData) return;

    const details = `
🏡 *Property Details*
--------------------------------
📍 Address: ${listingData.address || "N/A"}
💲 Price: ${
      listingData.price ? `$${listingData.price.toLocaleString()}` : "N/A"
    }
🛏 Bedrooms: ${listingData.bedrooms || "N/A"}
🛁 Baths: ${listingData.baths || "N/A"}
📐 Square Feet: ${listingData.squareFt || "N/A"}
📅 Year Built: ${listingData.yearBuilt || "N/A"}
🔖 MLS: ${listingData.mls || "N/A"}
📊 Status: ${listingData.status || "N/A"}

📝 Description:
${listingData.description || "No description available."}`;

    navigator.clipboard.writeText(details.trim());
    toast.success("Listing details copied to clipboard!");
  };

  const handleEditDetails = () => {
    if (listingData) {
      router.push(`/agent/listings/${listingData.id}/edit/details`);
    }
  };

  if (isLoading) {
    return (
      <div className="p-10 text-center">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-10 text-center text-red-500 flex items-center justify-center gap-2">
        <AlertCircle size={20} /> Error: {error}
      </div>
    );
  }

  if (!listingData) {
    return (
      <div className="p-10 text-center text-gray-600">Listing not found.</div>
    );
  }

  const {
    address,
    price,
    squareFt,
    bedrooms,
    baths,
    status,
    mls,
    yearBuilt,
    description,
    images = [],
    videoUrl,
    latitude,
    longitude,
  } = listingData;

  return (
    <div className="p-4">
      <Card className="px-4 sm:px-6 lg:px-8  !rounded-md">
      <div className="flex justify-end">
          <Button
            onClick={handleEditMedia}
            variant="outline"
            size="lg"
          >
            <Camera className="h-4 w-4" />
            Edit Media
          </Button>
        </div>
       
         <ImageGallery images={images || []} />


          {/* OVERVIEW SECTION */}
          <ListingOverviewSection
            address={address}
            price={price}
            squareFt={squareFt}
            bedrooms={bedrooms}
            baths={baths}
            mls={mls}
            yearBuilt={yearBuilt}
            description={description}
            isAgent={true}
            listingStatus={status}
            onAddOpenHouse={handleAddOpenHouse}

            onEditDetails={handleEditDetails}
            onShare={handleShare}
          />

        {/* MEDIA SECTION (MAP + VIDEO) */}
        <ListingMediaSection
          latitude={latitude}
          longitude={longitude}
          videoUrl={videoUrl}
          address={address}
        />
      </Card>
      </div>
  );
}