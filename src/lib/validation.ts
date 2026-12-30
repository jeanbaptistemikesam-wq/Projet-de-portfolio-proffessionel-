// Exact validation bounds synchronized with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  id: 128,
  photoTitle: 120,
  photoDescription: 500,
  photoLocation: 120,
  photoYear: 10,
  photoUrl: 500,
  publicId: 200,
  cameraMeta: 120,
  serviceTitle: 100,
  serviceDescription: 400,
  serviceDeliverables: 300,
  expPeriod: 60,
  expTitle: 120,
  expOrg: 120,
  expDescription: 600,
  testimonialAuthor: 100,
  testimonialRole: 100,
  testimonialQuote: 800,
  testimonialProject: 120,
  articleSlug: 120,
  articleTitle: 160,
  articleExcerpt: 400,
  articleContent: 15000,
  bio: 1500,
  availability: 200,
  fileName: 160,
  msgNameMin: 2,
  msgNameMax: 100,
  msgEmailMin: 5,
  msgEmailMax: 160,
  msgSubjectMin: 2,
  msgSubjectMax: 160,
  msgServiceMax: 100,
  msgBodyMin: 10,
  msgBodyMax: 3000,
  promoNote: 400,
  promoCodeMax: 32,
  clientName: 120,
  galleryTitle: 160,
  galleryMessage: 1000,
  clientFeedback: 600,
  accessCodeMin: 4,
  accessCodeMax: 32,
  notifDetail: 300,
  reviewAuthorMin: 2,
  reviewAuthorMax: 80,
  reviewCommentMin: 5,
  reviewCommentMax: 1000,
  photoCommentMax: 500,
  categoryLabel: 60,
  categorySlugMax: 40,
  langName: 40,
  langCodeMax: 10,
  translationsJson: 24000,
  replySubject: 160,
  replyBody: 3000,
} as const;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const SLUG_REGEX = /^[a-z0-9-]+$/;
export const SAFE_HTTPS_REGEX = /^https:\/\/.*$/;
export const SAFE_LOCAL_ASSET_REGEX = /^\/assets\/[a-zA-Z0-9_\-/.]+$/;
export const CODE_HASH_REGEX = /^[a-f0-9]{64}$/;
export const ACCESS_CODE_REGEX = /^[A-Z0-9][A-Z0-9\-_]{3,31}$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
export const CATEGORY_SLUG_REGEX = /^[a-z0-9][a-z0-9_-]{1,39}$/;
export const LANG_CODE_REGEX = /^[a-z]{2,5}(-[a-z]{2,4})?$/;

export function isSafeHexColor(value: string): boolean {
  return HEX_COLOR_REGEX.test(value.trim());
}

export function normalizeLangCode(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, LIMITS.langCodeMax);
}

export function categorySlugify(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LIMITS.categorySlugMax);
}

export function isSafeHttpsUrl(url: string, allowEmpty = false): boolean {
  const trimmed = url.trim();
  if (!trimmed) return allowEmpty;
  return trimmed.length <= LIMITS.photoUrl && SAFE_HTTPS_REGEX.test(trimmed);
}

export function isSafeAssetUrl(url: string, allowEmpty = false): boolean {
  const trimmed = url.trim();
  if (!trimmed) return allowEmpty;
  if (trimmed.length > LIMITS.photoUrl || trimmed.includes('..')) return false;
  return SAFE_HTTPS_REGEX.test(trimmed) || SAFE_LOCAL_ASSET_REGEX.test(trimmed);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LIMITS.articleSlug);
}

/**
 * Optimizes Cloudinary delivery URLs on the fly using f_auto,q_auto and width cap.
 * Returns local /assets/ paths and other safe HTTPS URLs untouched.
 */
export function optimizeCloudinaryUrl(url: string, width = 1200): string {
  if (!url || !isSafeAssetUrl(url)) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  if (url.includes('/upload/f_auto')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${Math.round(width)},c_limit/`);
}

/**
 * Generates a Cloudinary attachment URL for clean cross-origin downloads when supported.
 */
export function getDownloadableUrl(url: string): string {
  if (!url || !isSafeAssetUrl(url)) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('fl_attachment')) {
    return url.replace('/upload/', '/upload/fl_attachment/');
  }
  return url;
}

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function normalizeAccessCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomToken(length: number): string {
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((n) => CODE_ALPHABET[n % CODE_ALPHABET.length])
    .join('');
}

export function generateAccessCode(): string {
  return `MS-${randomToken(4)}-${randomToken(4)}`;
}

export function generatePromoCode(discountPercent: number): string {
  return `MIKE${Math.round(discountPercent)}-${randomToken(6)}`;
}
