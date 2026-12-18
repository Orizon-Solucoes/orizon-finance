export function formatBRLInput(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "";
  const digits = (typeof value === "number" ? String(Math.round(value * 100)) : String(value)).replace(/\D/g, "");
  if (!digits) return "";
  const cents = digits.slice(-2).padStart(2, "0");
  const whole = digits.slice(0, -2).replace(/^0+(?=\d)/, "") || "0";
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + cents;
}

export function parseBRLInput(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  const normalized = raw.replace(/\./g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatBRLValue(value: string | number | null | undefined): string {
  const amount = typeof value === "number" ? value : Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(amount)
    ? amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "";
}
