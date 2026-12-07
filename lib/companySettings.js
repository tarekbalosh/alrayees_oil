import fs from 'node:fs/promises';
import path from 'node:path';
import { getPrisma } from './db/prisma.js';
import { COMPANY_LEGAL_CONFIG, LEGAL_POLICIES_VERSION } from '../config/legal.js';

const SINGLETON_ID = 'default';
const LOCAL_FALLBACK_PATH = path.join(process.cwd(), '.data', 'company-settings.json');

export const DEFAULT_COMPANY_SETTINGS = Object.freeze({
  // 1. Identity
  brandNameEn: COMPANY_LEGAL_CONFIG.companyName || 'Al Rayees SDN BHD',
  brandNameAr: 'الريس للتجارة الدولية',
  shortDescEn:
    'Al Rayees SDN BHD is a trusted Malaysian international trading company specializing in premium vegetable oils, staple grains, foodstuffs, and agricultural inputs.',
  shortDescAr:
    'شركة الريس المحدودة (AL RAYEES SDN BHD) هي شريكك الموثوق في التجارة الدولية بماليزيا — متخصصة في الزيوت النباتية الفاخرة والحبوب والمواد الغذائية والمدخلات الزراعية.',
  logoPrimaryPath: '/assets/images/al_rayees_sdn_bhd_logo.png',
  logoDarkPath: '/assets/images/al_rayees_sdn_bhd_logo.png',
  faviconPath: '/assets/images/favicon_icon.png',

  // 2. Contact
  whatsappCountryCode: '+60',
  whatsappNumber: '+601168206810',
  salesWhatsappCountryCode: '+60',
  salesWhatsappNumber: '+601168206810',
  phoneCountryCode: '+60',
  phoneNumber: COMPANY_LEGAL_CONFIG.phoneHref || '+601168206810',
  generalEmail: COMPANY_LEGAL_CONFIG.email || 'info@alrayeesmy.com',
  privacyEmail: COMPANY_LEGAL_CONFIG.privacyEmail || 'info@alrayeesmy.com',
  refundEmail: COMPANY_LEGAL_CONFIG.refundEmail || 'info@alrayeesmy.com',

  // 3. Address & Location
  addressEn:
    COMPANY_LEGAL_CONFIG.address ||
    'B6-M, Jalan Selaman 1, Dataran Palma, 68000 Ampang, Selangor, Malaysia',
  addressAr: 'B6-M، جالان سلامان 1، داتاران بالما، 68000 أمبانغ، سيلانغور، ماليزيا',
  city: 'Ampang',
  state: 'Selangor',
  country: 'Malaysia',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=B6-M+Jalan+Selaman+1+Dataran+Palma+68000+Ampang+Selangor+Malaysia',
  latitude: '3.1579',
  longitude: '101.7517',

  // 4. Business Hours
  businessHoursEn: 'Monday – Friday: 8:00 AM – 6:00 PM MYT\nSaturday: 9:00 AM – 1:00 PM MYT',
  businessHoursAr:
    'الإثنين – الجمعة: 8:00 صباحاً – 6:00 مساءً بتوقيت ماليزيا\nالسبت: 9:00 صباحاً – 1:00 ظهراً بتوقيت ماليزيا',

  // 5. Social Links
  facebookUrl: '',
  instagramUrl: '',
  twitterUrl: '',
  tiktokUrl: '',
  youtubeUrl: '',
  linkedinUrl: '',

  // 6. Legal Information
  legalCompanyName: COMPANY_LEGAL_CONFIG.companyName || 'Al Rayees SDN BHD',
  ssmNumber: COMPANY_LEGAL_CONFIG.ssmNumber || '202401023963 (1569812-A)',
  dpoNameEn: COMPANY_LEGAL_CONFIG.dpoNameEn || 'Data Protection Officer',
  dpoNameAr: COMPANY_LEGAL_CONFIG.dpoNameAr || 'مسؤول حماية البيانات الشخصية',
  websiteUrl: COMPANY_LEGAL_CONFIG.websiteUrl || 'https://www.alrayeesmy.com',
  faxNumber: COMPANY_LEGAL_CONFIG.fax || '+60 3 4266 2961',
  legalVersion: LEGAL_POLICIES_VERSION,
});

const ALLOWED_KEYS = Object.keys(DEFAULT_COMPANY_SETTINGS);

function cleanString(value, maxLen = 600) {
  if (value == null) return '';
  return String(value).trim().slice(0, maxLen);
}

function isValidEmail(val) {
  if (!val) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
}

function isValidHttpsUrl(val) {
  if (!val) return true;
  try {
    const u = new URL(val);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidAssetPath(val) {
  if (!val) return true;
  if (val.startsWith('/')) {
    return !val.includes('..') && !val.startsWith('//');
  }
  return isValidHttpsUrl(val);
}

export function normalizeCompanySettings(input = {}) {
  const merged = { ...DEFAULT_COMPANY_SETTINGS };
  if (input && typeof input === 'object') {
    for (const key of ALLOWED_KEYS) {
      if (Object.prototype.hasOwnProperty.call(input, key) && input[key] != null) {
        const maxLen = key.includes('Desc') || key.includes('address') || key.includes('Hours') ? 1000 : 300;
        merged[key] = cleanString(input[key], maxLen);
      }
    }
  }
  merged.legalVersion = LEGAL_POLICIES_VERSION;
  return merged;
}

export function validateCompanySettings(raw = {}) {
  const data = normalizeCompanySettings(raw);
  const errors = {};

  if (!data.brandNameEn) errors.brandNameEn = 'Brand name (English) is required.';
  if (!data.brandNameAr) errors.brandNameAr = 'Brand name (Arabic) is required.';
  if (!data.legalCompanyName) errors.legalCompanyName = 'Registered legal company name is required.';
  if (!data.ssmNumber) errors.ssmNumber = 'SSM registration number is required.';

  if (!data.generalEmail) {
    errors.generalEmail = 'General email address is required.';
  } else if (!isValidEmail(data.generalEmail)) {
    errors.generalEmail = 'Enter a valid email address.';
  }

  if (data.privacyEmail && !isValidEmail(data.privacyEmail)) {
    errors.privacyEmail = 'Enter a valid privacy email address.';
  }
  if (data.refundEmail && !isValidEmail(data.refundEmail)) {
    errors.refundEmail = 'Enter a valid refund email address.';
  }

  for (const pathKey of ['logoPrimaryPath', 'logoDarkPath', 'faviconPath']) {
    if (data[pathKey] && !isValidAssetPath(data[pathKey])) {
      errors[pathKey] = 'Use a relative path starting with / or a valid HTTPS URL.';
    }
  }

  for (const urlKey of [
    'googleMapsUrl',
    'websiteUrl',
    'facebookUrl',
    'instagramUrl',
    'twitterUrl',
    'tiktokUrl',
    'youtubeUrl',
    'linkedinUrl',
  ]) {
    if (data[urlKey] && !isValidHttpsUrl(data[urlKey])) {
      errors[urlKey] = 'Enter a valid URL starting with https://';
    }
  }

  if (data.latitude) {
    const lat = Number(data.latitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      errors.latitude = 'Latitude must be between -90 and 90.';
    }
  }
  if (data.longitude) {
    const lng = Number(data.longitude);
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      errors.longitude = 'Longitude must be between -180 and 180.';
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

async function ensureTable(prisma) {
  if (typeof prisma?.$executeRawUnsafe !== 'function') return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "company_settings" (
      "id" TEXT NOT NULL,
      "data" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "updated_by" TEXT NOT NULL DEFAULT 'admin',
      "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "company_settings_pkey" PRIMARY KEY ("id")
    )
  `);
}

async function readLocalFallback() {
  try {
    const raw = await fs.readFile(LOCAL_FALLBACK_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      settings: normalizeCompanySettings(parsed.data || parsed),
      updatedAt: parsed.updatedAt || null,
      updatedBy: parsed.updatedBy || 'admin',
      source: 'local',
    };
  } catch {
    return {
      settings: normalizeCompanySettings({}),
      updatedAt: null,
      updatedBy: 'default',
      source: 'default',
    };
  }
}

async function writeLocalFallback(data, updatedBy) {
  const nowIso = new Date().toISOString();
  await fs.mkdir(path.dirname(LOCAL_FALLBACK_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_FALLBACK_PATH,
    JSON.stringify({ data, updatedAt: nowIso, updatedBy }, null, 2),
    'utf8',
  );
  return { settings: data, updatedAt: nowIso, updatedBy, source: 'local' };
}

export async function getCompanySettings({ prisma = getPrisma() } = {}) {
  try {
    await ensureTable(prisma);
    let row = null;
    if (typeof prisma?.companySetting?.findUnique === 'function') {
      row = await prisma.companySetting.findUnique({ where: { id: SINGLETON_ID } });
    } else if (typeof prisma?.$queryRaw === 'function') {
      const rows = await prisma.$queryRaw`
        SELECT id, data, updated_by, updated_at
        FROM "company_settings"
        WHERE id = ${SINGLETON_ID}
        LIMIT 1
      `;
      row = rows?.[0] || null;
    }

    if (row) {
      return {
        settings: normalizeCompanySettings(row.data || {}),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
        updatedBy: row.updated_by || 'admin',
        source: 'database',
      };
    }

    return {
      settings: normalizeCompanySettings({}),
      updatedAt: null,
      updatedBy: 'default',
      source: 'default',
    };
  } catch (err) {
    console.warn('[CompanySettings] DB read failed, using fallback:', err?.message || err);
    return readLocalFallback();
  }
}

export async function saveCompanySettings(rawInput, { updatedBy = 'admin', prisma = getPrisma() } = {}) {
  const check = validateCompanySettings(rawInput);
  if (!check.ok) {
    return { ok: false, errors: check.errors, error: 'Please fix the highlighted validation errors.' };
  }

  try {
    await ensureTable(prisma);
    const payloadJson = JSON.stringify(check.data);
    let row = null;

    if (typeof prisma?.companySetting?.upsert === 'function') {
      row = await prisma.companySetting.upsert({
        where: { id: SINGLETON_ID },
        create: { id: SINGLETON_ID, data: check.data, updated_by: updatedBy },
        update: { data: check.data, updated_by: updatedBy },
      });
    } else if (typeof prisma?.$queryRaw === 'function') {
      const rows = await prisma.$queryRaw`
        INSERT INTO "company_settings" ("id", "data", "updated_by", "updated_at")
        VALUES (${SINGLETON_ID}, ${payloadJson}::jsonb, ${updatedBy}, NOW())
        ON CONFLICT ("id") DO UPDATE
          SET "data" = EXCLUDED."data",
              "updated_by" = EXCLUDED."updated_by",
              "updated_at" = NOW()
        RETURNING id, data, updated_by, updated_at
      `;
      row = rows?.[0] || null;
    }

    return {
      ok: true,
      settings: normalizeCompanySettings(row?.data || check.data),
      updatedAt: row?.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
      updatedBy: row?.updated_by || updatedBy,
      source: 'database',
    };
  } catch (err) {
    console.warn('[CompanySettings] DB write failed, saving to local fallback:', err?.message || err);
    const saved = await writeLocalFallback(check.data, updatedBy);
    return { ok: true, ...saved };
  }
}
