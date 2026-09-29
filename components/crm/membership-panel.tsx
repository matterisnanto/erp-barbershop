"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { Crown, CreditCard, Scissors, AlertTriangle, CheckCircle2, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MembershipPurchaseDialog } from "@/components/crm/membership-purchase-dialog";
import { DEMO_MEMBERSHIP_PACKAGES, DEMO_SUBSCRIPTIONS } from "@/lib/crm/demo";
import { PERIOD_META, deductMembershipSession } from "@/lib/crm/rules";
import { formatRupiah, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { MembershipSubscription, MembershipPackage } from "@/lib/crm/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };
type Tab = "PACKAGES" | "SUBSCRIPTIONS";

export function MembershipPanel({ onOpenPurchase }: { onOpenPurchase?: () => void }) {
  const [tab, setTab] = useState<Tab>("PACKAGES");
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const openPurchase = onOpenPurchase ?? (() => setPurchaseOpen(true));
  return (
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex gap-2 overflow-x-auto">
          {[{ id: "PACKAGES" as Tab, label: "Paket Membership" }, { id: "SUBSCRIPTIONS" as Tab, label: "Langganan Aktif" }].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cn("shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-all", tab === t.id ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30" : "glass-button text-slate-700 dark:text-slate-300")}>
              {t.label}
            </button>
          ))}
        </div>
        <Button variant="glass" size="sm" onClick={openPurchase} className="shrink-0"><Plus className="h-3 w-3" /> Beli Membership</Button>
      </div>
      {tab === "PACKAGES" && <PackagesView />}
      {tab === "SUBSCRIPTIONS" && <SubscriptionsView />}
      <MembershipPurchaseDialog open={purchaseOpen} onOpenChange={setPurchaseOpen} />
    </motion.div>
  );
}

function PackagesView() {
  return (
    <Card className="glass-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <Crown className="h-4 w-4 text-amber-500" />
          Paket Membership
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4">
          {DEMO_MEMBERSHIP_PACKAGES.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function PackageCard({ pkg }: { pkg: MembershipPackage }) {
  const period = PERIOD_META[pkg.period];
  return (
    <div className={cn("rounded-xl border p-4 transition-all", pkg.isActive ? "border-cyan-400/20 bg-white/5" : "border-white/10 bg-white/5 opacity-50")}>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{pkg.name}</h3>
          <p className="text-[11px] text-slate-500">{period.label}</p>
        </div>
        <Badge variant="cyan" className="text-[10px]">{formatRupiah(pkg.price)}/{period.months > 1 ? `${period.months}bln` : "bln"}</Badge>
      </div>
      <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{pkg.description}</p>
      <div className="mt-3 space-y-1 text-[10px]">
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
          <Scissors className="h-3 w-3 text-cyan-500" />
          {pkg.includedSessions >= 999 ? "Tak terbatas" : `${pkg.includedSessions} sesi pangkas`}
        </div>
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
          <CreditCard className="h-3 w-3 text-emerald-500" />
          Diskon retail {pkg.retailDiscountPercent}%
        </div>
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
          <Crown className="h-3 w-3 text-amber-500" />
          +{pkg.bonusPoints} bonus poin
        </div>
      </div>
    </div>
  );
}

function SubscriptionsView() {
  const active = DEMO_SUBSCRIPTIONS.filter((s) => s.status === "ACTIVE");
  const inactive = DEMO_SUBSCRIPTIONS.filter((s) => s.status !== "ACTIVE");

  return (
    <Card className="glass-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <CreditCard className="h-4 w-4 text-cyan-500" />
          Langganan Aktif
          <Badge variant="success" className="ml-2 text-[10px]">{active.length} aktif</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {active.map((sub) => <SubscriptionRow key={sub.id} sub={sub} />)}
        {inactive.length > 0 && (
          <>
            <div className="pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Tidak Aktif</div>
            {inactive.map((sub) => <SubscriptionRow key={sub.id} sub={sub} />)}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function SubscriptionRow({ sub }: { sub: MembershipSubscription }) {
  const isExpiringSoon = sub.status === "ACTIVE" && new Date(sub.expiryDate).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000;
  const quotaPercent = sub.sessionsUsed + sub.sessionsRemaining > 0 ? Math.round((sub.sessionsUsed / (sub.sessionsUsed + sub.sessionsRemaining)) * 100) : 0;

  const demo = deductMembershipSession({ sessionsRemaining: sub.sessionsRemaining, packageName: sub.packageName }, 50_000);

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/20 to-amber-500/20 text-[10px] font-bold text-slate-700 dark:text-white">
          {sub.customerName.split(" ").map((n) => n[0]).join("")}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{sub.customerName}</span>
            <Badge variant={sub.status === "ACTIVE" ? "success" : sub.status === "EXPIRED" ? "danger" : "glass"} className="px-1.5 py-0 text-[10px]">{sub.status}</Badge>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-slate-500">
            <span>{sub.packageName}</span>
            <span>{sub.branchName}</span>
          </div>
        </div>
      </div>
      <div className="mt-2 space-y-1">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-500">Kuota: {sub.sessionsUsed}/{sub.sessionsUsed + sub.sessionsRemaining}</span>
          <span className="text-slate-500">Expired: {formatDate(sub.expiryDate)}</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className={cn("h-full rounded-full transition-all", quotaPercent > 80 ? "bg-red-400" : quotaPercent > 50 ? "bg-amber-400" : "bg-cyan-400")} style={{ width: `${Math.min(quotaPercent, 100)}%` }} />
        </div>
        <div className="flex items-center justify-between text-[10px]">
          {isExpiringSoon && (
            <span className="flex items-center gap-1 text-amber-500"><AlertTriangle className="h-3 w-3" />Segera berakhir</span>
          )}
          {sub.status === "ACTIVE" && demo.newQuotaRemaining !== null && demo.newQuotaRemaining > 0 && (
            <span className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="h-3 w-3" />POS: pangkas gratis tersedia</span>
          )}
          {sub.autoRenew && <span className="text-cyan-500">Auto-renew</span>}
        </div>
      </div>
    </div>
  );
}

