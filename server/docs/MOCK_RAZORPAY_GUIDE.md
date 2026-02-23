# Mock Razorpay Setup Guide

## Overview

This project includes a mock Razorpay implementation that simulates the real Razorpay API interactions. This is useful for:

- **Development**: Test subscription flows without real payment credentials
- **Testing**: Verify integration without processing actual payments
- **CI/CD**: Run automated tests without external dependencies
- **Waiting for business details**: Continue development while waiting for Razorpay account approval

## Features

The mock Razorpay client mimics the following real Razorpay APIs:

### ✅ Implemented Features

1. **Customer API**
   - `customers.create()` - Create a customer
   - `customers.fetch()` - Fetch customer details
   - `customers.edit()` - Update customer information

2. **Subscription API**
   - `subscriptions.create()` - Create a subscription
   - `subscriptions.fetch()` - Fetch subscription details
   - `subscriptions.cancel()` - Cancel a subscription (immediate or at cycle end)
   - `subscriptions.pause()` - Pause a subscription
   - `subscriptions.resume()` - Resume a paused subscription
   - `subscriptions.update()` - Update subscription parameters
   - `subscriptions.fetchAll()` - List all subscriptions

3. **Plan API**
   - `plans.fetch()` - Fetch plan details (returns mock data)
   - `plans.create()` - Create a plan

### 🎭 Mock Behavior

- **In-Memory Storage**: All data is stored in memory (resets on server restart)
- **Auto-Generated IDs**: Generates realistic Razorpay-like IDs (`sub_xxxxx`, `cust_xxxxx`, etc.)
- **Realistic Timestamps**: Uses proper Unix timestamps
- **Async Simulation**: Subscriptions auto-activate after 2 seconds (simulating payment processing)
- **Payment URLs**: Generates mock payment URLs for testing
- **Status Transitions**: Properly handles status changes (created → active, active → cancelled, etc.)

## Configuration

### Option 1: Auto-Enable (Recommended for Development)

The mock is **automatically enabled** when:
- Razorpay credentials are empty or not set
- `RAZORPAY_KEY_ID` is not configured
- `RAZORPAY_KEY_SECRET` is not configured

No additional configuration needed! Just leave the Razorpay env variables empty.

### Option 2: Explicit Enable

Force enable mock Razorpay even if credentials are present:

```env
USE_MOCK_RAZORPAY=true
```

### Option 3: Use Real Razorpay

When you have real credentials:

```env
USE_MOCK_RAZORPAY=false
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_actual_secret_key
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```

## Usage Examples

### Testing Subscription Flow

1. **Get Available Plans**
   ```bash
   GET /api/subscriptions/plans
   ```

2. **Create a Subscription**
   ```bash
   POST /api/subscriptions
   {
     "priceId": "your-price-id",
     "email": "user@example.com",
     "name": "Test User"
   }
   ```

3. **Check Subscription Status**
   ```bash
   GET /api/subscriptions/me
   ```

4. **Cancel Subscription**
   ```bash
   POST /api/subscriptions/cancel
   {
     "cancelAtPeriodEnd": true
   }
   ```

### Mock Data Persistence

**Important**: Mock data is stored in memory and will be **lost on server restart**. This is intentional for development/testing purposes.

## Console Output

When mock Razorpay is active, you'll see clear indicators in the console:

```
⚠️  Using MOCK Razorpay client - Real payments will not be processed!
💡 Set USE_MOCK_RAZORPAY=false and provide real credentials to use production Razorpay
```

All mock operations are logged with `[MOCK RAZORPAY]` prefix:

```
[MOCK RAZORPAY] Creating customer { name: 'John Doe', email: 'john@example.com' }
[MOCK RAZORPAY] Customer created: cust_a1b2c3d4e5f6
[MOCK RAZORPAY] Creating subscription { plan_id: 'plan_xyz', customer_id: 'cust_abc' }
[MOCK RAZORPAY] Subscription created: sub_123456789abc
[MOCK RAZORPAY] Subscription activated: sub_123456789abc
```

## Transitioning to Production

When you're ready to use real Razorpay:

1. **Get Razorpay Credentials**
   - Sign up at [Razorpay Dashboard](https://dashboard.razorpay.com)
   - Complete business verification
   - Get API keys from Settings → API Keys

2. **Update Environment Variables**
   ```env
   USE_MOCK_RAZORPAY=false
   RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxx
   RAZORPAY_KEY_SECRET=your_actual_secret_key
   RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
   ```

3. **Verify Configuration**
   - Server will log: `✅ Using real Razorpay client`
   - Test with a small amount first
   - Enable Razorpay webhooks for production

4. **Configure Webhooks**
   - Webhook URL: `https://your-api-domain.com/api/webhooks/razorpay`
   - Events to subscribe: 
     - `subscription.activated`
     - `subscription.charged`
     - `subscription.cancelled`
     - `subscription.completed`
     - `subscription.paused`
     - `subscription.resumed`
     - `payment.failed`

## Testing Scenarios

### Scenario 1: New Subscription
```javascript
// 1. Create subscription (status: created)
const sub = await subscriptions.create({ plan_id, customer_id });
// 2. Wait 2 seconds
// 3. Auto-activates (status: active)
```

### Scenario 2: Cancel at Period End
```javascript
// 1. Cancel with cancelAtPeriodEnd=true
await subscriptions.cancel(subId, true);
// 2. Status remains: active
// 3. has_scheduled_changes: true
// 4. change_scheduled_at: <period_end_timestamp>
```

### Scenario 3: Immediate Cancellation
```javascript
// 1. Cancel with cancelAtPeriodEnd=false
await subscriptions.cancel(subId, false);
// 2. Status: cancelled
// 3. ended_at: <current_timestamp>
```

## Limitations

### What Mock Doesn't Support

1. **Payments**: No actual payment processing
2. **Webhooks**: No webhook events generated (you can test webhook handlers separately)
3. **Razorpay Dashboard**: Mock data doesn't appear in Razorpay dashboard
4. **Data Persistence**: Data resets on server restart
5. **Payment Methods**: No payment method collection/verification
6. **Invoices**: Limited invoice simulation
7. **Addons/Offers**: Not implemented in mock

### What to Test Separately

When switching to production, specifically test:
- Payment method collection
- Actual payment processing
- Webhook event handling
- Invoice generation
- Retry logic for failed payments
- Dunning management

## Troubleshooting

### Mock Not Activating

**Problem**: Server logs show "Using real Razorpay client" but you want mock

**Solution**: 
```env
USE_MOCK_RAZORPAY=true
```

### Subscription Not Activating

**Problem**: Subscription stays in "created" status

**Solution**: Wait 2 seconds - activation is simulated with a delay. This mimics real-world payment processing time.

### Data Lost After Restart

**Problem**: Subscriptions disappear after server restart

**Solution**: This is expected behavior. For persistent testing:
1. Use database seeding scripts
2. Run `npm run seed:subscriptions` after server starts
3. Or switch to real Razorpay for persistent data

## Best Practices

1. **Use Mock for Development**
   - Keep `USE_MOCK_RAZORPAY=true` in development
   - Speeds up testing without API calls
   - No cost for test transactions

2. **Use Real Razorpay for Staging**
   - Test with real API in staging environment
   - Use Razorpay test mode (`rzp_test_*` keys)
   - Verify webhook handling

3. **Use Real Razorpay for Production**
   - Always use production keys (`rzp_live_*`)
   - Enable webhook signature verification
   - Monitor payment success rates

4. **Environment-Specific Config**
   ```
   # .env.development
   USE_MOCK_RAZORPAY=true

   # .env.staging
   USE_MOCK_RAZORPAY=false
   RAZORPAY_KEY_ID=rzp_test_xxxxx

   # .env.production
   USE_MOCK_RAZORPAY=false
   RAZORPAY_KEY_ID=rzp_live_xxxxx
   ```

## Support

For issues or questions:
1. Check server logs for `[MOCK RAZORPAY]` messages
2. Verify environment variables are set correctly
3. Review subscription flow in database
4. Test with curl/Postman before frontend integration

## Related Documentation

- [Razorpay Subscriptions API](https://razorpay.com/docs/api/subscriptions/)
- [Subscription Implementation Summary](./SUBSCRIPTION_IMPLEMENTATION_SUMMARY.md)
- [Subscription Quick Start](./SUBSCRIPTION_QUICK_START.md)
