import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'jeanbaptistemikesam@gmail.com').trim().toLowerCase();
const ADMIN_ACCESS_CODE = (process.env.ADMIN_ACCESS_CODE || 'MICK005@').trim().toUpperCase();
const CLOUDINARY_FOLDER = (process.env.CLOUDINARY_UPLOAD_FOLDER || 'mike-sam-portfolio')
  .replace(/[^a-zA-Z0-9_/-]/g, '')
  .replace(/^\/+|\/+$/g, '') || 'mike-sam-portfolio';

// Load projectId strictly from provisioned firebase-applet-config.json (no IAM needed for verifyIdToken)
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID || '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
    if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
      firebaseProjectId = parsed.projectId;
    }
  }
} catch (err) {
  console.error('Failed to read firebase-applet-config.json:', err);
}

const adminApp =
  firebaseProjectId.length > 0
    ? getApps().length > 0
      ? getApp()
      : initializeApp({ projectId: firebaseProjectId })
    : null;

interface AuthenticatedRequest extends Request {
  adminEmail?: string;
}

const ALLOWED_PURPOSES = new Set(['portfolio', 'portrait', 'article', 'cv']);
const ALLOWED_RESOURCE_TYPES = new Set(['image', 'raw']);

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!adminApp) {
      res.status(503).json({ error: 'Firebase verification unavailable.' });
      return;
    }
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing authorization token.' });
      return;
    }
    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken || idToken.length > 4096) {
      res.status(401).json({ error: 'Invalid authorization token.' });
      return;
    }
    const decoded = await getAuth(adminApp).verifyIdToken(idToken);
    const email = (decoded.email || '').trim().toLowerCase();
    if (!decoded.email_verified || email !== ADMIN_EMAIL) {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    req.adminEmail = email;
    next();
  } catch {
    res.status(401).json({ error: 'Authentication verification failed.' });
  }
}

// Simple in-memory rate limit for contact preflight health / signing / code check calls
const signRateMap = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = signRateMap.get(key);
  if (!entry || entry.resetAt <= now) {
    signRateMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// Minimal security headers compatible with iframe embedding
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/admin/verify-code', (req: Request, res: Response) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(`admin-code:${clientIp}`, 10, 5 * 60_000)) {
    res.status(429).json({
      error: 'Too many attempts. Please wait a few minutes.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
  const rawCode = typeof req.body?.code === 'string' ? req.body.code : '';
  const normalizedEmail = rawEmail.trim().toLowerCase();
  const normalizedCode = rawCode.trim().toUpperCase().replace(/\s+/g, '');

  if (
    !normalizedEmail ||
    normalizedEmail.length > 160 ||
    !normalizedCode ||
    normalizedCode.length > 64
  ) {
    res.status(400).json({ error: 'Email and access code are required.' });
    return;
  }

  const expectedEmailDigest = crypto.createHash('sha256').update(ADMIN_EMAIL).digest();
  const providedEmailDigest = crypto.createHash('sha256').update(normalizedEmail).digest();

  const expectedCodeDigest = crypto
    .createHash('sha256')
    .update(ADMIN_ACCESS_CODE.replace(/\s+/g, ''))
    .digest();
  const providedCodeDigest = crypto.createHash('sha256').update(normalizedCode).digest();

  const emailOk = crypto.timingSafeEqual(expectedEmailDigest, providedEmailDigest);
  const codeOk = crypto.timingSafeEqual(expectedCodeDigest, providedCodeDigest);

  if (!emailOk || !codeOk) {
    res.status(401).json({ error: 'Invalid credentials.' });
    return;
  }

  res.json({ ok: true });
});

app.get('/api/cloudinary/status', requireAdmin, (_req, res) => {
  res.json({
    configured: isCloudinaryConfigured(),
    cloudName: isCloudinaryConfigured() ? process.env.CLOUDINARY_CLOUD_NAME : null,
    folder: CLOUDINARY_FOLDER,
  });
});

app.post('/api/cloudinary/sign', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const rateKey = `sign:${req.adminEmail || req.ip}`;
  if (!checkRateLimit(rateKey, 40, 60_000)) {
    res.status(429).json({ error: 'Too many upload signature requests. Please wait a moment.' });
    return;
  }

  if (!isCloudinaryConfigured()) {
    res.status(503).json({
      error:
        'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your environment.',
      code: 'CLOUDINARY_NOT_CONFIGURED',
    });
    return;
  }

  const rawPurpose = typeof req.body?.purpose === 'string' ? req.body.purpose.trim() : 'portfolio';
  const rawType = typeof req.body?.resourceType === 'string' ? req.body.resourceType.trim() : 'image';

  if (!ALLOWED_PURPOSES.has(rawPurpose) || !ALLOWED_RESOURCE_TYPES.has(rawType)) {
    res.status(400).json({ error: 'Invalid upload purpose or resource type.' });
    return;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `${CLOUDINARY_FOLDER}/${rawPurpose}`;

  // Build exact alphabetical parameter string required by Cloudinary signature spec
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${process.env.CLOUDINARY_API_SECRET}`)
    .digest('hex');

  res.json({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    timestamp,
    folder,
    resourceType: rawType,
    signature,
  });
});

app.post('/api/cloudinary/destroy', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  if (!isCloudinaryConfigured()) {
    res.status(503).json({ error: 'Cloudinary is not configured.', code: 'CLOUDINARY_NOT_CONFIGURED' });
    return;
  }

  const publicId = typeof req.body?.publicId === 'string' ? req.body.publicId.trim() : '';
  const resourceType = typeof req.body?.resourceType === 'string' ? req.body.resourceType.trim() : 'image';

  if (
    !publicId ||
    publicId.length > 200 ||
    publicId.includes('..') ||
    !publicId.startsWith(`${CLOUDINARY_FOLDER}/`) ||
    !ALLOWED_RESOURCE_TYPES.has(resourceType)
  ) {
    res.status(400).json({ error: 'Invalid publicId or resourceType.' });
    return;
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `invalidate=true&public_id=${publicId}&timestamp=${timestamp}`;
    const signature = crypto
      .createHash('sha1')
      .update(`${paramsToSign}${process.env.CLOUDINARY_API_SECRET}`)
      .digest('hex');

    const form = new URLSearchParams({
      public_id: publicId,
      invalidate: 'true',
      timestamp: String(timestamp),
      api_key: String(process.env.CLOUDINARY_API_KEY),
      signature,
    });

    const destroyUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      String(process.env.CLOUDINARY_CLOUD_NAME)
    )}/${encodeURIComponent(resourceType)}/destroy`;

    const cloudRes = await fetch(destroyUrl, { method: 'POST', body: form });
    const data = (await cloudRes.json()) as { result?: string; error?: { message?: string } };

    if (!cloudRes.ok) {
      res.status(502).json({ error: data.error?.message || 'Cloudinary delete failed.' });
      return;
    }

    res.json({ ok: true, result: data.result || 'ok' });
  } catch (err) {
    console.error('Cloudinary destroy error:', err);
    res.status(500).json({ error: 'Unable to delete remote asset.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
