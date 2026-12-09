import i18n from "@/i18n/i18n";
import type { ShoppingItem, ShoppingItemInput } from "@/features/shopping/types/shopping";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Persian / Arabic digits and decimal marks → ASCII */
export function normalizeDigits(text: string) {
  return text
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/٫/g, ".");
}

// Units the quick-add understands, longest first so "kg" wins over "g"
const UNITS = [
  "kilograms", "kilogram", "kilos", "kilo", "kg", "grams", "gram", "gr", "g",
  "liters", "liter", "litres", "litre", "ml", "lt", "l",
  "pieces", "piece", "pcs", "pc", "packs", "pack", "packets", "packet", "boxes", "box",
  "bottles", "bottle", "cans", "can", "jars", "jar", "bags", "bag", "dozen", "pairs", "pair", "bunch",
  "کیلوگرم", "کیلو", "گرم", "میلی‌لیتر", "لیتر", "عدد", "دانه", "دونه", "بسته", "جعبه", "شیشه",
  "قوطی", "بطری", "کیسه", "جفت", "دسته", "شانه", "تا",
];
// "تا" only means "pieces": the count is enough
const DROP_UNITS = new Set(["تا"]);

const NUM = String.raw`(\d+(?:[.,/]\d+)?)`;
const UNIT = `(${UNITS.map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`;
// a unit only counts when a space or the end follows, so "gala apples" keeps its "g"
const LEADING = new RegExp(`^${NUM}\\s*(?:${UNIT}(?=\\s|$))?\\s+(.+)$`, "i");
const TRAILING_UNIT = new RegExp(`^(.+?)\\s+${NUM}\\s*${UNIT}$`, "i");
const TRAILING_TIMES = new RegExp(`^(.+?)\\s+[x×*]\\s*${NUM}$`, "i");

function toNumber(raw: string) {
  if (raw.includes("/")) {
    const [a, b] = raw.split("/").map(Number);
    return b ? a / b : NaN;
  }
  return Number(raw.replace(",", "."));
}

const cleanUnit = (unit: string | undefined) => {
  if (!unit) return null;
  return DROP_UNITS.has(unit) ? null : unit.toLowerCase();
};

/**
 * One typed line → an item. Reads a quantity and unit at either end:
 * "2 kg apples", "apples 2kg", "milk x2", "۳ عدد نان", "پنیر ۲ بسته", "3 eggs".
 * A bare number at the end is kept in the name ("Air Max 90").
 */
export function parseItemInput(line: string): ShoppingItemInput | null {
  const text = normalizeDigits(line).replace(/\s+/g, " ").trim();
  if (!text) return null;

  const build = (name: string, qty: string, unit?: string): ShoppingItemInput => {
    const quantity = toNumber(qty);
    return Number.isFinite(quantity) && quantity > 0
      ? { name: name.trim(), quantity, unit: cleanUnit(unit) }
      : { name: text };
  };

  let m = text.match(LEADING);
  if (m) return build(m[3], m[1], m[2]);
  m = text.match(TRAILING_UNIT);
  if (m) return build(m[1], m[2], m[3]);
  m = text.match(TRAILING_TIMES);
  if (m) return build(m[1], m[2]);
  return { name: text };
}

/** Several items at once: one per line, or separated by commas / "،" */
export function parseItemsInput(text: string): ShoppingItemInput[] {
  return text
    .split(/\n|,(?!\d)|،/)
    .map(parseItemInput)
    .filter((i): i is ShoppingItemInput => !!i && !!i.name);
}

const numberFormat = (options?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(i18n.language === "fa" ? "fa-IR" : "en-US", options);

export const formatNumber = (n: number) => numberFormat({ maximumFractionDigits: 2 }).format(n);

/** "2 kg", "×3", or "" */
export function formatQuantity(item: Pick<ShoppingItem, "quantity" | "unit">) {
  if (item.quantity == null) return item.unit ?? "";
  const qty = formatNumber(item.quantity);
  return item.unit ? `${qty} ${item.unit}` : `×${qty}`;
}

/** Prices have no currency: the user just types what they pay */
export const formatPrice = (n: number) => numberFormat({ maximumFractionDigits: 2 }).format(n);

export interface ItemGroup {
  /** null = items without a category */
  category: string | null;
  items: ShoppingItem[];
}

/**
 * Open items by category (in the order a category first appears, so the user's own
 * order still drives it), uncategorized last. With no categories at all: one group.
 */
export function groupByCategory(items: ShoppingItem[]): ItemGroup[] {
  const groups = new Map<string, ItemGroup>();
  const none: ShoppingItem[] = [];
  for (const item of items) {
    const category = item.category?.trim();
    if (!category) {
      none.push(item);
      continue;
    }
    const key = category.toLocaleLowerCase();
    if (!groups.has(key)) groups.set(key, { category, items: [] });
    groups.get(key)!.items.push(item);
  }
  const result = [...groups.values()];
  if (none.length) result.push({ category: null, items: none });
  return result;
}

/** Categories already used, for the item dialog's suggestions */
export function knownCategories(items: ShoppingItem[]) {
  const seen = new Map<string, string>();
  for (const i of items) {
    const c = i.category?.trim();
    if (c && !seen.has(c.toLocaleLowerCase())) seen.set(c.toLocaleLowerCase(), c);
  }
  return [...seen.values()];
}
