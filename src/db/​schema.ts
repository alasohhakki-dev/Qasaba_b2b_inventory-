import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

const money = (name: string) =>
  numeric(name, { precision: 14, scale: 2 }).notNull().default("0");
const ts = (name: string) => timestamp(name, { withTimezone: true });

/** Single-row business settings (id = 1). */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  businessName: text("business_name").notNull(),
  /** SYP per 1 USD — the rate the business works with today. */
  exchangeRate: numeric("exchange_rate", { precision: 14, scale: 2 }).notNull(),
  rateUpdatedAt: ts("rate_updated_at").notNull().defaultNow(),
  deadStockDays: integer("dead_stock_days").notNull().default(60),
});

/** Single-row subscription record (id = 1). */
export const subscription = pgTable("subscription", {
  id: integer("id").primaryKey().default(1),
  plan: text("plan").notNull().default("شهري"),
  expiresAt: ts("expires_at").notNull(),
  graceDays: integer("grace_days").notNull().default(3),
  supportWhatsApp: text("support_whatsapp").notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sku: text("sku").notNull(),
  category: text("category").notNull(),
  unit: text("unit").notNull(),
  costUsd: money("cost_usd"),
  priceUsd: money("price_usd"),
  qty: integer("qty").notNull().default(0),
  minQty: integer("min_qty").notNull().default(0),
  lastSoldAt: ts("last_sold_at"),
  archived: boolean("archived").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contact: text("contact").notNull().default(""),
  phone: text("phone").notNull().default(""),
  area: text("area").notNull().default(""),
  /** 0 = cash only (no credit). */
  creditLimitUsd: money("credit_limit_usd"),
  archived: boolean("archived").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id),
    /** pending | delivered | cancelled */
    status: text("status").notNull().default("pending"),
    totalUsd: money("total_usd"),
    costUsd: money("cost_usd"),
    paidUsd: money("paid_usd"),
    rate: numeric("rate", { precision: 14, scale: 2 }).notNull(),
    note: text("note").notNull().default(""),
    createdBy: text("created_by").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("orders_customer_idx").on(t.customerId), index("orders_created_idx").on(t.createdAt)],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    name: text("name").notNull(),
    unit: text("unit").notNull(),
    qty: integer("qty").notNull(),
    priceUsd: money("price_usd"),
    costUsd: money("cost_usd"),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

/**
 * Debt ledger — the single source of truth for customer balances.
 * amountUsd > 0 increases the debt (invoice), < 0 reduces it (payment / reversal).
 */
export const ledger = pgTable(
  "ledger",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id),
    orderId: integer("order_id").references(() => orders.id),
    /** opening | invoice | payment | reversal */
    kind: text("kind").notNull(),
    amountUsd: numeric("amount_usd", { precision: 14, scale: 2 }).notNull(),
    rate: numeric("rate", { precision: 14, scale: 2 }).notNull(),
    /** Currency the money was actually handed over in (USD | SYP). */
    origCurrency: text("orig_currency").notNull().default("USD"),
    origAmount: numeric("orig_amount", { precision: 16, scale: 2 }).notNull().default("0"),
    note: text("note").notNull().default(""),
    createdBy: text("created_by").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("ledger_customer_idx").on(t.customerId, t.createdAt)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    role: text("role").notNull(),
    action: text("action").notNull(),
    summary: text("summary").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);
