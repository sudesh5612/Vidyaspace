# Subscription Database Schema Documentation

Complete guide to understanding the subscription system's database structure, columns, and business rules.

---

## Table: `subscriptions`

The core table tracking all user subscriptions throughout their lifecycle.

### Primary Identification Columns

#### `id` (UUID, Primary Key)
- **Type**: UUID
- **Purpose**: Unique identifier for each subscription record in our database
- **Business Rule**: Generated automatically on creation
- **Example**: `550e8400-e29b-41d4-a716-446655440000`
- **Usage**: Used to reference this subscription in other tables (invoices, payments)

#### `userId` (UUID, Foreign Key → users.id)
- **Type**: UUID
- **Purpose**: Links subscription to the user who owns it
- **Business Rule**: One user can have multiple subscriptions over time, but only ONE active/trialing at a time
- **Example**: `123e4567-e89b-12d3-a456-426614174000`
- **Query Pattern**: `WHERE userId = ? ORDER BY createdAt DESC LIMIT 1` (get latest subscription)

---

### Plan & Pricing Columns

#### `planId` (UUID, Foreign Key → plans.id)
- **Type**: UUID
- **Purpose**: Links to the plan (FREE, PRO, ENTERPRISE)
- **Business Rule**: Defines the feature set and entitlements user gets
- **Example**: `plan_pro_monthly`
- **Why Important**: Determines what features user can access
- **Never Changes**: Once subscription is created, planId is fixed (plan changes create NEW subscriptions)

#### `priceId` (UUID, Foreign Key → prices.id)
- **Type**: UUID
- **Purpose**: Links to the specific price point (Monthly/Quarterly/Annual)
- **Business Rule**: Same plan can have multiple prices (billing periods)
- **Example**: `price_pro_monthly_999`
- **Why Important**: 
  - Determines billing amount and frequency
  - Used to detect plan changes (upgrade/downgrade)
  - Used to check if user is resubscribing to same plan

**Plan vs Price:**
```
Plan: "PRO" (defines WHAT features)
  ↓
Prices:
  - PRO Monthly: ₹999/month
  - PRO Quarterly: ₹2499/quarter  
  - PRO Annual: ₹8999/year
```

---

### Payment Provider Integration Columns

#### `provider` (String)
- **Type**: String (enum: 'razorpay', 'stripe', etc.)
- **Purpose**: Identifies which payment gateway is handling this subscription
- **Business Rule**: Set once during creation, never changes
- **Example**: `'razorpay'`
- **Why Important**: Different providers have different APIs and webhooks

#### `providerCustomerId` (String)
- **Type**: String
- **Purpose**: The customer ID in payment provider's system (e.g., Razorpay customer ID)
- **Business Rule**: 
  - Created first time user subscribes
  - Reused for all future subscriptions by same user
- **Example**: `'cust_MXhSJHnkWIjGQu'`
- **Why Important**: 
  - Required to create subscriptions in payment provider
  - Links our user to their payment methods in provider's system
  - Reusing prevents duplicate customer records

#### `providerSubscriptionId` (String, Nullable)
- **Type**: String | null
- **Purpose**: The subscription ID in payment provider's system
- **Business Rule**: 
  - `null` initially (before Razorpay subscription is created)
  - Set after successful creation in payment provider
- **Example**: `'sub_MXhSJHnkWIjGQu'`
- **Why Important**: 
  - Used to cancel/modify subscription in payment provider
  - Used to match webhook events to our subscriptions
  - Critical for webhook processing

---

### Status & Lifecycle Columns

#### `status` (Enum)
- **Type**: String (enum)
- **Purpose**: Tracks the current state of the subscription
- **Business Rule**: Changes throughout subscription lifecycle based on user actions and payment events

**Status Values & Meanings:**

| Status | Meaning | User Experience | Can Access Pro Features? | Next Steps |
|--------|---------|-----------------|-------------------------|------------|
| `created` | Subscription just created, waiting for payment method | "Complete payment setup" | ❌ No | User must add payment method |
| `incomplete` | Payment method setup incomplete/failed | "Complete payment setup" | ❌ No | User must retry payment setup |
| `authenticated` | Payment method added, about to start trial | Loading... | ❌ Not yet | Webhook will activate |
| `trialing` | In trial period with payment method on file | Full access (trial) | ✅ Yes | Trial will expire or convert to paid |
| `active` | Actively subscribed and paying | Full access | ✅ Yes | Will renew at period end |
| `past_due` | Payment failed, in grace period | Limited/No access | ⚠️ Grace period | Must update payment method |
| `canceled` | Subscription canceled | No access (or until period end) | ❌ No | Can resubscribe |
| `incomplete_expired` | Payment setup abandoned for >24h | No access | ❌ No | Must create new subscription |

**Status Transitions:**
```
created (initial)
  ↓ [User adds payment method]
authenticated
  ↓ [Has trial] → trialing
  ↓ [No trial]  → active
  ↓ [Trial ends] → active
  ↓ [Payment fails] → past_due
  ↓ [Grace period ends] → canceled
  ↓ [User cancels] → canceled
  ↓ [Abandoned >24h] → incomplete_expired
```

**Why These Statuses Matter:**
- **Security**: Prevents free access without payment method
- **UX**: Clear communication to users about their subscription state
- **Billing**: Ensures payment collection before granting access
- **Analytics**: Track conversion funnel (created → authenticated → active)

---

### Trial Period Columns

#### `trialStart` (DateTime, Nullable)
- **Type**: DateTime | null
- **Purpose**: When trial period started
- **Business Rule**: 
  - `null` if no trial
  - Set when payment method is verified (not when subscription is created!)
- **Example**: `2026-01-25T10:30:00Z`
- **Why Important**: 
  - Prevents users from getting trial before adding payment method
  - Used to calculate trial remaining days
  - Audit trail for trial start

#### `trialEnd` (DateTime, Nullable)
- **Type**: DateTime | null
- **Purpose**: When trial period ends
- **Business Rule**: 
  - `null` if no trial
  - Set to `trialStart + trialDays`
  - User loses access if status is still `trialing` after this date
- **Example**: `2026-02-08T10:30:00Z` (14 days after start)
- **Why Important**: 
  - Determines when to charge user
  - UI shows "X days remaining in trial"
  - Webhooks trigger conversion to paid or cancellation

**Trial Logic:**
```typescript
// Check if user is in trial
const isTrialing = 
  status === 'trialing' && 
  trialEnd && 
  new Date(trialEnd) > new Date();

// Calculate days remaining
const daysRemaining = Math.ceil(
  (new Date(trialEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
);
```

---

### Billing Period Columns

#### `currentPeriodStart` (DateTime)
- **Type**: DateTime
- **Purpose**: When the current billing period started
- **Business Rule**: 
  - Set when subscription activates
  - Updated at each renewal
- **Example**: `2026-01-25T00:00:00Z`
- **Why Important**: 
  - Determines what period user is paying for
  - Used to calculate prorated refunds
  - Invoice generation uses this date

#### `currentPeriodEnd` (DateTime)
- **Type**: DateTime
- **Purpose**: When the current billing period ends
- **Business Rule**: 
  - Set based on billing frequency (monthly/quarterly/annual)
  - Next payment will be attempted at this date
- **Example**: `2026-02-25T00:00:00Z` (for monthly)
- **Why Important**: 
  - Determines renewal date
  - Used for "renews on" messaging
  - Grace period calculations
  - Cancellation timing (if cancelAtPeriodEnd = true)

**Period Example:**
```
Monthly Subscription:
currentPeriodStart: 2026-01-25
currentPeriodEnd:   2026-02-25

Quarterly Subscription:
currentPeriodStart: 2026-01-25
currentPeriodEnd:   2026-04-25

Annual Subscription:
currentPeriodStart: 2026-01-25
currentPeriodEnd:   2027-01-25
```

---

### Cancellation Columns

#### `canceledAt` (DateTime, Nullable)
- **Type**: DateTime | null
- **Purpose**: When user requested cancellation
- **Business Rule**: Set when user clicks "Cancel Subscription"
- **Example**: `2026-01-25T15:45:00Z`
- **Why Important**: 
  - Audit trail
  - Analytics (why users cancel, when they cancel)
  - Reactivation eligibility

#### `cancelAtPeriodEnd` (Boolean)
- **Type**: Boolean (default: false)
- **Purpose**: Whether to cancel immediately or at end of billing period
- **Business Rule**: 
  - `true`: User keeps access until `currentPeriodEnd`, then subscription becomes `canceled`
  - `false`: Subscription becomes `canceled` immediately
- **Example**: `true`
- **Why Important**: 
  - Better UX (let users finish paid period)
  - Prevents refund requests
  - Common industry practice

**Cancellation Scenarios:**
```
Scenario 1: Cancel at Period End (cancelAtPeriodEnd = true)
├─ User cancels on Jan 25
├─ canceledAt: 2026-01-25
├─ currentPeriodEnd: 2026-02-25
├─ Status: Still "active"
├─ Access: User keeps access until Feb 25
└─ After Feb 25: Status becomes "canceled", access removed

Scenario 2: Cancel Immediately (cancelAtPeriodEnd = false)
├─ User cancels on Jan 25
├─ canceledAt: 2026-01-25
├─ endedAt: 2026-01-25
├─ Status: Immediately "canceled"
└─ Access: Removed immediately
```

#### `endedAt` (DateTime, Nullable)
- **Type**: DateTime | null
- **Purpose**: When subscription actually ended (access removed)
- **Business Rule**: 
  - `null` if subscription is still active
  - Set when subscription status becomes `canceled`
  - May be different from `canceledAt` if `cancelAtPeriodEnd = true`
- **Example**: `2026-02-25T00:00:00Z`
- **Why Important**: 
  - Determines when to remove access
  - Analytics (subscription lifetime)
  - Reactivation eligibility

---

### Metadata Column

#### `metadata` (JSONB)
- **Type**: JSONB (Postgres JSON with indexing)
- **Purpose**: Flexible storage for additional data
- **Business Rule**: Can store any JSON data
- **Example**:
```json
{
  "razorpayShortUrl": "https://rzp.io/i/abc123",
  "hasTrial": true,
  "trialDays": 14,
  "cancelReason": "plan_change",
  "upgradedTo": "price_enterprise_monthly",
  "downgradedTo": "price_basic_monthly",
  "source": "website",
  "campaign": "summer2026",
  "couponCode": "SUMMER20"
}
```

**Common Metadata Keys:**

| Key | Purpose | Set When | Example Value |
|-----|---------|----------|---------------|
| `razorpayShortUrl` | Payment page URL | Subscription created | `"https://rzp.io/i/abc"` |
| `hasTrial` | Plan includes trial | Subscription created | `true` |
| `trialDays` | Trial duration | Subscription created | `14` |
| `cancelReason` | Why canceled | User cancels | `"plan_change"`, `"user_requested"`, `"payment_failed"` |
| `upgradedTo` | New plan when upgrading | Plan change | `"price_pro_monthly"` |
| `downgradedTo` | New plan when downgrading | Plan change | `"price_basic_monthly"` |
| `source` | Where subscription came from | Subscription created | `"website"`, `"mobile_app"`, `"email"` |
| `campaign` | Marketing campaign | Subscription created | `"summer2026"`, `"referral"` |
| `couponCode` | Discount code used | Subscription created | `"SUMMER20"` |

**Why Metadata is Important:**
- **Flexibility**: Store any data without schema changes
- **Analytics**: Track marketing campaigns, sources, etc.
- **Debugging**: Store URLs, intermediate states
- **History**: Track plan changes, cancellation reasons
- **Future-proofing**: Easy to add new fields

---

### Timestamp Columns

#### `createdAt` (DateTime)
- **Type**: DateTime (auto-generated)
- **Purpose**: When subscription record was created
- **Business Rule**: Set automatically, never changes
- **Example**: `2026-01-25T10:30:00Z`
- **Why Important**: 
  - Determines subscription age
  - Used to expire incomplete subscriptions (>24h)
  - Analytics (conversion time from created to active)
  - Ordering (get latest subscription)

#### `updatedAt` (DateTime)
- **Type**: DateTime (auto-updated)
- **Purpose**: When subscription was last modified
- **Business Rule**: Updates automatically on any change
- **Example**: `2026-01-25T15:45:00Z`
- **Why Important**: 
  - Audit trail
  - Webhook debugging (when was it last updated?)
  - Sync detection (has record changed since last check?)

---

## Business Rules & Scenarios

### 1. New Subscription Flow

```
Step 1: User clicks "Subscribe to Pro"
  ↓
Database Insert:
  - id: generated
  - userId: current user
  - planId: "pro"
  - priceId: "pro_monthly_999"
  - provider: "razorpay"
  - providerCustomerId: existing or new
  - providerSubscriptionId: from Razorpay
  - status: "created" ← KEY: Not "trialing" yet!
  - trialStart: null ← Will be set later
  - trialEnd: calculated but not started
  - currentPeriodStart: now
  - currentPeriodEnd: now + 1 month
  - metadata: { razorpayShortUrl, hasTrial: true, trialDays: 14 }
  - createdAt: now
  - updatedAt: now

Step 2: User redirected to Razorpay payment page

Step 3: User adds payment method
  ↓
Webhook: subscription.authenticated
  ↓
Database Update:
  - status: "authenticated"
  - trialStart: now ← Trial actually starts!
  - updatedAt: now

Step 4: Razorpay activates subscription
  ↓
Webhook: subscription.activated
  ↓
Database Update:
  - status: "trialing"
  - updatedAt: now

User now has full access! ✅
```

### 2. Incomplete Subscription Reuse

```
Time 0:00 - User clicks "Subscribe"
Database: { status: "created", createdAt: "2026-01-25 10:00" }

Time 0:02 - User closes browser
Database: No change, still "created"

Time 0:05 - User returns, clicks "Subscribe" again
  ↓
Query: SELECT * WHERE userId = ? AND status IN ('created', 'incomplete')
  ↓
Found! createdAt = 10:00, current = 10:05, hours = 0.08
  ↓
hours < 24? YES
  ↓
Return existing subscription (reuse!)
```

### 3. Plan Change (Upgrade/Downgrade)

```
Current: User has Pro Monthly subscription
  Database: {
    status: "active",
    priceId: "pro_monthly_999",
    currentPeriodEnd: "2026-02-25"
  }

User clicks: "Subscribe to Enterprise"
  ↓
Check: existingSub.priceId !== newPriceId?
  YES! This is a plan change
  ↓
Compare prices: Enterprise > Pro = UPGRADE
  ↓
Update existing subscription:
  Database: {
    status: "canceled",
    canceledAt: now,
    endedAt: now,
    metadata: {
      ...existing,
      cancelReason: "plan_change",
      upgradedTo: "enterprise_monthly_2999"
    }
  }
  ↓
Create new subscription:
  Database: {
    status: "created",
    priceId: "enterprise_monthly_2999",
    ... (new subscription flow)
  }
```

### 4. Subscription Cancellation

```
User clicks: "Cancel Subscription"
  ↓
Current status: "active"
  ↓
cancelAtPeriodEnd: true (default)
  ↓
Database Update:
  - cancelAtPeriodEnd: true
  - canceledAt: now
  - status: STILL "active" (keeps access until period end)
  - metadata: { cancelReason: "user_requested" }
  ↓
Cron job checks daily:
  IF currentPeriodEnd < now AND cancelAtPeriodEnd = true:
    Update: status = "canceled", endedAt = now
  ↓
Access removed at period end
```

---

## Performance Considerations

### Indexes Required

```sql
-- Fast user subscription lookup
CREATE INDEX idx_subscriptions_user_status 
ON subscriptions (userId, status, createdAt DESC);

-- Provider webhook matching
CREATE INDEX idx_subscriptions_provider_sub_id 
ON subscriptions (provider, providerSubscriptionId);

-- Expiring subscriptions (cron job)
CREATE INDEX idx_subscriptions_expiring 
ON subscriptions (status, currentPeriodEnd) 
WHERE status IN ('active', 'trialing');

-- Incomplete cleanup (cron job)
CREATE INDEX idx_subscriptions_incomplete 
ON subscriptions (status, createdAt) 
WHERE status IN ('created', 'incomplete');
```

### Query Patterns

```typescript
// Get user's latest subscription (any status)
SELECT * FROM subscriptions 
WHERE userId = ? 
  AND status IN ('active', 'trialing', 'past_due', 'created', 'incomplete', 'authenticated')
ORDER BY createdAt DESC 
LIMIT 1;

// Get active subscriptions only
SELECT * FROM subscriptions 
WHERE userId = ? 
  AND status IN ('active', 'trialing')
ORDER BY createdAt DESC 
LIMIT 1;

// Find incomplete subscriptions to reuse
SELECT * FROM subscriptions 
WHERE userId = ? 
  AND status IN ('created', 'incomplete')
  AND priceId = ?
  AND createdAt > NOW() - INTERVAL '24 hours'
ORDER BY createdAt DESC 
LIMIT 1;

// Webhook: Find by provider subscription ID
SELECT * FROM subscriptions 
WHERE provider = 'razorpay' 
  AND providerSubscriptionId = ?
LIMIT 1;
```

---

## Common Questions & Answers

### Q: Why separate `trialStart` and `createdAt`?
**A:** Security! `createdAt` is when subscription record was created, but `trialStart` is when user actually added payment method and trial began. This prevents users from getting free trial without payment method.

### Q: Why `cancelAtPeriodEnd` instead of just canceling?
**A:** Better UX. User paid for entire period, let them use it. Reduces refund requests and support tickets. Industry standard (Netflix, Spotify do this).

### Q: What happens if webhook fails?
**A:** Webhooks are stored in `webhook_events` table with `processedAt` null. Retry logic can reprocess failed webhooks. Critical for subscription state accuracy.

### Q: Can user have multiple subscriptions?
**A:** In database: Yes (historical records). In practice: Only ONE active/trialing subscription at a time. Old subscriptions have status `canceled` or `incomplete_expired`.

### Q: How to handle plan changes mid-cycle?
**A:** Cancel old subscription immediately (not at period end), create new subscription. New billing cycle starts immediately. Optionally: prorate refund (not implemented yet).

### Q: What if user abandons payment for months?
**A:** Cron job checks `created`/`incomplete` subscriptions > 24 hours old, marks as `incomplete_expired`. Keeps database clean.

---

## Related Tables

### `plans` Table
- Defines subscription tiers (FREE, PRO, ENTERPRISE)
- Contains: name, description, features[], displayOrder
- Linked via `subscriptions.planId`

### `prices` Table
- Defines pricing for each plan (monthly, quarterly, annual)
- Contains: planId, amountCents, currency, billingPeriod, trialDays
- Linked via `subscriptions.priceId`

### `entitlements` Table
- Defines what features/limits each plan includes
- Contains: planId, key, value (JSONB)
- Example: `{ key: "max_tests_per_month", value: { limit: 10 } }`

### `invoices` Table
- Records each billing event
- Contains: subscriptionId, totalCents, status, periodStart, periodEnd
- Created on each payment

### `payments` Table
- Records each payment transaction
- Contains: invoiceId, providerPaymentId, status, amountCents
- Linked to invoices

### `webhook_events` Table
- Stores all webhook events for idempotency
- Contains: provider, eventId, eventType, payload, processedAt
- Prevents duplicate processing

---

## Testing Checklist

- [ ] Create subscription → status = `created`
- [ ] Add payment method → status = `authenticated`
- [ ] Activate subscription → status = `trialing` or `active`
- [ ] Reuse incomplete subscription (< 24h)
- [ ] Expire incomplete subscription (> 24h)
- [ ] Upgrade plan (active → new plan)
- [ ] Downgrade plan (active → new plan)
- [ ] Cancel immediately (cancelAtPeriodEnd = false)
- [ ] Cancel at period end (cancelAtPeriodEnd = true)
- [ ] Trial expiration (trialing → active)
- [ ] Payment failure (active → past_due)
- [ ] Grace period expiration (past_due → canceled)

---

## Monitoring & Analytics Queries

### Active Subscribers
```sql
SELECT COUNT(*) FROM subscriptions 
WHERE status IN ('active', 'trialing');
```

### Churned Subscribers (Last 30 Days)
```sql
SELECT COUNT(*) FROM subscriptions 
WHERE status = 'canceled' 
  AND canceledAt >= NOW() - INTERVAL '30 days';
```

### Incomplete Subscriptions (Potential Revenue)
```sql
SELECT COUNT(*), SUM(p.amountCents) / 100 as potential_revenue
FROM subscriptions s
JOIN prices p ON s.priceId = p.id
WHERE s.status IN ('created', 'incomplete')
  AND s.createdAt >= NOW() - INTERVAL '7 days';
```

### Plan Changes (Upgrades vs Downgrades)
```sql
SELECT 
  metadata->>'cancelReason' as reason,
  COUNT(*) as count
FROM subscriptions
WHERE metadata->>'cancelReason' = 'plan_change'
  AND canceledAt >= NOW() - INTERVAL '30 days'
GROUP BY reason;
```

---

This documentation should be updated whenever the subscription schema or business rules change.
