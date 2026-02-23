# Subscription System Implementation Guide

## Overview

This document provides a comprehensive guide to the subscription system implementation for the LMS platform. The system supports Free Tier, Trial, and Pro/Enterprise subscription plans with Razorpay integration for payment processing.

## Architecture

### Components

1. **Database Layer** (`src/db/schema/subscriptions.ts`)
   - Plans, Prices, Subscriptions
   - Entitlements, Invoices, Payments
   - Webhook Events, Usage Tracking

2. **Configuration** (`src/config/razorpay.ts`)
   - Razorpay SDK initialization
   - Webhook signature verification
   - GST calculations

3. **Repository Layer** (`src/subscriptions/subscriptions.repository.ts`)
   - Database operations
   - Idempotent webhook handling

4. **Service Layer** (`src/subscriptions/subscriptions.service.ts`)
   - Business logic
   - Access control
   - Webhook processing

5. **API Layer**
   - Controllers (`subscriptions.controller.ts`, `webhook.controller.ts`)
   - Routes (`subscriptions.routes.ts`, `webhook.routes.ts`)

6. **Middleware** (`src/middleware/subscription.ts`)
   - Access control
   - Feature gating
   - Usage limits

## Setup Instructions

### 1. Environment Variables

Add the following to your `.env` file:

```env
# Razorpay Configuration
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret_key
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret

# Subscription Configuration
SUBSCRIPTION_GRACE_PERIOD_DAYS=7
DEFAULT_TRIAL_DAYS=14
```

### 2. Database Migration

Generate and apply database migrations:

```bash
npm run db:generate
npm run db:push
```

### 3. Seed Subscription Plans

Initialize plans, prices, and entitlements:

```bash
npm run db:seed-subscriptions
```

This creates:
- **Free Plan**: Basic access with limited features
- **Pro Plan**: Full access with Monthly (₹499) and Annual (₹4999) pricing
- **Enterprise Plan**: Custom pricing for institutions

### 4. Razorpay Setup

1. **Create Plans in Razorpay Dashboard**
   - Go to [Razorpay Dashboard](https://dashboard.razorpay.com)
   - Navigate to Subscriptions → Plans
   - Create plans matching your database:
     - Pro Monthly: ₹499/month, billing cycle: 1 month
     - Pro Annual: ₹4999/year, billing cycle: 12 months

2. **Update Database with Razorpay Plan IDs**
   ```sql
   UPDATE prices 
   SET razorpay_plan_id = 'plan_xxxxxxxxxxxxx'
   WHERE plan_id = 'your-pro-plan-id' AND billing_period = 'MONTHLY';
   ```

3. **Configure Webhook**
   - In Razorpay Dashboard → Settings → Webhooks
   - Add webhook URL: `https://your-domain.com/api/webhooks/razorpay`
   - Select events:
     - `subscription.activated`
     - `subscription.charged`
     - `subscription.completed`
     - `subscription.cancelled`
     - `subscription.paused`
     - `subscription.resumed`
     - `payment.failed`
     - `invoice.paid`
   - Copy webhook secret to `RAZORPAY_WEBHOOK_SECRET`

## API Endpoints

### Subscription Management

#### Get Current User's Subscription
```http
GET /api/subscriptions/me
Authorization: Bearer <clerk-token>

Response:
{
  "state": "active" | "trial" | "free" | "past_due" | "canceled" | "blocked",
  "planCode": "PRO",
  "planName": "Pro",
  "features": [...],
  "entitlements": {...},
  "trialDaysRemaining": 10,
  "currentPeriodEnd": "2026-02-11T00:00:00Z",
  "cancelAtPeriodEnd": false
}
```

#### Get Available Plans
```http
GET /api/subscriptions/plans

Response:
{
  "plans": [
    {
      "id": "...",
      "code": "PRO",
      "name": "Pro",
      "description": "...",
      "features": [...],
      "prices": [
        {
          "id": "...",
          "amountCents": 49900,
          "billingPeriod": "MONTHLY",
          "trialDays": 14
        }
      ]
    }
  ]
}
```

#### Create Subscription
```http
POST /api/subscriptions
Authorization: Bearer <clerk-token>
Content-Type: application/json

{
  "priceId": "price-id-from-database",
  "metadata": {
    "source": "web"
  }
}

Response:
{
  "subscriptionId": "...",
  "hostedUrl": "https://rzp.io/i/xxxxx",
  "status": "trialing"
}
```

#### Cancel Subscription
```http
POST /api/subscriptions/cancel
Authorization: Bearer <clerk-token>
Content-Type: application/json

{
  "cancelAtPeriodEnd": true
}
```

#### Get Invoices
```http
GET /api/subscriptions/invoices?limit=10
Authorization: Bearer <clerk-token>
```

### Access Control

#### Check Feature Access
```http
POST /api/subscriptions/check-access
Authorization: Bearer <clerk-token>
Content-Type: application/json

{
  "feature": "live_proctoring",
  "requiredEntitlement": {
    "enabled": true
  }
}

Response:
{
  "hasAccess": true,
  "subscriptionState": {...}
}
```

#### Check Content Access
```http
POST /api/subscriptions/check-content-access
Authorization: Bearer <clerk-token>
Content-Type: application/json

{
  "contentType": "test",
  "enableFreeTier": false,
  "requiresPro": true
}
```

## Middleware Usage

### Require Active Subscription
```typescript
import { requireActiveSubscription } from '../middleware/subscription';

router.post('/protected-endpoint', 
  requireAuth(), 
  requireActiveSubscription,
  controller.handler
);
```

### Require Specific Feature
```typescript
import { requireFeature } from '../middleware/subscription';

router.post('/live-class', 
  requireAuth(), 
  requireFeature('live_classes', { enabled: true }),
  controller.handler
);
```

### Require Pro Subscription
```typescript
import { requireProSubscription } from '../middleware/subscription';

router.post('/proctored-test', 
  requireAuth(), 
  requireProSubscription,
  controller.handler
);
```

### Check Content Access
```typescript
import { checkContentAccess } from '../middleware/subscription';

router.get('/test/:id', 
  requireAuth(),
  loadTest, // Load test and attach to req.test
  checkContentAccess('test'),
  controller.handler
);
```

### Usage Limits
```typescript
import { checkUsageLimit } from '../middleware/subscription';

router.post('/create-test', 
  requireAuth(),
  checkUsageLimit('max_tests_per_month', 1),
  controller.handler
);
```

## Subscription Flow

### 1. User Selects Plan
```typescript
// Frontend: Display plans
const plans = await fetch('/api/subscriptions/plans');
```

### 2. Create Subscription
```typescript
// Frontend: Create subscription
const response = await fetch('/api/subscriptions', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: JSON.stringify({ priceId: selectedPriceId })
});

const { hostedUrl } = await response.json();
// Redirect user to Razorpay hosted checkout
window.location.href = hostedUrl;
```

### 3. Razorpay Processes Payment
- User completes payment on Razorpay
- Razorpay sends webhook to `/api/webhooks/razorpay`
- System verifies signature and processes event

### 4. Subscription Activated
- Database updated with subscription status
- User gains access to Pro features
- Invoice and payment records created

## Webhook Processing

### Event Flow
1. Razorpay sends webhook with `x-razorpay-signature` header
2. System verifies signature using webhook secret
3. Event stored in `webhook_events` table (idempotent)
4. Event processed asynchronously
5. Subscription/invoice/payment records updated
6. Immediate 200 response to Razorpay

### Handled Events
- `subscription.activated` - Subscription becomes active
- `subscription.charged` - Recurring payment successful
- `subscription.cancelled` - Subscription canceled
- `payment.failed` - Payment failed, subscription past_due
- `invoice.paid` - Invoice marked as paid

## Access Control Logic

### Free Tier
- Access to content with `enableFreeTier: true`
- Limited test attempts (3/month)
- No proctoring, live classes, or certificates

### Trial
- Full Pro access during trial period
- Trial countdown displayed
- Auto-converts to paid or free after trial

### Pro/Active
- Full access to all Pro features
- Unlimited tests and content
- Live proctoring and classes enabled

### Past Due
- Grace period (7 days default)
- Limited access during grace
- Blocked after grace expires

### Canceled/Blocked
- Access restricted
- Upgrade prompt shown

## GST Handling (India)

The system automatically calculates GST at 18% for Indian customers:

```typescript
import { calculateGST } from '../config/razorpay';

const { baseAmount, gstAmount, totalAmount } = calculateGST(49900);
// baseAmount: 42288 paise (₹422.88)
// gstAmount: 7612 paise (₹76.12)  
// totalAmount: 49900 paise (₹499.00)
```

Invoices include:
- Subtotal (base amount)
- Tax details (GST breakdown)
- Total amount

## Testing

### Test Mode
1. Use Razorpay test keys (`rzp_test_*`)
2. Use test card: `4111 1111 1111 1111`
3. Any future expiry date
4. Any CVV

### Webhook Testing
```bash
# Use ngrok or similar for local webhook testing
ngrok http 3000

# Update Razorpay webhook URL to ngrok URL
https://your-ngrok-url.ngrok.io/api/webhooks/razorpay
```

## Monitoring

### Key Metrics
- Subscription conversion rate
- Trial-to-paid conversion
- Churn rate
- Revenue (MRR, ARR)
- Webhook processing success rate
- Payment failure rate

### Logs
All subscription operations are logged with context:
```typescript
logger.info('Created subscription', { userId, subscriptionId, planCode });
logger.error('Payment failed', { userId, invoiceId, reason });
```

## Security Considerations

1. **Webhook Signature Verification**
   - All webhooks verified with HMAC-SHA256
   - Reject invalid signatures

2. **Idempotency**
   - Duplicate webhooks safely ignored
   - Event IDs stored and checked

3. **PCI Compliance**
   - No card data stored in database
   - Razorpay handles all payment data
   - Hosted checkout minimizes PCI scope

4. **Access Control**
   - All subscription endpoints require authentication
   - Feature access checked on every request
   - Subscription state cached per request

## Troubleshooting

### Webhook Not Received
1. Check webhook URL is publicly accessible
2. Verify webhook secret matches Razorpay dashboard
3. Check Razorpay webhook logs for errors
4. Ensure SSL certificate is valid

### Subscription Not Activating
1. Check webhook was processed (check `webhook_events` table)
2. Verify Razorpay plan ID matches database
3. Check logs for processing errors
4. Manually sync with Razorpay API if needed

### Access Denied Errors
1. Check user has active subscription
2. Verify entitlements are set correctly
3. Check content `enableFreeTier` flag
4. Review subscription state in database

## Future Enhancements

- [ ] Usage-based billing
- [ ] Per-seat pricing for Enterprise
- [ ] Subscription upgrades/downgrades with proration
- [ ] Dunning management (automated retry logic)
- [ ] Export invoices as PDF
- [ ] Multi-currency support
- [ ] Subscription analytics dashboard
- [ ] Referral/coupon system

## Support

For issues or questions:
1. Check logs in `logs/` directory
2. Review Razorpay dashboard for payment details
3. Check `webhook_events` table for processing status
4. Contact Razorpay support for payment issues

---

**Last Updated**: January 11, 2026
**Version**: 1.0.0
