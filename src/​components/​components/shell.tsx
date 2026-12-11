
const ROLES: { role: Role; icon: typeof Menu; desc: string }[] = [
  { role: "ADMIN", icon: ShieldCheck, desc: "كل الصلاحيات: التكلفة والأرباح، الأسعار وسقوف الدين، إلغاء الفواتير وسجل العمليات." },
  { role: "STAFF", icon: UserRound, desc: "بيع وقبض واستلام بضاعة، دون رؤية التكلفة والأرباح أو تعديل الأسعار." },
];

function RoleSheet() {
  const { role, setRole, roleOpen, setRoleOpen, pinHints, toast } = useApp();
  const { act, pending, error, setError } = useAct();
  const [askPin, setAskPin] = useState(false);
  const [pin, setPin] = useState("");

  const close = () => {
    setRoleOpen(false);
    setAskPin(false);
    setPin("");
    setError("");
  };

  const choose = (next: Role) => {
    if (next === role) return close();
    if (next === "ADMIN") return setAskPin(true);
    // Staff mode needs no PIN: switch instantly, then let the server follow.
    setRole("STAFF");
    close();
    act(() => switchRole("STAFF"), {
      onFail: () => {
        setRole("ADMIN");
        toast("تعذّر تبديل الوضع. حاول مجدداً.", "error");
        return true;
      },
    });
  };

  const submitPin = (e: FormEvent) => {
    e.preventDefault();
    act(() => switchRole("ADMIN", pin), {
      inline: true,
      onOk: () => {
        setRole("ADMIN");
        close();
      },
      onFail: () => setPin(""),
    });
  };

  return (
    <Sheet open={roleOpen} onClose={close} title="وضع العمل">
      <div className="space-y-3">
        {ROLES.map(({ role: r, icon: Icon, desc }) => {
          const on = r === role;
          return (
            <button
              key={r}
              type="button"
              aria-pressed={on}
              onClick={() => choose(r)}
              className={cn(
                "flex w-full items-start gap-3 rounded-2xl border p-4 text-start transition active:scale-[0.99]",
                on ? "border-accent bg-accent-soft" : "border-line bg-bg hover:border-muted/50",
              )}
            >
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", on ? "bg-accent text-on-accent" : "bg-raised text-muted")}>
                <Icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-semibold">
                  {ROLE_LABEL[r]}
                  {on && <span className="text-xs font-medium text-accent">الوضع الحالي</span>}
                </span>
                <span className="mt-0.5 block text-sm text-muted">{desc}</span>
              </span>
            </button>
          );
        })}

        {askPin && (
          <form onSubmit={submitPin} className="space-y-3 rounded-2xl border border-line bg-bg p-4">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                <Lock className="size-4 text-muted" />
                رمز المدير
              </span>
              <input
                autoFocus
                type="password"
                inputMode="numeric"
                autoComplete="off"
                dir="ltr"
                maxLength={12}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className={cn(inputCls, "text-center text-xl tracking-[0.5em]")}
                aria-describedby="pin-hint"
              />
            </label>
            {pinHints.admin && (
              <p id="pin-hint" className="text-xs text-muted">
                الرمز الافتراضي <span className="num font-semibold text-ink">0000</span> — غيّره بضبط المتغيّر <span className="num">ADMIN_PIN</span> قبل التشغيل الفعلي.
              </p>
            )}
            <FormError text={error} />
            <Btn type="submit" size="lg" className="w-full" disabled={pending || pin.length === 0}>
              {pending ? "جارٍ التحقق…" : "دخول كمدير"}
            </Btn>
          </form>
        )}

        <div className="flex items-center justify-between rounded-2xl border border-line bg-bg px-4 py-3 sm:hidden">
          <span className="text-sm font-medium">المظهر</span>
          <ThemeButton className="grid" />
        </div>
      </div>
    </Sheet>
  );
}

/* ---------- subscription banner ---------- */

function SubBanner() {
  const { app } = useApp();
  const { sub } = app;
  if (sub.status === "active") return null;
  const locked = sub.status === "locked";
  const text =
    sub.status === "warning"
      ? `ينتهي الاشتراك خلال ${daysAr(Math.max(1, sub.daysLeft))} (${fmtDate(sub.expiresAt)}). جدّد الآن ليبقى العمل دون انقطاع.`
      : sub.status === "grace"
        ? `انتهى الاشتراك. أنت في فترة السماح، وستتوقف الإضافة والتعديل خلال ${daysAr(Math.max(1, sub.graceLeft))}.`
        : "الاشتراك منتهٍ — التطبيق في وضع القراءة فقط. بياناتك محفوظة كاملةً، وتعود الإضافة والتعديل فور التجديد.";
  return (
    <div
      role={locked ? "alert" : "status"}
      className={cn("border-b px-4 py-2.5 lg:px-8", sub.status === "warning" ? "border-warn/30 bg-warn-soft text-warn" : "border-danger/30 bg-danger-soft text-danger")}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2">
        {locked ? <Lock className="size-[18px] shrink-0" /> : <TriangleAlert className="size-[18px] shrink-0" />}
        <p className="min-w-0 flex-1 basis-56 text-sm font-medium">{text}</p>
        <a href={renewalLink(sub, app.businessName)} target="_blank" rel="noopener noreferrer" className={btnCls("primary", "sm")}>
          <MessageCircle className="size-4" />
          تجديد عبر واتساب
        </a>
      </div>
    </div>
  );
}
