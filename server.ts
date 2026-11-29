import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolvePort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--port' && args[i + 1]) {
      const parsed = Number(args[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } else if (args[i].startsWith('--port=')) {
      const parsed = Number(args[i].slice('--port='.length));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  const envPort = Number(process.env.PORT);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolvePort();
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface CredentialRecord {
  salt: string;
  hash: string;
}

let claimedCredential: CredentialRecord | null = null;
const revokedTokens = new Set<string>();

interface RateEntry {
  count: number;
  windowStart: number;
}
const authAttempts = new Map<string, RateEntry>();
const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 12;

function getEnvAdminPassword(): string {
  const raw = process.env.ADMIN_DASHBOARD_PASSWORD;
  return typeof raw === 'string' ? raw.trim() : '';
}

function hashPassword(password: string, salt?: string): CredentialRecord {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyAgainstRecord(password: string, record: CredentialRecord): boolean {
  const derived = crypto.scryptSync(password, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPassword(candidate: string, configured: string): boolean {
  const salt = crypto.randomBytes(16).toString('hex');
  const candidateHash = crypto.scryptSync(candidate, salt, 64);
  const configuredHash = crypto.scryptSync(configured, salt, 64);
  return crypto.timingSafeEqual(candidateHash, configuredHash);
}

function getAuthMode(): 'env' | 'claimed' | 'unclaimed' {
  if (getEnvAdminPassword().length > 0) return 'env';
  if (claimedCredential !== null) return 'claimed';
  return 'unclaimed';
}

function createSignedToken(): string {
  const now = Date.now();
  const payload = {
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomBytes(16).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

interface TokenPayload {
  role: string;
  iat: number;
  exp: number;
  jti: string;
}

function verifySignedToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (
      !parsed ||
      parsed.role !== 'admin' ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.jti !== 'string'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (revokedTokens.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

function checkRateLimit(req: Request, res: Response, next: NextFunction): void {
  const clientKey = req.ip || 'unknown';
  const now = Date.now();
  const entry = authAttempts.get(clientKey);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    authAttempts.set(clientKey, { count: 1, windowStart: now });
    next();
    return;
  }
  if (entry.count >= MAX_ATTEMPTS_PER_WINDOW) {
    res.status(429).json({
      error: 'Too many password attempts. Please wait a few minutes before trying again.',
    });
    return;
  }
  entry.count += 1;
  next();
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const payload = verifySignedToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please unlock again.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const mode = getAuthMode();
    res.json({
      configured: mode !== 'unclaimed',
      mode,
    });
  });

  app.post('/api/admin/claim', checkRateLimit, (req: Request, res: Response) => {
    if (getAuthMode() !== 'unclaimed') {
      res.status(409).json({ error: 'Admin password is already configured.' });
      return;
    }

    const password = req.body?.password;
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({
        error: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    claimedCredential = hashPassword(password);
    const token = createSignedToken();
    res.status(201).json({ token, mode: 'claimed' });
  });

  app.post('/api/admin/login', checkRateLimit, (req: Request, res: Response) => {
    const mode = getAuthMode();
    if (mode === 'unclaimed') {
      res.status(409).json({
        error: 'No admin password configured yet. Please set the owner password first.',
      });
      return;
    }

    const password = req.body?.password;
    if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
      res.status(400).json({ error: 'Please enter the owner password.' });
      return;
    }

    let valid = false;
    if (mode === 'env') {
      valid = verifyEnvPassword(password, getEnvAdminPassword());
    } else if (claimedCredential) {
      valid = verifyAgainstRecord(password, claimedCredential);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect password. Access denied.' });
      return;
    }

    const token = createSignedToken();
    res.json({ token, mode });
  });

  app.get('/api/admin/verify', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ authenticated: true, mode: getAuthMode() });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      const payload = verifySignedToken(token);
      if (payload) {
        revokedTokens.add(payload.jti);
      }
    }
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts missing. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Annapurna server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
