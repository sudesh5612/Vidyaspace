**Subscription Implementation Design for LMS (Next.js + Express + PostgreSQL/Drizzle + Razorpay)**

Prepared for: Amit Kumar (SR ENGINEER) | Date: Jan 4, 2026

\

# **Table of Contents**
1\. Overview

2\. Requirements & Assumptions

3\. Architecture & Data Model

4\. Access Control: Free Tier, Trial, Pro

5\. Payment Integration: Razorpay Subscriptions

6\. Webhooks: Signature Verification & Idempotency

7\. Proration, Trials, Dunning & Grace

8\. GST & Invoicing (India)

9\. API Endpoints (Express) & Client Gating (Next.js)

10\. Deployment & Operations

11\. Security & Compliance (PCI DSS 4.0, RBI e‑mandate)

12\. Rollout Plan & Test Cases

13\. Appendix: Drizzle Schema Snippets

14\. References
# **1. Overview**
This document describes the subscription implementation for an LMS platform supporting a Free Tier, Trial Mode, and Pro (and above) plans. The stack includes Next.js (frontend), Express/Node.js (API), PostgreSQL with Drizzle ORM (data), and Razorpay Subscriptions (payments). The design provides feature gating based on entitlements, content flags (enableFreeTier), and compliant recurring payments for India, with extensibility for global expansion.
# **2. Requirements & Assumptions**
• Users can access selected free mock tests and course materials without a paid subscription (enableFreeTier=true).

• Trial Mode: temporary access to Pro features with usage caps; auto-converts to paid if user completes checkout.

• Pro/Higher Plans: unlock full feature set—live tests with A/V & screen proctoring, full course library, live classes, doubt forum, certificates.

• Payment methods: Razorpay Subscriptions for cards (e‑mandate) and UPI AutoPay, with hosted checkout to minimize PCI scope.

• Recurring billing with pre‑debit notifications and AFA, as applicable under RBI guidelines.

• GST‑compliant invoicing for Indian customers; support for export of services under LUT if applicable.

• Idempotent webhook processing and secure signature verification.
# **3. Architecture & Data Model**
High‑level components:

• Next.js UI: Plan pages, pricing, paywall, trial banner.

• Express API: Auth, subscription endpoints, access middleware, webhook endpoint.

• PostgreSQL/Drizzle: Plans, Prices, Subscriptions, Entitlements, Tests/Courses with enableFreeTier, Invoices, Payments, WebhookEvents.

• Razorpay Subscriptions: Customer, Plan, Subscription lifecycle, hosted checkout, notifications.
## **Data model summary (tables)**
• users: id, email, name, status

• plans: code, name, description, isActive

• prices: planId, currency, amountCents, billingPeriod, trialDays, isActive

• subscriptions: userId, provider, providerCustomerId, providerSubscriptionId, status, currentPriceId, period dates, trialEnd

• entitlements: planId, key, value (JSON: enabled/limits)

• tests: title, description, enableFreeTier, proctoringRequired, duration

• courses: title, description, enableFreeTier, hasLiveClasses

• invoices/payments: status, totals, provider IDs

• webhook\_events: provider, eventId (unique), type, payload, processedAt
# **4. Access Control: Free Tier, Trial, Pro**
• Free Tier: allow access when enableFreeTier=true for Tests and Courses.

• Trialing: subscription.status="trialing"; entitlements mirror Pro with usage caps; show trial countdown.

• Pro/Higher: subscription.status="active"; full entitlements applied.

• Past‑due: subscription.status="past\_due"; allow grace period (e.g., 3–7 days) then restrict.
# **5. Payment Integration: Razorpay Subscriptions**
Use hosted subscription/checkout to minimize PCI DSS obligations, and to comply with RBI e‑mandate flows (AFA, pre‑debit notifications). Create customers, attach plans, and process webhooks to confirm activation and renewals.
# **6. Webhooks: Signature Verification & Idempotency**
• Verify "x‑razorpay‑signature" (HMAC‑SHA256) for every webhook.

• Store eventId in webhook\_events; skip processing if already present (duplicate‑safe).

• Handle lifecycle events: subscription.activated/charged/cancelled, invoice.paid/payment\_failed.

• Respond quickly (2xx) and process asynchronously to avoid timeouts; reconcile nightly for safety.
# **7. Proration, Trials, Dunning & Grace**
Define upgrade/downgrade behavior, trial duration (e.g., 7–14 days), and automated dunning sequence with smart retries and empathetic messaging. Maintain a short grace period for past‑due renewals.
# **8. GST & Invoicing (India)**
• SaaS usually classified as OIDAR service and attracts 18% GST; ensure proper SAC and invoice fields.

• Apply place‑of‑supply/time‑of‑supply rules; inter‑ vs. intra‑state taxes.

• For exports, consider LUT to zero‑rate IGST with documentation.
# **9. API Endpoints (Express) & Client Gating (Next.js)**
• GET /api/me/subscription → returns state: free | trial | active | blocked

• POST /api/billing/create-subscription → creates Razorpay customer/subscription (hosted flow)

• POST /api/webhooks/razorpay → signature verification + idempotent processing

• Middleware accessGuard → enforces subscription/entitlement + free‑tier bypass
# **10. Deployment & Operations**
• Secrets: RAZORPAY\_KEY\_ID, RAZORPAY\_KEY\_SECRET, RAZORPAY\_WEBHOOK\_SECRET in vault.

• Monitoring: renewal success %, dunning recovery %, webhook duplicate/failed counts.

• Nightly reconciliation job to close gaps if webhooks are delayed/duplicated.
# **11. Security & Compliance (PCI DSS 4.0, RBI e‑mandate)**
• Prefer hosted payment pages to reduce PCI DSS scope; avoid handling raw card data.

• PCI DSS 4.0: MFA for access, authenticated vulnerability scans, client‑side script monitoring on payment pages.

• RBI e‑mandate: AFA for mandate creation/first debit/modifications; pre‑debit notifications before recurring charges.
# **12. Rollout Plan & Test Cases**
• Phase 1: Free tier content live; paywall UI; Razorpay sandbox checkout; basic webhooks.

• Phase 2: Trials & entitlements; dunning & grace; GST invoices; monitoring dashboards.

• Phase 3: Institutional/per‑seat pricing; usage‑based add‑ons; exports/LUT.

• Test: Free content access without login.

• Test: Trial starts, entitlements unlocked, countdown visible; trial limits enforced.

• Test: Upgrade flow succeeds; subscription becomes active after webhook; entitlements applied.

• Test: Renewal success extends period; failure triggers dunning; grace expires blocks access.

• Test: Webhooks replayed do not double‑process (idempotent).
# **13. Appendix: Drizzle Schema Snippets**
Key tables (TypeScript).

// tests table with enableFreeTier\
export const tests = pgTable('tests', {\
`  `id: uuid('id').primaryKey().defaultRandom(),\
`  `title: text('title').notNull(),\
`  `description: text('description'),\
`  `enableFreeTier: boolean('enable\_free\_tier').notNull().default(false),\
`  `proctoringRequired: boolean('proctoring\_required').default(false),\
`  `durationMinutes: integer('duration\_minutes').notNull(),\
`  `createdAt: timestamp('created\_at', { withTimezone: true }).defaultNow(),\
});\
\
// courses table with enableFreeTier\
export const courses = pgTable('courses', {\
`  `id: uuid('id').primaryKey().defaultRandom(),\
`  `title: text('title').notNull(),\
`  `description: text('description'),\
`  `enableFreeTier: boolean('enable\_free\_tier').notNull().default(false),\
`  `hasLiveClasses: boolean('has\_live\_classes').default(false),\
`  `createdAt: timestamp('created\_at', { withTimezone: true }).defaultNow(),\
});\
\
// subscriptions table\
export const subscriptions = pgTable('subscriptions', {\
`  `id: uuid('id').primaryKey().defaultRandom(),\
`  `userId: uuid('user\_id').references(() => users.id).notNull(),\
`  `provider: text('provider').notNull(),\
`  `providerCustomerId: text('provider\_customer\_id').notNull(),\
`  `providerSubscriptionId: text('provider\_subscription\_id'),\
`  `status: text('status').notNull(),\
`  `trialEnd: timestamp('trial\_end', { withTimezone: true }),\
});
# **14. References**
• Razorpay Subscriptions Docs: https://razorpay.com/docs/payments/subscriptions/

• Webhook signature & idempotency best practices (Stripe/dev guides): https://stripe.dev/blog/building-solid-stripe-integrations-developers-guide-success

• PCI DSS 4.0 compliance updates & guidance: https://www.wolfandco.com/resources/insights/pci-dss-v40-compliance-updates-march-2025/

• RBI e‑mandate framework summary: https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12051

• UPI AutoPay overview: https://razorpay.com/blog/what-is-upi-mandate/

• GST for SaaS/OIDAR in India: https://www.a2consultants.in/blog-details/gst-customs-compliance-for-saas-companies-in-india
