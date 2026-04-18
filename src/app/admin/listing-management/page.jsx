"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
import Image from "next/image";
import { toast } from "sonner";
import Loader from "@/components/loader";
import { formatAddress, formatDateTime, StatusBadge } from "@/lib/helpers";


export default function ListingManagement() {
  const router = useRouter();
  const { user } = useAuth();

  const [openHouses, setOpenHouses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [currentQrUrl, setCurrentQrUrl] = useState('');

  const observer = useRef();
  const lastHouseElementRef = useCallback(node => {
    if (isLoading || isFetchingMore) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setPage(prevPage => prevPage + 1);
      }
    });
    if (node) observer.current.observe(node);
  }, [isLoading, isFetchingMore, hasMore]);

  useEffect(() => {
    if (!user)
      return;
    const debounceFetch = setTimeout(() => {
      const fetchOpenHouses = async () => {
        if (page === 1) setIsLoading(true);
        else setIsFetchingMore(true);
        setError(null);
        try {
          const params = new URLSearchParams({
            page: String(page),
            search: searchQuery,
            status: statusFilter,
          });
          const { data, success, message } = await api(`/api/admin/open-houses?${params.toString()}`);
          if (!success) throw new Error(message);

          const fetchedHouses = data || [];
          setOpenHouses(prev => (page === 1 ? fetchedHouses : [...prev, ...fetchedHouses]));
          setHasMore(fetchedHouses.length === 10);
        } catch (err) {
          setError(err.message || "Failed to fetch open houses.");
          setHasMore(false);
        } finally {
          setIsLoading(false);
          setIsFetchingMore(false);
        }
      };
      fetchOpenHouses();
    }, 300);
    return () => clearTimeout(debounceFetch);
  }, [user, page, searchQuery, statusFilter]);

  const resetAndFetch = () => {
    setPage(1);
    setOpenHouses([]);
    setHasMore(true);
  };

  const handleFilterChange = (value) => { setStatusFilter(value); resetAndFetch(); };
  const handleSearchChange = (e) => { setSearchQuery(e.target.value); resetAndFetch(); };

  const handleViewQR = (qrUrl) => {
    if (!qrUrl) {
      toast.error("No QR code found for this open house.");
      return;
    }
    setCurrentQrUrl(qrUrl);
    setQrModalOpen(true);
  };

  const handleDelete = async (houseId) => {
    const toastId = toast.loading("Deleting open house...");
    try {
      const { success, message } = await api(`/api/admin/open-houses/${houseId}`, {
        method: 'PATCH',
      });
      if (!success) throw new Error(message);

      toast.success("Open house reverted to 'For Sale' listing.", { id: toastId });
      setOpenHouses(prev => prev.filter(house => house.id !== houseId));
    } catch (err) {
      toast.error(err.message || "Failed to delete.", { id: toastId });
    }
  };

  const renderStatusMessages = () => {
    if (isLoading && page === 1) {
      return (
        <tr className="border-b"><td colSpan={6} className="p-10 text-center"><Loader /></td></tr>
      );
    }
    if (error) {
      return (
        <tr className="border-b"><td colSpan={6} className="p-10 text-center text-red-500">Error: {error}</td></tr>
      );
    }
    if (openHouses.length === 0 && !isLoading && !error) {
      return (
        <tr className="border-b"><td colSpan={6} className="p-10 text-center text-gray-500">No open houses found.</td></tr>
      );
    }
    return null;
  };

  return (
    <main className="flex-1 px-6">
      <div className="p-3 space-y-5">
        <Card className="w-full bg-white shadow-md rounded-2xl">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b pb-4 space-y-3 sm:space-y-0">
            <CardTitle className="text-lg font-semibold text-gray-800 text-center sm:text-left">
              Open Houses
            </CardTitle>
            <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-3 space-y-3 sm:space-y-0 w-full sm:w-auto">
              <div className="relative w-full md:w-auto">
                <Input placeholder="Search by Address" className="pl-9" value={searchQuery} onChange={handleSearchChange} />
                <Search className="absolute left-3 top-1/2 h-4 w-4 text-gray-400 -translate-y-1/2" />
              </div>
              <Select value={statusFilter} onValueChange={handleFilterChange}>
                <SelectTrigger className="w-full md:w-[160px]"><SelectValue placeholder="Sort By" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="admin" size="lg" disabled>
                + Add
              </Button>
            </div>
          </CardHeader>

          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-sm text-gray-700">
              <thead className="[&>tr>th]:font-medium [&>tr>th]:text-black [&>tr>th]:text-sm">
                <tr className="bg-pink-50 text-black text-left">
                  <th className="py-3 px-4">Property Address</th>
                  <th className="py-3 px-4">Open House</th>
                  <th className="py-3 px-4">Leads</th>
                  <th className="py-3 px-4">Views</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {openHouses.map((house, index) => (
                  <tr
                    ref={openHouses.length === index + 1 ? lastHouseElementRef : null}
                    key={house.id}
                    className="border-b last:border-0"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">{formatAddress(house.address)}</td>
                    <td className="py-3 px-4 whitespace-nowrap">{formatDateTime(house.startTime, house.endTime)}</td>
                    <td className="py-3 px-4 whitespace-nowrap">  {house.leads ?? 0}</td>
                    <td className="py-3 px-4 whitespace-nowrap">{house.views}</td>
                    <td className="py-3 px-4 whitespace-nowMrap"><StatusBadge status={house.openHouseStatus} /></td>
                    <td className="py-3 px-4 space-x-2 text-yellow-500 font-light whitespace-nowrap">
                      <Button variant="link2" className="p-0" onClick={() => handleViewQR(house.qrCodeUrl)}>
                        View QR
                      </Button>
                      <span className="text-gray-400">|</span>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="link2" className="p-0">Delete</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action will remove the open house status from "{formatAddress(house.address)}" and revert it to a "For Sale" listing. This cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(house.id)} className="bg-red-500 text-white hover:bg-red-600">
                              Delete Open House
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </td>
                  </tr>
                ))}
                {renderStatusMessages()}
              </tbody>
            </table>

            {isFetchingMore &&
              <div className="p-4 text-center"><Loader /></div>
            }
            {!hasMore && openHouses.length > 0 && !isFetchingMore &&
              <div className="p-4 text-center text-sm text-gray-500">No more open houses.</div>
            }
          </CardContent>
        </Card>
      </div>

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
              <Image src={currentQrUrl} alt="Open House QR Code" width={300} height={300} />
            ) : (
              <p>No QR code available.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}