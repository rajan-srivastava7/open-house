"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { 
  Search, Plus, Trash2, Ban, CheckCircle, User, 
  MoreHorizontal
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { toast } from "sonner";
import Loader from "@/components/loader";

export default function TeamManagementPage() {
  const router = useRouter();
  
  // Data State
  const [allAgents, setAllAgents] = useState([]);
  const [filteredAgents, setFilteredAgents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all', 'active', 'inactive'
  
  // Action State
  const [agentToDelete, setAgentToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // --- 1. Fetch Agents ---
  const fetchAgents = useCallback(async () => {
    setIsLoading(true);
    try {
      // Assuming you will create this GET route next
      const response = await api("/api/agent/team-management"); 
      if (!response.success) throw new Error(response.message);
      
      setAllAgents(response.data || []);
      setFilteredAgents(response.data || []);
    } catch (err) {
      toast.error(err.message || "Failed to load team members.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  // --- 2. Client-Side Filtering ---
  useEffect(() => {
    let result = allAgents;

    // Filter by Status
    if (statusFilter !== "all") {
      const isActive = statusFilter === "active";
      result = result.filter((agent) => agent.isActive === isActive);
    }

    // Filter by Search (Name, Email, Phone)
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(
        (agent) =>
          agent.firstName.toLowerCase().includes(lowerQuery) ||
          agent.lastName.toLowerCase().includes(lowerQuery) ||
          agent.email.toLowerCase().includes(lowerQuery) ||
          (agent.phone && agent.phone.includes(lowerQuery))
      );
    }

    setFilteredAgents(result);
  }, [searchQuery, statusFilter, allAgents]);

  // --- 3. Handlers ---

  const handleSearchChange = (e) => setSearchQuery(e.target.value);
  const handleStatusChange = (val) => setStatusFilter(val);

  const handleToggleStatus = async (agent) => {
    const newStatus = !agent.isActive;
    const action = newStatus ? "activate" : "deactivate";
    
    const toastId = toast.loading(`${newStatus ? "Activating" : "Deactivating"} agent...`);
    try {
      const res = await api(`/api/agent/team-management/${agent.id}`, {
        method: "PATCH",
        body: { isActive: newStatus }
      });
      
      if (!res.success) 
        throw new Error(res.message);
      
      // Update local state without refetching
      setAllAgents((prev) => 
        prev.map((a) => a.id === agent.id ? { ...a, isActive: newStatus } : a)
      );
      
      toast.success(`Agent ${action}d successfully.`, { id: toastId });
    } catch (err) {
      toast.error(`Failed to ${action} agent.`, { id: toastId });
    }
  };

  const confirmDelete = async () => {
    if (!agentToDelete) return;
    setIsDeleting(true);
    const toastId = toast.loading("Deleting agent...");
    
    try {
      const res = await api(`/api/agent/team-management/${agentToDelete.id}`, { 
        method: "DELETE" 
    });
      if (!res.success) 
        throw new Error(res.message);

      setAllAgents((prev) => prev.filter((a) => a.id !== agentToDelete.id));
      setAgentToDelete(null);
      toast.success("Agent deleted successfully.", { id: toastId });
    } catch (err) {
      toast.error(err.message || "Failed to delete agent.", { id: toastId });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* --- Top Bar --- */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative w-full md:w-1/3">
          <Input
            onChange={handleSearchChange}
            value={searchQuery}
            placeholder="Search by name, email or phone"
            className="pr-8 pl-9"
          />
          <Search className="absolute left-3 top-1/2 h-4 w-4 text-gray-500 -translate-y-1/2" />
        </div>

        <div className="w-full md:w-auto">
          <Select value={statusFilter} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-full md:w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Agents</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full md:w-auto ml-auto">
          <Button 
            variant="default" 
            size="lg" 
            onClick={() => router.push('/agent/team-management/create')} 
            className="w-full md:w-auto bg-yellow-400 text-black hover:bg-yellow-500"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Team Member
          </Button>
        </div>
      </div>

      {/* --- Table --- */}
      <Card className="p-0 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b bg-black/80">
            <tr className="text-left text-white">
              <th className="p-4 w-3/12 whitespace-nowrap">Name</th>
              <th className="p-4 w-2/12 whitespace-nowrap">Phone</th>
              <th className="p-4 w-3/12 whitespace-nowrap">Email</th>
              <th className="p-4 w-2/12 whitespace-nowrap">Status</th>
              <th className="p-4 w-1/12 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y">
            {isLoading ? (
               <tr><td colSpan={6} className="p-10 text-center"><Loader /></td></tr>
            ) : filteredAgents.length === 0 ? (
               <tr><td colSpan={6} className="p-10 text-center text-gray-500">No agents found.</td></tr>
            ) : (
              filteredAgents.map((agent) => (
                <tr key={agent.id} className="hover:bg-gray-50">
                  <td className="p-4 text-sm font-medium flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                        <User className="h-4 w-4" />
                    </div>
                    {agent.firstName} {agent.lastName}
                  </td>
                  <td className="p-4 text-sm text-gray-600 truncate">
                    {agent.phone || "N/A"}
                  </td>
                  <td className="p-4 text-sm text-gray-600 truncate">
                    {agent.email}
                  </td>
                  <td className="p-4 text-sm">
                    {agent.isActive ? (
                        <Badge className="bg-green-100 text-green-700 hover:bg-green-100 shadow-none border-green-200">Active</Badge>
                    ) : (
                        <Badge variant="secondary" className="bg-gray-100 text-gray-500 hover:bg-gray-100 shadow-none">Inactive</Badge>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => handleToggleStatus(agent)}>
                            {agent.isActive ? (
                                <>
                                    <Ban className="mr-2 h-4 w-4" /> Deactivate
                                </>
                            ) : (
                                <>
                                    <CheckCircle className="mr-2 h-4 w-4" /> Activate
                                </>
                            )}
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                            onClick={() => setAgentToDelete(agent)}
                            variant="destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      {/* --- Delete Confirmation Alert --- */}
      <AlertDialog open={!!agentToDelete} onOpenChange={(open) => !open && setAgentToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete 
              <span className="font-bold text-gray-900"> {agentToDelete?.firstName} {agentToDelete?.lastName}</span> 
              and remove their access to the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
                onClick={confirmDelete} 
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700 text-white"
            >
                {isDeleting ? <Loader className="h-4 w-4" /> : "Delete Agent"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}