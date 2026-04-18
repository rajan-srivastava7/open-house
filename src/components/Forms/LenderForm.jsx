"use client";

import { useRef, useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Loader2, Plus, X } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const lenderSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().regex(/^\d{11,}$/, "Phone number must be at least 11 digits"),
  preApprovalLink: z.string().url("Please enter a valid URL for the pre-approval link"),
});

const uploadFileToS3 = async (signedUrl, file, onProgress) => {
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

export function LenderForm({ defaultValues, onFormSubmit, isLoading, submitButtonText = "Submit", submittingbutton, setIsLoading }) {
  const router = useRouter();

  const [newImageFile, setNewImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const imageInputRef = useRef(null);

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(lenderSchema),
    defaultValues: defaultValues || {},
  });

  useEffect(() => {
    if (defaultValues) {
      reset(defaultValues);
      setImagePreview(defaultValues.imageS3Key);
    }
  }, [defaultValues, reset]);

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setNewImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setNewImageFile(null);
    setImagePreview(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  const onSubmit = async (data) => {
    setIsLoading(true);
    let imagePayload = {};

    try {
      if (newImageFile) {
        setIsUploading(true);
        setUploadProgress(0);
        const { signedUrl, s3Key, fileUrl } = await api('/api/s3/generate-signed-url', {
          method: 'POST',
          body: {
            fileName: newImageFile.name,
            fileType: newImageFile.type,
            folder: 'lenders',
          },
        });

        await uploadFileToS3(signedUrl, newImageFile, setUploadProgress);

        imagePayload = {
          imageS3Key: s3Key,
        };
        setUploadProgress(0);
        setIsUploading(false);
      }

      const finalPayload = {
        ...data,
        ...imagePayload,
      };

      await onFormSubmit(finalPayload);

      if (!defaultValues) {
        reset();
        setImagePreview(null);
        setNewImageFile(null);
      }

    } catch (error) {
      toast.error(error.message);
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} >
      <Card className="max-w-3xl mx-auto space-y-6 p-6">
        <div className="space-y-6">
          <CardTitle className="font-bold text-lg">Lender Details</CardTitle>
          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" placeholder="Enter the Name" {...register("name")} />
            {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" placeholder="Enter the Email" {...register("email")} />
              {errors.email && <p className="text-sm text-destructive mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" placeholder="Enter the Phone number" {...register("phone")} />
              {errors.phone && <p className="text-sm text-destructive mt-1">{errors.phone.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-bold">Upload headshot</Label>
            <Input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              id="image-upload"
            />
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 min-h-[200px] flex items-center justify-center">
              {!imagePreview ? (
                <label
                  htmlFor="image-upload"
                  className="cursor-pointer flex flex-col items-center justify-center space-y-2 text-gray-500 hover:text-gray-700"
                >
                  <Plus className="w-6 h-6" />
                  <span className="text-sm font-medium">Upload Headshot</span>
                  <span className="text-xs">File Type: PNG, JPG, JPEG</span>
                </label>
              ) : (
                <div className="relative w-40 h-40 aspect-square rounded-lg overflow-hidden group">
                  <img src={imagePreview} alt="Lender headshot preview" className="object-cover w-full h-full" />
                  <button type="button" onClick={handleRemoveImage} className="absolute top-1 right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <X className="w-4 h-4 text-white" />
                  </button>
                  {isUploading && uploadProgress > 0 && uploadProgress < 100 && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                      <span className="text-white text-xs">{uploadProgress}%</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="preApprovalLink">Pre-Approval Link</Label>
            <Input id="preApprovalLink" placeholder="https://example-lender.com/apply" {...register("preApprovalLink")} />
            {errors.preApprovalLink && <p className="text-sm text-destructive mt-1">{errors.preApprovalLink.message}</p>}
          </div>
        </div>

        <Button className="w-fit" type="submit" variant="default" size="lg" disabled={isLoading}>
          {isLoading ? (
            <><Loader2 className="h-4 w-4 animate-spin mr-2" /> {submittingbutton}</>
          ) : (
            submitButtonText
          )}
        </Button>
      </Card>
    </form>
  );
}