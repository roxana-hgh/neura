import i18n from "@/i18n/i18n";

export type Meridiem = "AM" | "PM";

/** "20:30" → { hour: 8, minute: 30, meridiem: "PM" } (hour 1–12) */
export function to12h(time: string): { hour: number; minute: number; meridiem: Meridiem } {
  const [h, m] = time.split(":").map(Number);
  return { hour: h % 12 || 12, minute: m, meridiem: h < 12 ? "AM" : "PM" };
}

/** 8, 30, "PM" → "20:30" */
export function from12h(hour: number, minute: number, meridiem: Meridiem): string {
  const h = (hour % 12) + (meridiem === "PM" ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** "20:30" → "8:30 PM" (12h, how Tasks shows a deadline time) */
export function formatDueTime(time: string): string {
  const { hour, minute, meridiem } = to12h(time);
  return `${hour}:${String(minute).padStart(2, "0")} ${i18n.t(meridiem === "AM" ? "common.am" : "common.pm")}`;
}

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/**
 * Free-typed time → "HH:mm", or null when it can't be read.
 * Accepts "20", "20:30", "2030", "8pm", "8:30 pm", "8.30a", "12am", Persian / Arabic digits and
 * "ق.ظ" / "ب.ظ" / "صبح" / "عصر" / "شب". A bare number is 24h ("8" = 8 AM, "20" = 8 PM).
 */
export function parseTimeInput(input: string): string | null {
  let text = input
    .trim()
    .toLowerCase()
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[٫:]/g, ":");

  let meridiem: Meridiem | null = null;
  const pm = /(p\.?\s*m\.?|p|ب\.?\s*ظ\.?|بعد\s*از\s*ظهر|بعدازظهر|عصر|شب)$/;
  const am = /(a\.?\s*m\.?|a|ق\.?\s*ظ\.?|قبل\s*از\s*ظهر|صبح)$/;
  if (pm.test(text)) {
    meridiem = "PM";
    text = text.replace(pm, "");
  } else if (am.test(text)) {
    meridiem = "AM";
    text = text.replace(am, "");
  }
  text = text.replace(/^ساعت\s*/, "").trim();

  const match = /^(\d{1,2})(?:\s*[:.\s]?\s*(\d{2}))?$/.exec(text);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = match[2] ? Number(match[2]) : 0;
  if (minute > 59) return null;

  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    return from12h(hour, minute, meridiem);
  }
  if (hour > 23) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Rounds "HH:mm" to the nearest 5 minutes, never past 23:55. */
export function snapTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const total = Math.min(Math.round((h * 60 + m) / 5) * 5, 23 * 60 + 55);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
