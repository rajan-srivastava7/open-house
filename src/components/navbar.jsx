"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Menu, X } from "lucide-react" 
import { useRouter } from 'next/navigation';
import { useAuth } from "@/context/AuthContext"

export function Navbar() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false)
  const { user, loading } = useAuth();

  const dashboardUrl = user?.role === 'admin' ? '/admin/dashboard' : '/agent/dashboard';
  return (
    <nav className="absolute top-0 left-0 right-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex bg-white/74 rounded-4xl px-4 sm:px-8 items-center justify-between h-16">
          <div className="flex-shrink-0">
            <Link href="/" className="text-xl font-bold text-black">
              Open House Buddy
            </Link>
          </div>

          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-white mt-2 focus:outline-none"
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          <div className="hidden md:flex items-center space-x-4">
            <div className="ml-10 flex items-baseline space-x-8">
              {["home", "features", "pricing"].map((section) => (
                <Link
                  key={section}
                  href={`#${section}`}
                  className="text-black px-3 py-2 hover:underline hover:underline-offset-4 hover:decoration-black"
                >
                  {section.charAt(0).toUpperCase() + section.slice(1)}
                </Link>
              ))}
            </div>
                 <div>
        {loading ? (
          <div className="px-15 py-5 bg-gray-200 rounded-3xl animate-pulse"></div>
        ) : user ? (
          <Button>
            <Link href={dashboardUrl}>Dashboard</Link>
          </Button>
        ) : (
           <Link href="/login">
          <Button className="px-10">
           Login
          </Button>
          </Link>
        )}
      </div>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="md:hidden px-4 pb-4">
          <div className="flex flex-col space-y-4">
            {["home", "features", "pricing"].map((section) => (
              <Link
                key={section}
                href={`#${section}`}
                onClick={() => setIsOpen(false)}
                className="text-gray-200 text-sm font-medium hover:underline hover:underline-offset-4 hover:decoration-white"
              >
                {section.charAt(0).toUpperCase() + section.slice(1)}
              </Link>
            ))}
            <Button
              variant="default"
              className="w-full font-medium"
              onClick={() => setIsOpen(false)}
            >
              Login
            </Button>
          </div>
        </div>
      )}
    </nav>
  )
}
