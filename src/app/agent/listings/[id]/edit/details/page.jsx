"use client"

import { useRef, useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Loader2, ArrowLeft } from "lucide-react"
import { api } from "@/lib/api"
import { toast } from "sonner"
import { useRouter, useParams } from "next/navigation"

import "leaflet/dist/leaflet.css"
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import Loader from "@/components/loader"
import { Card, CardTitle } from "@/components/ui/card"

const listingDetailsSchema = z.object({
  address: z.string().min(1, "Address is required"),
  price: z.string().min(1, "Price is required").regex(/^\d+$/, "Price must be a number"),
  squareFt: z.string().min(1, "Square footage is required").regex(/^\d+$/, "Square footage must be a number"),
  bedrooms: z.string().min(1, "Number of bedrooms is required").regex(/^\d+$/, "Bedrooms must be a number"),
  baths: z.string().min(1, "Number of baths is required").regex(/^\d+$/, "Baths must be a number"),
  mls: z.string().min(1, "MLS number is required"),
  yearBuilt: z.string().min(1, "Year built is required").regex(/^\d{4}$/, "Year must be 4 digits"),
  description: z.string().min(1, "Description is required").max(1000, "Description must be less than 1000 words"),
})

delete (L.Icon.Default.prototype)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function RecenterMap({ lat, lon }) {
  const map = useMap()
  useEffect(() => {
    if (lat !== null && lon !== null) {
      map.setView([lat, lon], 15)
    }
  }, [lat, lon, map])
  return null
}

export default function EditListingDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const listingId = params.id

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [listingData, setListingData] = useState(null)
  const [error, setError] = useState(null)
  const [selectedPosition, setSelectedPosition] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [query, setQuery] = useState("")
  const suggestionsRef = useRef(null)
  const debounceRef = useRef(null)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(listingDetailsSchema),
  })

  useEffect(() => {
    if (!listingId) return

    const fetchListing = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await api(`/api/agent/listings/${listingId}`)
        if (!response.success) {
          throw new Error(response.message || "Failed to load listing")
        }

        const data = response.data
        setListingData(data)
        setSelectedPosition({ lat: data.latitude, lng: data.longitude })
        setQuery(data.address)

        setValue("address", data.address)
        setValue("price", data.price.toString())
        setValue("squareFt", data.squareFt.toString())
        setValue("bedrooms", data.bedrooms.toString())
        setValue("baths", data.baths.toString())
        setValue("mls", data.mls)
        setValue("yearBuilt", data.yearBuilt.toString())
        setValue("description", data.description)
      } catch (err) {
        setError(err.message || "Failed to load listing details")
      } finally {
        setIsLoading(false)
      }
    }

    fetchListing()
  }, [listingId, setValue])

  const fetchSuggestions = async (text) => {
    if (!text || text.trim().length === 0) {
      setSuggestions([])
      return
    }

    try {
      const params = new URLSearchParams({
        q: text,
        format: "jsonv2",
        addressdetails: "1",
        limit: "6",
      })
      const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`

      const res = await fetch(url, { headers: { Accept: "application/json" } })
      if (!res.ok) {
        throw new Error("Failed to fetch suggestions")
      }
      const json = await res.json()
      setSuggestions(json || [])
    } catch (err) {
      console.error("Nominatim search error:", err)
    }
  }

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    if (!query || query.trim() === "") {
      setSuggestions([])
      return
    }
    debounceRef.current = window.setTimeout(() => {
      fetchSuggestions(query)
    }, 400)

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
    }
  }, [query])

  const handleSuggestionSelect = (place) => {
    const lat = parseFloat(place.lat)
    const lon = parseFloat(place.lon)
    setSelectedPosition({ lat, lng: lon })
    setQuery(place.display_name)
    setValue("address", place.display_name, { shouldValidate: true, shouldDirty: true })
    setSuggestions([])
  }

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!suggestionsRef.current) return
      if (!(e.target instanceof Node)) return
      if (!suggestionsRef.current.contains(e.target)) {
        setSuggestions([])
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const onSubmit = async (data) => {
    setIsSaving(true)

    try {
      if (!selectedPosition) {
        toast.error("Please select a location using the address search")
        setIsSaving(false)
        return
      }

      const updateData = {
        ...data,
        price: parseInt(data.price),
        squareFt: parseInt(data.squareFt),
        bedrooms: parseInt(data.bedrooms),
        baths: parseInt(data.baths),
        yearBuilt: parseInt(data.yearBuilt),
        latitude: selectedPosition.lat,
        longitude: selectedPosition.lng,
      }

      const response = await api(`/api/agent/listings/${listingId}`, {
        method: 'PATCH',
        body: updateData,
      })

      if (!response.success) {
        throw new Error(response.message || "Failed to update listing")
      }

      toast.success("Listing details updated successfully!")
      router.push(`/agent/listings/${listingId}`)
    } catch (err) {
      toast.error(err.message || String(err))
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-10 text-center">
        <Loader />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-10">
        <div className="max-w-3xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            {error}
          </div>
        </div>
      </div>
    )
  }

  const defaultCenter = [40.7128, -74.0060]

  return (
    <div className="space-y-6 p-6">
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card className="max-w-3xl mx-auto space-y-2 p-6">

          <div className="space-y-6">
            <CardTitle className="font-bold text-lg">Address Details</CardTitle>

            <div>
              <Label htmlFor="address">Address</Label>
              <div className="relative">
                <Input
                  id="address"
                  placeholder="Start typing address..."
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setValue("address", e.target.value, { shouldValidate: true, shouldDirty: true })
                  }}
                  autoComplete="off"
                />
                {errors.address && <p className="text-sm text-destructive mt-1">{errors.address.message}</p>}

                {suggestions.length > 0 && (
                  <ul
                    ref={suggestionsRef}
                    className="absolute z-20 w-full bg-white border border-gray-200 rounded-md mt-1 max-h-60 overflow-y-auto shadow"
                  >
                    {suggestions.map((place) => (
                      <li
                        key={place.place_id}
                        onClick={() => handleSuggestionSelect(place)}
                        className="p-2 hover:bg-gray-100 cursor-pointer text-sm"
                      >
                        <div className="truncate">{place.display_name}</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {place.type ? `${place.type} • ` : ""} {place.address?.city || place.address?.town || place.address?.village || ""}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="relative z-0">
              <Label className="mb-2">Location Preview</Label>
              <div className="w-full h-72 rounded-md overflow-hidden border">
                <MapContainer
                  center={selectedPosition ? [selectedPosition.lat, selectedPosition.lng] : defaultCenter}
                  zoom={selectedPosition ? 15 : 13}
                  style={{ height: "100%", width: "100%" }}
                  scrollWheelZoom={true}
                  doubleClickZoom={true}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  {selectedPosition && (
                    <>
                      <Marker position={[selectedPosition.lat, selectedPosition.lng]}>
                        <Popup>
                          <div className="text-sm">
                            <strong>Address:</strong>
                            <div>{query || ""}</div>
                            <div className="text-xs text-muted-foreground mt-1">
                              {selectedPosition.lat.toFixed(6)}, {selectedPosition.lng.toFixed(6)}
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                      <RecenterMap lat={selectedPosition.lat} lon={selectedPosition.lng} />
                    </>
                  )}
                </MapContainer>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                The map is draggable and zoomable. Select an address above to place the marker.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <CardTitle className="font-bold text-lg">Property Details</CardTitle>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="price">Price</Label>
                <Input id="price" placeholder="Enter Price" {...register("price")} />
                {errors.price && <p className="text-sm text-destructive mt-1">{errors.price.message}</p>}
              </div>
              <div>
                <Label htmlFor="squareFt">Square Ft</Label>
                <Input id="squareFt" placeholder="Enter Square Ft" {...register("squareFt")} />
                {errors.squareFt && <p className="text-sm text-destructive mt-1">{errors.squareFt.message}</p>}
              </div>
              <div>
                <Label htmlFor="bedrooms">Bedrooms</Label>
                <Input id="bedrooms" placeholder="Enter Bedrooms" {...register("bedrooms")} />
                {errors.bedrooms && <p className="text-sm text-destructive mt-1">{errors.bedrooms.message}</p>}
              </div>
              <div>
                <Label htmlFor="baths">Baths</Label>
                <Input id="baths" placeholder="Enter Baths" {...register("baths")} />
                {errors.baths && <p className="text-sm text-destructive mt-1">{errors.baths.message}</p>}
              </div>
              <div>
                <Label htmlFor="mls">MLS #</Label>
                <Input id="mls" placeholder="Enter MLS" {...register("mls")} />
                {errors.mls && <p className="text-sm text-destructive mt-1">{errors.mls.message}</p>}
              </div>
              <div>
                <Label htmlFor="yearBuilt">Year Built</Label>
                <Input id="yearBuilt" placeholder="Enter Year" {...register("yearBuilt")} />
                {errors.yearBuilt && <p className="text-sm text-destructive mt-1">{errors.yearBuilt.message}</p>}
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" placeholder="Enter Description" className="min-h-[120px]" {...register("description")} />
              {errors.description && <p className="text-sm text-destructive mt-1">{errors.description.message}</p>}
              <p className="text-xs text-muted-foreground">max. 1000 words</p>
            </div>
          </div>

          <div className="flex gap-4">
            <Button
              type="submit"
              variant="default"
              size="lg"
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => router.back()}
              disabled={isSaving}
            >
              Cancel
            </Button>
          </div>

        </Card>
      </form>
    </div>
  )
}
