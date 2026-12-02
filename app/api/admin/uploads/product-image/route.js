import { verifyAdminRequest } from '../../../../../lib/adminAuthCore.js';
import { adminUploadLimiter, getClientIp } from '../../../../../lib/adminRateLimit.js';
import {
  MAX_UPLOAD_BYTES,
  ProductImageError,
  buildProductImageKey,
  processProductImage,
  storeProductImage,
} from '../../../../../lib/productImageUpload.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };
// Allow small multipart/form-data boundary & header overhead above the 10MB file limit.
const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES + 256 * 1024;
const ALLOWED_FORM_FIELDS = new Set(['file', 'productId']);

export async function POST(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return Response.json({ ok: false, error: auth.error }, { status: auth.status, headers: NO_STORE_HEADERS });
  }

  const ip = getClientIp(request);
  const limit = adminUploadLimiter.check(ip);
  if (!limit.allowed) {
    return Response.json(
      { ok: false, error: 'Too many image uploads. Please wait a minute and try again.' },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          'Retry-After': String(limit.retryAfterSec),
        },
      },
    );
  }
  adminUploadLimiter.recordFailure(ip);

  // Early body-size rejection before buffering the request.
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BYTES) {
      return Response.json(
        { ok: false, error: 'Image exceeds the 10MB size limit.' },
        { status: 413, headers: NO_STORE_HEADERS },
      );
    }
  }

  const contentType = (request.headers.get('content-type') || '').toLowerCase();
  if (!contentType.startsWith('multipart/form-data')) {
    return Response.json(
      { ok: false, error: 'Request must be multipart/form-data with a single "file" field.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch (err) {
    console.error('[API:admin/uploads/product-image] Invalid formData:', err?.message || 'Parse error');
    return Response.json(
      { ok: false, error: 'Invalid upload payload.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  // Reject unexpected fields and enforce a single "file" field.
  for (const key of formData.keys()) {
    if (!ALLOWED_FORM_FIELDS.has(key)) {
      return Response.json(
        { ok: false, error: 'Unexpected form field in upload request.' },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
  }

  const files = formData.getAll('file');
  if (files.length !== 1) {
    return Response.json(
      { ok: false, error: 'Upload must include exactly one "file" field.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const file = files[0];
  if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
    return Response.json(
      { ok: false, error: 'The "file" field must be an image file.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (file.size === 0) {
    return Response.json(
      { ok: false, error: 'Uploaded file is empty.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return Response.json(
      { ok: false, error: 'Image exceeds the 10MB size limit.' },
      { status: 413, headers: NO_STORE_HEADERS },
    );
  }

  const rawProductId = formData.get('productId');
  const productId = typeof rawProductId === 'string' ? rawProductId : 'new';

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length > MAX_UPLOAD_BYTES) {
      return Response.json(
        { ok: false, error: 'Image exceeds the 10MB size limit.' },
        { status: 413, headers: NO_STORE_HEADERS },
      );
    }

    const processed = await processProductImage(buffer);
    const key = buildProductImageKey(productId);
    const stored = await storeProductImage({ buffer: processed.buffer, key });

    return Response.json(
      {
        ok: true,
        url: stored.url,
        width: processed.width,
        height: processed.height,
        originalBytes: processed.originalBytes,
        optimizedBytes: processed.optimizedBytes,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    if (err instanceof ProductImageError) {
      return Response.json(
        { ok: false, error: err.message },
        { status: err.status, headers: NO_STORE_HEADERS },
      );
    }
    console.error('[API:admin/uploads/product-image] Upload error:', err?.message || 'Unknown error');
    return Response.json(
      { ok: false, error: 'Unable to upload image. Please try again.' },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
