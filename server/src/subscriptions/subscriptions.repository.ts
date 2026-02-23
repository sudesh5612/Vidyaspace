/**
 * Subscription Repository
 * Database operations for subscription management
 */
import db from '../config/database';
import { eq, and, or, gte, lte, isNull, desc, sql } from 'drizzle-orm';
import {
  subscriptions,
  plans,
  prices,
  entitlements,
  invoices,
  payments,
  webhookEvents,
  usageTracking,
} from '../db/schema';
import logger from '../config/logger';
import type {
  SubscriptionStatus,
  InvoiceStatus,
  PaymentStatus,
} from '../types/subscription.types';

export class SubscriptionRepository {
  /**
   * Get user's active subscription with plan and price details
   */
  async getUserSubscription(userId: string) {
    try {
      const result = await db
        .select({
          subscription: subscriptions,
          plan: plans,
          price: prices,
        })
        .from(subscriptions)
        .leftJoin(plans, eq(subscriptions.planId, plans.id))
        .leftJoin(prices, eq(subscriptions.priceId, prices.id))
        .where(
          and(
            eq(subscriptions.userId, userId),
            or(
              eq(subscriptions.status, 'active'),
              eq(subscriptions.status, 'trialing'),
              eq(subscriptions.status, 'past_due'),
              eq(subscriptions.status, 'created'),
              eq(subscriptions.status, 'incomplete'),
              eq(subscriptions.status, 'authenticated')
            )
          )
        )
        .orderBy(desc(subscriptions.createdAt))
        .limit(1);

      return result[0] || null;
    } catch (error) {
      logger.error('Error fetching user subscription:', error);
      throw error;
    }
  }

  /**
   * Get subscription by provider subscription ID
   */
  async getSubscriptionByProviderId(
    provider: string,
    providerSubscriptionId: string
  ) {
    try {
      const result = await db
        .select({
          subscription: subscriptions,
          plan: plans,
          price: prices,
        })
        .from(subscriptions)
        .leftJoin(plans, eq(subscriptions.planId, plans.id))
        .leftJoin(prices, eq(subscriptions.priceId, prices.id))
        .where(
          and(
            eq(subscriptions.provider, provider),
            eq(subscriptions.providerSubscriptionId, providerSubscriptionId)
          )
        )
        .limit(1);

      return result[0] || null;
    } catch (error) {
      logger.error('Error fetching subscription by provider ID:', error);
      throw error;
    }
  }

  /**
   * Create a new subscription
   */
  async createSubscription(data: {
    userId: string;
    planId: string;
    priceId: string;
    provider: string;
    providerCustomerId: string;
    providerSubscriptionId?: string;
    status: SubscriptionStatus;
    trialStart?: Date;
    trialEnd?: Date;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    metadata?: Record<string, any>;
  }) {
    try {
      const [subscription] = await db
        .insert(subscriptions)
        .values(data)
        .returning();
      return subscription;
    } catch (error) {
      logger.error('Error creating subscription:', error);
      throw error;
    }
  }

  /**
   * Update subscription status and details
   */
  async updateSubscription(
    subscriptionId: string,
    data: Partial<{
      status: SubscriptionStatus;
      providerSubscriptionId: string;
      currentPeriodStart: Date;
      currentPeriodEnd: Date;
      trialStart: Date;
      trialEnd: Date;
      canceledAt: Date;
      cancelAtPeriodEnd: boolean;
      endedAt: Date;
      metadata: Record<string, any>;
    }>
  ) {
    try {
      const [updated] = await db
        .update(subscriptions)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(subscriptions.id, subscriptionId))
        .returning();
      return updated;
    } catch (error) {
      logger.error('Error updating subscription:', error);
      throw error;
    }
  }

  /**
   * Get plan by code
   */
  async getPlanByCode(code: string) {
    try {
      const [plan] = await db
        .select()
        .from(plans)
        .where(and(eq(plans.code, code), eq(plans.isActive, true)));
      return plan || null;
    } catch (error) {
      logger.error('Error fetching plan by code:', error);
      throw error;
    }
  }

  /**
   * Get plan with entitlements
   */
  async getPlanWithEntitlements(planId: string) {
    try {
      const [plan] = await db.select().from(plans).where(eq(plans.id, planId));

      if (!plan) return null;

      const planEntitlements = await db
        .select()
        .from(entitlements)
        .where(eq(entitlements.planId, planId));

      return {
        ...plan,
        entitlements: planEntitlements,
      };
    } catch (error) {
      logger.error('Error fetching plan with entitlements:', error);
      throw error;
    }
  }

  /**
   * Get all active plans with their prices
   */
  async getActivePlans() {
    try {
      const result = await db
        .select({
          plan: plans,
          price: prices,
        })
        .from(plans)
        .leftJoin(prices, eq(plans.id, prices.planId))
        .where(and(eq(plans.isActive, true), eq(prices.isActive, true)))
        .orderBy(plans.displayOrder);

      // Group prices by plan
      const plansMap = new Map();
      result.forEach(({ plan, price }: any) => {
        if (!plansMap.has(plan.id)) {
          plansMap.set(plan.id, { ...plan, prices: [] });
        }
        if (price) {
          plansMap.get(plan.id).prices.push(price);
        }
      });

      return Array.from(plansMap.values());
    } catch (error) {
      logger.error('Error fetching active plans:', error);
      throw error;
    }
  }

  /**
   * Get price by ID
   */
  async getPriceById(priceId: string) {
    try {
      const [price] = await db
        .select()
        .from(prices)
        .where(and(eq(prices.id, priceId), eq(prices.isActive, true)));
      return price || null;
    } catch (error) {
      logger.error('Error fetching price by ID:', error);
      throw error;
    }
  }

  /**
   * Create invoice
   */
  async createInvoice(data: {
    subscriptionId: string;
    userId: string;
    provider: string;
    providerInvoiceId: string;
    invoiceNumber?: string;
    status: InvoiceStatus;
    currency: string;
    subtotalCents: number;
    taxCents: number;
    totalCents: number;
    taxRate?: number;
    taxDetails?: any;
    dueDate?: Date;
    paidAt?: Date;
    periodStart: Date;
    periodEnd: Date;
    billingReason?: string;
    metadata?: Record<string, any>;
  }) {
    try {
      const [invoice] = await db.insert(invoices).values(data).returning();
      return invoice;
    } catch (error) {
      logger.error('Error creating invoice:', error);
      throw error;
    }
  }

  /**
   * Update invoice status
   */
  async updateInvoice(
    invoiceId: string,
    data: Partial<{
      status: InvoiceStatus;
      paidAt: Date;
      metadata: Record<string, any>;
    }>
  ) {
    try {
      const [updated] = await db
        .update(invoices)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(invoices.id, invoiceId))
        .returning();
      return updated;
    } catch (error) {
      logger.error('Error updating invoice:', error);
      throw error;
    }
  }

  /**
   * Get invoice by provider invoice ID
   */
  async getInvoiceByProviderId(providerInvoiceId: string) {
    try {
      const [invoice] = await db
        .select()
        .from(invoices)
        .where(eq(invoices.providerInvoiceId, providerInvoiceId));
      return invoice || null;
    } catch (error) {
      logger.error('Error fetching invoice by provider ID:', error);
      throw error;
    }
  }

  /**
   * Get user invoices
   */
  async getUserInvoices(userId: string, limit: number = 10) {
    try {
      return await db
        .select()
        .from(invoices)
        .where(eq(invoices.userId, userId))
        .orderBy(desc(invoices.createdAt))
        .limit(limit);
    } catch (error) {
      logger.error('Error fetching user invoices:', error);
      throw error;
    }
  }

  /**
   * Create payment
   */
  async createPayment(data: {
    invoiceId: string;
    userId: string;
    provider: string;
    providerPaymentId: string;
    status: PaymentStatus;
    currency: string;
    amountCents: number;
    paymentMethod?: string;
    paymentMethodDetails?: any;
    failureReason?: string;
    capturedAt?: Date;
    metadata?: Record<string, any>;
  }) {
    try {
      const [payment] = await db.insert(payments).values(data).returning();
      return payment;
    } catch (error) {
      logger.error('Error creating payment:', error);
      throw error;
    }
  }

  /**
   * Update payment status
   */
  async updatePayment(
    paymentId: string,
    data: Partial<{
      status: PaymentStatus;
      capturedAt: Date;
      refundedAt: Date;
      failureReason: string;
      metadata: Record<string, any>;
    }>
  ) {
    try {
      const [updated] = await db
        .update(payments)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(payments.id, paymentId))
        .returning();
      return updated;
    } catch (error) {
      logger.error('Error updating payment:', error);
      throw error;
    }
  }

  /**
   * Record webhook event (for idempotency)
   */
  async recordWebhookEvent(data: {
    provider: string;
    eventId: string;
    eventType: string;
    payload: Record<string, any>;
  }) {
    try {
      const [event] = await db.insert(webhookEvents).values(data).returning();
      return event;
    } catch (error) {
      // If unique constraint violation, event already processed
      if (error instanceof Error && error.message.includes('unique')) {
        logger.info(`Webhook event ${data.eventId} already processed`);
        return null;
      }
      logger.error('Error recording webhook event:', error);
      throw error;
    }
  }

  /**
   * Mark webhook as processed
   */
  async markWebhookProcessed(eventId: string, success: boolean, failureReason?: string) {
    try {
      const [updated] = await db
        .update(webhookEvents)
        .set({
          processedAt: success ? new Date() : null,
          failureReason: failureReason || null,
          retryCount: sql`${webhookEvents.retryCount} + 1`,
        })
        .where(eq(webhookEvents.id, eventId))
        .returning();
      return updated;
    } catch (error) {
      logger.error('Error marking webhook as processed:', error);
      throw error;
    }
  }

  /**
   * Check if webhook was already processed
   */
  async isWebhookProcessed(provider: string, eventId: string): Promise<boolean> {
    try {
      const [event] = await db
        .select()
        .from(webhookEvents)
        .where(
          and(
            eq(webhookEvents.provider, provider),
            eq(webhookEvents.eventId, eventId),
            isNull(webhookEvents.processedAt)
          )
        );
      return !event; // If event exists and not processed, return false
    } catch (error) {
      logger.error('Error checking webhook processing status:', error);
      return false;
    }
  }

  /**
   * Track feature usage
   */
  async trackUsage(data: {
    userId: string;
    subscriptionId?: string;
    featureKey: string;
    usageValue: number;
    periodStart: Date;
    periodEnd: Date;
    metadata?: Record<string, any>;
  }) {
    try {
      const [usage] = await db.insert(usageTracking).values(data).returning();
      return usage;
    } catch (error) {
      logger.error('Error tracking usage:', error);
      throw error;
    }
  }

  /**
   * Get usage for a feature in a period
   */
  async getUsage(
    userId: string,
    featureKey: string,
    periodStart: Date,
    periodEnd: Date
  ) {
    try {
      const result = await db
        .select({
          totalUsage: sql<number>`sum(${usageTracking.usageValue})`,
        })
        .from(usageTracking)
        .where(
          and(
            eq(usageTracking.userId, userId),
            eq(usageTracking.featureKey, featureKey),
            gte(usageTracking.periodStart, periodStart),
            lte(usageTracking.periodEnd, periodEnd)
          )
        );

      return result[0]?.totalUsage || 0;
    } catch (error) {
      logger.error('Error fetching usage:', error);
      throw error;
    }
  }

  /**
   * Get subscriptions expiring soon (for renewal reminders)
   */
  async getExpiringSubscriptions(daysAhead: number = 7) {
    try {
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + daysAhead);

      return await db
        .select({
          subscription: subscriptions,
          plan: plans,
        })
        .from(subscriptions)
        .leftJoin(plans, eq(subscriptions.planId, plans.id))
        .where(
          and(
            or(
              eq(subscriptions.status, 'active'),
              eq(subscriptions.status, 'trialing')
            ),
            lte(subscriptions.currentPeriodEnd, expiryDate)
          )
        );
    } catch (error) {
      logger.error('Error fetching expiring subscriptions:', error);
      throw error;
    }
  }

  /**
   * Get past due subscriptions
   */
  async getPastDueSubscriptions() {
    try {
      return await db
        .select({
          subscription: subscriptions,
          plan: plans,
        })
        .from(subscriptions)
        .leftJoin(plans, eq(subscriptions.planId, plans.id))
        .where(eq(subscriptions.status, 'past_due'));
    } catch (error) {
      logger.error('Error fetching past due subscriptions:', error);
      throw error;
    }
  }
}

export const subscriptionRepository = new SubscriptionRepository();
