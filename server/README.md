# CbeesTest API

TypeScript Express API with Clerk Authentication and PostgreSQL Database

## 🚀 Features

- ✅ TypeScript for type safety
- ✅ Express.js server
- ✅ Clerk authentication with @clerk/express
- ✅ PostgreSQL database support (DigitalOcean Managed Database)
- ✅ **Subscription & Payment System (Razorpay)**
- ✅ **Free Tier, Trial, and Pro Plans**
- ✅ **Access Control & Feature Gating**
- ✅ Environment-based configuration
- ✅ Request logging
- ✅ Error handling middleware
- ✅ Public and protected routes
- ✅ CORS enabled
- ✅ Rate limiting
- ✅ Webhook handling with signature verification

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Clerk account with API keys
- DigitalOcean Managed PostgreSQL database
- Razorpay account (for subscription features) - [Get Started](https://razorpay.com)
  - **OR use Mock Razorpay** for development (no real credentials needed!) 🎭

## 🛠️ Installation

1. **Clone and navigate to the project:**
   ```bash
   cd c:\Projects\CbeesTest.API
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   
   Copy `.env.example` to `.env`:
   ```bash
   copy .env.example .env
   ```
   
   Then edit `.env` and add your actual keys:
   ```env
   # Server Configuration
   PORT=3000
   NODE_ENV=development

   # Clerk Authentication
   CLERK_PUBLISHABLE_KEY=pk_test_xxxxx
   CLERK_SECRET_KEY=sk_test_xxxxx

   # Database Configuration
   DB_HOST=your-db-host.db.ondigitalocean.com
   DB_PORT=25060
   DB_NAME=defaultdb
   DB_USER=doadmin
   DB_PASSWORD=your_password
   DB_SSL=true
   DATABASE_URL=postgresql://user:password@host:port/database?sslmode=require
   ```

## 🎯 Available Scripts

- **Development mode (with auto-reload):**
  ```bash
  npm run dev
  ```

- **Build for production:**
  ```bash
  npm run build
  ```

- **Run production build:**
  ```bash
  npm start
  ```

- **Database migrations:**
  ```bash
  npm run db:generate    # Generate migrations
  npm run db:push        # Apply migrations
  npm run db:studio      # Open database UI
  ```

- **Seed data:**
  ```bash
  npm run db:seed                  # Seed main data
  npm run db:seed-subscriptions    # Seed subscription plans
  ```

- **Test Mock Razorpay:**
  ```bash
  npm run test:razorpay            # Test mock Razorpay implementation
  ```

## 🎭 Mock Razorpay for Development

**Don't have Razorpay credentials yet?** No problem! The project includes a full mock Razorpay implementation.

### Quick Setup

Just set in your `.env`:
```env
USE_MOCK_RAZORPAY=true
```

Or leave Razorpay credentials empty - mock auto-enables!

### Features
- ✅ Simulates all Razorpay subscription APIs
- ✅ No real credentials needed
- ✅ Perfect for development and testing
- ✅ Easy transition to production when ready

### Documentation
- 📖 [Mock Razorpay Guide](./docs/MOCK_RAZORPAY_GUIDE.md) - Complete documentation
- ⚡ [Quick Reference](./docs/MOCK_RAZORPAY_QUICK_REFERENCE.md) - Quick start guide

Test it:
```bash
npm run test:razorpay
```

You'll see:
```
⚠️  Using MOCK Razorpay client - Real payments will not be processed!
💡 Set USE_MOCK_RAZORPAY=false and provide real credentials to use production Razorpay
```

## 📡 API Endpoints

### Public Endpoints (No authentication required)

- `GET /` - API information
- `GET /api/health` - Health check
- `GET /api/status` - Server status
- `GET /api/subscriptions/plans` - List subscription plans

### Subscription Endpoints (Requires authentication)

- `GET /api/subscriptions/me` - Get current user's subscription state
- `POST /api/subscriptions` - Create new subscription
- `POST /api/subscriptions/cancel` - Cancel subscription
- `POST /api/subscriptions/reactivate` - Reactivate subscription
- `GET /api/subscriptions/invoices` - Get billing history
- `POST /api/subscriptions/check-access` - Check feature access
- `POST /api/subscriptions/check-content-access` - Check content access

### Webhook Endpoints (Razorpay)

- `POST /api/webhooks/razorpay` - Handle Razorpay payment events

### Protected Endpoints (Requires Clerk authentication)

- `GET /api/users/*` - User management
- `GET /api/courses/*` - Course management
- `GET /api/tests/*` - Test management
- `GET /api/organizations/*` - Organization management
- `GET /api/dashboard/*` - Dashboard data
- And more...

📚 **Full API Documentation**: See [docs/SUBSCRIPTION_SYSTEM.md](./docs/SUBSCRIPTION_SYSTEM.md)

## 🔐 Authentication

This API uses Clerk for authentication. To access protected endpoints:

1. Include the Clerk session token in the Authorization header:
   ```
   Authorization: Bearer <your_clerk_session_token>
   ```

2. Or use Clerk's frontend SDK which automatically handles authentication

## 🗄️ Database

The API is configured to connect to a DigitalOcean Managed PostgreSQL database with SSL enabled.

To test the database connection:
```bash
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/protected/db-test
```

## 📦 Project Structure

```
CbeesTest.API/
├── src/
│   ├── config/
│   │   ├── database.ts         # PostgreSQL connection
│   │   ├── env.ts              # Environment configuration
│   │   ├── logger.ts           # Logging setup
│   │   ├── razorpay.ts         # Razorpay SDK & utilities
│   │   └── s3.ts               # Storage configuration
│   ├── db/
│   │   ├── schema/             # Drizzle ORM schemas
│   │   │   ├── users.ts
│   │   │   ├── tests.ts
│   │   │   ├── courses.ts
│   │   │   ├── subscriptions.ts   # 🆕 Subscription tables
│   │   │   └── ...
│   │   ├── migrations/         # Database migrations
│   │   ├── seed.ts             # Main seed script
│   │   └── seedSubscriptions.ts   # 🆕 Subscription seed
│   ├── subscriptions/          # 🆕 Subscription module
│   │   ├── subscriptions.repository.ts
│   │   ├── subscriptions.service.ts
│   │   ├── subscriptions.controller.ts
│   │   ├── subscriptions.routes.ts
│   │   ├── webhook.controller.ts
│   │   └── webhook.routes.ts
│   ├── middleware/
│   │   ├── errorHandler.ts
│   │   ├── logger.ts
│   │   ├── subscription.ts     # 🆕 Access control middleware
│   │   ├── rateLimiter.ts
│   │   └── ...
│   ├── types/
│   │   ├── subscription.types.ts   # 🆕 Subscription types
│   │   └── ...
│   ├── users/
│   ├── tests/
│   ├── courses/
│   ├── organizations/
│   └── index.ts                # Main application entry
├── docs/                       # 🆕 Documentation
│   ├── SUBSCRIPTION_SYSTEM.md
│   ├── SUBSCRIPTION_QUICK_START.md
│   ├── SUBSCRIPTION_CHECKLIST.md
│   └── ...
├── dist/                       # Compiled JavaScript (generated)
├── .env.example               # Environment variables template
├── package.json               # Dependencies and scripts
└── tsconfig.json             # TypeScript configuration
```

## 🚢 Deployment

### DigitalOcean App Platform

1. **Build Command:**
   ```bash
   npm run build
   ```

2. **Run Command:**
   ```bash
   npm start
   ```

3. **Environment Variables:**
   - Add all environment variables from `.env` to your DigitalOcean App Platform environment variables

4. **Health Check:**
   - Use `/api/health` endpoint for health checks

## 🧪 Testing Endpoints

### Test public endpoints:
```bash
# Health check
curl http://localhost:3000/api/health

# Status
curl http://localhost:3000/api/status
```

### Test protected endpoints (requires Clerk token):
```bash
# Profile
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/protected/profile

# Database test
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/protected/db-test
```

## 📝 Notes

- The server runs on port 3000 by default (configurable via PORT env variable)
- All protected routes require valid Clerk authentication
- Database connections use SSL for security
- CORS is enabled (configure for production)
- **Subscription system uses Razorpay for payments**
- **Webhooks use signature verification for security**
- **Free tier content marked with `enableFreeTier` flag**
- **Pro features gated by subscription status**

## 💳 Subscription Plans

The platform offers three subscription tiers:

| Plan | Price | Features |
|------|-------|----------|
| **Free** | ₹0 | 3 tests/month, free content, 100 MB storage |
| **Pro** | ₹499/month or ₹4999/year | Unlimited tests, proctoring, live classes, certificates, 10 GB storage |
| **Enterprise** | Custom | All Pro features + branding, dedicated support, unlimited storage |

**Setup Guide**: See [docs/SUBSCRIPTION_QUICK_START.md](./docs/SUBSCRIPTION_QUICK_START.md)

## 📚 Documentation

- **[Subscription System](./docs/SUBSCRIPTION_SYSTEM.md)** - Complete technical documentation
- **[Quick Start Guide](./docs/SUBSCRIPTION_QUICK_START.md)** - Get started in 5 minutes
- **[Implementation Summary](./docs/SUBSCRIPTION_IMPLEMENTATION_SUMMARY.md)** - What was built
- **[Checklist](./docs/SUBSCRIPTION_CHECKLIST.md)** - Pre-production checklist
- **[API Standards](./docs/API_RESPONSE_STANDARDS.md)** - API conventions
- **[Authorization](./docs/AUTHORIZATION_SYSTEM.md)** - Permissions system

## 🔧 Troubleshooting

**Missing environment variables:**
- Ensure `.env` file exists and contains all required variables
- Server will exit with an error message indicating which variables are missing

**Database connection issues:**
- Verify your DigitalOcean database credentials
- Check that SSL is properly configured
- Ensure your IP is whitelisted in DigitalOcean's database firewall

**Clerk authentication errors:**
- Verify your Clerk API keys are correct
- Ensure tokens are properly formatted in Authorization header

## 📄 License

ISC
