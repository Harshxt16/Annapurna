import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  CustomerOrderTokenEntry,
  loadShopSettings,
  OrderStatus,
  saveShopSettings,
  ShopSettings,
  StoredOrder,
} from './adminStore';

function mapDocToOrder(data: Record<string, unknown>, id: string): StoredOrder {
  return {
    orderNumber: typeof data.orderNumber === 'string' ? data.orderNumber : id,
    customerName: typeof data.customerName === 'string' ? data.customerName : 'Guest',
    phone: typeof data.phone === 'string' ? data.phone : '',
    address: typeof data.address === 'string' ? data.address : '',
    paymentMode:
      data.paymentMode === 'UPI on Delivery' ? 'UPI on Delivery' : 'Cash on Delivery',
    orderType: data.orderType === 'Counter Pickup' ? 'Counter Pickup' : 'Home Delivery',
    notes: typeof data.notes === 'string' ? data.notes : '',
    items: Array.isArray(data.items) ? (data.items as StoredOrder['items']) : [],
    subtotal: typeof data.subtotal === 'number' ? data.subtotal : 0,
    hasMrpItems: Boolean(data.hasMrpItems),
    placedAt: typeof data.placedAt === 'string' ? data.placedAt : '',
    placedDate: typeof data.placedDate === 'string' ? data.placedDate : undefined,
    estimatedMinutes:
      typeof data.estimatedMinutes === 'number' ? data.estimatedMinutes : undefined,
    readyDeadlineAt:
      typeof data.readyDeadlineAt === 'number' ? data.readyDeadlineAt : undefined,
    queueAheadCount:
      typeof data.queueAheadCount === 'number' ? data.queueAheadCount : undefined,
    status: (typeof data.status === 'string' ? data.status : 'Pending') as OrderStatus,
    completedAt:
      data.status === 'Closed'
        ? typeof data.completedAt === 'number'
          ? data.completedAt
          : typeof (data.updatedAt as { toMillis?: () => number } | undefined)?.toMillis ===
              'function'
            ? (data.updatedAt as { toMillis: () => number }).toMillis()
            : undefined
        : undefined,
  };
}

export async function reserveDailyOrderNumberInFirestore(now: Date = new Date()): Promise<string> {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const dateKey = `${year}-${month}-${day}`;
  const counterRef = doc(db, 'dailyCounters', dateKey);

  try {
    const seq = await runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      if (!snap.exists()) {
        tx.set(counterRef, {
          dateKey,
          lastSeq: 1,
          updatedAt: serverTimestamp(),
        });
        return 1;
      }
      const current = Number(snap.data()?.lastSeq || 0);
      const next = current + 1;
      tx.update(counterRef, {
        lastSeq: next,
        updatedAt: serverTimestamp(),
      });
      return next;
    });
    return `ANP${day}${String(seq).padStart(2, '0')}`;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `dailyCounters/${dateKey}`);
  }
}

export async function submitOrderToServer(
  order: StoredOrder
): Promise<{ order: StoredOrder; accessToken?: string } | null> {
  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { order?: StoredOrder; accessToken?: string };
    if (!data?.order) return null;
    return {
      order: data.order,
      ...(typeof data.accessToken === 'string' ? { accessToken: data.accessToken } : {}),
    };
  } catch {
    return null;
  }
}

export async function createOrderInFirestore(order: StoredOrder, userId: string): Promise<void> {
  const path = `orders/${order.orderNumber}`;
  try {
    const safeItems =
      order.items.length > 0
        ? order.items.slice(0, 40)
        : [
            {
              key: `item-${order.orderNumber}`,
              itemId: 'counter-entry',
              name: 'Counter Order',
              portion: 'Regular' as const,
              unitPrice: order.subtotal,
              quantity: 1,
            },
          ];

    await setDoc(doc(db, 'orders', order.orderNumber), {
      orderNumber: order.orderNumber,
      userId,
      customerName: order.customerName.slice(0, 100),
      phone: order.phone.slice(0, 25),
      address: order.address.slice(0, 300),
      paymentMode: order.paymentMode,
      orderType: order.orderType,
      notes: (order.notes || '').slice(0, 300),
      items: safeItems,
      subtotal: order.subtotal,
      hasMrpItems: Boolean(order.hasMrpItems),
      placedAt: order.placedAt.slice(0, 40),
      placedDate: (order.placedDate || '').slice(0, 40),
      ...(typeof order.estimatedMinutes === 'number' && Number.isFinite(order.estimatedMinutes)
        ? { estimatedMinutes: Math.max(1, Math.min(180, Math.round(order.estimatedMinutes))) }
        : {}),
      ...(typeof order.readyDeadlineAt === 'number' && Number.isFinite(order.readyDeadlineAt)
        ? { readyDeadlineAt: Math.max(0, Math.round(order.readyDeadlineAt)) }
        : {}),
      ...(typeof order.queueAheadCount === 'number' && Number.isFinite(order.queueAheadCount)
        ? { queueAheadCount: Math.max(0, Math.min(500, Math.round(order.queueAheadCount))) }
        : {}),
      status: order.status ?? 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCustomerOrdersFromServer(
  tokens: CustomerOrderTokenEntry[]
): Promise<StoredOrder[] | null> {
  if (tokens.length === 0) return [];
  try {
    const res = await fetch('/api/orders/status-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orders: tokens.slice(0, 30) }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { orders?: StoredOrder[] };
    return Array.isArray(data?.orders) ? data.orders : null;
  } catch {
    return null;
  }
}

export async function fetchAdminOrdersFromServer(authToken: string): Promise<StoredOrder[] | null> {
  try {
    const res = await fetch('/api/admin/orders', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { orders?: StoredOrder[] };
    return Array.isArray(data?.orders) ? data.orders : null;
  } catch {
    return null;
  }
}

export async function updateOrderStatusOnServer(
  authToken: string,
  orderNumber: string,
  status: OrderStatus
): Promise<StoredOrder | null> {
  try {
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { order?: StoredOrder };
    return data?.order ?? null;
  } catch {
    return null;
  }
}

export async function createAdminOrderOnServer(
  authToken: string,
  order: StoredOrder
): Promise<StoredOrder | null> {
  try {
    const res = await fetch('/api/admin/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(order),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { order?: StoredOrder };
    return data?.order ?? null;
  } catch {
    return null;
  }
}

export async function deleteOrderOnServer(
  authToken: string,
  orderNumber: string
): Promise<boolean> {
  try {
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function updateOrderStatusInFirestore(
  orderNumber: string,
  status: OrderStatus
): Promise<void> {
  const path = `orders/${orderNumber}`;
  try {
    await updateDoc(doc(db, 'orders', orderNumber), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderInFirestore(orderNumber: string): Promise<void> {
  const path = `orders/${orderNumber}`;
  try {
    await deleteDoc(doc(db, 'orders', orderNumber));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeAdminOrdersFromFirestore(
  onOrders: (orders: StoredOrder[]) => void,
  onPermissionError?: (err: Error) => void
): () => void {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        mapDocToOrder(d.data() as Record<string, unknown>, d.id)
      );
      onOrders(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        if (onPermissionError && err instanceof Error) {
          onPermissionError(err);
        }
      }
    }
  );
}

export function subscribeCustomerOrdersFromFirestore(
  userId: string,
  onOrders: (orders: StoredOrder[]) => void,
  onPermissionError?: (err: Error) => void
): () => void {
  const path = 'orders';
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          order: mapDocToOrder(d.data() as Record<string, unknown>, d.id),
          createdMillis:
            typeof d.data()?.createdAt?.toMillis === 'function'
              ? d.data().createdAt.toMillis()
              : 0,
        }))
        .sort((a, b) => b.createdMillis - a.createdMillis)
        .map((entry) => entry.order);

      onOrders(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        if (onPermissionError && err instanceof Error) {
          onPermissionError(err);
        }
      }
    }
  );
}

export async function saveSettingsToServerAndCloud(
  authToken: string | null,
  settings: ShopSettings,
  isCloudAdmin: boolean
): Promise<void> {
  saveShopSettings(settings);
  if (authToken) {
    try {
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(settings),
      });
    } catch {
      // Fallback saved locally
    }
  }

  if (isCloudAdmin && auth.currentUser) {
    try {
      await setDoc(doc(db, 'settings', 'store'), {
        acceptingOrders: settings.acceptingOrders,
        freeHomeDelivery: settings.freeHomeDelivery,
        kitchenNotice: settings.kitchenNotice.slice(0, 200),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/store');
    }
  }
}

export async function fetchSettingsFromServer(): Promise<ShopSettings | null> {
  try {
    const res = await fetch('/api/settings');
    if (!res.ok) return null;
    const data = (await res.json()) as { settings?: ShopSettings };
    if (data?.settings) {
      saveShopSettings(data.settings);
      return data.settings;
    }
    return null;
  } catch {
    return null;
  }
}

export function subscribeSettingsFromFirestore(
  onSettings: (settings: ShopSettings) => void,
  onPermissionError?: (err: Error) => void
): () => void {
  return onSnapshot(
    doc(db, 'settings', 'store'),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      const next: ShopSettings = {
        acceptingOrders:
          typeof data.acceptingOrders === 'boolean'
            ? data.acceptingOrders
            : loadShopSettings().acceptingOrders,
        freeHomeDelivery:
          typeof data.freeHomeDelivery === 'boolean'
            ? data.freeHomeDelivery
            : loadShopSettings().freeHomeDelivery,
        kitchenNotice: typeof data.kitchenNotice === 'string' ? data.kitchenNotice : '',
      };
      saveShopSettings(next);
      onSettings(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'settings/store');
      } catch (err) {
        if (onPermissionError && err instanceof Error) {
          onPermissionError(err);
        }
      }
    }
  );
}

export function subscribeServerSyncStream(onSync: () => void): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }
  const es = new EventSource('/api/orders/stream');
  const handler = () => onSync();
  const handleError = () => {
    if (es.readyState === EventSource.CLOSED) {
      es.close();
    }
  };
  es.addEventListener('sync', handler);
  es.addEventListener('error', handleError);
  return () => {
    es.removeEventListener('sync', handler);
    es.removeEventListener('error', handleError);
    es.close();
  };
}
