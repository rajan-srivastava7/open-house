"use client"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import Image from "next/image"
import { useAuth } from "@/context/AuthContext"
import { Button } from "@/components/ui/button"
import Header from "@/components/header"
import { LayoutGrid, User, ClipboardList, Mail } from "lucide-react"
import { useEffect, useState, useMemo } from "react"
import Loader from "@/components/loader"
import Sidebar from "@/components/shared/Sidebar/SideBar"

export default function AdminLayout({ children }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, loading, logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const isReady = useMemo(() => !loading && user && user.role === "admin", [loading, user])

  useEffect(() => {
    if (loading)
      return
    if (!user) {
      router.push("/login")
      return
    }
    if (user.role !== "admin") {
      router.push(user.role === "agent" ? "/agent/dashboard" : "/")
    }
  }, [user, loading, router]);

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  if (!isReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader />
      </div>
    )
  }
  const agentNavItems = [
    { href: "/admin/dashboard", icon: LayoutGrid, label: "Dashboard" },
    { href: "/admin/user-management", icon: User, label: "User Management" },
    { href: "/admin/listing-management", icon: ClipboardList, label: "Listing Management" },
    { href: "/admin/communication", icon: Mail, label: "Bulk Communication" },
  ]
  const routeTitles = {
    "/admin/dashboard": "Dashboard",
    "/admin/user-management": "User Management",
    "/admin/listing-management": "Listing Management",
    "/admin/communication": "Bulk Communication",
  }

  const title = routeTitles[pathname] || "Admin Panel"
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} user={user} navItems={agentNavItems} />
      {sidebarOpen && (
        <div
          className="fixed inset-0  z-30 lg:hidden"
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
