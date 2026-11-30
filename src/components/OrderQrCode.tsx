import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Maximize2, QrCode, X } from 'lucide-react';
import { StoredOrder } from '../utils/adminStore';
import { encodeOrderQrPayload } from '../utils/orderQr';

interface OrderQrCodeProps {
  order: Pick<
    StoredOrder,
    'orderNumber' | 'customerName' | 'subtotal' | 'hasMrpItems' | 'orderType' | 'paymentMode'
  >;
  compact?: boolean;
}

export function OrderQrCode({ order, compact = false }: OrderQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [isEnlarged, setIsEnlarged] = useState(false);

  const payload = encodeOrderQrPayload(order);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 240,
      color: {
        dark: '#1E1612',
        light: '#FFFDF7',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [payload]);

  return (
    <>
      <div
        className={`border border-[#1E1612]/30 bg-[#FFFDF7] ${
          compact ? 'p-3 flex items-center gap-3.5' : 'p-4 flex flex-col sm:flex-row items-center gap-4'
        }`}
      >
        <div className="shrink-0 border border-[#1E1612] bg-[#FFFDF7] p-1">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`Order QR code for ${order.customerName} (#${order.orderNumber}, ₹${order.subtotal})`}
              className={compact ? 'w-20 h-20 block' : 'w-28 h-28 block'}
            />
          ) : (
            <div
              className={`${compact ? 'w-20 h-20' : 'w-28 h-28'} flex items-center justify-center bg-[#FAF3E3] text-[#5A483A]`}
            >
              <QrCode className="w-7 h-7" />
            </div>
          )}
        </div>

        <div className={`min-w-0 flex-1 ${compact ? 'text-left' : 'text-center sm:text-left'} space-y-1`}>
          <p className="text-xs font-semibold text-[#1D3E6E]">
            {order.orderType === 'Counter Pickup' ? 'Counter Pickup & Payment QR' : 'Order Verification QR'}
          </p>
          <p className="text-sm font-semibold text-[#1E1612] truncate">
            {order.customerName}
          </p>
          <p className="text-xs text-[#5A483A] tabular-nums">
            #{order.orderNumber} · Amount: <span className="font-bold text-[#B3261E]">₹{order.subtotal}{order.hasMrpItems ? ' + MRP' : ''}</span>
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setIsEnlarged(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border border-[#1E1612]/35 bg-[#FAF3E3] hover:bg-[#F2E5CA] text-[#1E1612] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3 h-3 shrink-0" />
              <span>Enlarge QR</span>
            </button>
          </div>
        </div>
      </div>

      {isEnlarged ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1612]/65 p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label={`QR Code for Order #${order.orderNumber}`}
        >
          <div className="bg-[#FFFDF7] madhubani-frame w-full max-w-sm p-6 text-center space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E1612]/20 pb-3">
              <div className="text-left">
                <p className="text-xs font-semibold text-[#1D3E6E]">{order.orderType}</p>
                <h3 className="font-display text-xl text-[#1E1612] tabular-nums">
                  Order #{order.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEnlarged(false)}
                aria-label="Close enlarged QR code"
                className="p-2 border border-[#1E1612]/30 bg-[#FAF3E3] hover:bg-[#B3261E] hover:text-[#FFFDF7] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {dataUrl ? (
              <div className="inline-block border-2 border-[#1E1612] bg-[#FFFDF7] p-2">
                <img
                  src={dataUrl}
                  alt={`Enlarged QR code for order #${order.orderNumber}`}
                  className="w-56 h-56 block mx-auto"
                />
              </div>
            ) : null}

            <div className="bg-[#FAF3E3] border border-[#1E1612]/20 p-3 space-y-1">
              <p className="text-sm font-semibold text-[#1E1612]">{order.customerName}</p>
              <p className="text-base font-bold text-[#B3261E] tabular-nums">
                Amount to Pay: ₹{order.subtotal}
                {order.hasMrpItems ? ' + MRP' : ''}
              </p>
              <p className="text-xs text-[#5A483A]">
                Show this QR at the Annapurna counter for scanning
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
