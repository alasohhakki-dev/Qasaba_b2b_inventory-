          <section className="space-y-3" aria-label="الأصناف">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن صنف بالاسم أو الرمز" aria-label="بحث في الأصناف" className={`${inputCls} ps-11`} />
            </div>
            <Chips label="فئة الأصناف" value={cat} onChange={setCat} options={[{ value: "all", label: "كل الفئات" }, ...categories.map((c) => ({ value: c, label: c }))]} />

            <ul className="card divide-y divide-line">
              {visible.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">لا أصناف مطابقة للبحث.</li>}
              {visible.map((p) => {
                const qty = cart[p.id] ?? 0;
                return (
                  <li key={p.id} className={cn("flex items-center gap-3 px-4 py-3", qty > 0 && "bg-accent-soft/50")}>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        <Money usd={p.price} className="font-semibold text-ink" />
                        {p.out ? (
                          <Badge tone="danger">نافد</Badge>
                        ) : (
                          <span className={p.low ? "text-warn" : undefined}>
                            متوفر <span className="num">{p.qty}</span> {p.unit}
                          </span>
                        )}
                      </p>
                    </div>
                    {qty === 0 ? (
                      <Btn variant="soft" size="sm" disabled={p.out} onClick={() => setQty(p, 1)} aria-label={`إضافة ${p.name}`}>
                        <Plus className="size-4" />
                        إضافة
                      </Btn>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setQty(p, qty - 1)} aria-label={`إنقاص ${p.name}`} className="grid size-10 place-items-center rounded-xl border border-line bg-surface active:scale-95">
                          <Minus className="size-4" />
                        </button>
                        <input
                          inputMode="numeric"
                          dir="ltr"
                          aria-label={`كمية ${p.name}`}
                          value={qty}
                          onChange={(e) => setQty(p, toNum(e.target.value) || 0)}
                          onFocus={(e) => e.target.select()}
                          className="num h-10 w-12 rounded-xl border border-line bg-bg text-center font-semibold outline-none focus:border-accent"
                        />
                        <button
                          type="button"
                          onClick={() => setQty(p, qty + 1)}
                          disabled={qty >= p.qty}
                          aria-label={`زيادة ${p.name}`}
                          className="grid size-10 place-items-center rounded-xl bg-accent text-on-accent active:scale-95 disabled:opacity-40"
                        >
                          <Plus className="size-4" />
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside id="summary" className="mt-4 scroll-mt-20 lg:mt-0">
          <div className="card space-y-4 p-4 lg:sticky lg:top-20">
            <h2 className="flex items-center gap-2 font-semibold">
              <ShoppingCart className="size-[18px] text-accent" />
              ملخّص الفاتورة
            </h2>

            {lines.length === 0 ? (
              <p className="rounded-xl bg-raised px-3 py-6 text-center text-sm text-muted">أضف الأصناف من القائمة لتظهر هنا.</p>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {lines.map((l) => (
                  <li key={l.p.id} className="py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{l.p.name}</span>
                        <span className="text-xs text-muted">
                          <span className="num">{l.qty}</span> {l.p.unit} × <span className="num">{fmtUsd(l.price)}</span>
                        </span>
                      </span>
                      <Money usd={l.total} className="font-semibold" />
                    </div>
                    {isAdmin && (
                      <div className="mt-2 flex items-center gap-2">
                        <label htmlFor={`price-${l.p.id}`} className="text-xs text-muted">
                          سعر الوحدة $
                        </label>
                        <NumInput
                          id={`price-${l.p.id}`}
                          value={prices[l.p.id] ?? ""}
                          placeholder={l.p.price.toFixed(2)}
                          onChange={(e) => setPrices((s) => ({ ...s, [l.p.id]: e.target.value }))}
                          className="!h-9 !w-24 !px-2 text-sm"
                        />
                        {l.p.cost !== null && l.price < l.p.cost && <Badge tone="danger">أقل من التكلفة</Badge>}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-end justify-between border-t border-line pt-3">
              <span className="text-sm text-muted">الإجمالي</span>
              <Money usd={total} alt className="text-end text-2xl font-bold" />
            </div>
            {isAdmin && lines.length > 0 && (
              <p className="-mt-2 text-xs text-muted">
                ربح الفاتورة المتوقع <Money usd={profit} className={cn("font-semibold", profit < 0 ? "text-danger" : "text-accent")} />
              </p>
            )}

            <fieldset className="space-y-3">
              <legend className="mb-1.5 text-sm font-medium text-muted">طريقة الدفع</legend>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-bg p-1">
                {(
                  [
                    ["credit", "آجل"],
                    ["partial", "دفعة"],
                    ["cash", "نقداً"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={cn("h-10 rounded-lg text-sm font-semibold transition", mode === m ? "bg-accent text-on-accent" : "text-muted hover:text-ink")}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {mode === "partial" && (
                <div className="flex gap-2">
                  <NumInput value={paidStr} onChange={(e) => setPaidStr(e.target.value)} placeholder="المبلغ المدفوع" aria-label="المبلغ المدفوع" />
                  <select value={paidCur} onChange={(e) => setPaidCur(e.target.value as Currency)} aria-label="عملة الدفعة" className={cn(inputCls, "!w-24 shrink-0")}>
                    <option value="USD">$</option>
                    <option value="SYP">{SYP}</option>
                  </select>
                </div>
              )}
              {mode === "partial" && paidCur === "SYP" && paidUsd > 0 && (
                <p className="text-xs text-muted">
                  تُقيَّد <span className="num font-semibold text-ink">{fmtUsd(paidUsd)}</span> بسعر <span className="num">{fmtRate(app.rate)}</span>
                </p>
              )}
              {mode === "cash" && total > 0 && (
                <p className="text-xs text-muted">
                  يُقبض <span className="num font-semibold text-ink">{fmtUsd(total)}</span> أو ما يعادل <span className="num font-semibold text-ink">{fmtSyp(total * app.rate)}</span> {SYP}
                </p>
              )}
              {mode !== "cash" && total > 0 && (
                <p className="flex justify-between text-sm">
                  <span className="text-muted">يُقيَّد على الزبون</span>
                  <Money usd={unpaid} className="font-semibold text-warn" />
                </p>
              )}
            </fieldset>

            {exceeds && customer && (
              <div role="alert" className="space-y-2 rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
                <p className="flex items-start gap-2 font-medium">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  <span>
                    {customer.limit > 0 ? "هذه الفاتورة تتجاوز سقف دين الزبون." : "هذا الزبون نقدي فقط ولا سقف دين له."} يلزم قبض{" "}
                    <span className="num font-bold">{fmtUsd(shortBy)}</span> إضافية على الأقل.
                  </span>
                </p>
                {isAdmin ? (
                  <label className="flex items-center gap-2.5 text-ink">
                    <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} className="size-5 accent-[var(--accent)]" />
                    أوافق كمدير على تجاوز السقف لهذه الفاتورة
                  </label>
                ) : (
                  <p className="text-ink">زِد الدفعة، أو اطلب من المدير إتمام الفاتورة.</p>
                )}
              </div>
            )}

            <Field label="ملاحظة (اختياري)">
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="مثال: التسليم صباح الغد" className={inputCls} />
            </Field>

            <FormError text={error} />
            <Btn size="lg" className="w-full" disabled={pending || locked || (exceeds && !(isAdmin && override))} onClick={submit}>
              {pending ? "جارٍ الحفظ…" : "حفظ الفاتورة"}
            </Btn>
          </div>
        </aside>
      </div>

      {lines.length > 0 && (
        <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 mt-4 lg:hidden">
          <a href="#summary" className="flex items-center justify-between gap-3 rounded-2xl bg-accent px-4 py-3 text-on-accent shadow-xl">
            <span className="text-sm font-medium">
              {countAr(lines.length, "صنف واحد", "صنفان", "أصناف", "صنفاً")} · <span className="num">{units}</span> وحدة
            </span>
            <span className="flex items-center gap-2 font-bold">
              <Money usd={total} />
              <span className="text-sm font-medium">· مراجعة</span>
            </span>
          </a>
        </div>
      )}
    </div>
  );
}
