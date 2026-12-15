import React, { useState } from 'react';
import { Check, Copy, Smartphone } from 'lucide-react';
import { RESTAURANT_INFO } from '../data/menuData';
import {
  FolkLotusEmblem,
  MadhubaniCorner,
  MadhubaniDivider,
  MadhubaniTopRibbon,
} from './MadhubaniMotifs';

export function DesktopBlockedNotice() {
  const [copied, setCopied] = useState(false);

  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyLink = async () => {
    if (!currentUrl) return;
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF3E3] text-[#1E1612]">
      <MadhubaniTopRibbon />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <section
          aria-labelledby="mobile-only-heading"
          className="relative w-full max-w-xl bg-[#FFFDF7] madhubani-frame p-8 sm:p-12 text-center"
        >
          <MadhubaniCorner position="top-left" />
          <MadhubaniCorner position="top-right" />
          <MadhubaniCorner position="bottom-left" />
          <MadhubaniCorner position="bottom-right" />

          <div className="flex justify-center mb-5">
            <FolkLotusEmblem className="w-14 h-14" />
          </div>

          <div className="space-y-0.5">
            <p className="font-display text-2xl sm:text-3xl text-[#1E1612] leading-tight">
              अnnapurna Restaurant
            </p>
            <p className="text-xs font-semibold text-[#B3261E]">
              Ravi Chaap Corner
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#5A483A] pt-0.5">
              {RESTAURANT_INFO.location}
            </p>
          </div>

          <h1
            id="mobile-only-heading"
            className="font-display text-3xl sm:text-4xl text-[#1E1612] mt-3 leading-tight text-balance"
          >
            Available Only on Mobile Phones
          </h1>

          <MadhubaniDivider />

          <div className="bg-[#FAF3E3] border border-[#1E1612]/25 p-5 space-y-3 text-left">
            <div className="flex items-start gap-3">
              <div className="p-2 border border-[#1E1612]/30 bg-[#FFFDF7] shrink-0 mt-0.5">
                <Smartphone className="w-5 h-5 text-[#B3261E]" />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-[#1E1612]">
                  Desktop &amp; Laptop Access Restricted
                </p>
                <p className="text-sm text-[#5A483A] leading-relaxed">
                  The Annapurna Restaurant menu card and ordering service cannot be accessed on a PC or laptop. Please open this link on your mobile phone to browse dishes and place a home delivery order.
                </p>
              </div>
            </div>
          </div>

          {currentUrl ? (
            <div className="mt-6 space-y-3">
              <p className="text-xs font-medium text-[#5A483A] break-all px-3 py-2 bg-[#FAF3E3] border border-[#1E1612]/20">
                {currentUrl}
              </p>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Link Copied for Phone</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>Copy Menu Link for Phone</span>
                  </>
                )}
              </button>
            </div>
          ) : null}
        </section>
      </main>

      <MadhubaniTopRibbon />
    </div>
  );
}
