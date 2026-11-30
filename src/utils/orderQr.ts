import { StoredOrder } from './adminStore';

export interface OrderQrPayload {
  app: 'annapurna';
  orderNumber: string;
  customerName: string;
  amount: number;
  hasMrp: boolean;
  orderType: 'Home Delivery' | 'Counter Pickup';
  paymentMode?: 'Cash on Delivery' | 'UPI on Delivery';
}

export function encodeOrderQrPayload(
  order: Pick<
    StoredOrder,
    'orderNumber' | 'customerName' | 'subtotal' | 'hasMrpItems' | 'orderType' | 'paymentMode'
  >
): string {
  const payload: OrderQrPayload = {
    app: 'annapurna',
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    amount: order.subtotal,
    hasMrp: Boolean(order.hasMrpItems),
    orderType: order.orderType,
    paymentMode: order.paymentMode,
  };
  return JSON.stringify(payload);
}

export function parseOrderQrPayload(
  rawText: string,
  knownOrders: StoredOrder[] = []
): OrderQrPayload | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed) as Partial<OrderQrPayload>;
    if (
      parsed &&
      parsed.app === 'annapurna' &&
      typeof parsed.orderNumber === 'string' &&
      typeof parsed.customerName === 'string' &&
      typeof parsed.amount === 'number'
    ) {
      return {
        app: 'annapurna',
        orderNumber: parsed.orderNumber,
        customerName: parsed.customerName,
        amount: parsed.amount,
        hasMrp: Boolean(parsed.hasMrp),
        orderType: parsed.orderType === 'Counter Pickup' ? 'Counter Pickup' : 'Home Delivery',
        paymentMode:
          parsed.paymentMode === 'UPI on Delivery' ? 'UPI on Delivery' : 'Cash on Delivery',
      };
    }
  } catch {
    // Fall back to plain order number matching (e.g. ANP2601)
  }

  const normalizedId = trimmed.replace(/^#/, '').toUpperCase();
  const matched = knownOrders.find((o) => o.orderNumber.toUpperCase() === normalizedId);
  if (matched) {
    return {
      app: 'annapurna',
      orderNumber: matched.orderNumber,
      customerName: matched.customerName,
      amount: matched.subtotal,
      hasMrp: Boolean(matched.hasMrpItems),
      orderType: matched.orderType,
      paymentMode: matched.paymentMode,
    };
  }

  return null;
}
