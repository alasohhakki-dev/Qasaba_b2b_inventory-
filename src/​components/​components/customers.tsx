  );
}

/* ---------- statement ---------- */

const KIND: Record<string, string> = { invoice: "فاتورة", payment: "دفعة", reversal: "إلغاء فاتورة", opening: "رصيد سابق" };

export function Statement({ customer }: { customer: CustomerDetail }) {
  const { app, canWrite } = useApp();
  const [paying, setPaying] = useState(false);
  const [editing, setEditing] = useState(false);
  const c = customer;
  const available = Math.max(0, round2(c.limit - Math.max(0, c.balance)));

  const message = statementMessage({
    business: app.businessName,
    customer: c.name,
    contact: c.contact,
    balance: c.balance,
    rate: app.rate,
    today: app.now,
    lines: c.entries
      .slice(0, 6)
      .reverse()
      .map((e) => ({ at: e.at, label: e.note || KIND[e.kind] || e.kind, amountUsd: e.amount })),
  });

  return (
    <div className="page space-y-4">
      <div className="flex items-start gap-3">
        <Link href="/customers" aria-label="رجوع إلى الزبائن" className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-surface text-muted hover:text-ink">
          <ArrowRight className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight">{c.name}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>{[c.area, c.contact].filter(Boolean).join(" · ")}</span>
            {c.phone && (
              <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 text-accent">
                <Phone className="size-3.5" />
                <span className="num">{c.phone}</span>
              </a>
            )}
            {c.archived && <Badge>مؤرشف</Badge>}
          </p>
        </div>
        <button type="button" onClick={() => canWrite() && setEditing(true)} className={iconBtnCls} aria-label="تعديل بيانات الزبون">
          <Pencil className="size-[18px]" />
        </button>
      </div>

      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-muted">{c.balance < -0.004 ? "رصيد دائن للزبون" : "الرصيد المستحق"}</p>
            <Money usd={Math.abs(c.balance)} alt className={cn("mt-1 block text-3xl font-bold", c.credit === "over" ? "text-danger" : c.credit === "near" ? "text-warn" : "")} />
          </div>
          <Badge tone={CREDIT_TONE[c.credit]}>{c.limit > 0 || c.balance > 0.004 ? CREDIT_LABEL[c.credit] : "نقدي فقط"}</Badge>
        </div>
        <div>
          <CreditBar balance={c.balance} limit={c.limit} state={c.credit} />
          <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-xs text-muted">
            <span>
              سقف الدين <Money usd={c.limit} className="font-semibold text-ink" />
            </span>
            <span>
              المتاح للبيع الآجل <Money usd={available} className="font-semibold text-ink" />
            </span>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Btn size="lg" className="col-span-2" onClick={() => canWrite() && setPaying(true)}>
            <Banknote className="size-[18px]" />
            قبض دفعة
          </Btn>
          <WaButton phone={c.phone} text={message} customerId={c.id} label="كشف واتساب" className="!h-12" />
          <Link href={`/orders/new?c=${c.id}`} className={btnCls("ghost", "lg")}>
            <FileText className="size-[18px]" />
            فاتورة جديدة
          </Link>
        </div>
      </section>

      <section aria-labelledby="ledger-h" className="space-y-3">
        <h2 id="ledger-h" className="text-lg font-semibold">
          كشف الحساب
        </h2>
        {c.entries.length === 0 ? (
          <Empty icon={<FileText className="size-5" />} title="لا حركات بعد" hint="تظهر هنا الفواتير والدفعات فور تسجيلها." />
        ) : (
          <ul className="card divide-y divide-line">
            {c.entries.map((e) => {
              const debit = e.amount > 0;
              return (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", debit ? "bg-warn-soft text-warn" : "bg-accent-soft text-accent")}>
                    {debit ? <FileText className="size-4" /> : <Banknote className="size-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{e.note || KIND[e.kind] || e.kind}</span>
                    <span className="block text-xs text-muted">
                      {fmtDate(e.at)} · {fmtTime(e.at)}
                      {e.origCurrency === "SYP" && (
                        <>
                          {" · "}
                          <span className="num">{fmtSyp(e.origAmount)}</span> {SYP} بسعر <span className="num">{fmtRate(e.rate)}</span>
                        </>
                      )}
                    </span>
                  </span>
                  <span className="text-end">
                    <span className={cn("num block text-sm font-bold", debit ? "" : "text-accent")}>
                      {fmtUsdSigned(e.amount)}
                    </span>
                    <span className="block text-[11px] text-muted">
                      الرصيد <span className="num">{fmtUsd(e.balance)}</span>
                    </span>
                  </span>
                  {e.orderId && (
                    <Link href={`/orders?q=${1000 + e.orderId}`} aria-label="عرض الفاتورة" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink">
                      <ChevronLeft className="size-4" />
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Sheet open={paying} onClose={() => setPaying(false)} title="قبض دفعة">
        <PaymentForm customer={c} onDone={() => setPaying(false)} />
      </Sheet>
      <Sheet open={editing} onClose={() => setEditing(false)} title="بيانات الزبون">
        <CustomerForm customer={c} onDone={() => setEditing(false)} />
      </Sheet>
    </div>
  );
}

function PaymentForm({ customer, onDone }: { customer: CustomerDetail; onDone: () => void }) {
  const { app } = useApp();
  const { act, pending, error, setError } = useAct();
  const [amount, setAmount] = useState("");
  const [cur, setCur] = useState<Currency>("USD");
  const [note, setNote] = useState("");
  const n = toNum(amount);
  const usd = n > 0 ? round2(cur === "SYP" ? n / app.rate : n) : 0;
  const after = round2(customer.balance - usd);

  const fillAll = () => {
    if (customer.balance <= 0) return;
    setAmount(cur === "SYP" ? String(Math.ceil(customer.balance * app.rate)) : customer.balance.toFixed(2));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!(n > 0)) return setError("أدخل مبلغ الدفعة.");
    act(() => addPayment({ customerId: customer.id, amount: n, currency: cur, note }), { inline: true, onOk: onDone });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-center justify-between rounded-xl bg-raised p-3 text-sm">
        <span className="text-muted">الرصيد المستحق</span>
        <span className="num font-bold">{fmtUsd(customer.balance)}</span>
      </div>

      <div role="group" aria-label="عملة الدفعة" className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-bg p-1">
        {(
          [
            ["USD", "دولار $"],
            ["SYP", `ليرة سورية ${SYP}`],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            aria-pressed={cur === v}
            onClick={() => {
              setCur(v);
              setAmount("");
            }}
            className={cn("h-10 rounded-lg text-sm font-semibold transition", cur === v ? "bg-accent text-on-accent" : "text-muted hover:text-ink")}
          >
            {label}
          </button>
        ))}
      </div>

      <Field
        label={cur === "USD" ? "المبلغ بالدولار" : "المبلغ بالليرة السورية"}
        hint={
          usd > 0 ? (
            <>
              {cur === "SYP" && (
                <>
                  يُقيَّد <span className="num font-semibold text-ink">{fmtUsd(usd)}</span> بسعر <span className="num">{fmtRate(app.rate)}</span> ·{" "}
                </>
              )}
              الرصيد بعد الدفعة <span className="num font-semibold text-ink">{fmtUsd(after)}</span>
            </>
          ) : undefined
        }
      >
        <div className="flex gap-2">
          <NumInput autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
          <Btn variant="ghost" size="lg" onClick={fillAll} disabled={customer.balance <= 0}>
            كامل الرصيد
          </Btn>
        </div>
      </Field>

      <Field label="ملاحظة (اختياري)">
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} placeholder="مثال: استلمها المندوب" className={inputCls} />
      </Field>
      <FormError text={error} />
      <Btn type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "جارٍ الحفظ…" : usd > 0 ? `تسجيل دفعة ${fmtUsd(usd)}` : "تسجيل الدفعة"}
      </Btn>
    </form>
  );
