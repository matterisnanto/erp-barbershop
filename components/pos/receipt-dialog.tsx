"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  CloudOff,
  MessageCircle,
  Printer,
  Usb,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type ReceiptMeta,
  buildReceiptText,
  buildWhatsAppLink,
  buildWhatsAppReceipt,
  printReceiptViaSystemDialog,
  printReceiptViaWebUsb,
  supportsWebUsbPrinting,
} from "@/lib/pos/receipt";
import type { LocalTransaction } from "@/lib/pos/types";
import { formatRupiah } from "@/lib/utils";

interface ReceiptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: LocalTransaction | null;
  meta: ReceiptMeta;
  onNewSale: () => void;
  /** "reprint" reuses the dialog for today's history without changing the sale. */
  variant?: "sale" | "reprint";
}

/** Payment success: print the thermal receipt and/or send the WhatsApp e-receipt. */
export function ReceiptDialog({
  open,
  onOpenChange,
  transaction,
  meta,
  onNewSale,
  variant = "sale",
}: ReceiptDialogProps) {
  const [phone, setPhone] = useState("");
  const [usbSupported, setUsbSupported] = useState(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    setUsbSupported(supportsWebUsbPrinting());
  }, []);

  useEffect(() => {
    setPhone(transaction?.customerPhone ?? "");
    setPrintError(null);
  }, [transaction]);

  if (!transaction) return null;

  const receiptText = buildReceiptText(transaction, meta);
  const reference =
    transaction.invoiceNumber ??
    `REF-LOKAL-${transaction.offlineGuid.slice(0, 8).toUpperCase()}`;

  function handleSystemPrint() {
    setPrintError(null);

    try {
      printReceiptViaSystemDialog(receiptText);
    } catch (error) {
      setPrintError(
        error instanceof Error ? error.message : "Gagal membuka dialog cetak.",
      );
    }
  }

  async function handleUsbPrint() {
    setPrintError(null);
    setIsPrinting(true);

    try {
      await printReceiptViaWebUsb(receiptText);
    } catch (error) {
      setPrintError(
        error instanceof Error
          ? error.message
          : "Gagal mengirim data ke printer USB.",
      );
    } finally {
      setIsPrinting(false);
    }
  }

  function handleWhatsApp() {
    const link = buildWhatsAppLink(
      phone,
      buildWhatsAppReceipt(transaction as LocalTransaction, meta),
    );

    window.open(link, "_blank", "noopener,noreferrer");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="items-center text-center">
          <motion.span
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="grid h-16 w-16 place-items-center rounded-2xl border border-emerald-400/30 bg-emerald-400/15"
          >
            <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-300" />
          </motion.span>
          <DialogTitle className="text-xl">
            {variant === "reprint" ? "Struk Transaksi" : "Pembayaran Berhasil"}
          </DialogTitle>
          <DialogDescription>
            {formatRupiah(transaction.finalAmount)} · {reference}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap justify-center gap-2">
          <Badge variant="glass">
            <BadgeCheck className="h-3 w-3" />
            {transaction.paymentMethod}
          </Badge>
          {transaction.synced === 1 ? (
            <Badge variant="success">Tersinkron ke Supabase</Badge>
          ) : (
            <Badge variant="warning">
              <CloudOff className="h-3 w-3" />
              Tersimpan lokal
            </Badge>
          )}
          <Badge variant="cyan">
            Komisi {formatRupiah(
              transaction.items.reduce((sum, item) => sum + item.commissionAmount, 0),
            )}
          </Badge>
        </div>

        <div className="glass-card space-y-1.5 p-4 text-sm">
          {transaction.items.map((item, index) => (
            <div key={`${item.productId}-${index}`} className="flex justify-between gap-3">
              <span className="truncate text-slate-700 dark:text-slate-300">
                {item.quantity}× {item.name}
                {item.barberName ? (
                  <span className="text-slate-500 dark:text-slate-500">
                    {" "}
                    · {item.barberName}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 font-medium text-slate-900 dark:text-white">
                {formatRupiah(item.price * item.quantity)}
              </span>
            </div>
          ))}

          <div className="mt-2 space-y-1 border-t border-white/20 pt-2 text-xs dark:border-white/10">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Subtotal</span>
              <span>{formatRupiah(transaction.subtotalAmount)}</span>
            </div>
            {transaction.discountAmount > 0 ? (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-300">
                <span>Diskon</span>
                <span>-{formatRupiah(transaction.discountAmount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">PB1</span>
              <span>{formatRupiah(transaction.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-slate-900 dark:text-white">
              <span>Total</span>
              <span>{formatRupiah(transaction.finalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Button type="button" variant="glass" onClick={handleSystemPrint}
            className="text-slate-900 dark:text-white">
            <Printer className="h-4 w-4" />
            Cetak Struk
          </Button>
          <Button
            type="button"
            variant="glass"
            onClick={handleUsbPrint}
            disabled={!usbSupported || isPrinting}
            title={
              usbSupported
                ? "Kirim ESC/POS via WebUSB"
                : "Browser ini tidak mendukung WebUSB"
            }
            className="text-slate-900 dark:text-white"
          >
            <Usb className="h-4 w-4" />
            Printer USB / Bluetooth
          </Button>
        </div>

        <p className="text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-500">
          Printer thermal 58/80mm: gunakan tombol Cetak Struk dengan driver
          bawaan OS (USB, Bluetooth, maupun jaringan).
        </p>

        <div className="space-y-2 border-t border-white/20 pt-4 dark:border-white/10">
          <Label htmlFor="receipt-phone">Kirim E-Receipt via WhatsApp</Label>
          <div className="flex gap-2">
            <Input
              id="receipt-phone"
              inputMode="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0812xxxxxxx"
            />
            <Button type="button" onClick={handleWhatsApp} disabled={phone.trim().length < 8}>
              <MessageCircle className="h-4 w-4" />
              Kirim
            </Button>
          </div>
        </div>

        {printError ? (
          <p className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-700 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {printError}
          </p>
        ) : null}

        <DialogFooter>
          {variant === "reprint" ? (
            <Button type="button" size="lg" onClick={() => onOpenChange(false)}>
              Tutup
            </Button>
          ) : (
            <Button type="button" size="lg" onClick={onNewSale}>
              Transaksi Baru
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
