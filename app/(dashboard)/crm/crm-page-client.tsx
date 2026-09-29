"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { Contact, Users, Crown, Timer, Sparkles, TrendingUp, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CustomerPanel } from "@/components/crm/customer-panel";
import { MembershipPanel } from "@/components/crm/membership-panel";
import { PromoPanel } from "@/components/crm/promo-panel";
import { CustomerFormDialog } from "@/components/crm/customer-form-dialog";
import { MembershipPurchaseDialog } from "@/components/crm/membership-purchase-dialog";
import { DEMO_CRM_KPIS } from "@/lib/crm/demo";
import { cn } from "@/lib/utils";

const fv: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } } };

type Tab = "CUSTOMERS" | "MEMBERSHIP" | "PROMOS";
const KPI_ICONS = [Users, Crown, Sparkles, TrendingUp];
const KPI_COLORS = ["text-emerald-500", "text-amber-500", "text-cyan-500", "text-purple-500"];

export function CRMPageClient() {
  const [tab, setTab] = useState<Tab>("CUSTOMERS");
  const [formOpen, setFormOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);

  return (
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      {/* Header + Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <Contact className="h-5 w-5 text-cyan-600 dark:text-cyan-300" />
            CRM & Membership Pelanggan
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Database pelanggan, deposit, loyalty points, paket membership, dan Happy Hour promo engine.</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button variant="primary" size="sm" className="flex-1 sm:flex-none justify-center" onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" /> + Pelanggan Baru
          </Button>
          <Button variant="glass" size="sm" className="flex-1 sm:flex-none justify-center" onClick={() => setPurchaseOpen(true)}>
            <Crown className="h-4 w-4 mr-1.5" /> + Paket Membership
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
        {DEMO_CRM_KPIS.map((kpi, i) => {
          const Icon = KPI_ICONS[i] ?? Users;
          const color = KPI_COLORS[i] ?? "text-emerald-500";
          return (
            <Card key={kpi.label} className="glass-card p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">{kpi.label}</span>
                <Icon className={cn("h-3.5 w-3.5", color)} />
              </div>
              <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-white">{kpi.value}</p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <Badge variant={kpi.trend === "up" ? "success" : "danger"} className="px-1.5 py-0 text-[10px]">{kpi.delta}</Badge>
                <span className="text-[10px] text-slate-500">{kpi.hint}</span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Tab Navigation */}
      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:px-0">
        {[
          { id: "CUSTOMERS" as Tab, label: "Pelanggan", icon: Users },
          { id: "MEMBERSHIP" as Tab, label: "Membership", icon: Crown },
          { id: "PROMOS" as Tab, label: "Happy Hour", icon: Timer },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cn("flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all shrink-0", tab === t.id ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30" : "glass-button text-slate-700 dark:text-slate-300")}>
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Panels */}
      {tab === "CUSTOMERS" && <CustomerPanel onOpenAdd={() => setFormOpen(true)} />}
      {tab === "MEMBERSHIP" && <MembershipPanel onOpenPurchase={() => setPurchaseOpen(true)} />}
      {tab === "PROMOS" && <PromoPanel />}

      {/* Global Dialogs */}
      <CustomerFormDialog open={formOpen} onOpenChange={setFormOpen} />
      <MembershipPurchaseDialog open={purchaseOpen} onOpenChange={setPurchaseOpen} />
    </motion.div>
  );
}
