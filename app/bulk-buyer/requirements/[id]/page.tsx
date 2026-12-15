"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle, MapPin, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import StarRating from "@/components/shared/StarRating";
import EmptyState from "@/components/shared/EmptyState";
import ErrorState from "@/components/shared/ErrorState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface NormalizedMatch {
  farmerId: string;
  farmName: string;
  address: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
  matchScore: number;
  status?: string;
  explanation: string[];
}

interface BulkOfferItem {
  id: string;
  farmerId: string;
  farmName: string | null;
  address: string | null;
  verified: boolean | null;
  rating: string | number | null;
  offeredPrice: string | number;
  offeredQuantity: number;
  notes?: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";
}

interface RequirementDetail {
  id: string;
  productName: string;
  quantity: number;
  unit: string;
  maxPrice: number | string;
  status: string;
}

export default function RequirementDetailPage() {
  const params = useParams();
  const router = useRouter();
  const reqId = typeof params?.id === "string" ? params.id : "";

  const [req, setReq] = useState<RequirementDetail | null>(null);
  const [matches, setMatches] = useState<NormalizedMatch[]>([]);
  const [offers, setOffers] = useState<BulkOfferItem[]>([]);
  const [contactedIds, setContactedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadDetail() {
    if (!reqId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bulk-requests/${encodeURIComponent(reqId)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Unable to load requirement details.");
        return;
      }
      const data = await res.json();
      setReq(data.request || null);
      setOffers(Array.isArray(data.offers) ? data.offers : []);

      const rawMatches = Array.isArray(data.matches) ? data.matches : [];
      const normalized: NormalizedMatch[] = rawMatches.map((m: Record<string, unknown>) => {
        if (m.farmer && typeof m.farmer === "object") {
          const farmer = m.farmer as Record<string, unknown>;
          const result = (m.result as Record<string, unknown>) || {};
          return {
            farmerId: String(farmer.id || ""),
            farmName: String(farmer.farmName || "Local Farm"),
            address: String(farmer.address || ""),
            rating: Number(farmer.rating || 0),
            reviewCount: Number(farmer.reviewCount || 0),
            verified: Boolean(farmer.verified),
            matchScore: Number(result.matchScore || 0),
            explanation: Array.isArray(result.explanation)
              ? (result.explanation as string[])
              : [],
          };
        }
        return {
          farmerId: String(m.farmerId || ""),
          farmName: String(m.farmName || "Local Farm"),
          address: String(m.address || ""),
          rating: Number(m.rating || 0),
          reviewCount: Number(m.reviewCount || 0),
          verified: Boolean(m.verified),
          matchScore: Number(m.matchScore || 0),
          status: m.status ? String(m.status) : undefined,
          explanation: [],
        };
      });
      setMatches(normalized);
      setContactedIds(
        normalized.filter((m) => m.status === "ACCEPTED").map((m) => m.farmerId)
      );
    } catch {
      setError("Network error while loading requirement.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reqId]);

  async function handleRequestQuote(match: NormalizedMatch) {
    setBusyId(match.farmerId);
    try {
      const res = await fetch(`/api/bulk-requests/${encodeURIComponent(reqId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REQUEST_QUOTE", farmerId: match.farmerId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Unable to send quote request.");
        return;
      }
      setContactedIds((prev) =>
        prev.includes(match.farmerId) ? prev : [...prev, match.farmerId]
      );
      toast.success(`Quote request sent to ${match.farmName}.`);
    } catch {
      toast.error("Network error sending quote request.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleOfferDecision(offerId: string, action: "ACCEPT_OFFER" | "REJECT_OFFER") {
    setBusyId(offerId);
    try {
      const res = await fetch(`/api/bulk-requests/${encodeURIComponent(reqId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, offerId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Failed to update offer.");
        return;
      }
      toast.success(
        action === "ACCEPT_OFFER"
          ? "Offer accepted! Farmer has been notified."
          : "Offer declined."
      );
      await loadDetail();
    } catch {
      toast.error("Network error updating offer.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancelRequirement() {
    setBusyId("cancel");
    try {
      const res = await fetch(`/api/bulk-requests/${encodeURIComponent(reqId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CANCEL" }),
      });
      if (!res.ok) {
        toast.error("Unable to cancel requirement.");
        return;
      }
      toast.success("Requirement cancelled");
      router.push("/bulk-buyer/requirements");
    } catch {
      toast.error("Network error cancelling requirement.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <PageLoader />;
  if (error) {
    return (
      <div className="p-4 md:p-8 max-w-3xl mx-auto">
        <ErrorState description={error} onRetry={loadDetail} />
      </div>
    );
  }
  if (!req) {
    return (
      <div className="p-4 md:p-8 max-w-3xl mx-auto">
        <EmptyState
          title="Requirement Not Found"
          description="This bulk requirement could not be found."
          action={{ label: "Back to Requirements", href: "/bulk-buyer/requirements" }}
        />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <div className="flex items-center justify-between gap-3 mb-4">
          <Link
            href="/bulk-buyer/requirements"
            className="inline-flex items-center gap-1.5 text-sm text-brand-muted hover:text-brand-green"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back
          </Link>
          {req.status === "OPEN" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busyId === "cancel"}
              onClick={handleCancelRequirement}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              Cancel Requirement
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl font-bold text-brand-text">{req.productName}</h1>
          <Badge variant={req.status === "MATCHED" ? "verified" : "default"}>
            {req.status}
          </Badge>
        </div>
        <p className="text-brand-muted text-sm mt-1">
          {req.quantity} {req.unit} · Max {formatCurrency(Number(req.maxPrice))}/{req.unit}
        </p>
      </div>

      {/* Incoming Farmer Bids */}
      <section>
        <h2 className="font-semibold text-brand-text mb-3">
          Farmer Bids &amp; Quotes ({offers.length})
        </h2>
        {offers.length === 0 ? (
          <Card className="bg-white border-brand-border/70">
            <CardContent className="p-5 text-sm text-brand-muted">
              No farmer bids submitted yet. Use &ldquo;Request Quote&rdquo; on matched farms below to invite offers.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {offers.map((offer) => (
              <Card key={offer.id} className="border-brand-border bg-white">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-brand-dark">{offer.farmName || "Local Farm"}</p>
                        {offer.verified && (
                          <Badge variant="verified" className="text-[10px]">
                            Verified
                          </Badge>
                        )}
                        <Badge
                          variant={
                            offer.status === "ACCEPTED"
                              ? "verified"
                              : offer.status === "REJECTED"
                              ? "error"
                              : "secondary"
                          }
                        >
                          {offer.status}
                        </Badge>
                      </div>
                      <p className="text-sm font-semibold text-brand-green mt-1">
                        {formatCurrency(Number(offer.offeredPrice))}/{req.unit} · {offer.offeredQuantity} {req.unit}
                      </p>
                      {offer.notes && (
                        <p className="text-xs text-brand-muted mt-1">{offer.notes}</p>
                      )}
                    </div>

                    {offer.status === "PENDING" && (
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId === offer.id}
                          onClick={() => handleOfferDecision(offer.id, "ACCEPT_OFFER")}
                        >
                          Accept Bid
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === offer.id}
                          onClick={() => handleOfferDecision(offer.id, "REJECT_OFFER")}
                          className="text-red-600 border-red-200 hover:bg-red-50 gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Decline
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Algorithmic Matches */}
      <section>
        <h2 className="font-semibold text-brand-text mb-4">
          Matching Farmers ({matches.length})
        </h2>

        {matches.length === 0 ? (
          <EmptyState
            title="No matches yet"
            description="Check the Matches directory to browse verified farmers."
            action={{ label: "Find Farmers", href: "/bulk-buyer/matches" }}
          />
        ) : (
          <div className="space-y-3">
            {matches.map((match) => {
              const color =
                match.matchScore >= 80
                  ? "text-brand-green"
                  : match.matchScore >= 60
                  ? "text-amber-600"
                  : "text-brand-muted";
              const contacted = contactedIds.includes(match.farmerId);

              return (
                <Card key={match.farmerId} className="hover:border-brand-green/50 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <p className="font-semibold text-brand-text">{match.farmName}</p>
                          {match.verified && (
                            <Badge variant="verified">
                              <CheckCircle className="w-3 h-3" aria-hidden="true" />
                              Verified
                            </Badge>
                          )}
                        </div>
                        <StarRating rating={match.rating} showValue reviewCount={match.reviewCount} />
                        <p className="text-xs text-brand-muted flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3" aria-hidden="true" />
                          {match.address.split(",")[0]}
                        </p>
                        {match.explanation.length > 0 && (
                          <div className="mt-2 space-y-0.5">
                            {match.explanation.slice(0, 2).map((exp, i) => (
                              <p key={i} className="text-xs text-brand-muted flex items-start gap-1">
                                <span className="text-brand-green flex-shrink-0" aria-hidden="true">✓</span>
                                {exp}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={`text-3xl font-black ${color}`}>{Math.round(match.matchScore)}%</p>
                        <p className="text-xs text-brand-muted">Match Score</p>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        disabled={contacted || busyId === match.farmerId}
                        onClick={() => handleRequestQuote(match)}
                      >
                        {contacted ? "Quote Requested" : "Request Quote"}
                      </Button>
                      <Link
                        href={`/buyer/farmers/${match.farmerId}`}
                        className={buttonVariants({ size: "sm", variant: "outline" })}
                      >
                        View Farm
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
