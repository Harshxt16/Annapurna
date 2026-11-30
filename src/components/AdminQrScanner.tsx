import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, CheckCircle2, QrCode, RotateCcw, Upload } from 'lucide-react';
import { getOrderStatusLabel, OrderStatus, StoredOrder } from '../utils/adminStore';
import { OrderQrPayload, parseOrderQrPayload } from '../utils/orderQr';
import { playScanSuccessTone } from '../utils/soundAlert';

interface AdminQrScannerProps {
  orders: StoredOrder[];
  onCompleteScannedOrder: (scanned: OrderQrPayload) => void;
  autoStartCamera?: boolean;
}

export function AdminQrScanner({
  orders,
  onCompleteScannedOrder,
  autoStartCamera = false,
}: AdminQrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const [scannedOrder, setScannedOrder] = useState<OrderQrPayload | null>(null);
  const [manualInput, setManualInput] = useState('');

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    if (autoStartCamera) {
      void handleStartCamera();
    }
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartCamera]);

  const handleDecodedString = (rawText: string): boolean => {
    const parsed = parseOrderQrPayload(rawText, orders);
    if (!parsed) {
      setScannerError('QR code scanned, but it is not a valid Annapurna order slip.');
      return false;
    }
    setScannerError('');
    setScannedOrder(parsed);
    playScanSuccessTone();
    stopCamera();
    return true;
  };

  const scanVideoFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0 && video.videoHeight > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code && code.data) {
          const matched = handleDecodedString(code.data);
          if (matched) return;
        }
      }
    }

    rafRef.current = requestAnimationFrame(scanVideoFrame);
  };

  const handleStartCamera = async () => {
    setScannerError('');
    setScannedOrder(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setScannerError('Camera scanning is unavailable in this browser. Upload a QR screenshot instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current
            .play()
            .then(() => {
              rafRef.current = requestAnimationFrame(scanVideoFrame);
            })
            .catch(() => {
              setScannerError('Could not start camera preview. Try uploading a QR image instead.');
              stopCamera();
            });
        }
      });
    } catch {
      setScannerError('Camera permission denied or no camera detected. You can upload a QR image below.');
      stopCamera();
    }
  };

  const handleUploadQrImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScannerError('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          setScannerError('Unable to read image pixels.');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (!code || !code.data) {
          setScannerError('No QR code detected in that image. Ensure the QR is clear and centered.');
          return;
        }
        handleDecodedString(code.data);
      };
      img.onerror = () => {
        setScannerError('Could not open the selected image.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleManualLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleDecodedString(manualInput);
  };

  const matchedQueueOrder = scannedOrder
    ? orders.find((o) => o.orderNumber.toUpperCase() === scannedOrder.orderNumber.toUpperCase())
    : undefined;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E1612]/15 pb-3">
          <div>
            <h2 className="font-display text-2xl text-[#1E1612]">Order QR Scanner</h2>
            <p className="text-xs sm:text-sm text-[#5A483A] mt-0.5">
              Scan a customer&apos;s order QR to verify the order name and amount to be paid.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isCameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] border border-[#B3261E] bg-[#FAF3E3] text-[#B3261E] text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <CameraOff className="w-4 h-4 shrink-0" />
                <span>Stop Camera</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartCamera}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Start Camera Scanner</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] border border-[#1E1612]/40 bg-[#FAF3E3] hover:bg-[#F2E5CA] text-[#1E1612] text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>Scan QR Image</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadQrImage}
              className="hidden"
              aria-label="Upload QR code image"
            />
          </div>
        </div>

        {/* Camera Viewfinder */}
        {isCameraActive ? (
          <div className="relative max-w-md mx-auto border-2 border-[#1E1612] bg-[#1E1612] overflow-hidden">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full aspect-square object-cover block"
            />
            <div className="pointer-events-none absolute inset-8 border-2 border-[#C97A12]" />
            <p className="bg-[#1E1612] text-[#FFFDF7] text-xs font-medium text-center py-2 px-3">
              Point camera at the customer&apos;s Annapurna Order QR
            </p>
          </div>
        ) : null}

        <canvas ref={canvasRef} className="hidden" />

        {scannerError ? (
          <p role="alert" className="text-xs font-semibold text-[#B3261E] bg-[#FAF3E3] border border-[#B3261E]/35 p-3">
            {scannerError}
          </p>
        ) : null}

        {/* Scanned Order Result Card */}
        {scannedOrder ? (
          <div className="bg-[#FAF3E3] madhubani-frame p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E1612]/20 pb-3">
              <div className="flex items-center gap-2 text-[#17594A]">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span className="text-sm font-semibold">
                  Order Verified — #{scannedOrder.orderNumber}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setScannedOrder(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1E1612]/35 bg-[#FFFDF7] hover:bg-[#F2E5CA] text-xs font-semibold text-[#1E1612] cursor-pointer self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Scan Next Order</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-4">
                <p className="text-xs font-semibold text-[#5A483A]">Order Name</p>
                <p className="font-display text-2xl text-[#1E1612] mt-1">
                  {scannedOrder.customerName}
                </p>
                <p className="text-xs text-[#5A483A] mt-1">
                  {scannedOrder.orderType} · {scannedOrder.paymentMode || 'Cash on Delivery'}
                </p>
              </div>

              <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-4">
                <p className="text-xs font-semibold text-[#5A483A]">Amount to be Paid</p>
                <p className="font-display text-3xl text-[#B3261E] tabular-nums mt-1">
                  ₹{scannedOrder.amount}
                  {scannedOrder.hasMrp ? ' + MRP' : ''}
                </p>
                <p className="text-xs text-[#17594A] font-medium mt-1">
                  {scannedOrder.paymentMode === 'UPI on Delivery'
                    ? 'Collect via UPI at handoff'
                    : 'Collect Cash / UPI at handoff'}
                </p>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#1E1612]">
                  Status:{' '}
                  <span className={matchedQueueOrder?.status === 'Closed' ? 'text-[#17594A]' : 'text-[#1D3E6E]'}>
                    {matchedQueueOrder
                      ? getOrderStatusLabel(
                          matchedQueueOrder.status ?? 'Pending',
                          matchedQueueOrder.orderType
                        )
                      : 'Open'}
                  </span>
                </span>

                {matchedQueueOrder?.status === 'Closed' ? (
                  <span className="text-xs font-semibold text-[#17594A]">
                    Order Completed &amp; Closed
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCompleteScannedOrder(scannedOrder)}
                    className="px-4 py-2 min-h-[38px] bg-[#17594A] hover:bg-[#114539] text-[#FFFDF7] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Order Completed
                  </button>
                )}
              </div>

              {matchedQueueOrder ? (
                <p className="text-xs text-[#5A483A] leading-relaxed">
                  Dishes:{' '}
                  {matchedQueueOrder.items
                    .map((i) => `${i.quantity} × ${i.name} (${i.portion})`)
                    .join(', ')}
                </p>
              ) : null}
            </div>
          </div>
        ) : !isCameraActive ? (
          <div className="bg-[#FAF3E3] border border-[#1E1612]/20 p-6 text-center space-y-2">
            <QrCode className="w-10 h-10 mx-auto text-[#1D3E6E]" />
            <p className="text-sm font-semibold text-[#1E1612]">
              Ready to Scan Customer Order QR
            </p>
            <p className="text-xs text-[#5A483A] max-w-md mx-auto">
              Tap &ldquo;Start Camera Scanner&rdquo; to scan directly from a customer&apos;s phone screen, or upload a QR screenshot.
            </p>
          </div>
        ) : null}

        {/* Manual / Quick Order ID Lookup */}
        <form onSubmit={handleManualLookup} className="pt-3 border-t border-[#1E1612]/15 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Or enter Order # (e.g. ANP2601) / paste QR text"
            aria-label="Enter order number or QR payload"
            className="flex-1 px-3 py-2 min-h-[40px] bg-[#FAF3E3] border border-[#1E1612]/30 text-sm text-[#1E1612] focus:outline-none focus:border-[#B3261E]"
          />
          <button
            type="submit"
            className="px-4 py-2 min-h-[40px] border border-[#1E1612] bg-[#FAF3E3] hover:bg-[#F2E5CA] text-xs font-semibold text-[#1E1612] whitespace-nowrap cursor-pointer"
          >
            Check Order
          </button>
        </form>
      </div>
    </div>
  );
}
