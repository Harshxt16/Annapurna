import React, { useEffect, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Clock,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  buildUpiPaymentUrl,
  formatCountdownRemaining,
  getUpiPaymentWindowState,
  isOrderTimerStopped,
  OrderStatus,
  StoredOrder,
  TIMER_EXPIRED_MESSAGE,
} from '../utils/adminStore';
import { FolkLotusEmblem, MadhubaniMiniRibbon } from './MadhubaniMotifs';

interface BottomOrderNotificationProps {
  latestOrder: StoredOrder | null;
  isDismissed: boolean;
  onDismiss: () => void;
  cartCount: number;
  cartSubtotal: number;
  onOpenBag: () => void;
  onPlayAlert?: () => void;
}

function getBannerText(order: StoredOrder, nowMs: number): string {
  const status: OrderStatus = order.status ?? 'Pending';
  if (status === 'Pending' || status === 'Preparing') {
    if (order.readyDeadlineAt) {
      const countdown = formatCountdownRemaining(order.readyDeadlineAt, nowMs);
      if (countdown.isExpired) {
        return `#${order.orderNumber} · ${TIMER_EXPIRED_MESSAGE}`;
      }
      return `#${order.orderNumber} · Preparing · ${countdown.formatted} left`;
    }
    return `#${order.orderNumber} · Order sent to kitchen`;
  }
  if (status === 'Out for Delivery' || status === 'Completed') {
    return order.orderType === 'Counter Pickup'
      ? `#${order.orderNumber} · Ready to Pickup at H Pocket counter`
      : `#${order.orderNumber} · Ready for delivery`;
  }
  if (status === 'Closed') {
    return `#${order.orderNumber} · Order completed`;
  }
  return `#${order.orderNumber} · Order cancelled`;
}

function BannerIcon({ status, orderType }: { status: OrderStatus; orderType: StoredOrder['orderType'] }) {
  if (status === 'Pending' || status === 'Preparing') {
    return <Clock className="w-4 h-4 text-[#8F5108] shrink-0" />;
  }
  if (status === 'Out for Delivery') {
    return orderType === 'Counter Pickup' ? (
      <CheckCircle2 className="w-4 h-4 text-[#17594A] shrink-0" />
    ) : (
      <Bike className="w-4 h-4 text-[#17594A] shrink-0" />
    );
  }
  if (status === 'Completed' || status === 'Closed') {
    return <CheckCircle2 className="w-4 h-4 text-[#17594A] shrink-0" />;
  }
  return <XCircle className="w-4 h-4 text-[#B3261E] shrink-0" />;
}

export function BottomOrderNotification({
  latestOrder,
  isDismissed,
  onDismiss,
  cartCount,
  cartSubtotal,
  onOpenBag,
  onPlayAlert,
}: BottomOrderNotificationProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const shouldTick = Boolean(
    latestOrder &&
      !isDismissed &&
      ((!isOrderTimerStopped(latestOrder) && typeof latestOrder.readyDeadlineAt === 'number') ||
        getUpiPaymentWindowState(latestOrder, nowMs).isVisible)
  );

  useEffect(() => {
    if (!shouldTick) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [shouldTick]);

  const showOrderBanner = Boolean(latestOrder && !isDismissed);

  if (!showOrderBanner && cartCount === 0) {
    return null;
  }

  // If no order notification is visible, show compact Madhubani glass bag bar on mobile
  if (!showOrderBanner) {
    return (
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 madhubani-glass-bar text-[#1E1612] no-print">
        <MadhubaniMiniRibbon />
        <div className="px-4 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold tabular-nums">
            <FolkLotusEmblem className="w-6 h-6 shrink-0" />
            <span>
              {cartCount} {cartCount === 1 ? 'dish' : 'dishes'} · ₹{cartSubtotal}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenBag}
            className="px-4 py-1.5 bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Order Bag
          </button>
        </div>
      </div>
    );
  }

  const order = latestOrder!;
  const status: OrderStatus = order.status ?? 'Pending';
  const countdown = formatCountdownRemaining(order.readyDeadlineAt, nowMs);
  const timerStopped = isOrderTimerStopped(order);
  const isExpired = !timerStopped && Boolean(order.readyDeadlineAt) && countdown.isExpired;
  const upiWindow = getUpiPaymentWindowState(order, nowMs);

  const statusAccentClass = isExpired
    ? 'text-[#B3261E]'
    : status === 'Out for Delivery' || status === 'Completed' || status === 'Closed'
      ? 'text-[#17594A]'
      : status === 'Cancelled'
        ? 'text-[#B3261E]'
        : 'text-[#8F5108]';

  const isReadyOrCompleted =
    status === 'Completed' || status === 'Out for Delivery';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-0 inset-x-0 z-40 madhubani-glass-bar text-[#1E1612] no-print"
    >
      <MadhubaniMiniRibbon />
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
        <a
          href="#order-history"
          className="flex items-center gap-2.5 min-w-0 flex-1 hover:underline underline-offset-4"
        >
          <FolkLotusEmblem className="w-6 h-6 shrink-0 hidden sm:block" />
          <BannerIcon status={status} orderType={order.orderType} />
          <span className={`text-xs sm:text-sm font-semibold truncate tabular-nums ${statusAccentClass}`}>
            {getBannerText(order, nowMs)}
          </span>
        </a>

        <div className="flex items-center gap-2 shrink-0">
          {upiWindow.isVisible ? (
            <a
              href={buildUpiPaymentUrl(order.orderNumber, order.subtotal)}
              className="inline-flex items-center gap-1 px-3 py-1 bg-[#17594A] hover:bg-[#114237] text-[#FFFDF7] text-xs font-semibold tabular-nums whitespace-nowrap shrink-0"
            >
              <span>
                {order.subtotal > 0
                  ? `Pay ₹${order.subtotal} UPI (${upiWindow.formatted})`
                  : `Pay UPI (${upiWindow.formatted})`}
              </span>
            </a>
          ) : null}

          {isReadyOrCompleted && onPlayAlert ? (
            <button
              type="button"
              onClick={onPlayAlert}
              aria-label="Play order ready sound"
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#17594A] bg-[#17594A] text-[#FFFDF7] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Sound</span>
            </button>
          ) : null}

          {cartCount > 0 ? (
            <button
              type="button"
              onClick={onOpenBag}
              className="md:hidden px-3 py-1 bg-[#B3261E] text-[#FFFDF7] text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
            >
              Bag ({cartCount})
            </button>
          ) : null}

          <a
            href="#order-history"
            className="hidden sm:inline-block px-3 py-1 border border-[#1E1612]/40 bg-[#FFFDF7]/70 hover:bg-[#1E1612] hover:text-[#FFFDF7] text-xs font-semibold text-[#1E1612] transition-colors whitespace-nowrap shrink-0"
          >
            Order History
          </a>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss order status notification"
            className="p-1 text-[#5A483A] hover:text-[#1E1612] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
