# Mock Razorpay Architecture

## System Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        Application Layer                         │
│                                                                  │
│  ┌──────────────────┐      ┌──────────────────┐                │
│  │  Subscription    │      │  Subscription    │                │
│  │   Controller     │─────▶│    Service       │                │
│  └──────────────────┘      └──────────────────┘                │
│                                     │                            │
└─────────────────────────────────────┼────────────────────────────┘
                                      │
                                      │ import razorpayClient
                                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                      razorpay.ts (Config)                        │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Auto-Detection Logic:                                     │  │
│  │ - Check USE_MOCK_RAZORPAY env var                        │  │
│  │ - Check if credentials are empty                         │  │
│  │ - Decide: Mock or Real client                            │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                  │
│           ┌───────────────┴────────────────┐                    │
│           ▼                                 ▼                    │
│  ┌─────────────────┐            ┌──────────────────┐           │
│  │  MOCK MODE      │            │   REAL MODE      │           │
│  │  razorpay.mock  │            │  Razorpay SDK    │           │
│  └─────────────────┘            └──────────────────┘           │
└─────────────────────────────────────────────────────────────────┘
           │                                 │
           ▼                                 ▼
  ┌─────────────────┐            ┌──────────────────┐
  │  In-Memory      │            │   Razorpay       │
  │  Storage        │            │   Cloud API      │
  │  (Mock Data)    │            │  (Real Payments) │
  └─────────────────┘            └──────────────────┘
```

## Mock vs Real Comparison

| Aspect | Mock Razorpay | Real Razorpay |
|--------|---------------|---------------|
| **Setup** | Zero config needed | Requires business verification |
| **Credentials** | Optional (auto-generates) | Required (API keys) |
| **Cost** | Free | Transaction fees apply |
| **Speed** | Instant (in-memory) | Network dependent |
| **Data Persistence** | Session only (resets) | Permanent (cloud) |
| **Payments** | Simulated | Real money |
| **Webhooks** | Not generated | Full webhook support |
| **Use Case** | Development & Testing | Production |

## Decision Flow

```
                    ┌─────────────────┐
                    │  App Starts     │
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────────┐
                    │ Load environment    │
                    │ variables           │
                    └────────┬────────────┘
                             │
                             ▼
              ┌──────────────────────────────┐
              │ USE_MOCK_RAZORPAY = true?    │
              └──────┬────────────┬──────────┘
                YES  │            │  NO
                     ▼            ▼
          ┌──────────────┐  ┌────────────────────┐
          │  Use Mock    │  │ Credentials exist? │
          └──────────────┘  └─────┬──────┬───────┘
                             YES  │      │  NO
                                  ▼      ▼
                          ┌───────────┐ ┌──────────┐
                          │ Use Real  │ │ Use Mock │
                          └───────────┘ └──────────┘
```

## API Compatibility

```
┌────────────────────────────────────────────────────────────┐
│         Application Code (No changes needed!)              │
│                                                            │
│  const customer = await razorpayClient.customers.create()  │
│  const sub = await razorpayClient.subscriptions.create()  │
│  await razorpayClient.subscriptions.cancel()              │
└────────────────────────────────────────────────────────────┘
                            │
                            │ Works with both!
                            │
        ┌───────────────────┴───────────────────┐
        │                                       │
        ▼                                       ▼
┌──────────────────┐                 ┌──────────────────┐
│   Mock Client    │                 │   Real Client    │
│  (Development)   │                 │  (Production)    │
│                  │                 │                  │
│ ✓ Same methods   │                 │ ✓ Same methods   │
│ ✓ Same params    │                 │ ✓ Same params    │
│ ✓ Same responses │                 │ ✓ Same responses │
└──────────────────┘                 └──────────────────┘
```

## Environment Configuration Flow

```
Development Environment (.env)
├── USE_MOCK_RAZORPAY=true
├── RAZORPAY_KEY_ID=(empty or mock)
└── RAZORPAY_KEY_SECRET=(empty or mock)
    │
    └──▶ Mock Client Loaded
         └──▶ Console: "⚠️ Using MOCK Razorpay client"

Production Environment (.env)
├── USE_MOCK_RAZORPAY=false
├── RAZORPAY_KEY_ID=rzp_live_xxx
├── RAZORPAY_KEY_SECRET=actual_secret
└── RAZORPAY_WEBHOOK_SECRET=actual_webhook_secret
    │
    └──▶ Real Client Loaded
         └──▶ Console: "✅ Using real Razorpay client"
```

## Mock Data Storage

```
┌──────────────────────────────────────┐
│      MockRazorpayStorage             │
│                                      │
│  ┌────────────────────────────────┐ │
│  │  customers: Map<id, Customer>  │ │
│  │    cust_abc123 → {...}         │ │
│  │    cust_def456 → {...}         │ │
│  └────────────────────────────────┘ │
│                                      │
│  ┌────────────────────────────────┐ │
│  │  subscriptions: Map<id, Sub>   │ │
│  │    sub_xyz789 → {...}          │ │
│  │    sub_pqr321 → {...}          │ │
│  └────────────────────────────────┘ │
│                                      │
│  ┌────────────────────────────────┐ │
│  │  plans: Map<id, Plan>          │ │
│  │    plan_monthly → {...}        │ │
│  │    plan_yearly → {...}         │ │
│  └────────────────────────────────┘ │
└──────────────────────────────────────┘
         │
         │ Server Restart
         ▼
    [All cleared]
```

## Subscription Lifecycle (Mock)

```
Create Subscription
      │
      ▼
┌─────────────┐
│ Status:     │
│ "created"   │
└──────┬──────┘
       │
       │ Wait 2 seconds (simulated payment processing)
       │
       ▼
┌─────────────┐
│ Status:     │
│ "active"    │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────┐
│ Cancel with end=true?       │
└──────┬───────────┬──────────┘
   YES │           │ NO
       │           │
       ▼           ▼
┌──────────┐  ┌──────────┐
│ "active" │  │"cancelled"│
│ (until   │  │ (ended_at │
│  end)    │  │  = now)   │
└──────────┘  └──────────┘
```

## Test Flow

```
npm run test:razorpay
      │
      ▼
┌──────────────────────────┐
│  Load Mock Environment   │
│  USE_MOCK_RAZORPAY=true  │
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│  1. Create Customer      │ ──▶ ✓ cust_xxx created
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│  2. Fetch Plan           │ ──▶ ✓ plan_xxx fetched
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│  3. Create Subscription  │ ──▶ ✓ sub_xxx created
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│  4. Wait for Activation  │ ──▶ ✓ Status: active
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│  5. Update Subscription  │ ──▶ ✓ Quantity updated
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│  6. Cancel Subscription  │ ──▶ ✓ Cancelled
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│  7. Fetch All Subs       │ ──▶ ✓ Listed
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│  8. Edit Customer        │ ──▶ ✓ Updated
└────────┬─────────────────┘
         │
         ▼
    ✅ All Tests Passed!
```

## Console Output Example

```
Development Mode:
⚠️  Using MOCK Razorpay client - Real payments will not be processed!
💡 Set USE_MOCK_RAZORPAY=false and provide real credentials to use production Razorpay
[MOCK RAZORPAY] Creating customer { name: 'John Doe', email: 'john@example.com' }
[MOCK RAZORPAY] Customer created: cust_a1b2c3d4e5f6
[MOCK RAZORPAY] Creating subscription { plan_id: 'plan_xyz', customer_id: 'cust_abc' }
[MOCK RAZORPAY] Subscription created: sub_123456789abc
[MOCK RAZORPAY] Subscription activated: sub_123456789abc

Production Mode:
✅ Using real Razorpay client
```
