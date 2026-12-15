import React from 'react';
import { Bike, ExternalLink, UtensilsCrossed } from 'lucide-react';
import { RESTAURANT_INFO } from '../data/menuData';
import {
  FolkLotusEmblem,
  MadhubaniCorner,
  MadhubaniTopRibbon,
} from './MadhubaniMotifs';

export const ZOMATO_DELIVERY_URL =
  'https://www.zomato.com/ncr/annapurna-ravi-chaap-corner-sarita-vihar-new-delhi/order';

interface ServiceModeGateProps {
  onSelectDineInTakeaway: () => void;
}

export function ServiceModeGate({ onSelectDineInTakeaway }: ServiceModeGateProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF3E3] text-[#1E1612]">
      <MadhubaniTopRibbon />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <section
          aria-labelledby="service-mode-heading"
          className="relative w-full max-w-lg bg-[#FFFDF7] madhubani-frame overflow-hidden"
        >
          <div className="relative p-6 sm:p-8 space-y-6">
            <MadhubaniCorner position="top-left" />
            <MadhubaniCorner position="top-right" />
            <MadhubaniCorner position="bottom-left" />
            <MadhubaniCorner position="bottom-right" />

            <div className="text-center space-y-2.5 pt-2">
              <FolkLotusEmblem className="w-12 h-12 mx-auto" />
              <p className="text-xs font-semibold text-[#5A483A]">
                {RESTAURANT_INFO.location} · Pure Veg
              </p>
              <div>
                <h1
                  id="service-mode-heading"
                  className="font-display text-3xl sm:text-4xl text-[#1E1612] leading-tight text-balance"
                >
                  अnnapurna Restaurant
                </h1>
                <p className="text-xs sm:text-sm font-semibold text-[#B3261E] mt-0.5">
                  Ravi Chaap Corner
                </p>
              </div>
              <p className="text-sm text-[#5A483A] leading-relaxed max-w-md mx-auto">
                How would you like to order today? Select Dine-In / Takeaway to open our e-menu, or choose Home Delivery to order on Zomato.
              </p>
            </div>

            <div className="space-y-3.5">
              <button
                type="button"
                onClick={onSelectDineInTakeaway}
                className="w-full text-left bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] border border-[#1E1612] p-4 sm:p-5 flex items-center justify-between gap-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E1612]"
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 bg-[#FFFDF7]/15 border border-[#FFFDF7]/30 shrink-0 mt-0.5">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <span className="block font-display text-xl leading-snug">
                      Dine-In / Takeaway
                    </span>
                    <span className="block text-xs text-[#FFFDF7]/90 leading-relaxed">
                      Open live e-menu card, place your table or counter order &amp; pay easily.
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold uppercase tracking-wide whitespace-nowrap shrink-0 border border-[#FFFDF7]/50 px-2.5 py-1">
                  Open Menu
                </span>
              </button>

              <a
                href={ZOMATO_DELIVERY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-left bg-[#FAF3E3] hover:bg-[#F2E5CA] text-[#1E1612] border border-[#1E1612] p-4 sm:p-5 flex items-center justify-between gap-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B3261E]"
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 bg-[#FFFDF7] border border-[#1E1612]/25 shrink-0 mt-0.5 text-[#17594A]">
                    <Bike className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <span className="block font-display text-xl leading-snug text-[#1E1612]">
                      Home Delivery
                    </span>
                    <span className="block text-xs text-[#5A483A] leading-relaxed">
                      Redirect to Zomato for doorstep delivery in Sarita Vihar.
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#17594A] whitespace-nowrap shrink-0 border border-[#17594A] bg-[#FFFDF7] px-2.5 py-1">
                  <span>Zomato</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <MadhubaniTopRibbon />
    </div>
  );
}
