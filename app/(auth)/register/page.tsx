"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShoppingCart,
  Tractor,
  User,
} from "lucide-react";
import { registerSchema, type RegisterInput } from "@/lib/validations";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { BotanicalCorners } from "@/components/auth/BotanicalCorners";
import { FARM_EASE } from "@/components/motion/MotionPrimitives";
import { TurnstileWidget } from "@/components/shared/TurnstileWidget";

const ROLE_OPTIONS = [
  {
    value: "BUYER",
    shortLabel: "Buyer",
    icon: ShoppingCart,
  },
  {
    value: "FARMER",
    shortLabel: "Farmer",
    icon: Tractor,
  },
  {
    value: "BULK_BUYER",
    shortLabel: "Bulk Buyer",
    icon: Building2,
  },
] as const;

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setUser = useAuthStore((s) => s.setUser);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  React.useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam) {
      if (errorParam === "oauth_cancelled") {
        setErrorMessage("Google Sign-up was cancelled.");
      } else if (errorParam === "token_exchange_failed") {
        setErrorMessage(
          "Google token verification failed. Please verify your Google Client ID and Secret."
        );
      } else if (
        errorParam === "oauth_state_invalid" ||
        errorParam === "oauth_state_mismatch" ||
        errorParam === "oauth_session_expired"
      ) {
        setErrorMessage(
          "Sign-up session timed out. Please click Continue with Google again."
        );
      } else if (errorParam.includes("Google OAuth is not configured")) {
        setErrorMessage(errorParam);
      } else {
        setErrorMessage(
          `Sign-up error (${errorParam}). Please try again or register with email.`
        );
      }
    }
  }, [searchParams]);

  const rawRole = searchParams.get("role");
  const defaultRole: RegisterInput["role"] =
    rawRole === "FARMER" || rawRole === "BUYER" || rawRole === "BULK_BUYER"
      ? rawRole
      : "BUYER";

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: defaultRole,
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const selectedRole = watch("role");

  async function onSubmit(data: RegisterInput) {
    if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken) {
      const msg = "Please complete the human verification challenge.";
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, website, turnstileToken }),
      });

      const result = await response.json();

      if (!response.ok) {
        const msg =
          result.error || "Registration failed. Please check your details.";
        setErrorMessage(msg);
        toast.error(msg);
        setTurnstileResetKey((k) => k + 1);
        return;
      }

      setUser(result.user);
      toast.success("Account created successfully! Welcome to FarmConnect.");

      const routes: Record<string, string> = {
        FARMER: "/farmer/dashboard",
        BUYER: "/buyer/dashboard",
        BULK_BUYER: "/bulk-buyer/dashboard",
      };
      router.push(routes[result.user.role] || "/buyer/dashboard");
    } catch {
      const msg =
        "Unable to connect to the server. Please check your network.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh w-full bg-white text-[#122B1D] selection:bg-[#1B5E20] selection:text-white flex flex-col justify-center">
      <div className="relative w-full max-w-[430px] mx-auto min-h-dvh sm:min-h-0 px-6 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),1.75rem)] sm:py-7 flex flex-col justify-between overflow-x-clip">
        {/* Delicate Botanical Corner Line-Art framing Heading */}
        <BotanicalCorners
          leftClassName="top-9 w-20 h-24 text-[#1B5E20]/70"
          rightClassName="top-8 w-20 h-24 text-[#1B5E20]/70"
        />

        {/* Top Bar: Back to Roles, Centered 48x48 Leaf Pin, Step Pill */}
        <header className="relative z-10 flex items-center justify-between gap-2">
          <Link
            href="/get-started/roles"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#122B1D] hover:text-[#1B5E20] transition-colors py-1"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Roles</span>
          </Link>

          <div className="w-12 h-12 flex items-center justify-center flex-shrink-0">
            <Image
              src="/icons/leaf-pin-white.png"
              alt="FarmConnect"
              width={48}
              height={48}
              priority
              className="w-12 h-12 object-contain mix-blend-multiply"
            />
          </div>

          <span className="rounded-full bg-[#E8F3EA] text-[#1B5E20] text-[11px] font-bold tracking-wider uppercase px-3 py-1 flex-shrink-0">
            Step 2 of 2
          </span>
        </header>

        {/* Form Content */}
        <motion.main
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: FARM_EASE }}
          className="relative z-10 my-auto pt-3 pb-2"
        >
          {/* Heading & Subtitle */}
          <div className="text-center mb-5">
            <h1 className="text-[28px] font-bold text-[#122B1D] tracking-tight leading-tight">
              Create an account
            </h1>
            <p className="text-[13px] text-[#526358] mt-1">
              Connect directly with verified farmers near you.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2"
            >
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-3.5"
            noValidate
          >
            {/* 3-Pill Role Switcher */}
            <div>
              <span
                id="register-role-label"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#526358] mb-2"
              >
                I want to join as:
              </span>
              <div
                className="grid grid-cols-3 gap-2.5"
                role="radiogroup"
                aria-labelledby="register-role-label"
              >
                {ROLE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const isSelected = selectedRole === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() =>
                        setValue("role", option.value, { shouldValidate: true })
                      }
                      className={cn(
                        "h-10 px-2 rounded-full border text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap",
                        isSelected
                          ? "bg-[#1B5E20] text-white border-[#1B5E20] font-semibold shadow-xs"
                          : "bg-white text-[#122B1D] border-[#DCE5DF] hover:border-[#1B5E20]/45 font-medium"
                      )}
                    >
                      <Icon
                        className={cn(
                          "w-3.5 h-3.5 flex-shrink-0",
                          isSelected ? "text-white" : "text-[#1B5E20]"
                        )}
                        aria-hidden="true"
                      />
                      <span>{option.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              {errors.role && (
                <p className="text-xs text-red-600 mt-1 font-medium">
                  {errors.role.message}
                </p>
              )}
            </div>

            {/* Full Name */}
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold text-[#122B1D] mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#6B7C72]">
                  <User className="w-4 h-4" aria-hidden="true" />
                </span>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "reg-name-error" : undefined}
                  {...register("name")}
                  className={cn(
                    "w-full h-12 pl-10 pr-4 rounded-full bg-white border text-sm text-[#122B1D] placeholder:text-[#7D8C83] focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20] transition-colors",
                    errors.name ? "border-red-500" : "border-[#DCE5DF]"
                  )}
                />
              </div>
              {errors.name && (
                <p
                  id="reg-name-error"
                  className="text-xs text-red-600 mt-1 px-2 font-medium"
                >
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Email Address */}
            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-[#122B1D] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#6B7C72]">
                  <Mail className="w-4 h-4" aria-hidden="true" />
                </span>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "reg-email-error" : undefined}
                  {...register("email")}
                  className={cn(
                    "w-full h-12 pl-10 pr-4 rounded-full bg-white border text-sm text-[#122B1D] placeholder:text-[#7D8C83] focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20] transition-colors",
                    errors.email ? "border-red-500" : "border-[#DCE5DF]"
                  )}
                />
              </div>
              {errors.email && (
                <p
                  id="reg-email-error"
                  className="text-xs text-red-600 mt-1 px-2 font-medium"
                >
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Phone Number (Optional) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="reg-phone"
                  className="text-xs font-semibold text-[#122B1D]"
                >
                  Phone Number
                </label>
                <span className="text-[11px] text-[#6B7C72]">Optional</span>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#6B7C72]">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                </span>
                <input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="10-digit Indian mobile number"
                  aria-invalid={!!errors.phone}
                  aria-describedby={errors.phone ? "reg-phone-error" : undefined}
                  {...register("phone")}
                  className={cn(
                    "w-full h-12 pl-10 pr-4 rounded-full bg-white border text-sm text-[#122B1D] placeholder:text-[#7D8C83] focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20] transition-colors",
                    errors.phone ? "border-red-500" : "border-[#DCE5DF]"
                  )}
                />
              </div>
              {errors.phone && (
                <p
                  id="reg-phone-error"
                  className="text-xs text-red-600 mt-1 px-2 font-medium"
                >
                  {errors.phone.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-[#122B1D] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#6B7C72]">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </span>
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 8 chars, 1 uppercase, 1 number"
                  aria-invalid={!!errors.password}
                  aria-describedby={
                    errors.password ? "reg-password-error" : undefined
                  }
                  {...register("password")}
                  className={cn(
                    "w-full h-12 pl-10 pr-12 rounded-full bg-white border text-sm text-[#122B1D] placeholder:text-[#7D8C83] focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20] transition-colors",
                    errors.password ? "border-red-500" : "border-[#DCE5DF]"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-[#6B7C72] hover:text-[#122B1D] transition-colors cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p
                  id="reg-password-error"
                  className="text-xs text-red-600 mt-1 px-2 font-medium"
                >
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-xs font-semibold text-[#122B1D] mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#6B7C72]">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </span>
                <input
                  id="reg-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  aria-invalid={!!errors.confirmPassword}
                  aria-describedby={
                    errors.confirmPassword
                      ? "reg-confirm-password-error"
                      : undefined
                  }
                  {...register("confirmPassword")}
                  className={cn(
                    "w-full h-12 pl-10 pr-12 rounded-full bg-white border text-sm text-[#122B1D] placeholder:text-[#7D8C83] focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20] transition-colors",
                    errors.confirmPassword
                      ? "border-red-500"
                      : "border-[#DCE5DF]"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-[#6B7C72] hover:text-[#122B1D] transition-colors cursor-pointer"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p
                  id="reg-confirm-password-error"
                  className="text-xs text-red-600 mt-1 px-2 font-medium"
                >
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {/* Honeypot anti-bot field */}
            <input
              type="text"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="sr-only"
            />

            <TurnstileWidget
              onTokenChange={setTurnstileToken}
              resetKey={turnstileResetKey}
              className="pt-1 flex justify-center"
            />

            {/* Primary CTA */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#1B5E20] hover:bg-[#144718] active:scale-[0.99] text-white font-semibold text-[15px] py-4 mt-5 flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="text-[11px] text-center text-[#526358] leading-relaxed pt-0.5">
              By creating an account, you agree to our{" "}
              <Link
                href="/terms"
                className="text-[#1B5E20] font-medium underline underline-offset-2 hover:text-[#144718]"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="text-[#1B5E20] font-medium underline underline-offset-2 hover:text-[#144718]"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </form>

          {/* Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5ECE7]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[11px] font-medium uppercase tracking-wider text-[#6B7C72]">
                Or sign up with
              </span>
            </div>
          </div>

          <GoogleSignInButton
            role={selectedRole}
            className="rounded-full bg-white border border-[#DCE5DF] hover:bg-gray-50 text-[#122B1D] font-medium py-3.5 shadow-none"
          />

          {/* Footer Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-[#526358]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#1B5E20] hover:underline underline-offset-4"
              >
                Log In →
              </Link>
            </p>
          </div>
        </motion.main>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-white flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#1B5E20]" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
