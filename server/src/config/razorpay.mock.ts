/**
 * Mock Razorpay Client
 * Simulates Razorpay API for development/testing when real credentials are not available
 */
import crypto from 'crypto';
import logger from './logger';

/**
 * Mock Razorpay Customer Interface
 */
interface MockCustomer {
  id: string;
  entity: 'customer';
  name: string;
  email: string;
  contact: string | null;
  gstin: string | null;
  notes: Record<string, any>;
  created_at: number;
}

/**
 * Mock Razorpay Subscription Interface
 */
interface MockSubscription {
  id: string;
  entity: 'subscription';
  plan_id: string;
  customer_id: string;
  status: string;
  current_start: number;
  current_end: number;
  ended_at: number | null;
  quantity: number;
  notes: Record<string, any>;
  charge_at: number;
  start_at: number;
  end_at: number;
  auth_attempts: number;
  total_count: number;
  paid_count: number;
  customer_notify: number;
  created_at: number;
  expire_by: number | null;
  short_url: string;
  has_scheduled_changes: boolean;
  change_scheduled_at: number | null;
  remaining_count: number;
}

/**
 * Mock Razorpay Plan Interface
 */
interface MockPlan {
  id: string;
  entity: 'plan';
  interval: number;
  period: 'daily' | 'weekly' | 'monthly' | 'yearly';
  item: {
    id: string;
    active: boolean;
    name: string;
    description: string;
    amount: number;
    unit_amount: number;
    currency: string;
    type: string;
    unit: string | null;
    tax_inclusive: boolean;
    hsn_code: string | null;
    sac_code: string | null;
    tax_rate: number | null;
    tax_id: string | null;
    tax_group_id: string | null;
    created_at: number;
    updated_at: number;
  };
  notes: Record<string, any>;
  created_at: number;
}

/**
 * Mock in-memory storage
 */
class MockRazorpayStorage {
  private customers: Map<string, MockCustomer> = new Map();
  private subscriptions: Map<string, MockSubscription> = new Map();
  private plans: Map<string, MockPlan> = new Map();

  // Customer methods
  getCustomer(id: string): MockCustomer | undefined {
    return this.customers.get(id);
  }

  setCustomer(customer: MockCustomer): void {
    this.customers.set(customer.id, customer);
  }

  // Subscription methods
  getSubscription(id: string): MockSubscription | undefined {
    return this.subscriptions.get(id);
  }

  setSubscription(subscription: MockSubscription): void {
    this.subscriptions.set(subscription.id, subscription);
  }

  getAllSubscriptions(): MockSubscription[] {
    return Array.from(this.subscriptions.values());
  }

  // Plan methods
  getPlan(id: string): MockPlan | undefined {
    return this.plans.get(id);
  }

  setPlan(plan: MockPlan): void {
    this.plans.set(plan.id, plan);
  }
}

const storage = new MockRazorpayStorage();

/**
 * Generate mock Razorpay ID
 */
function generateMockId(prefix: string): string {
  const random = crypto.randomBytes(10).toString('hex');
  return `${prefix}_${random}`;
}

/**
 * Mock Razorpay Customers API
 */
class MockCustomersAPI {
  async create(params: {
    name?: string;
    email?: string;
    contact?: string;
    notes?: Record<string, any>;
  }): Promise<MockCustomer> {
    logger.info('[MOCK RAZORPAY] Creating customer', params);

    const customer: MockCustomer = {
      id: generateMockId('cust'),
      entity: 'customer',
      name: params.name || '',
      email: params.email || '',
      contact: params.contact || null,
      gstin: null,
      notes: params.notes || {},
      created_at: Math.floor(Date.now() / 1000),
    };

    storage.setCustomer(customer);
    logger.info(`[MOCK RAZORPAY] Customer created: ${customer.id}`);
    return customer;
  }

  async fetch(customerId: string): Promise<MockCustomer> {
    logger.info(`[MOCK RAZORPAY] Fetching customer: ${customerId}`);
    const customer = storage.getCustomer(customerId);
    if (!customer) {
      throw new Error(`Customer ${customerId} not found`);
    }
    return customer;
  }

  async edit(
    customerId: string,
    params: {
      name?: string;
      email?: string;
      contact?: string;
      notes?: Record<string, any>;
    }
  ): Promise<MockCustomer> {
    logger.info(`[MOCK RAZORPAY] Editing customer: ${customerId}`, params);
    const customer = storage.getCustomer(customerId);
    if (!customer) {
      throw new Error(`Customer ${customerId} not found`);
    }

    const updated = {
      ...customer,
      name: params.name !== undefined ? params.name : customer.name,
      email: params.email !== undefined ? params.email : customer.email,
      contact: params.contact !== undefined ? params.contact : customer.contact,
      notes: params.notes !== undefined ? { ...customer.notes, ...params.notes } : customer.notes,
    };

    storage.setCustomer(updated);
    return updated;
  }
}

/**
 * Mock Razorpay Subscriptions API
 */
class MockSubscriptionsAPI {
  async create(params: {
    plan_id: string;
    customer_id: string;
    total_count?: number;
    quantity?: number;
    customer_notify?: number;
    notes?: Record<string, any>;
    start_at?: number;
  }): Promise<MockSubscription> {
    logger.info('[MOCK RAZORPAY] Creating subscription', params);

    const now = Math.floor(Date.now() / 1000);
    const startAt = params.start_at || now;
    
    // Calculate period end (default to 30 days for monthly)
    const periodEnd = startAt + 30 * 24 * 60 * 60;

    const subscription: MockSubscription = {
      id: generateMockId('sub'),
      entity: 'subscription',
      plan_id: params.plan_id,
      customer_id: params.customer_id,
      status: 'created',
      current_start: startAt,
      current_end: periodEnd,
      ended_at: null,
      quantity: params.quantity || 1,
      notes: params.notes || {},
      charge_at: startAt,
      start_at: startAt,
      end_at: 0,
      auth_attempts: 0,
      total_count: params.total_count || 0,
      paid_count: 0,
      customer_notify: params.customer_notify || 1,
      created_at: now,
      expire_by: null,
      short_url: `https://mock-razorpay.com/subscription/${generateMockId('short')}`,
      has_scheduled_changes: false,
      change_scheduled_at: null,
      remaining_count: params.total_count || 0,
    };

    storage.setSubscription(subscription);
    logger.info(`[MOCK RAZORPAY] Subscription created: ${subscription.id}`);
    
    // Simulate async activation after a delay
    setTimeout(() => {
      const sub = storage.getSubscription(subscription.id);
      if (sub && sub.status === 'created') {
        sub.status = 'active';
        storage.setSubscription(sub);
        logger.info(`[MOCK RAZORPAY] Subscription activated: ${subscription.id}`);
      }
    }, 2000);

    return subscription;
  }

  async fetch(subscriptionId: string): Promise<MockSubscription> {
    logger.info(`[MOCK RAZORPAY] Fetching subscription: ${subscriptionId}`);
    const subscription = storage.getSubscription(subscriptionId);
    if (!subscription) {
      throw new Error(`Subscription ${subscriptionId} not found`);
    }
    return subscription;
  }

  async cancel(subscriptionId: string, cancelAtCycleEnd: boolean = false): Promise<MockSubscription> {
    logger.info(`[MOCK RAZORPAY] Canceling subscription: ${subscriptionId}`, { cancelAtCycleEnd });
    const subscription = storage.getSubscription(subscriptionId);
    if (!subscription) {
      throw new Error(`Subscription ${subscriptionId} not found`);
    }

    if (cancelAtCycleEnd) {
      subscription.status = 'active';
      subscription.has_scheduled_changes = true;
      subscription.change_scheduled_at = subscription.current_end;
    } else {
      subscription.status = 'cancelled';
      subscription.ended_at = Math.floor(Date.now() / 1000);
    }

    storage.setSubscription(subscription);
    logger.info(`[MOCK RAZORPAY] Subscription cancelled: ${subscriptionId}`);
    return subscription;
  }

  async pause(subscriptionId: string, params: { pause_at?: 'now' | number }): Promise<MockSubscription> {
    logger.info(`[MOCK RAZORPAY] Pausing subscription: ${subscriptionId}`, params);
    const subscription = storage.getSubscription(subscriptionId);
    if (!subscription) {
      throw new Error(`Subscription ${subscriptionId} not found`);
    }

    subscription.status = 'paused';
    storage.setSubscription(subscription);
    logger.info(`[MOCK RAZORPAY] Subscription paused: ${subscriptionId}`);
    return subscription;
  }

  async resume(subscriptionId: string, params: { resume_at?: 'now' | number }): Promise<MockSubscription> {
    logger.info(`[MOCK RAZORPAY] Resuming subscription: ${subscriptionId}`, params);
    const subscription = storage.getSubscription(subscriptionId);
    if (!subscription) {
      throw new Error(`Subscription ${subscriptionId} not found`);
    }

    subscription.status = 'active';
    storage.setSubscription(subscription);
    logger.info(`[MOCK RAZORPAY] Subscription resumed: ${subscriptionId}`);
    return subscription;
  }

  async update(
    subscriptionId: string,
    params: {
      plan_id?: string;
      quantity?: number;
      remaining_count?: number;
      schedule_change_at?: 'cycle_end' | 'now';
    }
  ): Promise<MockSubscription> {
    logger.info(`[MOCK RAZORPAY] Updating subscription: ${subscriptionId}`, params);
    const subscription = storage.getSubscription(subscriptionId);
    if (!subscription) {
      throw new Error(`Subscription ${subscriptionId} not found`);
    }

    if (params.plan_id) subscription.plan_id = params.plan_id;
    if (params.quantity) subscription.quantity = params.quantity;
    if (params.remaining_count !== undefined) subscription.remaining_count = params.remaining_count;

    storage.setSubscription(subscription);
    logger.info(`[MOCK RAZORPAY] Subscription updated: ${subscriptionId}`);
    return subscription;
  }

  async fetchAll(params?: { count?: number; skip?: number }): Promise<{ items: MockSubscription[] }> {
    logger.info('[MOCK RAZORPAY] Fetching all subscriptions', params);
    const allSubscriptions = storage.getAllSubscriptions();
    const skip = params?.skip || 0;
    const count = params?.count || 10;
    const items = allSubscriptions.slice(skip, skip + count);
    return { items };
  }
}

/**
 * Mock Razorpay Plans API
 */
class MockPlansAPI {
  async fetch(planId: string): Promise<MockPlan> {
    logger.info(`[MOCK RAZORPAY] Fetching plan: ${planId}`);
    const plan = storage.getPlan(planId);
    if (!plan) {
      // Return a default plan for testing
      const defaultPlan: MockPlan = {
        id: planId,
        entity: 'plan',
        interval: 1,
        period: 'monthly',
        item: {
          id: generateMockId('item'),
          active: true,
          name: 'Mock Plan',
          description: 'Mock subscription plan for testing',
          amount: 99900, // ₹999.00
          unit_amount: 99900,
          currency: 'INR',
          type: 'plan',
          unit: null,
          tax_inclusive: false,
          hsn_code: null,
          sac_code: null,
          tax_rate: null,
          tax_id: null,
          tax_group_id: null,
          created_at: Math.floor(Date.now() / 1000),
          updated_at: Math.floor(Date.now() / 1000),
        },
        notes: {},
        created_at: Math.floor(Date.now() / 1000),
      };
      storage.setPlan(defaultPlan);
      return defaultPlan;
    }
    return plan;
  }

  async create(params: {
    period: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    item: {
      name: string;
      amount: number;
      currency: string;
      description?: string;
    };
    notes?: Record<string, any>;
  }): Promise<MockPlan> {
    logger.info('[MOCK RAZORPAY] Creating plan', params);

    const now = Math.floor(Date.now() / 1000);
    const plan: MockPlan = {
      id: generateMockId('plan'),
      entity: 'plan',
      interval: params.interval,
      period: params.period,
      item: {
        id: generateMockId('item'),
        active: true,
        name: params.item.name,
        description: params.item.description || '',
        amount: params.item.amount,
        unit_amount: params.item.amount,
        currency: params.item.currency,
        type: 'plan',
        unit: null,
        tax_inclusive: false,
        hsn_code: null,
        sac_code: null,
        tax_rate: null,
        tax_id: null,
        tax_group_id: null,
        created_at: now,
        updated_at: now,
      },
      notes: params.notes || {},
      created_at: now,
    };

    storage.setPlan(plan);
    logger.info(`[MOCK RAZORPAY] Plan created: ${plan.id}`);
    return plan;
  }
}

/**
 * Mock Razorpay Client
 * Mimics the structure of the official Razorpay SDK
 */
export class MockRazorpayClient {
  public customers: MockCustomersAPI;
  public subscriptions: MockSubscriptionsAPI;
  public plans: MockPlansAPI;

  constructor(config: { key_id: string; key_secret: string }) {
    logger.info('[MOCK RAZORPAY] Initializing mock Razorpay client', {
      key_id: config.key_id ? `${config.key_id.substring(0, 10)}...` : 'NOT_SET',
    });

    this.customers = new MockCustomersAPI();
    this.subscriptions = new MockSubscriptionsAPI();
    this.plans = new MockPlansAPI();
  }
}

/**
 * Create mock Razorpay client instance
 */
export function createMockRazorpayClient(config: { key_id: string; key_secret: string }): MockRazorpayClient {
  return new MockRazorpayClient(config);
}

// Export storage for testing/debugging
export { storage as mockStorage };
