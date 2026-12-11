
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const days = toNum(f.get("days"));
    if (!Number.isInteger(days)) return setError("أدخل مدة الركود بالأيام.");
    act(() => updateSettings({ businessName: String(f.get("name")), deadStockDays: days }), { inline: true });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="اسم المنشأة" hint="يظهر في كشوف الحساب والفواتير المرسلة عبر واتساب.">
        <input name="name" required minLength={2} maxLength={80} defaultValue={app.businessName} className={inputCls} />
      </Field>
      <Field label="اعتبار الصنف راكداً بعد (يوماً بلا بيع)">
        <NumInput name="days" inputMode="numeric" defaultValue={app.deadStockDays} />
      </Field>
      <FormError text={error} />
      <Btn type="submit" disabled={pending}>
        {pending ? "جارٍ الحفظ…" : "حفظ الإعدادات"}
      </Btn>
    </form>
  );
}
