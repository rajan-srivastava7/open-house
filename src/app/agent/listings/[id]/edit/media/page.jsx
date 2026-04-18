"use client"

import { useRef, useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Plus, X, ArrowLeft, Trash2 } from "lucide-react"
import { api } from "@/lib/api"
import { toast } from "sonner"
import Loader from "@/components/loader"
import { Card, CardTitle } from "@/components/ui/card"

export default function EditListingMediaPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = params.id;

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const [originalVideoUrl, setOriginalVideoUrl] = useState("");
  const [currentVideoUrl, setCurrentVideoUrl] = useState("");
  const [newVideoFile, setNewVideoFile] = useState(null);

  const [existingImages, setExistingImages] = useState([]);
  const [newImageFiles, setNewImageFiles] = useState([]);
  const [imagesToDelete, setImagesToDelete] = useState([]);

  const [uploadProgress, setUploadProgress] = useState([]);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);

  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

  useEffect(() => {
    if (!listingId) return;
    const fetchListingMedia = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await api(`/api/agent/listings/${listingId}/media`);
        if (!response.success) {
          throw new Error(response.message || "Failed to load listing");
        }
        setExistingImages(response.data.images || []);
        setCurrentVideoUrl(response.data.videoUrl || "");
        setOriginalVideoUrl(response.data.videoUrl || "");
      } catch (err) {
        setError(err.message || "Failed to load listing details");
      } finally {
        setIsLoading(false);
      }
    };
    fetchListingMedia();
  }, [listingId]);

  const handleImageChange = (e) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    setNewImageFiles((prev) => [...prev, ...files]);
    setUploadProgress((prev) => [...prev, ...Array(files.length).fill(0)]);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleRemoveImage = (type, index) => {
    if (type === 'existing') {
      const imageToRemove = existingImages[index];
      setImagesToDelete((prev) => [...prev, imageToRemove]);
      setExistingImages((prev) => prev.filter((_, i) => i !== index));
    } else {
      setNewImageFiles((prev) => prev.filter((_, i) => i !== index));
      setUploadProgress((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleVideoChange = (e) => {
    if (!e.target.files) return;
    const selectedVideo = e.target.files[0];
    if (!selectedVideo.type.startsWith("video/")) {
      toast.error("Please upload a valid video file");
      e.target.value = "";
      return;
    }
    setNewVideoFile(selectedVideo);
    setCurrentVideoUrl(""); // Clears URL input when file is selected
    setVideoUploadProgress(0);
    if (videoInputRef.current) videoInputRef.current.value = "";
  };

  const handleVideoUrlChange = (e) => {
    setCurrentVideoUrl(e.target.value);
    setNewVideoFile(null); // Clears file if user starts typing URL
    setVideoUploadProgress(0);
    if (videoInputRef.current) videoInputRef.current.value = "";
  };

  const handleDeleteVideo = () => {
    setNewVideoFile(null);
    setCurrentVideoUrl("");
    setVideoUploadProgress(0);
  };

  const getSignedUrl = async (file, folder, index = null) => {
    const { signedUrl, s3Key, fileUrl } = await api("/api/s3/generate-signed-url", {
      method: "POST",
      body: {
        fileName: file.name,
        fileType: file.type,
        folder,
      },
    })

    const onProgress = (percent) => {
      if (folder === "images" && index !== null) {
        setUploadProgress((prev) => {
          const newProgress = [...prev]
          newProgress[index] = percent
          return newProgress
        })
      } else if (folder === "videos") {
        setVideoUploadProgress(percent)
      }
    }

    await uploadFileToS3(signedUrl, file, onProgress)
    return { key: s3Key, url: fileUrl }
  }

  const uploadFileToS3 = (signedUrl, file, onProgress) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open("PUT", signedUrl)
      xhr.setRequestHeader("Content-Type", file.type)

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentCompleted = Math.round((event.loaded / event.total) * 100)
          onProgress(percentCompleted)
        }
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100)
          resolve()
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`))
        }
      }

      xhr.onerror = () => {
        reject(new Error("Upload failed due to a network error."))
      }

      xhr.send(file)
    })
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      if (existingImages.length === 0 && newImageFiles.length === 0) {
        toast.error("At least one image is required");
        setIsSaving(false);
        return;
      }

      const newImageS3Keys = [];
      let newVideoS3Key = null;
      let finalVideoUrl = currentVideoUrl;
      let videoS3KeyToDelete = null;

      for (let i = 0; i < newImageFiles.length; i++) {
        const { key } = await getSignedUrl(newImageFiles[i], "images", i);
        newImageS3Keys.push(key);
      }

      const originalWasS3Key = originalVideoUrl && !originalVideoUrl.startsWith("http");

      if (newVideoFile) {
        if (originalWasS3Key) {
          videoS3KeyToDelete = originalVideoUrl;
        }
        const { key } = await getSignedUrl(newVideoFile, "videos");
        finalVideoUrl = key;
      } else if (currentVideoUrl !== originalVideoUrl) {
        if (originalWasS3Key) {
          videoS3KeyToDelete = originalVideoUrl;
        }
        finalVideoUrl = currentVideoUrl || null;
      }

      const payload = {
        newImageS3Keys: newImageS3Keys,
        imagesToDelete: imagesToDelete,
        videoUrl: finalVideoUrl,
        videoS3KeyToDelete: videoS3KeyToDelete,
      };

      const response = await api(`/api/agent/listings/${listingId}/media`, {
        method: "PATCH",
        body: payload,
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to update media");
      }

      toast.success("Media updated successfully!");
      router.push(`/agent/listings/${listingId}`);
    } catch (err) {
      console.error("Error:", err);
      toast.error(err.message || String(err));
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="p-10 text-center"><Loader /></div>;
  }
  if (error) {
    return <div className="p-10 text-center text-red-500">{error}</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <form onSubmit={onSubmit} >
        <Card className="max-w-3xl mx-auto space-y-2 p-6">
          <CardTitle className="font-bold text-lg">Edit Listing Media</CardTitle>

          <div className="space-y-2">
            <Label className="text-sm font-medium">Photos (At least 1 required)</Label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <Input ref={imageInputRef} type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" id="image-upload" />

              {(existingImages.length === 0 && newImageFiles.length === 0) ? (
                <label
                  htmlFor="image-upload"
                  className="cursor-pointer flex flex-col items-center justify-center space-y-2 py-8"
                >
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-600">
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-medium">Upload photos</span>
                  <span className="text-xs">File Type: PNG, JPG, JPEG</span>
                </label>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {existingImages.map((image, i) => (
                    <div key={image.id} className="relative aspect-square border rounded-lg overflow-hidden group">
                      <img src={(image.url)} alt={`image-${i}`} className="object-cover w-full h-full" />
                      <button type="button" onClick={() => handleRemoveImage('existing', i)}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-md"
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  ))}
                  {newImageFiles.map((file, i) => (
                    <div key={`new-${i}`} className="relative aspect-square border rounded-lg overflow-hidden group">
                      <img src={URL.createObjectURL(file)} alt={`new-image-${i}`} className="object-cover w-full h-full" />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage('new', i)}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-md"
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                      {uploadProgress[i] > 0 && uploadProgress[i] < 100 && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                          <span className="text-white text-xs">{uploadProgress[i]}%</span>
                        </div>
                      )}
                    </div>
                  ))}
                  <label
                    htmlFor="image-upload"
                    className="cursor-pointer aspect-square border-2 border-dashed rounded-lg flex flex-col items-center justify-center text-gray-500 hover:bg-gray-50"
                  >
                    <Plus className="w-6 h-6" />
                    <span className="text-xs mt-1">Add More</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {currentVideoUrl && !newVideoFile ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-green-900">
                      {currentVideoUrl.startsWith('http') ? "Video URL" : "Uploaded Video"}
                    </p>
                    <p className="text-xs text-green-700 mt-1 truncate">{currentVideoUrl}</p>
                  </div>
                  <button type="button" onClick={handleDeleteVideo} className="ml-4 ...">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : newVideoFile ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-green-900">New Video File</p>
                    <p className="text-xs text-green-700 mt-1 truncate">{newVideoFile.name}</p>
                  </div>
                  <button type="button" onClick={handleDeleteVideo}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {videoUploadProgress > 0 && (
                  <div className="mt-3">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${videoUploadProgress}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">{videoUploadProgress}% uploaded</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="video-file" className="text-sm">Upload Video File</Label>
                  <Input ref={videoInputRef} id="video-file" type="file" accept="video/*" onChange={handleVideoChange} className="mt-1" />
                </div>
                <div className="flex justify-center items-center">
                  <Label htmlFor="videoUrl">OR</Label>
                </div>


                <div>
                  <Label htmlFor="video-url" className="text-sm">Provide Video URL</Label>
                  <Input id="video-url" type="url" placeholder="https://example.com/video.mp4" value={currentVideoUrl} onChange={handleVideoUrlChange} className="mt-1" />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <Button type="submit" variant="default" size="lg" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Save Media"}
            </Button>
            <Button type="button" variant="outline" size="lg" onClick={() => router.back()} disabled={isSaving}>
              Cancel
            </Button>
          </div>
        </Card>
      </form>
    </div>
  )
}