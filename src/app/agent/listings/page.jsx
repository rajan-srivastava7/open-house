"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { List, Grid, House, Loader2, MoreHorizontal, Trash2, Edit, Plus, Search } from "lucide-react"
import Image from "next/image"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useRouter } from "next/navigation"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { api } from "@/lib/api"
import Loader from "@/components/loader"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import { formatAddress, formatPrice } from "@/lib/helpers"

export default function ListingsPage() {
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('createdAt_desc');
  const [view, setView] = useState("list");
  const [isMobile, setIsMobile] = useState(false);
  const [isDebouncing, setIsDebouncing] = useState(false);

  const router = useRouter();
  const observer = useRef();

  const lastListingElementRef = useCallback(node => {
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

    const debounceTimer = setTimeout(() => {
      setIsDebouncing(false);

      const fetchListings = async () => {
        if (page === 1) {
          setIsLoading(true);
        } else {
          setIsFetchingMore(true);
        }
        setError(null);

        try {
          const params = new URLSearchParams({
            page: String(page),
            status: statusFilter,
            search: searchQuery,
          });
          const response = await api(`/api/agent/listings?${params.toString()}`);

          if (!response.success) {
            throw new Error(response.message || "Failed fetch listings");
          }
          const fetchedListings = response.data || [];
          console.log("Fetched Listings:", fetchedListings);
          setListings(prev => (page === 1 ? fetchedListings : [...prev, ...fetchedListings]));
          setHasMore(fetchedListings.length === 10);

        } catch (error) {
          setError(error.message);
          setHasMore(false);
        } finally {
          setIsLoading(false);
          setIsFetchingMore(false);
        }
      };

      fetchListings();
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [page, statusFilter, searchQuery]);

  const resetAndFetch = () => {
    setPage(1);
    setListings([]);
    setHasMore(true);
  };

  const handleStatusChange = (newStatus) => {
    setStatusFilter(newStatus);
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

  const formatStatus = (status) => status ? status.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : "N/A";

  const showCurrentListings = listings.length > 0 && !isLoading;
  const showInitialLoader = isLoading && !isDebouncing;
  const showNoResults = listings.length === 0 && !isLoading && !isDebouncing && !error;

  const handleEdit = async (listingId) => {
    router.push(`/agent/listings/${listingId}/edit`)
  }

  const handleAddOpenHouse = async (listingId) => {
    router.push(`/agent/open-houses/create/?listingId=${listingId}`)
  }

  const handleDelete = async (listingId) => {
    const toastId = toast.loading("Deleting Listing...");

    try {
      const response = await api(`/api/agent/listings/${listingId}`, { method: "DELETE" });

      if (!response.success) {
        throw new Error(response.message || "Failed to delete listing");
      }
      toast.success("Listing deleted successfully.", { id: toastId });
      setListings(prev => prev.filter(q => q.id !== listingId));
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
            placeholder="Enter the Address"
            className="pr-8"
          />
          <Search className="absolute right-3 top-1/2 h-4 w-4 text-gray-500 -translate-y-1/2" />
        </div>

        <div className="w-full md:w-[160px]">
          <Select value={statusFilter} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="for-sale">For Sale</SelectItem>
              <SelectItem value="sold">Sold</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full md:w-auto">
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(val) => val && setView(val)}
            className="w-full md:w-auto border rounded-md p-0.5 bg-white"
          >
            <ToggleGroupItem
              value="list"
              aria-label="List view"
              disabled={isMobile}
              className={`
                w-1/2 md:w-auto justify-center transition-all
                ${isMobile ? 'opacity-50 cursor-not-allowed' : 'data-[state=on]:bg-black data-[state=on]:text-white'}
              `}
            >
              <List className="h-4 w-4" />
              <span className="ml-1 text-xs font-medium">List</span>
            </ToggleGroupItem>

            <ToggleGroupItem
              value="grid"
              aria-label="Grid view"
              className="w-1/2 md:w-auto justify-center data-[state=on]:bg-black data-[state=on]:text-white transition-all"
            >
              <Grid className="h-4 w-4" />
              <span className="ml-1 text-xs font-medium">Grid</span>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="w-full sm:w-auto ml-auto">
          <Button className="font-semibold w-full" variant="default" size="lg" onClick={() => router.push('/agent/listings/create')}>
            Create New Listing
          </Button>
        </div>
      </div>

      {showInitialLoader && (
        <div className="text-center py-4">
          <Loader />
        </div>
      )}

      {(showCurrentListings || isDebouncing) && (
        <>
          {view === "list" ? (
            <div className="space-y-4">
              {listings.map((listing, index) => (
                <div
                  ref={listings.length === index + 1 ? lastListingElementRef : null}
                  key={`${listing.id}-${index}`}
                >
                  <Card className="w-full relative cursor-pointer rounded-xl border p-3 hover:shadow-md hover:scale-102 transition-all">
                    {/* Actions in top-right */}
                    <div className="absolute top-2 right-2 z-10">
                      <ListingActions
                        listingId={listing.id}
                        status={listing.status}
                        onAdd={handleAddOpenHouse}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                      />
                    </div>

                    {/* Main clickable content */}
                    <div
                      onClick={() => router.push(`/agent/listings/${listing.id}`)}
                      className="flex items-center gap-4 pr-10"
                    >
                      {/* Image */}
                      <div className="w-[260px] h-[200px] flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        <Image
                          src={listing.images[0]}
                          alt={formatAddress(listing.address)}
                          width={260}
                          height={200}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Middle content */}
                      <div className="flex-1 min-w-0 space-y-4">
                        <div className="space-y-2">
                          <h3 className="font-bold truncate">
                            {formatAddress(listing.address)}
                          </h3>
                          <p className="text-sm truncate">
                            {formatAddress(listing.address, 'last')}
                          </p>
                        </div>

                        <div className="text-sm flex gap-2 items-center text-muted-foreground">
                          <span>
                            <House className="h-4 w-4" />
                          </span>
                          {listing.bedrooms} bd / {listing.baths} ba · {listing.squareFt} Sqft
                        </div>

                        <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-wide ${listing.status === 'sold' ? 'bg-red-50 text-red-700 border-red-200' : listing.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                          <span className="relative flex h-2 w-2">
                            <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${listing.status === 'sold' ? 'bg-red-400' : listing.status === 'pending' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                            <span className={`relative inline-flex h-2 w-2 rounded-full ${listing.status === 'sold' ? 'bg-red-500' : listing.status === 'pending' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                          </span>

                          <span>
                            {listing.status === 'sold' ? 'Sold' : listing.status === 'pending' ? 'Pending' : 'For Sale'}
                          </span>
                        </div>
                      </div>

                      <div className="ml-4 w-40 flex flex-col items-end gap-5 text-right">
                        <div className="font-bold text-2xl">
                          {formatPrice(listing.price)}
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
              {listings.map((listing, index) => (
                <div ref={listings.length === index + 1 ? lastListingElementRef : null} key={`${listing.id}-${index}`}>
                  <Card className="relative overflow-hidden pt-0 cursor-pointer rounded-xl border shadow-sm hover:scale-102 hover:shadow-md transition-all">
                    <div className="absolute top-2 right-2 z-10">
                      <ListingActions
                        listingId={listing.id}
                        status={listing.status}
                        onAdd={handleAddOpenHouse}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                      />
                    </div>
                    <div onClick={() => router.push(`/agent/listings/${listing.id}`)}>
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
                          <div className="space-y-2">
                            <h3 className="font-semibold text-base leading-tight truncate">
                              {formatAddress(listing.address)}
                            </h3>
                            <p className="text-sm text-muted-foreground truncate">
                              {formatAddress(listing.address, 'last')}
                            </p>
                          </div>

                          <p className="text-sm text-muted-foreground">
                            {listing.bedrooms} bd / {listing.baths} ba · {listing.squareFt} Sqft
                          </p>
                        </div>


                        <div className="flex items-center justify-between">
                          {/* Animated status badge */}
                          <div
                            className={`
                inline-flex items-center gap-2 rounded-full border px-3 py-1
                text-[11px] font-medium uppercase tracking-wide
                ${listing.status === 'sold'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : listing.status === 'pending'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'}
              `}
                          >
                            {/* Pulsing dot */}
                            <span className="relative flex h-2 w-2">
                              <span
                                className={`
                    absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping
                    ${listing.status === 'sold'
                                    ? 'bg-red-400'
                                    : listing.status === 'pending'
                                      ? 'bg-amber-400'
                                      : 'bg-emerald-400'}
                  `}
                              />
                              <span
                                className={`
                    relative inline-flex h-2 w-2 rounded-full
                    ${listing.status === 'sold'
                                    ? 'bg-red-500'
                                    : listing.status === 'pending'
                                      ? 'bg-amber-500'
                                      : 'bg-emerald-500'}
                  `}
                              />
                            </span>

                            <span>
                              {listing.status === 'sold'
                                ? 'Sold'
                                : listing.status === 'pending'
                                  ? 'Pending'
                                  : 'For sale'}
                            </span>
                          </div>
                          <div className="font-bold text-2xl">{formatPrice(listing.price)}</div>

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
        <div className="text-center py-10">No listings found.</div>
      )}
    </div>
  )
}

function ListingActions({ listingId, onEdit, onAdd, onDelete, status }) {
  const [openDialog, setOpenDialog] = useState(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          {status !== 'sold' &&
            <DropdownMenuItem onClick={() => onAdd(listingId)}>
              <Plus className="h-4 w-4" />
              <span>Add Open House</span>
            </DropdownMenuItem>
          }
          <DropdownMenuItem
            color="text-red-500"
            variant="destructive"
            onClick={() => setOpenDialog("delete")}
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete Listing</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={openDialog === "delete"} onOpenChange={() => setOpenDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All associated open houses will also be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpenDialog(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onDelete(listingId);
                setOpenDialog(null);
              }}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </>
  );
}