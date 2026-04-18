"use client"
import { useEffect, useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { api } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Search, Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import Loader from "@/components/loader"

export default function AdminUsers() {
  const router = useRouter()
  const { user } = useAuth() 
  
  const [agentData, setAgentData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const observer = useRef();
  const lastAgentElementRef = useCallback(node => {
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
    if (!user) return;

    const debounceFetch = setTimeout(() => {
      const fetchAgents = async () => {
        if (page === 1) setIsLoading(true);
        else setIsFetchingMore(true);
        setError(null);
        
        try {
          const params = new URLSearchParams({
            page: String(page),
            search: searchQuery,
            status: statusFilter,
          });
          const { data, success, message } = await api(`/api/admin/users?${params.toString()}`);
          
          if (!success) throw new Error(message);
          
          const fetchedAgents = data || [];
          setAgentData(prev => (page === 1 ? fetchedAgents : [...prev, ...fetchedAgents]));
          setHasMore(fetchedAgents.length === 10);
        } catch (err) {
          setError(err.message || "Failed to fetch agents.");
          setHasMore(false);
        } finally {
          setIsLoading(false);
          setIsFetchingMore(false);
        }
      };
      fetchAgents();
    }, 300); 

    return () => clearTimeout(debounceFetch);
  }, [user, page, searchQuery, statusFilter]);

  const resetAndFetch = () => {
    setPage(1);
    setAgentData([]);
    setHasMore(true);
  };
  
  const handleFilterChange = (value) => {
    setStatusFilter(value);
    resetAndFetch();
  };
  
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    resetAndFetch();
  };

  const handleUpdateStatus = async (agentId, newStatus) => {
    setAgentData(prev => 
      prev.map(agent => 
        agent.id === agentId ? { ...agent, status: newStatus } : agent
      )
    );

    try {
      const { success, message } = await api(`/api/admin/users/${agentId}`, {
        method: 'PATCH',
        body: { isActive: newStatus }
      });

      if (!success) throw new Error(message);
      toast.success(newStatus ? "Agent activated" : "Agent deactivated");
    } catch (err) {
      toast.error(err.message || "Failed to update status");
      setAgentData(prev => 
        prev.map(agent => 
          agent.id === agentId ? { ...agent, status: !newStatus } : agent
        )
      );
    }
  };

  const renderStatusMessages = () => {
    if (isLoading && page === 1) {
      return (
        <tr className="border-b">
          <td colSpan={4} className="p-10 text-center"><Loader /></td>
        </tr>
      );
    }
    if (error) {
      return (
        <tr className="border-b">
          <td colSpan={4} className="p-10 text-center text-red-500">Error: {error}</td>
        </tr>
      );
    }
    if (agentData.length === 0 && !isLoading && !error) {
      return (
        <tr className="border-b">
          <td colSpan={4} className="p-10 text-center text-gray-500">No agents found.</td>
        </tr>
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
              Agents
            </CardTitle>

            <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 w-full sm:w-auto">
              <div className="relative w-full">
                <Input placeholder="Search by Name or Email" className="pl-9" value={searchQuery} onChange={handleSearchChange} />
                <Search className="absolute left-3 top-1/2 h-4 w-4 text-gray-400 -translate-y-1/2" />
              </div>
              <div className="sm:px-3">
                <Select value={statusFilter} onValueChange={handleFilterChange}>
                  <SelectTrigger className="w-full md:w-[160px]"><SelectValue placeholder="Sort By" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Deactivated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="admin" size="lg" disabled>
                + Add
              </Button>
            </div>
          </CardHeader>

          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-sm text-gray-700">
              <thead className="[&>tr>th]:font-medium [&>tr>th]:text-black [&>tr>th]:text-sm">
                <tr className="bg-pink-50 text-black text-left">
                  <th className="py-3 px-4 whitespace-nowrap">Agent Name</th>
                  <th className="py-3 px-4 whitespace-nowrap">Open Houses</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="[&>tr>td]:align-middle">
                {agentData.map((agent, index) => (
                  <tr 
                    ref={agentData.length === index + 1 ? lastAgentElementRef : null}
                    key={agent.id} 
                    className="border-b last:border-0"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium">{agent.firstName} {agent.lastName}</div>
                    </td>
                    <td className="py-3 px-4">{agent.openHouses ?? 0}</td>
                    <td className="py-3 px-4">
                      {agent.status ? (
                        <Badge variant="success">Active</Badge>
                      ) : (
                        <Badge variant="success">Deactivated</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 space-x-2 text-yellow-500 font-light">
                      {agent.status ? (
                        <Button variant="link2" className="p-0" onClick={() => handleUpdateStatus(agent.id, false)}>Deactivate</Button>
                      ) : (
                        <Button variant="link2" className="p-0" onClick={() => handleUpdateStatus(agent.id, true)}>Activate</Button>
                      )}
                      <span className="text-gray-400">|</span>
                      <Button variant="link2" className="p-0" disabled>Email</Button>
                    </td>
                  </tr>
                ))}
                {renderStatusMessages()}
              </tbody>
            </table>
            
            {isFetchingMore && 
              <div className="p-4 text-center"><Loader /></div>
            }

            {!hasMore && agentData.length > 0 && !isFetchingMore && 
              <div className="p-4 text-center text-sm text-gray-500">No more agents.</div>
            }
            
          </CardContent>
        </Card>
      </div>
    </main>
  )
}