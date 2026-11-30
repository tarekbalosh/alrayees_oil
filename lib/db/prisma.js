import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

function buildDatasourceUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  if (raw.includes('connect_timeout=')) return raw;
  return raw.includes('?') ? `${raw}&connect_timeout=20` : `${raw}?connect_timeout=20`;
}

function warnIfStaleClientInDev(client) {
  if (process.env.NODE_ENV !== 'development' || globalForPrisma.__alrayeesPrismaStaleWarned) {
    return;
  }
  const missing = [];
  if (typeof client.adminCredential?.findUnique !== 'function') missing.push('adminCredential');
  if (typeof client.adminAuditLog?.findMany !== 'function') missing.push('adminAuditLog');
  if (typeof client.paymentSecurityEvent?.findMany !== 'function') missing.push('paymentSecurityEvent');

  if (missing.length > 0) {
    globalForPrisma.__alrayeesPrismaStaleWarned = true;
    console.warn(
      `[Prisma] Loaded PrismaClient is missing delegate(s): ${missing.join(', ')}. ` +
      'Restart `npm run dev` to load the newly generated @prisma/client.',
    );
  }
}

export function getPrisma() {
  if (!globalForPrisma.__alrayeesPrisma) {
    const url = buildDatasourceUrl();
    globalForPrisma.__alrayeesPrisma = new PrismaClient({
      ...(url ? { datasources: { db: { url } } } : {}),
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  warnIfStaleClientInDev(globalForPrisma.__alrayeesPrisma);
  return globalForPrisma.__alrayeesPrisma;
}
