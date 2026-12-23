import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

dotenv.config({ path: path.resolve(ROOT_DIR, '.env') });

// Resolve relative SQLite URL against repo root so backend works regardless of CWD
if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith('file:./')) {
  const dbPath = path.resolve(ROOT_DIR, 'prisma', 'dev.db').replace(/\\/g, '/');
  process.env.DATABASE_URL = `file:${dbPath}`;
}

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  JWT_SECRET: z.string().min(16).default('velvet-local-dev-jwt-secret-key-2026'),
  STRIPE_SECRET_KEY: z.string().optional().default(''),
  STRIPE_WEBHOOK_SECRET: z.string().default('whsec_velvet_local_test_secret'),
  STRIPE_DEMO_MODE: z.string().optional().default('true'),
  OPENAI_API_KEY: z.string().optional().default(''),
  OPENAI_MODEL: z.string().optional().default('gpt-4o-mini'),
});

export const env = envSchema.parse(process.env);
export const isStripeLiveTestConfigured = env.STRIPE_SECRET_KEY.startsWith('sk_test_');
