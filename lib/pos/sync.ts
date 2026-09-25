import type { SupabaseClient } from "@supabase/supabase-js";

import {
  getCatalogMeta,
  listPendingTransactions,
  markCatalogSynced,
  markTransactionError,
  markTransactionSynced,
  replaceCatalog,
} from "@/lib/pos/dexie/repository";
import type {
  LocalTransaction,
  PosCategory,
  PosProduct,
  PosProductType,
  SyncOutcome,
} from "@/lib/pos/types";
import { tryCreateSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** Catalogue is refreshed at most this often. */
const CATALOG_TTL_MS = 15 * 60 * 1000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface ProductRow {
  id: string;
  category_id: string | null;
  name: string;
  sku: string;
  type: string;
  cost_price: number | string | null;
  retail_price: number | string | null;
  commission_rate: number | string | null;
  duration_minutes: number | null;
  is_active: boolean | null;
}

interface CategoryRow {
  id: string;
  name: string;
}

interface InventoryRow {
  product_id: string;
  stock_qty: number | string | null;
}

function toNumber(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;

  const parsed = typeof value === "number" ? value : Number.parseFloat(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

function toProductType(value: string): PosProductType {
  if (value === "RETAIL" || value === "CONSUMABLE") return value;

  return "SERVICE";
}

// ── Catalogue ───────────────────────────────────────────────────────────────

export interface CatalogSyncResult {
  skipped: boolean;
  updated: number;
  message: string;
}

/** Pulls products, categories and branch stock into IndexedDB. */
export async function syncCatalog(branchId: string): Promise<CatalogSyncResult> {
  if (!isSupabaseConfigured()) {
    return {
      skipped: true,
      updated: 0,
      message: "Supabase belum dikonfigurasi — memakai katalog demo.",
    };
  }

  const supabase = tryCreateSupabaseBrowserClient();

  if (!supabase) {
    return { skipped: true, updated: 0, message: "Klien Supabase tidak tersedia." };
  }

  try {
    const [categoryRes, productRes, inventoryRes] = await Promise.all([
      supabase.from("product_categories").select("id, name").order("name"),
      supabase
        .from("products")
        .select(
          "id, category_id, name, sku, type, cost_price, retail_price, commission_rate, duration_minutes, is_active",
        )
        .eq("is_active", true)
        .order("name"),
      supabase
        .from("branch_inventory")
        .select("product_id, stock_qty")
        .eq("branch_id", branchId),
    ]);

    if (categoryRes.error || productRes.error) {
      return {
        skipped: true,
        updated: 0,
        message:
          categoryRes.error?.message ??
          productRes.error?.message ??
          "Gagal mengambil katalog.",
      };
    }

    const categories: PosCategory[] = ((categoryRes.data ?? []) as CategoryRow[]).map(
      (row) => ({ id: row.id, name: row.name }),
    );

    const stockByProduct = new Map<string, number>();

    for (const row of (inventoryRes.data ?? []) as InventoryRow[]) {
      stockByProduct.set(row.product_id, toNumber(row.stock_qty));
    }

    const categoryNameById = new Map(
      categories.map((category) => [category.id, category.name]),
    );

    const products: PosProduct[] = ((productRes.data ?? []) as ProductRow[]).map(
      (row) => {
        const type = toProductType(row.type);

        return {
          id: row.id,
          sku: row.sku,
          name: row.name,
          categoryId: row.category_id,
          categoryName: row.category_id
            ? categoryNameById.get(row.category_id) ?? "Lainnya"
            : "Lainnya",
          type,
          costPrice: toNumber(row.cost_price),
          retailPrice: toNumber(row.retail_price),
          commissionRate: toNumber(row.commission_rate),
          durationMinutes: row.duration_minutes ?? 0,
          stockQty: type === "SERVICE" ? null : stockByProduct.get(row.id) ?? 0,
          isActive: row.is_active ?? true,
        };
      },
    );

    if (products.length === 0) {
      return { skipped: true, updated: 0, message: "Katalog Supabase masih kosong." };
    }

    await replaceCatalog(categories, products);
    await markCatalogSynced(branchId);

    return {
      skipped: false,
      updated: products.length,
      message: `${products.length} produk dimuat dari Supabase.`,
    };
  } catch (error) {
    return {
      skipped: true,
      updated: 0,
      message: error instanceof Error ? error.message : "Sinkronisasi katalog gagal.",
    };
  }
}

// ── Transaction queue ───────────────────────────────────────────────────────

let isPushing = false;

async function findServerId(
  supabase: SupabaseClient,
  offlineGuid: string,
): Promise<string | null> {
  const { data } = await supabase
    .from("transactions")
    .select("id")
    .eq("offline_id", offlineGuid)
    .maybeSingle<{ id: string }>();

  return data?.id ?? null;
}

async function resolveInvoiceNumber(
  supabase: SupabaseClient,
  transaction: LocalTransaction,
): Promise<string | null> {
  if (transaction.invoiceNumber) return transaction.invoiceNumber;

  const { data, error } = await supabase.rpc("next_invoice_number", {
    p_branch_id: transaction.branchId,
  });

  if (error) return null;

  return typeof data === "string" ? data : null;
}

async function pushChildRows(
  supabase: SupabaseClient,
  serverId: string,
  transaction: LocalTransaction,
): Promise<void> {
  const { count: itemCount, error: itemCountError } = await supabase
    .from("transaction_items")
    .select("id", { count: "exact", head: true })
    .eq("transaction_id", serverId);

  if (itemCountError) throw new Error(itemCountError.message);

  if (!itemCount) {
    const { error } = await supabase.from("transaction_items").insert(
      transaction.items.map((item) => ({
        transaction_id: serverId,
        product_id: item.productId,
        barber_id: item.barberId,
        price: item.price,
        quantity: item.quantity,
        commission_amount: item.commissionAmount,
      })),
    );

    if (error) throw new Error(error.message);
  }

  const { count: paymentCount, error: paymentCountError } = await supabase
    .from("transaction_payments")
    .select("id", { count: "exact", head: true })
    .eq("transaction_id", serverId);

  if (paymentCountError) throw new Error(paymentCountError.message);

  if (!paymentCount) {
    const { error } = await supabase.from("transaction_payments").insert(
      transaction.payments.map((payment) => ({
        transaction_id: serverId,
        method: payment.method,
        amount: payment.amount,
        reference_no: payment.referenceNo ?? null,
      })),
    );

    if (error) throw new Error(error.message);
  }
}

/**
 * Uploads one queued sale. Idempotent: the transaction row is looked up by
 * `offline_id` first, and child rows are only written when absent, so a retry
 * after a partial failure cannot duplicate a sale.
 */
async function pushTransaction(
  supabase: SupabaseClient,
  transaction: LocalTransaction,
): Promise<void> {
  const demoProduct = transaction.items.find(
    (item) => !UUID_PATTERN.test(item.productId),
  );

  if (demoProduct) {
    throw new Error(
      "Katalog lokal masih memakai data demo. Sinkronkan katalog Supabase sebelum mengunggah transaksi.",
    );
  }

  let serverId = await findServerId(supabase, transaction.offlineGuid);
  let invoiceNumber = transaction.invoiceNumber;

  if (!serverId) {
    invoiceNumber = await resolveInvoiceNumber(supabase, transaction);

    const payload = {
      offline_id: transaction.offlineGuid,
      invoice_number: invoiceNumber,
      branch_id: transaction.branchId,
      cashier_id: transaction.cashierId,
      subtotal_amount: transaction.subtotalAmount,
      tax_amount: transaction.taxAmount,
      total_amount: transaction.totalAmount,
      discount_amount: transaction.discountAmount,
      final_amount: transaction.finalAmount,
      promo_code: transaction.promoCode,
      payment_method: transaction.paymentMethod,
      status: transaction.status,
      void_reason: transaction.voidReason,
      approved_by_manager_id: transaction.approvedByManagerId,
      is_synced_offline: true,
      created_at: transaction.createdAt,
    };

    for (let attempt = 0; attempt < 3 && !serverId; attempt += 1) {
      const { data, error } = await supabase
        .from("transactions")
        .insert(payload)
        .select("id")
        .single<{ id: string }>();

      if (!error && data?.id) {
        serverId = data.id;
        break;
      }

      if (error?.code === "23505") {
        // Either this offline_id already landed (retry) or the invoice number
        // collided with a concurrent sale — resolve which, then re-price.
        serverId = await findServerId(supabase, transaction.offlineGuid);

        if (serverId) break;

        if (error.message.includes("invoice_number")) {
          invoiceNumber = await resolveInvoiceNumber(supabase, {
            ...transaction,
            invoiceNumber: null,
          });
          continue;
        }
      }

      throw new Error(error?.message ?? "Transaksi tidak dapat disimpan.");
    }
  }

  if (!serverId) {
    throw new Error("Transaksi gagal disimpan setelah 3 percobaan.");
  }

  await pushChildRows(supabase, serverId, transaction);
  await markTransactionSynced(transaction.offlineGuid, {
    serverId,
    invoiceNumber,
  });
}

/** Flushes the offline queue. Safe to call repeatedly. */
export async function pushPendingTransactions(): Promise<SyncOutcome> {
  if (!isSupabaseConfigured()) {
    return {
      attempted: 0,
      uploaded: 0,
      skipped: true,
      message: "Supabase belum dikonfigurasi — transaksi aman tersimpan di perangkat.",
    };
  }

  if (isPushing) {
    return {
      attempted: 0,
      uploaded: 0,
      skipped: true,
      message: "Sinkronisasi sedang berjalan…",
    };
  }

  const supabase = tryCreateSupabaseBrowserClient();

  if (!supabase) {
    return { attempted: 0, uploaded: 0, skipped: true, message: "Klien Supabase tidak tersedia." };
  }

  const pending = await listPendingTransactions(25);

  if (pending.length === 0) {
    return {
      attempted: 0,
      uploaded: 0,
      skipped: false,
      message: "Tidak ada transaksi menunggu.",
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      attempted: pending.length,
      uploaded: 0,
      skipped: true,
      message: `${pending.length} transaksi menunggu login staff untuk disinkronkan.`,
    };
  }

  isPushing = true;

  let uploaded = 0;

  try {
    for (const transaction of pending) {
      try {
        await pushTransaction(supabase, transaction);
        uploaded += 1;
      } catch (error) {
        await markTransactionError(
          transaction.offlineGuid,
          error instanceof Error ? error.message : "Sinkronisasi gagal.",
        );
      }
    }
  } finally {
    isPushing = false;
  }

  const failed = pending.length - uploaded;

  return {
    attempted: pending.length,
    uploaded,
    skipped: false,
    message:
      failed === 0
        ? `${uploaded} transaksi berhasil disinkronkan.`
        : `${uploaded} terkirim, ${failed} gagal dan akan dicoba lagi.`,
  };
}

export interface FullSyncResult {
  catalog: CatalogSyncResult;
  transactions: SyncOutcome;
}

/** Catalogue (when stale) followed by the transaction queue. */
export async function runOfflineSync(
  branchId: string,
  options: { forceCatalog?: boolean } = {},
): Promise<FullSyncResult> {
  const meta = await getCatalogMeta();

  const isStale =
    !meta.syncedAt ||
    meta.branchId !== branchId ||
    Date.now() - new Date(meta.syncedAt).getTime() > CATALOG_TTL_MS;

  const catalog =
    options.forceCatalog || isStale
      ? await syncCatalog(branchId)
      : { skipped: true, updated: 0, message: "Katalog masih terbaru." };

  const transactions = await pushPendingTransactions();

  return { catalog, transactions };
}
