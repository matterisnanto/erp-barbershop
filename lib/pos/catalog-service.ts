/**
 * Catalogue CRUD service — writes directly to the local IndexedDB so the POS
 * product grid (which uses `useLiveQuery`) picks up changes instantly.
 *
 * When a Supabase backend is connected, a sync layer should push these
 * mutations server-side as well, but for now local-first is the contract.
 */

import { getLocalDb, isLocalDbAvailable } from "@/lib/pos/dexie/db";
import type { PosCategory, PosProduct, PosProductType } from "@/lib/pos/types";

// ── Categories ───────────────────────────────────────────────────────────────

export async function listCategories(): Promise<PosCategory[]> {
  if (!isLocalDbAvailable()) return [];
  return getLocalDb().categories.orderBy("name").toArray();
}

export async function addCategory(name: string): Promise<PosCategory> {
  const db = getLocalDb();
  const id = `cat-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
  const category: PosCategory = { id, name: name.trim() };
  await db.categories.add(category);
  return category;
}

export async function updateCategory(
  id: string,
  name: string,
): Promise<void> {
  await getLocalDb().categories.update(id, { name: name.trim() });
}

export async function deleteCategory(id: string): Promise<void> {
  const db = getLocalDb();
  // Unassign products from this category before deleting
  const affected = await db.products.where("categoryId").equals(id).toArray();
  for (const p of affected) {
    await db.products.update(p.id, { categoryId: null, categoryName: "" });
  }
  await db.categories.delete(id);
}

// ── Products / Services ──────────────────────────────────────────────────────

export interface CatalogItemInput {
  sku: string;
  name: string;
  type: PosProductType;
  categoryId: string | null;
  costPrice: number;
  retailPrice: number;
  commissionRate: number;
  durationMinutes: number;
  stockQty: number | null;
  isActive: boolean;
  /** Branch IDs where this item is available */
  branchIds: string[];
}

export async function listAllProducts(): Promise<PosProduct[]> {
  if (!isLocalDbAvailable()) return [];
  return getLocalDb().products.toArray();
}

export async function addCatalogItem(
  input: CatalogItemInput,
  categoryName: string,
): Promise<PosProduct> {
  const db = getLocalDb();
  const id = `prod-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
  const product: PosProduct = {
    id,
    sku: input.sku.trim(),
    name: input.name.trim(),
    type: input.type,
    categoryId: input.categoryId,
    categoryName,
    costPrice: input.costPrice,
    retailPrice: input.retailPrice,
    commissionRate: input.commissionRate,
    durationMinutes: input.durationMinutes,
    stockQty: input.stockQty,
    isActive: input.isActive,
  };
  await db.products.add(product);
  return product;
}

export async function updateCatalogItem(
  id: string,
  input: CatalogItemInput,
  categoryName: string,
): Promise<void> {
  const db = getLocalDb();
  await db.products.update(id, {
    sku: input.sku.trim(),
    name: input.name.trim(),
    type: input.type,
    categoryId: input.categoryId,
    categoryName,
    costPrice: input.costPrice,
    retailPrice: input.retailPrice,
    commissionRate: input.commissionRate,
    durationMinutes: input.durationMinutes,
    stockQty: input.stockQty,
    isActive: input.isActive,
  });
}

export async function deleteCatalogItem(id: string): Promise<void> {
  await getLocalDb().products.delete(id);
}

export async function toggleCatalogItemActive(
  id: string,
  isActive: boolean,
): Promise<void> {
  await getLocalDb().products.update(id, { isActive });
}
