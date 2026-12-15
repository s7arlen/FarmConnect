import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toast";
import { AuthHydrator } from "@/components/auth/AuthHydrator";
import { ServiceWorkerRegistrar } from "@/components/pwa/ServiceWorkerRegistrar";
import { MotionProvider } from "@/components/motion/MotionPrimitives";

export const metadata: Metadata = {
  title: {
    default: "FarmConnect — Know your farmer. Know your food.",
    template: "%s | FarmConnect",
  },
  description:
    "Discover fresh produce from local farmers near you. Connect directly with verified farmers and buy with confidence.",
  manifest: "/manifest.json",
  keywords: [
    "local farm",
    "fresh produce",
    "farmers market",
    "local food",
    "Karnataka",
    "organic",
    "direct farm",
  ],
  openGraph: {
    title: "FarmConnect — Local Farmer Market Platform",
    description:
      "Fresh from local farms. Directly to your community. Discover produce from verified local farmers.",
    type: "website",
    locale: "en_IN",
    siteName: "FarmConnect",
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FarmConnect",
  },
  icons: {
    icon: "/icons/icon-192x192.png",
    shortcut: "/favicon.ico",
    apple: "/icons/icon-192x192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#13331E",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-brand-text">
        <MotionProvider>
          <ServiceWorkerRegistrar />
          <AuthHydrator />
          {children}
          <Toaster
            position="top-right"
            offset={64}
            toastOptions={{
              style: {
                borderRadius: "10px",
                border: "1px solid #E7EDE2",
              },
            }}
          />
        </MotionProvider>
      </body>
    </html>
  );
}
