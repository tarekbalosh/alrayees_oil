import { parseFiuuPayload } from '../../../../lib/fiuu/crypto.js';
import { processFiuuPaymentEvent } from '../../../../lib/fiuu/processPaymentEvent.js';

export const runtime = 'nodejs';

// Fiuu Notification URL (nurl) — server-to-server real-time IPN.
export async function POST(request) {
  try {
    const payload = await parseFiuuPayload(request);
    const result = await processFiuuPaymentEvent(payload, { source: 'notification' });
    if (!result.ok) {
      return new Response('INVALID', { status: result.httpStatus, headers: { 'content-type': 'text/plain' } });
    }
    return new Response('CBTOKEN:MPSTATOK', { status: 200, headers: { 'content-type': 'text/plain' } });
  } catch (err) {
    console.error('[Fiuu:notification] Error:', err?.message || 'Unknown error');
    return new Response('ERROR', { status: 500, headers: { 'content-type': 'text/plain' } });
  }
}
