"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BulkBuyingPage from "@/app/buyer/bulk/page";

export default function CreateBulkRequirementPage() {
  return (
    <div>
      <div className="px-4 md:px-8 pt-4 md:pt-6 max-w-4xl mx-auto">
        <Link
          href="/bulk-buyer/requirements"
          className="inline-flex items-center gap-1.5 text-sm text-brand-muted hover:text-brand-green"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Requirements
        </Link>
      </div>
      <BulkBuyingPage />
    </div>
  );
}
