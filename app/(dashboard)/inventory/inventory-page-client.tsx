"use client";

import { motion } from "framer-motion";
import { Boxes, AlertTriangle, Package, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

interface InvItem {
  sku: string; name: string; category: "RETAIL" | "CONSUMABLE";
  branch: string; stock: number; minStock: number; unit: string; price: number;
}

const ITEMS: InvItem[] = [
  { sku:"PMD-001", name:"Pomade Matte 80gr", category:"RETAIL", branch:"Sudirman", stock:48, minStock:12, unit:"pcs", price:75000 },
  { sku:"PMD-002", name:"Pomade Classic 100gr", category:"RETAIL", branch:"Kemang", stock:8, minStock:12, unit:"pcs", price:85000 },
  { sku:"SHP-001", name:"Shampoo Keratin 500ml", category:"CONSUMABLE", branch:"Sudirman", stock:15, minStock:5, unit:"botol", price:0 },
  { sku:"SLT-001", name:"Silet Feather Hi-Sharp", category:"CONSUMABLE", branch:"Dago", stock:120, minStock:30, unit:"pcs", price:0 },
  { sku:"SPF-001", name:"Hair Spray Strong Hold", category:"RETAIL", branch:"Seminyak", stock:22, minStock:10, unit:"pcs", price:65000 },
  { sku:"SAN-001", name:"Sanitizer Spray 250ml", category:"CONSUMABLE", branch:"Kemang", stock:3, minStock:8, unit:"botol", price:0 },
  { sku:"TOW-001", name:"Handuk Barbershop", category:"CONSUMABLE", branch:"Sudirman", stock:36, minStock:15, unit:"pcs", price:0 },
  { sku:"PLY-001", name:"Clay Pomade Premium", category:"RETAIL", branch:"Dago", stock:5, minStock:10, unit:"pcs", price:95000 },
];

function fmtRp(n: number) { return n === 0 ? "-" : `Rp ${n.toLocaleString("id-ID")}`; }

export function InventoryPageClient() {
  const lowStock = ITEMS.filter((i) => i.stock <= i.minStock).length;
  const retailTotal = ITEMS.filter((i) => i.category === "RETAIL").length;
  const consumableTotal = ITEMS.filter((i) => i.category === "CONSUMABLE").length;
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={up} className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          <Boxes className="h-5 w-5 text-cyan-500" /> Inventory / Stok Barang
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Inventaris real-time produk retail &amp; consumable per cabang.</p>
      </motion.div>

      <motion.div variants={up} className="grid gap-3 sm:grid-cols-3">
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 dark:bg-white/5"><Package className="h-5 w-5 text-slate-400" /></div>
          <div><p className="text-xs text-slate-500">Total SKU</p><p className="text-2xl font-bold text-slate-900 dark:text-white">{ITEMS.length}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/15"><ShoppingCart className="h-5 w-5 text-cyan-500" /></div>
          <div><p className="text-xs text-slate-500">Retail / Consumable</p><p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{retailTotal} / {consumableTotal}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-red-500/15"><AlertTriangle className="h-5 w-5 text-red-500" /></div>
          <div><p className="text-xs text-slate-500">Stok di Bawah Minimum</p><p className="text-2xl font-bold text-red-600 dark:text-red-400">{lowStock}</p></div>
        </CardContent></Card>
      </motion.div>
      <motion.div variants={up}>
        <Card className="glass-card">
          <CardHeader className="pb-3"><CardTitle className="text-base">Daftar Stok</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="pb-2 pr-4">SKU</th><th className="pb-2 pr-4">Nama</th><th className="pb-2 pr-4">Kategori</th><th className="pb-2 pr-4">Cabang</th><th className="pb-2 pr-4 text-right">Stok</th><th className="pb-2 pr-4 text-right">Min</th><th className="pb-2 text-right">Harga Jual</th>
                </tr></thead>
                <tbody>{ITEMS.map((item) => {
                  const isLow = item.stock <= item.minStock;
                  return (
                    <tr key={item.sku} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">{item.sku}</td>
                      <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{item.name}</td>
                      <td className="py-2.5 pr-4"><Badge variant={item.category === "RETAIL" ? "cyan" : "glass"} className="text-[10px]">{item.category}</Badge></td>
                      <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-400">{item.branch}</td>
                      <td className={cn("py-2.5 pr-4 text-right font-bold tabular-nums", isLow ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400")}>{item.stock} {item.unit}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-slate-500">{item.minStock}</td>
                      <td className="py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(item.price)}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}