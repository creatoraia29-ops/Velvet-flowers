import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { __velvetPrisma?: PrismaClient };

export const prisma = globalForPrisma.__velvetPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__velvetPrisma = prisma;
}
