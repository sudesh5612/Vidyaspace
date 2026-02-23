/**
 * Drizzle ORM Schema - Subscriptions and Plans
 * Subscription, Plan, Price, Entitlement, Invoice, Payment, and Webhook tables
 */
import {
  pgTable,
  text,
  timestamp,
  boolean,
  varchar,
  integer,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users';

// Plans table - Defines subscription tiers (Free, Pro, Enterprise)
export const plans = pgTable('plans', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: varchar('code', { length: 50 }).notNull().unique(), // e.g., 'FREE', 'PRO', 'ENTERPRISE'
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
  displayOrder: integer('display_order').default(0).notNull(),
  features: jsonb('features').$type<string[]>().default([]).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Prices table - Defines pricing for plans (monthly, annual)
export const prices = pgTable(
  'prices',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    planId: text('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    currency: varchar('currency', { length: 3 }).default('INR').notNull(),
    amountCents: integer('amount_cents').notNull(), // Store in smallest currency unit
    billingPeriod: varchar('billing_period', { length: 20 }).notNull(), // 'MONTHLY', 'ANNUAL', 'QUARTERLY'
    trialDays: integer('trial_days').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    razorpayPlanId: varchar('razorpay_plan_id', { length: 255 }), // Razorpay plan ID
    metadata: jsonb('metadata').$type<Record<string, any>>().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      planPeriodIdx: uniqueIndex('plan_period_idx').on(
        table.planId,
        table.billingPeriod,
        table.currency
      ),
    };
  }
);

// Subscriptions table - User's active subscription
export const subscriptions = pgTable(
  'subscriptions',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    planId: text('plan_id')
      .notNull()
      .references(() => plans.id),
    priceId: text('price_id')
      .notNull()
      .references(() => prices.id),
    provider: varchar('provider', { length: 50 }).default('razorpay').notNull(), // 'razorpay', 'stripe', etc.
    providerCustomerId: varchar('provider_customer_id', { length: 255 }).notNull(),
    providerSubscriptionId: varchar('provider_subscription_id', { length: 255 }),
    status: varchar('status', { length: 50 }).notNull(), // 'trialing', 'active', 'past_due', 'canceled', 'incomplete'
    trialStart: timestamp('trial_start'),
    trialEnd: timestamp('trial_end'),
    currentPeriodStart: timestamp('current_period_start').notNull(),
    currentPeriodEnd: timestamp('current_period_end').notNull(),
    canceledAt: timestamp('canceled_at'),
    cancelAtPeriodEnd: boolean('cancel_at_period_end').default(false).notNull(),
    endedAt: timestamp('ended_at'),
    metadata: jsonb('metadata').$type<Record<string, any>>().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      userIdx: index('subscription_user_idx').on(table.userId),
      providerSubIdx: uniqueIndex('provider_subscription_idx').on(
        table.provider,
        table.providerSubscriptionId
      ),
      statusIdx: index('subscription_status_idx').on(table.status),
    };
  }
);

// Entitlements table - Features/limits for each plan
export const entitlements = pgTable(
  'entitlements',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    planId: text('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    key: varchar('key', { length: 100 }).notNull(), // e.g., 'max_tests', 'live_proctoring', 'live_classes'
    value: jsonb('value').$type<{ enabled?: boolean; limit?: number; data?: any }>().notNull(),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      planKeyIdx: uniqueIndex('entitlement_plan_key_idx').on(table.planId, table.key),
    };
  }
);

// Invoices table - Billing invoices
export const invoices = pgTable(
  'invoices',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    subscriptionId: text('subscription_id')
      .notNull()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: varchar('provider', { length: 50 }).default('razorpay').notNull(),
    providerInvoiceId: varchar('provider_invoice_id', { length: 255 }).notNull().unique(),
    invoiceNumber: varchar('invoice_number', { length: 100 }),
    status: varchar('status', { length: 50 }).notNull(), // 'draft', 'open', 'paid', 'void', 'uncollectible'
    currency: varchar('currency', { length: 3 }).default('INR').notNull(),
    subtotalCents: integer('subtotal_cents').notNull(),
    taxCents: integer('tax_cents').default(0).notNull(), // GST amount
    totalCents: integer('total_cents').notNull(),
    taxRate: integer('tax_rate').default(18).notNull(), // GST rate in percentage (18% for India)
    taxDetails: jsonb('tax_details').$type<{
      gstNumber?: string;
      cgst?: number;
      sgst?: number;
      igst?: number;
      placeOfSupply?: string;
    }>(),
    dueDate: timestamp('due_date'),
    paidAt: timestamp('paid_at'),
    periodStart: timestamp('period_start').notNull(),
    periodEnd: timestamp('period_end').notNull(),
    billingReason: varchar('billing_reason', { length: 50 }), // 'subscription_create', 'subscription_cycle', 'subscription_update'
    metadata: jsonb('metadata').$type<Record<string, any>>().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      userIdx: index('invoice_user_idx').on(table.userId),
      subscriptionIdx: index('invoice_subscription_idx').on(table.subscriptionId),
      statusIdx: index('invoice_status_idx').on(table.status),
    };
  }
);

// Payments table - Individual payment attempts
export const payments = pgTable(
  'payments',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    invoiceId: text('invoice_id')
      .notNull()
      .references(() => invoices.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: varchar('provider', { length: 50 }).default('razorpay').notNull(),
    providerPaymentId: varchar('provider_payment_id', { length: 255 }).notNull().unique(),
    status: varchar('status', { length: 50 }).notNull(), // 'created', 'authorized', 'captured', 'failed', 'refunded'
    currency: varchar('currency', { length: 3 }).default('INR').notNull(),
    amountCents: integer('amount_cents').notNull(),
    paymentMethod: varchar('payment_method', { length: 50 }), // 'card', 'upi', 'netbanking', etc.
    paymentMethodDetails: jsonb('payment_method_details').$type<{
      last4?: string;
      brand?: string;
      upiId?: string;
      bank?: string;
    }>(),
    failureReason: text('failure_reason'),
    capturedAt: timestamp('captured_at'),
    refundedAt: timestamp('refunded_at'),
    metadata: jsonb('metadata').$type<Record<string, any>>().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      invoiceIdx: index('payment_invoice_idx').on(table.invoiceId),
      userIdx: index('payment_user_idx').on(table.userId),
      statusIdx: index('payment_status_idx').on(table.status),
    };
  }
);

// Webhook Events table - For idempotency and audit
export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    provider: varchar('provider', { length: 50 }).notNull(), // 'razorpay', 'stripe'
    eventId: varchar('event_id', { length: 255 }).notNull(), // Provider's event ID
    eventType: varchar('event_type', { length: 100 }).notNull(), // e.g., 'subscription.activated'
    payload: jsonb('payload').$type<Record<string, any>>().notNull(),
    processedAt: timestamp('processed_at'),
    failureReason: text('failure_reason'),
    retryCount: integer('retry_count').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      providerEventIdx: uniqueIndex('webhook_provider_event_idx').on(
        table.provider,
        table.eventId
      ),
      processedIdx: index('webhook_processed_idx').on(table.processedAt),
      eventTypeIdx: index('webhook_event_type_idx').on(table.eventType),
    };
  }
);

// Usage Tracking table - Track feature usage (for limits and analytics)
export const usageTracking = pgTable(
  'usage_tracking',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subscriptionId: text('subscription_id').references(() => subscriptions.id, {
      onDelete: 'set null',
    }),
    featureKey: varchar('feature_key', { length: 100 }).notNull(), // e.g., 'tests_attempted', 'storage_used_mb'
    usageValue: integer('usage_value').notNull(),
    periodStart: timestamp('period_start').notNull(),
    periodEnd: timestamp('period_end').notNull(),
    metadata: jsonb('metadata').$type<Record<string, any>>().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      userFeatureIdx: index('usage_user_feature_idx').on(table.userId, table.featureKey),
      periodIdx: index('usage_period_idx').on(table.periodStart, table.periodEnd),
    };
  }
);

// Relations
export const plansRelations = relations(plans, ({ many }) => ({
  prices: many(prices),
  entitlements: many(entitlements),
  subscriptions: many(subscriptions),
}));

export const pricesRelations = relations(prices, ({ one, many }) => ({
  plan: one(plans, {
    fields: [prices.planId],
    references: [plans.id],
  }),
  subscriptions: many(subscriptions),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one, many }) => ({
  user: one(users, {
    fields: [subscriptions.userId],
    references: [users.id],
  }),
  plan: one(plans, {
    fields: [subscriptions.planId],
    references: [plans.id],
  }),
  price: one(prices, {
    fields: [subscriptions.priceId],
    references: [prices.id],
  }),
  invoices: many(invoices),
  usageTracking: many(usageTracking),
}));

export const entitlementsRelations = relations(entitlements, ({ one }) => ({
  plan: one(plans, {
    fields: [entitlements.planId],
    references: [plans.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  subscription: one(subscriptions, {
    fields: [invoices.subscriptionId],
    references: [subscriptions.id],
  }),
  user: one(users, {
    fields: [invoices.userId],
    references: [users.id],
  }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  invoice: one(invoices, {
    fields: [payments.invoiceId],
    references: [invoices.id],
  }),
  user: one(users, {
    fields: [payments.userId],
    references: [users.id],
  }),
}));

export const usageTrackingRelations = relations(usageTracking, ({ one }) => ({
  user: one(users, {
    fields: [usageTracking.userId],
    references: [users.id],
  }),
  subscription: one(subscriptions, {
    fields: [usageTracking.subscriptionId],
    references: [subscriptions.id],
  }),
}));
