// Pure helpers shared by server and client. Everything here is deterministic
// (fixed locale + Damascus timezone) so server and browser render identically.

export type Role = "ADMIN" | "STAFF";
export type Currency = "USD" | "SYP";
export type Theme = "dark" | "light";
export type SubStatus = "active" | "warning" | "grace" | "locked";

export type SubState = {
  status: SubStatus;
  plan: string;
  expiresAt: string; // ISO
  daysLeft: number; // whole days until expiry (<= 0 once expired)
  graceDays: number;
  graceLeft: number; // whole days until write-lock
  supportWhatsApp: string;
};

export type Ok<T = undefined> = { ok: true; message?: string; data?: T };
export type Fail = { ok: false; error: string; code?: string };
export type Result<T = undefined> = Ok<T> | Fail;

export const ROLE_LABEL: Record<Role, string> = { ADMIN: "مدير", STAFF: "موظف" };
export const SYP = "ل.س";
export const DAY_MS = 86_400_000;
export const TZ = "Asia/Damascus";

export const LOCK_MESSAGE =
  "انتهى الاشتراك، والتطبيق الآن في وضع القراءة فقط. بياناتك محفوظة كاملةً وستعود الإضافة والتعديل فور التجديد.";

/* ---------- numbers ---------- */

/** Parses user input, accepting Arabic-Indic digits and Arabic separators. */
export function toNum(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
  const s = String(v ?? "")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ".")
    .replace(/[٬,\s]/g, "")
    .trim();
  if (s === "") return NaN;
  return Number(s);
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const usdFmt = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const intFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const rateFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

// A left-to-right mark keeps "$" and the minus sign on the correct side of the
// digits when an amount sits inside Arabic text (toasts, WhatsApp, audit lines).
const LRM = "\u200e";
export const fmtUsd = (n: number) => `${LRM}${n < 0 ? "−" : ""}$${usdFmt.format(Math.abs(n))}`;
/** Signed variant for ledger lines: +$350.00 / −$100.00 */
export const fmtUsdSigned = (n: number) => `${LRM}${n < 0 ? "−" : "+"}$${usdFmt.format(Math.abs(n))}`;
export const fmtSyp = (n: number) => (n < 0 ? `${LRM}−` : "") + intFmt.format(Math.abs(Math.round(n)));
export const fmtInt = (n: number) => intFmt.format(n);
export const fmtRate = (n: number) => rateFmt.format(n);
export const fmtPct = (n: number) => `${(Math.round(n * 10) / 10).toFixed(1)}%`;
export const orderNo = (id: number) => `#${1000 + id}`;

/* ---------- Arabic plurals ---------- */

/** "يوم واحد" / "يومين" / "5 أيام" / "12 يوماً" */
export function daysAr(n: number) {
  const a = Math.abs(n);
  if (a === 1) return "يوم واحد";
  if (a === 2) return "يومين";
  if (a >= 3 && a <= 10) return `${a} أيام`;
  return `${a} يوماً`;
}

export function countAr(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

/* ---------- dates (Damascus time, Levantine month names) ---------- */

const MONTHS = [
  "كانون الثاني",
  "شباط",
  "آذار",
  "نيسان",
  "أيار",
  "حزيران",
  "تموز",
  "آب",
  "أيلول",
  "تشرين الأول",
  "تشرين الثاني",
  "كانون الأول",
];
const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

const partsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function dateParts(input: Date | string) {
  const d = typeof input === "string" ? new Date(input) : input;
  const p: Record<string, string> = {};
  for (const x of partsFmt.formatToParts(d)) p[x.type] = x.value;
  const y = Number(p.year);
  const m = Number(p.month);
  const day = Number(p.day);
  return {
    y,
    m,
    d: day,
    h: Number(p.hour) % 24,
    min: p.minute,
    key: `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    weekday: new Date(Date.UTC(y, m - 1, day)).getUTCDay(),
  };
}

export function fmtDate(input: Date | string) {
  const p = dateParts(input);
  return `${p.d} ${MONTHS[p.m - 1]} ${p.y}`;
}

export function fmtDayMonth(input: Date | string) {
  const p = dateParts(input);
  return `${p.d} ${MONTHS[p.m - 1]}`;
}

export function fmtWeekdayDate(input: Date | string) {
  const p = dateParts(input);
  return `${WEEKDAYS[p.weekday]}، ${p.d} ${MONTHS[p.m - 1]} ${p.y}`;
}

export function fmtTime(input: Date | string) {
  const p = dateParts(input);
  const h12 = p.h % 12 === 0 ? 12 : p.h % 12;
  return `${h12}:${p.min} ${p.h < 12 ? "ص" : "م"}`;
}

export const fmtDateTime = (input: Date | string) => `${fmtDayMonth(input)}، ${fmtTime(input)}`;

export function fmtShort(input: Date | string) {
  const p = dateParts(input);
  return `${String(p.d).padStart(2, "0")}/${String(p.m).padStart(2, "0")}`;
}

/* ---------- credit ---------- */

export type CreditState = "ok" | "near" | "over";

/** limit 0 means cash-only: any outstanding balance is over the limit. */
export function creditState(balance: number, limit: number): CreditState {
  if (balance <= 0.004) return "ok";
  if (balance > limit + 0.004) return "over";
  if (limit > 0 && balance >= limit * 0.8) return "near";
  return "ok";
}

/* ---------- WhatsApp ---------- */

/** Normalises Syrian numbers (09xx…, +963…, 00963…) to wa.me digits. */
export function waPhone(phone: string) {
  let d = toDigits(phone).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = `963${d.slice(1)}`;
  if (d.length === 9 && d.startsWith("9")) d = `963${d}`;
  return d;
}

function toDigits(s: string) {
  return s.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660));
}

export function waLink(phone: string, text: string) {
  const p = waPhone(phone);
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}

export type StatementLine = { at: Date | string; label: string; amountUsd: number };

export function statementMessage(o: {
  business: string;
  customer: string;
  contact?: string;
  balance: number;
  rate: number;
  today: Date | string;
  lines?: StatementLine[];
}) {
  const out: string[] = [
    `السلام عليكم ${o.contact || o.customer}،`,
    `كشف حساب «${o.customer}» لدى ${o.business}`,
    `التاريخ: ${fmtDate(o.today)}`,
  ];
  if (o.lines?.length) {
    out.push("", "آخر الحركات:");
    for (const l of o.lines) {
      out.push(`• ${fmtShort(l.at)} — ${l.label}: ${fmtUsdSigned(l.amountUsd)}`);
    }
  }
  out.push("");
  if (o.balance > 0.004) {
    out.push(
      `الرصيد المستحق: ${fmtUsd(o.balance)}`,
      `ما يعادل ${fmtSyp(o.balance * o.rate)} ${SYP} (سعر الصرف ${fmtRate(o.rate)})`,
      "",
      "نرجو التكرّم بالتسديد، وشكراً لتعاملكم معنا.",
    );
  } else if (o.balance < -0.004) {
    out.push(`لكم رصيد دائن بقيمة ${fmtUsd(-o.balance)}.`, "", "شكراً لتعاملكم معنا.");
  } else {
    out.push("لا يوجد رصيد مستحق. شكراً لالتزامكم وتعاملكم معنا.");
  }
  return out.join("\n");
}

export function renewalLink(sub: SubState, business: string) {
  return waLink(sub.supportWhatsApp, `مرحباً، أرغب بتجديد اشتراك تطبيق قَصَبة لـ «${business}».`);
}
