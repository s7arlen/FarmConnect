"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, MapPin, Calendar, Edit3, Navigation, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ImageUploader from "@/components/ui/ImageUploader";
import StarRating from "@/components/shared/StarRating";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { farmProfileSchema, type FarmProfileInput } from "@/lib/validations";
import { DEMO_FARMERS } from "@/data/demo";
import { useAuthStore } from "@/store/authStore";
import { getInitials } from "@/lib/utils";
import { toast } from "sonner";

interface FarmerProfileView {
  id: string;
  farmName: string;
  description?: string;
  address: string;
  farmingPractices?: string;
  coverImage?: string;
  profileImage?: string;
  establishedYear?: number;
  upiId?: string;
  latitude?: number | null;
  longitude?: number | null;
  verified: boolean;
  rating: number;
  reviewCount: number;
}

export default function FarmProfilePage() {
  const user = useAuthStore((s) => s.user);
  const [farmer, setFarmer] = useState<FarmerProfileView | null>(null);
  const [fetching, setFetching] = useState(true);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [coverError, setCoverError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FarmProfileInput>({
    resolver: zodResolver(farmProfileSchema),
    defaultValues: {
      farmName: "",
      description: "",
      address: "",
      farmingPractices: "",
      coverImage: "",
      profileImage: "",
      upiId: "",
      latitude: undefined,
      longitude: undefined,
      establishedYear: undefined,
    },
  });

  const [locatingGps, setLocatingGps] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const demoFallback =
      DEMO_FARMERS.find((f) => f.id === (user?.farmerId || "demo-farmer-1")) || DEMO_FARMERS[0];

    async function loadProfile() {
      try {
        const res = await fetch("/api/farmers/profile");
        if (cancelled) return;

        if (res.ok) {
          const data = await res.json();
          if (data.farmer) {
            const loaded: FarmerProfileView = {
              id: data.farmer.id,
              farmName: data.farmer.farmName || demoFallback.farmName,
              description: data.farmer.description || "",
              address: data.farmer.address || "",
              farmingPractices: data.farmer.farmingPractices || "",
              coverImage: data.farmer.coverImage || "",
              profileImage: data.farmer.profileImage || "",
              upiId: data.farmer.upiId || "",
              latitude: data.farmer.latitude ?? null,
              longitude: data.farmer.longitude ?? null,
              establishedYear: data.farmer.establishedYear || undefined,
              verified: Boolean(data.farmer.verified),
              rating: Number(data.farmer.rating || 0),
              reviewCount: Number(data.farmer.reviewCount || 0),
            };
            setFarmer(loaded);
            reset({
              farmName: loaded.farmName,
              description: loaded.description || "",
              address: loaded.address,
              farmingPractices: loaded.farmingPractices || "",
              coverImage: loaded.coverImage || "",
              profileImage: loaded.profileImage || "",
              upiId: loaded.upiId || "",
              latitude: loaded.latitude ?? undefined,
              longitude: loaded.longitude ?? undefined,
              establishedYear: loaded.establishedYear,
            });
            return;
          }
        }

        // Fall back to demo farmer only if API unavailable/unseeded in demo session
        setFarmer(demoFallback);
        reset({
          farmName: demoFallback.farmName,
          description: demoFallback.description,
          address: demoFallback.address,
          farmingPractices: demoFallback.farmingPractices,
          coverImage: demoFallback.coverImage || "",
          profileImage: demoFallback.profileImage || "",
          establishedYear: demoFallback.establishedYear,
        });
      } catch {
        if (cancelled) return;
        setFarmer(demoFallback);
        reset({
          farmName: demoFallback.farmName,
          description: demoFallback.description,
          address: demoFallback.address,
          farmingPractices: demoFallback.farmingPractices,
          coverImage: demoFallback.coverImage || "",
          profileImage: demoFallback.profileImage || "",
          establishedYear: demoFallback.establishedYear,
        });
      } finally {
        if (!cancelled) setFetching(false);
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [reset, user?.farmerId]);

  function handleToggleEdit() {
    if (editing && farmer) {
      reset({
        farmName: farmer.farmName,
        description: farmer.description || "",
        address: farmer.address,
        farmingPractices: farmer.farmingPractices || "",
        coverImage: farmer.coverImage || "",
        profileImage: farmer.profileImage || "",
        upiId: farmer.upiId || "",
        latitude: farmer.latitude ?? undefined,
        longitude: farmer.longitude ?? undefined,
        establishedYear: farmer.establishedYear,
      });
    }
    setEditing((prev) => !prev);
  }

  function handleDetectGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("GPS geolocation is not supported in this browser.");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setValue("latitude", Number(pos.coords.latitude.toFixed(6)), { shouldValidate: true });
        setValue("longitude", Number(pos.coords.longitude.toFixed(6)), { shouldValidate: true });
        toast.success("Farm GPS coordinates captured!");
        setLocatingGps(false);
      },
      () => {
        toast.error("Unable to get GPS location. You can enter coordinates manually.");
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function onSubmit(data: FarmProfileInput) {
    setLoading(true);
    try {
      const res = await fetch("/api/farmers/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const resData = await res.json().catch(() => ({}));
        const updated = resData.farmer;
        setFarmer((prev) =>
          prev
            ? {
                ...prev,
                farmName: updated?.farmName ?? data.farmName,
                description: updated?.description ?? data.description,
                address: updated?.address ?? data.address,
                farmingPractices: updated?.farmingPractices ?? data.farmingPractices,
                coverImage: updated?.coverImage ?? data.coverImage,
                profileImage: updated?.profileImage ?? data.profileImage,
                upiId: updated?.upiId ?? data.upiId,
                latitude: updated?.latitude ?? data.latitude,
                longitude: updated?.longitude ?? data.longitude,
                establishedYear: updated?.establishedYear ?? data.establishedYear,
              }
            : prev
        );
        setCoverError(false);
        setAvatarError(false);
        toast.success("Farm profile updated successfully!");
        setEditing(false);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Failed to update profile");
      }
    } catch {
      toast.error("Network error while updating profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (fetching || !farmer) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark tracking-tight">Farm Profile</h1>
          <p className="text-xs text-brand-muted mt-0.5">
            Manage your public farm storefront &amp; practices
          </p>
        </div>
        <Button
          type="button"
          variant={editing ? "outline" : "default"}
          size="sm"
          onClick={handleToggleEdit}
          className="gap-2 rounded-xl h-9 text-xs font-semibold shadow-sm"
        >
          <Edit3 className="w-3.5 h-3.5" />
          {editing ? "Cancel" : "Edit Profile"}
        </Button>
      </div>

      {/* Cover + Profile Floating Card */}
      <div className="relative rounded-2xl overflow-hidden mb-6 bg-white border border-brand-border shadow-sm">
        {/* Cover Photo */}
        <div className="h-44 sm:h-52 relative w-full bg-brand-dark overflow-hidden">
          {farmer.coverImage && !coverError ? (
            <Image
              src={farmer.coverImage}
              alt={farmer.farmName}
              fill
              priority
              className="object-cover"
              onError={() => setCoverError(true)}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-brand-green/30 to-brand-light" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
        </div>

        {/* Profile Details floating over the cover bottom */}
        <div className="relative z-10 px-4 sm:px-6 pb-5 pt-0 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 -mt-10 sm:-mt-12 mb-3.5">
            <div className="flex items-end gap-3.5">
              <div className="w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-2xl ring-4 ring-white shadow-md overflow-hidden bg-white flex-shrink-0 relative z-20">
                {farmer.profileImage && !avatarError ? (
                  <Image
                    src={farmer.profileImage}
                    alt={farmer.farmName}
                    width={88}
                    height={88}
                    className="w-full h-full object-cover"
                    onError={() => setAvatarError(true)}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-brand-light text-brand-green font-bold text-2xl">
                    {getInitials(farmer.farmName)}
                  </div>
                )}
              </div>

              <div className="pb-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-extrabold text-brand-dark leading-tight">
                    {farmer.farmName}
                  </h2>
                  {farmer.verified && (
                    <Badge variant="verified" className="gap-1 px-2 py-0.5 text-[11px] font-bold">
                      <CheckCircle className="w-3 h-3 text-white" /> Verified
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <StarRating
                    rating={Number(farmer.rating)}
                    showValue
                    reviewCount={farmer.reviewCount}
                    size="sm"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-3 border-t border-brand-border/60 text-xs text-brand-muted">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-brand-green flex-shrink-0" />
              <span className="truncate">{farmer.address || "Address not set"}</span>
            </div>
            {farmer.establishedYear && (
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-brand-green flex-shrink-0" />
                <span>Established in {farmer.establishedYear}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Form / Details Section */}
      {editing ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Card className="rounded-2xl border-brand-border shadow-sm">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <Input label="Farm name *" error={errors.farmName?.message} {...register("farmName")} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ImageUploader
                  label="Farm Cover Banner"
                  value={watch("coverImage")}
                  onChange={(url) => setValue("coverImage", url, { shouldValidate: true })}
                  folder="farmconnect/farms"
                  aspectRatio="video"
                />
                <ImageUploader
                  label="Farmer Profile Avatar"
                  value={watch("profileImage")}
                  onChange={(url) => setValue("profileImage", url, { shouldValidate: true })}
                  folder="farmconnect/avatars"
                  aspectRatio="square"
                />
              </div>

              <Textarea
                label="About the farm"
                rows={4}
                placeholder="Describe your farm..."
                error={errors.description?.message}
                {...register("description")}
              />
              <Input label="Address *" error={errors.address?.message} {...register("address")} />
              <div className="rounded-xl border border-brand-border/80 bg-brand-cream/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-brand-dark flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-brand-green" aria-hidden="true" />
                    Map Coordinates (for Nearby &amp; Map Discovery)
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDetectGps}
                    disabled={locatingGps}
                    className="h-7 text-xs gap-1.5"
                  >
                    <Navigation className="w-3 h-3" aria-hidden="true" />
                    {locatingGps ? "Detecting..." : "Use Current GPS"}
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Latitude"
                    type="number"
                    step="0.000001"
                    placeholder="12.8914"
                    error={errors.latitude?.message}
                    {...register("latitude", {
                      setValueAs: (v) =>
                        v === "" || v === null || v === undefined ? null : Number(v),
                    })}
                  />
                  <Input
                    label="Longitude"
                    type="number"
                    step="0.000001"
                    placeholder="75.0352"
                    error={errors.longitude?.message}
                    {...register("longitude", {
                      setValueAs: (v) =>
                        v === "" || v === null || v === undefined ? null : Number(v),
                    })}
                  />
                </div>
              </div>

              <Input
                label="Direct UPI ID (for buyer payments)"
                placeholder="yourfarm@okaxis"
                leftIcon={<QrCode className="w-4 h-4" aria-hidden="true" />}
                error={errors.upiId?.message}
                {...register("upiId")}
              />
              <Textarea
                label="Farming practices"
                rows={3}
                placeholder="How do you farm?"
                error={errors.farmingPractices?.message}
                {...register("farmingPractices")}
              />
              <Input
                label="Established year"
                type="number"
                min="1900"
                max={new Date().getFullYear()}
                error={errors.establishedYear?.message}
                {...register("establishedYear", {
                  setValueAs: (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
                })}
              />
            </CardContent>
          </Card>
          <Button
            type="submit"
            loading={loading}
            className="w-full h-11 rounded-xl bg-brand-green hover:bg-brand-dark text-white font-semibold"
          >
            Save Changes
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          {farmer.description && (
            <Card className="rounded-2xl border-brand-border shadow-sm bg-white">
              <CardContent className="p-5">
                <h3 className="font-bold text-sm text-brand-dark mb-2">About</h3>
                <p className="text-brand-muted text-xs sm:text-sm leading-relaxed">
                  {farmer.description}
                </p>
              </CardContent>
            </Card>
          )}
          {farmer.farmingPractices && (
            <Card className="rounded-2xl border-brand-border shadow-sm bg-white">
              <CardContent className="p-5">
                <h3 className="font-bold text-sm text-brand-dark mb-2">Farming Practices</h3>
                <p className="text-brand-muted text-xs sm:text-sm leading-relaxed">
                  {farmer.farmingPractices}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
