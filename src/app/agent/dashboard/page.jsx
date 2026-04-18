"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Home, Plus, User, FlaskConical, Building2, FileText, Clock, ChevronRight, BarChart, Calendar, ImageIcon, MapPinned, CalendarArrowDown, CalendarClock } from "lucide-react"
import { StatCard } from "@/components/shared/dashboard/StatCard"
import Image from "next/image"
import Loader from "@/components/loader"
import { formatAddress, formatDate } from "@/lib/helpers"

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

export default function AgentDashboard() {
  const router = useRouter()
  const { user } = useAuth()
  console.log(user)
  const [stats, setStats] = useState({ Listings: 0, TotalOpens: 0, LeadsAcquired: 0, LeadsPerListing: 0 });
  const [openHouses, setOpenHouses] = useState([]);
  const [leads, setLeads] = useState([]);
  const [listings, setListings] = useState([]);

  const [statsLoading, setStatsLoading] = useState(true);
  const [openHousesLoading, setOpenHousesLoading] = useState(true);
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [listingsLoading, setListingsLoading] = useState(true);


  const today = new Date()
  useEffect(() => {
    if (user) {
      const fetchStats = async () => {
        try {
          const response = await api("/api/agent/dashboard-stats");
          setStats(response.data);
        } catch (err) {
          console.error("Failed to fetch stats:", err);
        }
        finally {
          setStatsLoading(false);
        }
      };

      const fetchOpenHouses = async () => {
        try {
          const response = await api(`/api/agent/open-houses`);
          setOpenHouses(response.data || []);
        } catch (err) { console.error("Failed to fetch open houses:", err); }
        finally { setOpenHousesLoading(false); }
      };

      const fetchLeads = async () => {
        try {
          const params = new URLSearchParams({ page: '1', sortBy: 'createdAt_desc' });
          const response = await api(`/api/agent/leads?${params.toString()}`);
          setLeads(response.data || []);
        } catch (err) { console.error("Failed to fetch leads:", err); }
        finally { setLeadsLoading(false); }
      };

      const fetchListings = async () => {
        try {
          const params = new URLSearchParams({ page: '1', status: 'for-sale', sortBy: 'createdAt_desc' });
          const response = await api(`/api/agent/listings?${params.toString()}`);
          setListings(response.data || []);
        } catch (err) { console.error("Failed to fetch listings:", err); }
        finally { setListingsLoading(false); }
      };

      fetchStats();
      fetchOpenHouses();
      fetchLeads();
      fetchListings();
    }
  }, [user]);
  return (
    <div className="min-h-screen pb-4 bg-background">
      <main className="flex-1 px-6">
        <div className="space-y-6">
          <div className="flex justify-end items-center gap-4">
            <Button variant="outline" size="lg" className="font-semibold border-black">
              <BarChart />
              Add new Lead
            </Button>
            <Button onClick={() => router.push("listings/create")} size="lg" className="font-semibold">
              <Plus />
              <p> Add Listing</p>
            </Button >
            
          </div>
          {user?.subscription?.plan?.type === 'team' && 
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {statsLoading ? (
              [...Array(4)].map((_, i) => <div key={i} className="h-24 bg-gray-300 rounded-lg animate-pulse" />
              )
            ) : (
              <>
                <StatCard icon={Home} title="Listings" value={stats.Listings} />
                <StatCard icon={FlaskConical} title="Total Opens" value={stats.TotalOpens} />
                <StatCard icon={Building2} title="Leads Acquired" value={stats.LeadsAcquired} />
                <StatCard icon={FileText} title="Leads Per Listing" value={stats.LeadsPerListing} />
              </>
            )}
          </div>
          }

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-bold">Listings</CardTitle>
              <Button
                variant="outline"
                size="sm"
                className="rounded-sm bg-transparent font-poppins font-normal text-sm"
                onClick={() => router.push("/agent/listings")}
              >
                See all
              </Button>
            </CardHeader>

              <CardContent className="md:h-[280px] flex flex-col">
              {listingsLoading ? <CardSkeleton /> : (
                listings.length > 0 ? (
                  <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 place-items-center">
                    {listings.slice(0, 3).map((listing) => (
                      <ListingItem key={listing.id} listing={listing} />
                    ))}
                  </div>
                ) : (
                  <EmptyState message="No listings found." />
                )
              )}
            </CardContent>
          </Card>
          
          <div className="grid gap-8 md:grid-cols-2">
            {/* OPEN HOUSES CARD */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="font-bold">Open Houses</CardTitle>
                <Button onClick={() => router.push("/agent/open-houses")} variant="outline" size="sm" className="rounded-sm bg-transparent font-poppins font-normal text-sm">See all</Button>
              </CardHeader>
              <CardContent className="h-[200px] overflow-x-auto">
                {openHousesLoading ? <CardSkeleton /> : (
                  openHouses.length > 0 ? (
                    <table className="w-full min-w-[450px] text-sm text-gray-700 table-fixed border-collapse">
                      <colgroup>
                        <col className="w-[45%]" />
                        <col className="w-[25%]" />
                        <col className="w-[15%]" />
                        <col className="w-[10%]" />
                      </colgroup>
                      <tbody>
                        {openHouses.slice(0, 4).map((house, i) => {
                          const date = new Date(house.openHouseStartTime)
                          const isPast = date < today
                          const imageUrl = house.images[0]

                          return (
                            <tr key={i} className="border-b hover:bg-muted/50 transition-colors"
                            >
                              <td className="py-2 pr-2 flex items-center space-x-2 max-w-[250px]">
                                {imageUrl ? (
                                  <div className="relative h-8 w-8 flex-shrink-0 rounded-md overflow-hidden border">
                                    <Image
                                      src={imageUrl}
                                      alt="Property"
                                      fill
                                      className="object-cover"
                                    />
                                  </div>
                                ) : (
                                  <ImageIcon className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                                )}
                                <span className="truncate">{formatAddress(house.address)}</span>
                              </td>

                              <td className="py-2 text-center">
                                {isPast && (
                                  <CalendarClock className="h-4 w-4 inline" />
                                ) }
                              </td>

                              <td className="py-2 text-center whitespace-nowrap">
                                {formatDate(date, 'short')}
                              </td>

                              <td className="py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => router.push(`/agent/open-houses/${house.id}`)}
                                  className="cursor-pointer text-muted-foreground hover:text-foreground"
                                >
                                  <ChevronRight className="h-4 w-4 inline" />
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <EmptyState message="No active open houses." />

                  )
                )}
              </CardContent>
            </Card>

            {/* LEADS CARD - UPDATED */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="font-bold">Leads</CardTitle>
                <Button
                  onClick={() => router.push("/agent/leads")}
                  variant="outline" size="sm" className="rounded-sm bg-transparent font-poppins font-normal text-sm">See all

                </Button>
              </CardHeader>
              <CardContent className="h-[200px] overflow-x-auto">
                {leadsLoading ? <CardSkeleton /> : (
                  leads.length > 0 ? (
                    <table className="w-full min-w-[450px] text-sm text-gray-700 table-fixed border-collapse">
                      <colgroup>
                        <col className="w-[35%]" /> {/* Name Column */}
                        <col className="w-[55%]" /> {/* Email Column */}
                        <col className="w-[10%]" /> {/* Chevron Column */}
                      </colgroup>
                      <tbody>
                        {leads.slice(0, 4).map((lead, i) => (
                          <tr key={i} className="border-b hover:bg-muted/50 transition-colors">
                            <td className="py-2 pr-2 font-medium truncate">
                              {lead.guestName}
                            </td>
                            <td className="py-2 pr-2 text-muted-foreground truncate">
                              {lead.guestEmail}
                            </td>
                            <td className="py-2 text-right">
                              <button 
                                type="button" 
                                className="cursor-pointer text-muted-foreground hover:text-foreground" 
                                onClick={() => { router.push(`/agent/leads/${lead.id}`) }}
                              >
                                <ChevronRight className="h-4 w-4 inline" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <EmptyState message="No new leads found." />
                  )
                )}
              </CardContent>
            </Card>
          </div>


        </div>
      </main>
    </div>
  )
}


function ListingItem({ listing }) {
  const router = useRouter()

  return (
    <div
      className="w-full max-w-[320px] flex-shrink-0 cursor-pointer group rounded-xl overflow-hidden"
      onClick={() => router.push(`/agent/listings/${listing.id}`)}
    >
      <div className="w-full h-58 overflow-hidden rounded-xl relative">
        <Image
          src={listing?.images[0]}
          alt={formatAddress(listing.address)}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="py-2 flex items-center space-x-2">
        <MapPinned className="h-4 w-4" />
        <p className="font-bold text-md truncate">{formatAddress(listing.address)}</p>
      </div>
    </div>
  )
}