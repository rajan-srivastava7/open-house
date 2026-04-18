"use client"

import { Menu, X, Bell, Settings, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useRouter } from "next/navigation"

export default function Header({ title, sidebarOpen, setSidebarOpen, user, handleLogout }) {
  const router = useRouter()

  return (
    <header className="flex h-16 items-center px-6 mb-6 bg-card">
      <button
        className="lg:hidden mr-3 text-gray-600"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      <h1 className="text-2xl font-bold">{title}</h1>

      <div className="ml-auto flex items-center space-x-4">
        {/* <Button
          className="h-10 w-10 rounded-xl bg-gray-100 text-gray-600 hover:bg-white hover:text-black transition-colors"
          size="icon"
        >
          <Bell className="h-5 w-5" />
        </Button> */}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              className="h-10 w-10 rounded-xl bg-gray-100 text-gray-600 hover:bg-white hover:text-black transition-colors"
              size="icon">
              <Avatar className="h-10 w-10 bg-transparent">
                <AvatarImage src="/placeholder.svg?height=32&width=32" />
                <AvatarFallback className="bg-transparent text-gray-600">
                  {user?.firstName?.[0]}
                  {user?.lastName?.[0]}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem variant="destructive" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
