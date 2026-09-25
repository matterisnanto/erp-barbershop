import type { LocalTransaction, PaymentSplit } from "@/lib/pos/types";

/**
 * Receipt rendering + thermal printing.
 *
 * Two print paths are supported because browser-based thermal printing has no
 * single standard:
 *
 *  1. `printReceiptViaSystemDialog` — works everywhere. Builds a plain-text
 *     receipt and hands it to the OS print dialog, which is how USB printers
 *     installed with vendor drivers are normally used.
 *  2. `printReceiptViaWebUsb` — Chrome/Edge only, sends raw ESC/POS bytes over
 *     WebUSB after the operator picks the device.
 *
 * Bluetooth printers are covered by path 1 as well (pair the device at the OS
 * level, then print), which avoids a platform-specific Web Bluetooth driver.
 */

export const RECEIPT_WIDTH = 40;

const NON_ASCII_MAP: Record<string, string> = {
  "–": "-",
  "—": "-",
  "’": "'",
  "‘": "'",
  "“": '"',
  "”": '"',
  "·": "-",
  "•": "*",
  "×": "x",
  "→": "->",
  "…": "...",
  "\u00a0": " ",
};

/** ESC/POS codepages are unreliable — drop anything outside printable ASCII. */
export function toPrintableAscii(value: string): string {
  const mapped = value.replace(
    /[–—’‘“”·•×→…\u00a0]/g,
    (char) => NON_ASCII_MAP[char] ?? char,
  );

  return mapped.replace(/[^\x20-\x7E\n]/g, "");
}

function row(left: string, right: string, width = RECEIPT_WIDTH): string {
  const space = Math.max(1, width - left.length - right.length);

  return `${left}${" ".repeat(space)}${right}`;
}

function divider(char = "-", width = RECEIPT_WIDTH): string {
  return char.repeat(width);
}

function center(value: string, width = RECEIPT_WIDTH): string {
  if (value.length >= width) return value.slice(0, width);

  const pad = Math.floor((width - value.length) / 2);

  return `${" ".repeat(pad)}${value}`;
}

function formatAmount(value: number): string {
  return value.toLocaleString("id-ID");
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export interface ReceiptMeta {
  branchName: string;
  branchAddress: string;
  branchPhone: string;
  footerNote?: string;
}

export function buildReceiptText(
  transaction: LocalTransaction,
  meta: ReceiptMeta,
): string {
  const reference =
    transaction.invoiceNumber ?? `REF-LOKAL-${transaction.offlineGuid.slice(0, 8).toUpperCase()}`;

  const lines: string[] = [
    center(meta.branchName.toUpperCase()),
    center(meta.branchAddress),
    center(`Telp ${meta.branchPhone}`),
    divider("="),
    row("No.", reference),
    row("Tanggal", formatDateTime(transaction.createdAt)),
    row("Kasir", transaction.cashierName),
  ];

  if (transaction.customerName) {
    lines.push(row("Pelanggan", transaction.customerName));
  }

  lines.push(divider());

  for (const item of transaction.items) {
    lines.push(item.name);
    lines.push(row(`  ${item.quantity} x ${formatAmount(item.price)}`, formatAmount(item.price * item.quantity)));

    if (item.barberName) {
      lines.push(`  Barber: ${item.barberName}`);
    }
  }

  lines.push(divider());
  lines.push(row("Subtotal", formatAmount(transaction.subtotalAmount)));

  if (transaction.discountAmount > 0) {
    const label = transaction.promoCode
      ? `Diskon ${transaction.promoCode}`
      : `Diskon ${transaction.discountPercent}%`;
    lines.push(row(label, `-${formatAmount(transaction.discountAmount)}`));
  }

  if (transaction.taxAmount > 0) {
    lines.push(row("PB1 10%", formatAmount(transaction.taxAmount)));
  }

  lines.push(row("TOTAL", formatAmount(transaction.finalAmount)));
  lines.push(divider());

  for (const payment of transaction.payments) {
    lines.push(row(`Bayar ${payment.method}`, formatAmount(payment.amount)));
  }

  if (transaction.payments.length === 1 && transaction.payments[0]?.method === "CASH") {
    const paid = transaction.payments[0].amount;

    if (paid > transaction.finalAmount) {
      lines.push(row("Kembali", formatAmount(paid - transaction.finalAmount)));
    }
  }

  lines.push(divider());
  lines.push(row("Komisi barber", formatAmount(
    transaction.items.reduce((sum, item) => sum + item.commissionAmount, 0),
  )));

  if (transaction.status !== "COMPLETED") {
    lines.push(divider("="));
    lines.push(center(`*** ${transaction.status} ***`));
    if (transaction.voidReason) {
      lines.push(center(transaction.voidReason));
    }
  }

  if (transaction.synced === 0) {
    lines.push(divider("="));
    lines.push(center("STRUK OFFLINE"));
    lines.push(center("Tersinkron otomatis saat online"));
  }

  if (meta.footerNote) {
    lines.push(divider());
    lines.push(center(meta.footerNote));
  }

  lines.push(divider("="));
  lines.push(center("Terima kasih - Sampai jumpa lagi!"));
  lines.push("");

  return toPrintableAscii(lines.join("\n"));
}

export function buildWhatsAppReceipt(
  transaction: LocalTransaction,
  meta: ReceiptMeta,
): string {
  const reference =
    transaction.invoiceNumber ?? `REF-LOKAL-${transaction.offlineGuid.slice(0, 8).toUpperCase()}`;

  const items = transaction.items
    .map(
      (item) =>
        `- ${item.name} x${item.quantity} = Rp ${formatAmount(item.price * item.quantity)}`,
    )
    .join("\n");

  const discountLine =
    transaction.discountAmount > 0
      ? `\nDiskon: -Rp ${formatAmount(transaction.discountAmount)}`
      : "";

  const taxLine =
    transaction.taxAmount > 0 ? `\nPB1 10%: Rp ${formatAmount(transaction.taxAmount)}` : "";

  return [
    `*${meta.branchName}*`,
    `E-Receipt ${reference}`,
    formatDateTime(transaction.createdAt),
    "",
    items,
    "",
    `Subtotal: Rp ${formatAmount(transaction.subtotalAmount)}${discountLine}${taxLine}`,
    `*TOTAL: Rp ${formatAmount(transaction.finalAmount)}*`,
    `Bayar: ${transaction.payments
      .map((payment: PaymentSplit) => `${payment.method} Rp ${formatAmount(payment.amount)}`)
      .join(" + ")}`,
    "",
    "Terima kasih telah memangkas di BarberX!",
  ].join("\n");
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const normalized = phone.replace(/[^\d]/g, "").replace(/^0/, "62");

  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/** Opens the OS print dialog with a monospace receipt — works with driver-based USB/Bluetooth printers. */
export function printReceiptViaSystemDialog(text: string): void {
  if (typeof window === "undefined") return;

  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.position = "fixed";
  frame.style.right = "0";
  frame.style.bottom = "0";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";

  document.body.appendChild(frame);

  const doc = frame.contentWindow?.document;

  if (!doc) {
    frame.remove();
    return;
  }

  doc.open();
  doc.write(
    `<!doctype html><html><head><title>Struk BarberX</title><style>
      @page { margin: 4mm; }
      body { margin: 0; }
      pre { font-family: "Courier New", monospace; font-size: 11px; line-height: 1.35; white-space: pre-wrap; }
    </style></head><body><pre>${text.replace(/[<>&]/g, (char) =>
      char === "<" ? "&lt;" : char === ">" ? "&gt;" : "&amp;",
    )}</pre></body></html>`,
  );
  doc.close();

  const cleanup = () => window.setTimeout(() => frame.remove(), 500);

  frame.contentWindow?.focus();
  frame.contentWindow?.print();
  cleanup();
}

// ── WebUSB / ESC-POS ─────────────────────────────────────────────────────────

interface UsbEndpointLike {
  endpointNumber: number;
  direction?: "in" | "out";
}

interface UsbAlternateLike {
  endpoints: UsbEndpointLike[];
}

interface UsbInterfaceLike {
  interfaceNumber: number;
  alternates: UsbAlternateLike[];
}

interface UsbDeviceLike {
  vendorId: number;
  productName?: string;
  configuration: { interfaces: UsbInterfaceLike[] } | null;
  open(): Promise<void>;
  close(): Promise<void>;
  selectConfiguration(value: number): Promise<void>;
  claimInterface(interfaceNumber: number): Promise<void>;
  releaseInterface(interfaceNumber: number): Promise<void>;
  transferOut(endpointNumber: number, data: Uint8Array): Promise<unknown>;
}

interface UsbLike {
  requestDevice(options: {
    filters: { vendorId: number }[];
  }): Promise<UsbDeviceLike>;
}

/** USB vendor IDs of common thermal printers. */
const PRINTER_VENDOR_IDS = [0x04b8, 0x0519, 0x1504, 0x1a86, 0x0483, 0x0fe6];

function getUsb(): UsbLike | null {
  if (typeof navigator === "undefined") return null;

  const candidate = (navigator as Navigator & { usb?: UsbLike }).usb;

  return candidate ?? null;
}

export function supportsWebUsbPrinting(): boolean {
  return getUsb() !== null;
}

function buildEscPosBytes(text: string): Uint8Array {
  const encoder: number[] = [];

  encoder.push(0x1b, 0x40); // ESC @ — initialise
  encoder.push(0x1b, 0x61, 0x00); // ESC a 0 — left align

  for (const char of text) {
    encoder.push(char.charCodeAt(0) & 0xff);
  }

  encoder.push(0x0a, 0x0a, 0x0a);
  encoder.push(0x1d, 0x56, 0x42, 0x00); // GS V B 0 — full cut

  return new Uint8Array(encoder);
}

/** Sends raw ESC/POS bytes to a thermal printer over WebUSB. */
export async function printReceiptViaWebUsb(text: string): Promise<void> {
  const usb = getUsb();

  if (!usb) {
    throw new Error(
      "Browser ini tidak mendukung WebUSB. Gunakan Chrome/Edge atau cetak lewat dialog sistem.",
    );
  }

  const device = await usb.requestDevice({
    filters: PRINTER_VENDOR_IDS.map((vendorId) => ({ vendorId })),
  });

  const iface = device.configuration?.interfaces[0];
  const endpoints = iface?.alternates[0]?.endpoints ?? [];
  const outEndpoint =
    endpoints.find((endpoint) => endpoint.direction === "out") ?? endpoints[0];

  if (!iface || !outEndpoint) {
    throw new Error("Printer tidak memiliki endpoint output yang bisa dipakai.");
  }

  await device.open();

  try {
    await device.selectConfiguration(1);
    await device.claimInterface(iface.interfaceNumber);
    await device.transferOut(outEndpoint.endpointNumber, buildEscPosBytes(text));
  } finally {
    await device.releaseInterface(iface.interfaceNumber).catch(() => undefined);
    await device.close();
  }
}
