"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Mail, MessageSquare, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import Loader from "@/components/loader";
import { useAuth } from "@/context/AuthContext"; // Assuming admin uses same auth context
import { SendEmailModal } from "@/components/email-templates/SendEmailModal";
import { BulkEmailModal } from "@/components/email-templates/BulkEmailModal";

export default function BulkCommunication() {
  const { user } = useAuth(); // Get current admin user details for "From" field

  const [view, setView] = useState("agents"); // 'agents' or 'leads'
  const [items, setItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Modal State
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [recipientsToEmail, setRecipientsToEmail] = useState([]);

  // --- Fetch Data ---
  const fetchData = async (reset = false) => {
    const currentPage = reset ? 1 : page;
    if (currentPage === 1) setIsLoading(true);
    else setIsFetchingMore(true);

    try {
      // Determine endpoint based on view
      const endpoint = view === 'agents'
        ? '/api/admin/communication/agents'
        : '/api/admin/communication/leads';

      const { data } = await api(`${endpoint}?page=${currentPage}`);
      const fetchedItems = data || [];

      setItems(prev => (currentPage === 1 ? fetchedItems : [...prev, ...fetchedItems]));
      setHasMore(fetchedItems.length === 10);
    } catch (err) {
      toast.error("Failed to fetch data.");
    } finally {
      setIsLoading(false);
      setIsFetchingMore(false);
    }
  };

  // Reset and fetch when view changes
  useEffect(() => {
    setPage(1);
    setItems([]);
    setSelectedIds([]);
    setHasMore(true);
    fetchData(true);
  }, [view]);

  // Infinite Scroll Observer
  const observer = useRef();
  const lastElementRef = useCallback(node => {
    if (isLoading || isFetchingMore) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setPage(prev => {
          const nextPage = prev + 1;
          // Hacky way to trigger fetch effect if we relied on [page] dependency,
          // but here we call fetch manually to avoid double-firing issues or complex effect deps
          return nextPage;
        });
      }
    });
    if (node) observer.current.observe(node);
  }, [isLoading, isFetchingMore, hasMore]);

  // Trigger fetch when page increments (via observer)
  useEffect(() => {
    if (page > 1) fetchData(false);
  }, [page]);


  // --- Selection Handlers ---
  const handleCheckboxChange = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (checked) => {
    if (checked) setSelectedIds(items.map(i => i.id));
    else setSelectedIds([]);
  };

  // --- Email Handler ---
  const handleEmailClick = () => {
    if (items.length === 0) {
      toast.error("No recipients available.");
      return;
    }

    let targets = [];
    if (selectedIds.length > 0) {
      // Email Selected
      targets = items.filter(item => selectedIds.includes(item.id));
    } else {
      // Email All (Visible)
      targets = items;
    }

    setRecipientsToEmail(targets);
    setIsEmailModalOpen(true);
  };

  const selectedCount = selectedIds.length;

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="text-lg font-semibold text-gray-800 w-full md:w-auto">
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(val) => val && setView(val)}
            className="flex border w-full rounded-md p-1 bg-white"
          >
            <ToggleGroupItem
              value="agents"
              className="
          text-sm
              data-[state=on]:bg-yellow-400 data-[state=on]:text-white
            "
            >
              Email to all Agents
            </ToggleGroupItem>
            <ToggleGroupItem
              value="leads"
              className=" data-[state=on]:bg-yellow-400 data-[state=on]:text-white text-sm"
            >
              Email to all Leads
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            variant="admin"
            size="sm2"
            className="border-2 border-yellow-400 text-yellow-400 bg-white hover:bg-yellow-50"
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            {selectedCount > 0 ? `Text (${selectedCount})` : "Text All"}
          </Button>

          <Button
            onClick={handleEmailClick}
            variant="admin"
            size="sm2"
            className="border-2 border-yellow-400 text-yellow-400 bg-white hover:bg-yellow-50"          >
            <Mail className="h-4 w-4 mr-2" />
            {selectedCount > 0 ? `Email (${selectedCount})` : "Email All"}
          </Button>
        </div>
      </div>

      {/* List Content */}
      <div className="mt-6 space-y-3">
        {/* Select All Row (Optional but good UX) */}
        {items.length > 0 && (
          <div className="flex items-center gap-3 px-3 py-2">
            <Checkbox
              checked={selectedIds.length === items.length && items.length > 0}
              onCheckedChange={handleSelectAll}
            />
            <span className="text-sm text-gray-500">Select All Loaded</span>
          </div>
        )}

        {isLoading && page === 1 ? (
          <div className="p-10 flex justify-center"><Loader /></div>
        ) : (
          items.map((item, index) => (
            <Card
              key={item.id}
              ref={index === items.length - 1 ? lastElementRef : null}
              className="flex flex-row items-center h-20 justify-between w-full p-3 rounded-xl border border-gray-200 hover:shadow-sm transition bg-white"
            >
              <div className="flex flex-row items-center gap-3 min-w-0">
                <Checkbox
                  checked={selectedIds.includes(item.id)}
                  onCheckedChange={() => handleCheckboxChange(item.id)}
                />

                <Avatar className="h-10 w-10 shrink-0">
                  <AvatarImage src={item.img} alt={item.name} className="object-cover" />
                  <AvatarFallback className="bg-gray-100 text-gray-500">{item.name[0]}</AvatarFallback>
                </Avatar>

                <div className="flex flex-col leading-tight truncate">
                  <p className="font-semibold text-sm text-gray-800 truncate">{item.name}</p>
                  <p className="text-xs text-gray-500 truncate">{item.phone}</p>
                  <p className="text-xs text-gray-500 truncate">{item.email}</p>
                </div>
              </div>

              <div className="flex items-center justify-end shrink-0">
                {/* Visual indicator only, actions handled via bulk buttons */}
                <div className="p-2 rounded-full bg-yellow-50">
                  <Mail className="text-yellow-500 h-4 w-4" />
                </div>
              </div>
            </Card>
          ))
        )}

        {isFetchingMore && <div className="p-4 flex justify-center"><Loader2 className="animate-spin text-yellow-500" /></div>}
        {!hasMore && items.length > 0 && <p className="text-center text-sm text-gray-400 py-4">No more recipients.</p>}
        {!isLoading && items.length === 0 && <p className="text-center text-gray-500 py-10">No {view} found.</p>}
      </div>

      {/* Email Modal */}
      {/* We pass the 'recipientsToEmail' as the 'leads' prop because the modal expects an array of objects with {name, email} */}
    <BulkEmailModal 
    view={view}
          isOpen={isEmailModalOpen}
          onClose={() => setIsEmailModalOpen(false)}
          recipients={recipientsToEmail}
          sender={user} // Pass the logged-in agent/admin info
       />

    </div>
  );
}