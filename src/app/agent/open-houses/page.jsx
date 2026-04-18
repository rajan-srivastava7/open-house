"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { List, Grid, House, Loader2, MoreHorizontal, Trash2, Search } from "lucide-react"
import Image from "next/image"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useRouter } from "next/navigation"
import { api } from "@/lib/api"
import Loader from "@/components/loader"
import { toast } from "sonner"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatAddress, formatDateTime, formatPrice } from "@/lib/helpers"

export default function OpenHousesPage() {
  const [isDebouncing, setIsDebouncing] = useState(false);
  const [openhouses, setOpenHouses] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [openHouseStatusFilter, setOpenHouseStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('createdAt_desc');

  const [view, setView] = useState("list");
  const [isMobile, setIsMobile] = useState(false);
  const router = useRouter();

  const observer = useRef();
  const lastOpenHouseElementRef = useCallback((node) => {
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
    setIsDebouncing(true);

    const debounceFetch = setTimeout(() => {
      setIsDebouncing(false);

      const fetchOpenHouses = async () => {
        if (page === 1) {
          setIsLoading(true);
        }
        else {
          setIsFetchingMore(true);
        }
        setError(null);
        try {
          const params = new URLSearchParams({
            page: String(page),
            openHouseStatus: openHouseStatusFilter,
            search: searchQuery,
            sortBy: sortBy,
          });
          const result = await api(`/api/agent/open-houses?${params.toString()}`);

          if (result.success) {
            const fetchedOpenHouses = result.data || [];
            setOpenHouses(prev => (page === 1 ? fetchedOpenHouses : [...prev, ...fetchedOpenHouses]));
            setHasMore(fetchedOpenHouses.length === 10);
          }

        } catch (err) {
          setError(err.message || "Failed to fetch open houses.");
          setHasMore(false);
        } finally {
          setIsLoading(false);
          setIsFetchingMore(false);
        }
      };
      fetchOpenHouses();
    }, 500);
    return () => clearTimeout(debounceFetch);
  }, [page, openHouseStatusFilter, searchQuery, sortBy]);

  const resetAndFetch = () => {
    setPage(1);
    setOpenHouses([]);
    setHasMore(true);
  };

  const handleStatusChange = (newStatus) => {
    setOpenHouseStatusFilter(newStatus);
    resetAndFetch();
  };

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    resetAndFetch();
  };

  useEffect(() => {
    const handleResize = () => {
      const isSmall = window.innerWidth < 768;
      setIsMobile(isSmall);
      if (isSmall) setView("grid");
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const formatStatus = (status) => status ? status.replace(/\b\w/g, l => l.toUpperCase()) : "N/A";

  const showCurrentOpenHouses = openhouses.length > 0 && !isLoading;
  const showInitialLoader = isLoading && !isDebouncing;
  const showNoResults = openhouses.length === 0 && !isLoading && !isDebouncing && !error;

  const formatAddressLine = (address, part = "first") => {
    const value = formatAddress(address, part);
    return Array.isArray(value) ? value.join(", ") : value;
  };

  const handleClose = async (listingId) => {
    const toastId = toast.loading("Closing open house...");

    try {
      const response = await api(`/api/agent/open-houses/${listingId}/close`, { method: "PATCH" });
      if (!response.success) {
        throw new Error(response.message || "Failed to close open house");
      }

      toast.success("Open House Closed successfully.", { id: toastId });
      setOpenHouses(prev => prev.map(listing => listing.id === listingId ? { ...listing, openHouseStatus: 'closed' } : listing));

    } catch (error) {
      toast.error(error.message, { id: toastId });
    }
  };

  const handleRemove = async (listingId) => {
    const toastId = toast.loading("Removing open house...");

    try {
      const response = await api(`/api/agent/open-houses/${listingId}/remove`, { method: "PATCH" });

      if (!response.success) {
        throw new Error(response.message || "Failed to remove open house");
      }

      toast.success("Open House removed successfully.", { id: toastId });
      setOpenHouses(prev => prev.filter(q => q.id !== listingId));
    } catch (error) {
      toast.error(error.message, { id: toastId });
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative w-full md:w-1/3">
          <Input
            onChange={handleSearchChange}
            placeholder="Enter address"
            className="pr-9"
          />
          <Search className="absolute right-3 top-1/2 h-4 w-4 text-gray-500 -translate-y-1/2" />
        </div>

        <div className="w-full md:w-auto">
          <Select value={openHouseStatusFilter} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-full md:w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full md:w-auto">
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(val) => val && setView(val)}
            className="w-full md:w-auto border rounded-lg  bg-white p-1" 
          >
            <ToggleGroupItem
              value="list"
              aria-label="List view"
              disabled={isMobile}
              className={` px-4 rounded-lg 
                cursor-pointer w-1/2 md:w-auto justify-center transition-all
                ${isMobile ? 'opacity-50 cursor-not-allowed' : 'data-[state=on]:bg-black data-[state=on]:text-white'}
              `}
            >
              <List className="h-4 w-4" />
              <span className="ml-1 text-xs font-medium">List</span>
            </ToggleGroupItem>

            <ToggleGroupItem
              value="grid"
              aria-label="Grid view"
              className="cursor-pointer px-4 !rounded-lg w-1/2 md:w-auto justify-center data-[state=on]:bg-black data-[state=on]:text-white transition-all"
            >
              <Grid className="h-4 w-4" />
              <span className="ml-1 text-xs font-medium">Grid</span>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="w-full md:w-auto ml-auto">
          <Button className="font-semibold w-full" variant="default" size="lg" onClick={() => router.push('/agent/listings/create')} >
            Create Open House
          </Button>
        </div>
      </div>

      {showInitialLoader && (
        <div className="text-center py-4">
          <Loader />
        </div>
      )}

      {(showCurrentOpenHouses || isDebouncing) && (
        <>
          {view === "list" ? (
            <div className="space-y-4">
              {openhouses.map((listing, index) => (
                <div ref={openhouses.length === index + 1 ? lastOpenHouseElementRef : null} key={`${listing.id}-${index}`}>
                  <Card className="w-full relative cursor-pointer rounded-xl border p-3 hover:shadow-md hover:scale-102 transition-all">
                    <div className="absolute top-2 right-2 z-10">
                      <OpenHouseActions
                        listingId={listing.id}
                        status={listing.openHouseStatus}
                        onClose={handleClose}
                        onRemove={handleRemove}
                      />
                    </div>
                    <div onClick={() => router.push(`/agent/open-houses/${listing.id}`)} className="flex items-center gap-4 pr-10">
                      <div className="w-[260px] h-[200px] flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        <Image
                          src={(listing.images[0])}
                          alt={formatAddress(listing.address)}
                          width={260}
                          height={200}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-4">
                        <div className="space-y-1">
                          <h3 className="font-bold truncate">
                            {formatAddressLine(listing.address)}
                          </h3>
                          <p className="text-sm truncate">
                            {formatAddressLine(listing.address, 'last')}
                          </p>
                        </div>

                        <div className="font-normal text-sm flex gap-2 items-center  text-muted-foreground">
                          <span className="">
                            <House  className="text-black h-4 w-4" />
                          </span>
                          {listing.bedrooms} bd / {listing.baths} ba · {listing.squareFt} Sqft
                          
                        </div>
                        <p className="text-sm text-muted-foreground">
                             {formatDateTime(listing.openHouseStartTime, listing.openHouseEndTime)}
                           </p>
                        
                      </div>

                      <div className="ml-4 w-36 flex flex-col items-end gap-5">
                        <div className="font-bold text-2xl">{formatPrice(listing.price)}</div>
                            <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-wide ${listing.openHouseStatus === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : listing.openHouseStatus === 'inactive' ? 'bg-amber-50 text-amber-700 border-amber-200' : listing.openHouseStatus === 'closed' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                            <span className="relative flex h-2 w-2">
                              <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${listing.openHouseStatus === 'active' ? 'bg-emerald-400' : listing.openHouseStatus === 'inactive' ? 'bg-amber-400' : listing.openHouseStatus === 'closed' ? 'bg-red-400' : 'bg-gray-400'}`}/>
                              <span
                                className={`relative inline-flex h-2 w-2 rounded-full ${listing.openHouseStatus === 'active' ? 'bg-emerald-500' : listing.openHouseStatus === 'inactive' ? 'bg-amber-500' : listing.openHouseStatus === 'closed' ? 'bg-red-500' : 'bg-gray-500'}`} />
                            </span>

                            <span>{formatStatus(listing.openHouseStatus)}</span>
                          </div>
                      </div>
                    </div>
                  </Card>
                </div>
              ))}

              {isFetchingMore && (
                <div className="text-center py-4">
                  <Loader />
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {openhouses.map((listing, index) => (
                <div
                  ref={openhouses.length === index + 1 ? lastOpenHouseElementRef : null}
                  key={`${listing.id}-${index}`}
                >
                  <Card className="relative overflow-hidden pt-0 cursor-pointer rounded-xl border shadow-sm hover:scale-102 hover:shadow-md transition-all">
                    <div onClick={() => router.push(`/agent/open-houses/${listing.id}`)}>
                      <div className="absolute top-1 right-2 z-10">
                        <OpenHouseActions
                          listingId={listing.id}
                          status={listing.openHouseStatus}
                          onClose={handleClose}
                          onRemove={handleRemove}
                        />
                      </div>

                      <div className="w-full h-[220px] overflow-hidden bg-gray-100">
                        <Image
                          src={listing.images[0]}
                          alt={formatAddress(listing.address)}
                          width={400}
                          height={250}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <CardContent className="p-4 space-y-4">
                        <div className="space-y-4">
                          <div className="space-y-1">
                            <h3 className="font-bold text-lg leading-tight truncate">
                              {formatAddressLine(listing.address)}
                            </h3>
                            <p className="text-semibold text-sm truncate">
                              {formatAddressLine(listing.address, 'last')}
                            </p>
                          </div>
                          <div className="text-sm flex gap-2 items-center justify-between text-muted-foreground">
                              <span className="flex items-center gap-2">
                                <House className="h-4 w-4 text-black" />
                                {listing.bedrooms} bd / {listing.baths} ba · {listing.squareFt} Sqft
                              </span>
                              <div className="text-sm text-muted-foreground">
                            {formatDateTime(listing.openHouseStartTime, listing.openHouseEndTime)}
                          </div>
                          </div>
                         
                        </div>

                        {/* Bottom row: price + animated status */}
                        <div className="flex items-end justify-between">
                          <div className="font-bold text-2xl">
                            {formatPrice(listing.price)}
                          </div>

                          {/* Animated status badge */}
                          <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-wide ${listing.openHouseStatus === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : listing.openHouseStatus === 'inactive' ? 'bg-amber-50 text-amber-700 border-amber-200' : listing.openHouseStatus === 'closed' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                            <span className="relative flex h-2 w-2">
                              <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${listing.openHouseStatus === 'active' ? 'bg-emerald-400' : listing.openHouseStatus === 'inactive' ? 'bg-amber-400' : listing.openHouseStatus === 'closed' ? 'bg-red-400' : 'bg-gray-400'}`}/>
                              <span
                                className={`relative inline-flex h-2 w-2 rounded-full ${listing.openHouseStatus === 'active' ? 'bg-emerald-500' : listing.openHouseStatus === 'inactive' ? 'bg-amber-500' : listing.openHouseStatus === 'closed' ? 'bg-red-500' : 'bg-gray-500'}`} />
                            </span>

                            <span>{formatStatus(listing.openHouseStatus)}</span>
                          </div>
                        </div>
                      </CardContent>
                    </div>
                  </Card>
                </div>

              ))}

              {isFetchingMore && (
                <div className="col-span-full text-center py-4">
                  <Loader />
                </div>
              )}
            </div>
          )}
        </>
      )}

      {error && !isLoading && (
        <div className="p-6 text-center text-red-500">Error: {error}</div>
      )}

      {showNoResults && (
        <div className="text-center py-10">No open houses found.</div>
      )}
    </div>
  )
}


function OpenHouseActions({ listingId, status, onClose, onRemove }) {
  const [openDialog, setOpenDialog] = useState(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>


        <DropdownMenuContent align="end">
          {status === "active" &&
            <DropdownMenuItem
              onClick={() => setOpenDialog("close")}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              <span>Close Open House</span>
            </DropdownMenuItem>
          }

          <DropdownMenuItem
            variant="destructive"
            onClick={() => setOpenDialog("remove")}
          >
            <Trash2 className="h-4 w-4" />
            <span>Remove Open House</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={openDialog === "close"} onOpenChange={() => setOpenDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close open house?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will mark the open house as closed. You can still view it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpenDialog(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onClose(listingId);
                setOpenDialog(null);
              }}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              Close open house
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={openDialog === "remove"} onOpenChange={() => setOpenDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Are you sure you want to remove this open house?.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpenDialog(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onRemove(listingId);
                setOpenDialog(null);
              }}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}