"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Search,
  Check,
  X,
  ChevronRight,
  Download,
  MessageSquare,
  Mail,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import Loader from "@/components/loader";
import { formatAddress, formatDate } from "@/lib/helpers";
import { useAuth } from "@/context/AuthContext";
import { SendEmailModal } from "@/components/email-templates/SendEmailModal";

export default function LeadsPage() {
  const router = useRouter();
  const { user: agent } = useAuth();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
// ✅ Modal State
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [leadsToEmail, setLeadsToEmail] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("createdAt_desc");
  const [hasAgentFilter, setHasAgentFilter] = useState("all");
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [agentInfo, setAgentInfo] = useState(null);

  const observer = useRef();
  const lastLeadElementRef = useCallback(
    (node) => {
      if (isLoading || isFetchingMore) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setPage((prevPage) => prevPage + 1);
        }
      });
      if (node) observer.current.observe(node);
    },
    [isLoading, isFetchingMore, hasMore]
  );

  useEffect(() => {
    const debounceFetch = setTimeout(() => {
      const fetchLeads = async () => {
        if (page === 1) setIsLoading(true);
        else setIsFetchingMore(true);
        setError(null);
        try {
          const params = new URLSearchParams({
            page: String(page),
            search: searchQuery,
            sortBy: sortBy,
            hasAgent: hasAgentFilter,
          });
          const response = await api(`/api/agent/leads?${params.toString()}`);
          if (!response.success) throw new Error(response.message);
          const fetchedLeads = response.data || [];
          setLeads((prev) =>
            page === 1 ? fetchedLeads : [...prev, ...fetchedLeads]
          );
          setHasMore(fetchedLeads.length === 10);
        } catch (err) {
          setError(err.message);
          setHasMore(false);
        } finally {
          setIsLoading(false);
          setIsFetchingMore(false);
        }
      };
      fetchLeads();
    }, 400);
    return () => clearTimeout(debounceFetch);
  }, [page, searchQuery, sortBy, hasAgentFilter]);

  const resetAndFetch = () => {
    setPage(1);
    setLeads([]);
    setHasMore(true);
  };

  const handleSortChange = (v) => {
    setSortBy(v);
    resetAndFetch();
  };
  const handleFilterChange = (v) => {
    setHasAgentFilter(v);
    resetAndFetch();
  };
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    resetAndFetch();
  };

  const handleCheckboxChange = (leadId) => {
    setSelectedLeadIds((prev) =>
      prev.includes(leadId)
        ? prev.filter((id) => id !== leadId)
        : [...prev, leadId]
    );
  };
  const handleSelectAll = (checked) => {
    if (checked) setSelectedLeadIds(leads.map((l) => l.id));
    else setSelectedLeadIds([]);
  };

  const handleExport = async () => {
    setLoading(true);
    try {
      let url = `/api/agent/leads/export`;
      const params = new URLSearchParams({
        search: searchQuery,
        sortBy,
        hasAgent: hasAgentFilter,
      });

      let response;
      if (selectedLeadIds.length > 0) {
        response = await api(url, {
          method: "POST",
          body: { leadIds: selectedLeadIds },
        });
      } else {
        response = await api(`${url}?${params.toString()}`, {
        });
      }

      if (!response.ok && !response.success)
        throw new Error("Export failed.");

      const blob =
        response.blob instanceof Function ? await response.blob() : response;
      const urlObj = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = urlObj;
      a.download = `leads_${new Date().toLocaleDateString()}.csv`;
      a.click();
      a.remove();
      toast.success(
        selectedLeadIds.length > 0
          ? `Exported ${selectedLeadIds.length} selected leads`
          : "Exported all leads"
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailClick = () => {
    if (!leads.length) {
      toast.error("No leads available to email.");
      return;
    }

    let targetLeads = [];

    if (selectedCount > 0) {
      // Email Selected
      targetLeads = leads.filter(l => selectedLeadIds.includes(l.id));
    } else {
      // Email All (Visible)
      // Note: If you have pagination, "Email All" usually implies emailing everyone in the DB.
      // For simplicity here, we are emailing everyone currently loaded in the view.
      // If you want to email the *entire* database result, that requires a different backend flow (bulk job).
      // We'll stick to "visible leads" for this interactive modal to be safe.
      targetLeads = leads;
    }

    setLeadsToEmail(targetLeads);
    setIsEmailModalOpen(true);
  };

  const selectedCount = selectedLeadIds.length;

  return (
    <>
      <div className="p-6 space-y-4">
        {/* Search and filters */}
        <div className="flex flex-col md:flex-row md:items-center gap-3  ">
          <div className="relative w-full md:w-1/3">
            <Input
              placeholder="Name, email or address"
              value={searchQuery}
              onChange={handleSearchChange}
            />
            <Search className="absolute right-3 top-1/2 h-4 w-4 text-gray-500 -translate-y-1/2" />
          </div>
          <Select value={hasAgentFilter} onValueChange={handleFilterChange}>
            <SelectTrigger className="w-full md:w-[160px]">
              <SelectValue placeholder="Has agent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Has Agent (All)</SelectItem>
              <SelectItem value="true">Yes</SelectItem>
              <SelectItem value="false">No</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={handleSortChange}>
            <SelectTrigger className="w-full md:w-[160px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="createdAt_desc">Newest First</SelectItem>
              <SelectItem value="name_asc">Name (A-Z)</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full md:w-auto md:ml-auto sm:justify-end">
            <Button disabled={loading} variant="default" size="lg" className="w-full sm:w-auto" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" /> Exporting...
                </>
              ) : selectedCount > 0 ? (
                `Export (${selectedCount})`
              ) : (
                "Export All"
              )}
            </Button>

            <Button
              className="border bg-white border-black w-full sm:w-auto"
              variant="outline"
              size="lg"
              onClick={handleEmailClick}
            >
              <Mail className="mr-2 h-4 w-4" />{" "}
              {selectedCount > 0 ? `Email (${selectedCount})` : "Email All"}
            </Button>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-end gap-4 justify-end">
          {/* <Button className="border bg-white border-black" variant="outline" size="lg">
            <MessageSquare className="mr-2 h-4 w-4" />{" "}
            {selectedCount > 0 ? `Text (${selectedCount})` : "Text All"}
          </Button> */}

          
        </div>

        {/* Table */}
        <Card className="p-0 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-b bg-black/80">
              <tr className="text-left text-white">
                <th className="p-4 w-1/12">
                  <Checkbox
                    checked={
                      selectedLeadIds.length === leads.length && leads.length > 0
                    }
                    onCheckedChange={handleSelectAll}
                  />
                </th>
                <th className="p-4 w-2/12 whitespace-nowrap">Name</th>
                <th className="p-4 w-2/12 whitespace-nowrap">Phone</th>
                <th className="p-4 w-2/12 whitespace-nowrap">Email</th>
                <th className="p-4 w-2/12 whitespace-nowrap">Has Agent</th>
                <th className="p-4 w-2/12 whitespace-nowrap">Property</th>
                <th className="p-4 w-1/12 whitespace-nowrap">Date</th>
                <th className="p-4 w-1/12"></th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {leads.map((lead, i) => (
                <tr
                  ref={leads.length === i + 1 ? lastLeadElementRef : null}
                  key={lead.id}
                  className="hover:bg-gray-50"
                >
                  <td className="p-4 align-middle">
                    <Checkbox
                      checked={selectedLeadIds.includes(lead.id)}
                      onCheckedChange={() => handleCheckboxChange(lead.id)}
                    />
                  </td>
                  <td className="p-4 text-sm font-medium truncate">{lead.guestName}</td>
                  <td className="p-4 text-sm text-gray-600 truncate">
                    {lead.guestPhone}
                  </td>
                  <td className="p-4 text-sm text-gray-600 truncate">
                    {lead.guestEmail}
                  </td>
                  <td className="p-4 text-sm">
                    {lead.hasAgent ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <X className="h-5 w-5" />
                    )}
                  </td>
                  <td className="p-4 text-sm text-gray-600 flex items-center gap-2">
                    <Image
                      src={lead.listingImage || "/logo.png"}
                      alt={lead.listingAddress}
                      width={40}
                      height={40}
                      className="rounded-md w-10 h-10 object-cover"
                    />
                    <span className="truncate">
                      {formatAddress(lead.listingAddress)}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-600">
                    {formatDate(lead.createdAt)}
                  </td>
                  <td className="p-4 text-gray-400">
                    <ChevronRight
                      className="h-5 text-black/80 w-5 cursor-pointer"
                      onClick={() => router.push(`/agent/leads/${lead.id}`)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {isLoading && <Loader />}
          {error && (
            <div className="p-10 text-center text-red-500">Error: {error}</div>
          )}
          {!isLoading && !error && leads.length === 0 && (
            <div className="p-10 text-center text-gray-500">No leads found.</div>
          )}
        </Card>
        <SendEmailModal 
        isOpen={isEmailModalOpen} 
        onClose={() => setIsEmailModalOpen(false)} 
        leads={leadsToEmail} // Pass the array of leads
        agent={agent} 
      />
      </div>
    </>
  );
}
