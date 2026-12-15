"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { loginSchema, type LoginInput } from "@/lib/validations";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { cn, sanitizeInternalRedirect } from "@/lib/utils";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { FARM_EASE } from "@/components/motion/MotionPrimitives";

const DEMO_ACCOUNTS = [
  { role: "Buyer", email: "buyer@demo.com" },
  { role: "Farmer", email: "farmer@demo.com" },
  { role: "Bulk", email: "bulk@demo.com" },
] as const;

function BotanicalCornerLeft() {
  return (
    <svg
      viewBox="0 0 120 140"
      fill="none"
      className="pointer-events-none select-none absolute left-0 top-20 w-24 h-28 text-[#1B5E20]/80"
      aria-hidden="true"
    >
      <path
        d="M-6 122C22 108 42 82 58 46"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M16 105C4 92 2 76 12 64C24 72 28 90 16 105Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M12 64C14 80 15 92 16 105"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      <path
        d="M34 86C52 84 68 72 74 56C56 54 40 66 34 86Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M74 56C58 66 46 76 34 86"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      <path
        d="M44 64C34 48 36 32 48 22C56 36 56 52 44 64Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M58 46C72 44 86 34 92 20C76 18 62 30 58 46Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M92 20C78 28 68 37 58 46"
        stroke="currentColor"
        strokeWidth="0.9"
      />
    </svg>
  );
}

function BotanicalCornerRight() {
  return (
    <svg
      viewBox="0 0 140 150"
      fill="none"
      className="pointer-events-none select-none absolute right-0 top-4 w-28 h-32 text-[#1B5E20]/80"
      aria-hidden="true"
    >
      <path
        d="M146 26C116 32 82 52 54 88"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M114 38C104 20 88 12 72 18C80 34 96 42 114 38Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M72 18C88 26 102 33 114 38"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      <path
        d="M96 50C114 58 124 74 120 90C104 82 94 66 96 50Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M120 90C110 74 102 62 96 50"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      <path
        d="M78 62C66 44 50 38 34 44C42 60 60 68 78 62Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M34 44C50 52 64 58 78 62"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      <path
        d="M66 76C82 88 88 106 80 122C66 110 60 92 66 76Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M54 88C40 86 24 92 14 104C28 112 46 106 54 88Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from");
  const setUser = useAuthStore((s) => s.setUser);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  React.useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam) {
      if (errorParam === "oauth_cancelled") {
        setErrorMessage("Google Sign-in was cancelled.");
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
          "Sign-in session timed out. Please click Continue with Google again."
        );
      } else if (errorParam === "account_suspended") {
        setErrorMessage(
          "Your account has been suspended. Please contact support."
        );
      } else if (errorParam.includes("Google OAuth is not configured")) {
        setErrorMessage(errorParam);
      } else {
        setErrorMessage(
          `Sign-in error (${errorParam}). Please try again or use your password.`
        );
      }
    }
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(data: LoginInput) {
    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.email.trim(),
          password: data.password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        const msg =
          result.error ||
          "Incorrect credentials. Please verify your details.";
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      setUser(result.user);
      toast.success(`Welcome back, ${result.user.name}!`);

      const roleRoutes: Record<string, string> = {
        FARMER: "/farmer/dashboard",
        BUYER: "/buyer/dashboard",
        BULK_BUYER: "/bulk-buyer/dashboard",
        ADMIN: "/admin/dashboard",
      };

      const defaultDestination =
        roleRoutes[result.user.role] || "/buyer/dashboard";
      const targetDestination = sanitizeInternalRedirect(
        from,
        defaultDestination
      );

      router.push(targetDestination);
    } catch {
      const errorMsg =
        "Unable to connect to the server. Please check your network.";
      setErrorMessage(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(email: string) {
    setValue("email", email, { shouldValidate: true });
    setValue("password", "Demo@1234", { shouldValidate: true });
    setErrorMessage(null);
  }

  return (
    <div className="min-h-dvh w-full bg-white text-[#122B1D] selection:bg-[#1B5E20] selection:text-white flex flex-col justify-center">
      <div className="relative w-full max-w-[430px] mx-auto min-h-dvh sm:min-h-0 px-6 pt-[max(env(safe-area-inset-top),1.25rem)] pb-[max(env(safe-area-inset-bottom),1.75rem)] sm:py-8 flex flex-col justify-between overflow-x-clip">
        {/* Delicate Botanical Corner Line-Art */}
        <BotanicalCornerLeft />
        <BotanicalCornerRight />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/get-started"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#122B1D] hover:text-[#1B5E20] transition-colors py-1"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </Link>
        </div>

        {/* Centered Brand Lockup + Pill Form */}
        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: FARM_EASE }}
          className="relative z-10 my-auto pt-4 pb-2"
        >
          {/* Centered Brand Header */}
          <div className="flex flex-col items-center text-center mb-7">
            <div className="relative w-[76px] h-[76px] flex flex-col items-center justify-center">
              <Image
                src="/icons/leaf-pin-white.png"
                alt="FarmConnect"
                width={72}
                height={72}
                priority
                className="w-[72px] h-[72px] object-contain mix-blend-multiply"
              />
              <span
                aria-hidden="true"
                className="w-8 h-1.5 rounded-full bg-[#122B1D]/20 blur-[3px] -mt-1.5"
              />
            </div>

            <h1 className="text-3xl font-bold text-[#122B1D] tracking-tight mt-4">
              Welcome back!
            </h1>
            <p className="text-sm text-[#526358] mt-1.5">
              Your local farm marketplace is just a step away.
            </p>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2"
            >
              <span className="leading-none mt-0.5" aria-hidden="true">
                !
              </span>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Pill-Shaped Login Form */}
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="text-sm font-semibold text-[#122B1D] mb-2 block"
              >
                Email address or phone number
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#6B7C72]">
                  <Mail className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <input
                  id="login-email"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your email or phone number"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "login-email-error" : undefined}
                  {...register("email")}
                  className={cn(
                    "w-full rounded-full border bg-white h-[52px] pl-11 pr-5 text-sm text-[#122B1D] placeholder:text-[#6B7C72]/80 focus:border-[#1B5E20] focus:ring-2 focus:ring-[#1B5E20]/15 focus:outline-none transition-colors",
                    errors.email ? "border-red-500" : "border-[#DCE5DF]"
                  )}
                />
              </div>
              {errors.email && (
                <p
                  id="login-email-error"
                  className="text-xs font-medium text-red-600 mt-1.5 pl-3"
                >
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="login-password"
                className="text-sm font-semibold text-[#122B1D] mb-2 block"
              >
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#6B7C72]">
                  <Lock className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={!!errors.password}
                  aria-describedby={
                    errors.password ? "login-password-error" : undefined
                  }
                  {...register("password")}
                  className={cn(
                    "w-full rounded-full border bg-white h-[52px] pl-11 pr-12 text-sm text-[#122B1D] placeholder:text-[#6B7C72]/80 focus:border-[#1B5E20] focus:ring-2 focus:ring-[#1B5E20]/15 focus:outline-none transition-colors",
                    errors.password ? "border-red-500" : "border-[#DCE5DF]"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-[#6B7C72] hover:text-[#122B1D] transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff className="w-[18px] h-[18px]" aria-hidden="true" />
                  ) : (
                    <Eye className="w-[18px] h-[18px]" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p
                  id="login-password-error"
                  className="text-xs font-medium text-red-600 mt-1.5 pl-3"
                >
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="text-right mt-2.5">
              <Link
                href="/forgot-password"
                className="text-sm font-semibold text-[#1B5E20] hover:underline underline-offset-4"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#1B5E20] hover:bg-[#144718] active:scale-[0.985] text-white font-semibold py-4 mt-6 flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-65 disabled:pointer-events-none"
            >
              {loading ? (
                <>
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Logging In...</span>
                </>
              ) : (
                <>
                  <span>Log In</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5ECE7]" />
            </div>
            <div className="relative flex justify-center">
              <span className="text-xs tracking-wider uppercase text-[#6B7C72] bg-white px-3 font-medium">
                OR CONTINUE WITH
              </span>
            </div>
          </div>

          {/* Google Pill Button */}
          <GoogleSignInButton
            returnTo={sanitizeInternalRedirect(from, "") || undefined}
            className="rounded-full border-[#DCE5DF] py-3.5 text-[#122B1D] shadow-none hover:bg-gray-50 hover:border-[#DCE5DF]"
          />

          {/* Minimal Inline Demo Autofill Strip */}
          <div className="mt-6 text-xs text-[#526358] flex items-center justify-center gap-2 flex-wrap">
            <span>Demo:</span>
            {DEMO_ACCOUNTS.map((demo, idx) => (
              <React.Fragment key={demo.role}>
                <button
                  type="button"
                  onClick={() => fillDemo(demo.email)}
                  className="font-semibold text-[#122B1D] hover:text-[#1B5E20] hover:underline underline-offset-2 transition-colors cursor-pointer"
                >
                  {demo.role}
                </button>
                {idx < DEMO_ACCOUNTS.length - 1 && (
                  <span aria-hidden="true">•</span>
                )}
              </React.Fragment>
            ))}
            <span aria-hidden="true">—</span>
            <span className="font-medium text-[#526358]">Demo@1234</span>
          </div>
        </motion.main>

        {/* Bottom Footer */}
        <footer className="relative z-10 border-t border-[#EDF2EE] mt-6 pt-5 text-center text-sm text-[#526358]">
          Don&apos;t have an account?{" "}
          <Link
            href="/get-started/roles"
            className="font-semibold text-[#1B5E20] hover:underline underline-offset-4"
          >
            Create an account &rarr;
          </Link>
        </footer>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-dvh bg-white flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#1B5E20]" />
        </div>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
