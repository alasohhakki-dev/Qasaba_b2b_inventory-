"use client";

import { ArrowRight, KeyRound, Lock, LogOut } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { renewSubscription, saveSubscription, unlockSubscription } from "@/app/actions";
import { DAY_MS, type SubState, type SubStatus, dateParts, daysAr, fmtDate } from "@/lib/format";
import { useAct, useApp } from "./app";
import { Badge, Btn, Field, FormError, NumInput, type Tone, cn, inputCls } from "./ui";

const STATUS: Record<SubStatus, { label: string; tone: Tone }> = {
  active: { label: "فعّال", tone: "accent" },
  warning: { label: "تنبيه — ينتهي قريباً", tone: "warn" },
  grace: { label: "فترة سماح", tone: "danger" },
  locked: { label: "مقفل — قراءة فقط", tone: "danger" },
};

/**
 * The master PIN is kept only in memory for this screen and is re-verified by
 * the server on every change — nothing is stored on the device.
 */
export function SubscriptionAdmin() {
  const { pinHints, toast } = useApp();
  const { act, pending, error, setError } = useAct();
  const [pin, setPin] = useState("");
  const [sub, setSub] = useState<SubState | null>(null);

  const apply = (r: { data?: SubState }) => r.data && setSub(r.data);
  const lock = () => {
    setSub(null);
    setPin("");
    setError("");
  };

  const header = (
    <div className="flex items-center gap-3">
      <Link href="/more" aria-label="رجوع إلى الإعدادات" className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-surface text-muted hover:text-ink">
        <ArrowRight className="size-5" />
      </Link>
      <div className="flex-1">
        <h1 className="text-2xl font-bold tracking-tight">إدارة الاشتراك</h1>
        <p className="text-sm text-muted">لوحة مزوّد الخدمة — محميّة بالرمز الرئيسي</p>
      </div>
      {sub && (
        <Btn variant="ghost" onClick={lock}>
          <LogOut className="size-[18px]" />
          قفل
        </Btn>
      )}
    </div>
  );

  if (!sub) {
    const unlock = (e: FormEvent) => {
      e.preventDefault();
      act(() => unlockSubscription(pin), { inline: true, onOk: apply, onFail: () => setPin("") });
    };
    return (
      <div className="page space-y-5">
        {header}
        <form onSubmit={unlock} className="card mx-auto max-w-sm space-y-4 p-6 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
            <Lock className="size-5" />
          </span>
          <label className="block">
            <span className="mb-2 block font-semibold">الرمز الرئيسي</span>
            <input
              autoFocus
              type="password"
              inputMode="numeric"
              autoComplete="off"
              dir="ltr"
              maxLength={32}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className={cn(inputCls, "text-center text-xl tracking-[0.4em]")}
            />
          </label>
          {pinHints.master && (
            <p className="text-xs text-muted">
              الرمز الافتراضي <span className="num font-semibold text-ink">123456</span> — غيّره بضبط المتغيّر <span className="num">MASTER_ADMIN_PIN</span> قبل تسليم التطبيق للعميل.
            </p>
          )}
          <FormError text={error} />
          <Btn type="submit" size="lg" className="w-full" disabled={pending || !pin}>
            <KeyRound className="size-[18px]" />
            {pending ? "جارٍ التحقق…" : "فتح اللوحة"}
          </Btn>
        </form>
      </div>
    );
  }

  const st = STATUS[sub.status];
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const date = String(f.get("date"));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError("اختر تاريخ الانتهاء.");
    act(
      () =>
        saveSubscription(pin, {
          // End of the chosen day in Damascus (UTC+3).
          expiresAt: new Date(`${date}T23:59:59+03:00`).toISOString(),
          graceDays: Number(f.get("grace")),
          supportWhatsApp: String(f.get("wa")),
          plan: String(f.get("plan")),
        }),
      { inline: true, onOk: apply },
    );
  };
  const simulate = (offsetDays: number) =>
    act(
      () =>
        saveSubscription(pin, {
          expiresAt: new Date(Date.now() + offsetDays * DAY_MS).toISOString(),
          graceDays: sub.graceDays,
          supportWhatsApp: sub.supportWhatsApp,
          plan: sub.plan,
        }),
      { inline: true, onOk: apply },
    );
  const renew = (days: number) => act(() => renewSubscription(pin, days), { inline: true, onOk: apply, onFail: (r) => (r.code === "PIN" ? (lock(), toast(r.error, "error"), true) : false) });

  return (
    <div className="page space-y-5">
      {header}

      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">الحالة الحالية</h2>
          <Badge tone={st.tone}>{st.label}</Badge>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <Cell label="الخطة" value={sub.plan} />
          <Cell label="ينتهي في" value={fmtDate(sub.expiresAt)} />
          <Cell label={sub.daysLeft > 0 ? "المتبقي" : "منتهٍ منذ"} value={sub.daysLeft > 0 ? daysAr(sub.daysLeft) : daysAr(Math.max(1, 1 - sub.daysLeft))} />
          <Cell label="فترة السماح" value={sub.status === "grace" ? `باقي ${daysAr(Math.max(1, sub.graceLeft))}` : daysAr(sub.graceDays)} />
        </dl>
        <div>
          <p className="mb-2 text-sm font-medium text-muted">تجديد سريع (يُضاف إلى تاريخ الانتهاء، أو يبدأ من اليوم إن كان منتهياً)</p>
          <div className="flex flex-wrap gap-2">
            {[
              [30, "+ 30 يوماً"],
              [90, "+ 90 يوماً"],
              [365, "+ سنة"],
            ].map(([d, label]) => (
              <Btn key={d} disabled={pending} onClick={() => renew(d as number)}>
                {label}
              </Btn>
            ))}
          </div>
        </div>
        <FormError text={error} />
      </section>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <form key={sub.expiresAt + sub.graceDays + sub.supportWhatsApp + sub.plan} onSubmit={save} className="card space-y-4 p-5">
          <h2 className="font-semibold">تفاصيل الاشتراك</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="تاريخ الانتهاء">
              <input name="date" type="date" required defaultValue={dateParts(sub.expiresAt).key} className={inputCls} />
            </Field>
            <Field label="أيام السماح">
              <NumInput name="grace" type="number" min={0} max={30} defaultValue={sub.graceDays} />
            </Field>
          </div>
          <Field label="اسم الخطة">
            <input name="plan" maxLength={30} defaultValue={sub.plan} className={inputCls} />
          </Field>
          <Field label="واتساب الدعم والتجديد" hint="بالصيغة الدولية دون أصفار البداية، مثل 9639xxxxxxxx">
            <input name="wa" type="tel" dir="ltr" inputMode="tel" required defaultValue={sub.supportWhatsApp} className={cn(inputCls, "num text-right")} />
          </Field>
          <Btn type="submit" disabled={pending}>
            {pending ? "جارٍ الحفظ…" : "حفظ التفاصيل"}
          </Btn>
        </form>

        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">محاكاة الحالات للاختبار</h2>
          <p className="text-sm text-muted">تغيّر تاريخ الانتهاء فعلياً لمعاينة الشريط التحذيري وقفل الكتابة. أعد الحالة إلى «فعّال» بعد الانتهاء.</p>
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="soft" disabled={pending} onClick={() => simulate(30)}>
              فعّال (30 يوماً)
            </Btn>
            <Btn variant="ghost" disabled={pending} onClick={() => simulate(4)}>
              تنبيه (4 أيام)
            </Btn>
            <Btn variant="ghost" disabled={pending} onClick={() => simulate(-1)}>
              فترة سماح
            </Btn>
            <Btn variant="danger" disabled={pending} onClick={() => simulate(-(sub.graceDays + 1))}>
              قفل الكتابة
            </Btn>
          </div>
        </section>
      </div>
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-raised p-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}
