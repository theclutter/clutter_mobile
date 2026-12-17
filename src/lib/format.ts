/** Display helpers. Prices are stored in kobo; dates are shown in Lagos time. */

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });

export function formatNaira(kobo: number | null | undefined) {
  return naira.format(Math.round((kobo ?? 0) / 100)).replace("NGN", "₦").replace(/\s/g, "");
}

/** "₦385k", "₦1.2m": for tight spaces. */
export function formatNairaShort(kobo: number) {
  const value = kobo / 100;
  if (value >= 1_000_000) return `₦${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}m`;
  if (value >= 1_000) return `₦${Math.round(value / 1_000)}k`;
  return `₦${value}`;
}

/** Digits typed by the person -> kobo, or NaN. */
export function parseNairaInput(text: string) {
  const digits = text.replace(/[^\d]/g, "");
  return digits ? Number(digits) * 100 : Number.NaN;
}

/** Groups digits while typing: "385000" -> "385,000". */
export function groupDigits(text: string) {
  const digits = text.replace(/[^\d]/g, "").replace(/^0+(?=\d)/, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function timeAgo(value: string | Date | null | undefined) {
  if (!value) return "";
  const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
}

export function memberSince(value: string | null | undefined) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-NG", { month: "long", year: "numeric", timeZone: "Africa/Lagos" });
}

/** "in 3 days", "in 5 hours", for when a listing expires. */
export function timeUntil(value: string | Date | null | undefined) {
  if (!value) return "";
  const ms = new Date(value).getTime() - Date.now();
  if (ms <= 0) return "now";
  const hours = Math.round(ms / 3_600_000);
  if (hours < 1) return "in under an hour";
  if (hours < 48) return `in ${hours} ${hours === 1 ? "hour" : "hours"}`;
  const days = Math.round(hours / 24);
  return `in ${days} days`;
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
