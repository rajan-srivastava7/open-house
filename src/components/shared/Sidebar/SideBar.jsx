"use client"

import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import {
    LayoutGrid,
    Home,
    Calendar,
    Users,
    Mail,
    Link2,
    FileText,
    SubscriptIcon,
    VideoIcon,
    Group,
} from "lucide-react"

import { SideBarButton } from "@/components/shared/Sidebar/SidebarButtons"
import { SubscriptionCard } from "@/components/shared/Sidebar/SubscriptionCard"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { api } from "@/lib/api"

const Sidebar = ({ sidebarOpen, setSidebarOpen, user, navItems }) => {
    const router = useRouter()
    const pathname = usePathname()
    const isAdmin = user?.role === "admin"

    const handleManageSubscription = async () => {
        try {
            const response = await api("/api/agent/subscription", {
                method: "POST",
            });

            if (response?.success) {
                const url = response?.data?.url;
                if (url) {
                    window.location.href = url;
                } else {
                    toast.error("Something went wrong. Couldn't redirect to subscription portal.")
                }
            } else {
                toast.error(response?.message || "Failed to open subscription portal.");
            }
        } catch (error) {
            toast.error("Something went wrong. Please try again.")
        }
    };

    return (
        <>
            <aside
                className={`fixed top-0 overflow-y-auto left-0 bottom-0 w-64 flex flex-col transform transition-transform duration-300 z-40
  ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0
  ${isAdmin ? "bg-white text-black" : "bg-[#2C2C2C] text-[#A0A0A0]"}`}
            >

                <div
                    className={`flex items-center gap-2 px-6 py-4 sticky top-0 z-10
          ${isAdmin ? "bg-white border-b border-gray-200" : "bg-[#2C2C2C]"}`}
                >
                    <Image alt="Logo" src="/logo.png" width={30} height={30} />
                    <span
                        className={`font-semibold text-sm ${isAdmin ? "text-black" : "text-white"
                            }`}
                    > Open House Buddy </span>
                </div>

                <nav className="p-4 space-y-5 flex-1">
                    {navItems.map((item) => (
                        <SideBarButton
                            key={item.href}
                            href={item.href}
                            icon={item.icon}
                            label={item.label}
                            active={
                                item.href === "/agent/dashboard" || item.href === "/admin/dashboard"
                                    ? pathname === item.href
                                    : pathname.startsWith(item.href)
                            }
                        />
                    ))}

                    {!isAdmin && user?.subscription?.plan?.type !== "lite" && ( user?.subscription?.plan?.type !== "team" || user?.isTeamOwner) && (
                            <Button onClick={handleManageSubscription} variant="link" className={`w-full justify-start rounded px-6 py-2 text-[#A0A0A0] hover:text-yellow-400`}>
                                <SubscriptIcon className="mr-3 h-5 w-5" />
                                Manage Subscription
                            </Button>
                        )}
                </nav>

                {user?.role === "agent" && <SubscriptionCard />}

                <div className="flex items-center gap-3 p-4">
                    <img
                        src={
                            user.headshotS3Key ? user.headshotS3Key :
                                `https://ui-avatars.com/api/?name=${user?.firstName}+${user?.lastName}`
                        }
                        alt={`${user?.firstName} ${user?.lastName}`}
                        className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                        <div className={`text-sm font-medium ${isAdmin ? "text-black" : " text-gray-200"}  `}>
                            {user?.firstName} {user?.lastName}
                        </div>
                        <div className="text-xs text-gray-400 capitalize">{user?.role}</div>
                    </div>
                </div>
            </aside>

            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/30 z-30 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </>
    )
}

export default Sidebar