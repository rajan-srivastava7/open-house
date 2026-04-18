"use client"

import { Button } from "@/components/ui/button"
import { ArrowUpRight } from "lucide-react"
import Image from "next/image"

export function HeroSection() {
    return (
        <div className="bg-black">

        <section className="relative py-16 overflow-hidden">
            <div className="absolute inset-0 z-0">
                <Image
                    src="/hero-image.jpg"
                    alt="Modern living room interior"
                    fill
                    className="object-cover"
                    priority
                />
                <div className="absolute inset-0 bg-black/60" />
            </div>

            <div className="relative max-w-6xl z-10 mx-auto px-4 sm:px-6 lg:px-8 py-20">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-12">
                    <div className="text-white text-center lg:text-left mt-8 space-y-14">
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                            <span className="block">Modernize Your Open</span>
                            <span className="block">House Experience</span>
                        </h1>

                        <p className="text-lg md:text-xl text-gray-200 max-w-xl mx-auto lg:mx-0">
                            Seamlessly manage listings, register visitors, and follow up all in one place.
                        </p>

                        <div className="flex flex-col sm:flex-row sm:justify-center lg:justify-start gap-4">
                            <Button variant="default">
                                Get Started
                                <ArrowUpRight className="ml-2 h-5 w-5" />
                            </Button>
                            <Button
                                variant="ghost"
                                className="text-black"
                            >
                                Get the App
                            </Button>
                        </div>
                    </div>


                    <div>
                        <Image
                            src="/hero-mobile-plain.png"
                            alt="QR code or mobile mockup"
                            width={220}
                            height={200}
                            className="object-contain w-full max-w-xs mx-auto"
                        />
                    </div>
                </div>
            </div>
        </section>
        </div>

    )
}
