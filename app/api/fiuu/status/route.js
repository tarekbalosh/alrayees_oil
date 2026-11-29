import { NextResponse } from 'next/server';
import { getFiuuPublicStatus } from '../../../../lib/fiuu/config.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Safe public status for UI (shows Sandbox badge only when FIUU_ENV=sandbox).
// Never exposes merchant ID or keys.
export async function GET() {
  return NextResponse.json(getFiuuPublicStatus());
}
