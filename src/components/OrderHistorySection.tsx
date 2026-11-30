import React from 'react';
import {
  Bike,
  CheckCircle2,
  Clock,
  RotateCcw,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import { OrderStatus, StoredOrder } from '../utils/adminStore';
import { CartItem } from './MenuCategoryCard';
import {
  FolkLotusEmblem,
  MadhubaniCorner,
  MadhubaniMiniRibbon,
} from './MadhubaniMotifs';
import { OrderQrCode } from './OrderQrCode';

interface OrderHistorySectionProps {
  orders: StoredOrder[];
  onReorder: (items: CartItem[]) => void;
}

const PROGRESS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'Pending', label: 'Received' },
  { status: 'Preparing', label: 'Preparing' },
  { status: 'Out for Delivery', label: 'Out for Delivery' },
  { status: 'Completed', label: 'Delivered' },
];

function getStatusMessage(status: OrderStatus, orderType: StoredOrder['orderType']): string {
  if (status === 'Pending') return 'Order sent to Annapurna kitchen';
  if (status === 'Preparing') return 'Cooking fresh in kitchen';
  if (status === 'Out for Delivery') {
    return orderType === 'Counter Pickup'
      ? 'Ready to Pickup at H Pocket Counter'
      : 'Out for delivery in Sarita Vihar';
  }
  if (status === 'Completed') {
    return orderType === 'Counter Pickup'
      ? 'Ready to Pickup at H Pocket Counter'
      : 'Delivered';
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
              Track how your current order is progressing or re-order past dishes.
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
              Once you confirm an order from the Annapurna menu card, your kitchen slip and live preparation progress appear here.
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
              const currentStepIdx = PROGRESS_STEPS.findIndex((s) => s.status === status);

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

                  {/* Scannable Order QR (active orders only) */}
                  {status !== 'Closed' && status !== 'Cancelled' ? (
                    <OrderQrCode order={order} compact />
                  ) : null}

                  {/* Frosted Glass Kitchen Progress Strip */}
                  <div className="bg-[#FAF3E3]/70 backdrop-blur-sm border border-[#1E1612]/20 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1E1612]">
                      Status: {getStatusMessage(status, order.orderType)}
                    </span>

                    {status !== 'Cancelled' && status !== 'Closed' ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {(order.orderType === 'Counter Pickup'
                          ? PROGRESS_STEPS.filter((s) => s.status !== 'Completed')
                          : PROGRESS_STEPS
                        ).map((step, idx) => {
                          const stepLabel =
                            step.status === 'Out for Delivery' && order.orderType === 'Counter Pickup'
                              ? 'Ready to Pickup'
                              : step.label;
                          const effectiveIdx =
                            order.orderType === 'Counter Pickup' && status === 'Completed'
                              ? 2
                              : currentStepIdx;
                          const isDoneOrCurrent = effectiveIdx >= idx;
                          const isCurrent = effectiveIdx === idx;
                          return (
                            <React.Fragment key={step.status}>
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
