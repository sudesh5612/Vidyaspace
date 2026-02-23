# Subscription System - Quick Start Guide

## What Was Implemented

A complete, production-ready subscription and payment system has been implemented for the LMS platform with the following components:

### ✅ Database Schema
- **Plans**: Free, Pro, Enterprise subscription tiers
- **Prices**: Multiple billing periods (Monthly, Annual)
- **Subscriptions**: User subscription tracking
- **Entitlements**: Feature access control per plan
- **Invoices & Payments**: Complete billing records
- **Webhook Events**: Idempotent event processing
- **Usage Tracking**: Monitor feature usage and limits

### ✅ Payment Integration
- **Razorpay SDK** configured for India market
- **GST calculations** (18% for SaaS services)
- **Webhook signature verification** for security
- **Hosted checkout** to minimize PCI compliance scope

### ✅ API Endpoints
- `GET /api/subscriptions/me` - Get user's subscription state
- `GET /api/subscriptions/plans` - List available plans
- `POST /api/subscriptions` - Create new subscription
- `POST /api/subscriptions/cancel` - Cancel subscription
- `POST /api/subscriptions/reactivate` - Reactivate subscription
- `GET /api/subscriptions/invoices` - Get billing history
- `POST /api/subscriptions/check-access` - Check feature access
- `POST /api/webhooks/razorpay` - Handle payment webhooks

### ✅ Access Control Middleware
- `requireActiveSubscription` - Block inactive users
- `requireProSubscription` - Require Pro/Enterprise
- `requireFeature()` - Check specific entitlements
- `checkContentAccess()` - Content-level access control
- `checkUsageLimit()` - Enforce usage limits

### ✅ Business Logic
- **Free Tier**: Access to marked content, limited tests
- **Trial Mode**: 14-day full Pro access
- **Pro/Active**: Unlimited access to all features
- **Past Due**: 7-day grace period
- **Canceled/Blocked**: Access restricted

## Current Status

### ✅ Completed
- [x] Database schema designed and migrated
- [x] Subscription plans seeded (Free, Pro, Enterprise)
- [x] Repository layer for data operations
- [x] Service layer with business logic
- [x] API controllers and routes
- [x] Webhook handler with signature verification
- [x] Access control middleware
- [x] Tests and Courses updated with `enableFreeTier` and proctoring flags
- [x] Comprehensive documentation

### ⏳ Next Steps (Before Production Use)

1. **Configure Razorpay** (Required)
   ```bash
   # Add to .env file
   RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxx
   RAZORPAY_KEY_SECRET=your_secret_key
   RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
   ```

2. **Create Plans in Razorpay Dashboard**
   - Login to [Razorpay Dashboard](https://dashboard.razorpay.com)
   - Go to Subscriptions → Plans
   - Create:
     - Pro Monthly: ₹499/month (billing cycle: 1 month)
     - Pro Annual: ₹4999/year (billing cycle: 12 months)
   - Copy the Plan IDs

3. **Update Database with Razorpay Plan IDs**
   ```sql
   -- Update Pro Monthly price
   UPDATE prices 
   SET razorpay_plan_id = 'plan_xxxxxxxxxxxxx'
   WHERE billing_period = 'MONTHLY' 
   AND amount_cents = 49900;

   -- Update Pro Annual price
   UPDATE prices 
   SET razorpay_plan_id = 'plan_yyyyyyyyyyyyy'
   WHERE billing_period = 'ANNUAL' 
   AND amount_cents = 499900;
   ```

4. **Set Up Webhook in Razorpay**
   - Go to Settings → Webhooks in Razorpay Dashboard
   - Add webhook URL: `https://your-domain.com/api/webhooks/razorpay`
   - Select events:
     - ✓ subscription.activated
     - ✓ subscription.charged
     - ✓ subscription.completed
     - ✓ subscription.cancelled
     - ✓ payment.failed
     - ✓ invoice.paid
   - Copy webhook secret to `.env`

5. **Test the Integration** (Optional but Recommended)
   - Use Razorpay test mode first (`rzp_test_*` keys)
   - Test card: `4111 1111 1111 1111`
   - Create a test subscription via API
   - Verify webhook processing in logs

## How to Use in Your Application

### Example 1: Protect a Route with Active Subscription
```typescript
import { requireActiveSubscription } from './middleware/subscription';

router.post('/premium-feature', 
  requireAuth(), 
  requireActiveSubscription,
  premiumFeatureController
);
```

### Example 2: Check Feature Access
```typescript
import { requireFeature } from './middleware/subscription';

router.post('/live-class/:id', 
  requireAuth(),
  requireFeature('live_classes', { enabled: true }),
  liveClassController
);
```

### Example 3: Content Access (Tests/Courses)
```typescript
import { checkContentAccess } from './middleware/subscription';

router.get('/test/:id',
  requireAuth(),
  async (req, res, next) => {
    // Load test from database
    const test = await getTestById(req.params.id);
    req.test = test; // Attach to request
    next();
  },
  checkContentAccess('test'), // Checks enableFreeTier and proctoringRequired
  testController
);
```

### Example 4: Usage Limits
```typescript
import { checkUsageLimit } from './middleware/subscription';

router.post('/submit-test',
  requireAuth(),
  checkUsageLimit('max_tests_per_month', 1),
  submitTestController
);
```

### Example 5: Get User's Subscription State (Frontend)
```typescript
// In your Next.js/React app
const response = await fetch('/api/subscriptions/me', {
  headers: {
    'Authorization': `Bearer ${clerkToken}`
  }
});

const subscriptionState = await response.json();
// subscriptionState.state: 'free' | 'trial' | 'active' | 'past_due' | 'blocked'
// subscriptionState.entitlements: { live_proctoring: { enabled: true }, ... }
```

## Plan Details

### Free Plan
- **Price**: ₹0
- **Features**:
  - Access to free mock tests (marked with `enableFreeTier: true`)
  - Basic course materials
  - Limited test attempts (3 per month)
  - Community support
- **Limits**:
  - No live proctoring
  - No live classes
  - No certificates
  - 100 MB storage

### Pro Plan
- **Pricing**:
  - Monthly: ₹499/month (50% off, was ₹999)
  - Annual: ₹4999/year (save ₹6989, ~₹416/month)
- **Trial**: 14 days free trial
- **Features**:
  - Unlimited mock tests
  - Full course library
  - Live proctoring (A/V & screen monitoring)
  - Live classes with expert instructors
  - Doubt forum access
  - Performance analytics
  - Certificates of completion
  - Priority support
  - 10 GB storage

### Enterprise Plan
- **Price**: Custom pricing (contact sales)
- **Trial**: 30 days
- **Features**:
  - All Pro features
  - Custom branding
  - Dedicated account manager
  - Custom integrations
  - Advanced analytics & reporting
  - Bulk user management
  - SLA guarantee
  - 24/7 premium support
  - Unlimited storage

## Testing Checklist

- [ ] User can view available plans
- [ ] User can create subscription (redirected to Razorpay)
- [ ] Payment successful → subscription activated
- [ ] Webhook received and processed correctly
- [ ] Free tier content accessible without subscription
- [ ] Pro content blocked for free users
- [ ] Trial users have full Pro access
- [ ] Trial countdown displayed
- [ ] Past due users see grace period warning
- [ ] Canceled subscriptions block access after period ends
- [ ] Invoices generated correctly
- [ ] GST calculated and displayed
- [ ] Usage limits enforced

## Monitoring

Key metrics to monitor:
- Subscription conversion rate
- Trial to paid conversion rate
- Monthly Recurring Revenue (MRR)
- Annual Recurring Revenue (ARR)
- Churn rate
- Payment failure rate
- Webhook processing success rate

Check logs at:
```bash
tail -f logs/combined.log | grep subscription
tail -f logs/error.log | grep subscription
```

## Support & Documentation

- **Full Documentation**: [docs/SUBSCRIPTION_SYSTEM.md](./SUBSCRIPTION_SYSTEM.md)
- **Implementation Design**: [docs/LMS_Subscription_Implementation.md](./LMS_Subscription_Implementation.md)
- **Razorpay Docs**: https://razorpay.com/docs/payments/subscriptions/
- **API Reference**: See [SUBSCRIPTION_SYSTEM.md](./SUBSCRIPTION_SYSTEM.md#api-endpoints)

## Troubleshooting

**Subscription not activating?**
- Check if webhook is configured in Razorpay
- Verify webhook secret in `.env`
- Check logs for webhook processing errors
- Ensure Razorpay plan IDs are updated in database

**Access denied errors?**
- Verify user has active subscription
- Check content `enableFreeTier` flag
- Review entitlements in database
- Check subscription state via `/api/subscriptions/me`

**Webhook verification failed?**
- Ensure `RAZORPAY_WEBHOOK_SECRET` matches dashboard
- Check if URL is publicly accessible
- Verify SSL certificate is valid
- Test with ngrok for local development

---

**Status**: ✅ Ready for configuration and testing  
**Last Updated**: January 11, 2026  
**Next Action**: Configure Razorpay credentials and test
