import React, { useEffect, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Clock,
  ExternalLink,
  RotateCcw,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import {
  buildUpiPaymentUrl,
  formatCountdownRemaining,
  getUpiPaymentWindowState,
  isOrderTimerStopped,
  OrderStatus,
  RESTAURANT_UPI_ID,
  StoredOrder,
  TIMER_EXPIRED_MESSAGE,
} from '../utils/adminStore';
import { CartItem } from './MenuCategoryCard';
import {
  FolkLotusEmblem,
  MadhubaniCorner,
  MadhubaniMiniRibbon,
} from './MadhubaniMotifs';

interface OrderHistorySectionProps {
  orders: StoredOrder[];
  onReorder: (items: CartItem[]) => void;
}

const PROGRESS_STEPS: { id: 'placed' | 'ready' | 'completed'; label: string }[] = [
  { id: 'placed', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'completed', label: 'Completed' },
];

function getProgressIndex(status: OrderStatus): number {
  if (status === 'Closed') return 2;
  if (status === 'Out for Delivery' || status === 'Completed') return 1;
  return 0;
}

function getStatusMessage(status: OrderStatus, orderType: StoredOrder['orderType']): string {
  if (status === 'Pending' || status === 'Preparing') {
    return 'Cooking fresh in kitchen';
  }
  if (status === 'Out for Delivery' || status === 'Completed') {
    return orderType === 'Counter Pickup'
      ? 'Ready to Pickup at H Pocket Counter · Timer stopped'
      : 'Order is Ready · Timer stopped';
  }
  if (status === 'Closed') {
    return 'Order Completed · Closed';
  }
  return 'Order cancelled';
}

function StatusIcon({ status }: { status: OrderStatus }) {
  if (status === 'Pending') return <Clock className="w-4 h-4 text-[#8F5108] shrink-0" />;
  if (status === 'Preparing') return <UtensilsCrossed className="w-4 h-4 text-[#1D3E6E] shrink-0" />;
  if (status === 'Out for Delivery') return <Bike className="w-4 h-4 text-[#17594A] shrink-0" />;
  if (status === 'Completed' || status === 'Closed') {
    return <CheckCircle2 className="w-4 h-4 text-[#17594A] shrink-0" />;
  }
  return <XCircle className="w-4 h-4 text-[#B3261E] shrink-0" />;
}

export function OrderHistorySection({ orders, onReorder }: OrderHistorySectionProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const hasActiveTick = orders.some(
    (o) =>
      (!isOrderTimerStopped(o) && typeof o.readyDeadlineAt === 'number') ||
      getUpiPaymentWindowState(o, nowMs).isVisible
  );

  useEffect(() => {
    if (!hasActiveTick) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasActiveTick]);

  return (
    <section
      id="order-history"
      aria-labelledby="order-history-heading"
      className="relative madhubani-glass overflow-hidden"
    >
      <MadhubaniMiniRibbon />

      <div className="relative p-5 sm:p-8">
        <MadhubaniCorner position="top-left" />
        <MadhubaniCorner position="top-right" />
        <MadhubaniCorner position="bottom-left" />
        <MadhubaniCorner position="bottom-right" />

        <div className="pt-2 pb-4 border-b border-[#1E1612]/20 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="inline-block px-4 py-1.5 border border-[#1E1612] bg-[#1D3E6E]/90 backdrop-blur-sm text-[#FFFDF7]">
              <h2 id="order-history-heading" className="font-display text-2xl tracking-wide leading-tight">
                Order History
              </h2>
            </div>
            <p className="text-sm text-[#5A483A] mt-2.5">
              Track live kitchen timers and preparation status, or re-order past dishes.
            </p>
          </div>
          {orders.length > 0 ? (
            <span className="text-xs font-semibold text-[#5A483A] tabular-nums">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'} on this device
            </span>
          ) : null}
        </div>

        {orders.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <FolkLotusEmblem className="w-11 h-11 mx-auto" />
            <p className="font-display text-xl text-[#1E1612]">No orders placed yet</p>
            <p className="text-sm text-[#5A483A] max-w-md mx-auto">
              Once you confirm an order from the Annapurna menu card, your kitchen slip and live preparation timer appear here.
            </p>
            <a
              href="#menu"
              className="inline-block mt-2 px-4 py-2.5 bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-xs font-semibold transition-colors"
            >
              Browse Menu Card
            </a>
          </div>
        ) : (
          <ul className="divide-y divide-[#1E1612]/15">
            {orders.map((order) => {
              const status = order.status ?? 'Pending';
              const timerStopped = isOrderTimerStopped(order);
              const countdown = formatCountdownRemaining(order.readyDeadlineAt, nowMs);
              const upiWindow = getUpiPaymentWindowState(order, nowMs);
              const currentStepIdx = getProgressIndex(status);

              return (
                <li key={order.orderNumber} className="py-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <StatusIcon status={status} />
                      <span className="font-semibold text-sm text-[#1E1612] tabular-nums">
                        #{order.orderNumber}
                      </span>
                      <span className="text-xs text-[#5A483A]">
                        {order.placedDate ? `${order.placedDate} · ` : ''}
                        {order.placedAt} · {order.orderType}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-[#B3261E] tabular-nums">
                        ₹{order.subtotal}
                        {order.hasMrpItems ? ' + MRP' : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => onReorder(order.items)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] border border-[#1E1612]/40 bg-[#FFFDF7]/75 backdrop-blur-sm hover:bg-[#17594A] hover:text-[#FFFDF7] hover:border-[#17594A] text-xs font-semibold text-[#1E1612] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Re-order</span>
                      </button>
                    </div>
                  </div>

                  {/* Items line */}
                  <p className="text-sm text-[#1E1612] leading-relaxed">
                    {(Array.isArray(order.items) ? order.items : [])
                      .map((item) => `${item.quantity} × ${item.name} (${item.portion})`)
                      .join(', ')}
                  </p>

                  {/* Live Queue Countdown Timer */}
                  {!timerStopped && order.readyDeadlineAt ? (
                    countdown.isExpired ? (
                      <div className="bg-[#FFFDF7]/85 border border-[#B3261E] px-3.5 py-2.5">
                        <p className="text-xs sm:text-sm font-bold text-[#B3261E]">
                          {TIMER_EXPIRED_MESSAGE}
                        </p>
                      </div>
                    ) : (
                      <div className="bg-[#FFFDF7]/80 border border-[#1E1612]/25 px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="text-xs text-[#5A483A]">
                          <span className="font-semibold text-[#1E1612]">
                            Estimated Time: {order.estimatedMinutes ?? 10} mins
                          </span>
                          {typeof order.queueAheadCount === 'number' ? (
                            <span>
                              {' '}
                              ·{' '}
                              {order.queueAheadCount === 0
                                ? 'Next in kitchen'
                                : `${order.queueAheadCount} ${order.queueAheadCount === 1 ? 'order' : 'orders'} ahead`}
                            </span>
                          ) : null}
                        </div>
                        <span className="font-display text-lg text-[#B3261E] tabular-nums shrink-0">
                          {countdown.formatted}
                        </span>
                      </div>
                    )
                  ) : null}

                  {/* Pay through UPI option when order is Completed (open for 10 mins) */}
                  {upiWindow.isVisible ? (
                    <div className="bg-[#FFFDF7]/90 border border-[#17594A] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-[#17594A] tabular-nums">
                          Order Completed · Pay via UPI (Closes in {upiWindow.formatted})
                        </p>
                        <p className="text-xs text-[#5A483A] tabular-nums">
                          {order.subtotal > 0 ? `₹${order.subtotal} · ` : ''}
                          UPI ID: {RESTAURANT_UPI_ID} · Note: Order {order.orderNumber}
                        </p>
                      </div>
                      <a
                        href={buildUpiPaymentUrl(order.orderNumber, order.subtotal)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] bg-[#17594A] hover:bg-[#114237] text-[#FFFDF7] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>
                          {order.subtotal > 0 ? `Pay ₹${order.subtotal} via UPI` : 'Pay via UPI'}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </div>
                  ) : null}

                  {/* Frosted Glass Kitchen Progress Strip */}
                  <div className="bg-[#FAF3E3]/70 backdrop-blur-sm border border-[#1E1612]/20 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1E1612]">
                      Status: {getStatusMessage(status, order.orderType)}
                    </span>

                    {status !== 'Cancelled' && status !== 'Closed' ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {PROGRESS_STEPS.map((step, idx) => {
                          const stepLabel =
                            step.id === 'ready' && order.orderType === 'Counter Pickup'
                              ? 'Ready to Pickup'
                              : step.label;
                          const isDoneOrCurrent = currentStepIdx >= idx;
                          const isCurrent = currentStepIdx === idx;
                          return (
                            <React.Fragment key={step.id}>
                              {idx > 0 ? (
                                <span aria-hidden="true" className="text-[#5A483A]/60">
                                  ›
                                </span>
                              ) : null}
                              <span
                                className={
                                  isCurrent
                                    ? 'font-bold text-[#B3261E] underline underline-offset-4'
                                    : isDoneOrCurrent
                                      ? 'font-semibold text-[#17594A]'
                                      : 'text-[#5A483A]/70'
                                }
                              >
                                {stepLabel}
                              </span>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <MadhubaniMiniRibbon />
    </section>
  );
}
