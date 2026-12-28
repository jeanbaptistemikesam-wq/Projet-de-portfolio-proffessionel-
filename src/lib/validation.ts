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
} as const;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const SLUG_REGEX = /^[a-z0-9-]+$/;
export const SAFE_HTTPS_REGEX = /^https:\/\/.*$/;
export const SAFE_LOCAL_ASSET_REGEX = /^\/assets\/[a-zA-Z0-9_\-/.]+$/;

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

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}
