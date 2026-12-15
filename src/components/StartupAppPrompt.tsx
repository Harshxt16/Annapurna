import React, { useState } from 'react';
import { Bell, CheckCircle2, Download, Smartphone, Volume2, X } from 'lucide-react';
import { FolkLotusEmblem, MadhubaniCorner, MadhubaniTopRibbon } from './MadhubaniMotifs';
import { unlockAudioContext, vibrateOrderAlert } from '../utils/soundAlert';

interface StartupAppPromptProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallApp: () => Promise<boolean>;
}

export function StartupAppPrompt({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallApp,
}: StartupAppPromptProps) {
  const [notifStatus, setNotifStatus] = useState<'default' | 'granted' | 'denied' | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [audioVibeEnabled, setAudioVibeEnabled] = useState(false);
  const [showManualInstallSteps, setShowManualInstallSteps] = useState(false);
  const [isRequestingPermissions, setIsRequestingPermissions] = useState(false);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await onInstallApp();
      if (accepted) {
        setShowManualInstallSteps(false);
      }
      return;
    }
    setShowManualInstallSteps((prev) => !prev);
  };

  const handleAllowAllPermissions = async () => {
    setIsRequestingPermissions(true);
    try {
      unlockAudioContext();
      vibrateOrderAlert([120, 60, 120]);
      setAudioVibeEnabled(true);

      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'default') {
          const result = await Notification.requestPermission();
          setNotifStatus(result);
        } else {
          setNotifStatus(Notification.permission);
        }
      }
    } finally {
      setIsRequestingPermissions(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1612]/65 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="startup-app-heading"
    >
      <div className="relative w-full max-w-md bg-[#FFFDF7] madhubani-frame overflow-hidden">
        <MadhubaniTopRibbon />

        <div className="relative p-6 sm:p-7 space-y-5">
          <MadhubaniCorner position="top-left" />
          <MadhubaniCorner position="top-right" />
          <MadhubaniCorner position="bottom-left" />
          <MadhubaniCorner position="bottom-right" />

          <div className="flex items-start justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              <FolkLotusEmblem className="w-11 h-11 shrink-0" />
              <div>
                <p className="font-display text-base text-[#1E1612] leading-tight">
                  अnnapurna Restaurant
                </p>
                <p className="text-[11px] font-semibold text-[#5A483A]">
                  <span className="text-[#B3261E]">Ravi Chaap Corner</span> · Sarita Vihar
                </p>
                <h2
                  id="startup-app-heading"
                  className="font-display text-xl sm:text-2xl text-[#1E1612] leading-tight mt-0.5"
                >
                  Download App &amp; Enable Alerts
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close setup prompt"
              className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center border border-[#1E1612]/30 bg-[#FAF3E3] hover:bg-[#B3261E] hover:text-[#FFFDF7] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step 1: Download / Install App */}
          {!isInstalled ? (
            <div className="bg-[#FAF3E3] border border-[#1E1612]/25 p-4 space-y-3">
              <div className="flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-[#B3261E] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1E1612]">
                    Install Annapurna App on Phone
                  </p>
                  <p className="text-xs text-[#5A483A] leading-relaxed">
                    Add Annapurna to your home screen for one-tap menu access, faster ordering, and live kitchen updates.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleInstallClick}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{isIOS ? 'How to Download on iPhone' : 'Download App'}</span>
              </button>

              {showManualInstallSteps ? (
                <div className="bg-[#FFFDF7] border border-[#1E1612]/20 p-3 text-xs text-[#5A483A] leading-relaxed space-y-1">
                  {isIOS ? (
                    <>
                      <p className="font-semibold text-[#1E1612]">Install on iPhone / iPad:</p>
                      <p>1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</p>
                      <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold text-[#1E1612]">Install from Browser Menu:</p>
                      <p>Tap your browser&apos;s menu (<strong>⋮</strong>) and select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                    </>
                  )}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="bg-[#FAF3E3] border border-[#17594A]/40 p-3.5 flex items-center gap-2.5 text-xs font-semibold text-[#17594A]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Annapurna App is installed on your device</span>
            </div>
          )}

          {/* Step 2: Permissions for Ready to Pickup Alerts */}
          <div className="bg-[#FAF3E3] border border-[#1E1612]/25 p-4 space-y-3">
            <p className="text-sm font-semibold text-[#1E1612]">
              Required Permissions for Order Alerts
            </p>

            <ul className="space-y-2 text-xs text-[#5A483A]">
              <li className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[#1E1612] font-medium">
                  <Bell className="w-4 h-4 text-[#1D3E6E] shrink-0" />
                  <span>Order Ready Notifications</span>
                </span>
                <span
                  className={`font-semibold ${
                    notifStatus === 'granted'
                      ? 'text-[#17594A]'
                      : notifStatus === 'denied'
                        ? 'text-[#B3261E]'
                        : 'text-[#8F5108]'
                  }`}
                >
                  {notifStatus === 'granted'
                    ? 'Allowed'
                    : notifStatus === 'denied'
                      ? 'Blocked'
                      : notifStatus === 'unsupported'
                        ? 'Unavailable'
                        : 'Pending'}
                </span>
              </li>

              <li className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[#1E1612] font-medium">
                  <Volume2 className="w-4 h-4 text-[#17594A] shrink-0" />
                  <span>Loud Bell Sound &amp; Phone Vibration</span>
                </span>
                <span className={`font-semibold ${audioVibeEnabled ? 'text-[#17594A]' : 'text-[#8F5108]'}`}>
                  {audioVibeEnabled ? 'Enabled' : 'Tap to Enable'}
                </span>
              </li>
            </ul>

            <button
              type="button"
              onClick={handleAllowAllPermissions}
              disabled={isRequestingPermissions}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#17594A] hover:bg-[#114539] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bell className="w-4 h-4 shrink-0" />
              <span>
                {isRequestingPermissions
                  ? 'Requesting Permissions...'
                  : notifStatus === 'granted' && audioVibeEnabled
                    ? 'Permissions Active'
                    : 'Allow Sound, Vibration & Notifications'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 min-h-[42px] border border-[#1E1612] bg-[#FAF3E3] hover:bg-[#F2E5CA] text-[#1E1612] text-sm font-semibold transition-colors cursor-pointer"
          >
            Continue to Menu
          </button>
        </div>
      </div>
    </div>
  );
}
