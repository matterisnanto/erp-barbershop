"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { Star, MessageSquare, MessageSquareReply } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ManagerResponseDialog } from "@/components/quality-control/manager-response-dialog";
import { DEMO_REVIEWS } from "@/lib/quality-control/demo";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { StarRating, ServiceReview } from "@/lib/quality-control/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

function Stars({ rating }: { rating: StarRating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} className={cn("h-3 w-3", s <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600")} />
      ))}
    </div>
  );
}

export function ReviewPanel() {
  const [search, setSearch] = useState("");
  const [filterRating, setFilterRating] = useState<StarRating | null>(null);
  const [responseReview, setResponseReview] = useState<ServiceReview | null>(null);

  const reviews = DEMO_REVIEWS.filter((r) => {
    if (filterRating && r.rating !== filterRating) return false;
    if (search) {
      const q = search.toLowerCase();
      return r.customerName.toLowerCase().includes(q) || r.barberName.toLowerCase().includes(q) || r.comment.toLowerCase().includes(q);
    }
    return true;
  });

  const avgRating = DEMO_REVIEWS.length > 0 ? (DEMO_REVIEWS.reduce((s, r) => s + r.rating, 0) / DEMO_REVIEWS.length).toFixed(1) : "0";
  const flaggedCount = DEMO_REVIEWS.filter((r) => r.status === "FLAGGED").length;

  return (
    <>
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
        <Card className="glass-card p-3">
          <span className="text-[11px] font-medium text-slate-500">Rating Rata-rata</span>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">{avgRating} <span className="text-sm">/ 5</span></p>
          <span className="text-[10px] text-slate-500">{DEMO_REVIEWS.length} total ulasan</span>
        </Card>
        <Card className="glass-card p-3">
          <span className="text-[11px] font-medium text-slate-500">Ulasan Flagged</span>
          <p className="mt-1 text-lg font-bold tabular-nums text-red-600 dark:text-red-400">{flaggedCount}</p>
          <span className="text-[10px] text-slate-500">Perlu tindakan</span>
        </Card>
        <Card className="glass-card p-3">
          <span className="text-[11px] font-medium text-slate-500">5-Star Reviews</span>
          <p className="mt-1 text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{DEMO_REVIEWS.filter((r) => r.rating === 5).length}</p>
          <span className="text-[10px] text-slate-500">Sangat memuaskan</span>
        </Card>
      </div>

      <Card className="glass-card">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4 text-cyan-500" />
            Ulasan Pelanggan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Input placeholder="Cari ulasan..." value={search} onChange={(e) => setSearch(e.target.value)} className="glass-input text-sm" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[5, 4, 3, 2, 1].map((r) => (
              <button key={r} onClick={() => setFilterRating(filterRating === (r as StarRating) ? null : r as StarRating)} className={cn("flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all", filterRating === r ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30" : "glass-button text-slate-700 dark:text-slate-300")}>
                <Star className="h-3 w-3" />{r}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {reviews.map((r) => <ReviewCard key={r.id} review={r} onRespond={(rev) => setResponseReview(rev)} />)}
            {reviews.length === 0 && <p className="py-6 text-center text-xs text-slate-500">Tidak ada ulasan ditemukan.</p>}
          </div>
        </CardContent>
      </Card>
    </motion.div>
    <ManagerResponseDialog open={!!responseReview} onOpenChange={(o) => { if (!o) setResponseReview(null); }} review={responseReview} />
    </>
  );
}

function ReviewCard({ review, onRespond }: { review: ServiceReview; onRespond?: (r: ServiceReview) => void }) {
  const isLow = review.rating < 3;
  return (
    <div className={cn("rounded-xl border p-3", isLow ? "border-red-400/20 bg-red-400/5" : "border-white/10 bg-white/5")}>
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">{review.customerName}</span>
            <Badge variant={review.status === "FLAGGED" ? "danger" : review.status === "RESOLVED" ? "success" : "glass"} className="px-1.5 py-0 text-[10px]">{review.status}</Badge>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
            <span>{review.barberName}</span><span>·</span><span>{review.branchName}</span><span>·</span><span>{review.serviceName}</span>
          </div>
        </div>
        <Stars rating={review.rating} />
      </div>
      <p className="mt-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{review.comment}</p>
      <div className="mt-1 text-[10px] text-slate-400">{formatDate(review.submittedAt)}</div>
      {review.managerResponse && (
        <div className="mt-2 rounded-lg bg-cyan-500/5 border border-cyan-400/10 p-2 text-[11px]">
          <span className="font-semibold text-cyan-600 dark:text-cyan-400">Balasan Manager: </span>
          <span className="text-slate-600 dark:text-slate-400">{review.managerResponse}</span>
        </div>
      )}
      {!review.managerResponse && onRespond && (
        <button onClick={() => onRespond(review)} className="mt-2 flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium text-cyan-600 dark:text-cyan-400 transition-colors hover:bg-cyan-500/10">
          <MessageSquareReply className="h-3 w-3" /> Respon Manager
        </button>
      )}
      {isLow && (
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400">
          Rating di bawah 3 — Escalation alert terkirim ke Branch Manager
        </div>
      )}
    </div>
  );
}
