                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="truncate font-semibold">{o.customer}</span>
                        <StatusBadge status={o.status} />
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">
                        <span className="num">{orderNo(o.id)}</span> · {fmtDateTime(o.at)}
                      </span>
                    </span>
                    <span className="text-end">
                      <Money usd={o.total} className={`block font-semibold ${o.status === "cancelled" ? "text-muted line-through" : ""}`} />
                      {o.status !== "cancelled" &&
                        (rest > 0.004 ? (
                          <span className="text-xs font-medium text-warn">
                            آجل <Money usd={rest} />
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-accent">مدفوعة</span>
                        ))}
                    </span>
                    <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>

                  {(opened.has(o.id) || list.length === 1) && (
                  <div className="space-y-4 border-t border-line bg-bg/40 px-4 py-4">
                    <ul className="divide-y divide-line text-sm">
                      {o.items.map((i) => (
                        <li key={i.id} className="flex items-center gap-3 py-2">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{i.name}</span>
                            <span className="text-xs text-muted">
                              <span className="num">{i.qty}</span> {i.unit} × <Money usd={i.price} />
                            </span>
                          </span>
                          <Money usd={i.qty * i.price} className="font-medium" />
                        </li>
                      ))}
                    </ul>

                    <dl className="grid grid-cols-3 gap-2 text-sm">
                      <div className="rounded-xl bg-raised p-3">
                        <dt className="text-xs text-muted">الإجمالي</dt>
                        <dd className="mt-0.5 font-semibold">
                          <Money usd={o.total} />
                        </dd>
                      </div>
                      <div className="rounded-xl bg-raised p-3">
                        <dt className="text-xs text-muted">المدفوع</dt>
                        <dd className="mt-0.5 font-semibold">
                          <Money usd={o.paid} />
                        </dd>
                      </div>
                      <div className="rounded-xl bg-raised p-3">
                        <dt className="text-xs text-muted">المتبقي</dt>
                        <dd className={`mt-0.5 font-semibold ${rest > 0.004 ? "text-warn" : ""}`}>
                          <Money usd={rest} />
                        </dd>
                      </div>
                    </dl>

                    <p className="text-xs text-muted">
                      سعر الصرف يوم الفاتورة <span className="num">{fmtRate(o.rate)}</span> · سجّلها {ROLE_LABEL[o.createdBy as Role] ?? o.createdBy}
                      <IfAdmin>
                        {o.profit !== null && (
                          <>
                            {" · "}ربح الفاتورة <Money usd={o.profit} className="font-semibold text-accent" />
                          </>
                        )}
                      </IfAdmin>
                      {o.note && <span className="mt-1 block text-ink">ملاحظة: {o.note}</span>}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {o.status === "pending" && (
                        <Btn size="md" disabled={pending} onClick={() => canWrite() && act(() => markDelivered(o.id))}>
                          <Check className="size-[18px]" />
                          تأكيد التسليم
                        </Btn>
                      )}
                      <WaButton phone={o.phone} text={invoiceText(o)} label="إرسال الفاتورة" />
                      <Link href={`/customers/${o.customerId}`} className={btnCls("ghost")}>
                        كشف الزبون
                      </Link>
                      {isAdmin && o.status !== "cancelled" && (
                        <Btn
                          variant="danger"
                          onClick={() => {
                            if (!canWrite()) return;
                            setError("");
                            setCancelling(o);
                          }}
                        >
                          <Undo2 className="size-[18px]" />
                          إلغاء
                        </Btn>
                      )}
                    </div>
                  </div>
                  )}
                </details>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmSheet
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title={cancelling ? `إلغاء الفاتورة ${orderNo(cancelling.id)}` : "إلغاء الفاتورة"}
        confirmLabel="نعم، ألغِ الفاتورة"
        danger
        pending={pending}
        error={error}
        onConfirm={() => cancelling && act(() => cancelOrder(cancelling.id), { inline: true, onOk: () => setCancelling(null) })}
      >
        {cancelling && (
          <p>
            ستُعاد الكميات إلى المخزون ويُعكس مبلغ <span className="num font-semibold text-ink">{fmtUsd(cancelling.total)}</span> من كشف «{cancelling.customer}».
            {cancelling.paid > 0 && " المبلغ المدفوع سابقاً يبقى رصيداً دائناً للزبون."} تُسجَّل العملية في سجل العمليات.
          </p>
        )}
      </ConfirmSheet>
    </div>
  );
}
