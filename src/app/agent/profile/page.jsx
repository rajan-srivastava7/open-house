"use client";

import { useState, useEffect, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import Loader from "@/components/loader";
import { formatDate } from "@/lib/helpers";
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import { cn } from "@/lib/utils";

const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z
    .string()
    .optional()
    .refine((val) => !val || isValidPhoneNumber(val), {
      message: "Please enter a valid phone number",
    }),
  brokerage: z.string().optional(),
});

const uploadFileWithSignedUrl = async (file, folder, onProgress) => {
  const { signedUrl, s3Key, fileUrl } = await api("/api/s3/generate-signed-url", {
    method: "POST",
    body: { fileName: file.name, fileType: file.type, fileSize: file.size, folder },
  });

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl);
    xhr.setRequestHeader("Content-Type", file.type);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percentCompleted = Math.round((event.loaded / event.total) * 100);
        onProgress(percentCompleted);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve({ fileUrl, s3Key });
      } else {
        reject(new Error("S3 Upload failed"));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Upload failed due to a network error."));
    };

    xhr.send(file);
  });
};

export default function ProfilePage() {
  const { user, setUser } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [headshotFile, setHeadshotFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);

  const [headshotPreview, setHeadshotPreview] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  const [headshotProgress, setHeadshotProgress] = useState(0);
  const [logoProgress, setLogoProgress] = useState(0);

  const [initializedFromUser, setInitializedFromUser] = useState(false);

  const headshotInputRef = useRef(null);
  const logoInputRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      phone: "",
      brokerage: "",
    },
  });

  useEffect(() => {
    if (user && !initializedFromUser) {
      reset({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        phone: user.phone || "",
        brokerage: user.brokerage || "",
      });

      setHeadshotPreview(user.headshotS3Key || null);
      setLogoPreview(user.logoS3Key || null);

      setInitializedFromUser(true);
    }
  }, [user, reset, initializedFromUser]);

  const handleHeadshotChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setHeadshotFile(file);
      setHeadshotPreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveHeadshot = () => {
    setHeadshotFile(null);
    setHeadshotPreview(null);
    if (headshotInputRef.current) headshotInputRef.current.value = "";
  };

  const handleLogoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const onSubmit = async (data) => {
    setIsLoading(true);

    try {
      let headshotUploadData = {};
      let logoUploadData = {};

      let newHeadshotPreview = headshotPreview;
      let newLogoPreview = logoPreview;

      if (headshotFile) {
        setHeadshotProgress(0);
        const { fileUrl, s3Key } = await uploadFileWithSignedUrl(
          headshotFile,
          "headshots",
          setHeadshotProgress
        );

        headshotUploadData = { headshotS3Key: s3Key };

        newHeadshotPreview = fileUrl;

        setHeadshotProgress(0);
      }

      if (logoFile) {
        setLogoProgress(0);
        const { fileUrl, s3Key } = await uploadFileWithSignedUrl(
          logoFile,
          "logos",
          setLogoProgress
        );

        logoUploadData = { logoS3Key: s3Key };
        newLogoPreview = fileUrl;

        setLogoProgress(0);
      }

      const payload = {
        ...data,
        ...headshotUploadData,
        ...logoUploadData,
      };

      const response = await api("/api/agent/profile", {
        method: "PATCH",
        body: payload,
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to update profile");
      }

      setUser((prevUser) => ({
        ...prevUser,
        ...response.data,
      }));

      setHeadshotPreview(newHeadshotPreview);
      setLogoPreview(newLogoPreview);

      setHeadshotFile(null);
      setLogoFile(null);

      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error(error.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="p-10 text-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="px-6 pb-6">
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card className="p-6 md:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <Label htmlFor="name">Name</Label>
                <div className="flex gap-4">
                  <Input
                    id="firstName"
                    placeholder="First Name"
                    {...register("firstName")}
                  />
                  <Input
                    id="lastName"
                    placeholder="Last Name"
                    {...register("lastName")}
                  />
                </div>
                {errors.firstName && (
                  <p className="text-sm text-destructive mt-1">
                    {errors.firstName.message}
                  </p>
                )}
                {errors.lastName && (
                  <p className="text-sm text-destructive mt-1">
                    {errors.lastName.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  value={user.email || ""}
                  disabled
                  className="bg-gray-100"
                />
              </div>

              <div>
                <Label htmlFor="phone">Phone</Label>
                <div className={cn("phone-input-wrapper")}>
                  <Controller
                    name="phone"
                    control={control}
                    render={({ field: { onChange, value } }) => (
                      <PhoneInput
                        id="phone"
                        international
                        defaultCountry="US"
                        value={value || ""}
                        onChange={(val) => onChange(val || "")}
                        countryCallingCodeEditable={false}
                        className="flex h-10 w-full rounded-md border border-input px-3 py-2 text-sm"
                      />
                    )}
                  />
                </div>
                {errors.phone && (
                  <p className="text-sm text-destructive mt-1">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="brokerage">Brokerage</Label>
                <Input
                  id="brokerage"
                  placeholder="Mitchell & Co Realty"
                  {...register("brokerage")}
                />
              </div>

              <div>
                <Label htmlFor="subscription">Subscription</Label>
                <Input
                  id="subscription"
                  value={user?.subscription?.plan?.name || "N/A"}
                  disabled
                  className="bg-gray-100"
                />
              </div>

              <div>
                <Label htmlFor="joinDate">Join Date</Label>
                <Input
                  id="joinDate"
                  value={formatDate(user?.createdAt, "long")}
                  disabled
                  className="bg-gray-100"
                />
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Upload headshot</Label>
                <Input
                  ref={headshotInputRef}
                  type="file"
                  accept="image/png, image/jpeg"
                  onChange={handleHeadshotChange}
                  className="hidden"
                  id="headshot-upload"
                />
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 min-h-[150px] flex items-center justify-center">
                  {!headshotPreview ? (
                    <label
                      htmlFor="headshot-upload"
                      className="cursor-pointer flex flex-col items-center justify-center space-y-2 text-gray-500 hover:text-gray-700"
                    >
                      <Plus className="h-8 w-8" />
                      <span className="text-sm font-medium">Upload photo</span>
                      <span className="text-xs">
                        File Type: PNG, JPG, JPEG
                      </span>
                    </label>
                  ) : (
                    <div className="relative w-32 h-32 aspect-square rounded-lg overflow-hidden group">
                      <img
                        src={headshotPreview}
                        alt="Headshot preview"
                        className="object-cover w-full h-full"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveHeadshot}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                      {headshotProgress > 0 && headshotProgress < 100 && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                          <span className="text-white text-xs">
                            {headshotProgress}%
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Upload Logo</Label>
                <Input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png, image/jpeg"
                  onChange={handleLogoChange}
                  className="hidden"
                  id="logo-upload"
                />
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 min-h-[150px] flex items-center justify-center">
                  {!logoPreview ? (
                    <label
                      htmlFor="logo-upload"
                      className="cursor-pointer flex flex-col items-center justify-center space-y-2 text-gray-500 hover:text-gray-700"
                    >
                      <Plus className="h-8 w-8" />
                      <span className="text-sm font-medium">Upload photo</span>
                      <span className="text-xs">
                        File Type: PNG, JPG, JPEG
                      </span>
                    </label>
                  ) : (
                    <div className="relative w-32 h-32 aspect-square rounded-lg overflow-hidden group">
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="object-contain w-full h-full"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                      {logoProgress > 0 && logoProgress < 100 && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                          <span className="text-white text-xs">
                            {logoProgress}%
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end mt-8">
            <Button type="submit" disabled={isLoading} size="lg">
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
