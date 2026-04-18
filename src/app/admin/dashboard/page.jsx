"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Home,
  Plus,
  ChevronDown,
  User,
  FlaskConical,
  Building2,
  Mail,
  FileText,
  Clock,
  CheckCircle,
  ChevronRight,
  Users,
  UserPlus,
  DollarSign,
  Calendar,
  TrendingUp,
  ClipboardList,
} from "lucide-react";
import { Avatar } from "@radix-ui/react-avatar";
import { AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { StatCard } from "@/components/shared/dashboard/StatCard";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatAddress, formatDate, formatDateTime, StatusBadge } from "@/lib/helpers";
import Loader from "@/components/loader";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";


const EmptyState = ({ message }) => (
  <div className="flex-1 flex items-center justify-center h-full">
    <p className="text-sm text-muted-foreground">{message}</p>
  </div>
);

const CardSkeleton = () => (
  <div className="h-[200px] flex items-center justify-center">
    <Loader />
  </div>
);

export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const [stats, setStats] = useState({totalagents: 0, totallistings: 0, totalleads: 0});
  const [agents, setAgents] = useState([]);
  const [openHouses, setOpenHouses] = useState([]);
  const [leads, setLeads] = useState([]);

  const [statsLoading, setStatsLoading] = useState(true);
  const [agentsLoading, setAgentsLoading] = useState(true);
  const [openHousesLoading, setOpenHousesLoading] = useState(true);
  const [leadsLoading, setLeadsLoading] = useState(true);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [currentQrUrl, setCurrentQrUrl] = useState('');

  useEffect(() => {
    if (user) {
      const fetchStats = async () => {
        setStatsLoading(true);
        try {
          const { data } = await api("/api/admin/dashboard-stats");
          setStats(data);
        } catch (error) { console.error("Failed to fetch stats:", error); } 
        finally { 
          setStatsLoading(false); 
        }
      };

      const fetchAgents = async () => {
        setAgentsLoading(true);
        try {
          const { data } = await api("/api/admin/users");
          setAgents(data || []);
        } catch (error) { console.error("Failed to fetch agents:", error); } 
        finally { 
          setAgentsLoading(false); 
        }
      };

      const fetchLeads = async () => {
        setLeadsLoading(true);
        try {
          const { data } = await api("/api/admin/leads");
          setLeads(data || []);
        } catch (error) { console.error("Failed to fetch leads:", error); } 
        finally { 
          setLeadsLoading(false); 
        }
      };

      const fetchOpenHouses = async () => {
        setOpenHousesLoading(true);
        try {
          const { data } = await api(`/api/admin/open-houses`);
          setOpenHouses(data || []);
        } catch (error) { console.error("Failed to fetch open houses:", error); } 
        finally { 
          setOpenHousesLoading(false); 
        }
      };

      fetchStats();
      fetchAgents();
      fetchLeads();
      fetchOpenHouses();
    }
  }, [user]);

  return (
    <main className="flex-1 px-6 pb-6">
      <div className="space-y-6">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
{statsLoading ? (
            [...Array(3)].map((_, i) => <div key={i} className="h-28 bg-gray-100 rounded-lg animate-pulse" />)
          ) : (
            <>
              <StatCard icon={Users} title="Total Agents" value={stats.totalagents} />
              <StatCard icon={ClipboardList} title="Total Listings" value={stats.totallistings} />
              <StatCard icon={FlaskConical} title="Total Leads" value={stats.totalleads} />
            </>
          )}
        </div>

        <div className="grid gap-8 md:grid-cols-2 ">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between mb-4">
              <CardTitle>Agents</CardTitle>
                <Button onClick={() => router.push("/admin/user-management")} variant="link2"> See all </Button>
            </CardHeader>
            <CardContent className="h-[200px] flex flex-col">
             {agentsLoading ? <CardSkeleton /> : (
                agents.length > 0 ? (
                  <div className="space-y-4">
                    {agents.map((agent, i) => (
                      <div key={i} className="flex items-center justify-between border-b border-gray-200 pb-3">
                        <p className="text-sm font-semibold">{agent.firstName} {agent.lastName}</p>
                        <p className="text-sm text-muted-foreground">{agent.openHouses ?? 0} Open Houses</p>
                      </div>
                    ))}
                  </div>
                ) : <EmptyState message="No agents found." />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Leads</CardTitle>
              <Button variant="link2" className="p-2"> See all </Button>
            </CardHeader>
            <CardContent>
              {leadsLoading ? <CardSkeleton /> : (
                leads.length > 0 ? (
                  <div className="space-y-3">
                    {leads.map((lead, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">{lead.name}</p>
                          <p className="text-xs text-muted-foreground">{lead.email}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-muted-foreground">{formatDate(lead.createdAt, 'short')}</span>
                          <Mail className="h-4 w-4 text-gray-400" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <EmptyState message="No leads found." />
              )}
            </CardContent>
          </Card>

        </div>

        <div className="space-y-6">
          <Card className="w-full bg-white shadow-md rounded-2xl">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Open Houses</CardTitle>
              <Button onClick={() => router.push("/admin/listing-management")} variant="link2" className="p-0"> See all </Button>
            </CardHeader>

            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm text-gray-700 table-fixed border-collapse">
                <colgroup>
                  <col className="w-[30%]" />
                  <col className="w-[20%]" />
                  <col className="w-[10%]" />
                  <col className="w-[10%]" />
                  <col className="w-[10%]" />
                </colgroup>
                <thead className="[&>tr>th]:font-light [&>tr>th]:text-white [&>tr>th]:text-sm">
                  <tr className="bg-gray-900 text-white text-left">
                    <th className="py-3 px-4 whitespace-nowrap">Property Address</th>
                    <th className="py-3 px-4 whitespace-nowrap">Open House</th>
                    <th className="py-3 px-4 whitespace-nowrap">Views</th>
                    <th className="py-3 px-4 whitespace-nowrap">Leads</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {openHousesLoading ? (
                    <tr><td colSpan={5} className="p-10 text-center"><Loader/></td></tr>
                  ) : openHouses.length === 0 ? (
                    <tr><td colSpan={5} className="p-10 text-center text-gray-500">No open houses found for this filter.</td></tr>
                  ) : (
                    openHouses.slice(0,4).map((house) => (
                      <tr key={house.id} className="border-b last:border-0">
                        <td className="py-3 px-4 whitespace-nowrap">{formatAddress(house.address)}</td>
                        <td className="py-3 px-4 whitespace-nowrap">{formatDateTime(house.startTime, house.endTime)}</td>
                        <td className="py-3 px-4 whitespace-nowrap">{house.views}</td>
                        <td className="py-3 px-4 whitespace-nowrap">{house.leads}</td>
                        <td className="py-3 px-4 whitespace-nowrap"><StatusBadge status={house.openHouseStatus} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
