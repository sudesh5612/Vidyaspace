import dotenv from "dotenv";
import { AppEnvironments } from "../constants/AppEnvironments";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "3000"),
  nodeEnv: process.env.NODE_ENV || "development",
  clerk: {
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY || "",
    secretKey: process.env.CLERK_SECRET_KEY || "",
  },
  database: {
    url: process.env.DATABASE_URL || "",
  },
  livekit: {
    url: process.env.LIVEKIT_URL || "",
    apiKey: process.env.LIVEKIT_API_KEY || "",
    apiSecret: process.env.LIVEKIT_API_SECRET || "",
  },
  storage: {
    endpoint: process.env.DO_SPACES_ENDPOINT || "",
    region: process.env.DO_SPACES_REGION || "nyc3",
    accessKeyId: process.env.DO_SPACES_KEY || "",
    secretAccessKey: process.env.DO_SPACES_SECRET || "",
    bucket: process.env.DO_SPACES_BUCKET || "lms-files",
    publicUrl: process.env.DO_SPACES_PUBLIC_URL || "",
    useProxyUrls: process.env.USE_PROXY_URLS === "true", // Set to "true" to proxy images through API
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
    useMock: process.env.USE_MOCK_RAZORPAY === "true", // Use mock Razorpay for development
  },
  subscription: {
    gracePeriodDays: parseInt(process.env.SUBSCRIPTION_GRACE_PERIOD_DAYS || "7"),
    trialDays: parseInt(process.env.DEFAULT_TRIAL_DAYS || "14"),
  },
  api: {
    baseUrl: process.env.API_BASE_URL || "http://localhost:8080",
  },
  security: {
    corsOrigins: (process.env.CORS_ORIGINS || "")
      .split(","),
    allowCrossOrigin: process.env.ALLOW_CROSS_ORIGIN === "true", // Set to "true" for cross-origin access (e.g., localhost UI to deployed API)
  },
  contentSecurityPolicy:
    process.env.NODE_ENV === AppEnvironments.Production
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: [
              "'self'", // Allow scripts from same origin
              // "https://cdn.example.com", // Trusted CDN
            ],
            styleSrc: [
              "'self'",
              "https://fonts.googleapis.com", // Allow Google Fonts
            ],
          },
        }
      : false,
};

// Validate required environment variables
const requiredEnvVars = [
  "CLERK_SECRET_KEY",
  "CLERK_PUBLISHABLE_KEY",
  "LIVEKIT_URL",
  "LIVEKIT_API_KEY",
  "LIVEKIT_API_SECRET",
  "DO_SPACES_ENDPOINT",
  "DO_SPACES_KEY",
  "DO_SPACES_SECRET",
  "DO_SPACES_BUCKET",
];

export const validateEnv = () => {
  const missing = requiredEnvVars.filter((varName) => !process.env[varName]);

  if (missing.length > 0) {
    console.error(
      `❌ Missing required environment variables: ${missing.join(", ")}`
    );
    console.error("Please copy .env.example to .env and fill in the values");
    process.exit(1);
  }
};
