/**
 * Subscription Type Definitions
 * Types and interfaces for subscription management
 */

export type SubscriptionStatus =
  | 'created'
  | 'authenticated'
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired';

export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';

export type PaymentStatus =
  | 'created'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export type BillingPeriod = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';

export type PlanCode = 'FREE' | 'TRIAL' | 'PRO' | 'ENTERPRISE';

export interface SubscriptionState {
  state: 'free' | 'trial' | 'active' | 'past_due' | 'canceled' | 'blocked' | 'incomplete';
  planCode: PlanCode;
  planName: string;
  features: string[];
  entitlements: Record<string, any>;
  trialDaysRemaining?: number;
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  cancelAtPeriodEnd: boolean;
  requiresPaymentMethod?: boolean;
  hostedUrl?: string;
}

export interface EntitlementValue {
  enabled?: boolean;
  limit?: number;
  data?: any;
}

export interface CreateSubscriptionRequest {
  userId: string;
  priceId: string;
  paymentMethodId?: string;
  customerEmail?: string;
  customerName?: string;
  metadata?: Record<string, any>;
}

export interface CreateSubscriptionResponse {
  subscriptionId: string;
  clientSecret?: string;
  hostedUrl?: string;
  status: SubscriptionStatus;
}

export interface RazorpayWebhookEvent {
  entity: string;
  account_id: string;
  event: string;
  contains: string[];
  payload: {
    payment?: {
      entity: RazorpayPayment;
    };
    subscription?: {
      entity: RazorpaySubscription;
    };
    invoice?: {
      entity: RazorpayInvoice;
    };
  };
  created_at: number;
}

export interface RazorpaySubscription {
  id: string;
  entity: string;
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
  expire_by: number;
  short_url: string;
  has_scheduled_changes: boolean;
  change_scheduled_at: number | null;
  remaining_count: number;
}

export interface RazorpayPayment {
  id: string;
  entity: string;
  amount: number;
  currency: string;
  status: string;
  order_id: string;
  invoice_id: string | null;
  international: boolean;
  method: string;
  amount_refunded: number;
  refund_status: string | null;
  captured: boolean;
  description: string;
  card_id: string | null;
  bank: string | null;
  wallet: string | null;
  vpa: string | null;
  email: string;
  contact: string;
  notes: Record<string, any>;
  fee: number;
  tax: number;
  error_code: string | null;
  error_description: string | null;
  error_source: string | null;
  error_step: string | null;
  error_reason: string | null;
  created_at: number;
}

export interface RazorpayInvoice {
  id: string;
  entity: string;
  receipt: string | null;
  invoice_number: string | null;
  customer_id: string;
  customer_details: {
    id: string;
    name: string;
    email: string;
    contact: string;
    gstin: string | null;
    billing_address: any;
    shipping_address: any;
    customer_name: string;
    customer_email: string;
    customer_contact: string;
  };
  order_id: string;
  subscription_id: string;
  line_items: Array<{
    id: string;
    item_id: string | null;
    name: string;
    description: string;
    amount: number;
    unit_amount: number;
    gross_amount: number;
    tax_amount: number;
    taxable_amount: number;
    net_amount: number;
    currency: string;
    type: string;
    tax_inclusive: boolean;
    hsn_code: string | null;
    sac_code: string | null;
    tax_rate: number;
    unit: string | null;
    quantity: number;
    taxes: Array<{
      tax_id: string;
      rate: number;
      name: string;
      group: string;
      amount: number;
    }>;
  }>;
  payment_id: string | null;
  status: string;
  expire_by: number;
  issued_at: number;
  paid_at: number | null;
  cancelled_at: number | null;
  expired_at: number | null;
  sms_status: string | null;
  email_status: string | null;
  date: number;
  terms: string | null;
  partial_payment: boolean;
  gross_amount: number;
  tax_amount: number;
  taxable_amount: number;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  currency_symbol: string;
  description: string;
  notes: Record<string, any>;
  comment: string | null;
  short_url: string;
  view_less: boolean;
  billing_start: number;
  billing_end: number;
  type: string;
  group_taxes_discounts: boolean;
  created_at: number;
  idempotency_key: string | null;
}

export interface RazorpayCustomer {
  id: string;
  entity: string;
  name: string;
  email: string;
  contact: string;
  gstin: string | null;
  notes: Record<string, any>;
  created_at: number;
}

export interface RazorpayPlan {
  id: string;
  entity: string;
  interval: number;
  period: string;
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

export interface CheckAccessResult {
  hasAccess: boolean;
  reason?: string;
  requiresUpgrade?: boolean;
  requiresPaymentMethod?: boolean;
  subscriptionState: SubscriptionState;
}

export interface EntitlementCheck {
  feature: string;
  required: EntitlementValue;
  actual: EntitlementValue;
  satisfied: boolean;
}
