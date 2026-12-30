import type { JwtSignOptions } from '@nestjs/jwt';

const DEV_JWT_FALLBACK = 'dev-secret-change-in-production';
const DEFAULT_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];
const DEFAULT_GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function normalizeOrigin(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function getPort(): number {
  const parsed = Number(process.env.PORT);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 3000;
}

export function getHost(): string {
  return process.env.HOST?.trim() || '0.0.0.0';
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) {
    return secret;
  }

  if (isProduction()) {
    throw new Error(
      'Missing required environment variable: JWT_SECRET must be set in production.',
    );
  }

  return DEV_JWT_FALLBACK;
}

export function getJwtExpiresIn(): JwtSignOptions['expiresIn'] {
  return (process.env.JWT_EXPIRES_IN?.trim() ||
    '1h') as JwtSignOptions['expiresIn'];
}

export function getBcryptSaltRounds(): number {
  const parsed = Number(process.env.BCRYPT_SALT_ROUNDS);
  return Number.isInteger(parsed) && parsed >= 8 && parsed <= 14 ? parsed : 10;
}

export function getThrottlerConfig(): { ttl: number; limit: number } {
  const ttl = Number(process.env.THROTTLE_TTL_MS);
  const limit = Number(process.env.THROTTLE_LIMIT);

  return {
    ttl: Number.isFinite(ttl) && ttl > 0 ? ttl : 60000,
    limit: Number.isInteger(limit) && limit > 0 ? limit : 60,
  };
}

export function getAllowedOrigins(): string[] {
  const envOrigins = (process.env.FRONTEND_URL ?? '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  if (isProduction()) {
    return Array.from(new Set(envOrigins));
  }

  return Array.from(new Set([...DEFAULT_DEV_ORIGINS, ...envOrigins]));
}

export function getGroqConfig(): {
  apiKey: string | undefined;
  model: string;
  apiUrl: string;
  timeoutMs: number;
} {
  const timeoutParsed = Number(process.env.GROQ_TIMEOUT_MS);

  return {
    apiKey: process.env.GROQ_API_KEY?.trim() || undefined,
    model: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
    apiUrl: process.env.GROQ_API_URL?.trim() || DEFAULT_GROQ_API_URL,
    timeoutMs:
      Number.isFinite(timeoutParsed) && timeoutParsed >= 1000
        ? timeoutParsed
        : 15000,
  };
}

export function validateProductionEnv(): void {
  if (!isProduction()) {
    return;
  }

  const requiredVars = ['DATABASE_URL', 'JWT_SECRET', 'FRONTEND_URL'] as const;
  const missing = requiredVars.filter((key) => !process.env[key]?.trim());

  if (missing.length > 0) {
    throw new Error(
      `Cannot start in production mode. Missing required environment variables: ${missing.join(', ')}`,
    );
  }

  const jwtSecret = process.env.JWT_SECRET!.trim();
  if (jwtSecret === DEV_JWT_FALLBACK || jwtSecret.length < 32) {
    throw new Error(
      'Invalid JWT_SECRET for production: must be a strong random string of at least 32 characters.',
    );
  }
}
