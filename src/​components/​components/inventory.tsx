    <form onSubmit={submit} className="space-y-4">
      <Field label="اسم الصنف">
        <input name="name" required minLength={2} maxLength={120} defaultValue={product?.name} placeholder="مثال: زيت دوار الشمس 1 ل × 12" className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="الفئة">
          <input name="category" list="cats" defaultValue={product?.category} placeholder="معلبات" className={inputCls} />
          <datalist id="cats">
            {categories.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </Field>
        <Field label="وحدة البيع">
          <input name="unit" defaultValue={product?.unit ?? "كرتونة"} maxLength={20} className={inputCls} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="سعر التكلفة $">
          <NumInput value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0.00" />
        </Field>
        <Field label="سعر البيع $" hint={margin !== null ? `هامش الربح ${fmtPct(margin)}` : undefined}>
          <NumInput value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {!product && (
          <Field label="الكمية الافتتاحية">
            <NumInput name="qty" inputMode="numeric" defaultValue="0" />
          </Field>
        )}
        <Field label="حد تنبيه النقص">
          <NumInput name="minQty" inputMode="numeric" defaultValue={product?.minQty ?? 10} />
        </Field>
        <Field label="رمز الصنف (اختياري)" className={product ? "" : "col-span-2"}>
          <input name="sku" dir="ltr" defaultValue={product?.sku} maxLength={30} placeholder="يُولَّد تلقائياً" className={cn(inputCls, "text-right")} />
        </Field>
      </div>
      <FormError text={error} />
      <div className="flex gap-2">
        <Btn type="submit" size="lg" className="flex-1" disabled={pending}>
          {pending ? "جارٍ الحفظ…" : "حفظ"}
        </Btn>
        {product && (
          <Btn
            variant="danger"
            size="lg"
            disabled={pending}
            title="إخفاء الصنف من القوائم مع بقاء سجلّه في الفواتير"
            onClick={() => act(() => archiveProduct(product.id), { inline: true, onOk: onDone })}
          >
            <Archive className="size-[18px]" />
            أرشفة
          </Btn>
        )}
      </div>
    </form>
  );
}

function StockForm({ product, onDone }: { product: ProductRow; onDone: () => void }) {
  const { isAdmin } = useApp();
  const { act, pending, error, setError } = useAct();
  const [dir, setDir] = useState<1 | -1>(1);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const n = toNum(amount);
  const next = Number.isInteger(n) && n > 0 ? product.qty + dir * n : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(n) || n <= 0) return setError("أدخل كمية صحيحة أكبر من صفر.");
    act(() => adjustStock({ productId: product.id, delta: dir * n, reason }), { inline: true, onOk: onDone });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-xl bg-raised p-3">
        <p className="font-medium">{product.name}</p>
        <p className="text-sm text-muted">
          الكمية الحالية <span className="num font-semibold text-ink">{fmtInt(product.qty)}</span> {product.unit}
        </p>
      </div>
      {isAdmin && (
        <div role="group" aria-label="نوع الحركة" className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-bg p-1">
          {(
            [
              [1, "استلام بضاعة"],
              [-1, "إنقاص (تالف / جرد)"],
            ] as const
          ).map(([d, label]) => (
            <button key={d} type="button" aria-pressed={dir === d} onClick={() => setDir(d)} className={cn("h-10 rounded-lg text-sm font-semibold transition", dir === d ? "bg-accent text-on-accent" : "text-muted hover:text-ink")}>
              {label}
            </button>
          ))}
        </div>
      )}
      <Field label={dir === 1 ? `الكمية المستلمة (${product.unit})` : `الكمية المُنقَصة (${product.unit})`} hint={next !== null && next >= 0 ? `تصبح الكمية ${fmtInt(next)} ${product.unit}` : undefined}>
        <NumInput autoFocus inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
      </Field>
      <Field label="ملاحظة (اختياري)">
        <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={80} placeholder={dir === 1 ? "مثال: شحنة المورّد — فاتورة 214" : "مثال: كراتين تالفة"} className={inputCls} />
      </Field>
      <FormError text={error} />
      <Btn type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "جارٍ الحفظ…" : dir === 1 ? "تسجيل الاستلام" : "تسجيل الإنقاص"}
      </Btn>
    </form>
  );
}
