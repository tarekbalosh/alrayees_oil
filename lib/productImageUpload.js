// Server-only product image validation, WebP optimization, and Vercel Blob storage helper.
// Pure Node-compatible (no next/* imports) so it can be unit-tested directly with `node --test`.

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { put as vercelBlobPut, del as vercelBlobDel } from '@vercel/blob';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_IMAGE_DIMENSION = 1600;
export const WEBP_QUALITY = 80;
export const WEBP_EFFORT = 4;
export const BLOB_CACHE_MAX_AGE_SECONDS = 31536000; // 1 year (immutable unique URLs)

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1']);
const LOCAL_UPLOAD_RE = /^\/uploads\/products\/[a-z0-9_-]+\/[a-z0-9_.-]+\.webp$/i;

export class ProductImageError extends Error {
  constructor(message, status = 400, code = 'INVALID_IMAGE') {
    super(message);
    this.name = 'ProductImageError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Inspects file magic bytes (never trusts extension or client MIME type).
 * Allows only JPEG, PNG, and WebP.
 */
export function detectImageFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { ok: false, code: 'EMPTY_FILE', error: 'Uploaded file is empty.' };
  }

  // JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ok: true, format: 'jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ok: true, format: 'png' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ok: true, format: 'webp' };
  }

  // Explicitly detect common rejected formats for clear user-facing errors.
  if (buffer.length >= 6) {
    const sig6 = buffer.subarray(0, 6).toString('ascii');
    if (sig6 === 'GIF87a' || sig6 === 'GIF89a') {
      return {
        ok: false,
        code: 'UNSUPPORTED_FORMAT',
        error: 'GIF images are not supported. Please upload a JPG, PNG, or WebP image.',
      };
    }
  }

  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (HEIF_BRANDS.has(brand)) {
      return {
        ok: false,
        code: 'UNSUPPORTED_FORMAT',
        error: 'HEIC/HEIF images are not supported. Please convert to JPG, PNG, or WebP.',
      };
    }
  }

  const headText = buffer
    .subarray(0, Math.min(buffer.length, 512))
    .toString('utf8')
    .replace(/^\uFEFF/, '')
    .trimStart()
    .toLowerCase();
  if (headText.startsWith('<svg') || (headText.startsWith('<?xml') && headText.includes('<svg'))) {
    return {
      ok: false,
      code: 'UNSUPPORTED_FORMAT',
      error: 'SVG files are not allowed. Please upload a JPG, PNG, or WebP image.',
    };
  }

  return {
    ok: false,
    code: 'UNSUPPORTED_FORMAT',
    error: 'Invalid or unsupported file format. Only JPG, PNG, and WebP images are allowed.',
  };
}

/**
 * Validates size & magic bytes, applies EXIF rotation, strips all metadata (including GPS),
 * resizes to fit inside 1600x1600 without enlargement, and converts to WebP (preserving alpha).
 */
export async function processProductImage(inputBuffer) {
  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new ProductImageError('Uploaded file is empty.', 400, 'EMPTY_FILE');
  }
  if (inputBuffer.length > MAX_UPLOAD_BYTES) {
    throw new ProductImageError('Image exceeds the 10MB size limit.', 413, 'FILE_TOO_LARGE');
  }

  const detected = detectImageFormat(inputBuffer);
  if (!detected.ok) {
    throw new ProductImageError(detected.error, 415, detected.code);
  }

  try {
    // Sharp strips EXIF, GPS, XMP, and IPTC metadata by default when withMetadata() is not called.
    // .rotate() applies EXIF orientation first, then outputs upright pixel data.
    // WebP natively preserves alpha transparency from PNGs without flattening.
    const { data, info } = await sharp(inputBuffer, { failOn: 'error' })
      .rotate()
      .resize({
        width: MAX_IMAGE_DIMENSION,
        height: MAX_IMAGE_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({
        quality: WEBP_QUALITY,
        effort: WEBP_EFFORT,
      })
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: data,
      width: info.width,
      height: info.height,
      originalBytes: inputBuffer.length,
      optimizedBytes: data.length,
    };
  } catch (err) {
    if (err instanceof ProductImageError) throw err;
    throw new ProductImageError(
      'The uploaded file could not be processed as a valid image. Please try another JPG, PNG, or WebP file.',
      400,
      'CORRUPT_IMAGE',
    );
  }
}

export function sanitizeProductIdSegment(productId) {
  const cleaned = String(productId || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'new';
}

export function buildProductImageKey(productId) {
  const segment = sanitizeProductIdSegment(productId);
  const rand = crypto.randomBytes(8).toString('hex');
  return `products/${segment}/${Date.now()}-${rand}.webp`;
}

/**
 * Stores the processed WebP buffer in Vercel Blob (production & when BLOB_READ_WRITE_TOKEN is set).
 * In non-production local dev only, falls back to public/uploads/products/ if Blob token is absent.
 * In production without BLOB_READ_WRITE_TOKEN, throws a clear error instead of writing to disk.
 */
export async function storeProductImage({
  buffer,
  key,
  env = process.env,
  blobPut = vercelBlobPut,
  cwd = process.cwd(),
}) {
  const token = String(env.BLOB_READ_WRITE_TOKEN || '').trim();

  if (token) {
    const blob = await blobPut(key, buffer, {
      access: 'public',
      contentType: 'image/webp',
      addRandomSuffix: false,
      cacheControlMaxAge: BLOB_CACHE_MAX_AGE_SECONDS,
      token,
    });
    return { url: blob.url, storage: 'vercel-blob' };
  }

  if (env.NODE_ENV !== 'production') {
    const uploadsRoot = path.join(cwd, 'public', 'uploads');
    const targetPath = path.resolve(uploadsRoot, ...key.split('/'));
    if (!targetPath.startsWith(uploadsRoot + path.sep)) {
      throw new ProductImageError('Invalid upload path.', 400, 'INVALID_PATH');
    }
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, buffer);
    return { url: `/uploads/${key}`, storage: 'local-dev' };
  }

  throw new ProductImageError('Image storage is not configured', 503, 'STORAGE_NOT_CONFIGURED');
}

export function isVercelBlobProductUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const isVercelBlobHost =
      host.endsWith('.public.blob.vercel-storage.com') || host.endsWith('.blob.vercel-storage.com');
    if (!isVercelBlobHost) return false;
    return parsed.pathname.startsWith('/products/');
  } catch {
    return false;
  }
}

export function isLocalDevProductUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes('..') || trimmed.includes('\\')) return false;
  return LOCAL_UPLOAD_RE.test(trimmed);
}

/**
 * Deletes a previously uploaded product image ONLY if it belongs to our Vercel Blob store
 * (or local dev /uploads/products/ in non-production). Never touches /assets/images/* or external URLs.
 * Never throws; logs failures server-side only.
 */
export async function deletePreviousProductImage(
  previousUrl,
  { env = process.env, blobDel = vercelBlobDel, cwd = process.cwd() } = {},
) {
  if (typeof previousUrl !== 'string' || !previousUrl.trim()) {
    return { deleted: false, reason: 'empty' };
  }
  const url = previousUrl.trim();

  // Never touch static seed assets under /assets/
  if (url.startsWith('/assets/')) {
    return { deleted: false, reason: 'seed-asset' };
  }

  if (isVercelBlobProductUrl(url)) {
    const token = String(env.BLOB_READ_WRITE_TOKEN || '').trim();
    if (!token) {
      return { deleted: false, reason: 'no-blob-token' };
    }
    try {
      await blobDel(url, { token });
      return { deleted: true, storage: 'vercel-blob' };
    } catch (err) {
      console.error('[ProductImage] Failed to delete previous Blob object:', err?.message || 'Unknown error');
      return { deleted: false, reason: 'blob-delete-error' };
    }
  }

  if (env.NODE_ENV !== 'production' && isLocalDevProductUrl(url)) {
    const uploadsProductsRoot = path.join(cwd, 'public', 'uploads', 'products');
    const rel = url.replace(/^\/uploads\/products\//, '');
    const targetPath = path.resolve(uploadsProductsRoot, ...rel.split('/'));
    if (!targetPath.startsWith(uploadsProductsRoot + path.sep)) {
      return { deleted: false, reason: 'invalid-path' };
    }
    try {
      await fs.unlink(targetPath);
      return { deleted: true, storage: 'local-dev' };
    } catch (err) {
      if (err?.code !== 'ENOENT') {
        console.error('[ProductImage] Failed to delete previous local dev upload:', err?.message || 'Unknown error');
      }
      return { deleted: false, reason: err?.code === 'ENOENT' ? 'not-found' : 'fs-delete-error' };
    }
  }

  return { deleted: false, reason: 'unmanaged-url' };
}
