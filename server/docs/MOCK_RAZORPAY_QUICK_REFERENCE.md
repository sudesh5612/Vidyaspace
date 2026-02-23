# Mock Razorpay - Quick Reference

## 🚀 Quick Start

### Enable Mock Razorpay
```env
# .env file
USE_MOCK_RAZORPAY=true
```

Or just leave Razorpay credentials empty - mock auto-enables!

### Console Indicator
```
⚠️  Using MOCK Razorpay client - Real payments will not be processed!
```

---

## 📋 Supported APIs

| API | Method | Status |
|-----|--------|--------|
| **Customers** | `create()`, `fetch()`, `edit()` | ✅ |
| **Subscriptions** | `create()`, `fetch()`, `cancel()`, `pause()`, `resume()`, `update()` | ✅ |
| **Plans** | `fetch()`, `create()` | ✅ |

---

## 🎯 Common Operations

### Create Subscription
```typescript
const subscription = await razorpayClient.subscriptions.create({
  plan_id: 'plan_xxx',
  customer_id: 'cust_xxx',
  total_count: 0,
  quantity: 1,
  customer_notify: 1,
});
// Auto-activates after 2 seconds
```

### Cancel Subscription
```typescript
// Cancel at period end
await razorpayClient.subscriptions.cancel(subId, true);

// Cancel immediately
await razorpayClient.subscriptions.cancel(subId, false);
```

### Create Customer
```typescript
const customer = await razorpayClient.customers.create({
  name: 'John Doe',
  email: 'john@example.com',
  notes: { userId: 'user_123' },
});
```

---

## 🔄 Switching to Production

### Development (Mock)
```env
USE_MOCK_RAZORPAY=true
# or leave credentials empty
```

### Production (Real)
```env
USE_MOCK_RAZORPAY=false
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_secret_key
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```

---

## ⚡ Key Points

- ✅ Mock data is stored **in-memory** (resets on restart)
- ✅ Generates realistic IDs: `sub_xxx`, `cust_xxx`, `plan_xxx`
- ✅ Subscriptions auto-activate after **2 seconds**
- ✅ All operations are **logged** with `[MOCK RAZORPAY]` prefix
- ❌ No real payment processing
- ❌ No webhook events generated
- ❌ Data doesn't persist across restarts

---

## 📖 Full Documentation

See [MOCK_RAZORPAY_GUIDE.md](./MOCK_RAZORPAY_GUIDE.md) for complete details.
