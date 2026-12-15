import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { CartItem } from './MenuCategoryCard';
import { FolkLotusEmblem } from './MadhubaniMotifs';
import { ZOMATO_DELIVERY_URL } from './ServiceModeGate';
import {
  appendCustomerOrder,
  buildUpiPaymentUrl,
  computeQueueEstimate,
  formatCountdownRemaining,
  generateOrderNumber,
  getUpiPaymentWindowState,
  isOrderTimerStopped,
  loadCustomerOrderHistory,
  ORDERS_UPDATED_EVENT,
  OrderStatus,
  recordCustomerOrderAccess,
  RESTAURANT_UPI_ID,
  ShopSettings,
  StoredOrder,
  TIMER_EXPIRED_MESSAGE,
} from '../utils/adminStore';
import { unlockAudioContext } from '../utils/soundAlert';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  createOrderInFirestore,
  reserveDailyOrderNumberInFirestore,
  submitOrderToServer,
} from '../utils/cloudSync';

const PREVIOUS_ORDERS_STORAGE_KEY = 'annapurna_previous_orders_v1';
const MAX_SAVED_ORDERS = 3;

interface OrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onClearCart: () => void;
  onReorderItems: (items: CartItem[]) => void;
  shopSettings: ShopSettings;
}

interface ConfirmedSlip {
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
}

function sanitizeSlipForStorage(slip: ConfirmedSlip): ConfirmedSlip {
  return {
    ...slip,
    customerName: '',
    phone: '',
    address: '',
    notes: '',
  };
}

function loadPreviousOrders(): ConfirmedSlip[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PREVIOUS_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is ConfirmedSlip =>
          Boolean(entry) &&
          typeof entry.orderNumber === 'string' &&
          Array.isArray(entry.items) &&
          entry.items.length > 0
      )
      .slice(0, MAX_SAVED_ORDERS)
      .map(sanitizeSlipForStorage);
  } catch {
    return [];
  }
}

function savePreviousOrders(orders: ConfirmedSlip[]) {
  if (typeof window === 'undefined') return;
  try {
    const sanitized = orders.slice(0, MAX_SAVED_ORDERS).map(sanitizeSlipForStorage);
    window.localStorage.setItem(
      PREVIOUS_ORDERS_STORAGE_KEY,
      JSON.stringify(sanitized)
    );
  } catch {
    // Ignore storage quota or private-browsing errors silently
  }
}

export function OrderDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onClearCart,
  onReorderItems,
  shopSettings,
}: OrderDrawerProps) {
  const { user } = useFirebase();
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('H Pocket, Sarita Vihar, Delhi');
  const [orderType, setOrderType] = useState<'Home Delivery' | 'Counter Pickup'>('Counter Pickup');
  const [paymentMode, setPaymentMode] = useState<'Cash on Delivery' | 'UPI on Delivery'>('Cash on Delivery');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedSlip, setConfirmedSlip] = useState<ConfirmedSlip | null>(null);
  const [slipLiveStatus, setSlipLiveStatus] = useState<OrderStatus>('Pending');
  const [slipLiveCompletedAt, setSlipLiveCompletedAt] = useState<number | undefined>(undefined);
  const [slipNowMs, setSlipNowMs] = useState<number>(() => Date.now());
  const [previousOrders, setPreviousOrders] = useState<ConfirmedSlip[]>(() => loadPreviousOrders());
  const scrollBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!confirmedSlip) {
      setSlipLiveStatus('Pending');
      setSlipLiveCompletedAt(undefined);
      return;
    }
    const syncSlipStatus = () => {
      const history = loadCustomerOrderHistory();
      const matched = history.find((o) => o.orderNumber === confirmedSlip.orderNumber);
      if (matched) {
        if (matched.status === 'Cancelled') {
          setConfirmedSlip(null);
          onClose();
          return;
        }
        setSlipLiveStatus(matched.status ?? 'Pending');
        setSlipLiveCompletedAt(matched.completedAt);
      }
    };
    syncSlipStatus();
    window.addEventListener('storage', syncSlipStatus);
    window.addEventListener(ORDERS_UPDATED_EVENT, syncSlipStatus);
    return () => {
      window.removeEventListener('storage', syncSlipStatus);
      window.removeEventListener(ORDERS_UPDATED_EVENT, syncSlipStatus);
    };
  }, [confirmedSlip, onClose]);

  const slipUpiWindow = getUpiPaymentWindowState(
    { status: slipLiveStatus, completedAt: slipLiveCompletedAt },
    slipNowMs
  );
  const shouldTickSlip = Boolean(
    confirmedSlip && (!isOrderTimerStopped({ status: slipLiveStatus }) || slipUpiWindow.isVisible)
  );

  useEffect(() => {
    if (!shouldTickSlip) return;
    setSlipNowMs(Date.now());
    const id = window.setInterval(() => setSlipNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [shouldTickSlip]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => {
    if (item.unitPrice === null) return sum;
    return sum + item.unitPrice * item.quantity;
  }, 0);

  const hasMrpItems = items.some((item) => item.unitPrice === null);

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError('');
    unlockAudioContext();

    if (!shopSettings.acceptingOrders) {
      setFormError('Kitchen is currently paused for new online orders. Please check back shortly.');
      return;
    }

    if (!customerName.trim()) {
      setFormError('Please enter your name for the kitchen slip.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setFormError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (orderType === 'Home Delivery' && !address.trim()) {
      setFormError('Please enter your pocket / flat address in Sarita Vihar.');
      return;
    }

    setIsSubmitting(true);
    try {
      const now = new Date();
      const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
      const localEstimate = computeQueueEstimate(loadCustomerOrderHistory(), now.getTime(), totalUnits);
      const draftOrder: StoredOrder = {
        orderNumber: generateOrderNumber(now),
        customerName: customerName.trim(),
        phone: phone.trim(),
        address:
          orderType === 'Counter Pickup'
            ? 'Counter Pickup — H Pocket, Sarita Vihar'
            : address.trim(),
        paymentMode,
        orderType,
        notes: notes.trim(),
        items: items.map((item) => ({ ...item })),
        subtotal,
        hasMrpItems,
        placedAt: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        placedDate: now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        estimatedMinutes: localEstimate.estimatedMinutes,
        readyDeadlineAt: localEstimate.readyDeadlineAt,
        queueAheadCount: localEstimate.queueAheadCount,
        status: 'Pending',
      };

      let finalOrder = draftOrder;
      let orderAccessToken: string | undefined;
      const serverResponse = await submitOrderToServer(draftOrder);
      if (serverResponse) {
        finalOrder = {
          ...serverResponse.order,
          customerName: draftOrder.customerName,
          phone: draftOrder.phone,
          address: draftOrder.address,
          notes: draftOrder.notes,
        };
        orderAccessToken = serverResponse.accessToken;
      } else if (user?.emailVerified) {
        try {
          const cloudOrderNum = await reserveDailyOrderNumberInFirestore(now);
          finalOrder = { ...draftOrder, orderNumber: cloudOrderNum };
        } catch {
          // Keep local sequence if Firestore counter is unreachable
        }
      }

      if (user?.emailVerified) {
        try {
          await createOrderInFirestore(finalOrder, user.uid);
        } catch {
          // Order already recorded on server/local cache
        }
      }

      const slip: ConfirmedSlip = {
        orderNumber: finalOrder.orderNumber,
        customerName: finalOrder.customerName,
        phone: finalOrder.phone,
        address: finalOrder.address,
        paymentMode: finalOrder.paymentMode,
        orderType: finalOrder.orderType,
        notes: finalOrder.notes,
        items: finalOrder.items,
        subtotal: finalOrder.subtotal,
        hasMrpItems: finalOrder.hasMrpItems,
        placedAt: finalOrder.placedAt,
        placedDate: finalOrder.placedDate,
        estimatedMinutes: finalOrder.estimatedMinutes ?? localEstimate.estimatedMinutes,
        readyDeadlineAt: finalOrder.readyDeadlineAt ?? localEstimate.readyDeadlineAt,
        queueAheadCount: finalOrder.queueAheadCount ?? localEstimate.queueAheadCount,
      };

      const updatedHistory = [sanitizeSlipForStorage(slip), ...previousOrders].slice(0, MAX_SAVED_ORDERS);
      setPreviousOrders(updatedHistory);
      savePreviousOrders(updatedHistory);
      appendCustomerOrder({ ...finalOrder, status: finalOrder.status ?? 'Pending' });
      recordCustomerOrderAccess(slip.orderNumber, orderAccessToken);
      setConfirmedSlip(slip);
      onClearCart();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewOrder = () => {
    setConfirmedSlip(null);
    setNotes('');
    onClose();
  };

  const handleReorder = (pastOrder: ConfirmedSlip) => {
    onReorderItems(pastOrder.items);
    setOrderType(pastOrder.orderType);
    setPaymentMode(pastOrder.paymentMode);
    setConfirmedSlip(null);
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearHistory = () => {
    setPreviousOrders([]);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(PREVIOUS_ORDERS_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1E1612]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Your Annapurna Order Bag"
    >
      <div className="relative w-full max-w-md bg-[#FAF3E3] h-full flex flex-col border-l-2 border-[#1E1612] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#FFFDF7] border-b border-[#1E1612]/25">
          <div>
            <h2 className="font-display text-2xl text-[#1E1612]">
              {confirmedSlip ? 'Kitchen Order Slip' : 'Your Order Bag'}
            </h2>
            <p className="text-xs text-[#5A483A]">
              अnnapurna Restaurant · Ravi Chaap Corner
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order bag"
            className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center border border-[#1E1612]/30 bg-[#FAF3E3] hover:bg-[#B3261E] hover:text-[#FFFDF7] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div ref={scrollBodyRef} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {confirmedSlip ? (
            <div className="bg-[#FFFDF7] madhubani-frame p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-[#1E1612]/20 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-[#17594A] font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Order #{confirmedSlip.orderNumber} Confirmed</span>
                  </div>
                  <p className="text-xs text-[#5A483A] mt-1">
                    Placed at {confirmedSlip.placedAt} ·{' '}
                    {slipLiveStatus === 'Closed'
                      ? 'Order completed'
                      : isOrderTimerStopped({ status: slipLiveStatus })
                        ? confirmedSlip.orderType === 'Counter Pickup'
                          ? 'Ready at counter'
                          : 'Ready for delivery'
                        : 'Preparing fresh in kitchen'}
                  </p>
                </div>
                <FolkLotusEmblem className="w-10 h-10 shrink-0" />
              </div>

              {(() => {
                const timerStopped = isOrderTimerStopped({ status: slipLiveStatus });
                const countdown = formatCountdownRemaining(confirmedSlip.readyDeadlineAt, slipNowMs);
                if (slipLiveStatus === 'Closed') {
                  return (
                    <div className="bg-[#FAF3E3] border border-[#17594A] px-3.5 py-2.5">
                      <p className="text-xs font-bold text-[#17594A]">
                        Order Completed · Closed
                      </p>
                    </div>
                  );
                }
                if (timerStopped) {
                  return (
                    <div className="bg-[#FAF3E3] border border-[#17594A]/40 px-3.5 py-2.5">
                      <p className="text-xs font-bold text-[#17594A]">
                        {confirmedSlip.orderType === 'Counter Pickup'
                          ? 'Ready to Pickup at H Pocket Counter · Timer stopped'
                          : 'Order is Ready · Timer stopped'}
                      </p>
                    </div>
                  );
                }
                if (countdown.isExpired) {
                  return (
                    <div className="bg-[#FAF3E3] border border-[#B3261E] px-3.5 py-2.5">
                      <p className="text-xs font-bold text-[#B3261E]">{TIMER_EXPIRED_MESSAGE}</p>
                    </div>
                  );
                }
                if (confirmedSlip.readyDeadlineAt) {
                  const ahead = confirmedSlip.queueAheadCount ?? 0;
                  return (
                    <div className="bg-[#FAF3E3] border border-[#1E1612]/25 px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <div className="text-xs text-[#5A483A]">
                        <p className="font-semibold text-[#1E1612]">
                          Estimated Prep: {confirmedSlip.estimatedMinutes ?? 10} mins
                        </p>
                        <p>
                          {ahead === 0
                            ? 'Next up in kitchen'
                            : `${ahead} ${ahead === 1 ? 'order' : 'orders'} ahead in queue`}
                        </p>
                      </div>
                      <span className="font-display text-xl text-[#B3261E] tabular-nums shrink-0">
                        {countdown.formatted}
                      </span>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="space-y-1.5 text-sm">
                <p>
                  <span className="text-[#5A483A]">Guest:</span>{' '}
                  <span className="font-semibold text-[#1E1612]">{confirmedSlip.customerName}</span>
                </p>
                <p>
                  <span className="text-[#5A483A]">Phone:</span>{' '}
                  <span className="font-semibold tabular-nums text-[#1E1612]">{confirmedSlip.phone}</span>
                </p>
                <p>
                  <span className="text-[#5A483A]">Service:</span>{' '}
                  <span className="font-semibold text-[#1E1612]">{confirmedSlip.orderType}</span>
                </p>
                <p>
                  <span className="text-[#5A483A]">Address:</span>{' '}
                  <span className="text-[#1E1612]">{confirmedSlip.address}</span>
                </p>
                <p>
                  <span className="text-[#5A483A]">Payment:</span>{' '}
                  <span className="font-semibold text-[#1E1612]">{confirmedSlip.paymentMode}</span>
                </p>
              </div>

              <div className="border-t border-b border-[#1E1612]/20 py-3 space-y-2">
                {confirmedSlip.items.map((item) => (
                  <div key={item.key} className="flex items-center justify-between text-sm gap-2">
                    <span className="text-[#1E1612]">
                      {item.quantity} × {item.name}{' '}
                      <span className="text-xs text-[#5A483A]">({item.portion})</span>
                    </span>
                    <span className="font-semibold tabular-nums text-[#1E1612] shrink-0">
                      {item.unitPrice !== null
                        ? `₹${item.unitPrice * item.quantity}`
                        : item.priceNote || 'On MRP'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-base font-bold text-[#1E1612]">
                <span>Total Payable</span>
                <span className="tabular-nums text-[#B3261E]">
                  ₹{confirmedSlip.subtotal}
                  {confirmedSlip.hasMrpItems ? ' + MRP' : ''}
                </span>
              </div>
              <p className="text-xs text-[#17594A] font-medium">
                Delivery Charge: Free (Sarita Vihar Local Delivery)
              </p>

              {confirmedSlip.notes ? (
                <p className="text-xs text-[#5A483A] bg-[#FAF3E3] p-2.5 border border-[#1E1612]/15">
                  Kitchen Note: {confirmedSlip.notes}
                </p>
              ) : null}

              {slipUpiWindow.isVisible ? (
                <div className="bg-[#FAF3E3] border border-[#17594A] p-3.5 space-y-2.5">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-[#17594A] tabular-nums">
                      Pay via UPI ({RESTAURANT_UPI_ID}) · Closes in {slipUpiWindow.formatted}
                    </p>
                    <p className="text-xs text-[#5A483A] tabular-nums">
                      Amount: ₹{confirmedSlip.subtotal} · Message: Order {confirmedSlip.orderNumber}
                    </p>
                  </div>
                  <a
                    href={buildUpiPaymentUrl(confirmedSlip.orderNumber, confirmedSlip.subtotal)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#17594A] hover:bg-[#114237] text-[#FFFDF7] text-sm font-semibold transition-colors"
                  >
                    <span>
                      {confirmedSlip.subtotal > 0
                        ? `Pay ₹${confirmedSlip.subtotal} via UPI`
                        : 'Pay via UPI'}
                    </span>
                    <ExternalLink className="w-4 h-4 shrink-0" />
                  </a>
                </div>
              ) : null}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#1E1612] bg-[#FAF3E3] hover:bg-[#F2E5CA] text-sm font-semibold text-[#1E1612] cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Slip
                </button>
                <button
                  type="button"
                  onClick={handleNewOrder}
                  className="flex-1 px-4 py-2.5 bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-sm font-semibold cursor-pointer"
                >
                  Back to Menu
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="bg-[#FFFDF7] madhubani-sheet p-8 text-center">
              <FolkLotusEmblem className="w-12 h-12 mx-auto mb-3" />
              <p className="font-display text-xl text-[#1E1612]">Your plate is empty</p>
              <p className="text-sm text-[#5A483A] mt-2 leading-relaxed">
                Select Half or Full portions directly from the Annapurna menu card to build your order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-5 py-2.5 bg-[#B3261E] text-[#FFFDF7] text-sm font-semibold hover:bg-[#931E17] transition-colors cursor-pointer"
              >
                Browse Dishes
              </button>
            </div>
          ) : (
            <>
              {/* Itemized List */}
              <div className="bg-[#FFFDF7] madhubani-sheet p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#1E1612]/15 pb-2">
                  <span className="text-xs font-semibold text-[#5A483A]">
                    Selected Dishes ({items.reduce((s, i) => s + i.quantity, 0)})
                  </span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#B3261E] hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear All
                  </button>
                </div>

                <ul className="divide-y divide-[#1E1612]/12">
                  {items.map((item) => (
                    <li key={item.key} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1E1612] truncate">{item.name}</p>
                        <p className="text-xs text-[#5A483A]">
                          {item.portion} ·{' '}
                          {item.unitPrice !== null ? `₹${item.unitPrice} each` : item.priceNote || 'On MRP'}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="inline-flex items-center border border-[#1E1612]/40 bg-[#FAF3E3]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="p-1.5 hover:bg-[#F2E5CA] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-semibold tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="p-1.5 hover:bg-[#F2E5CA] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="w-16 text-right text-sm font-semibold tabular-nums text-[#1E1612]">
                          {item.unitPrice !== null
                            ? `₹${item.unitPrice * item.quantity}`
                            : 'MRP'}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-[#1E1612]/20 pt-3 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#17594A] font-medium">
                    <span>Home Delivery (Sarita Vihar)</span>
                    <span>{shopSettings.freeHomeDelivery ? 'FREE' : 'At Counter Rate'}</span>
                  </div>
                  <div className="flex items-center justify-between text-base font-bold text-[#1E1612]">
                    <span>Order Subtotal</span>
                    <span className="tabular-nums text-[#B3261E]">
                      ₹{subtotal}
                      {hasMrpItems ? ' + MRP' : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* Delivery / Pickup Verification Form */}
              <form onSubmit={handleConfirmOrder} className="bg-[#FFFDF7] madhubani-sheet p-5 space-y-4">
                <h3 className="font-display text-lg text-[#1E1612] border-b border-[#1E1612]/15 pb-2">
                  Dine-In / Takeaway Details
                </h3>

                {/* Service Type Choice */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderType('Counter Pickup')}
                    className="py-2 px-3 text-xs font-semibold border bg-[#1D3E6E] text-[#FFFDF7] border-[#1D3E6E] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Dine-In / Takeaway
                  </button>
                  <a
                    href={ZOMATO_DELIVERY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 text-xs font-semibold border bg-[#FAF3E3] text-[#1E1612] border-[#1E1612]/30 hover:bg-[#F2E5CA] text-center transition-colors whitespace-nowrap"
                  >
                    Home Delivery (Zomato)
                  </a>
                </div>

                <div>
                  <label htmlFor="guest-name" className="block text-xs font-semibold text-[#1E1612] mb-1">
                    Full Name
                  </label>
                  <input
                    id="guest-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/35 text-[#1E1612] focus:outline-none focus:border-[#B3261E]"
                  />
                </div>

                <div>
                  <label htmlFor="guest-phone" className="block text-xs font-semibold text-[#1E1612] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="guest-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/35 text-[#1E1612] tabular-nums focus:outline-none focus:border-[#B3261E]"
                  />
                </div>

                {orderType === 'Home Delivery' ? (
                  <div>
                    <label htmlFor="guest-address" className="block text-xs font-semibold text-[#1E1612] mb-1">
                      Sarita Vihar Flat / Pocket Address
                    </label>
                    <textarea
                      id="guest-address"
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Flat No., Pocket, Sarita Vihar, Delhi"
                      className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/35 text-[#1E1612] focus:outline-none focus:border-[#B3261E]"
                    />
                  </div>
                ) : null}

                <div>
                  <span className="block text-xs font-semibold text-[#1E1612] mb-1.5">
                    Payment Method
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Cash on Delivery', 'UPI on Delivery'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPaymentMode(mode)}
                        className={`py-2 px-3 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          paymentMode === mode
                            ? 'bg-[#17594A] text-[#FFFDF7] border-[#17594A]'
                            : 'bg-[#FAF3E3] text-[#1E1612] border-[#1E1612]/30 hover:bg-[#F2E5CA]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="guest-notes" className="block text-xs font-semibold text-[#1E1612] mb-1">
                    Cooking Request (Optional)
                  </label>
                  <input
                    id="guest-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Less spicy, extra mint chutney, dry/gravy preference"
                    className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/35 text-[#1E1612] focus:outline-none focus:border-[#B3261E]"
                  />
                </div>

                {formError ? (
                  <p role="alert" className="text-xs font-semibold text-[#B3261E]">
                    {formError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 bg-[#B3261E] hover:bg-[#931E17] disabled:opacity-60 text-[#FFFDF7] font-semibold text-sm transition-colors cursor-pointer"
                >
                  {isSubmitting
                    ? 'Sending Order to Kitchen...'
                    : `Confirm Kitchen Order — ₹${subtotal}${hasMrpItems ? ' + MRP' : ''}`}
                </button>
              </form>
            </>
          )}

          {/* Previous Orders (Last 3 saved in localStorage) */}
          {!confirmedSlip && previousOrders.length > 0 ? (
            <section
              aria-label="Previous Orders"
              className="bg-[#FFFDF7] madhubani-sheet p-5 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#1E1612]/15 pb-2">
                <div>
                  <h3 className="font-display text-lg text-[#1E1612]">
                    Previous Orders
                  </h3>
                  <p className="text-xs text-[#5A483A]">
                    Last {previousOrders.length} {previousOrders.length === 1 ? 'order' : 'orders'} saved on this device
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="text-xs font-medium text-[#5A483A] hover:text-[#B3261E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Clear History
                </button>
              </div>

              <ul className="divide-y divide-[#1E1612]/15">
                {previousOrders.map((pastOrder) => (
                  <li key={pastOrder.orderNumber} className="py-3 space-y-2 first:pt-1 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1E1612] tabular-nums">
                        #{pastOrder.orderNumber}
                      </span>
                      <span className="text-xs text-[#5A483A] truncate">
                        {pastOrder.placedDate ? `${pastOrder.placedDate} · ` : ''}
                        {pastOrder.placedAt} · {pastOrder.orderType}
                      </span>
                    </div>

                    <p className="text-xs text-[#5A483A] leading-relaxed">
                      {pastOrder.items
                        .map((item) => `${item.quantity} × ${item.name} (${item.portion})`)
                        .join(', ')}
                    </p>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-sm font-bold tabular-nums text-[#B3261E]">
                        ₹{pastOrder.subtotal}
                        {pastOrder.hasMrpItems ? ' + MRP' : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReorder(pastOrder)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] border border-[#1E1612] bg-[#FAF3E3] hover:bg-[#17594A] hover:text-[#FFFDF7] hover:border-[#17594A] text-xs font-semibold text-[#1E1612] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Re-order
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
