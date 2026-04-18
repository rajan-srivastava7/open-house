"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Camera,
  AlertCircle,
  Calendar,
  Clock,
  ImageIcon,
  FileText,
  Eye,
  Facebook,
  Share2,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import Loader from "@/components/loader";
import { ListingOverviewSection } from "@/components/shared/listings/ListingOverviewSection";
import { ImageGallery } from "@/components/shared/listings/ImageGallery";
import { ListingMediaSection } from "@/components/shared/listings/MediaSection";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import Image from "next/image";
import { jsPDF } from "jspdf";
import { formatDate, formatDateTime } from "@/lib/helpers";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export default function AgentOpenHouseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = params.id;

  const [listingData, setListingData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [newStartTime, setNewStartTime] = useState("");
  const [newEndTime, setNewEndTime] = useState("");
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);

  const [soldAlertOpen, setSoldAlertOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [currentQrUrl, setCurrentQrUrl] = useState("");

  const fetchListing = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api(`/api/agent/open-houses/${listingId}`);
      if (!response.success) throw new Error(response.message);
      setListingData(response.data);
    } catch (error) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!listingId) return;

    fetchListing();
  }, [listingId]);

  const handleShare = () => {
    const url = `${window.location.origin}/guest/open-houses/${listingId}`;
    navigator.clipboard.writeText(url);
    toast.success("Guest link copied!");
  };

  const handleMenuAction = (action) => {
    if (action === "edit")
      router.push(`/agent/listings/${listingId}/edit/details`);
  };

  const handleEditMedia = () => {
    router.push(`/agent/listings/${listingId}/edit/media`);
  };

  const handleViewQR = () => {
    if (listingData?.qrCodeUrl) {
      setCurrentQrUrl(listingData.qrCodeUrl);
      setQrModalOpen(true);
    } else {
      toast.error("No QR code available.");
    }
  };

  const handleDownloadPNG = async () => {
    if (!listingData?.qrCodeUrl) return;
    try {
      const response = await fetch(listingData.qrCodeUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `qr-code-${listingId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      toast.error("Failed to download PNG.");
    }
  };

  const handleDownloadPDF = async () => {
    if (!listingData?.qrCodeUrl) return;

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Open House Sign-In", pageWidth / 2, 25, { align: "center" });

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`Property: ${listingData.address}`, pageWidth / 2, 35, {
      align: "center",
    });

    doc.setDrawColor(180);
    doc.line(20, 40, pageWidth - 20, 40);

    const qrUrl = listingData.qrCodeUrl;
    const imgWidth = 120;
    const imgHeight = 120;
    const imgX = (pageWidth - imgWidth) / 2;
    const imgY = 60;

    try {
      const img = await fetch(qrUrl)
        .then((res) => res.blob())
        .then((blob) => {
          return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(blob);
          });
        });

      doc.addImage(img, "PNG", imgX, imgY, imgWidth, imgHeight);
    } catch (error) {
      console.error("Error loading QR code image:", error);
      doc.text("Error loading QR code image.", pageWidth / 2, 100, {
        align: "center",
      });
    }

    const footerY = 200 + imgHeight / 2;
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(
      "Scan the QR code to sign in and view property details.",
      pageWidth / 2,
      footerY,
      { align: "center" }
    );

    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text(
      "Generated by RealEstatePro • www.realestatepro.com",
      pageWidth / 2,
      285,
      { align: "center" }
    );

    doc.save(`open-house-${listingId}.pdf`);
  };

  const handleStatusChange = (newStatus) => {
    if (newStatus === "sold") {
      setSoldAlertOpen(true);
    }
  };

  const confirmSoldStatus = async () => {
    try {
      const res = await api(`/api/agent/open-houses/${listingId}`, {
        method: "PATCH",
        body: { status: "sold" },
      });
      if (!res.success) throw new Error(res.message);

      toast.success("Property marked as Sold. Emails sent.");
      setSoldAlertOpen(false);
      fetchListing(); // Refresh data
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    }
  };

  const openScheduleModal = () => {
    if (!listingData) return;
    // Convert ISO strings to datetime-local format (YYYY-MM-DDTHH:mm) for inputs
    const start = listingData.openHouseStartTime
      ? new Date(listingData.openHouseStartTime).toISOString().slice(0, 16)
      : "";
    const end = listingData.openHouseEndTime
      ? new Date(listingData.openHouseEndTime).toISOString().slice(0, 16)
      : "";
    setNewStartTime(start);
    setNewEndTime(end);
    setScheduleModalOpen(true);
  };

  const handleSaveSchedule = async () => {
    setIsSavingSchedule(true);
    try {
      const start = new Date(newStartTime);
      const end = new Date(newEndTime);
      const now = new Date();

      if (listingData.openHouseStatus !== "active") {
        if (start < now) throw new Error("Start time cannot be in the past.");
      }
      if (end <= start) throw new Error("End time must be after start time.");
      if ((end - start) / (1000 * 60 * 60) < 1)
        throw new Error("Open house must be at least 1 hour long.");

      const res = await api(`/api/agent/open-houses/${listingId}`, {
        method: "PATCH",
        body: {
          openHouseStartTime: newStartTime,
          openHouseEndTime: newEndTime,
        },
      });

      if (!res.success) throw new Error(res.message);
      toast.success("Schedule updated successfully!");
      setScheduleModalOpen(false);
      fetchListing();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSavingSchedule(false);
    }
  };

  if (isLoading)
    return (
      <div className="p-10 text-center">
        <Loader />
      </div>
    );
  if (error)
    return <div className="p-10 text-center text-red-500">Error: {error}</div>;
  if (!listingData)
    return (
      <div className="p-10 text-center text-gray-600">Listing not found.</div>
    );

  const {
    address,
    price,
    squareFt,
    bedrooms,
    baths,
    mls,
    yearBuilt,
    description,
    images,
    videoUrl,
    latitude,
    longitude,
    openHouseStartTime,
    openHouseEndTime,
    leads,
    status: listingStatus,
    openHouseStatus,
  } = listingData;

  const isSold = listingStatus === "sold";
  const isScheduleEditable = !isSold;
  const isStartTimeDisabled = openHouseStatus === "active";

  return (
    <div className="p-4 space-y-4">
      <div className="px-4 sm:px-6 lg:px-8 ">
        <div className="flex justify-end my-4">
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
            isOpenHouseView={true}
            onOpenHouseShare={handleShare}
            onMenuAction={handleMenuAction}
            listingStatus={listingStatus}
            onStatusChange={handleStatusChange}
            isSold={isSold}
          />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 px-6">
        <Card className="p-6 flex flex-col h-full">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold">Open House Schedule</h3>
            <Button
              variant="default"
              size="sm2"
              onClick={openScheduleModal}
              disabled={!isScheduleEditable}
            >
              Edit
            </Button>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            {openHouseStartTime ? (
              <>
                <div className="flex items-center justify-center gap-2 p-3 border rounded-lg flex-1 bg-gray-50">
                  <Calendar className="h-5 w-5 text-gray-500" />
                  <span className="text-sm font-medium">
                    {formatDateTime(openHouseStartTime, openHouseEndTime, true)}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-gray-500 text-sm">No schedule set.</p>
            )}
          </div>
        </Card>

        <Card className="p-6 flex flex-col h-full">
          <div className="mb-6">
            <h3 className="text-lg font-bold">QR Code Tools</h3>
            <p className="text-sm text-gray-500">
              Share sign-in link with visitors
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleDownloadPNG}
            >
              <ImageIcon className="h-4 w-4 mr-2" /> PNG
            </Button>
            <Button
              variant="outline"
              className="flex-1 "
              onClick={handleDownloadPDF}
            >
              <FileText className="h-4 w-4 mr-2" /> PDF
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={handleViewQR}
            >
              <Eye className="h-4 w-4 mr-2" /> View
            </Button>
          </div>
        </Card>

        <Card className="p-6 flex flex-col h-full">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold">All Leads</h3>
            <Button
              variant="default"
              size="sm2"
              onClick={() => router.push("/agent/leads")}
            >
              View
            </Button>
          </div>
          <div className="space-y-0 divide-y">
            {leads && leads.length > 0 ? (
              leads.map((lead) => (
                <div
                  key={lead.id}
                  className="flex items-center justify-between py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {lead.guestName}
                    </p>
                  </div>
                  <div className="text-sm text-gray-500">{lead.guestPhone}</div>

                  <div className="text-sm flex items-center gap-2 text-gray-500">
                    {formatDate(lead.createdAt, "short")}
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                </div>
              ))
            ) : (
              <p className="py-4 text-sm text-gray-500 text-center">
                No leads yet.
              </p>
            )}
          </div>
        </Card>

        <Card className="p-6 flex flex-col h-full">
          <h3 className="text-lg font-bold mb-6">Facebook</h3>
          <div className="space-y-3">
            <Button className="w-full bg-[#1877F2] hover:bg-[#166fe5] text-white font-semibold">
              <Share2 className="h-4 w-4 mr-2" /> Share
            </Button>
            {/* <Button className="w-full bg-[#1877F2] hover:bg-[#166fe5] text-white font-semibold">
              <Calendar className="h-4 w-4 mr-2" /> Auto-Create Event
            </Button> */}
          </div>
        </Card>
      </div>

      <div className="px-6">
        <ListingMediaSection
          latitude={latitude}
          longitude={longitude}
          videoUrl={videoUrl}
          address={address}
        />
      </div>

      <Dialog open={scheduleModalOpen} onOpenChange={setScheduleModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Schedule</DialogTitle>
            <DialogDescription>
              {openHouseStatus === "closed" &&
                "Re-opening this open house will set its status to 'Inactive'."}
              {openHouseStatus === "active" &&
                "Open house is currently Active. You can only extend the end time."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="start">Start Time</Label>
              <Input
                id="start"
                type="datetime-local"
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                disabled={isStartTimeDisabled}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="end">End Time</Label>
              <Input
                id="end"
                type="datetime-local"
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setScheduleModalOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveSchedule} disabled={isSavingSchedule}>
              {isSavingSchedule ? (
                <Loader className="h-4 w-4" />
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={soldAlertOpen} onOpenChange={setSoldAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark as Sold?</AlertDialogTitle>
            <AlertDialogDescription>
              This will change the listing status to "Sold", close the open
              house immediately, and send a notification email to all leads.
              This cannot be easily undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 text-white hover:bg-red-600"
              onClick={confirmSoldStatus}
            >
              Confirm Sold
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Open House QR Code</DialogTitle>
            <DialogDescription>
              Guests can scan this code to sign in.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center p-4">
            {currentQrUrl ? (
              <Image
                src={currentQrUrl}
                alt="QR Code"
                width={300}
                height={300}
              />
            ) : (
              <p>No QR code available.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
