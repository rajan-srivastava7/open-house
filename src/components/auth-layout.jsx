import React from "react"
import Image from "next/image"
import { usePathname } from "next/navigation";

export function AuthLayout({ children }) {
    const pathname = usePathname();
    const imageSrc = pathname === '/signup' ? '/auth-signup.jpg' : '/auth-login.jpg';
    
    return (
        <div className="min-h-screen flex flex-col lg:flex-row">
            <div className="lg:hidden w-full h-48 relative">
                <Image
                    src={imageSrc}
                    alt="Modern interior with staircase"
                    fill
                    className="object-cover"
                    priority
                />
            </div>
            
            <div className="hidden lg:flex lg:w-1/2 lg:fixed lg:left-0 lg:top-0 lg:h-screen">
                <Image
                    src={imageSrc}
                    alt="Modern interior with staircase"
                    fill
                    className="object-cover"
                    priority
                />
            </div>

            <div className="w-full lg:w-1/2 lg:ml-auto flex items-center justify-center p-8 bg-white min-h-screen">
                <div className="w-full max-w-md">{children}</div>
            </div>
        </div>
    )
}