"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Scale, Sparkles, ShieldAlert } from "lucide-react";

import { CartPanel } from "@/components/pos/cart-panel";
import { CashReconciliationDialog } from "@/components/pos/cash-reconciliation-dialog";
import { CheckoutDialog } from "@/components/pos/checkout-dialog";
import { ManagerPinDialog } from "@/components/pos/manager-pin-dialog";
import { MobileCartBar } from "@/components/pos/mobile-cart-bar";
import { MobileCartSheet } from "@/components/pos/mobile-cart-sheet";
import { ProductGrid } from "@/components/pos/product-grid";
import { ReceiptDialog } from "@/components/pos/receipt-dialog";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { SyncStatusBar } from "@/components/pos/sync-status-bar";
import { TransactionHistory } from "@/components/pos/transaction-history";
import { VoidRefundDialog } from "@/components/pos/void-refund-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import { requestBackgroundSync } from "@/lib/pwa/background-sync";
import { newOfflineGuid, todayKey } from "@/lib/pos/dexie/db";
import {
  enqueueTransaction,
  updateLocalTransactionStatus,
} from "@/lib/pos/dexie/repository";
import {
  useCatalogCategories,
  useCatalogProducts,
  useDayTransactions,
  useOfflineSync,
} from "@/lib/pos/hooks";
import {
  MANUAL_DISCOUNT_LIMIT,
  PB1_TAX_RATE,
  computeCartTotals,
  toCartLine,
  toPaymentMethod,
  toTransactionItems,
} from "@/lib/pos/pricing";
import { evaluatePromos } from "@/lib/pos/promo";
import type { ReceiptMeta } from "@/lib/pos/receipt";
import type {
  CartLine,
  LocalTransaction,
  ManagerAuthorization,
  PaymentSplit,
  PosBarber,
  PosProduct,
} from "@/lib/pos/types";
import type { DataSource } from "@/lib/types/workspace";
import { formatRupiah } from "@/lib/utils";

interface PosTerminalProps {
  branchId: string;
  branchName: string;
  branchAddress: string;
  branchPhone: string;
  cashierId: string;
  cashierName: string;
  mode: DataSource;
  barbers: PosBarber[];
}

interface VoidRefundTarget {
  transaction: LocalTransaction;
  action: "VOID" | "REFUND";
}

/** Cash portion of a sale — used for the drawer expectation. */
function cashPortion(transaction: LocalTransaction): number {
  return transaction.payments
    .filter((payment) => payment.method === "CASH")
    .reduce((sum, payment) => sum + payment.amount, 0);
}

/**
 * Offline-first Fast Cashier: catalogue and sales live in IndexedDB, so a
 * checkout never depends on the network. Fraud controls (void, refund, manual
 * discount above the limit) are the only actions that require connectivity.
 */
export function PosTerminal({
  branchId,
  branchName,
  branchAddress,
  branchPhone,
  cashierId,
  cashierName,
  mode,
  barbers,
}: PosTerminalProps) {
  const allProducts = useCatalogProducts();
  const categories = useCatalogCategories();
  const dayTransactions = useDayTransactions(branchId);
  const { isOnline, pendingCount, isSyncing, catalogSize, lastMessage, syncNow } =
    useOfflineSync({ branchId });
  const { user, actionPermissionMatrix } = useWorkspace();

  // Action-level permission checks
  const canVoid = hasActionPermission(user.role, "pos_void", actionPermissionMatrix);
  const canRefund = hasActionPermission(user.role, "pos_refund", actionPermissionMatrix);
  const canDiscountOverride = hasActionPermission(user.role, "pos_discount_override", actionPermissionMatrix);
  const canCashDrawer = hasActionPermission(user.role, "pos_cash_drawer", actionPermissionMatrix);

  const [activeCategory, setActiveCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<CartLine[]>([]);
  const [defaultBarberId, setDefaultBarberId] = useState("");
  const [activePromoCode, setActivePromoCode] = useState<string | null>(null);
  const [manualDiscountPercent, setManualDiscountPercent] = useState(0);
  const [taxEnabled, setTaxEnabled] = useState(true);
  const [discountAuthorization, setDiscountAuthorization] =
    useState<ManagerAuthorization | null>(null);
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptTransaction, setReceiptTransaction] =
    useState<LocalTransaction | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptVariant, setReceiptVariant] = useState<"sale" | "reprint">("sale");
  const [reconciliationOpen, setReconciliationOpen] = useState(false);
  const [voidRefundTarget, setVoidRefundTarget] = useState<VoidRefundTarget | null>(
    null,
  );
  const [flash, setFlash] = useState<string | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Supervisor PIN modal for critical actions when role doesn't have direct permission
  const [supervisorPinOpen, setSupervisorPinOpen] = useState(false);
  const [supervisorActionId, setSupervisorActionId] = useState("");
  const [supervisorActionLabel, setSupervisorActionLabel] = useState("");
  const [supervisorCallback, setSupervisorCallback] = useState<(() => void) | null>(null);

  function requestSupervisorAuth(actionId: string, actionLabel: string, callback: () => void) {
    setSupervisorActionId(actionId);
    setSupervisorActionLabel(actionLabel);
    setSupervisorCallback(() => callback);
    setSupervisorPinOpen(true);
  }

  const receiptMeta: ReceiptMeta = { branchName, branchAddress, branchPhone };
  const shiftDate = todayKey();

  /** Consumables are internal supplies, not saleable items. */
  const sellableProducts = useMemo(
    () => allProducts.filter((product) => product.type !== "CONSUMABLE"),
    [allProducts],
  );

  const promos = useMemo(() => evaluatePromos(lines), [lines]);
  const activePromo =
    promos.find((promo) => promo.rule.code === activePromoCode) ?? null;

  const totals = useMemo(
    () =>
      computeCartTotals({
        lines,
        promoPercent: activePromo?.rule.percent ?? 0,
        promoCode: activePromo?.rule.code ?? null,
        promoLabel: activePromo?.rule.label ?? null,
        manualDiscountPercent,
        taxEnabled,
      }),
    [activePromo, lines, manualDiscountPercent, taxEnabled],
  );

  const expectedSalesCash = useMemo(
    () =>
      dayTransactions.reduce((sum, transaction) => {
        if (transaction.status === "VOID") return sum;
        const sign = transaction.status === "REFUNDED" ? -1 : 1;
        return sum + sign * cashPortion(transaction);
      }, 0),
    [dayTransactions],
  );

  const needsManagerAuthorization =
    manualDiscountPercent > MANUAL_DISCOUNT_LIMIT * 100 &&
    !discountAuthorization;

  // ── Cart operations ───────────────────────────────────────────────────────

  function addProduct(product: PosProduct) {
    const line = toCartLine(product);

    if (defaultBarberId) {
      const barber = barbers.find((candidate) => candidate.id === defaultBarberId);

      line.barberId = barber?.id ?? null;
      line.barberName = barber?.name ?? null;
    }

    setLines((current) => [...current, line]);
  }

  function updateQuantity(lineId: string, delta: number) {
    setLines((current) =>
      current.flatMap((line) => {
        if (line.lineId !== lineId) return [line];

        const quantity = line.quantity + delta;

        return quantity <= 0 ? [] : [{ ...line, quantity }];
      }),
    );
  }

  function removeLine(lineId: string) {
    setLines((current) => current.filter((line) => line.lineId !== lineId));
  }

  function assignLineBarber(lineId: string, barberId: string) {
    setLines((current) =>
      current.map((line) => {
        if (line.lineId !== lineId) return line;

        const barber = barbers.find((candidate) => candidate.id === barberId);

        return {
          ...line,
          barberId: barber?.id ?? null,
          barberName: barber?.name ?? null,
        };
      }),
    );
  }

  function handleManualDiscountChange(percent: number) {
    setManualDiscountPercent(percent);

    if (percent <= MANUAL_DISCOUNT_LIMIT * 100) {
      setDiscountAuthorization(null);
    }
  }

  function resetSale() {
    setLines([]);
    setManualDiscountPercent(0);
    setDiscountAuthorization(null);
    setActivePromoCode(null);
  }

  // ── Checkout ──────────────────────────────────────────────────────────────

  function handleCheckoutConfirm({
    payments,
    customerName,
    customerPhone,
  }: {
    payments: PaymentSplit[];
    customerName: string;
    customerPhone: string;
  }) {
    const transaction: LocalTransaction = {
      offlineGuid: newOfflineGuid(),
      branchId,
      branchName,
      cashierId,
      cashierName,
      customerName: customerName.trim() || null,
      customerPhone: customerPhone.trim() || null,
      items: toTransactionItems(lines),
      subtotalAmount: totals.subtotal,
      taxAmount: totals.taxAmount,
      discountAmount: totals.discountAmount,
      discountPercent: totals.discountPercent,
      promoCode: activePromo?.rule.code ?? null,
      totalAmount: totals.subtotal,
      finalAmount: totals.total,
      payments,
      paymentMethod: toPaymentMethod(payments),
      status: "COMPLETED",
      synced: 0,
      syncAttempts: 0,
      syncError: null,
      invoiceNumber: null,
      serverId: null,
      approvedByManagerId: discountAuthorization?.managerId ?? null,
      approvedByManagerName: discountAuthorization?.managerName ?? null,
      voidReason: null,
      createdAt: new Date().toISOString(),
    };

    setReceiptTransaction(transaction);
    setReceiptVariant("sale");
    setReceiptOpen(true);
    setCheckoutOpen(false);
    resetSale();

    void (async () => {
      await enqueueTransaction(transaction);
      setFlash("Transaksi tersimpan lokal, mengunggah ke cloud…");
      // Ask the browser to flush the queue even if this tab is closed.
      await requestBackgroundSync();
      await syncNow(false);
    })();
  }

  function handleReprint(transaction: LocalTransaction) {
    setReceiptTransaction(transaction);
    setReceiptVariant("reprint");
    setReceiptOpen(true);
  }

  function handleVoidRefundApplied(result: {
    status: "VOID" | "REFUNDED";
    managerId: string;
    managerName: string;
    message: string;
    synced: boolean;
    reason: string;
  }) {
    const target = voidRefundTarget?.transaction;

    if (target) {
      // Mirror the server decision locally so the history and the drawer math
      // stay correct even before the queue is flushed.
      void updateLocalTransactionStatus(
        target.offlineGuid,
        result.status,
        result.reason,
        { id: result.managerId, name: result.managerName },
      );
    }

    setFlash(result.message);
    setVoidRefundTarget(null);
    void syncNow(false);
  }

  /* Void / Refund handlers extracted to avoid duplication */
  const handleVoid = (t: LocalTransaction) => {
    if (canVoid) {
      setVoidRefundTarget({ transaction: t, action: "VOID" });
    } else {
      requestSupervisorAuth("pos_void", "Void Transaksi", () =>
        setVoidRefundTarget({ transaction: t, action: "VOID" }));
    }
  };

  const handleRefund = (t: LocalTransaction) => {
    if (canRefund) {
      setVoidRefundTarget({ transaction: t, action: "REFUND" });
    } else {
      requestSupervisorAuth("pos_refund", "Refund Transaksi", () =>
        setVoidRefundTarget({ transaction: t, action: "REFUND" }));
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col gap-2.5 p-2.5 sm:gap-3 sm:p-4 lg:p-5">

      {/* ── Flash Message ─────────────────────────────────────────────── */}
      {flash ? (
        <div className="glass-card flex items-center justify-between gap-2 rounded-xl border-cyan-400/30 p-2.5 text-xs sm:p-3 sm:text-sm">
          <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-100">
            <AlertTriangle className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
            {flash}
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={() => setFlash(null)}>
            Tutup
          </Button>
        </div>
      ) : null}

      {/* ═══ MOBILE HEADER (below sm) ═══════════════════════════════════ */}
      <div className="flex flex-wrap items-center gap-1.5 sm:hidden">
        <Badge variant="cyan" className="text-[10px]">
          <Sparkles className="h-2.5 w-2.5" />
          Fast Cashier
        </Badge>
        <Badge variant="glass" className="text-[10px]">
          {dayTransactions.length} txn
        </Badge>
        <Badge variant="glass" className="text-[10px]">
          {formatRupiah(Math.max(0, expectedSalesCash))}
        </Badge>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto h-8 text-[10px] text-slate-700 dark:text-slate-300"
          onClick={() => {
            if (canCashDrawer) {
              setReconciliationOpen(true);
            } else {
              requestSupervisorAuth("pos_cash_drawer", "Rekonsiliasi Kas Harian", () => setReconciliationOpen(true));
            }
          }}
        >
          <Scale className="h-3 w-3" />
          Rekonsiliasi
          {!canCashDrawer && <ShieldAlert className="h-3 w-3 text-amber-500" />}
        </Button>
      </div>

      {/* ═══ DESKTOP HEADER (sm+) ══════════════════════════════════════ */}
      <div className="hidden flex-wrap items-center justify-between gap-3 sm:flex">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="cyan">
            <Sparkles className="h-3 w-3" />
            Fast Cashier
          </Badge>
          <Badge variant="glass">
            {dayTransactions.length} transaksi hari ini
          </Badge>
          <Badge variant="glass">
            Kas tunai {formatRupiah(Math.max(0, expectedSalesCash))}
          </Badge>
        </div>
        <Button
          type="button"
          variant="glass"
          className="text-slate-900 dark:text-white"
          onClick={() => {
            if (canCashDrawer) {
              setReconciliationOpen(true);
            } else {
              requestSupervisorAuth("pos_cash_drawer", "Rekonsiliasi Kas Harian", () => setReconciliationOpen(true));
            }
          }}
          title={canCashDrawer ? undefined : "Membutuhkan otorisasi supervisor"}
        >
          <Scale className="h-4 w-4" />
          Rekonsiliasi Kas
          {!canCashDrawer && <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />}
        </Button>
      </div>

      {/* ═══ MOBILE CONTENT (below sm) ═════════════════════════════════ */}
      <div className="flex flex-1 flex-col gap-2.5 sm:hidden">
        <SyncStatusBar
          isOnline={isOnline}
          pendingCount={pendingCount}
          isSyncing={isSyncing}
          catalogSize={catalogSize}
          lastMessage={lastMessage}
          mode={mode}
          onSyncNow={() => void syncNow(false)}
        />
        <ProductGrid
          products={sellableProducts}
          categories={categories}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          search={search}
          onSearchChange={setSearch}
          onAdd={addProduct}
        />
        <TransactionHistory
          transactions={dayTransactions}
          canVoidOnline={mode === "supabase"}
          isOnline={isOnline}
          canVoid={canVoid}
          canRefund={canRefund}
          onVoid={handleVoid}
          onRefund={handleRefund}
          onReprint={handleReprint}
        />
        <div className="h-20" />
      </div>

      {/* ═══ DESKTOP CONTENT (sm+) ═════════════════════════════════════ */}
      <div className="hidden flex-1 flex-col gap-3 sm:flex">
        <div className="grid flex-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <SyncStatusBar
            isOnline={isOnline}
            pendingCount={pendingCount}
            isSyncing={isSyncing}
            catalogSize={catalogSize}
            lastMessage={lastMessage}
            mode={mode}
            onSyncNow={() => void syncNow(false)}
          />

          <ProductGrid
            products={sellableProducts}
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            search={search}
            onSearchChange={setSearch}
            onAdd={addProduct}
          />

          <TransactionHistory
            transactions={dayTransactions}
            canVoidOnline={mode === "supabase"}
            isOnline={isOnline}
            canVoid={canVoid}
            canRefund={canRefund}
            onVoid={handleVoid}
            onRefund={handleRefund}
            onReprint={handleReprint}
          />
        </div>

        <CartPanel
          lines={lines}
          totals={totals}
          barbers={barbers}
          defaultBarberId={defaultBarberId}
          onDefaultBarberChange={setDefaultBarberId}
          onLineBarberChange={assignLineBarber}
          onIncrement={(lineId) => updateQuantity(lineId, 1)}
          onDecrement={(lineId) => updateQuantity(lineId, -1)}
          onRemove={removeLine}
          promos={promos}
          activePromoCode={activePromo?.rule.code ?? null}
          onPromoChange={setActivePromoCode}
          manualDiscountPercent={manualDiscountPercent}
          onManualDiscountChange={handleManualDiscountChange}
          taxEnabled={taxEnabled}
          onTaxEnabledChange={setTaxEnabled}
          discountAuthorizationName={discountAuthorization?.managerName ?? null}
          onRequestManualDiscount={() => setDiscountDialogOpen(true)}
          canApplyDiscount={canDiscountOverride}
          onClear={resetSale}
          onCheckout={() => setCheckoutOpen(true)}
          isTaxRate={PB1_TAX_RATE}
        />
        </div>
      </div>

      {/* ═══ MOBILE CART BAR & SHEET ═══════════════════════════════════ */}
      <MobileCartBar totals={totals} onTap={() => setMobileCartOpen(true)} />

      <MobileCartSheet
        open={mobileCartOpen}
        onOpenChange={setMobileCartOpen}
        lines={lines}
        totals={totals}
        barbers={barbers}
        defaultBarberId={defaultBarberId}
        onDefaultBarberChange={setDefaultBarberId}
        onLineBarberChange={assignLineBarber}
        onIncrement={(lineId) => updateQuantity(lineId, 1)}
        onDecrement={(lineId) => updateQuantity(lineId, -1)}
        onRemove={removeLine}
        manualDiscountPercent={manualDiscountPercent}
        onManualDiscountChange={handleManualDiscountChange}
        discountAuthorizationName={discountAuthorization?.managerName ?? null}
        onRequestManualDiscount={() => setDiscountDialogOpen(true)}
        onClear={resetSale}
        onCheckout={() => setCheckoutOpen(true)}
      />

      <CheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        totals={totals}
        reference={`${branchName}-${shiftDate}`}
        onConfirm={handleCheckoutConfirm}
      />

      <ReceiptDialog
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        transaction={receiptTransaction}
        meta={receiptMeta}
        variant={receiptVariant}
        onNewSale={() => {
          setReceiptOpen(false);
          setReceiptTransaction(null);
        }}
      />

      <ManagerPinDialog
        open={discountDialogOpen}
        onOpenChange={setDiscountDialogOpen}
        title="Otorisasi Diskon Manual"
        description={`Diskon ${manualDiscountPercent}% melebihi batas ${MANUAL_DISCOUNT_LIMIT * 100}%. Masukkan PIN manager untuk melanjutkan.`}
        action="DISCOUNT_OVERRIDE"
        branchId={branchId}
        context={{
          manual_discount_percent: manualDiscountPercent,
          subtotal: totals.subtotal,
          discount_amount: totals.discountAmount,
        }}
        onAuthorized={setDiscountAuthorization}
      />

      <VoidRefundDialog
        open={voidRefundTarget !== null}
        onOpenChange={(open) => {
          if (!open) setVoidRefundTarget(null);
        }}
        transaction={voidRefundTarget?.transaction ?? null}
        action={voidRefundTarget?.action ?? "VOID"}
        branchId={branchId}
        onApplied={handleVoidRefundApplied}
      />

      <CashReconciliationDialog
        open={reconciliationOpen}
        onOpenChange={setReconciliationOpen}
        branchId={branchId}
        branchName={branchName}
        shiftDate={shiftDate}
        localExpectedSalesCash={expectedSalesCash}
        onSubmitted={setFlash}
      />

      {needsManagerAuthorization ? (
        <p className="text-center text-xs text-amber-700 dark:text-amber-200">
          Diskon manual {manualDiscountPercent}% menunggu otorisasi manager
          sebelum pembayaran dapat diselesaikan.
        </p>
      ) : null}

      <SupervisorPinModal
        open={supervisorPinOpen}
        onOpenChange={setSupervisorPinOpen}
        actionId={supervisorActionId}
        actionLabel={supervisorActionLabel}
        onAuthorized={() => {
          supervisorCallback?.();
          setSupervisorCallback(null);
        }}
      />
    </div>
  );
}
