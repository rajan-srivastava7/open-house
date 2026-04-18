"use client"

import { useRef, useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Loader2, Plus, X } from "lucide-react"
import { api } from "@/lib/api"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

import "leaflet/dist/leaflet.css"
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import { Card, CardTitle } from "@/components/ui/card"

const listingSchema = z.object({
  address: z.string().min(1, "Address is required"),

  price: z
    .string()
    .min(1, "Price is required")
    .regex(/^\d+$/, "Price must be a number")
    .refine((val) => Number(val) <= 1_000_000_000, {
      message: "Price cannot exceed 1 billion dollars",
    }),

  squareFt: z
    .string()
    .min(1, "Square footage is required")
    .regex(/^\d+$/, "Square footage must be a number")
    .refine((val) => Number(val) <= 100_000, {
      message: "Square footage cannot exceed 100,000 sq ft",
    }),

  bedrooms: z
    .string()
    .min(1, "Number of bedrooms is required")
    .regex(/^\d+$/, "Bedrooms must be a number")
    .refine((val) => Number(val) <= 99, {
      message: "Bedrooms cannot exceed 99",
    }),

  baths: z
    .string()
    .min(1, "Number of baths is required")
    .regex(/^\d+$/, "Baths must be a number")
    .refine((val) => Number(val) <= 99, {
      message: "Baths cannot exceed 99",
    }),

  mls: z.string().min(1, "MLS number is required"),

  yearBuilt: z
    .string()
    .min(1, "Year built is required")
    .regex(/^\d{4}$/, "Year must be 4 digits"),

  description: z
    .string()
    .min(1, "Description is required")
    .max(1000, "Description must be less than 1000 words"),

  videoUrl: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^https?:\/\/.+/.test(val),
      "Video URL must be valid and start with http:// or https://"
    ),
});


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

export default function CreateListingForm() {
  const [images, setImages] = useState([])
  const [video, setVideo] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [videoError, setVideoError] = useState("")
  const router = useRouter()
  const [uploadProgress, setUploadProgress] = useState({
    images: [],
    video: 0
  })
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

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
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(listingSchema),
  })

  const videoUrl = watch("videoUrl")

  const handleImageChange = (e) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    setImages(prev => [...prev, ...files]);
    setUploadProgress(prev => ({
      ...prev,
      images: [...prev.images, ...Array(files.length).fill(0)]
    }));
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleRemoveImage = (indexToRemove) => {
    setImages(images.filter((_, index) => index !== indexToRemove))
    setUploadProgress(prev => ({
      ...prev,
      images: prev.images.filter((_, index) => index !== indexToRemove)
    }))
  };

  const handleVideoChange = (e) => {
    setVideoError("")
    if (!e.target.files) return
    const selectedVideo = e.target.files[0]

    if (!selectedVideo.type.startsWith("video/")) {
      setVideoError("Please upload a valid video file")
      e.target.value = ""
      return
    }

    setVideo(selectedVideo)
    setValue("videoUrl", "")
    setUploadProgress(prev => ({ ...prev, video: 0 }))

    if (videoInputRef.current) videoInputRef.current.value = "";
  }

  const handleVideoUrlChange = (e) => {
    const url = e.target.value
    setValue("videoUrl", url)

    if (url.trim() !== "") {
      setVideo(null)
      setUploadProgress(prev => ({ ...prev, video: 0 }))
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  }

  const clearVideo = () => {
    setVideo(null)
    setValue("videoUrl", "")
    setUploadProgress(prev => ({ ...prev, video: 0 }))
    try {
      if (videoInputRef.current) {
        videoInputRef.current.value = "";
      }
    } catch (e) {
      console.warn("Failed to clear video input value", e)
    }
  };

  const getSignedUrl = async (file, folder, index = null) => {
    const { signedUrl, s3Key, fileUrl } = await api('/api/s3/generate-signed-url', {
      method: 'POST',
      body: {
        fileName: file.name,
        fileType: file.type,
        folder
      },
    });

    const onProgress = (percent) => {
      if (folder === 'images' && index !== null) {
        setUploadProgress(prev => {
          const newImagesProgress = [...prev.images];
          newImagesProgress[index] = percent;
          return { ...prev, images: newImagesProgress };
        });
      } else if (folder === 'videos') {
        setUploadProgress(prev => ({ ...prev, video: percent }));
      }
    };

    await uploadFileToS3(signedUrl, file, onProgress);
    return { key: s3Key, url: fileUrl };
  };

  const uploadFileToS3 = (signedUrl, file, onProgress) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', signedUrl);
      xhr.setRequestHeader('Content-Type', file.type);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentCompleted = Math.round((event.loaded / event.total) * 100);
          onProgress(percentCompleted);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          resolve();
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Upload failed due to a network error.'));
      };

      xhr.send(file);
    });
  };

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
    console.log(place)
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
    setIsLoading(true)

    try {
      if (images.length === 0) {
        toast.error("At least one image is required")
        setIsLoading(false)
        return
      }
      if (images.length > 20) {
        toast.error("Maximum number of images allowed are 20")
        setIsLoading(false)
        return
      }
      if (video && data.videoUrl) {
        toast.error("Please use only one video method — either upload or URL.")
        setIsLoading(false)
        return
      }

      if (!selectedPosition) {
        toast.error("Please select a location using the address search")
        setIsLoading(false)
        return
      }

      const uploadedImageKeys = [];
      let videoS3Key;
      let finalVideoUrl = data.videoUrl;

      for (let i = 0; i < images.length; i++) {
        const { key, url } = await getSignedUrl(images[i], 'images', i);
        uploadedImageKeys.push(key);
      }

      if (video) {
        const { key } = await getSignedUrl(video, 'videos');
        videoS3Key = key;
        finalVideoUrl = key;
      }

      const listingData = {
        ...data,
        price: parseInt(data.price),
        squareFt: parseInt(data.squareFt),
        bedrooms: parseInt(data.bedrooms),
        baths: parseInt(data.baths),
        yearBuilt: parseInt(data.yearBuilt),
        imageS3Keys: uploadedImageKeys,
        videoS3Key: videoS3Key,
        videoUrl: finalVideoUrl,
        latitude: selectedPosition.lat,
        longitude: selectedPosition.lng
      }

      const response = await api('/api/agent/listings/create', {
        method: 'POST',
        body: listingData,
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to create listing");
      }

      toast.success("Listing created successfully!");
      router.push("/agent/listings");
      setImages([]);
      setVideo(null);
      reset()
      setUploadProgress({ images: [], video: 0 });
      setSelectedPosition(null);
      setQuery("");
      setSuggestions([])
    } catch (err) {
      toast.error(err.message || String(err))
    } finally {
      setIsLoading(false);
    }
  };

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
                            <div>{(watch("address")) || ""}</div>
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

            <div className="space-y-4">
              {!videoUrl && (
                <>
                  <div>
                    <Label>Upload Video</Label>
                    <Input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoChange} />
                    {video && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-green-900">Video File</p>
                            <p className="text-xs text-green-700 mt-1 truncate break-words">{video.name}</p>
                          </div>
                          <button
                            type="button"
                            className="flex-shrink-0 text-red-500 hover:text-red-700"
                            onClick={clearVideo}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        {uploadProgress.video > 0 && (
                          <div className="mt-3">
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-green-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${uploadProgress.video}%` }}
                              ></div>
                            </div>
                            <p className="text-xs text-gray-600 mt-1">{uploadProgress.video}% uploaded</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {videoError && <p className="text-sm text-destructive mt-1">{videoError}</p>}
                </>
              )}
              {!video && !videoUrl &&
              <div className="flex justify-center items-center">
              <Label htmlFor="videoUrl">Or</Label>
              </div>
              }
              
              {!video && (
                <div>
                  <Label htmlFor="videoUrl">Video URL</Label>
                  <Input
                    id="videoUrl"
                    type="url"
                    placeholder="https://example.com/video.mp4"
                    {...register("videoUrl")}
                    onChange={handleVideoUrlChange}
                  />
                  {errors.videoUrl && <p className="text-sm text-destructive mt-1">{errors.videoUrl.message}</p>}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Upload Photos</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Input ref={imageInputRef} type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" id="image-upload" />

                {images.length === 0 ? (
                  <label htmlFor="image-upload" className="cursor-pointer flex flex-col items-center justify-center space-y-2 py-8">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-600">
                      <Plus className="w-5 h-5 " />
                    </div>
                    <span className="text-sm font-medium">Upload photos</span>
                    <span className="text-xs">File Type: PNG, JPG, JPEG</span>
                  </label>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                    {images.map((img, i) => (
                      <div key={i} className="relative aspect-square border rounded-lg overflow-hidden group">
                        <img src={URL.createObjectURL(img)} alt={`preview-${i}`} className="object-cover w-full h-full" />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(i)}
                          className="absolute top-1 right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-md"
                        >
                          <X className="w-4 h-4 text-white" />
                        </button>
                        {uploadProgress.images[i] > 0 && uploadProgress.images[i] < 100 && (
                          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                            <span className="text-white text-xs">{uploadProgress.images[i]}%</span>
                          </div>
                        )}
                      </div>
                    ))}
                    <label htmlFor="image-upload" className="cursor-pointer aspect-square border-2 border-dashed rounded-lg flex flex-col items-center justify-center text-gray-500 hover:bg-gray-50">
                      <Plus className="w-6 h-6" />
                      <span className="text-xs mt-1">Add More</span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>

          <Button
            type="submit"
            variant="default"
            size="lg"
            disabled={isLoading}
            className="w-fit"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Adding Listing...
              </>
            ) : (
              "Add Listing"
            )}
          </Button>
        </Card>

      </form>
    </div>
  )
}
