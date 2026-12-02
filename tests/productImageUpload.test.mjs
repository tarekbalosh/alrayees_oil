import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {
  MAX_UPLOAD_BYTES,
  ProductImageError,
  buildProductImageKey,
  deletePreviousProductImage,
  detectImageFormat,
  isVercelBlobProductUrl,
  processProductImage,
  storeProductImage,
} from '../lib/productImageUpload.js';
import { ADMIN_COOKIE_NAME, signAdminSession } from '../lib/adminSession.js';
import { verifyAdminRequest } from '../lib/adminAuthCore.js';
import { createLoginRateLimiter } from '../lib/adminRateLimit.js';
import { POST as uploadProductImagePost } from '../app/api/admin/uploads/product-image/route.js';

// Helper to build a synthetic photo-like image (gradient + noise pattern) of given dimensions.
async function makeSampleImage(format, { width = 2000, height = 1200, alpha = false } = {}) {
  const channels = alpha ? 4 : 3;
  const raw = Buffer.alloc(width * height * channels);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * channels;
      raw[idx] = (x * 255) / width;
      raw[idx + 1] = (y * 255) / height;
      raw[idx + 2] = ((x + y) * 127) / (width + height);
      if (alpha) raw[idx + 3] = x < width / 2 ? 128 : 255;
    }
  }
  const pipeline = sharp(raw, { raw: { width, height, channels } });
  if (format === 'jpeg') return pipeline.jpeg({ quality: 92 }).toBuffer();
  if (format === 'png') return pipeline.png().toBuffer();
  if (format === 'webp') return pipeline.webp({ quality: 90 }).toBuffer();
  throw new Error(`Unknown format: ${format}`);
}

test('JPG, transparent PNG, and WebP all optimize to WebP within 1600x1600 and under 300KB', async () => {
  // 1. JPG (2000x1200 -> resized to 1600x960 WebP)
  const jpgBuf = await makeSampleImage('jpeg', { width: 2000, height: 1200 });
  const jpgOut = await processProductImage(jpgBuf);
  assert.equal(jpgOut.width, 1600);
  assert.equal(jpgOut.height, 960);
  assert.ok(jpgOut.optimizedBytes < 300 * 1024, `Expected JPG WebP < 300KB, got ${jpgOut.optimizedBytes}`);
  const jpgMeta = await sharp(jpgOut.buffer).metadata();
  assert.equal(jpgMeta.format, 'webp');

  // 2. PNG with transparency (800x600 -> withoutEnlargement stays 800x600, preserves alpha!)
  const pngBuf = await makeSampleImage('png', { width: 800, height: 600, alpha: true });
  const pngOut = await processProductImage(pngBuf);
  assert.equal(pngOut.width, 800);
  assert.equal(pngOut.height, 600);
  assert.ok(pngOut.optimizedBytes < 300 * 1024);
  const pngMeta = await sharp(pngOut.buffer).metadata();
  assert.equal(pngMeta.format, 'webp');
  assert.equal(pngMeta.hasAlpha, true, 'WebP output must preserve PNG alpha channel');

  // 3. WebP (1000x1000 -> stays 1000x1000 WebP)
  const webpBuf = await makeSampleImage('webp', { width: 1000, height: 1000 });
  const webpOut = await processProductImage(webpBuf);
  assert.equal(webpOut.width, 1000);
  assert.equal(webpOut.height, 1000);
  assert.ok(webpOut.optimizedBytes < 300 * 1024);
  const webpMeta = await sharp(webpOut.buffer).metadata();
  assert.equal(webpMeta.format, 'webp');
});

test('Rejects 12MB file, .svg, .gif, HEIC, and renamed .exe -> .jpg with clear messages', async () => {
  // 12MB buffer
  const bigBuf = Buffer.alloc(12 * 1024 * 1024, 0xff);
  bigBuf[0] = 0xff;
  bigBuf[1] = 0xd8;
  bigBuf[2] = 0xff;
  await assert.rejects(
    () => processProductImage(bigBuf),
    (err) => err instanceof ProductImageError && err.status === 413 && /10MB/i.test(err.message),
  );

  // SVG
  const svgBuf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  assert.equal(detectImageFormat(svgBuf).ok, false);
  await assert.rejects(
    () => processProductImage(svgBuf),
    (err) => err instanceof ProductImageError && err.status === 415 && /SVG/i.test(err.message),
  );

  // GIF
  const gifBuf = Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;', 'binary');
  await assert.rejects(
    () => processProductImage(gifBuf),
    (err) => err instanceof ProductImageError && err.status === 415 && /GIF/i.test(err.message),
  );

  // HEIC
  const heicBuf = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63, 0x00, 0x00]);
  await assert.rejects(
    () => processProductImage(heicBuf),
    (err) => err instanceof ProductImageError && err.status === 415 && /HEIC/i.test(err.message),
  );

  // Renamed .exe -> .jpg (Windows PE MZ header)
  const exeBuf = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00]);
  await assert.rejects(
    () => processProductImage(exeBuf),
    (err) => err instanceof ProductImageError && err.status === 415 && /JPG, PNG, and WebP/i.test(err.message),
  );

  assert.equal(MAX_UPLOAD_BYTES, 10 * 1024 * 1024);
});

test('Phone photo with EXIF orientation 6 displays upright and strips GPS/EXIF metadata', async () => {
  // Create a 1200x800 landscape JPEG tagged with EXIF Orientation=6 (90° CW -> should become 800x1200)
  // and GPS EXIF tags.
  const baseJpg = await sharp({
    create: { width: 1200, height: 800, channels: 3, background: { r: 220, g: 160, b: 40 } },
  })
    .withMetadata({
      orientation: 6,
      exif: {
        IFD0: { Make: 'PhoneCam' },
        IFD3: { GPSLatitudeRef: 'N', GPSLongitudeRef: 'E' },
      },
    })
    .jpeg({ quality: 85 })
    .toBuffer();

  const inputMeta = await sharp(baseJpg).metadata();
  assert.equal(inputMeta.orientation, 6);
  assert.ok(inputMeta.exif && inputMeta.exif.length > 0, 'Input should contain EXIF/GPS metadata');

  const out = await processProductImage(baseJpg);
  assert.equal(out.width, 800, 'Rotated width should be 800');
  assert.equal(out.height, 1200, 'Rotated height should be 1200');

  const outMeta = await sharp(out.buffer).metadata();
  assert.equal(outMeta.format, 'webp');
  assert.equal(outMeta.exif, undefined, 'EXIF & GPS metadata must be stripped');
  assert.equal(outMeta.orientation, undefined, 'Orientation tag must be stripped');
});

test('Storage uses Vercel Blob when configured, fails clearly in production without token, and falls back locally in dev', async () => {
  const sampleWebp = (await processProductImage(await makeSampleImage('jpeg', { width: 400, height: 300 }))).buffer;
  const key = buildProductImageKey('Palm Oil! / ../secret');
  assert.match(key, /^products\/palm-oil-secret\/\d+-[a-f0-9]{16}\.webp$/);

  // 1. Production WITHOUT BLOB_READ_WRITE_TOKEN -> throws clear error, does NOT write to disk
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'alrayees-upload-test-'));
  try {
    await assert.rejects(
      () =>
        storeProductImage({
          buffer: sampleWebp,
          key,
          env: { NODE_ENV: 'production' },
          cwd: tmpDir,
        }),
      (err) =>
        err instanceof ProductImageError &&
        err.status === 503 &&
        err.message === 'Image storage is not configured',
    );
    const entries = await fs.readdir(tmpDir);
    assert.equal(entries.length, 0, 'Must not write to local disk in production');

    // 2. With BLOB_READ_WRITE_TOKEN -> uploads to Vercel Blob with 1-year cacheControlMaxAge
    let capturedCall = null;
    const blobResult = await storeProductImage({
      buffer: sampleWebp,
      key,
      env: { NODE_ENV: 'production', BLOB_READ_WRITE_TOKEN: 'test-token-not-real' },
      blobPut: async (k, buf, opts) => {
        capturedCall = { k, len: buf.length, opts };
        return { url: `https://abc123.public.blob.vercel-storage.com/${k}` };
      },
    });
    assert.equal(blobResult.storage, 'vercel-blob');
    assert.equal(blobResult.url, `https://abc123.public.blob.vercel-storage.com/${key}`);
    assert.equal(capturedCall.opts.access, 'public');
    assert.equal(capturedCall.opts.contentType, 'image/webp');
    assert.equal(capturedCall.opts.cacheControlMaxAge, 31536000);

    // 3. Non-production local dev fallback -> writes under public/uploads/products/...
    const devResult = await storeProductImage({
      buffer: sampleWebp,
      key,
      env: { NODE_ENV: 'development' },
      cwd: tmpDir,
    });
    assert.equal(devResult.storage, 'local-dev');
    assert.equal(devResult.url, `/uploads/${key}`);
    const written = await fs.readFile(path.join(tmpDir, 'public', 'uploads', ...key.split('/')));
    assert.equal(written.length, sampleWebp.length);

    // Cleanup of local dev upload works, and never touches /assets/images/*
    const deletedLocal = await deletePreviousProductImage(devResult.url, {
      env: { NODE_ENV: 'development' },
      cwd: tmpDir,
    });
    assert.equal(deletedLocal.deleted, true);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Replacing product image deletes old Vercel Blob URL but NEVER touches /assets/images/* or external URLs', async () => {
  const deletedUrls = [];
  const fakeDel = async (url) => {
    deletedUrls.push(url);
  };
  const env = { NODE_ENV: 'production', BLOB_READ_WRITE_TOKEN: 'test-token-not-real' };

  // Seed asset -> untouched
  const seedRes = await deletePreviousProductImage('/assets/images/soya_2.jpg', { env, blobDel: fakeDel });
  assert.equal(seedRes.deleted, false);
  assert.equal(seedRes.reason, 'seed-asset');

  // External URL -> untouched
  const extRes = await deletePreviousProductImage('https://images.unsplash.com/photo-123', { env, blobDel: fakeDel });
  assert.equal(extRes.deleted, false);

  // Managed Blob URL -> deleted
  const oldBlobUrl = 'https://xyz999.public.blob.vercel-storage.com/products/palm-oil/1730000000000-abcdef0123456789.webp';
  assert.equal(isVercelBlobProductUrl(oldBlobUrl), true);
  const blobRes = await deletePreviousProductImage(oldBlobUrl, { env, blobDel: fakeDel });
  assert.equal(blobRes.deleted, true);
  assert.deepEqual(deletedUrls, [oldBlobUrl]);

  // Deletion failure is caught and ignored (does not throw)
  const failRes = await deletePreviousProductImage(oldBlobUrl, {
    env,
    blobDel: async () => {
      throw new Error('Blob service unavailable');
    },
  });
  assert.equal(failRes.deleted, false);
});

test('Auth & CSRF reject unauthenticated (401) and missing CSRF (403); rate limiter caps at 20/min', async () => {
  const secret = 'c'.repeat(64);
  const token = await signAdminSession({ ttlSeconds: 600, secret, sessionVersion: 1 });

  // No session -> 401
  const noAuthReq = new Request('http://localhost:3000/api/admin/uploads/product-image', {
    method: 'POST',
    headers: { 'x-admin-csrf': '1' },
  });
  const noAuthRes = await verifyAdminRequest(noAuthReq, { secret, checkSessionVersion: false });
  assert.equal(noAuthRes.ok, false);
  assert.equal(noAuthRes.status, 401);

  // Session present, missing CSRF -> 403
  const noCsrfReq = new Request('http://localhost:3000/api/admin/uploads/product-image', {
    method: 'POST',
    headers: { cookie: `${ADMIN_COOKIE_NAME}=${token}` },
  });
  const noCsrfRes = await verifyAdminRequest(noCsrfReq, { secret, checkSessionVersion: false });
  assert.equal(noCsrfRes.ok, false);
  assert.equal(noCsrfRes.status, 403);

  // Session + CSRF -> 200
  const okReq = new Request('http://localhost:3000/api/admin/uploads/product-image', {
    method: 'POST',
    headers: {
      cookie: `${ADMIN_COOKIE_NAME}=${token}`,
      'x-admin-csrf': '1',
      origin: 'http://localhost:3000',
    },
  });
  const okRes = await verifyAdminRequest(okReq, { secret, checkSessionVersion: false });
  assert.equal(okRes.ok, true);

  // Rate limiter: 20/min allowed, 21st blocked
  const limiter = createLoginRateLimiter({ windowMs: 60_000, maxAttempts: 20 });
  const now = 5_000_000;
  for (let i = 0; i < 20; i += 1) {
    assert.equal(limiter.check('10.0.0.1', now + i * 100).allowed, true);
    limiter.recordFailure('10.0.0.1', now + i * 100);
  }
  const blocked = limiter.check('10.0.0.1', now + 5000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec > 0);
});

test('HTTP Route Handler POST /api/admin/uploads/product-image enforces auth, CSRF, format, size, and storage rules', async () => {
  const prevSecret = process.env.ADMIN_SESSION_SECRET;
  const prevDbUrl = process.env.DATABASE_URL;
  const prevBlobToken = process.env.BLOB_READ_WRITE_TOKEN;
  const prevNodeEnv = process.env.NODE_ENV;

  process.env.ADMIN_SESSION_SECRET = 'd'.repeat(64);
  delete process.env.DATABASE_URL;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.NODE_ENV = 'development';

  const createdLocalUrls = [];

  try {
    const token = await signAdminSession({ ttlSeconds: 600, secret: process.env.ADMIN_SESSION_SECRET, sessionVersion: 1 });
    const makeAuthedHeaders = (extra = {}) => ({
      cookie: `${ADMIN_COOKIE_NAME}=${token}`,
      'x-admin-csrf': '1',
      origin: 'http://localhost:3000',
      'x-forwarded-for': '198.51.100.42',
      ...extra,
    });

    // 1. No session -> 401
    const r401 = await uploadProductImagePost(
      new Request('http://localhost:3000/api/admin/uploads/product-image', {
        method: 'POST',
        headers: { 'x-admin-csrf': '1', origin: 'http://localhost:3000' },
      }),
    );
    assert.equal(r401.status, 401);

    // 2. Session without CSRF -> 403
    const r403 = await uploadProductImagePost(
      new Request('http://localhost:3000/api/admin/uploads/product-image', {
        method: 'POST',
        headers: { cookie: `${ADMIN_COOKIE_NAME}=${token}` },
      }),
    );
    assert.equal(r403.status, 403);

    // 3. Valid JPG upload -> 200 WebP
    const jpgBuf = await makeSampleImage('jpeg', { width: 1800, height: 1200 });
    const fdJpg = new FormData();
    fdJpg.append('file', new File([jpgBuf], 'phone-photo.jpg', { type: 'image/jpeg' }));
    fdJpg.append('productId', 'palm-oil');
    const rJpg = await uploadProductImagePost(
      new Request('http://localhost:3000/api/admin/uploads/product-image', {
        method: 'POST',
        headers: makeAuthedHeaders(),
        body: fdJpg,
      }),
    );
    assert.equal(rJpg.status, 200);
    const jJpg = await rJpg.json();
    assert.equal(jJpg.ok, true);
    assert.match(jJpg.url, /^\/uploads\/products\/palm-oil\/\d+-[a-f0-9]{16}\.webp$/);
    assert.equal(jJpg.width, 1600);
    assert.equal(jJpg.height, 1067);
    assert.ok(jJpg.optimizedBytes < 300 * 1024);
    createdLocalUrls.push(jJpg.url);

    // 4. Renamed .exe -> .jpg rejected with 415
    const exeBuf = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00]);
    const fdExe = new FormData();
    fdExe.append('file', new File([exeBuf], 'innocent.jpg', { type: 'image/jpeg' }));
    const rExe = await uploadProductImagePost(
      new Request('http://localhost:3000/api/admin/uploads/product-image', {
        method: 'POST',
        headers: makeAuthedHeaders(),
        body: fdExe,
      }),
    );
    assert.equal(rExe.status, 415);
    const jExe = await rExe.json();
    assert.equal(jExe.ok, false);
    assert.match(jExe.error, /JPG, PNG, and WebP/i);

    // 5. SVG rejected with 415
    const fdSvg = new FormData();
    fdSvg.append('file', new File(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], 'icon.svg', { type: 'image/svg+xml' }));
    const rSvg = await uploadProductImagePost(
      new Request('http://localhost:3000/api/admin/uploads/product-image', {
        method: 'POST',
        headers: makeAuthedHeaders(),
        body: fdSvg,
      }),
    );
    assert.equal(rSvg.status, 415);

    // 6. 12MB file rejected with 413
    const fdBig = new FormData();
    fdBig.append('file', new File([Buffer.alloc(12 * 1024 * 1024)], 'huge.jpg', { type: 'image/jpeg' }));
    const rBig = await uploadProductImagePost(
      new Request('http://localhost:3000/api/admin/uploads/product-image', {
        method: 'POST',
        headers: makeAuthedHeaders(),
        body: fdBig,
      }),
    );
    assert.equal(rBig.status, 413);

    // 7. Production without BLOB_READ_WRITE_TOKEN -> 503 "Image storage is not configured"
    process.env.NODE_ENV = 'production';
    const fdProd = new FormData();
    fdProd.append('file', new File([jpgBuf], 'photo.jpg', { type: 'image/jpeg' }));
    const rProd = await uploadProductImagePost(
      new Request('http://localhost:3000/api/admin/uploads/product-image', {
        method: 'POST',
        headers: makeAuthedHeaders(),
        body: fdProd,
      }),
    );
    assert.equal(rProd.status, 503);
    const jProd = await rProd.json();
    assert.equal(jProd.error, 'Image storage is not configured');
  } finally {
    process.env.NODE_ENV = 'development';
    for (const u of createdLocalUrls) {
      await deletePreviousProductImage(u);
    }
    if (prevSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = prevSecret;
    if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDbUrl;
    if (prevBlobToken === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = prevBlobToken;
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
  }
});
