"use client"

import { useState, useMemo, useEffect } from "react"
import Image from "next/image"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Edit, Loader2, MoreHorizontal, Search, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { api } from "@/lib/api"
import Loader from "@/components/loader"
import { toast } from "sonner"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function PreferredLenders() {
  const router = useRouter();
  const [lenders, setLenders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("name");

  useEffect(() => {
    const fetchLenders = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          search: search,
          sortBy: sortBy,
        });
        const response = await api(`/api/agent/lenders?${params.toString()}`);
        if (!response.success) {
          throw new Error(response.message || "Failed to fetch lenders");
        }

        setLenders(response.data);
      } catch (error) {
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    };

    const handler = setTimeout(() => {
      fetchLenders();
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [search, sortBy]);

  const handleDelete = async (lenderId) => {
    const toastId = toast.loading("Deleting lender...");

    try {
      const response = await api(`/api/agent/lenders/${lenderId}`, { method: "DELETE" });
      if (!response.success) {
        throw new Error(response.message || "Failed to delete Lender");
      }
      setLenders(prev => prev.filter(lender => lender.id !== lenderId));
      toast.success("Lender deleted successfully.", { id: toastId });

    } catch (error) {
      toast.error(error.message, { id: toastId });
    }
  };

  const handleEdit = (lenderId) => {
    router.push(`/agent/lenders/edit/${lenderId}`)
  }

  const handleMarkPreferred = async (lenderId) => {
    const toastId = toast.loading("Updating preferred lender...");

    try {
      const response = await api(`/api/agent/lenders/${lenderId}/preferred`, {
        method: "PATCH",
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to update preferred lender");
      }

      // Update local state: set all others to false
      setLenders((prev) =>
        prev.map((l) =>
          l.id === lenderId
            ? { ...l, preferred: true }
            : { ...l, preferred: false }
        )
      );

      toast.success("Preferred lender updated successfully.", { id: toastId });
    } catch (error) {
      toast.error(error.message, { id: toastId });
    }
  };

  return (
    <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative w-full md:w-1/3">
          <Input
            placeholder="Search by Name, Email or Phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
          <Search className="absolute left-3 top-1/2 h-4 w-4 text-gray-400 -translate-y-1/2" />
        </div>

        <div className="w-full sm:w-auto">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Sort by Name</SelectItem>
              <SelectItem value="createdAt">Sort by Newest</SelectItem>
              <SelectItem value="email">Sort by Email</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-auto ml-auto">
           <Button className="font-semibold w-full" variant="default" size="lg" onClick={() => router.push('/agent/lenders/add')} >
            Add Lender
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-10"><Loader /></div>
      ) : error ? (
        <div className="text-center py-10 text-red-500">Error: {error}</div>
      ) : lenders.length === 0 ? (
        <div className="text-center py-10">No lenders found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {lenders.map((lender) => (
            <Card
              key={lender.id}
              className="relative flex flex-col sm:flex-row items-center sm:items-start gap-4 p-5 rounded-2xl border border-gray-200 bg-white hover:shadow-lg transition-all duration-200"
            >
              <div className="absolute top-2 right-2">
                <LenderActions
                  lenderId={lender.id}
                  isPreferred={lender.preferred}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onMarkPreferred={handleMarkPreferred}
                />

              </div>

              <div className="w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                <Image
                  src={lender.imageS3Key}
                  alt={lender.name}
                  width={80}
                  height={80}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 text-center sm:text-left">
                <h3 className="font-semibold text-base text-gray-900 truncate">
                  {lender.name}
                  {lender.preferred && (
                    <span title="Preferred Lender" className="ml-2 text-yellow-500 text-lg">⭐</span>
                  )}
                </h3>

                <p className="text-sm text-gray-600 mt-1 break-words">{lender.phone}</p>
                <p className="text-sm text-gray-500 mt-1 break-words">{lender.email}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}


function LenderActions({ lenderId, onEdit, onDelete, isPreferred, onMarkPreferred }) {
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
          <DropdownMenuItem onClick={() => onEdit(lenderId)}>
            <Edit className="mr-2 h-4 w-4" />
            <span>Edit</span>
          </DropdownMenuItem>

          {!isPreferred && (
            <DropdownMenuItem onClick={() => onMarkPreferred(lenderId)}>
              ⭐ <span>Mark as Preferred</span>
            </DropdownMenuItem>
          )}

          <DropdownMenuItem
            variant="destructive"
            onClick={() => setOpenDialog("delete")}
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={openDialog === "delete"} onOpenChange={() => setOpenDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Are you sure you want to delete this lender?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpenDialog(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onDelete(lenderId);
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
