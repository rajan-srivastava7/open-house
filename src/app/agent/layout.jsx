"use client"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import Image from "next/image"
import { useAuth } from "@/context/AuthContext"
import { Button } from "@/components/ui/button"
import Header from "@/components/header"
import { LayoutGrid, Home, Calendar, Users, UserRound, Mail, Link2, FileText, MessageCircleQuestion, VideoIcon, HandCoins, User, UserPen, Blocks } from "lucide-react"
import { useEffect, useState, useMemo } from "react"
import Loader from "@/components/loader"
import Sidebar from "@/components/shared/Sidebar/SideBar"

export default function AgentLayout({ children }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, loading, logout } = useAuth()
  const isAdmin = user?.role === "admin"
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [checkingAccess, setCheckingAccess] = useState(true)

  useEffect(() => {
    if (loading) return

    const handleRedirects = async () => {
      if (!user) {
        router.replace("/login")
        return
      }

      if (user.role !== "agent") {
        router.replace(user.role === "admin" ? "/admin/dashboard" : "/")
        return
      }

      if (pathname.startsWith("/agent/manage-video") && !user?.subscription?.isVideoAddonEnabled) {
        router.replace("/agent/dashboard")
        return
      }

      if (pathname.startsWith("/agent/email-management") && user?.subscription?.plan?.type === "lite") {
        router.replace("/agent/dashboard")
        return
      }

      if (pathname.startsWith("/agent/team-management") && user?.subscription?.plan?.type !== "team" && !user?.isTeamOwner) {
        router.replace("/agent/dashboard")
        return
      }
      setCheckingAccess(false)
    }

    handleRedirects()
  }, [user, loading, router, pathname])

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  if (loading || checkingAccess || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader />
      </div>
    )
  }

  const agentNavItems = [
    { href: "/agent/dashboard", icon: LayoutGrid, label: "Dashboard" },
    { href: "/agent/listings", icon: Home, label: "Listings" },
    { href: "/agent/open-houses", icon: Calendar, label: "Open Houses" },
    { href: "/agent/leads", icon: UserPen, label: "Leads" },
    { href: "/agent/lenders", icon: HandCoins, label: "Preferred Lenders" },
    { href: "/agent/questions", icon: MessageCircleQuestion, label: "Questions" },
    { href: "/agent/integration", icon: Link2, label: "Integration" },
    { href: "/agent/add-ons", icon: Blocks, label: "Add ons" },

    !isAdmin && user?.subscription?.plan?.type !== "lite"
      ? {
        href: "/agent/email-management",
        icon: Mail,
        label: "Email Management",
      }
      : null,

    !isAdmin &&
      user?.subscription?.plan?.type === "team" &&
      user?.isTeamOwner
      ? {
        href: "/agent/team-management",
        icon: Users,
        label: "Team Management",
      }
      : null,

    !isAdmin && user?.subscription?.isVideoAddonEnabled
      ? {
        href: "/agent/manage-video",
        icon: VideoIcon,
        label: "Manage Video",
      }
      : null,

    { href: "/agent/profile", icon: User, label: "Profile" },
  ].filter(Boolean);

  const routeTitles = {
    "/agent/dashboard": "Dashboard",
    "/agent/listings": "Listings",
    "/agent/listings/create": "Add New Listing",
    "/agent/open-houses": "Open Houses",
    "/agent/open-houses/create": "Create Open House",
    "/agent/leads": "Leads",
    "/agent/questions": "Agent Questions",
    "/agent/lenders": "Preferred Lenders",
    "/agent/lenders/add": "Add Lender",
    "/agent/integration": "Integration",
    "/agent/profile": "Profile",
    "/agent/manage-video": "Manage Video",
    "/agent/manage-video/create": "Create Video",
    "/agent/team-management": "Team Management",
    "/agent/email-management": "Email Section",
    "/agent/team-management/create": "Create Team Member",
    "/agent/add-ons": "Add ons"
  }

  const title = routeTitles[pathname] || "Agent Panel"

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} user={user} navItems={agentNavItems} />

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="flex-1 lg:ml-64 overflow-y-auto">
        <Header
          title={title}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          user={user}
          handleLogout={handleLogout}
        />
        {children}
      </main>
    </div>
  )
}
