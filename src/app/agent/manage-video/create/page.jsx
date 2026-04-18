"use client";

import React from 'react'
import { useState, useEffect, useRef } from "react";
import { useReactMediaRecorder } from "react-media-recorder";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, Video, Camera, StopCircle, RotateCcw, Upload, X, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import Loader from "@/components/loader";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter } from 'next/navigation';


const getSignedUrl = async (file, folder) => {
    const { signedUrl, s3Key } = await api("/api/s3/generate-signed-url", {
        method: "POST",
        body: { fileName: file.name, fileType: file.type, folder },
    });
    return { signedUrl, s3Key };
};

const uploadFileToS3 = (signedUrl, file) => {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', signedUrl);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else reject(new Error(`Upload failed with status ${xhr.status}`));
        };
        xhr.onerror = () => reject(new Error('Upload failed.'));
        xhr.send(file);
    });
};

const getVideoDuration = (file) => {
    return new Promise((resolve, reject) => {
        const videoEl = document.createElement('video');
        videoEl.preload = 'metadata';
        videoEl.onloadedmetadata = () => {
            window.URL.revokeObjectURL(videoEl.src);
            resolve(videoEl.duration);
        };
        videoEl.onerror = reject;
        videoEl.src = URL.createObjectURL(file);
    });
};

const CreateVideo = () => {
    const [mode, setMode] = useState('record');
    const [isDisabled, setIsDisabled] = useState(false);
    const router = useRouter();

    const [filesToUpload, setFilesToUpload] = useState([]);
    const [isUploading, setIsUploading] = useState(false);
    const uploadInputRef = useRef(null);

    const [isSaving, setIsSaving] = useState(false);
    const [isHero, setIsHero] = useState(false);
    const [recordingStartTime, setRecordingStartTime] = useState(null);
    const [recordingElapsedTime, setRecordingElapsedTime] = useState(0);
    const recordingTimerRef = useRef(null);
    const countdownTimerRef = useRef(null);
    const [videoBlobUrl, setVideoBlobUrl] = useState(null);
    const [recordedBlob, setRecordedBlob] = useState(null);
    const [videoTitle, setVideoTitle] = useState("");
    const [countdown, setCountdown] = useState(0);
    const [hasCameraPermission, setHasCameraPermission] = useState(null);

    const {
        status: recorderStatus,
        startRecording,
        stopRecording,
        mediaBlobUrl,
        previewStream,
        clearBlobUrl,
    } = useReactMediaRecorder({
        video: true,
        audio: true,
        askPermissionOnMount: false, // We'll handle permission manually
    });

    useEffect(() => {
        checkCameraPermission();
    }, []);

    const checkCameraPermission = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            setHasCameraPermission(true);
            // Immediately stop the stream to turn off camera/mic
            stream.getTracks().forEach(track => track.stop());
        } catch (err) {
            setHasCameraPermission(false);
        }
    };

    const requestCameraPermission = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            setHasCameraPermission(true);
            // Immediately stop the stream to turn off camera/mic
            stream.getTracks().forEach(track => track.stop());
            return true;
        } catch (err) {
            setHasCameraPermission(false);
            return false;
        }
    };

    // Effect to update recording timer
    useEffect(() => {
        let interval;
        if (recorderStatus === 'recording' && recordingStartTime) {
            interval = setInterval(() => {
                setRecordingElapsedTime(Math.floor((Date.now() - recordingStartTime) / 1000));
            }, 1000);
        } else {
            setRecordingElapsedTime(0);
        }
        return () => clearInterval(interval);
    }, [recorderStatus, recordingStartTime]);

    // Clean up timers on unmount
    useEffect(() => {
        return () => {
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
            if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
        };
    }, []);

    const handleStartRecording = async () => {
        // Check camera permission first
        if (hasCameraPermission === false) {
            toast.error("Please allow camera and microphone permissions for this website first.");
            const granted = await requestCameraPermission();
            if (!granted) return;
        }

        setVideoBlobUrl(null);
        setRecordedBlob(null);
        setIsHero(false);
        setIsDisabled(true);

        // Start 3-second countdown on the button
        let count = 3;
        setCountdown(count);

        countdownTimerRef.current = setInterval(() => {
            count--;
            setCountdown(count);
            if (count <= 0) {
                clearInterval(countdownTimerRef.current);
                setCountdown(0);
                startRecording();
                setRecordingStartTime(Date.now());
                toast.success("Recording started!");
                recordingTimerRef.current = setTimeout(handleStopRecording, 60000);
            }
        }, 1000);
    };

    const handleStopRecording = () => {
        if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            setCountdown(0);
        }
        if (recordingTimerRef.current) {
            clearTimeout(recordingTimerRef.current);
            recordingTimerRef.current = null;
        }
        stopRecording();
        const duration = (Date.now() - recordingStartTime) / 1000;
        if (duration < 10) {
            toast.error("Video must be at least 10 seconds long. Please retake.", { duration: 5000 });
            setRecordedBlob(null);
            setVideoBlobUrl(null);
            setIsDisabled(false);
        } else {
            toast.success("Recording stopped.");
            setIsDisabled(false);
        }
    };

    const handleRetakeRecording = () => {
        if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            setCountdown(0);
        }
        if (recordingTimerRef.current) {
            clearTimeout(recordingTimerRef.current);
            recordingTimerRef.current = null;
        }
        stopRecording();
        clearBlobUrl();
        setVideoBlobUrl(null);
        setRecordedBlob(null);
        setRecordingElapsedTime(0);
        setIsDisabled(false);
    };

    useEffect(() => {
        if (mediaBlobUrl && recorderStatus === 'stopped') {
            const duration = (Date.now() - recordingStartTime) / 1000;
            if (duration >= 10) {
                setVideoBlobUrl(mediaBlobUrl);
                fetch(mediaBlobUrl).then(res => res.blob()).then(setRecordedBlob);
            }
        }
    }, [mediaBlobUrl, recorderStatus]);

    const handleSaveRecordedVideo = async () => {
        if (!recordedBlob) return toast.error("No valid video recorded.");
        if (!videoTitle.trim()) return toast.error("Please enter a title for your video.");

        setIsSaving(true);
        const toastId = toast.loading("Uploading recorded video...");
        try {
            const duration = await getVideoDuration(recordedBlob);
            if (duration < 10) throw new Error("Video is under 10 seconds. Please retake.");

            const videoFile = new File([recordedBlob], `${videoTitle.replace(/ /g, '_')}.webm`, { type: 'video/webm' });

            const { signedUrl, s3Key } = await getSignedUrl(videoFile, 'agent-videos');
            await uploadFileToS3(signedUrl, videoFile);

            const { data: newVideo, success } = await api('/api/agent/videos', {
                method: 'POST',
                body: {
                    s3Key,
                    title: videoTitle,
                    duration: Math.min(Math.round(duration), 60),
                    ...(isHero && { status: 'hero' })
                }
            });
            if (!success)
                throw new Error("Failed to save video to database.");

            else {
                toast.success("Video saved successfully!", { id: toastId });
                router.push('/agent/manage-video');
            }

            setVideoBlobUrl(null);
            setRecordedBlob(null);
            setVideoTitle("");
            setIsHero(false);
        } catch (err) {
            toast.error(err.message || "Failed to save video", { id: toastId });
        } finally {
            setIsSaving(false);
        }
    };

    const handleFileSelect = async (e) => {
        if (!e.target.files) return;
        const files = Array.from(e.target.files);

        const validFiles = [];
        const shortVideos = [];
        const longVideos = [];

        await Promise.all(files.map(async (file) => {
            try {
                const duration = await getVideoDuration(file);
                if (duration < 10) {
                    shortVideos.push(file.name);
                } else if (duration > 60) {
                    longVideos.push(file.name);
                } else {
                    validFiles.push(file);
                }
            } catch (err) {
                console.error("Failed to read video metadata:", err);
            }
        }));

        setFilesToUpload(prev => [...prev, ...validFiles]);

        if (shortVideos.length > 0) {
            toast.error("Videos under 10s were removed.");
        }
        if (longVideos.length > 0) {
            toast.error("Videos over 1 min were removed. Please trim and re-upload.");
        }
    };

    const handleRemoveFile = (index) => {
        setFilesToUpload(prev => prev.filter((_, i) => i !== index));
    };

    const handleUploadFiles = async () => {
        if (filesToUpload.length === 0) return toast.error("No valid videos selected.");

        setIsUploading(true);
        const toastId = toast.loading(`Uploading ${filesToUpload.length} video(s)...`);

        let successCount = 0;
        const newVideos = [];

        for (const file of filesToUpload) {
            try {
                const { signedUrl, s3Key } = await getSignedUrl(file, 'agent-videos');
                await uploadFileToS3(signedUrl, file);

                const duration = await new Promise(resolve => {
                    const videoEl = document.createElement('video');
                    videoEl.preload = 'metadata';
                    videoEl.onloadedmetadata = () => {
                        window.URL.revokeObjectURL(videoEl.src);
                        resolve(videoEl.duration);
                    };
                    videoEl.src = URL.createObjectURL(file);
                });

                const { data: newVideo } = await api('/api/agent/videos', {
                    method: 'POST',
                    body: {
                        s3Key,
                        title: file.name.replace(/\.[^/.]+$/, ""),
                        duration: Math.round(duration),
                    }
                });
                newVideos.push(newVideo);
                successCount++;
            } catch (err) {
                console.error("Failed to upload file:", file.name, err);
            }
        }

        toast.success(`Uploaded ${successCount} of ${filesToUpload.length} videos.`, { id: toastId });
        router.push('/agent/manage-video');
        setFilesToUpload([]);
        setIsUploading(false);
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6 pb-6">
            <ToggleGroup
                type="single"
                value={mode}
                onValueChange={(val) => val && setMode(val)}
                className="flex w-full border rounded-md p-0.5 bg-white"
            >
                <ToggleGroupItem
                    value="record"
                    aria-label="Record new video"
                    className="
      flex-1 justify-center transition-all
      data-[state=on]:bg-black/80 data-[state=on]:text-white
    "
                >
                    <Camera className="h-4 w-4" />
                    <span className="ml-1 text-xs font-medium">Record New Video</span>
                </ToggleGroupItem>

                <ToggleGroupItem
                    value="upload"
                    aria-label="Upload videos"
                    className="
      flex-1 justify-center transition-all
      data-[state=on]:bg-black/80 data-[state=on]:text-white
    "
                >
                    <Upload className="h-4 w-4" />
                    <span className="ml-1 text-xs font-medium">Upload Videos</span>
                </ToggleGroupItem>
            </ToggleGroup>

            <div>
                {mode === 'record' && (
                    <Card className="p-4 sm:p-6 space-y-4">
                        <div className="w-full aspect-video bg-black rounded-lg overflow-hidden flex items-center justify-center">
                            {recorderStatus === 'permission_denied' && (
                                <div className="p-4 text-center">
                                    <AlertTriangle className="h-10 w-10 text-red-500 mx-auto" />
                                    <p className="mt-2 font-medium text-white">Camera Permission Denied</p>
                                    <p className="text-sm text-gray-400 mt-1">Please enable camera and microphone access in your browser settings to record.</p>
                                </div>
                            )}
                            {recorderStatus === 'stopped' && videoBlobUrl && (
                                <video src={videoBlobUrl} controls className="w-full h-full" />
                            )}
                            {recorderStatus === 'recording' && previewStream && (
                                <video ref={el => el && (el.srcObject = previewStream)} autoPlay muted className="w-full h-full" />
                            )}
                            {(recorderStatus === 'idle' || (recorderStatus === 'stopped' && !videoBlobUrl && recorderStatus !== 'permission_denied')) && (
                                <div className="flex flex-col items-center justify-center text-gray-500">
                                    <Video className="h-16 w-16" />
                                    <p className="mt-2 font-medium text-lg">Video Preview</p>
                                    <p className="text-sm text-gray-400 mt-1">Camera and microphone are off when not recording</p>
                                </div>
                            )}
                        </div>

                        {recorderStatus !== 'recording' ? (
                            <Button
                                variant="default"
                                size="lg"
                                onClick={handleStartRecording}
                                disabled={recorderStatus === 'getting_permission' || isDisabled || countdown > 0}
                                className="w-full bg-yellow-400 text-black hover:bg-yellow-500 font-semibold"
                            >
                                {countdown > 0 ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Starting in {countdown}s...
                                    </>
                                ) : recorderStatus === 'getting_permission' ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Requesting Permission...
                                    </>
                                ) : (
                                    <>
                                        <Camera className="mr-2 h-4 w-4" />
                                        Record Video
                                    </>
                                )}
                            </Button>
                        ) : (
                            <div className="grid grid-cols-2 gap-4">
                                <Button onClick={handleStopRecording} variant="destructive" size="lg" className="w-full">
                                    <StopCircle className="mr-2 h-4 w-4" />
                                    Stop ({formatTime(recordingElapsedTime)})
                                </Button>
                                <Button onClick={handleRetakeRecording} variant="outline" size="lg" className="w-full">
                                    <RotateCcw className="mr-2 h-4 w-4" />
                                    Retake
                                </Button>
                            </div>
                        )}

                        {videoBlobUrl && recordedBlob && (
                            <div className="pt-4 space-y-4 border-t">
                                <div className="space-y-1">
                                    <Label htmlFor="videoTitle" className="font-semibold">Video Title</Label>
                                    <Input
                                        id="videoTitle"
                                        placeholder="e.g., 'Welcome message', '123 Main St. Tour'"
                                        value={videoTitle}
                                        onChange={e => setVideoTitle(e.target.value)}
                                    />
                                </div>
                                <div className="flex items-center space-x-2 pt-2">
                                    <Checkbox
                                        id="isHero"
                                        checked={isHero}
                                        onCheckedChange={e => setIsHero(e)}
                                    />
                                    <label
                                        htmlFor="isHero"
                                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                        Make this my Hero Video
                                    </label>
                                </div>
                                <Button
                                    variant="secondary"
                                    size="lg"
                                    onClick={handleSaveRecordedVideo}
                                    disabled={isSaving}
                                    className="w-full"
                                >
                                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save & Upload"}
                                </Button>
                            </div>
                        )}
                    </Card>
                )}
                {mode === 'upload' && (
                    <Card className="p-4 sm:p-6 space-y-4">
                        <label
                            htmlFor="video-upload-input"
                            className="relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
                        >
                            <Upload className="h-10 w-10 text-gray-400" />
                            <span className="mt-2 text-sm font-semibold text-gray-700">Click to upload or drag & drop</span>
                            <span className="text-xs text-gray-500">Video files (10s - 60s)</span>
                            <Input
                                id="video-upload-input"
                                type="file"
                                accept="video/*"
                                multiple
                                onChange={handleFileSelect}
                                ref={uploadInputRef}
                                className="sr-only"
                            />
                        </label>

                        {filesToUpload.length > 0 && (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                <p className="font-medium text-sm mb-2">Ready to upload:</p>
                                {filesToUpload.map((file, i) => (
                                    <div key={`${file.name}-${i}`} className="flex items-center justify-between p-2 bg-gray-100 rounded-md">
                                        <span className="text-sm truncate text-gray-700">{file.name}</span>
                                        <Button variant="ghost" size="icon" onClick={() => handleRemoveFile(i)} className="bg-transparent shadow-none hover:bg-transparent hover:text-red-500">
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {filesToUpload.length > 0 && (
                            <div className="grid grid-cols-2 gap-4">
                                <Button
                                    onClick={handleUploadFiles}
                                    disabled={isUploading}
                                    className="w-full bg-yellow-400 text-black hover:bg-yellow-500 font-semibold"
                                    size="lg"
                                >
                                    {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : `Upload ${filesToUpload.length} Video(s)`}
                                </Button>
                                <Button
                                    onClick={() => setFilesToUpload([])}
                                    variant="outline"
                                    size="lg"
                                >
                                    Cancel
                                </Button>
                            </div>
                        )}
                    </Card>
                )}
            </div>
        </div>
    )
}

export default CreateVideo