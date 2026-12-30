import {
  getAllowedOrigins,
  getGroqConfig,
  getJwtSecret,
  getPort,
  normalizeOrigin,
  validateProductionEnv,
} from './env.config.js';

describe('env.config', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('normalizes trailing slashes from origins', () => {
    expect(normalizeOrigin('https://shark-attack.vercel.app///')).toBe(
      'https://shark-attack.vercel.app',
    );
  });

  it('includes localhost defaults only outside production', () => {
    process.env.NODE_ENV = 'development';
    process.env.FRONTEND_URL = 'https://shark-attack.vercel.app/';

    expect(getAllowedOrigins()).toEqual([
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'https://shark-attack.vercel.app',
    ]);
  });

  it('allows only explicitly configured FRONTEND_URL origins in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.FRONTEND_URL =
      'https://shark-attack.vercel.app/, https://preview.shark-attack.vercel.app';

    expect(getAllowedOrigins()).toEqual([
      'https://shark-attack.vercel.app',
      'https://preview.shark-attack.vercel.app',
    ]);
  });

  it('throws in production when JWT_SECRET is missing or weak', () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://user:pass@host:5432/db';
    process.env.FRONTEND_URL = 'https://shark-attack.vercel.app';
    delete process.env.JWT_SECRET;

    expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
    expect(() => validateProductionEnv()).toThrow(/JWT_SECRET/);

    process.env.JWT_SECRET = 'too-short';
    expect(() => validateProductionEnv()).toThrow(/at least 32 characters/);
  });

  it('passes validation in production when all required env vars are properly set', () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://user:pass@host:6543/postgres';
    process.env.FRONTEND_URL = 'https://shark-attack.vercel.app';
    process.env.JWT_SECRET = 'a-very-strong-production-secret-key-32-chars-min';

    expect(() => validateProductionEnv()).not.toThrow();
    expect(getJwtSecret()).toBe(process.env.JWT_SECRET);
  });

  it('parses PORT and GROQ timeout safely from env', () => {
    process.env.PORT = '8080';
    process.env.GROQ_TIMEOUT_MS = '20000';

    expect(getPort()).toBe(8080);
    expect(getGroqConfig().timeoutMs).toBe(20000);
  });
});
