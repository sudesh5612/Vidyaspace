# Fix: Foreign Key Constraint Error

## Problem
Getting foreign key constraint error when creating subscriptions:
```
insert into "subscriptions" ... foreign key constraint violation
```

## Root Cause
The database doesn't have the required plans and prices seeded yet.

## Solution

### Step 1: Seed the Database
Run the subscription seed script to populate plans, prices, and entitlements:

```bash
npm run db:seed-subscriptions
```

You should see output like:
```
✅ Subscription plans seeding completed successfully!

📊 Summary:
   • Plans: 3
   • Prices: 4
   • Entitlements: 30

🎭 Mock Razorpay is READY!
   ✓ Mock plan IDs have been set
   ✓ You can now test subscriptions without real Razorpay credentials
```

### Step 2: Verify Mock Razorpay is Enabled
Check your `.env` file:

```env
# Option 1: Explicit enable
USE_MOCK_RAZORPAY=true

# Option 2: Leave credentials empty (auto-enables mock)
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

### Step 3: Get Available Plans
Test that plans are available:

```bash
curl http://localhost:3000/api/subscriptions/plans
```

You should get a response with plans including their IDs and prices.

### Step 4: Create a Subscription
Now you can create subscriptions! Use a `priceId` from the plans response:

```bash
curl -X POST http://localhost:3000/api/subscriptions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  -d '{
    "priceId": "UUID_FROM_PLANS_RESPONSE",
    "email": "user@example.com",
    "name": "Test User"
  }'
```

## What Was Fixed

1. **Updated seed file** to include mock Razorpay plan IDs:
   - `plan_free` - Free tier
   - `plan_pro_monthly` - Pro Monthly (₹499/month)
   - `plan_pro_annual` - Pro Annual (₹4999/year)
   - `plan_enterprise` - Enterprise

2. **These mock IDs work with mock Razorpay** out of the box
3. **No real Razorpay credentials needed** for development

## Database Schema

After seeding, you'll have:

**Plans Table:**
- FREE (code: 'FREE')
- PRO (code: 'PRO')  
- ENTERPRISE (code: 'ENTERPRISE')

**Prices Table:**
- Free tier (₹0)
- Pro Monthly (₹499 with 14-day trial)
- Pro Annual (₹4999 with 14-day trial)
- Enterprise (custom pricing)

**Entitlements Table:**
- 30+ entitlements defining what each plan can access
- Features like live_proctoring, live_classes, certificates, etc.

## Testing the Flow

### 1. Check Server Logs
When server starts, you should see:
```
⚠️  Using MOCK Razorpay client - Real payments will not be processed!
```

### 2. Get Plans
```javascript
GET /api/subscriptions/plans

Response:
{
  "success": true,
  "data": {
    "plans": [
      {
        "plan": { "id": "...", "code": "PRO", "name": "Pro" },
        "prices": [
          { "id": "...", "amountCents": 49900, "billingPeriod": "MONTHLY" }
        ]
      }
    ]
  }
}
```

### 3. Create Subscription
```javascript
POST /api/subscriptions
Body: {
  "priceId": "price-uuid-from-above",
  "email": "user@example.com",
  "name": "John Doe"
}

Response:
{
  "success": true,
  "data": {
    "subscriptionId": "...",
    "hostedUrl": "https://mock-razorpay.com/subscription/...",
    "status": "incomplete"
  }
}
```

### 4. Check Subscription Status
After 2 seconds (mock auto-activates):
```javascript
GET /api/subscriptions/me

Response:
{
  "success": true,
  "data": {
    "state": "active",
    "planCode": "PRO",
    "planName": "Pro",
    "features": [...],
    "entitlements": {...}
  }
}
```

## For Production

When you get real Razorpay credentials:

1. **Create real plans in Razorpay Dashboard**
2. **Update the prices table**:
   ```sql
   UPDATE prices 
   SET razorpay_plan_id = 'plan_real_id_from_razorpay'
   WHERE id = 'your-price-uuid';
   ```
3. **Update .env**:
   ```env
   USE_MOCK_RAZORPAY=false
   RAZORPAY_KEY_ID=rzp_live_xxxxx
   RAZORPAY_KEY_SECRET=your_real_secret
   RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
   ```
4. **Restart server** - it will automatically use real Razorpay!

## Troubleshooting

### Still getting foreign key errors?
1. Make sure you ran `npm run db:seed-subscriptions`
2. Check if plans exist: Query the `plans` table in your database
3. Verify the `priceId` you're passing exists in the `prices` table

### Prices table is empty?
Run the seed script again:
```bash
npm run db:seed-subscriptions
```

### Mock not activating?
Check server startup logs for:
```
⚠️  Using MOCK Razorpay client - Real payments will not be processed!
```

If you see `✅ Using real Razorpay client`, then:
- Set `USE_MOCK_RAZORPAY=true` in .env
- Or clear `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`

## Summary

✅ **Run seed script**: `npm run db:seed-subscriptions`  
✅ **Verify mock enabled**: Check server logs  
✅ **Test**: GET /api/subscriptions/plans  
✅ **Create subscription**: Use priceId from plans  

**Your subscription system should now work perfectly with mock Razorpay!** 🎉
