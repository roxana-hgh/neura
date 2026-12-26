import "dotenv/config";

// Single place where process.env is read. Import `env` instead of touching process.env directly.
const nodeEnv = process.env.NODE_ENV ?? "development";

export const env = {
  NODE_ENV: nodeEnv,
  isProduction: nodeEnv === "production",
  PORT: process.env.PORT || 3000,
  // Proxy hops in front of the app (Render's load balancer = 1), so req.ip is the client's IP
  // for rate limiting. Defaults to 1 in production and 0 (no proxy) locally.
  TRUST_PROXY: Number(process.env.TRUST_PROXY ?? (nodeEnv === "production" ? 1 : 0)),
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  CORS_ORIGIN: process.env.CORS_ORIGIN, // deployed frontend
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  // Fallback when Groq is rate-limited (free models). Off when unset.
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  // Web Push (generate with `npx web-push generate-vapid-keys`). Push is off when unset.
  VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
  VAPID_SUBJECT: process.env.VAPID_SUBJECT || "mailto:admin@neura.app",
  // Lets an external scheduler call POST /api/notifications/dispatch (optional)
  CRON_SECRET: process.env.CRON_SECRET,
  // Google OAuth
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
};

// Origins allowed for CORS and Better Auth (local dev + deployed frontend)
export const allowedOrigins = ["http://localhost:5173", env.CORS_ORIGIN].filter(
  (origin): origin is string => Boolean(origin),
);
