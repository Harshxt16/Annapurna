import crypto from 'crypto';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', 'annapurna-data')
  : path.resolve(process.cwd(), '.data');
const ORDERS_FILE = path.resolve(DATA_DIR, 'orders.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'auth.json');

interface CredentialRecord {
  salt: string;
  hash: string;
}

interface PersistedAuthState {
  claimedCredential: CredentialRecord | null;
  sessionSecret: string;
}

function loadPersistedAuthState(): PersistedAuthState {
  try {
    if (fs.existsSync(AUTH_FILE)) {
      const raw = fs.readFileSync(AUTH_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedAuthState>;
      const cred =
        parsed.claimedCredential &&
        typeof parsed.claimedCredential.salt === 'string' &&
        typeof parsed.claimedCredential.hash === 'string'
          ? parsed.claimedCredential
          : null;
      const secret =
        typeof parsed.sessionSecret === 'string' && parsed.sessionSecret.length >= 32
          ? parsed.sessionSecret
          : crypto.randomBytes(32).toString('hex');
      return { claimedCredential: cred, sessionSecret: secret };
    }
  } catch {
    // Fallback below
  }
  return {
    claimedCredential: null,
    sessionSecret: EPHEMERAL_FALLBACK_SECRET,
  };
}

const persistedAuthState: PersistedAuthState = loadPersistedAuthState();

function persistAuthState(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    fs.writeFileSync(AUTH_FILE, JSON.stringify(persistedAuthState, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch {
    // Ignore filesystem errors in read-only runtimes; memory state stays active
  }
}

function getEnvAdminPassword(): string {
  const raw = process.env.ADMIN_DASHBOARD_PASSWORD;
  return typeof raw === 'string' ? raw.trim() : '';
}

function getSessionSecret(): string {
  if (process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16) {
    return process.env.ADMIN_SESSION_SECRET;
  }
  const envPass = getEnvAdminPassword();
  if (process.env.VERCEL && envPass.length > 0) {
    return crypto
      .createHmac('sha256', envPass)
      .update('annapurna-owner-session-secret-v1')
      .digest('hex');
  }
  return persistedAuthState.sessionSecret;
}

const revokedTokens = new Set<string>();

interface RateEntry {
  count: number;
  windowStart: number;
}
const authAttempts = new Map<string, RateEntry>();
const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 12;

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

function hashOrderAccessToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function verifyOrderAccessToken(candidateToken: string, storedHash: string | undefined): boolean {
  if (!storedHash || typeof candidateToken !== 'string' || !/^[a-f0-9]{48}$/i.test(candidateToken)) {
    return false;
  }
  const candidateHash = hashOrderAccessToken(candidateToken);
  const candidateBuf = Buffer.from(candidateHash, 'hex');
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (candidateBuf.length !== storedBuf.length || candidateBuf.length === 0) {
    return false;
  }
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

function getAuthMode(): 'env' | 'claimed' | 'unclaimed' {
  if (getEnvAdminPassword().length > 0) return 'env';
  if (persistedAuthState.claimedCredential !== null) return 'claimed';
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
    .createHmac('sha256', getSessionSecret())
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
    .createHmac('sha256', getSessionSecret())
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

const ALLOWED_ORDER_STATUSES = new Set([
  'Pending',
  'Preparing',
  'Out for Delivery',
  'Completed',
  'Closed',
  'Cancelled',
]);

export interface ServerOrderItem {
  key: string;
  itemId: string;
  name: string;
  portion: 'Half' | 'Full' | 'Regular';
  unitPrice: number | null;
  priceNote?: string;
  quantity: number;
}

export interface ServerStoredOrder {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMode: 'Cash on Delivery' | 'UPI on Delivery';
  orderType: 'Home Delivery' | 'Counter Pickup';
  notes: string;
  items: ServerOrderItem[];
  subtotal: number;
  hasMrpItems: boolean;
  placedAt: string;
  placedDate?: string;
  estimatedMinutes?: number;
  readyDeadlineAt?: number;
  queueAheadCount?: number;
  status: 'Pending' | 'Preparing' | 'Out for Delivery' | 'Completed' | 'Closed' | 'Cancelled';
  completedAt?: number;
  accessTokenHash?: string;
}

export type PublicAdminOrderView = Omit<ServerStoredOrder, 'accessTokenHash'>;

export interface CustomerOrderStatusView {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMode: 'Cash on Delivery' | 'UPI on Delivery';
  orderType: 'Home Delivery' | 'Counter Pickup';
  notes: string;
  items: ServerOrderItem[];
  subtotal: number;
  hasMrpItems: boolean;
  placedAt: string;
  placedDate?: string;
  estimatedMinutes?: number;
  readyDeadlineAt?: number;
  queueAheadCount?: number;
  status: 'Pending' | 'Preparing' | 'Out for Delivery' | 'Completed' | 'Closed' | 'Cancelled';
  completedAt?: number;
}

function toAdminOrderView(order: ServerStoredOrder): PublicAdminOrderView {
  const { accessTokenHash: _hidden, ...rest } = order;
  return rest;
}

// Strip PII (name, phone, address, notes) from customer polling responses
function toCustomerStatusView(order: ServerStoredOrder): CustomerOrderStatusView {
  return {
    orderNumber: order.orderNumber,
    customerName: '',
    phone: '',
    address: '',
    paymentMode: order.paymentMode,
    orderType: order.orderType,
    notes: '',
    items: order.items,
    subtotal: order.subtotal,
    hasMrpItems: order.hasMrpItems,
    placedAt: order.placedAt,
    ...(order.placedDate ? { placedDate: order.placedDate } : {}),
    ...(order.estimatedMinutes !== undefined ? { estimatedMinutes: order.estimatedMinutes } : {}),
    ...(order.readyDeadlineAt !== undefined ? { readyDeadlineAt: order.readyDeadlineAt } : {}),
    ...(order.queueAheadCount !== undefined ? { queueAheadCount: order.queueAheadCount } : {}),
    status: order.status,
    ...(order.completedAt !== undefined ? { completedAt: order.completedAt } : {}),
  };
}

export interface ServerShopSettings {
  acceptingOrders: boolean;
  freeHomeDelivery: boolean;
  kitchenNotice: string;
}

interface PersistedServerState {
  orders: ServerStoredOrder[];
  dailySeq: { dateKey: string; seq: number };
  settings: ServerShopSettings;
}

function loadPersistedServerState(): PersistedServerState {
  const fallback: PersistedServerState = {
    orders: [],
    dailySeq: { dateKey: '', seq: 0 },
    settings: {
      acceptingOrders: true,
      freeHomeDelivery: true,
      kitchenNotice: '',
    },
  };
  try {
    if (!fs.existsSync(ORDERS_FILE)) return fallback;
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedServerState>;
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      dailySeq:
        parsed.dailySeq &&
        typeof parsed.dailySeq.dateKey === 'string' &&
        typeof parsed.dailySeq.seq === 'number'
          ? parsed.dailySeq
          : fallback.dailySeq,
      settings:
        parsed.settings && typeof parsed.settings === 'object'
          ? {
              acceptingOrders:
                typeof parsed.settings.acceptingOrders === 'boolean'
                  ? parsed.settings.acceptingOrders
                  : true,
              freeHomeDelivery:
                typeof parsed.settings.freeHomeDelivery === 'boolean'
                  ? parsed.settings.freeHomeDelivery
                  : true,
              kitchenNotice:
                typeof parsed.settings.kitchenNotice === 'string'
                  ? parsed.settings.kitchenNotice.slice(0, 200)
                  : '',
            }
          : fallback.settings,
    };
  } catch {
    return fallback;
  }
}

const serverState: PersistedServerState = loadPersistedServerState();

function persistServerState(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(serverState, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch {
    // Ignore filesystem errors in read-only runtimes; memory state stays active
  }
}

function generateServerOrderNumber(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const dateKey = `${year}-${month}-${day}`;
  const todayDisplayDate = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const seqPattern = new RegExp(`^ANP${day}(\\d+)$`, 'i');

  let maxSeq = serverState.dailySeq.dateKey === dateKey ? serverState.dailySeq.seq : 0;
  for (const order of serverState.orders) {
    if (order.placedDate && order.placedDate !== todayDisplayDate) continue;
    const match = seqPattern.exec(order.orderNumber.trim());
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }

  const nextSeq = maxSeq + 1;
  serverState.dailySeq = { dateKey, seq: nextSeq };
  return `ANP${day}${String(nextSeq).padStart(2, '0')}`;
}

function sanitizeIncomingOrder(
  body: Record<string, unknown>,
  forcedStatus?: ServerStoredOrder['status'],
  allowProvidedOrderNumber = false
): { order?: ServerStoredOrder; error?: string } {
  const customerName =
    typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 100) : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 25) : '';
  const address = typeof body.address === 'string' ? body.address.trim().slice(0, 300) : '';
  if (!customerName || !phone || !address) {
    return { error: 'Customer name, phone, and address are required.' };
  }

  const paymentMode =
    body.paymentMode === 'UPI on Delivery' ? 'UPI on Delivery' : 'Cash on Delivery';
  const orderType = body.orderType === 'Counter Pickup' ? 'Counter Pickup' : 'Home Delivery';
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 300) : '';
  const subtotal =
    typeof body.subtotal === 'number' && Number.isFinite(body.subtotal)
      ? Math.max(0, Math.min(500000, body.subtotal))
      : NaN;
  if (!Number.isFinite(subtotal)) {
    return { error: 'Valid subtotal is required.' };
  }

  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 40) : [];
  const items: ServerOrderItem[] = [];
  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const name = typeof rec.name === 'string' ? rec.name.trim().slice(0, 140) : '';
    const itemId = typeof rec.itemId === 'string' ? rec.itemId.trim().slice(0, 80) : '';
    const key = typeof rec.key === 'string' ? rec.key.trim().slice(0, 120) : '';
    const portion =
      rec.portion === 'Half' || rec.portion === 'Full' ? rec.portion : 'Regular';
    const quantity =
      typeof rec.quantity === 'number' && Number.isFinite(rec.quantity) && rec.quantity > 0
        ? Math.min(99, Math.round(rec.quantity))
        : 1;
    const unitPrice =
      typeof rec.unitPrice === 'number' && Number.isFinite(rec.unitPrice)
        ? Math.max(0, Math.min(100000, rec.unitPrice))
        : null;
    const priceNote =
      typeof rec.priceNote === 'string' ? rec.priceNote.trim().slice(0, 80) : undefined;
    if (name && itemId && key) {
      items.push({
        key,
        itemId,
        name,
        portion,
        unitPrice,
        ...(priceNote ? { priceNote } : {}),
        quantity,
      });
    }
  }

  if (items.length === 0 && !allowProvidedOrderNumber) {
    return { error: 'At least one valid dish item is required.' };
  }

  const now = new Date();
  let orderNumber = generateServerOrderNumber(now);
  if (
    allowProvidedOrderNumber &&
    typeof body.orderNumber === 'string' &&
    /^[a-zA-Z0-9_-]{3,32}$/.test(body.orderNumber.trim())
  ) {
    orderNumber = body.orderNumber.trim();
  }

  const statusCandidate =
    forcedStatus ??
    (typeof body.status === 'string' && ALLOWED_ORDER_STATUSES.has(body.status)
      ? (body.status as ServerStoredOrder['status'])
      : 'Pending');

  const placedAt =
    typeof body.placedAt === 'string' && body.placedAt.trim()
      ? body.placedAt.trim().slice(0, 40)
      : now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const placedDate =
    typeof body.placedDate === 'string' && body.placedDate.trim()
      ? body.placedDate.trim().slice(0, 40)
      : now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  const queueAheadCount = serverState.orders.filter(
    (o) => o.status === 'Pending' || o.status === 'Preparing'
  ).length;
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const computedEstimatedMinutes = Math.min(
    60,
    10 + queueAheadCount * 5 + Math.min(8, Math.max(0, totalUnits - 1) * 2)
  );
  const estimatedMinutes =
    allowProvidedOrderNumber &&
    typeof body.estimatedMinutes === 'number' &&
    Number.isFinite(body.estimatedMinutes) &&
    body.estimatedMinutes >= 1 &&
    body.estimatedMinutes <= 180
      ? Math.round(body.estimatedMinutes)
      : computedEstimatedMinutes;
  const readyDeadlineAt =
    allowProvidedOrderNumber &&
    typeof body.readyDeadlineAt === 'number' &&
    Number.isFinite(body.readyDeadlineAt) &&
    body.readyDeadlineAt >= 0
      ? Math.round(body.readyDeadlineAt)
      : now.getTime() + estimatedMinutes * 60 * 1000;
  const finalQueueAhead =
    allowProvidedOrderNumber &&
    typeof body.queueAheadCount === 'number' &&
    Number.isFinite(body.queueAheadCount) &&
    body.queueAheadCount >= 0
      ? Math.min(500, Math.round(body.queueAheadCount))
      : queueAheadCount;

  const completedAt =
    statusCandidate === 'Closed'
      ? allowProvidedOrderNumber &&
        typeof body.completedAt === 'number' &&
        Number.isFinite(body.completedAt) &&
        body.completedAt >= 0
        ? Math.round(body.completedAt)
        : now.getTime()
      : undefined;

  return {
    order: {
      orderNumber,
      customerName,
      phone,
      address,
      paymentMode,
      orderType,
      notes,
      items,
      subtotal,
      hasMrpItems: Boolean(body.hasMrpItems),
      placedAt,
      placedDate,
      estimatedMinutes,
      readyDeadlineAt,
      queueAheadCount: finalQueueAhead,
      status: statusCandidate,
      ...(completedAt !== undefined ? { completedAt } : {}),
    },
  };
}

const sseClients = new Set<Response>();

function broadcastSyncPing(): void {
  const payload = `event: sync\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

export function attachApiRoutes(app: Express): void {
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });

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

    persistedAuthState.claimedCredential = hashPassword(password);
    persistAuthState();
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
    } else if (persistedAuthState.claimedCredential) {
      valid = verifyAgainstRecord(password, persistedAuthState.claimedCredential);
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

  // Live SSE sync ping stream (zero PII, zero tokens — triggers authorized re-fetch)
  app.get('/api/orders/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    if (process.env.VERCEL) {
      res.write('retry: 5000\n: connected\n\n');
      res.end();
      return;
    }
    res.write(': connected\n\n');

    sseClients.add(res);
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Public customer order placement — issues a one-time secret accessToken to the placing device
  app.post('/api/orders', (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const { order, error } = sanitizeIncomingOrder(body, 'Pending', false);
    if (!order) {
      res.status(400).json({ error: error || 'Invalid order payload.' });
      return;
    }

    const accessToken = crypto.randomBytes(24).toString('hex');
    const storedOrder: ServerStoredOrder = {
      ...order,
      accessTokenHash: hashOrderAccessToken(accessToken),
    };

    serverState.orders = [
      storedOrder,
      ...serverState.orders.filter((o) => o.orderNumber !== storedOrder.orderNumber),
    ].slice(0, 200);
    persistServerState();
    broadcastSyncPing();
    res.status(201).json({
      order: toCustomerStatusView(storedOrder),
      accessToken,
    });
  });

  // Customer status lookup strictly requires per-order secret accessToken and returns zero PII
  app.post('/api/orders/status-batch', (req: Request, res: Response) => {
    const rawEntries = Array.isArray(req.body?.orders) ? req.body.orders.slice(0, 30) : [];
    const tokenByOrderNumber = new Map<string, string>();
    for (const entry of rawEntries) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      const orderNumber = typeof rec.orderNumber === 'string' ? rec.orderNumber.trim() : '';
      const accessToken = typeof rec.accessToken === 'string' ? rec.accessToken.trim() : '';
      if (
        /^[a-zA-Z0-9_-]{3,32}$/.test(orderNumber) &&
        /^[a-f0-9]{48}$/i.test(accessToken)
      ) {
        tokenByOrderNumber.set(orderNumber.toUpperCase(), accessToken);
      }
    }

    if (tokenByOrderNumber.size === 0) {
      res.json({ orders: [] });
      return;
    }

    const matched: CustomerOrderStatusView[] = [];
    for (const order of serverState.orders) {
      const candidateToken = tokenByOrderNumber.get(order.orderNumber.toUpperCase());
      if (candidateToken && verifyOrderAccessToken(candidateToken, order.accessTokenHash)) {
        matched.push(toCustomerStatusView(order));
      }
    }

    res.json({ orders: matched });
  });

  app.get('/api/settings', (_req: Request, res: Response) => {
    res.json({ settings: serverState.settings });
  });

  // Protected Owner Desk endpoints
  app.get('/api/admin/orders', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ orders: serverState.orders.map(toAdminOrderView) });
  });

  app.post('/api/admin/orders', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const { order, error } = sanitizeIncomingOrder(body, undefined, true);
    if (!order) {
      res.status(400).json({ error: error || 'Invalid order payload.' });
      return;
    }

    const existsIdx = serverState.orders.findIndex(
      (o) => o.orderNumber.toUpperCase() === order.orderNumber.toUpperCase()
    );
    if (existsIdx >= 0) {
      serverState.orders[existsIdx] = {
        ...serverState.orders[existsIdx],
        status: order.status,
      };
      persistServerState();
      broadcastSyncPing();
      res.status(201).json({ order: toAdminOrderView(serverState.orders[existsIdx]) });
      return;
    }

    serverState.orders = [order, ...serverState.orders].slice(0, 200);
    persistServerState();
    broadcastSyncPing();
    res.status(201).json({ order: toAdminOrderView(order) });
  });

  app.patch('/api/admin/orders/:orderNumber/status', requireAdminAuth, (req: Request, res: Response) => {
    const orderNumber = typeof req.params.orderNumber === 'string' ? req.params.orderNumber.trim() : '';
    if (!/^[a-zA-Z0-9_-]{3,32}$/.test(orderNumber)) {
      res.status(400).json({ error: 'Invalid order number.' });
      return;
    }
    const status = req.body?.status;
    if (typeof status !== 'string' || !ALLOWED_ORDER_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const idx = serverState.orders.findIndex(
      (o) => o.orderNumber.toUpperCase() === orderNumber.toUpperCase()
    );
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const nextStatus = status as ServerStoredOrder['status'];
    serverState.orders[idx] = {
      ...serverState.orders[idx],
      status: nextStatus,
      completedAt:
        nextStatus === 'Closed'
          ? (serverState.orders[idx].completedAt ?? Date.now())
          : undefined,
    };
    persistServerState();
    broadcastSyncPing();
    res.json({ order: toAdminOrderView(serverState.orders[idx]) });
  });

  app.delete('/api/admin/orders/:orderNumber', requireAdminAuth, (req: Request, res: Response) => {
    const orderNumber = typeof req.params.orderNumber === 'string' ? req.params.orderNumber.trim() : '';
    if (!/^[a-zA-Z0-9_-]{3,32}$/.test(orderNumber)) {
      res.status(400).json({ error: 'Invalid order number.' });
      return;
    }
    serverState.orders = serverState.orders.filter(
      (o) => o.orderNumber.toUpperCase() !== orderNumber.toUpperCase()
    );
    persistServerState();
    broadcastSyncPing();
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    serverState.settings = {
      acceptingOrders:
        typeof body.acceptingOrders === 'boolean'
          ? body.acceptingOrders
          : serverState.settings.acceptingOrders,
      freeHomeDelivery:
        typeof body.freeHomeDelivery === 'boolean'
          ? body.freeHomeDelivery
          : serverState.settings.freeHomeDelivery,
      kitchenNotice:
        typeof body.kitchenNotice === 'string'
          ? body.kitchenNotice.trim().slice(0, 200)
          : serverState.settings.kitchenNotice,
    };
    persistServerState();
    broadcastSyncPing();
    res.json({ settings: serverState.settings });
  });
}

export function createApiApp(): Express {
  const app = express();
  attachApiRoutes(app);
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });
  return app;
}
