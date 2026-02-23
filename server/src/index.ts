import express, { Application } from 'express';
import cors from 'cors';
import { clerkMiddleware} from '@clerk/express';
import { config, validateEnv } from './config/env';
import morgan from 'morgan';
import { errorHandler, notFound } from './middleware/errorHandler';
import userRoutes from './users/users.routes';
import testsRoutes from './tests/tests.routes';
import dashboardRoutes from './dashboard/dashboard.routes';
import organizationsRoutes from './organizations/organizations.routes';
import questionRoutes from './question/question.routes';
import teacherRoutes from './teacher/teacher.routes';
import storageRoutes from './storage/storage.routes';
import proctoringRoutes from './proctoring/proctoring.routes';
import invitationRoutes from './invitation/invitation.routes';
import livekitRoutes from './livekit/livekit.route';
import subscriptionRoutes from './subscriptions/subscriptions.routes';
import webhookRoutes from './subscriptions/webhook.routes';
import helmet from 'helmet';
import compression from 'compression';
import logger from './config/logger';
import { apiLimiter } from './middleware/rateLimiter';
import { corsOptions } from './middleware/corsOptions';
import AppEnvironments from './constants/AppEnvironments';
import publicRoutes from './publicRoutes/public.routes';
import coursesRoutes from './courses/courses.routes';


// Validate environment variables
validateEnv();

// Initialize Express app
const app: Application = express();

// Trust proxy - Required when behind a reverse proxy (DigitalOcean, Heroku, AWS ELB, etc.)
// This allows Express to correctly read X-Forwarded-* headers
app.set("trust proxy", 1);

// Middleware
app.use(
  helmet({
    // Use "cross-origin" when ALLOW_CROSS_ORIGIN=true (e.g., when UI is localhost and API is deployed)
    // Use "same-site" when false (when both UI and API are on same domain - more secure)
    crossOriginResourcePolicy: { 
      policy: config.security.allowCrossOrigin ? "cross-origin" : "same-site" 
    },
    contentSecurityPolicy: config.contentSecurityPolicy || false, // Disable for development, configure for production
  })
);
// CORS
app.use(cors(corsOptions));

// Compression
app.use(compression());

// Special handling for webhook routes - preserve raw body for signature verification
app.use('/api/webhooks', express.raw({ type: 'application/json' }), (req, res, next) => {
  if (req.body && Buffer.isBuffer(req.body)) {
    (req as any).rawBody = req.body.toString('utf8');
    req.body = JSON.parse((req as any).rawBody);
  }
  next();
});

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Logging
if (process.env.NODE_ENV === AppEnvironments.Development) {
  app.use(morgan("dev"));
} else {
  app.use(
    morgan("combined", {
      stream: {
        write: (message: string) => logger.info(message.trim()),
      },
    })
  );
}

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "CbeesTest API is running",
    version: "1.0.0",
    endpoints: {
      public: ['/api/health', '/api/status'],
      protected: ['/api/users', '/api/courses', '/api/tests', '/api/dashboard', '/api/organizations'],
    },
  });
});

// Unauthorized route - Before authentication middleware
app.get('/unauthorized', (req, res) => {
  res.status(401).json({
    success: false,
    message: "Unauthorized - You must be signed in to access this resource",
    error: "Missing or invalid authentication token",
  });
});

// Clerk middleware for authentication (optional auth for all routes)
app.use(clerkMiddleware());

// Public routes (health check, status) - Before rate limiter
app.use('/api', publicRoutes);

// Webhook routes (before rate limiter, uses signature verification)
app.use('/api/webhooks', webhookRoutes);

// Rate Limiter (applied after public routes, before protected routes)
app.use('/api', apiLimiter);

// ============================================
// Protected Routes (require authentication)
// ============================================
app.use('/api/users', userRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/tests', testsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/organizations', organizationsRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/storage', storageRoutes);
app.use('/api/proctoring', proctoringRoutes);
app.use('/api/invitations', invitationRoutes);
app.use('/api/livekit', livekitRoutes);
app.use('/api/subscriptions', subscriptionRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = config.port;
logger.debug("🔥 debug working");

app.listen(PORT, () => {
  console.log("=================================");
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📝 Environment: ${config.nodeEnv}`);
  console.log(`🔐 Clerk Authentication: Enabled`);
  console.log("=================================");
});

export default app;
