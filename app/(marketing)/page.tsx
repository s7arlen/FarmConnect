import type { Metadata } from "next";
import ShopFirstMarketplaceHome from "@/components/home/ShopFirstMarketplaceHome";

export const metadata: Metadata = {
  title: "FarmConnect — Fresh from local farms. Directly to your community.",
  description:
    "Discover fresh produce from verified local farmers near you. Connect directly, and buy with confidence.",
};

export default function HomePage() {
  return <ShopFirstMarketplaceHome />;
}
