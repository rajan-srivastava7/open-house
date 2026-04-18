"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PlayCircle, MoreHorizontal, Trash2, Search } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import Loader from "@/components/loader";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatDate } from "@/lib/helpers";
import { useRouter } from "next/navigation";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function ManageVideoPage() {
  const [videos, setVideos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const router = useRouter();

  // ✅ Fetch all videos once
  const fetchVideos = async () => {
    setIsLoading(true);
    try {
      const { data } = await api(`/api/agent/videos`);
      setVideos(data || []);
    } catch (err) {
      toast.error(err.message || "Failed to fetch videos");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  // ✅ Apply search + filter on frontend
  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      const matchesSearch = v.title?.toLowerCase().includes(search.toLowerCase());
      const matchesFilter =
        filter === "all" ? true : v.status?.toLowerCase() === filter.toLowerCase();
      return matchesSearch && matchesFilter;
    });
  }, [videos, search, filter]);

  const handleSetHero = async (videoId, videoKey, toastId = null) => {
    const id = toastId || toast.loading("Setting hero video...");
    try {
      await api(`/api/agent/videos/${videoId}/hero`, { method: "PATCH" });
      setVideos((prev) =>
        prev.map((v) =>
          v.id === videoId ? { ...v, status: "hero" } : { ...v, status: "active" }
        )
      );
      toast.success("Hero video updated!", { id });
    } catch (err) {
      toast.error(err.message || "Failed to set hero video.", { id });
    }
  };

  const handleDeleteVideo = async (videoId) => {
    const toastId = toast.loading("Deleting video...");
    try {
      await api(`/api/agent/videos/${videoId}`, { method: "DELETE" });
      setVideos((prev) => prev.filter((v) => v.id !== videoId));
      toast.success("Video deleted.", { id: toastId });
    } catch (err) {
      toast.error(err.message || "Failed to delete video.", { id: toastId });
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* ✅ Top search/filter/create bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-1/3">
          <Input
            placeholder="Search by video name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
          <Search className="absolute left-3 top-1/2 h-4 w-4 text-gray-400 -translate-y-1/2" />
        </div>

        <div className="w-full sm:w-auto">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="hero">Hero</SelectItem>
              <SelectItem value="archive">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="ml-auto">
          <Button
            variant="default"
            size="lg"
            onClick={() => router.push("/agent/manage-video/create")}
            className="w-full md:w-auto"
          >
            Create Video
          </Button>
        </div>
      </div>

      {/* ✅ Video Listing Section */}
      {isLoading ? (
        <div className="text-center py-10">
          <Loader />
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="text-center py-10 text-gray-500">No videos found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredVideos.map((v, i) => (
            <Card
              key={v.id ?? i}
              className="relative p-0 bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-lg transition-all"
            >
              {/* Dropdown stays same */}
              <div className="absolute top-2 right-2 z-10">
                <VideoActions
                  video={v}
                  onEdit={handleSetHero}
                  onDelete={handleDeleteVideo}
                />
              </div>

              {/* Video Preview */}
              <div className="w-full h-52 bg-black rounded-t-2xl overflow-hidden">
                {v.videoUrl ? (
                  <video
                    src={v.videoUrl}
                    controls
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-100">
                    <PlayCircle size={40} />
                  </div>
                )}
              </div>

              {/* Video Info */}
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900 truncate">{v.title}</h3>
                  {v.status === "hero" && (
                    <Badge className="bg-yellow-400 text-white text-xs">HERO</Badge>
                  )}
                  {v.status === "active" && (
                    <Badge
                      variant="outline"
                      className="text-green-600 border-green-400 text-xs"
                    >
                      Active
                    </Badge>
                  )}
                  {v.status === "archive" && (
                    <Badge
                      variant="outline"
                      className="text-gray-500 border-gray-300 text-xs"
                    >
                      Archived
                    </Badge>
                  )}
                </div>

                <p className="text-xs text-gray-500">
                  Recorded: {formatDate(v.createdAt, "short")}
                </p>

                {v.status === "hero" && (
                  <p className="text-xs text-gray-500">Auto-send enabled</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function VideoActions({ video, onEdit, onDelete }) {
  const [openDialog, setOpenDialog] = useState(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          {video.status !== "hero" && (
            <DropdownMenuItem onClick={() => setOpenDialog("hero")}>
              <PlayCircle className="mr-2 h-4 w-4" />
              <span>Set as Hero</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setOpenDialog("delete")}
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Confirm dialogs */}
      <AlertDialog open={openDialog === "hero"} onOpenChange={() => setOpenDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Are you sure you want to make this video Hero?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpenDialog(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onEdit(video.id, video.s3Key);
                setOpenDialog(null);
              }}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              Make Hero
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={openDialog === "delete"} onOpenChange={() => setOpenDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Are you sure you want to delete this video?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpenDialog(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onDelete(video.id);
                setOpenDialog(null);
              }}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
