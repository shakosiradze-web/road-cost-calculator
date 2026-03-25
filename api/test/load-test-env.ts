import * as path from 'node:path';
import { config } from 'dotenv';

const root = path.resolve(__dirname, '..');
config({ path: path.join(root, '.env') });

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'e2e-test-jwt-secret-min-32-chars-long!!';
}

/**
 * E2E uses `PrismaPg` + direct Postgres. Prisma "prisma+postgres:" / Accelerate URLs
 * in `.env` will break the test client unless explicitly allowed.
 */
const defaultPg =
  process.env.E2E_DATABASE_URL ??
  'postgresql://postgres:postgres@127.0.0.1:5432/concrete_plant_e2e?schema=public';
const url = process.env.DATABASE_URL ?? '';
if (!url || url.startsWith('prisma+postgres:')) {
  process.env.DATABASE_URL = defaultPg;
}
