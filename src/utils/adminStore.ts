import { MENU_CATEGORIES, MenuCategory, MenuItem } from '../data/menuData';
import { CartItem } from '../components/MenuCategoryCard';

export type OrderStatus =
  | 'Pending'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Completed'
  | 'Closed'
  | 'Cancelled';

export const TIMER_EXPIRED_MESSAGE = 'Some gym guy stole your order give us a little time';
export const RESTAURANT_UPI_ID = '8130799171@fam';
export const RESTAURANT_UPI_NAME = 'Annapurna Restaurant';
export const UPI_PAYMENT_WINDOW_MS = 10 * 60 * 1000;

export function buildUpiPaymentUrl(orderNumber: string, amount: number): string {
  const cleanOrderNumber = orderNumber.trim();
  const params: string[] = [
    `pa=${RESTAURANT_UPI_ID}`,
    `pn=${encodeURIComponent(RESTAURANT_UPI_NAME)}`,
    `tn=${encodeURIComponent(`Order ${cleanOrderNumber}`)}`,
    `cu=INR`,
  ];
  if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
    params.push(`am=${amount.toFixed(2)}`);
  }
  return `upi://pay?${params.join('&')}`;
}

export interface StoredOrder {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMode: 'Cash on Delivery' | 'UPI on Delivery';
  orderType: 'Home Delivery' | 'Counter Pickup';
  notes: string;
  items: CartItem[];
  subtotal: number;
  hasMrpItems: boolean;
  placedAt: string;
  placedDate?: string;
  estimatedMinutes?: number;
  readyDeadlineAt?: number;
  queueAheadCount?: number;
  status?: OrderStatus;
  completedAt?: number;
}

export function getUpiPaymentWindowState(
  order: Pick<StoredOrder, 'status' | 'completedAt'>,
  nowMs: number = Date.now()
): { isVisible: boolean; remainingMs: number; formatted: string } {
  if (order.status !== 'Closed') {
    return { isVisible: false, remainingMs: 0, formatted: '00:00' };
  }
  if (typeof order.completedAt !== 'number' || !Number.isFinite(order.completedAt)) {
    return { isVisible: false, remainingMs: 0, formatted: '00:00' };
  }
  const remainingMs = order.completedAt + UPI_PAYMENT_WINDOW_MS - nowMs;
  if (remainingMs <= 0) {
    return { isVisible: false, remainingMs: 0, formatted: '00:00' };
  }
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return {
    isVisible: true,
    remainingMs,
    formatted: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
  };
}

export function isOrderTimerStopped(order: Pick<StoredOrder, 'status'>): boolean {
  const status = order.status ?? 'Pending';
  return (
    status === 'Out for Delivery' ||
    status === 'Completed' ||
    status === 'Closed' ||
    status === 'Cancelled'
  );
}

export function computeQueueEstimate(
  existingOrders: Pick<StoredOrder, 'status'>[],
  nowMs: number = Date.now(),
  totalItemUnits = 1
): { queueAheadCount: number; estimatedMinutes: number; readyDeadlineAt: number } {
  const queueAheadCount = existingOrders.filter((o) => !isOrderTimerStopped(o)).length;
  const extraItemMins = Math.min(8, Math.max(0, totalItemUnits - 1) * 2);
  const estimatedMinutes = Math.min(60, 10 + queueAheadCount * 5 + extraItemMins);
  const readyDeadlineAt = nowMs + estimatedMinutes * 60 * 1000;
  return { queueAheadCount, estimatedMinutes, readyDeadlineAt };
}

export function formatCountdownRemaining(
  readyDeadlineAt: number | undefined,
  nowMs: number = Date.now()
): { remainingMs: number; formatted: string; isExpired: boolean } {
  if (typeof readyDeadlineAt !== 'number' || !Number.isFinite(readyDeadlineAt)) {
    return { remainingMs: 0, formatted: '00:00', isExpired: false };
  }
  const remainingMs = readyDeadlineAt - nowMs;
  if (remainingMs <= 0) {
    return { remainingMs: 0, formatted: '00:00', isExpired: true };
  }
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return {
    remainingMs,
    formatted: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    isExpired: false,
  };
}

export function getOrderStatusLabel(
  status: OrderStatus,
  orderType: StoredOrder['orderType']
): string {
  if (status === 'Closed') return 'Completed';
  if (status === 'Out for Delivery' || status === 'Completed') {
    return orderType === 'Counter Pickup' ? 'Ready to Pickup' : 'Ready';
  }
  if (status === 'Pending' || status === 'Preparing') {
    return 'Preparing';
  }
  return status;
}

export interface ManagedMenuItem extends MenuItem {
  available?: boolean;
  isCustom?: boolean;
}

export interface ManagedMenuCategory extends Omit<MenuCategory, 'items'> {
  items: ManagedMenuItem[];
}

export interface MenuOverrideEntry {
  n?: string;
  h?: number;
  f?: number;
  p?: number;
  desc?: string;
  price_note?: string;
  available?: boolean;
}

export interface CustomDishRecord {
  categoryId: string;
  item: ManagedMenuItem;
}

export interface StoredMenuState {
  overrides: Record<string, MenuOverrideEntry>;
  customDishes: CustomDishRecord[];
}

export interface ShopSettings {
  acceptingOrders: boolean;
  freeHomeDelivery: boolean;
  kitchenNotice: string;
}

const LEGACY_ADMIN_ORDERS_KEY = 'annapurna_admin_orders_v1';
const CUSTOMER_ORDERS_KEY = 'annapurna_customer_orders_v1';
const CUSTOMER_ORDER_IDS_KEY = 'annapurna_customer_order_ids_v1';
const CUSTOMER_ORDER_TOKENS_KEY = 'annapurna_customer_order_tokens_v1';
const DAILY_ORDER_SEQ_KEY = 'annapurna_daily_order_seq_v1';
const MENU_STATE_KEY = 'annapurna_menu_state_v1';
const SHOP_SETTINGS_KEY = 'annapurna_shop_settings_v1';
export const ORDERS_UPDATED_EVENT = 'annapurna-orders-updated';

export interface CustomerOrderTokenEntry {
  orderNumber: string;
  accessToken: string;
}

export function stripOrderPii(order: StoredOrder): StoredOrder {
  return {
    orderNumber: order.orderNumber,
    customerName: '',
    phone: '',
    address: '',
    paymentMode: order.paymentMode,
    orderType: order.orderType,
    notes: '',
    items: Array.isArray(order.items) ? order.items : [],
    subtotal: typeof order.subtotal === 'number' ? order.subtotal : 0,
    hasMrpItems: Boolean(order.hasMrpItems),
    placedAt: order.placedAt,
    ...(order.placedDate ? { placedDate: order.placedDate } : {}),
    ...(order.estimatedMinutes !== undefined ? { estimatedMinutes: order.estimatedMinutes } : {}),
    ...(order.readyDeadlineAt !== undefined ? { readyDeadlineAt: order.readyDeadlineAt } : {}),
    ...(order.queueAheadCount !== undefined ? { queueAheadCount: order.queueAheadCount } : {}),
    status: order.status ?? 'Pending',
    ...(order.status === 'Closed' && order.completedAt !== undefined
      ? { completedAt: order.completedAt }
      : {}),
  };
}

export function generateOrderNumber(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const dateKey = `${year}-${month}-${day}`;
  const todayDisplayDate = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const prefix = `ANP${day}`;
  const seqPattern = new RegExp(`^ANP${day}(\\d+)$`, 'i');

  let maxSeq = 0;

  if (typeof window !== 'undefined') {
    try {
      const rawSeq = window.localStorage.getItem(DAILY_ORDER_SEQ_KEY);
      if (rawSeq) {
        const parsed = JSON.parse(rawSeq) as { dateKey?: string; seq?: number };
        if (parsed?.dateKey === dateKey && typeof parsed.seq === 'number' && parsed.seq > maxSeq) {
          maxSeq = parsed.seq;
        }
      }
    } catch {
      // Ignore storage errors
    }

    const customerOrders = loadCustomerOrderHistory();
    for (const order of customerOrders) {
      if (order.placedDate && order.placedDate !== todayDisplayDate) continue;
      const match = seqPattern.exec(order.orderNumber.trim());
      if (match) {
        const num = Number(match[1]);
        if (Number.isFinite(num) && num > maxSeq) {
          maxSeq = num;
        }
      }
    }
  }

  const nextSeq = maxSeq + 1;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        DAILY_ORDER_SEQ_KEY,
        JSON.stringify({ dateKey, seq: nextSeq })
      );
    } catch {
      // Ignore storage errors
    }
  }

  return `${prefix}${String(nextSeq).padStart(2, '0')}`;
}

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  acceptingOrders: true,
  freeHomeDelivery: true,
  kitchenNotice: '',
};

export function loadShopSettings(): ShopSettings {
  if (typeof window === 'undefined') return DEFAULT_SHOP_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SHOP_SETTINGS_KEY);
    if (!raw) return DEFAULT_SHOP_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      acceptingOrders:
        typeof parsed.acceptingOrders === 'boolean' ? parsed.acceptingOrders : true,
      freeHomeDelivery:
        typeof parsed.freeHomeDelivery === 'boolean' ? parsed.freeHomeDelivery : true,
      kitchenNotice:
        typeof parsed.kitchenNotice === 'string' ? parsed.kitchenNotice : '',
    };
  } catch {
    return DEFAULT_SHOP_SETTINGS;
  }
}

export function saveShopSettings(settings: ShopSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SHOP_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadMenuState(): StoredMenuState {
  if (typeof window === 'undefined') {
    return { overrides: {}, customDishes: [] };
  }
  try {
    const raw = window.localStorage.getItem(MENU_STATE_KEY);
    if (!raw) return { overrides: {}, customDishes: [] };
    const parsed = JSON.parse(raw);
    return {
      overrides:
        parsed && typeof parsed.overrides === 'object' && parsed.overrides !== null
          ? parsed.overrides
          : {},
      customDishes: Array.isArray(parsed?.customDishes) ? parsed.customDishes : [],
    };
  } catch {
    return { overrides: {}, customDishes: [] };
  }
}

export function saveMenuState(state: StoredMenuState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MENU_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function resetMenuState(): StoredMenuState {
  const empty: StoredMenuState = { overrides: {}, customDishes: [] };
  saveMenuState(empty);
  return empty;
}

export function getEffectiveMenuCategories(menuState?: StoredMenuState): ManagedMenuCategory[] {
  const state = menuState ?? loadMenuState();
  return MENU_CATEGORIES.map((category) => {
    const baseItems: ManagedMenuItem[] = category.items.map((item) => {
      const patch = state.overrides[item.id];
      if (!patch) {
        return { ...item, available: true };
      }
      return {
        ...item,
        ...patch,
        available: patch.available !== undefined ? patch.available : true,
      };
    });

    const extras: ManagedMenuItem[] = state.customDishes
      .filter(
        (record) =>
          Boolean(record) &&
          record.categoryId === category.id &&
          Boolean(record.item) &&
          typeof record.item.id === 'string' &&
          typeof record.item.n === 'string'
      )
      .map((record) => {
        const patch = state.overrides[record.item.id];
        return {
          ...record.item,
          ...(patch ?? {}),
          available: patch?.available !== undefined ? patch.available : (record.item.available ?? true),
          isCustom: true,
        };
      });

    return {
      ...category,
      items: [...baseItems, ...extras],
    };
  });
}

function loadRawCustomerOrders(): StoredOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOMER_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is StoredOrder =>
          Boolean(entry) &&
          typeof entry.orderNumber === 'string' &&
          Array.isArray(entry.items)
      )
      .map(stripOrderPii);
  } catch {
    return [];
  }
}

function saveCustomerOrders(orders: StoredOrder[]): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitized = orders.slice(0, 30).map(stripOrderPii);
    window.localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(sanitized));
    window.dispatchEvent(new Event(ORDERS_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function purgeLegacySharedPiiStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const legacyAdminRaw = window.localStorage.getItem(LEGACY_ADMIN_ORDERS_KEY);
    if (legacyAdminRaw) {
      const ids = new Set(getCustomerOrderIds());
      if (ids.size > 0) {
        const parsed = JSON.parse(legacyAdminRaw);
        if (Array.isArray(parsed)) {
          const ownOrders = parsed
            .filter(
              (entry): entry is StoredOrder =>
                Boolean(entry) &&
                typeof entry.orderNumber === 'string' &&
                Array.isArray(entry.items) &&
                ids.has(entry.orderNumber)
            )
            .map(stripOrderPii);
          if (ownOrders.length > 0 && loadRawCustomerOrders().length === 0) {
            saveCustomerOrders(ownOrders);
          }
        }
      }
      window.localStorage.removeItem(LEGACY_ADMIN_ORDERS_KEY);
    }

    const legacyPrevRaw = window.localStorage.getItem('annapurna_previous_orders_v1');
    if (legacyPrevRaw) {
      const parsedPrev = JSON.parse(legacyPrevRaw);
      if (Array.isArray(parsedPrev)) {
        const hasPii = parsedPrev.some(
          (entry) =>
            entry &&
            typeof entry === 'object' &&
            Boolean(entry.customerName || entry.phone || entry.address || entry.notes)
        );
        if (hasPii) {
          const cleaned = parsedPrev
            .filter(
              (entry) =>
                Boolean(entry) &&
                typeof entry.orderNumber === 'string' &&
                Array.isArray(entry.items)
            )
            .map((entry) => ({
              ...entry,
              customerName: '',
              phone: '',
              address: '',
              notes: '',
            }));
          window.localStorage.setItem('annapurna_previous_orders_v1', JSON.stringify(cleaned.slice(0, 3)));
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function appendCustomerOrder(order: StoredOrder): StoredOrder[] {
  const current = loadRawCustomerOrders();
  const cleanOrder = stripOrderPii(order);
  const next: StoredOrder[] = [
    cleanOrder,
    ...current.filter((o) => o.orderNumber !== cleanOrder.orderNumber),
  ].slice(0, 30);
  saveCustomerOrders(next);
  return next;
}

export function upsertCustomerOrdersCache(incoming: StoredOrder[]): StoredOrder[] {
  const current = loadRawCustomerOrders();
  const currentByNum = new Map<string, StoredOrder>(current.map((o) => [o.orderNumber, o]));
  const byNum = new Map<string, StoredOrder>();
  for (const rawOrder of incoming) {
    const order = stripOrderPii(rawOrder);
    const prev = currentByNum.get(order.orderNumber);
    const completedAt =
      order.status === 'Closed'
        ? (order.completedAt ?? (prev?.status === 'Closed' ? prev.completedAt : undefined))
        : undefined;
    byNum.set(
      order.orderNumber,
      completedAt !== undefined ? { ...order, completedAt } : order
    );
  }
  for (const order of current) {
    if (!byNum.has(order.orderNumber)) {
      byNum.set(order.orderNumber, order);
    }
  }
  const merged = Array.from(byNum.values()).slice(0, 30);
  if (JSON.stringify(merged) === JSON.stringify(current)) {
    return current;
  }
  saveCustomerOrders(merged);
  return merged;
}

export function getCustomerOrderIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const rawIds = window.localStorage.getItem(CUSTOMER_ORDER_IDS_KEY);
    const parsedIds = rawIds ? JSON.parse(rawIds) : [];
    const ids = new Set<string>(
      Array.isArray(parsedIds)
        ? parsedIds.filter((id): id is string => typeof id === 'string')
        : []
    );
    const rawPrev = window.localStorage.getItem('annapurna_previous_orders_v1');
    const parsedPrev = rawPrev ? JSON.parse(rawPrev) : [];
    if (Array.isArray(parsedPrev)) {
      for (const prev of parsedPrev) {
        if (prev && typeof prev.orderNumber === 'string') {
          ids.add(prev.orderNumber);
        }
      }
    }
    return Array.from(ids);
  } catch {
    return [];
  }
}

export function getCustomerOrderTokens(): CustomerOrderTokenEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOMER_ORDER_TOKENS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is CustomerOrderTokenEntry =>
          Boolean(entry) &&
          typeof entry.orderNumber === 'string' &&
          typeof entry.accessToken === 'string' &&
          /^[a-f0-9]{48}$/i.test(entry.accessToken)
      )
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function recordCustomerOrderAccess(orderNumber: string, accessToken?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CUSTOMER_ORDER_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const existing = Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
    const nextIds = [orderNumber, ...existing.filter((id) => id !== orderNumber)].slice(0, 30);
    window.localStorage.setItem(CUSTOMER_ORDER_IDS_KEY, JSON.stringify(nextIds));

    if (typeof accessToken === 'string' && /^[a-f0-9]{48}$/i.test(accessToken)) {
      const existingTokens = getCustomerOrderTokens();
      const nextTokens = [
        { orderNumber, accessToken },
        ...existingTokens.filter((t) => t.orderNumber !== orderNumber),
      ].slice(0, 30);
      window.localStorage.setItem(CUSTOMER_ORDER_TOKENS_KEY, JSON.stringify(nextTokens));
    }

    window.dispatchEvent(new Event(ORDERS_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function loadCustomerOrderHistory(): StoredOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const customerIds = new Set<string>(getCustomerOrderIds());
    if (customerIds.size === 0) return [];

    const cachedOrders = loadRawCustomerOrders().filter((o) => customerIds.has(o.orderNumber));
    const matchedNumbers = new Set(cachedOrders.map((o) => o.orderNumber));

    const rawPrev = window.localStorage.getItem('annapurna_previous_orders_v1');
    const parsedPrev = rawPrev ? JSON.parse(rawPrev) : [];
    const prevOrders: StoredOrder[] = Array.isArray(parsedPrev)
      ? parsedPrev
          .filter(
            (o): o is StoredOrder =>
              Boolean(o) && typeof o.orderNumber === 'string' && Array.isArray(o.items)
          )
          .map(stripOrderPii)
      : [];

    const fallbackPrev = prevOrders
      .filter((o) => !matchedNumbers.has(o.orderNumber))
      .map((o) => ({ ...o, status: o.status ?? ('Pending' as OrderStatus) }));

    return [...cachedOrders, ...fallbackPrev];
  } catch {
    return [];
  }
}
