/**
 * Subscription Service
 * Business logic for subscription management, payment processing, and access control
 */
import { subscriptionRepository } from './subscriptions.repository';
import { razorpayClient, calculateGST, formatAmountForRazorpay } from '../config/razorpay';
import { config } from '../config/env';
import logger from '../config/logger';
import type {
  SubscriptionState,
  CheckAccessResult,
  CreateSubscriptionRequest,
  CreateSubscriptionResponse,
  RazorpayWebhookEvent,
  PlanCode,
} from '../types/subscription.types';

export class SubscriptionService {
  /**
   * Get user's subscription state with entitlements
   */
  async getUserSubscriptionState(userId: string): Promise<SubscriptionState> {
    try {
      const subscription = await subscriptionRepository.getUserSubscription(userId);

      // If no subscription, return free tier
      if (!subscription || !subscription.subscription || !subscription.plan) {
        return this.getFreeTierState();
      }

      const { subscription: sub, plan, price } = subscription;

      // Check if subscription is incomplete (no payment method added yet)
      if (sub.status === 'incomplete' || sub.status === 'created') {
        return {
          state: 'incomplete' as any,
          planCode: plan.code as PlanCode,
          planName: plan.name,
          features: [],
          entitlements: {},
          requiresPaymentMethod: true,
          hostedUrl: sub.metadata?.razorpayShortUrl,
          cancelAtPeriodEnd: false,
        };
      }

      // Check if trial is active
      const isTrialing =
        sub.status === 'trialing' &&
        sub.trialEnd &&
        new Date(sub.trialEnd) > new Date();

      // Calculate trial days remaining
      let trialDaysRemaining: number | undefined;
      if (isTrialing && sub.trialEnd) {
        const daysRemaining = Math.ceil(
          (new Date(sub.trialEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        );
        trialDaysRemaining = Math.max(0, daysRemaining);
      }

      // Get entitlements
      const planWithEntitlements = await subscriptionRepository.getPlanWithEntitlements(
        plan.id
      );
      const entitlementsMap: Record<string, any> = {};
      planWithEntitlements?.entitlements.forEach((ent: any) => {
        entitlementsMap[ent.key] = ent.value;
      });

      // Determine state
      let state: SubscriptionState['state'];
      if (sub.status === 'canceled' || sub.status === 'incomplete_expired') {
        state = 'canceled';
      } else if (sub.status === 'past_due') {
        // Check grace period
        const gracePeriodEnd = new Date(sub.currentPeriodEnd);
        gracePeriodEnd.setDate(
          gracePeriodEnd.getDate() + config.subscription.gracePeriodDays
        );
        state = new Date() > gracePeriodEnd ? 'blocked' : 'past_due';
      } else if (isTrialing) {
        state = 'trial';
      } else if (sub.status === 'active') {
        state = 'active';
      } else {
        state = 'blocked';
      }

      return {
        state,
        planCode: plan.code as PlanCode,
        planName: plan.name,
        features: plan.features || [],
        entitlements: entitlementsMap,
        trialDaysRemaining,
        currentPeriodStart: sub.currentPeriodStart,
        currentPeriodEnd: sub.currentPeriodEnd,
        cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      };
    } catch (error) {
      logger.error('Error getting user subscription state:', error);
      // Return free tier on error to avoid blocking access
      return this.getFreeTierState();
    }
  }

  /**
   * Get free tier state
   */
  private getFreeTierState(): SubscriptionState {
    return {
      state: 'free',
      planCode: 'FREE',
      planName: 'Free',
      features: ['Free content access', 'Basic mock tests'],
      entitlements: {
        free_content: { enabled: true },
        live_proctoring: { enabled: false },
        live_classes: { enabled: false },
        doubt_forum: { enabled: false },
        certificates: { enabled: false },
        max_tests_per_month: { limit: 3 },
      },
      cancelAtPeriodEnd: false,
    };
  }

  /**
   * Check access to a feature
   */
  async checkAccess(
    userId: string,
    feature: string,
    requiredEntitlement?: { enabled?: boolean; limit?: number }
  ): Promise<CheckAccessResult> {
    try {
      const subscriptionState = await this.getUserSubscriptionState(userId);

      // If feature is free tier enabled, allow access
      if (feature === 'free_content' && subscriptionState.entitlements.free_content?.enabled) {
        return {
          hasAccess: true,
          subscriptionState,
        };
      }

      // Check if user is blocked or has incomplete subscription
      if (subscriptionState.state === 'blocked' || subscriptionState.state === 'canceled') {
        return {
          hasAccess: false,
          reason: 'Subscription is inactive. Please renew to continue.',
          requiresUpgrade: true,
          subscriptionState,
        };
      }

      // Check if subscription is incomplete (no payment method)
      if ((subscriptionState as any).state === 'incomplete') {
        return {
          hasAccess: false,
          reason: 'Please complete your payment setup to access this feature.',
          requiresUpgrade: true,
          requiresPaymentMethod: true,
          subscriptionState,
        };
      }

      // Check specific entitlement
      if (requiredEntitlement) {
        const userEntitlement = subscriptionState.entitlements[feature];

        if (requiredEntitlement.enabled && !userEntitlement?.enabled) {
          return {
            hasAccess: false,
            reason: `This feature requires ${subscriptionState.state === 'free' ? 'a paid subscription' : 'an upgrade'}.`,
            requiresUpgrade: true,
            subscriptionState,
          };
        }

        if (
          requiredEntitlement.limit &&
          userEntitlement?.limit &&
          userEntitlement.limit < requiredEntitlement.limit
        ) {
          return {
            hasAccess: false,
            reason: `You have reached your ${feature} limit. Please upgrade for more.`,
            requiresUpgrade: true,
            subscriptionState,
          };
        }
      }

      return {
        hasAccess: true,
        subscriptionState,
      };
    } catch (error) {
      logger.error('Error checking access:', error);
      // Fail open for free tier features
      const subscriptionState = this.getFreeTierState();
      return {
        hasAccess: feature === 'free_content',
        subscriptionState,
      };
    }
  }

  /**
   * Check access to content (tests, courses)
   */
  async checkContentAccess(
    userId: string,
    contentType: 'test' | 'course',
    enableFreeTier: boolean,
    requiresPro: boolean = false
  ): Promise<CheckAccessResult> {
    const subscriptionState = await this.getUserSubscriptionState(userId);

    // If content is free tier, allow access
    if (enableFreeTier) {
      return {
        hasAccess: true,
        subscriptionState,
      };
    }

    // Check if content requires pro features
    if (requiresPro) {
      const hasProAccess = ['trial', 'active', 'past_due'].includes(subscriptionState.state);
      return {
        hasAccess: hasProAccess,
        reason: hasProAccess
          ? undefined
          : 'This content requires a Pro subscription for features like live proctoring.',
        requiresUpgrade: !hasProAccess,
        subscriptionState,
      };
    }

    // Check if subscription is incomplete
    if ((subscriptionState as any).state === 'incomplete') {
      return {
        hasAccess: false,
        reason: 'Please complete your payment setup to access this content.',
        requiresUpgrade: true,
        requiresPaymentMethod: true,
        subscriptionState,
      };
    }

    // General paid content access
    const hasAccess = subscriptionState.state !== 'free' && subscriptionState.state !== 'blocked';
    return {
      hasAccess,
      reason: hasAccess ? undefined : 'This content requires a subscription.',
      requiresUpgrade: !hasAccess,
      subscriptionState,
    };
  }

  /**
   * Get all available plans with prices
   */
  async getAvailablePlans() {
    try {
      return await subscriptionRepository.getActivePlans();
    } catch (error) {
      logger.error('Error fetching available plans:', error);
      throw error;
    }
  }

  /**
   * Create a new subscription
   */
  async createSubscription(
    request: CreateSubscriptionRequest
  ): Promise<CreateSubscriptionResponse> {
    try {
      const { userId, priceId, customerEmail, customerName, metadata } = request;

      // Get price and plan details
      const price = await subscriptionRepository.getPriceById(priceId);
      if (!price) {
        throw new Error('Invalid price ID');
      }

      const plan = await subscriptionRepository.getPlanByCode(
        (await subscriptionRepository.getPlanWithEntitlements(price.planId))?.code || ''
      );

      if (!plan) {
        throw new Error('Plan not found');
      }

      // Check for existing subscription
      const existingSubscription = await subscriptionRepository.getUserSubscription(userId);
      
      // INDUSTRY STANDARD: Reuse incomplete/created subscriptions
      if (existingSubscription?.subscription) {
        const existingSub = existingSubscription.subscription;
        
        // If subscription is incomplete/created and for the same plan
        if (
          (existingSub.status === 'created' || existingSub.status === 'incomplete') &&
          existingSub.priceId === priceId
        ) {
          // Check if subscription is not expired (24 hours)
          const createdAt = new Date(existingSub.createdAt);
          const hoursSinceCreation = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);
          
          if (hoursSinceCreation < 24) {
            // Reuse existing incomplete subscription
            logger.info(
              `Reusing existing incomplete subscription ${existingSub.id} for user ${userId}`
            );
            
            return {
              subscriptionId: existingSub.id,
              hostedUrl: existingSub.metadata?.razorpayShortUrl,
              status: existingSub.status as any,
            };
          } else {
            // Expired incomplete subscription - cancel it and create new
            logger.info(
              `Canceling expired incomplete subscription ${existingSub.id} (${hoursSinceCreation.toFixed(1)} hours old)`
            );
            
            if (existingSub.providerSubscriptionId) {
              try {
                await razorpayClient.subscriptions.cancel(
                  existingSub.providerSubscriptionId,
                  false
                );
              } catch (error) {
                logger.warn('Failed to cancel expired subscription in Razorpay:', error);
              }
            }
            
            await subscriptionRepository.updateSubscription(existingSub.id, {
              status: 'incomplete_expired',
              endedAt: new Date(),
            });
          }
        }
        
        // Handle active subscriptions (upgrade/downgrade scenario)
        if (
          existingSub.status === 'active' ||
          existingSub.status === 'trialing' ||
          existingSub.status === 'past_due' ||
          existingSub.status === 'authenticated'
        ) {
          // If trying to subscribe to same plan, return existing subscription
          if (existingSub.priceId === priceId) {
            logger.info(
              `User ${userId} already has this subscription. Returning existing subscription.`
            );
            return {
              subscriptionId: existingSub.id,
              hostedUrl: existingSub.metadata?.razorpayShortUrl,
              status: existingSub.status as any,
            };
          }
          
          // Different plan = Upgrade/Downgrade scenario
          logger.info(
            `User ${userId} requesting plan change from ${existingSub.priceId} to ${priceId}`
          );
          
          // Check if upgrade or downgrade
          const existingPrice = await subscriptionRepository.getPriceById(existingSub.priceId);
          const isUpgrade = existingPrice && price.amountCents > existingPrice.amountCents;
          
          // Cancel existing subscription in Razorpay
          if (existingSub.providerSubscriptionId) {
            try {
              // Cancel immediately for plan change
              await razorpayClient.subscriptions.cancel(
                existingSub.providerSubscriptionId,
                false // Cancel immediately, not at period end
              );
              logger.info(
                `Canceled existing subscription ${existingSub.providerSubscriptionId} for plan change`
              );
            } catch (error) {
              logger.error('Failed to cancel existing subscription in Razorpay:', error);
              throw new Error('Failed to process plan change. Please try again.');
            }
          }
          
          // Update existing subscription status
          await subscriptionRepository.updateSubscription(existingSub.id, {
            status: 'canceled',
            canceledAt: new Date(),
            endedAt: new Date(),
            metadata: {
              ...existingSub.metadata,
              cancelReason: 'plan_change',
              upgradedTo: isUpgrade ? priceId : undefined,
              downgradedTo: !isUpgrade ? priceId : undefined,
            },
          });
          
          logger.info(
            `Proceeding to create new subscription for ${isUpgrade ? 'upgrade' : 'downgrade'}`
          );
          // Continue to create new subscription below
        }
      }

      // Create or get Razorpay customer
      let customerId: string;
      
      if (existingSubscription?.subscription?.providerCustomerId) {
        customerId = existingSubscription.subscription.providerCustomerId;
      } else {
        const customer = await razorpayClient.customers.create({
          name: customerName || '',
          email: customerEmail || '',
          notes: {
            userId,
          },
        });
        customerId = customer.id;
      }

      // Create Razorpay subscription
      const razorpaySubscription: any = await razorpayClient.subscriptions.create({
        plan_id: price.razorpayPlanId!,
        customer_id: customerId,
        total_count: 0, // 0 for infinite
        quantity: 1,
        customer_notify: 1,
        notes: {
          userId,
          planId: plan.id,
          priceId: price.id,
          ...metadata,
        },
      } as any);

      // Calculate period dates
      const currentPeriodStart = new Date(razorpaySubscription.start_at * 1000);
      const currentPeriodEnd = new Date(razorpaySubscription.current_end * 1000);
      const trialEnd = price.trialDays > 0
        ? new Date(Date.now() + price.trialDays * 24 * 60 * 60 * 1000)
        : undefined;

      // Create subscription in database with 'created' status
      // Will be updated to 'authenticated' -> 'trialing'/'active' after payment method is added
      const subscription = await subscriptionRepository.createSubscription({
        userId,
        planId: plan.id,
        priceId: price.id,
        provider: 'razorpay',
        providerCustomerId: customerId,
        providerSubscriptionId: razorpaySubscription.id,
        status: 'created', // Will be updated by webhook when payment method is added
        trialStart: undefined, // Will be set when subscription is authenticated
        trialEnd: price.trialDays > 0 ? trialEnd : undefined,
        currentPeriodStart,
        currentPeriodEnd,
        metadata: {
          ...metadata,
          razorpayShortUrl: razorpaySubscription.short_url,
          hasTrial: price.trialDays > 0,
          trialDays: price.trialDays,
        },
      });

      logger.info(`Created subscription ${subscription.id} for user ${userId}`);

      return {
        subscriptionId: subscription.id,
        hostedUrl: razorpaySubscription.short_url,
        status: subscription.status as any,
      };
    } catch (error) {
      logger.error('Error creating subscription:', error);
      throw error;
    }
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(userId: string, cancelAtPeriodEnd: boolean = true) {
    try {
      const subscription = await subscriptionRepository.getUserSubscription(userId);
      if (!subscription || !subscription.subscription) {
        throw new Error('No subscription found');
      }

      const { subscription: sub } = subscription;

      // Validate subscription can be canceled
      if (sub.status === 'created' || sub.status === 'incomplete') {
        // Incomplete subscriptions should be expired, not canceled
        logger.info(
          `Expiring incomplete subscription ${sub.id} instead of canceling`
        );
        
        if (sub.providerSubscriptionId) {
          try {
            await razorpayClient.subscriptions.cancel(sub.providerSubscriptionId, false);
          } catch (error) {
            logger.warn('Failed to cancel incomplete subscription in Razorpay:', error);
          }
        }
        
        const updated = await subscriptionRepository.updateSubscription(sub.id, {
          status: 'incomplete_expired',
          canceledAt: new Date(),
          endedAt: new Date(),
          metadata: {
            ...sub.metadata,
            cancelReason: 'user_requested',
          },
        });
        
        return updated;
      }

      // Only active/trialing/authenticated/past_due subscriptions can be canceled
      if (
        sub.status !== 'active' &&
        sub.status !== 'trialing' &&
        sub.status !== 'authenticated' &&
        sub.status !== 'past_due'
      ) {
        throw new Error(
          `Cannot cancel subscription with status: ${sub.status}. Subscription is already ended.`
        );
      }

      if (sub.providerSubscriptionId) {
        // Cancel in Razorpay
        await razorpayClient.subscriptions.cancel(sub.providerSubscriptionId, cancelAtPeriodEnd);
      }

      // Update in database
      const updated = await subscriptionRepository.updateSubscription(sub.id, {
        cancelAtPeriodEnd,
        canceledAt: new Date(),
        ...(cancelAtPeriodEnd ? {} : { status: 'canceled', endedAt: new Date() }),
        metadata: {
          ...sub.metadata,
          cancelReason: 'user_requested',
        },
      });

      logger.info(
        `Canceled subscription ${sub.id} for user ${userId} (${cancelAtPeriodEnd ? 'at period end' : 'immediately'})`
      );
      return updated;
    } catch (error) {
      logger.error('Error canceling subscription:', error);
      throw error;
    }
  }

  /**
   * Reactivate canceled subscription
   */
  async reactivateSubscription(userId: string) {
    try {
      const subscription = await subscriptionRepository.getUserSubscription(userId);
      if (!subscription || !subscription.subscription) {
        throw new Error('No subscription found');
      }

      const { subscription: sub } = subscription;

      if (!sub.cancelAtPeriodEnd) {
        throw new Error('Subscription is not set to cancel');
      }

      // Resume in Razorpay (if supported) or update database
      const updated = await subscriptionRepository.updateSubscription(sub.id, {
        cancelAtPeriodEnd: false,
        canceledAt: null as any,
      });

      logger.info(`Reactivated subscription ${sub.id} for user ${userId}`);
      return updated;
    } catch (error) {
      logger.error('Error reactivating subscription:', error);
      throw error;
    }
  }

  /**
   * Process Razorpay webhook event
   */
  async processWebhook(event: RazorpayWebhookEvent) {
    try {
      // Record webhook event for idempotency
      const recorded = await subscriptionRepository.recordWebhookEvent({
        provider: 'razorpay',
        eventId: `${event.event}_${event.payload.subscription?.entity.id || event.payload.payment?.entity.id}_${event.created_at}`,
        eventType: event.event,
        payload: event as any,
      });

      if (!recorded) {
        logger.info(`Webhook event already processed: ${event.event}`);
        return;
      }

      logger.info(`Processing webhook event: ${event.event}`);

      // Handle different event types
      switch (event.event) {
        case 'subscription.authenticated':
          await this.handleSubscriptionAuthenticated(event);
          break;
        case 'subscription.activated':
          await this.handleSubscriptionActivated(event);
          break;
        case 'subscription.charged':
          await this.handleSubscriptionCharged(event);
          break;
        case 'subscription.completed':
          await this.handleSubscriptionCompleted(event);
          break;
        case 'subscription.cancelled':
          await this.handleSubscriptionCanceled(event);
          break;
        case 'subscription.paused':
          await this.handleSubscriptionPaused(event);
          break;
        case 'subscription.resumed':
          await this.handleSubscriptionResumed(event);
          break;
        case 'payment.failed':
          await this.handlePaymentFailed(event);
          break;
        case 'invoice.paid':
          await this.handleInvoicePaid(event);
          break;
        default:
          logger.warn(`Unhandled webhook event type: ${event.event}`);
      }

      // Mark as processed
      await subscriptionRepository.markWebhookProcessed(recorded.id, true);
      logger.info(`Successfully processed webhook event: ${event.event}`);
    } catch (error) {
      logger.error('Error processing webhook:', error);
      throw error;
    }
  }

  private async handleSubscriptionAuthenticated(event: RazorpayWebhookEvent) {
    const razorpaySub = event.payload.subscription?.entity;
    if (!razorpaySub) return;

    const subscription = await subscriptionRepository.getSubscriptionByProviderId(
      'razorpay',
      razorpaySub.id
    );

    if (subscription?.subscription) {
      const hasTrial = subscription.subscription.metadata?.hasTrial;
      const trialDays = subscription.subscription.metadata?.trialDays || 0;
      
      // Calculate trial dates if applicable
      const now = new Date();
      const trialEnd = hasTrial && trialDays > 0
        ? new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000)
        : undefined;

      // Update subscription to authenticated status
      // If trial exists, set to 'trialing', otherwise 'active'
      await subscriptionRepository.updateSubscription(subscription.subscription.id, {
        status: hasTrial ? 'authenticated' : 'active',
        trialStart: hasTrial ? now : undefined,
        trialEnd: trialEnd,
        currentPeriodStart: new Date(razorpaySub.current_start * 1000),
        currentPeriodEnd: new Date(razorpaySub.current_end * 1000),
      });

      logger.info(
        `Subscription ${subscription.subscription.id} authenticated. Status: ${hasTrial ? 'trialing' : 'active'}`
      );
    }
  }

  private async handleSubscriptionActivated(event: RazorpayWebhookEvent) {
    const razorpaySub = event.payload.subscription?.entity;
    if (!razorpaySub) return;

    const subscription = await subscriptionRepository.getSubscriptionByProviderId(
      'razorpay',
      razorpaySub.id
    );

    if (subscription?.subscription) {
      // Determine if this is trial activation or regular activation
      const hasTrial = subscription.subscription.metadata?.hasTrial;
      const currentStatus = subscription.subscription.status;
      
      // If coming from authenticated and has trial, set to trialing
      // Otherwise set to active
      const newStatus = (currentStatus === 'authenticated' && hasTrial) ? 'trialing' : 'active';
      
      await subscriptionRepository.updateSubscription(subscription.subscription.id, {
        status: newStatus,
        currentPeriodStart: new Date(razorpaySub.current_start * 1000),
        currentPeriodEnd: new Date(razorpaySub.current_end * 1000),
      });

      logger.info(
        `Subscription ${subscription.subscription.id} activated with status: ${newStatus}`
      );
    }
  }

  private async handleSubscriptionCharged(event: RazorpayWebhookEvent) {
    const razorpaySub = event.payload.subscription?.entity;
    const razorpayPayment = event.payload.payment?.entity;
    if (!razorpaySub || !razorpayPayment) return;

    const subscription = await subscriptionRepository.getSubscriptionByProviderId(
      'razorpay',
      razorpaySub.id
    );

    if (subscription?.subscription) {
      // Update subscription period
      await subscriptionRepository.updateSubscription(subscription.subscription.id, {
        status: 'active',
        currentPeriodStart: new Date(razorpaySub.current_start * 1000),
        currentPeriodEnd: new Date(razorpaySub.current_end * 1000),
      });

      // Create invoice if not exists
      const existingInvoice = razorpayPayment.invoice_id
        ? await subscriptionRepository.getInvoiceByProviderId(razorpayPayment.invoice_id)
        : null;

      if (!existingInvoice) {
        const { baseAmount, gstAmount, totalAmount } = calculateGST(razorpayPayment.amount);
        
        const invoice = await subscriptionRepository.createInvoice({
          subscriptionId: subscription.subscription.id,
          userId: subscription.subscription.userId,
          provider: 'razorpay',
          providerInvoiceId: razorpayPayment.invoice_id || razorpayPayment.id,
          status: 'paid',
          currency: razorpayPayment.currency.toUpperCase(),
          subtotalCents: baseAmount,
          taxCents: gstAmount,
          totalCents: totalAmount,
          paidAt: new Date(razorpayPayment.created_at * 1000),
          periodStart: new Date(razorpaySub.current_start * 1000),
          periodEnd: new Date(razorpaySub.current_end * 1000),
          billingReason: 'subscription_cycle',
        });

        // Create payment record
        await subscriptionRepository.createPayment({
          invoiceId: invoice.id,
          userId: subscription.subscription.userId,
          provider: 'razorpay',
          providerPaymentId: razorpayPayment.id,
          status: 'captured',
          currency: razorpayPayment.currency.toUpperCase(),
          amountCents: razorpayPayment.amount,
          paymentMethod: razorpayPayment.method,
          capturedAt: new Date(razorpayPayment.created_at * 1000),
        });
      }
    }
  }

  private async handleSubscriptionCompleted(event: RazorpayWebhookEvent) {
    const razorpaySub = event.payload.subscription?.entity;
    if (!razorpaySub) return;

    const subscription = await subscriptionRepository.getSubscriptionByProviderId(
      'razorpay',
      razorpaySub.id
    );

    if (subscription?.subscription) {
      await subscriptionRepository.updateSubscription(subscription.subscription.id, {
        status: 'canceled',
        endedAt: new Date(),
      });
    }
  }

  private async handleSubscriptionCanceled(event: RazorpayWebhookEvent) {
    const razorpaySub = event.payload.subscription?.entity;
    if (!razorpaySub) return;

    const subscription = await subscriptionRepository.getSubscriptionByProviderId(
      'razorpay',
      razorpaySub.id
    );

    if (subscription?.subscription) {
      await subscriptionRepository.updateSubscription(subscription.subscription.id, {
        status: 'canceled',
        canceledAt: new Date(),
        endedAt: razorpaySub.ended_at ? new Date(razorpaySub.ended_at * 1000) : new Date(),
      });
    }
  }

  private async handleSubscriptionPaused(event: RazorpayWebhookEvent) {
    const razorpaySub = event.payload.subscription?.entity;
    if (!razorpaySub) return;

    const subscription = await subscriptionRepository.getSubscriptionByProviderId(
      'razorpay',
      razorpaySub.id
    );

    if (subscription?.subscription) {
      await subscriptionRepository.updateSubscription(subscription.subscription.id, {
        status: 'past_due',
      });
    }
  }

  private async handleSubscriptionResumed(event: RazorpayWebhookEvent) {
    const razorpaySub = event.payload.subscription?.entity;
    if (!razorpaySub) return;

    const subscription = await subscriptionRepository.getSubscriptionByProviderId(
      'razorpay',
      razorpaySub.id
    );

    if (subscription?.subscription) {
      await subscriptionRepository.updateSubscription(subscription.subscription.id, {
        status: 'active',
      });
    }
  }

  private async handlePaymentFailed(event: RazorpayWebhookEvent) {
    const razorpayPayment = event.payload.payment?.entity;
    if (!razorpayPayment) return;

    // Mark subscription as past_due
    if (razorpayPayment.invoice_id) {
      const invoice = await subscriptionRepository.getInvoiceByProviderId(
        razorpayPayment.invoice_id
      );
      if (invoice) {
        const subscription = await subscriptionRepository.getUserSubscription(invoice.userId);
        if (subscription?.subscription) {
          await subscriptionRepository.updateSubscription(subscription.subscription.id, {
            status: 'past_due',
          });
        }
      }
    }
  }

  private async handleInvoicePaid(event: RazorpayWebhookEvent) {
    const razorpayInvoice = event.payload.invoice?.entity;
    if (!razorpayInvoice) return;

    const invoice = await subscriptionRepository.getInvoiceByProviderId(razorpayInvoice.id);
    if (invoice) {
      await subscriptionRepository.updateInvoice(invoice.id, {
        status: 'paid',
        paidAt: razorpayInvoice.paid_at
          ? new Date(razorpayInvoice.paid_at * 1000)
          : new Date(),
      });
    }
  }

  /**
   * Get user invoices
   */
  async getUserInvoices(userId: string, limit: number = 10) {
    try {
      return await subscriptionRepository.getUserInvoices(userId, limit);
    } catch (error) {
      logger.error('Error fetching user invoices:', error);
      throw error;
    }
  }
}

export const subscriptionService = new SubscriptionService();
