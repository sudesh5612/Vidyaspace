# Subscription Payment Verification Fix

## Problem Identified

Previously, when a user clicked on a Pro plan and requested a subscription:
1. ✅ Subscription was created in DB and Razorpay
2. ❌ Status was immediately set to `trialing` (if trial available) or `incomplete`
3. ❌ User could get trial access before adding payment method
4. ❌ If user closed Razorpay page without completing payment setup, subscription stayed in limbo
5. ❌ No verification that payment method was actually added

## Solution Implemented

### 1. New Subscription Status Flow

**Before:**
```
Create Subscription → Status: 'trialing' (immediate access)
```

**After:**
```
Create Subscription → Status: 'created' (no access)
  ↓
User adds payment method → Webhook: subscription.authenticated
  ↓
Status: 'authenticated' → Start trial (if applicable)
  ↓
Webhook: subscription.activated → Status: 'trialing' or 'active'
```

### 2. Updated Subscription States

Added new states to `SubscriptionStatus` type:
- `created` - Subscription created, waiting for payment method
- `authenticated` - Payment method added, subscription ready
- `incomplete` - Added to SubscriptionState for UI purposes

### 3. Changes Made

#### A. Type Definitions (`subscription.types.ts`)

```typescript
export type SubscriptionStatus =
  | 'created'           // NEW
  | 'authenticated'     // NEW
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired';

export interface SubscriptionState {
  state: 'free' | 'trial' | 'active' | 'past_due' | 'canceled' | 'blocked' | 'incomplete';
  // ... existing fields
  requiresPaymentMethod?: boolean;  // NEW
  hostedUrl?: string;              // NEW
}

export interface CheckAccessResult {
  // ... existing fields
  requiresPaymentMethod?: boolean;  // NEW
}
```

#### B. Subscription Service (`subscriptions.service.ts`)

**createSubscription()** - Now creates subscription with `created` status:
```typescript
status: 'created', // Will be updated by webhook when payment method is added
trialStart: undefined, // Will be set when subscription is authenticated
```

**getUserSubscriptionState()** - Handles incomplete status:
```typescript
// Check if subscription is incomplete (no payment method added yet)
if (sub.status === 'incomplete' || sub.status === 'created') {
  return {
    state: 'incomplete',
    requiresPaymentMethod: true,
    hostedUrl: sub.metadata?.razorpayShortUrl,
    // ... no entitlements granted
  };
}
```

**checkAccess()** - Blocks access for incomplete subscriptions:
```typescript
// Check if subscription is incomplete (no payment method)
if (subscriptionState.state === 'incomplete') {
  return {
    hasAccess: false,
    reason: 'Please complete your payment setup to access this feature.',
    requiresPaymentMethod: true,
  };
}
```

**New Webhook Handler** - `handleSubscriptionAuthenticated()`:
```typescript
private async handleSubscriptionAuthenticated(event: RazorpayWebhookEvent) {
  // Updates subscription when user adds payment method
  // Sets status to 'authenticated' or starts trial
  // Calculates trial dates if applicable
}
```

**Updated Webhook Handler** - `handleSubscriptionActivated()`:
```typescript
private async handleSubscriptionActivated(event: RazorpayWebhookEvent) {
  // Determines if coming from authenticated (with trial) or direct activation
  // Sets final status: 'trialing' or 'active'
}
```

#### C. Subscription Repository (`subscriptions.repository.ts`)

Added `trialStart` to updateSubscription parameters:
```typescript
async updateSubscription(subscriptionId: string, data: Partial<{
  trialStart: Date;  // NEW
  // ... other fields
}>) { }
```

### 4. Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. USER CLICKS "SUBSCRIBE TO PRO"                               │
└───────────────────────────┬─────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. CHECK FOR EXISTING INCOMPLETE SUBSCRIPTION                   │
│    - Query DB for user's subscriptions                          │
│    - Check status: created/incomplete for same plan            │
│    - Check age: < 24 hours?                                     │
└───────────────────────────┬─────────────────────────────────────┘
                           │
                    ┌──────┴──────┐
                    │             │
          ┌─────────▼───┐    ┌────▼─────────┐
          │ EXISTS &    │    │ NO MATCH OR  │
          │ VALID       │    │ EXPIRED      │
          └─────────┬───┘    └────┬─────────┘
                    │             │
                    │             ▼
                    │    ┌──────────────────┐
                    │    │ 3a. CREATE NEW   │
                    │    │ - Razorpay Sub   │
                    │    │ - DB Entry       │
                    │    │ - Status:created │
                    │    └────┬─────────────┘
                    │         │
                    │         └─────┐
                    │               │
                    ▼               ▼
          ┌─────────────────────────────────────┐
          │ 3b. REUSE EXISTING                  │
          │ - Return existing subscriptionId    │
          │ - Return same hostedUrl             │
          │ - No new DB entry                   │
          └─────────────────┬───────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ 4. RESPONSE TO CLIENT                                           │
│    - subscriptionId                                             │
│    - hostedUrl (Razorpay payment page)                         │
│    - status: 'created'                                          │
└───────────────────────────┬─────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ 5. USER STATE                                                   │
│    - state: 'incomplete'                                        │
│    - requiresPaymentMethod: true                                │
│    - hasAccess: false                                           │
│    - UI shows: "Complete payment setup" with link              │
└───────────────────────────┬─────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ 6. USER REDIRECTED TO RAZORPAY                                  │
│    - Adds payment method (card/UPI/netbanking)                  │
└───────────────────────────┬─────────────────────────────────────┘
                           │
                    ┌──────┴──────┐
                    │             │
          ┌─────────▼───┐    ┌────▼─────────┐
          │ COMPLETES   │    │ ABANDONS     │
          │ PAYMENT     │    │ PAGE AGAIN   │
          └─────────┬───┘    └────┬─────────┘
                    │             │
                    │             └──────┐
                    │                    │
                    ▼                    ▼
┌─────────────────────────────────────────────────────────────────┐
│ 7a. WEBHOOK: subscription.authenticated                         │
│    - Payment method verified                                    │
│    - Update status: 'authenticated'                             │
│    - If trial: Set trialStart, trialEnd                         │
└───────────────────────────┬─────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ 8a. WEBHOOK: subscription.activated                             │
│    - Update status: 'trialing' (if trial) or 'active'          │
└───────────────────────────┬─────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ 9a. USER STATE                                                  │
│    - state: 'trial' or 'active'                                │
│    - hasAccess: true                                            │
│    - Full entitlements granted                                  │
└─────────────────────────────────────────────────────────────────┘

         7b. USER RETURNS LATER (< 24h)
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────┐
│ 8b. CLICKS "SUBSCRIBE" AGAIN                                    │
│    - System finds existing incomplete subscription              │
│    - Returns SAME hostedUrl                                     │
│    - User can resume payment setup                              │
└─────────────────────────────────────────────────────────────────┘

         7c. USER RETURNS LATER (> 24h)
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────┐
│ 8c. CLICKS "SUBSCRIBE" AGAIN                                    │
│    - System marks old subscription as 'incomplete_expired'      │
│    - Creates NEW subscription                                   │
│    - Returns NEW hostedUrl                                      │
└─────────────────────────────────────────────────────────────────┘
```

### 5. Edge Cases Handled

#### User abandons payment page
- Subscription stays in `created` status
- `getUserSubscriptionState()` returns `incomplete` state
- User sees "Complete payment setup" message
- **Can return to hostedUrl to complete setup**
- **If user clicks "Subscribe" again within 24 hours:**
  - ✅ Reuses existing incomplete subscription
  - ✅ Returns same `hostedUrl`
  - ✅ No duplicate subscriptions created
- **If user clicks "Subscribe" after 24 hours:**
  - Old subscription marked as `incomplete_expired`
  - New subscription created

#### User tries to access content before payment method
- `checkAccess()` returns `hasAccess: false`
- `requiresPaymentMethod: true` signals UI to show payment prompt
- No trial or pro features accessible

#### Multiple subscription attempts (within 24 hours)
- System checks for existing incomplete subscription for same plan
- If found and not expired, reuses it (returns existing hostedUrl)
- Prevents duplicate subscriptions
- Industry standard behavior (Stripe, Razorpay, PayPal)

#### User has active subscription
- **Same plan:** Returns existing subscription (idempotent)
- **Different plan:** Automatically handles upgrade/downgrade
  - Cancels existing subscription immediately
  - Creates new subscription for the new plan
  - Marks old subscription with `cancelReason: 'plan_change'`
  - User redirected to payment page for new plan
- Seamless plan switching experience

#### Plan Changes (Upgrade/Downgrade)
- **Upgrade (higher price):**
  - Old subscription canceled immediately
  - New subscription created with new plan
  - User completes payment for upgraded plan
  
- **Downgrade (lower price):**
  - Old subscription canceled immediately
  - New subscription created with new plan
  - User completes payment for downgraded plan

- **Metadata tracking:**
  - `cancelReason: 'plan_change'`
  - `upgradedTo: priceId` (for upgrades)
  - `downgradedTo: priceId` (for downgrades)

### 6. Frontend Integration

The frontend should check `SubscriptionState`:

```typescript
if (subscriptionState.state === 'incomplete') {
  // Show: "Complete your payment setup"
  // Button: "Complete Setup" → redirects to subscriptionState.hostedUrl
  // Disable pro features
}

if (subscriptionState.state === 'trial' || subscriptionState.state === 'active') {
  // Enable pro features
  // Show subscription details
}
```

### 7. Testing Checklist

- [ ] Create subscription → Status should be 'created'
- [ ] Before payment method → No access to pro features
- [ ] Add payment method → Receive subscription.authenticated webhook
- [ ] After authentication → Trial should start (if applicable)
- [ ] Receive subscription.activated webhook → Status updates correctly
- [ ] Access granted → Pro features available
- [ ] Abandon payment → User can resume from hostedUrl
- [ ] Check incomplete subscription → Correct state returned

### 8. Benefits

✅ **Secure** - Trial only starts after payment method verified
✅ **Clear State** - Users know exactly where they are in the process
✅ **Resumable** - Users can complete payment setup later via hostedUrl
✅ **Prevents Fraud** - No free access without payment method
✅ **Better UX** - Clear messaging about what's needed
✅ **Webhook-Driven** - Reliable state updates from Razorpay
✅ **No Duplicates** - Reuses incomplete subscriptions (industry standard)
✅ **Smart Expiration** - Auto-expires incomplete subscriptions after 24 hours

## Incomplete Subscription Reuse Logic

### Problem Scenario

User abandons payment page and returns to subscribe again:

```
Time 0:00  - User clicks "Subscribe to Pro"
           - Subscription created (status: 'created')
           - Redirected to Razorpay payment page
           
Time 0:02  - User closes browser/tab without adding payment
           - Subscription still exists in DB (status: 'created')
           
Time 0:05  - User returns and clicks "Subscribe to Pro" again
           - ❓ What should happen?
```

### Industry Standard Solution

**REUSE the existing incomplete subscription** (same as Stripe, Razorpay, PayPal)

### Implementation

```typescript
async createSubscription(request) {
  // Get existing subscription
  const existingSubscription = await getUserSubscription(userId);
  
  if (existingSubscription?.subscription) {
    const existingSub = existingSubscription.subscription;
    
    // CASE 1: Incomplete subscription for SAME plan within 24 hours
    if (
      (existingSub.status === 'created' || existingSub.status === 'incomplete') &&
      existingSub.priceId === priceId &&
      hoursSinceCreation < 24
    ) {
      // ✅ REUSE: Return existing subscription details
      return {
        subscriptionId: existingSub.id,
        hostedUrl: existingSub.metadata?.razorpayShortUrl,
        status: existingSub.status
      };
    }
    
    // CASE 2: Incomplete subscription EXPIRED (>24 hours)
    if (hoursSinceCreation >= 24) {
      // ✅ EXPIRE: Mark as incomplete_expired and create new
      await updateSubscription(existingSub.id, {
        status: 'incomplete_expired',
        endedAt: new Date()
      });
      // Continue to create new subscription...
    }
    
    // CASE 3: Active subscription exists
    if (existingSub.status === 'active' || existingSub.status === 'trialing') {
      // ❌ ERROR: User must cancel existing subscription first
      throw new Error('You already have an active subscription');
    }
  }
  
  // Create NEW subscription (no conflicts)
  // ...
}
```

### Decision Matrix

| Existing Status | Same Plan? | Age | Action |
|----------------|-----------|-----|--------|
| `created` | ✅ Yes | < 24h | **Reuse** - Return existing hostedUrl |
| `created` | ✅ Yes | > 24h | **Expire & Create New** |
| `created` | ❌ No | Any | **Expire & Create New** |
| `incomplete` | ✅ Yes | < 24h | **Reuse** - Return existing hostedUrl |
| `incomplete` | ✅ Yes | > 24h | **Expire & Create New** |
| `active` | ✅ Yes | Any | **Reuse** - Return existing (idempotent) |
| `active` | ❌ No | Any | **Plan Change** - Cancel old, create new |
| `trialing` | ✅ Yes | Any | **Reuse** - Return existing (idempotent) |
| `trialing` | ❌ No | Any | **Plan Change** - Cancel old, create new |
| `past_due` | ❌ No | Any | **Plan Change** - Cancel old, create new |
| `authenticated` | ❌ No | Any | **Plan Change** - Cancel old, create new |
| None | - | - | **Create New** |

### Benefits of This Approach

1. **Prevents Duplicate Subscriptions**
   - No multiple "created" subscriptions for same user/plan
   - Cleaner database
   - Easier to track user state

2. **Better User Experience**
   - User can resume payment setup from where they left off
   - Same payment link works
   - No confusion

3. **Cost Efficient**
   - Less API calls to Razorpay
   - No orphaned subscriptions
   - Reduced webhook processing

4. **Industry Standard**
   - Same behavior as Stripe
   - Same behavior as Razorpay recommendations
   - Same behavior as PayPal

5. **Automatic Cleanup**
   - Incomplete subscriptions expire after 24 hours
   - Automatically marked as `incomplete_expired`
   - System stays clean

### Frontend Integration

The frontend should handle both cases:

```typescript
// User clicks "Subscribe to Pro"
const response = await createSubscription({ priceId });

if (response.status === 'created') {
  if (isResuming) {
    // Show: "Resuming your subscription setup..."
    // Message: "We found your previous subscription. Click to continue."
  } else {
    // Show: "Starting your subscription..."
  }
  
  // Redirect to payment page
  window.location.href = response.hostedUrl;
}
```

### Monitoring & Cleanup

Optional: Add a cron job to clean up old incomplete subscriptions:

```typescript
// Run daily
async function cleanupExpiredIncompleteSubscriptions() {
  const expiredSubs = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        or(
          eq(subscriptions.status, 'created'),
          eq(subscriptions.status, 'incomplete')
        ),
        sql`created_at < NOW() - INTERVAL '48 hours'`
      )
    );
    
  for (const sub of expiredSubs) {
    await updateSubscription(sub.id, {
      status: 'incomplete_expired',
      endedAt: new Date()
    });
  }
}
```

## Migration Notes

Existing subscriptions with status `trialing` or `active` are unaffected. This fix only applies to new subscription creation flow.

If needed, run a migration to identify and handle any stuck subscriptions in `incomplete` or `created` states.

## Plan Change (Upgrade/Downgrade) Flow

### Use Case

User wants to change their subscription plan (e.g., from Basic to Pro, or Pro to Enterprise).

### Previous Behavior ❌

```
User clicks "Subscribe to Pro" (already has Basic)
  ↓
Error: "You already have an active subscription"
  ↓
User must manually:
  1. Cancel existing subscription
  2. Wait for cancellation
  3. Subscribe to new plan
  ↓
Poor user experience
```

### New Behavior ✅

```
User clicks "Subscribe to Pro" (already has Basic)
  ↓
System detects: Different plan = Plan change
  ↓
Automatically:
  1. Cancels old subscription immediately
  2. Creates new subscription for new plan
  3. Redirects to payment page
  ↓
Seamless upgrade/downgrade experience
```

### Implementation Details

```typescript
// When user has active subscription for different plan
if (existingSub.status === 'active' && existingSub.priceId !== priceId) {
  // 1. Determine if upgrade or downgrade
  const existingPrice = await getPriceById(existingSub.priceId);
  const isUpgrade = price.amountCents > existingPrice.amountCents;
  
  // 2. Cancel existing subscription immediately
  await razorpayClient.subscriptions.cancel(
    existingSub.providerSubscriptionId,
    false // immediate cancellation
  );
  
  // 3. Update DB with metadata
  await updateSubscription(existingSub.id, {
    status: 'canceled',
    canceledAt: new Date(),
    endedAt: new Date(),
    metadata: {
      cancelReason: 'plan_change',
      upgradedTo: isUpgrade ? priceId : undefined,
      downgradedTo: !isUpgrade ? priceId : undefined,
    },
  });
  
  // 4. Create new subscription (continues below)
  // New subscription will be created with new plan/price
}
```

### Example Scenarios

#### Scenario 1: Upgrade from Basic to Pro

```
User: Active subscription on Basic plan (₹299/month)
Action: Clicks "Subscribe to Pro" (₹999/month)

Result:
1. Basic subscription canceled immediately
2. New Pro subscription created (status: 'created')
3. User redirected to Razorpay payment page
4. After payment: Pro subscription activated
5. Old subscription metadata: { cancelReason: 'plan_change', upgradedTo: 'pro-price-id' }
```

#### Scenario 2: Downgrade from Enterprise to Pro

```
User: Active subscription on Enterprise plan (₹2999/month)
Action: Clicks "Subscribe to Pro" (₹999/month)

Result:
1. Enterprise subscription canceled immediately
2. New Pro subscription created (status: 'created')
3. User redirected to Razorpay payment page
4. After payment: Pro subscription activated
5. Old subscription metadata: { cancelReason: 'plan_change', downgradedTo: 'pro-price-id' }
```

#### Scenario 3: Re-subscribing to same plan

```
User: Active subscription on Pro plan
Action: Clicks "Subscribe to Pro" again

Result:
1. System detects same plan
2. Returns existing subscription (idempotent)
3. No changes made
4. User sees "You already have this subscription"
```

### Benefits

✅ **Seamless UX** - No manual cancellation required
✅ **Instant switching** - Immediate plan changes
✅ **Audit trail** - Metadata tracks upgrade/downgrade history
✅ **Prevents errors** - No "must cancel first" messages
✅ **Flexible** - Users can switch plans anytime
✅ **Revenue optimization** - Easy upselling/downselling

### Frontend Integration

```typescript
async function handleSubscribe(priceId: string) {
  try {
    const response = await api.createSubscription({ priceId });
    
    if (response.status === 'active' || response.status === 'trialing') {
      // User already has this subscription
      showMessage("You already have this plan!", "info");
      return;
    }
    
    // New subscription or plan change - redirect to payment
    window.location.href = response.hostedUrl;
    
  } catch (error) {
    if (error.message.includes('plan change')) {
      showMessage("Switching your plan...", "info");
    } else {
      showError(error.message);
    }
  }
}
```

### Database Tracking

Query to find all plan changes:

```sql
SELECT 
  id,
  user_id,
  price_id,
  status,
  canceled_at,
  metadata->>'cancelReason' as cancel_reason,
  metadata->>'upgradedTo' as upgraded_to,
  metadata->>'downgradedTo' as downgraded_to
FROM subscriptions
WHERE metadata->>'cancelReason' = 'plan_change'
ORDER BY canceled_at DESC;
```

### Analytics

Track upgrade/downgrade metrics:

```typescript
// Upgrades
const upgrades = await db
  .select()
  .from(subscriptions)
  .where(
    and(
      eq(subscriptions.status, 'canceled'),
      sql`metadata->>'cancelReason' = 'plan_change'`,
      sql`metadata->>'upgradedTo' IS NOT NULL`
    )
  );

// Downgrades
const downgrades = await db
  .select()
  .from(subscriptions)
  .where(
    and(
      eq(subscriptions.status, 'canceled'),
      sql`metadata->>'cancelReason' = 'plan_change'`,
      sql`metadata->>'downgradedTo' IS NOT NULL`
    )
  );

console.log(`Upgrades: ${upgrades.length}, Downgrades: ${downgrades.length}`);
```
