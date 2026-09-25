/**
 * QRIS Dinamis payload builder (EMVCo TLV, Indonesia).
 *
 * Produces the string that gets rendered as the QR code at checkout, with the
 * amount and bill reference embedded so the customer's app shows the exact
 * total. Tags follow the EMVCo QR Code Specification and the QRIS guide:
 *
 *   00 Payload format indicator       01 Point of initiation (12 = dynamic)
 *   26 Merchant account information   52 Merchant category code
 *   53 Currency (360 = IDR)           54 Transaction amount
 *   58 Country code                   59 Merchant name
 *   60 Merchant city                  62 Additional data (bill number)
 *   63 CRC16-CCITT
 *
 * IMPORTANT: a scannable code needs the merchant's real NMID/PAN issued by a
 * bank or PJSP. Set NEXT_PUBLIC_QRIS_* in `.env.local`; until then the QR is a
 * structural preview and the checkout screen says so explicitly.
 */

export interface QrisMerchant {
  /** Issued merchant identifier (NMID). */
  merchantId: string;
  /** Acquirer/issuer PAN, when available. */
  merchantPan: string;
  merchantName: string;
  merchantCity: string;
  merchantCategoryCode: string;
}

const MERCHANT_NAME_MAX = 25;
const MERCHANT_CITY_MAX = 15;

export const QRIS_MERCHANT: QrisMerchant = {
  merchantId: process.env.NEXT_PUBLIC_QRIS_MERCHANT_ID ?? "",
  merchantPan: process.env.NEXT_PUBLIC_QRIS_MERCHANT_PAN ?? "",
  merchantName: process.env.NEXT_PUBLIC_QRIS_MERCHANT_NAME ?? "BARBERX",
  merchantCity: process.env.NEXT_PUBLIC_QRIS_MERCHANT_CITY ?? "JAKARTA",
  // 7230 = Barber and beauty shops.
  merchantCategoryCode: process.env.NEXT_PUBLIC_QRIS_MCC ?? "7230",
};

export function isQrisConfigured(): boolean {
  return QRIS_MERCHANT.merchantId.trim().length > 0;
}

function tlv(tag: string, value: string): string {
  const length = value.length.toString().padStart(2, "0");

  return `${tag}${length}${value}`;
}

/** CRC16-CCITT (0x1021, init 0xFFFF) as required by EMVCo tag 63. */
export function crc16ccitt(payload: string): string {
  let crc = 0xffff;

  for (const byte of new TextEncoder().encode(payload)) {
    crc ^= byte << 8;

    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export interface DynamicQrisInput {
  amount: number;
  /** Bill/invoice reference shown in the customer's app. */
  reference: string;
  merchant?: QrisMerchant;
}

export function buildDynamicQrisPayload({
  amount,
  reference,
  merchant = QRIS_MERCHANT,
}: DynamicQrisInput): string {
  const accountInfo =
    tlv("00", merchant.merchantId) +
    (merchant.merchantPan ? tlv("02", merchant.merchantPan) : "") +
    tlv("03", "UMI");

  const payload =
    tlv("00", "01") +
    tlv("01", "12") +
    tlv("26", accountInfo) +
    tlv("52", merchant.merchantCategoryCode) +
    tlv("53", "360") +
    tlv("54", Math.max(0, Math.round(amount)).toFixed(2)) +
    tlv("58", "ID") +
    tlv("59", merchant.merchantName.slice(0, MERCHANT_NAME_MAX)) +
    tlv("60", merchant.merchantCity.slice(0, MERCHANT_CITY_MAX)) +
    tlv("62", tlv("01", reference.slice(0, 25)) + tlv("07", "01"));

  const withCrcTag = `${payload}6304`;

  return `${withCrcTag}${crc16ccitt(withCrcTag)}`;
}

/** Human-readable summary of the payload for the checkout screen. */
export function describeQrisMerchant(merchant: QrisMerchant = QRIS_MERCHANT): string {
  return `${merchant.merchantName} · ${merchant.merchantCity} · MCC ${merchant.merchantCategoryCode}`;
}
