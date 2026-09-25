"use server";

import { getSessionContext } from "@/lib/auth/session";
import { RTV_EVIDENCE_BUCKET } from "@/lib/supply-chain/buckets";
import type {
  AutoReorderResult,
  CreatedAutoPo,
  DraftLine,
  InventoryLine,
  JournalPreview,
  ProductType,
  PurchaseOrder,
  PurchaseOrderStatus,
  PurchaseReturn,
  ReorderCandidate,
  ReorderSkip,
  ReturnablePoLine,
  ReturnReason,
  ReturnStatus,
  StockTransfer,
  StockTransferLine,
  TransferStatus,
  Vendor,
} from "@/lib/supply-chain/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Supply chain server actions.
 *
 * Every stock movement, document number and accounting entry is produced by the
 * database (migration 12). These actions resolve the workspace, call the RPC or
 * flip a status, and hand back a plain result — they never do inventory or
 * ledger arithmetic themselves, because a second implementation of "what does
 * this return cost" is exactly how a books mismatch starts.
 *
 * Mutations are deliberately **online-only and not queued in IndexedDB**,
 * unlike POS sales and attendance. Issuing a debit note number is a
 * once-per-document act: two devices replaying the same approval offline would
 * produce two documents and two journal entries for one physical return.
 * Read paths degrade to an empty, labelled demo result.
 */

const DEMO_READ_MESSAGE =
  "Mode demo: data contoh dipakai karena Supabase belum terhubung.";
const DEMO_WRITE_MESSAGE =
  "Mode demo: perubahan tidak dikirim ke server.";

const SIGNED_URL_TTL_SECONDS = 3600;
const PO_LIMIT = 60;
const RETURN_LIMIT = 60;
const TRANSFER_LIMIT = 60;

interface ActionFailure {
  ok: false;
  message: string;
}

function toNumber(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;

  const parsed = typeof value === "number" ? value : Number.parseFloat(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

function toProductType(value: string | null | undefined): ProductType {
  if (value === "RETAIL" || value === "CONSUMABLE") return value;

  return "SERVICE";
}

// ── Purchasing workspace ────────────────────────────────────────────────────

export interface PurchasingOverview {
  vendors: Vendor[];
  inventory: InventoryLine[];
  purchaseOrders: PurchaseOrder[];
  reorderCandidates: ReorderCandidate[];
}

export type PurchasingOverviewResult =
  | ({ ok: true; isDemo: boolean; message: string } & PurchasingOverview)
  | ActionFailure;

interface VendorRow {
  id: string;
  name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
}

interface InventoryQueryRow {
  product_id: string;
  stock_qty: number | string;
  min_stock_alert: number;
  max_stock_target: number;
  products: {
    name: string;
    sku: string;
    type: string;
    cost_price: number | string;
    is_active: boolean;
  } | null;
}

interface PoItemRow {
  id: string;
  product_id: string;
  quantity: number | string;
  unit_cost: number | string;
  received_qty: number | string;
  products: { name: string; sku: string } | null;
}

interface PurchaseOrderRow {
  id: string;
  po_number: string;
  branch_id: string;
  vendor_id: string;
  status: string;
  is_auto_generated: boolean;
  total_amount: number | string;
  notes: string | null;
  created_at: string;
  vendors: { name: string } | null;
  branches: { name: string } | null;
  purchase_order_items: PoItemRow[] | null;
}

interface ReorderCandidateRow {
  product_id: string;
  product_name: string;
  sku: string;
  product_type: string;
  stock_qty: number | string;
  min_stock_alert: number;
  max_stock_target: number;
  preferred_vendor_id: string | null;
  vendor_name: string | null;
  suggested_qty: number | string;
  has_open_po: boolean;
}

const EMPTY_PURCHASING: PurchasingOverview = {
  vendors: [],
  inventory: [],
  purchaseOrders: [],
  reorderCandidates: [],
};

/** Everything the purchasing screen renders for one branch. */
export async function fetchPurchasingOverviewAction(input: {
  branchId: string;
}): Promise<PurchasingOverviewResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      isDemo: true,
      message: DEMO_READ_MESSAGE,
      ...EMPTY_PURCHASING,
    };
  }

  if (!input.branchId) {
    return {
      ok: true,
      isDemo: false,
      message: "Pilih cabang untuk melihat data purchasing.",
      ...EMPTY_PURCHASING,
    };
  }

  try {
    const supabase = createSupabaseServerClient();

    const [vendorRes, inventoryRes, poRes, candidateRes] = await Promise.all([
      supabase
        .from("vendors")
        .select("id, name, contact_name, phone, email, is_active")
        .eq("is_active", true)
        .order("name")
        .returns<VendorRow[]>(),
      supabase
        .from("branch_inventory")
        .select(
          "product_id, stock_qty, min_stock_alert, max_stock_target, products(name, sku, type, cost_price, is_active)",
        )
        .eq("branch_id", input.branchId)
        .returns<InventoryQueryRow[]>(),
      supabase
        .from("purchase_orders")
        .select(
          "id, po_number, branch_id, vendor_id, status, is_auto_generated, total_amount, notes, created_at, vendors(name), branches(name), purchase_order_items(id, product_id, quantity, unit_cost, received_qty, products(name, sku))",
        )
        .eq("branch_id", input.branchId)
        .order("created_at", { ascending: false })
        .limit(PO_LIMIT)
        .returns<PurchaseOrderRow[]>(),
      supabase.rpc("reorder_candidates", { p_branch_id: input.branchId }),
    ]);

    if (vendorRes.error || inventoryRes.error || poRes.error) {
      return {
        ok: false,
        message:
          vendorRes.error?.message ??
          inventoryRes.error?.message ??
          poRes.error?.message ??
          "Gagal memuat data purchasing.",
      };
    }

    const inventory: InventoryLine[] = (inventoryRes.data ?? [])
      .filter((row) => row.products && row.products.is_active)
      .map((row) => ({
        productId: row.product_id,
        productName: row.products?.name ?? "Produk",
        sku: row.products?.sku ?? "",
        productType: toProductType(row.products?.type),
        stockQty: toNumber(row.stock_qty),
        minStockAlert: row.min_stock_alert,
        maxStockTarget: row.max_stock_target,
        unitCost: toNumber(row.products?.cost_price),
      }))
      .sort((a, b) => a.productName.localeCompare(b.productName));

    const purchaseOrders: PurchaseOrder[] = (poRes.data ?? []).map((row) => ({
      id: row.id,
      poNumber: row.po_number,
      branchId: row.branch_id,
      branchName: row.branches?.name ?? "Cabang",
      vendorId: row.vendor_id,
      vendorName: row.vendors?.name ?? "Vendor",
      status: row.status as PurchaseOrderStatus,
      isAutoGenerated: row.is_auto_generated,
      totalAmount: toNumber(row.total_amount),
      notes: row.notes,
      createdAt: row.created_at,
      lines: (row.purchase_order_items ?? []).map((item) => ({
        id: item.id,
        productId: item.product_id,
        productName: item.products?.name ?? "Produk",
        sku: item.products?.sku ?? "",
        quantity: toNumber(item.quantity),
        unitCost: toNumber(item.unit_cost),
        receivedQty: toNumber(item.received_qty),
      })),
    }));

    // The RPC is the authority on who is below the alert line; it filters out
    // services and reports which lines are already covered by an open PO.
    const reorderCandidates: ReorderCandidate[] = (
      (candidateRes.data ?? []) as ReorderCandidateRow[]
    ).map((row) => ({
      productId: row.product_id,
      productName: row.product_name,
      sku: row.sku,
      productType: toProductType(row.product_type),
      stockQty: toNumber(row.stock_qty),
      minStockAlert: row.min_stock_alert,
      maxStockTarget: row.max_stock_target,
      preferredVendorId: row.preferred_vendor_id,
      vendorName: row.vendor_name,
      suggestedQty: toNumber(row.suggested_qty),
      hasOpenPo: row.has_open_po,
    }));

    return {
      ok: true,
      isDemo: false,
      message: `${purchaseOrders.length} PO · ${reorderCandidates.length} barang di bawah titik pesan ulang.`,
      vendors: (vendorRes.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        contactName: row.contact_name,
        phone: row.phone,
        email: row.email,
        isActive: row.is_active,
      })),
      inventory,
      purchaseOrders,
      reorderCandidates,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal memuat data purchasing.",
    };
  }
}

// ── Auto-reorder ────────────────────────────────────────────────────────────

export type AutoReorderActionResult =
  | ({ ok: true; isDemo: boolean; message: string } & AutoReorderResult)
  | ActionFailure;

/**
 * Sweeps the branch and drafts one PO per supplier for everything below its
 * alert line. Safe to press twice: products already on an open PO are skipped.
 */
export async function generateAutoReorderAction(input: {
  branchId: string;
}): Promise<AutoReorderActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: DEMO_WRITE_MESSAGE };
  }

  if (!input.branchId) {
    return { ok: false, message: "Cabang tidak ditentukan." };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.rpc("generate_auto_reorder_pos", {
      p_branch_id: input.branchId,
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    const payload = (data ?? {}) as {
      created?: CreatedAutoPo[];
      skipped?: ReorderSkip[];
    };

    const created = payload.created ?? [];
    const skipped = payload.skipped ?? [];

    return {
      ok: true,
      isDemo: false,
      created,
      skipped,
      message:
        created.length === 0
          ? skipped.length === 0
            ? "Semua stok di atas titik pesan ulang. Tidak ada PO yang dibuat."
            : `${skipped.length} barang perlu perhatian manual; tidak ada PO yang dapat dibuat otomatis.`
          : `${created.length} draft PO dibuat, ${skipped.length} barang dilewati.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal membuat PO otomatis.",
    };
  }
}

// ── Purchase orders ─────────────────────────────────────────────────────────

export interface CreatePoInput {
  branchId: string;
  vendorId: string;
  notes: string;
  lines: DraftLine[];
}

export type CreatePoResult =
  | {
      ok: true;
      isDemo: boolean;
      purchaseOrderId: string;
      poNumber: string;
      totalAmount: number;
      message: string;
    }
  | ActionFailure;

export async function createPurchaseOrderAction(
  input: CreatePoInput,
): Promise<CreatePoResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: DEMO_WRITE_MESSAGE };
  }

  if (!input.vendorId) {
    return { ok: false, message: "Vendor wajib dipilih." };
  }

  const lines = input.lines.filter((line) => line.quantity > 0);

  if (lines.length === 0) {
    return { ok: false, message: "Tambahkan minimal satu barang dengan jumlah > 0." };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.rpc("create_purchase_order", {
      p_branch_id: input.branchId,
      p_vendor_id: input.vendorId,
      p_notes: input.notes,
      p_lines: lines.map((line) => ({
        product_id: line.productId,
        quantity: line.quantity,
        unit_cost: line.unitCost,
      })),
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    const payload = (data ?? {}) as {
      purchase_order_id?: string;
      po_number?: string;
      total_amount?: number;
    };

    return {
      ok: true,
      isDemo: false,
      purchaseOrderId: payload.purchase_order_id ?? "",
      poNumber: payload.po_number ?? "—",
      totalAmount: toNumber(payload.total_amount),
      message: `Purchase Order ${payload.po_number ?? ""} dibuat sebagai draft.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal membuat Purchase Order.",
    };
  }
}

export type PoTransitionResult =
  | { ok: true; isDemo: boolean; status: PurchaseOrderStatus; message: string }
  | ActionFailure;

/** DRAFT → ORDERED. */
export async function issuePurchaseOrderAction(input: {
  poId: string;
}): Promise<PoTransitionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: DEMO_WRITE_MESSAGE };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.rpc("issue_purchase_order", {
      p_po_id: input.poId,
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    const payload = (data ?? {}) as { po_number?: string };

    return {
      ok: true,
      isDemo: false,
      status: "ORDERED",
      message: `PO ${payload.po_number ?? ""} sudah dikirim ke vendor.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal menerbitkan PO.",
    };
  }
}

export interface ReceiptInput {
  itemId: string;
  quantity: number;
}

export type ReceivePoResult =
  | { ok: true; isDemo: boolean; status: PurchaseOrderStatus; message: string }
  | ActionFailure;

/** Records goods receipt; the RPC also puts the quantities on the shelf. */
export async function receivePurchaseOrderAction(input: {
  poId: string;
  receipts: ReceiptInput[];
}): Promise<ReceivePoResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: DEMO_WRITE_MESSAGE };
  }

  const receipts = input.receipts.filter((line) => line.quantity > 0);

  if (receipts.length === 0) {
    return { ok: false, message: "Isi jumlah barang yang diterima." };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.rpc("receive_purchase_order", {
      p_po_id: input.poId,
      p_receipts: receipts.map((line) => ({
        item_id: line.itemId,
        quantity: line.quantity,
      })),
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    const payload = (data ?? {}) as { po_number?: string; status?: string };
    const status = payload.status as PurchaseOrderStatus;

    return {
      ok: true,
      isDemo: false,
      status,
      message:
        status === "RECEIVED"
          ? `PO ${payload.po_number ?? ""} diterima penuh; stok cabang sudah bertambah.`
          : `PO ${payload.po_number ?? ""} diterima sebagian; sisa pesanan masih terbuka.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal mencatat penerimaan.",
    };
  }
}

// ── Purchase returns (RTV) ──────────────────────────────────────────────────

export interface ReturnsWorkspace {
  returns: PurchaseReturn[];
  receivedOrders: PurchaseOrder[];
}

export type ReturnsWorkspaceResult =
  | ({ ok: true; isDemo: boolean; message: string } & ReturnsWorkspace)
  | ActionFailure;

interface ReturnItemRow {
  product_id: string;
  quantity: number | string;
  unit_cost: number | string;
  total_cost: number | string;
  products: { name: string; sku: string } | null;
}

interface PurchaseReturnRow {
  id: string;
  return_number: string;
  purchase_order_id: string;
  branch_id: string;
  status: string;
  reason: string;
  proof_photo_url: string | null;
  notes: string | null;
  total_refund_amount: number | string;
  debit_note_number: string | null;
  created_at: string;
  vendors: { name: string } | null;
  purchase_orders: { po_number: string } | null;
  purchase_return_items: ReturnItemRow[] | null;
}

/** Batch-signs private evidence paths; a path the viewer may not read is null. */
async function signEvidencePaths(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  paths: string[],
): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((path) => path.length > 0))];

  if (unique.length === 0) return new Map();

  try {
    const { data, error } = await supabase.storage
      .from(RTV_EVIDENCE_BUCKET)
      .createSignedUrls(unique, SIGNED_URL_TTL_SECONDS);

    if (error || !data) return new Map();

    const signed = new Map<string, string>();

    for (const item of data) {
      if (item.path && item.signedUrl) {
        signed.set(item.path, item.signedUrl);
      }
    }

    return signed;
  } catch {
    return new Map();
  }
}

/** Returns plus the received POs an RTV can be raised against. */
export async function fetchReturnsWorkspaceAction(input: {
  branchId: string;
}): Promise<ReturnsWorkspaceResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      isDemo: true,
      message: DEMO_READ_MESSAGE,
      returns: [],
      receivedOrders: [],
    };
  }

  if (!input.branchId) {
    return {
      ok: true,
      isDemo: false,
      message: "Pilih cabang untuk melihat data retur.",
      returns: [],
      receivedOrders: [],
    };
  }

  try {
    const supabase = createSupabaseServerClient();

    const [returnRes, poRes] = await Promise.all([
      supabase
        .from("purchase_returns")
        .select(
          "id, return_number, purchase_order_id, branch_id, status, reason, proof_photo_url, notes, total_refund_amount, debit_note_number, created_at, vendors(name), purchase_orders(po_number), purchase_return_items(product_id, quantity, unit_cost, total_cost, products(name, sku))",
        )
        .eq("branch_id", input.branchId)
        .order("created_at", { ascending: false })
        .limit(RETURN_LIMIT)
        .returns<PurchaseReturnRow[]>(),
      supabase
        .from("purchase_orders")
        .select(
          "id, po_number, branch_id, vendor_id, status, is_auto_generated, total_amount, notes, created_at, vendors(name), branches(name), purchase_order_items(id, product_id, quantity, unit_cost, received_qty, products(name, sku))",
        )
        .eq("branch_id", input.branchId)
        .in("status", ["RECEIVED", "PARTIALLY_RECEIVED"])
        .order("created_at", { ascending: false })
        .limit(PO_LIMIT)
        .returns<PurchaseOrderRow[]>(),
    ]);

    if (returnRes.error || poRes.error) {
      return {
        ok: false,
        message:
          returnRes.error?.message ??
          poRes.error?.message ??
          "Gagal memuat data retur.",
      };
    }

    const signed = await signEvidencePaths(
      supabase,
      (returnRes.data ?? [])
        .map((row) => row.proof_photo_url)
        .filter((path): path is string => Boolean(path)),
    );

    const returns: PurchaseReturn[] = (returnRes.data ?? []).map((row) => {
      const path = row.proof_photo_url;

      return {
        id: row.id,
        returnNumber: row.return_number,
        purchaseOrderId: row.purchase_order_id,
        poNumber: row.purchase_orders?.po_number ?? "—",
        vendorName: row.vendors?.name ?? "Vendor",
        branchId: row.branch_id,
        status: row.status as ReturnStatus,
        reason: row.reason as ReturnReason,
        proofPhotoUrl: path ? (signed.get(path) ?? null) : null,
        notes: row.notes,
        totalRefundAmount: toNumber(row.total_refund_amount),
        debitNoteNumber: row.debit_note_number,
        createdAt: row.created_at,
        lines: (row.purchase_return_items ?? []).map((item) => ({
          productId: item.product_id,
          productName: item.products?.name ?? "Produk",
          sku: item.products?.sku ?? "",
          quantity: toNumber(item.quantity),
          unitCost: toNumber(item.unit_cost),
          totalCost: toNumber(item.total_cost),
        })),
      };
    });

    const receivedOrders: PurchaseOrder[] = (poRes.data ?? []).map((row) => ({
      id: row.id,
      poNumber: row.po_number,
      branchId: row.branch_id,
      branchName: row.branches?.name ?? "Cabang",
      vendorId: row.vendor_id,
      vendorName: row.vendors?.name ?? "Vendor",
      status: row.status as PurchaseOrderStatus,
      isAutoGenerated: row.is_auto_generated,
      totalAmount: toNumber(row.total_amount),
      notes: row.notes,
      createdAt: row.created_at,
      lines: (row.purchase_order_items ?? []).map((item) => ({
        id: item.id,
        productId: item.product_id,
        productName: item.products?.name ?? "Produk",
        sku: item.products?.sku ?? "",
        quantity: toNumber(item.quantity),
        unitCost: toNumber(item.unit_cost),
        receivedQty: toNumber(item.received_qty),
      })),
    }));

    return {
      ok: true,
      isDemo: false,
      message: `${returns.length} retur · ${receivedOrders.length} PO siap diretur.`,
      returns,
      receivedOrders,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal memuat data retur.",
    };
  }
}

export type ReturnableLinesResult =
  | { ok: true; isDemo: boolean; lines: ReturnablePoLine[]; message: string }
  | ActionFailure;

interface ReturnableLineRow {
  item_id: string;
  product_id: string;
  product_name: string;
  sku: string;
  product_type: string;
  unit_cost: number | string;
  received_qty: number | string;
  returned_qty: number | string;
  returnable_qty: number | string;
}

/** Lines of one PO that can still be returned, loaded when a PO is chosen. */
export async function fetchReturnableLinesAction(input: {
  poId: string;
}): Promise<ReturnableLinesResult> {
  if (!isSupabaseConfigured()) {
    return { ok: true, isDemo: true, lines: [], message: DEMO_READ_MESSAGE };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.rpc("returnable_po_lines", {
      p_po_id: input.poId,
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    const lines: ReturnablePoLine[] = ((data ?? []) as ReturnableLineRow[]).map(
      (row) => ({
        itemId: row.item_id,
        productId: row.product_id,
        productName: row.product_name,
        sku: row.sku,
        productType: toProductType(row.product_type),
        unitCost: toNumber(row.unit_cost),
        receivedQty: toNumber(row.received_qty),
        returnedQty: toNumber(row.returned_qty),
        returnableQty: toNumber(row.returnable_qty),
      }),
    );

    return {
      ok: true,
      isDemo: false,
      lines,
      message:
        lines.length === 0
          ? "PO ini belum memiliki barang yang dapat diretur."
          : `${lines.length} baris PO dapat diretur.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal memuat baris retur.",
    };
  }
}

export interface CreateReturnInput {
  branchId: string;
  poId: string;
  reason: ReturnReason;
  notes: string;
  proofPhotoPath: string;
  lines: { itemId: string; quantity: number }[];
}

export type CreateReturnResult =
  | {
      ok: true;
      isDemo: boolean;
      purchaseReturnId: string;
      returnNumber: string;
      totalRefundAmount: number;
      message: string;
    }
  | ActionFailure;

export async function createPurchaseReturnAction(
  input: CreateReturnInput,
): Promise<CreateReturnResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: DEMO_WRITE_MESSAGE };
  }

  if (!input.poId) {
    return { ok: false, message: "Pilih Purchase Order sumber retur." };
  }

  if (!input.proofPhotoPath) {
    return { ok: false, message: "Unggah foto bukti kondisi barang terlebih dahulu." };
  }

  const lines = input.lines.filter((line) => line.quantity > 0);

  if (lines.length === 0) {
    return { ok: false, message: "Isi jumlah barang yang akan diretur." };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.rpc("create_purchase_return", {
      p_branch_id: input.branchId,
      p_po_id: input.poId,
      p_reason: input.reason,
      p_proof_photo_url: input.proofPhotoPath,
      p_notes: input.notes,
      p_lines: lines.map((line) => ({
        item_id: line.itemId,
        quantity: line.quantity,
      })),
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    const payload = (data ?? {}) as {
      purchase_return_id?: string;
      return_number?: string;
      total_refund_amount?: number;
    };

    return {
      ok: true,
      isDemo: false,
      purchaseReturnId: payload.purchase_return_id ?? "",
      returnNumber: payload.return_number ?? "—",
      totalRefundAmount: toNumber(payload.total_refund_amount),
      message: `Retur ${payload.return_number ?? ""} diajukan dan menunggu persetujuan.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal mengajukan retur.",
    };
  }
}

export type ReturnTransitionResult =
  | {
      ok: true;
      isDemo: boolean;
      status: ReturnStatus;
      debitNoteNumber: string | null;
      message: string;
    }
  | ActionFailure;

/**
 * Drives a return's status.
 *
 * Approval is where the real work happens, and none of it is here: the
 * `trg_guard_purchase_return_transition` / `trg_apply_purchase_return_effects`
 * pair recomputes the total, issues the debit note number, cuts stock and posts
 * the journal, all inside the same transaction as this update. The action only
 * asks for the change and reads back the debit note number it produced.
 */
export async function transitionPurchaseReturnAction(input: {
  returnId: string;
  next: "APPROVED" | "REJECTED" | "SHIPPED" | "COMPLETED";
  reviewNote?: string;
}): Promise<ReturnTransitionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: DEMO_WRITE_MESSAGE };
  }

  try {
    const session = await getSessionContext();
    const supabase = createSupabaseServerClient();

    const patch: Record<string, unknown> = { status: input.next };

    if (input.next === "APPROVED") {
      patch.approved_by = session?.user.id ?? null;
    }

    if (input.reviewNote) {
      patch.review_note = input.reviewNote;
    }

    const { data, error } = await supabase
      .from("purchase_returns")
      .update(patch)
      .eq("id", input.returnId)
      .select("status, debit_note_number, total_refund_amount")
      .single<{
        status: string;
        debit_note_number: string | null;
        total_refund_amount: number | string;
      }>();

    if (error) {
      return { ok: false, message: error.message };
    }

    const status = data.status as ReturnStatus;
    const amount = toNumber(data.total_refund_amount);
    const formatted = new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);

    return {
      ok: true,
      isDemo: false,
      status,
      debitNoteNumber: data.debit_note_number,
      message:
        status === "APPROVED"
          ? `Retur disetujui. Nota debet ${data.debit_note_number ?? ""} terbit, stok dipotong, jurnal ${formatted} diposting.`
          : status === "REJECTED"
            ? "Retur ditolak. Tidak ada perubahan stok maupun jurnal."
            : `Status retur diperbarui menjadi ${status}.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal memperbarui status retur.",
    };
  }
}

// ── Stock transfers ─────────────────────────────────────────────────────────

export interface TransfersWorkspace {
  transfers: StockTransfer[];
  inventory: InventoryLine[];
}

export type TransfersWorkspaceResult =
  | ({ ok: true; isDemo: boolean; message: string } & TransfersWorkspace)
  | ActionFailure;

interface TransferItemRow {
  product_id: string;
  quantity: number | string;
  products: { name: string; sku: string } | null;
}

interface StockTransferRow {
  id: string;
  transfer_number: string;
  source_branch_id: string;
  target_branch_id: string;
  status: string;
  notes: string | null;
  created_at: string;
  shipped_at: string | null;
  received_at: string | null;
  stock_transfer_items: TransferItemRow[] | null;
}

export async function fetchTransfersWorkspaceAction(input: {
  branchId: string;
}): Promise<TransfersWorkspaceResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      isDemo: true,
      message: DEMO_READ_MESSAGE,
      transfers: [],
      inventory: [],
    };
  }

  if (!input.branchId) {
    return {
      ok: true,
      isDemo: false,
      message: "Pilih cabang untuk melihat transfer stok.",
      transfers: [],
      inventory: [],
    };
  }

  try {
    const supabase = createSupabaseServerClient();

    const [transferRes, inventoryRes] = await Promise.all([
      supabase
        .from("stock_transfers")
        .select(
          "id, transfer_number, source_branch_id, target_branch_id, status, notes, created_at, shipped_at, received_at, stock_transfer_items(product_id, quantity, products(name, sku))",
        )
        // RLS already limits this to transfers touching a readable branch; the
        // filter keeps the list to this branch's own desk.
        .or(
          `source_branch_id.eq.${input.branchId},target_branch_id.eq.${input.branchId}`,
        )
        .order("created_at", { ascending: false })
        .limit(TRANSFER_LIMIT)
        .returns<StockTransferRow[]>(),
      supabase
        .from("branch_inventory")
        .select(
          "product_id, stock_qty, min_stock_alert, max_stock_target, products(name, sku, type, cost_price, is_active)",
        )
        .eq("branch_id", input.branchId)
        .returns<InventoryQueryRow[]>(),
    ]);

    if (transferRes.error || inventoryRes.error) {
      return {
        ok: false,
        message:
          transferRes.error?.message ??
          inventoryRes.error?.message ??
          "Gagal memuat transfer stok.",
      };
    }

    const transfers: StockTransfer[] = (transferRes.data ?? []).map((row) => {
      const lines: StockTransferLine[] = (row.stock_transfer_items ?? []).map(
        (item) => ({
          productId: item.product_id,
          productName: item.products?.name ?? "Produk",
          sku: item.products?.sku ?? "",
          quantity: toNumber(item.quantity),
        }),
      );

      return {
        id: row.id,
        transferNumber: row.transfer_number,
        sourceBranchId: row.source_branch_id,
        // Branch names are resolved by the client from the workspace branch
        // list, which avoids disambiguating two FKs to `branches` in PostgREST.
        sourceBranchName: "",
        targetBranchId: row.target_branch_id,
        targetBranchName: "",
        status: row.status as TransferStatus,
        notes: row.notes,
        createdAt: row.created_at,
        shippedAt: row.shipped_at,
        receivedAt: row.received_at,
        lines,
      };
    });

    const inventory: InventoryLine[] = (inventoryRes.data ?? [])
      .filter((row) => row.products && row.products.is_active)
      .map((row) => ({
        productId: row.product_id,
        productName: row.products?.name ?? "Produk",
        sku: row.products?.sku ?? "",
        productType: toProductType(row.products?.type),
        stockQty: toNumber(row.stock_qty),
        minStockAlert: row.min_stock_alert,
        maxStockTarget: row.max_stock_target,
        unitCost: toNumber(row.products?.cost_price),
      }))
      .sort((a, b) => a.productName.localeCompare(b.productName));

    return {
      ok: true,
      isDemo: false,
      message: `${transfers.length} transfer antar-cabang.`,
      transfers,
      inventory,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal memuat transfer stok.",
    };
  }
}

export interface CreateTransferInput {
  sourceBranchId: string;
  targetBranchId: string;
  notes: string;
  lines: { productId: string; quantity: number }[];
}

export type CreateTransferResult =
  | {
      ok: true;
      isDemo: boolean;
      transferId: string;
      transferNumber: string;
      message: string;
    }
  | ActionFailure;

export async function createStockTransferAction(
  input: CreateTransferInput,
): Promise<CreateTransferResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: DEMO_WRITE_MESSAGE };
  }

  if (!input.targetBranchId) {
    return { ok: false, message: "Pilih cabang tujuan." };
  }

  if (input.targetBranchId === input.sourceBranchId) {
    return { ok: false, message: "Cabang asal dan tujuan tidak boleh sama." };
  }

  const lines = input.lines.filter((line) => line.quantity > 0);

  if (lines.length === 0) {
    return { ok: false, message: "Tambahkan minimal satu barang untuk ditransfer." };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.rpc("create_stock_transfer", {
      p_source_branch_id: input.sourceBranchId,
      p_target_branch_id: input.targetBranchId,
      p_notes: input.notes,
      p_lines: lines.map((line) => ({
        product_id: line.productId,
        quantity: line.quantity,
      })),
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    const payload = (data ?? {}) as {
      transfer_id?: string;
      transfer_number?: string;
    };

    return {
      ok: true,
      isDemo: false,
      transferId: payload.transfer_id ?? "",
      transferNumber: payload.transfer_number ?? "—",
      message: `Transfer ${payload.transfer_number ?? ""} diajukan dan menunggu persetujuan.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal mengajukan transfer.",
    };
  }
}

export type TransferTransitionResult =
  | {
      ok: true;
      isDemo: boolean;
      status: TransferStatus;
      message: string;
    }
  | ActionFailure;

/**
 * Advances a transfer one step.
 *
 * The stock mutation is not here. `trg_apply_stock_transfer_effects` decrements
 * the source on SHIPPED and increments the target on RECEIVED — which is also
 * what makes "not enough stock" a hard failure at shipping rather than a silent
 * negative balance.
 */
export async function transitionStockTransferAction(input: {
  transferId: string;
  next: TransferStatus;
}): Promise<TransferTransitionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: DEMO_WRITE_MESSAGE };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from("stock_transfers")
      .update({ status: input.next })
      .eq("id", input.transferId)
      .select("transfer_number, status")
      .single<{ transfer_number: string; status: string }>();

    if (error) {
      return { ok: false, message: error.message };
    }

    const status = data.status as TransferStatus;

    const copy: Record<TransferStatus, string> = {
      PENDING: `Transfer ${data.transfer_number} dikembalikan ke antrean.`,
      APPROVED: `Transfer ${data.transfer_number} disetujui. Barang siap dikirim.`,
      SHIPPED: `Transfer ${data.transfer_number} dikirim. Stok cabang asal sudah dipotong.`,
      RECEIVED: `Transfer ${data.transfer_number} diterima. Stok cabang tujuan sudah bertambah.`,
      REJECTED: `Transfer ${data.transfer_number} ditolak. Tidak ada mutasi stok.`,
    };

    return {
      ok: true,
      isDemo: false,
      status,
      message: copy[status],
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal memperbarui transfer.",
    };
  }
}

// ── Accounting preview ──────────────────────────────────────────────────────

/**
 * The journal an approval would post, straight from the database's own view.
 *
 * Returns `null` in demo mode; the screens then fall back to
 * `buildReturnJournalPreview()`, which mirrors the same rule.
 */
export async function fetchReturnJournalAction(input: {
  purchaseReturnId: string;
}): Promise<
  | { ok: true; isDemo: boolean; preview: JournalPreview | null; message: string }
  | ActionFailure
> {
  if (!isSupabaseConfigured()) {
    return { ok: true, isDemo: true, preview: null, message: DEMO_READ_MESSAGE };
  }

  try {
    const supabase = createSupabaseServerClient();

    const { data: header, error: headerError } = await supabase
      .from("purchase_returns")
      .select("return_number, debit_note_number, total_refund_amount")
      .eq("id", input.purchaseReturnId)
      .maybeSingle<{
        return_number: string;
        debit_note_number: string | null;
        total_refund_amount: number | string;
      }>();

    if (headerError) {
      return { ok: false, message: headerError.message };
    }

    if (!header) {
      return { ok: true, isDemo: false, preview: null, message: "Retur tidak ditemukan." };
    }

    const { data: entry } = await supabase
      .from("journal_entries")
      .select("id, description, reference, total_debit, total_credit")
      .eq("source", "PURCHASE_RETURN")
      .eq("reference", header.debit_note_number ?? header.return_number)
      .maybeSingle<{
        id: string;
        description: string;
        reference: string | null;
        total_debit: number | string;
        total_credit: number | string;
      }>();

    if (!entry) {
      return {
        ok: true,
        isDemo: false,
        preview: null,
        message: "Jurnal belum diposting untuk retur ini.",
      };
    }

    const { data: items } = await supabase
      .from("journal_items")
      .select("debit, credit, chart_of_accounts(code, name)")
      .eq("journal_entry_id", entry.id)
      .returns<
        {
          debit: number | string;
          credit: number | string;
          chart_of_accounts: { code: string; name: string } | null;
        }[]
      >();

    const lines = (items ?? []).map((item) => ({
      accountCode: item.chart_of_accounts?.code ?? "—",
      accountName: item.chart_of_accounts?.name ?? "Akun",
      debit: toNumber(item.debit),
      credit: toNumber(item.credit),
    }));

    const totalDebit = lines.reduce((sum, line) => sum + line.debit, 0);
    const totalCredit = lines.reduce((sum, line) => sum + line.credit, 0);

    return {
      ok: true,
      isDemo: false,
      preview: {
        description: entry.description,
        reference: entry.reference,
        source: "PURCHASE_RETURN",
        lines,
        totalDebit,
        totalCredit,
        isBalanced: totalDebit === totalCredit && totalDebit > 0,
      },
      message: "Jurnal retur diambil dari database.",
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal memuat jurnal retur.",
    };
  }
}
