"use client";

import { motion } from "framer-motion";
import { Store, MapPin, Clock, Phone, Shield, CircleDot } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { branches } from "@/lib/mock-data";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

const managerMap: Record<string, string> = {
  "br-sudirman": "Andi Wijaya",
  "br-kemang": "Rina Marlina",
  "br-dago": "Budi Santoso",
  "br-seminyak": "Ketut Darma",
};

export function BranchesPageClient() {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={up} className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          <Store className="h-5 w-5 text-cyan-500" /> Cabang &amp; Outlet
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Daftar seluruh cabang BarberX, status aktif, jam operasional, dan GPS geofencing.</p>
      </motion.div>
      <motion.div variants={up} className="grid gap-4 sm:grid-cols-2">
        {branches.map((br) => (
          <Card key={br.id} className="glass-card group overflow-hidden">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-base font-semibold text-slate-900 dark:text-white">{br.name}</p>
                  <p className="flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" />{br.city}</p>
                </div>
                <Badge variant={br.isOpen ? "success" : "glass"} className="shrink-0">
                  <CircleDot className="mr-1 h-2.5 w-2.5" />{br.isOpen ? "Buka" : "Tutup"}
                </Badge>
              </div>
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <p className="leading-relaxed">{br.address}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{br.phone}</span>
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{br.openHours}</span>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Shield className="h-3 w-3" />Manager: <span className="font-medium text-slate-700 dark:text-slate-300">{managerMap[br.id] ?? "—"}</span>
                </span>
                <div className="text-right">
                  <p className="text-[10px] text-slate-500">Geofence Radius</p>
                  <p className="text-xs font-bold tabular-nums text-cyan-600 dark:text-cyan-400">{br.radiusMeters}m</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </motion.div>
    </motion.div>
  );
}