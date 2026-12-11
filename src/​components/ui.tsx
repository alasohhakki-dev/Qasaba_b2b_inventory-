              "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition",
              on ? "border-accent bg-accent text-on-accent" : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={cn("num rounded-full px-1.5 text-xs", on ? "bg-on-accent/15" : o.count > 0 && o.tone ? TONE[o.tone] : "bg-raised")}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight lg:text-[1.75rem]">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

export function Empty({ icon, title, hint, children }: { icon: ReactNode; title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="grid size-12 place-items-center rounded-2xl bg-raised text-muted">{icon}</div>
      <p className="mt-1 font-semibold">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, icon, tone = "muted" }: { label: string; value: ReactNode; sub?: ReactNode; icon: ReactNode; tone?: Tone }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted">{label}</p>
        <span className={cn("grid size-8 place-items-center rounded-lg", TONE[tone])}>{icon}</span>
      </div>
      <p className="mt-2 text-lg font-bold leading-tight tracking-tight sm:text-xl xl:text-2xl">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

/* ---------- credit ---------- */

const BAR = { ok: "bg-accent", near: "bg-warn", over: "bg-danger" } as const;

export function CreditBar({ balance, limit, state }: { balance: number; limit: number; state: CreditState }) {
  const pct = limit > 0 ? Math.min(100, Math.max(0, (balance / limit) * 100)) : balance > 0.004 ? 100 : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-raised" role="img" aria-label={`مستخدم ${Math.round(pct)}% من سقف الدين`}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", BAR[state])} style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ---------- WhatsApp ---------- */

export function WaButton({
  phone,
  text,
  customerId,
  label = "واتساب",
  compact,
  className,
}: {
  phone: string;
  text: string;
  /** When set, sending is recorded in the audit log. */
  customerId?: number;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const valid = waPhone(phone).length >= 10;
  const cls = compact ? cn(iconBtnAccentCls, className) : btnCls("soft", "md", className);
  if (!valid) {
    return (
      <button type="button" disabled title="لا يوجد رقم واتساب لهذا الزبون" aria-label={`${label} — لا يوجد رقم`} className={cn(cls, "opacity-40")}>
        <MessageCircle className="size-[18px]" />
        {!compact && label}
      </button>
    );
  }
  return (
    <a
      href={waLink(phone, text)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={compact ? label : undefined}
      title={compact ? label : undefined}
      className={cls}
      onClick={() => {
        if (customerId) void logStatementSent(customerId);
      }}
    >
      <MessageCircle className="size-[18px]" />
      {!compact && label}
    </a>
  );
}

/* ---------- role gates ---------- */

export function IfAdmin({ children }: { children: ReactNode }) {
  return useApp().isAdmin ? <>{children}</> : null;
}

export function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin, setRoleOpen } = useApp();
  if (isAdmin) return <>{children}</>;
  return (
    <Empty icon={<Lock className="size-5" />} title="هذه الصفحة للمدير فقط" hint="الأرباح والتكاليف وسجل العمليات لا تظهر في وضع الموظف. بدّل إلى وضع المدير برمز الدخول للمتابعة.">
      <Btn onClick={() => setRoleOpen(true)}>
        <ShieldCheck className="size-[18px]" />
        التبديل إلى وضع المدير
      </Btn>
    </Empty>
  );
