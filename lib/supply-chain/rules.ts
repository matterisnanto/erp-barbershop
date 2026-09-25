import type {
  DraftLine,
  DraftReturnLine,
  InventoryLine,
  PurchaseOrderStatus,
  PurchaseReturnLine,
  ReorderCandidate,
  ReturnReason,
  ReturnStatus,
  TransferStatus,
} from "@/lib/supply-chain/types";

/**
 * Supply chain rules that both the server and the UI need to agree on.
 *
 * Pure and dependency-free on purpose: the same `nextTransferAction()` that
 * labels a button is the one the server action consults, so the button can
 * never offer a step the database would reject.
 */

type BadgeVariant = "glass" | "cyan" | "success" | "warning" | "danger";

interface StatusMeta {
  label: string;
  variant: BadgeVariant;
  description: string;
}

// ── Purchase orders ─────────────────────────────────────────────────────────

export const PO_STATUS_META: Record<PurchaseOrderStatus, StatusMeta> = {
  DRAFT: {
    label: "Draft",
    variant: "glass",
    description: "Belum dikirim ke vendor. Masih dapat diubah.",
  },
  ORDERED: {
    label: "Dipesan",
    variant: "cyan",
    description: "Sudah dikirim ke vendor dan menunggu barang datang.",
  },
  PARTIALLY_RECEIVED: {
    label: "Diterima Sebagian",
    variant: "warning",
    description: "Sebagian barang sudah masuk gudang cabang.",
  },
  RECEIVED: {
    label: "Diterima Penuh",
    variant: "success",
    description: "Seluruh barang sudah masuk dan stok sudah bertambah.",
  },
  CANCELLED: {
    label: "Dibatalkan",
    variant: "danger",
    description: "Purchase Order dibatalkan.",
  },
};

/** The happy path. PARTIALLY_RECEIVED only appears when the delivery is split. */
export const PO_FLOW: PurchaseOrderStatus[] = [
  "DRAFT",
  "ORDERED",
  "RECEIVED",
];

export function canIssuePo(status: PurchaseOrderStatus): boolean {
  return status === "DRAFT";
}

export function canReceivePo(status: PurchaseOrderStatus): boolean {
  return status === "ORDERED" || status === "PARTIALLY_RECEIVED";
}

export function computePoTotal(
  lines: { quantity: number; unitCost: number }[],
): number {
  return Math.round(
    lines.reduce((sum, line) => sum + line.quantity * line.unitCost, 0),
  );
}

// ── Purchase returns (RTV) ──────────────────────────────────────────────────

export const RETURN_STATUS_META: Record<ReturnStatus, StatusMeta> = {
  DRAFT: {
    label: "Draft",
    variant: "glass",
    description: "Belum diajukan.",
  },
  PENDING_APPROVAL: {
    label: "Menunggu Persetujuan",
    variant: "warning",
    description:
      "Menunggu keputusan manager. Persetujuan akan memotong stok dan menerbitkan nota debet.",
  },
  APPROVED: {
    label: "Disetujui",
    variant: "cyan",
    description:
      "Stok sudah dipotong, nota debet terbit, dan jurnal retur sudah diposting.",
  },
  SHIPPED: {
    label: "Dikirim ke Vendor",
    variant: "cyan",
    description: "Barang cacat sudah dikirim kembali ke vendor.",
  },
  COMPLETED: {
    label: "Selesai",
    variant: "success",
    description: "Vendor sudah menyelesaikan penggantian atau pengembalian dana.",
  },
  REJECTED: {
    label: "Ditolak",
    variant: "danger",
    description: "Retur ditolak; tidak ada perubahan stok maupun jurnal.",
  },
};

export const RETURN_FLOW: ReturnStatus[] = [
  "PENDING_APPROVAL",
  "APPROVED",
  "SHIPPED",
  "COMPLETED",
];

export const RETURN_REASON_META: Record<
  ReturnReason,
  { label: string; hint: string }
> = {
  DEFECTIVE: {
    label: "Barang Cacat",
    hint: "Produk tidak berfungsi atau cacat produksi.",
  },
  WRONG_ITEM: {
    label: "Salah Kirim",
    hint: "Vendor mengirim SKU atau varian yang berbeda dari pesanan.",
  },
  EXPIRED: {
    label: "Kedaluwarsa",
    hint: "Mendekati atau melewati tanggal kedaluwarsa.",
  },
  DAMAGED_IN_TRANSIT: {
    label: "Rusak Saat Pengiriman",
    hint: "Kemasan atau isi rusak selama perjalanan.",
  },
};

export function canApproveReturn(status: ReturnStatus): boolean {
  return status === "PENDING_APPROVAL" || status === "DRAFT";
}

export function canRejectReturn(status: ReturnStatus): boolean {
  return status === "PENDING_APPROVAL" || status === "DRAFT";
}

export function computeReturnTotal(
  lines: DraftReturnLine[] | PurchaseReturnLine[],
): number {
  return Math.round(
    lines.reduce(
      (sum, line) =>
        sum + line.quantity * ("unitCost" in line ? line.unitCost : 0),
      0,
    ),
  );
}

// ── Stock transfers ─────────────────────────────────────────────────────────

export const TRANSFER_STATUS_META: Record<TransferStatus, StatusMeta> = {
  PENDING: {
    label: "Menunggu Persetujuan",
    variant: "warning",
    description: "Diajukan oleh cabang asal, menunggu persetujuan manager.",
  },
  APPROVED: {
    label: "Disetujui",
    variant: "cyan",
    description: "Disetujui; barang siap dikirim dari cabang asal.",
  },
  SHIPPED: {
    label: "Dikirim",
    variant: "cyan",
    description:
      "Barang sudah keluar dari cabang asal dan sedang dalam perjalanan.",
  },
  RECEIVED: {
    label: "Diterima",
    variant: "success",
    description: "Cabang tujuan sudah menerima dan stoknya bertambah.",
  },
  REJECTED: {
    label: "Ditolak",
    variant: "danger",
    description: "Transfer ditolak; tidak ada mutasi stok.",
  },
};

export const TRANSFER_FLOW: TransferStatus[] = [
  "PENDING",
  "APPROVED",
  "SHIPPED",
  "RECEIVED",
];

export interface TransferAction {
  /** Status the transfer moves to. */
  next: TransferStatus;
  label: string;
  hint: string;
  /** Reject is the only action that needs a written reason. */
  isRejection: boolean;
}

/** The single next legal step, or `null` at the end of the pipeline. */
export function nextTransferAction(
  status: TransferStatus,
): TransferAction | null {
  switch (status) {
    case "PENDING":
      return {
        next: "APPROVED",
        label: "Setujui",
        hint: "Menyetujui permintaan transfer dari cabang asal.",
        isRejection: false,
      };
    case "APPROVED":
      return {
        next: "SHIPPED",
        label: "Kirim Barang",
        hint: "Stok cabang asal akan langsung dipotong saat ditandai dikirim.",
        isRejection: false,
      };
    case "SHIPPED":
      return {
        next: "RECEIVED",
        label: "Terima Barang",
        hint: "Stok cabang tujuan akan langsung bertambah.",
        isRejection: false,
      };
    default:
      return null;
  }
}

/** Only PENDING and APPROVED can be turned down; shipped goods are in transit. */
export function canRejectTransfer(status: TransferStatus): boolean {
  return status === "PENDING" || status === "APPROVED";
}

/** Position of a status on the pipeline, or -1 for a terminal off-path state. */
export function flowStepIndex(
  flow: readonly string[],
  status: string,
): number {
  return flow.indexOf(status);
}

// ── Auto-reorder grouping ───────────────────────────────────────────────────

export interface ReorderGroup {
  vendorId: string;
  vendorName: string;
  lines: ReorderCandidate[];
  totalAmount: number;
}

export interface ReorderPlan {
  /** Ready to become one draft PO per supplier. */
  groups: ReorderGroup[];
  /** Below the alert line but with no supplier mapped. */
  unmapped: ReorderCandidate[];
  /** Already covered by an open PO — ordering again would double up. */
  blocked: ReorderCandidate[];
}

/**
 * Splits low-stock lines into what can be ordered now and what cannot.
 *
 * This mirrors `create_auto_reorder_drafts()` so the panel can show the plan
 * *before* the button is pressed, including the reason a line would be skipped.
 * The function is the authority; this is the preview.
 */
export function groupReorderCandidates(
  candidates: ReorderCandidate[],
  unitCostByProduct: Map<string, number>,
): ReorderPlan {
  const groups = new Map<string, ReorderGroup>();
  const unmapped: ReorderCandidate[] = [];
  const blocked: ReorderCandidate[] = [];

  for (const candidate of candidates) {
    if (candidate.hasOpenPo) {
      blocked.push(candidate);
      continue;
    }

    if (!candidate.preferredVendorId) {
      unmapped.push(candidate);
      continue;
    }

    const key = candidate.preferredVendorId;
    const existing = groups.get(key) ?? {
      vendorId: key,
      vendorName: candidate.vendorName ?? "Vendor",
      lines: [],
      totalAmount: 0,
    };

    existing.lines.push(candidate);
    existing.totalAmount +=
      candidate.suggestedQty * (unitCostByProduct.get(candidate.productId) ?? 0);

    groups.set(key, existing);
  }

  return {
    groups: [...groups.values()].map((group) => ({
      ...group,
      totalAmount: Math.round(group.totalAmount),
    })),
    unmapped,
    blocked,
  };
}

/** How urgent a stock level is, for colour and copy. */
export function stockSeverity(
  line: Pick<InventoryLine, "stockQty" | "minStockAlert">,
): "CRITICAL" | "LOW" {
  return line.stockQty <= 0 ? "CRITICAL" : "LOW";
}

export function suggestedReorderQty(
  line: Pick<InventoryLine, "stockQty" | "maxStockTarget">,
): number {
  return Math.max(Math.round(line.maxStockTarget - line.stockQty), 1);
}

/** Turn a set of `DraftLine`s into the JSON payload the RPC expects. */
export function toOrderPayload(lines: DraftLine[]) {
  return lines
    .filter((line) => line.quantity > 0)
    .map((line) => ({
      product_id: line.productId,
      quantity: line.quantity,
      unit_cost: line.unitCost,
    }));
}
