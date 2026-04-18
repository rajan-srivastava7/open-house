"use client"

import { useState, useEffect, useCallback } from "react"
import { Star, ChevronLeft, ChevronRight } from "lucide-react"
import Image from "next/image"
import useEmblaCarousel from "embla-carousel-react"

const testimonials = [
  {
    id: 1,
    name: "Sarah Mitchell",
    title: "Top Producer, Century 21",
    image: "/why-section.png",
    rating: 5,
    quote:
      "Open House Buddy has completely transformed how I handle open houses. The QR code check-in is genius - my guests love how easy it is!",
  },
  {
    id: 2,
    name: "Mike Rodriguez",
    title: "Realtor, Keller Williams",
    image: "/why-section.png",
    rating: 5,
    quote: "I've closed 3 more deals this month just from leads I would have missed before!",
  },
  {
    id: 3,
    name: "Lisa Chen",
    title: "Broker Associate, RE/MAX",
    image: "/why-section.png",
    rating: 5,
    quote:
      "Finally, a tool that actually saves me time instead of creating more work. The setup is so simple, and the results speak for themselves!",
  },
  {
    id: 4,
    name: "David Thompson",
    title: "Senior Agent, Coldwell Banker",
    image: "/why-section.png",
    rating: 5,
    quote: "The automatic follow-up feature has increased my conversion rate by 40%. This tool pays for itself!",
  },
  {
    id: 5,
    name: "Jennifer Walsh",
    title: "Team Leader, Compass",
    image: "/why-section.png",
    rating: 5,
    quote: "My clients are impressed with the professional property pages. It's helped me win more listings!",
  },
  {
    id: 6,
    name: "Robert Kim",
    title: "Luxury Specialist, Sotheby's",
    image: "/why-section.png",
    rating: 5,
    quote: "The visitor analytics give me insights I never had before. I can follow up more effectively than ever.",
  },
]

export function TestimonialsSection() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: true,
    align: 'center',
    skipSnaps: false,
    duration: 30
  })
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [scrollSnaps, setScrollSnaps] = useState([])

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev()
  }, [emblaApi])

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext()
  }, [emblaApi])

  const scrollTo = useCallback((index) => {
    if (emblaApi) emblaApi.scrollTo(index)
  }, [emblaApi])

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelectedIndex(emblaApi.selectedScrollSnap())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return

    onSelect()
    setScrollSnaps(emblaApi.scrollSnapList())
    emblaApi.on('select', onSelect)
    emblaApi.on('reInit', onSelect)

    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onSelect)
    }
  }, [emblaApi, onSelect])

  useEffect(() => {
    if (!emblaApi) return

    const interval = setInterval(() => {
      scrollNext()
    }, 5000)

    return () => clearInterval(interval)
  }, [emblaApi, scrollNext])

  return (
    <section className="py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">Agents Love Us!</h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            See what real estate professionals are saying about Open House Buddy
          </p>
        </div>

        <div className="relative max-w-6xl mx-auto">
          <button
            onClick={scrollPrev}
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 bg-white rounded-full p-3 shadow-lg border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-700" />
          </button>

          <button
            onClick={scrollNext}
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 bg-white rounded-full p-3 shadow-lg border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-gray-700" />
          </button>

          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex">
              {testimonials.map((testimonial) => (
                <div key={testimonial.id} className="flex-[0_0_33.333%] min-w-0 pl-4">
                  <div className="bg-white rounded-lg p-6 shadow-sm border-l-4 border-l-yellow-400 h-full">
                    <div className="flex items-center mb-4">
                      <div className="relative w-12 h-12 mr-4">
                        <Image
                          src={testimonial.image || "/placeholder.svg"}
                          alt={testimonial.name}
                          fill
                          className="rounded-full object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">{testimonial.name}</h4>
                        <p className="text-sm text-gray-600">{testimonial.title}</p>
                      </div>
                    </div>

                    <div className="flex mb-4">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      ))}
                    </div>

                    <p className="text-gray-700 leading-relaxed">"{testimonial.quote}"</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-center mt-8 space-x-2">
          {scrollSnaps.map((_, index) => (
            <button
              key={index}
              onClick={() => scrollTo(index)}
              className={`
                w-3 h-3 rounded-full transition-all duration-300
                ${selectedIndex === index 
                  ? "bg-yellow-400 scale-125" 
                  : "bg-gray-300 hover:bg-gray-400"
                }
              `}
            />
          ))}
        </div>
      </div>
    </section>
  )
}