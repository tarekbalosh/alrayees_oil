import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

function buildDatasourceUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  if (raw.includes('connect_timeout=')) return raw;
  return raw.includes('?') ? `${raw}&connect_timeout=20` : `${raw}?connect_timeout=20`;
}

function hasCurrentDelegates(client) {
  return Boolean(
    client &&
    typeof client.adminCredential?.findUnique === 'function' &&
    typeof client.adminAuditLog?.findMany === 'function' &&
    typeof client.paymentSecurityEvent?.findMany === 'function',
  );
}

export function getPrisma() {
  const existing = globalForPrisma.__alrayeesPrisma;
  if (existing && hasCurrentDelegates(existing)) {
    return existing;
  }

  // If `next dev` hot-reloaded after `prisma generate`, drop the stale singleton reference.
  if (existing && !hasCurrentDelegates(existing)) {
    existing.$disconnect().catch(() => {});
  }

  const url = buildDatasourceUrl();
  const fresh = new PrismaClient({
    ...(url ? { datasources: { db: { url } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
  globalForPrisma.__alrayeesPrisma = fresh;
  return fresh;
}
