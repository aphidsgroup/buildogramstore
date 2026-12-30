import type { Locale } from "@/i18n/messages";

/**
 * Verified public Buildogram phone from https://www.buildogram.in.
 * Can be overridden anytime from /ops/cms -> SiteConfig.supportPhone.
 */
export const DEFAULT_WHATSAPP_PHONE = "+91 93602 32456";

export function normalizeWhatsAppDigits(rawPhone: string | null | undefined): string {
  const digits = (rawPhone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return "919360232456";
}

export function buildWhatsAppQuoteUrl(params: {
  phone?: string | null;
  productName: string;
  variantLabel: string;
  sku: string;
  qty: string;
  unit: string;
  pinCode: string;
  locality?: string;
  productSlug: string;
  locale?: Locale;
}): string {
  const digits = normalizeWhatsAppDigits(params.phone);
  const loc = params.locality ? ` (${params.locality})` : "";
  const url = `https://www.buildogram.store/p/${params.productSlug}`;

  const text =
    params.locale === "ta"
      ? [
          "வணக்கம் Buildogram.store! இந்தப் பொருளுக்கு மேற்கோள் (Quote) வேண்டும்:",
          `• பொருள்: ${params.productName}`,
          `• வகை: ${params.variantLabel}`,
          `• SKU: ${params.sku}`,
          `• அளவு: ${params.qty} ${params.unit}`,
          `• டெலிவரி PIN: ${params.pinCode}${loc}`,
          `• இணைப்பு: ${url}`,
        ].join("\n")
      : [
          "Hello Buildogram.store! I would like a quote for:",
          `• Product: ${params.productName}`,
          `• Variant: ${params.variantLabel}`,
          `• SKU: ${params.sku}`,
          `• Quantity: ${params.qty} ${params.unit}`,
          `• Delivery PIN: ${params.pinCode}${loc}`,
          `• Link: ${url}`,
        ].join("\n");

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
