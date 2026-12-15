import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { ManagedMenuCategory, ManagedMenuItem } from '../utils/adminStore';
import { MadhubaniCorner } from './MadhubaniMotifs';
import { getDishThumbnailUrl } from '../utils/dishThumbnail';

export type PortionType = 'Half' | 'Full' | 'Regular' | 'MRP';

export interface CartItem {
  key: string;
  itemId: string;
  name: string;
  portion: PortionType;
  unitPrice: number | null;
  priceNote?: string;
  quantity: number;
}

interface MenuCategoryCardProps {
  category: ManagedMenuCategory;
  cart: Record<string, CartItem>;
  onAddItem: (item: ManagedMenuItem, portion: PortionType, unitPrice: number | null, priceNote?: string) => void;
  onUpdateQty: (key: string, delta: number) => void;
}

const HEADER_BAND_COLORS: Record<ManagedMenuCategory['accentColor'], string> = {
  sindoor: 'bg-[#B3261E] text-[#FFFDF7]',
  peacock: 'bg-[#17594A] text-[#FFFDF7]',
  neel: 'bg-[#1D3E6E] text-[#FFFDF7]',
  haldi: 'bg-[#8F5108] text-[#FFFDF7]',
};

function PriceActionButton({
  label,
  priceText,
  qty,
  onAdd,
  onIncrement,
  onDecrement,
  ariaLabel,
}: {
  label?: string;
  priceText: string;
  qty: number;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
  ariaLabel: string;
}) {
  if (qty > 0) {
    return (
      <div className="inline-flex items-center border border-[#1E1612] bg-[#FFFDF7] min-h-[38px]">
        <button
          type="button"
          onClick={onDecrement}
          aria-label={`Remove one ${ariaLabel}`}
          className="px-2 py-1.5 text-[#1E1612] hover:bg-[#F2E5CA] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B3261E]"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="px-2 text-xs font-semibold tabular-nums text-[#B3261E] min-w-[24px] text-center">
          {qty}
        </span>
        <button
          type="button"
          onClick={onIncrement}
          aria-label={`Add one more ${ariaLabel}`}
          className="px-2 py-1.5 text-[#1E1612] hover:bg-[#F2E5CA] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B3261E]"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onAdd}
      aria-label={`Add ${ariaLabel} at ${priceText}`}
      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[38px] border border-[#1E1612]/35 bg-[#FAF3E3] hover:bg-[#B3261E] hover:text-[#FFFDF7] hover:border-[#B3261E] text-[#1E1612] text-sm font-semibold tabular-nums transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B3261E]"
    >
      {label ? <span className="text-xs font-normal opacity-80">{label}</span> : null}
      <span>{priceText}</span>
    </button>
  );
}

export function MenuCategoryCard({
  category,
  cart,
  onAddItem,
  onUpdateQty,
}: MenuCategoryCardProps) {
  const hasHalfFull = category.items.some((item) => item.h !== undefined || item.f !== undefined);
  const hasApprox = category.items.some((item) => item.approx);

  return (
    <section
      id={`cat-${category.id}`}
      className="relative bg-[#FFFDF7] madhubani-sheet p-5 sm:p-7 flex flex-col justify-between"
    >
      <MadhubaniCorner position="top-left" />
      <MadhubaniCorner position="top-right" />
      <MadhubaniCorner position="bottom-left" />
      <MadhubaniCorner position="bottom-right" />

      <div>
        {/* Hand-painted signboard style category banner */}
        <div className="pt-2 pb-4 border-b border-[#1E1612]/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className={`inline-block px-4 py-1.5 border border-[#1E1612] ${HEADER_BAND_COLORS[category.accentColor]}`}>
              <h3 className="font-display text-xl sm:text-2xl tracking-wide leading-tight">
                {category.name}
              </h3>
            </div>
            <span className="text-xs font-medium text-[#5A483A]">
              {category.items.length} {category.items.length === 1 ? 'dish' : 'dishes'}
            </span>
          </div>
          <p className="text-sm text-[#5A483A] mt-2.5">{category.subtitle}</p>
        </div>

        {/* Column Legend Row */}
        <div className="flex items-center justify-between py-2.5 border-b border-[#1E1612]/15 text-xs font-semibold text-[#5A483A]">
          <span>Item Name</span>
          {hasHalfFull ? (
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <span className="w-[82px] text-center">Half</span>
              <span className="w-[82px] text-center">Full</span>
            </div>
          ) : (
            <span className="w-[96px] text-right">Rate</span>
          )}
        </div>

        {/* Dish Rows */}
        <ul className="divide-y divide-[#1E1612]/12">
          {category.items.map((item) => {
            const halfKey = `${item.id}::Half`;
            const fullKey = `${item.id}::Full`;
            const regKey = `${item.id}::Regular`;
            const mrpKey = `${item.id}::MRP`;

            const halfQty = cart[halfKey]?.quantity ?? 0;
            const fullQty = cart[fullKey]?.quantity ?? 0;
            const regQty = cart[regKey]?.quantity ?? 0;
            const mrpQty = cart[mrpKey]?.quantity ?? 0;

            return (
              <li
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 pr-2">
                  <img
                    src={getDishThumbnailUrl(item.id, item.n, category.id)}
                    alt={item.n}
                    width={56}
                    height={56}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`w-14 h-14 shrink-0 object-cover border border-[#1E1612]/25 bg-[#FAF3E3] ${
                      item.available === false ? 'opacity-50 grayscale' : ''
                    }`}
                  />
                  <div className="min-w-0">
                    <div className={`text-[15px] font-semibold leading-snug ${item.available === false ? 'text-[#5A483A] line-through' : 'text-[#1E1612]'}`}>
                      {item.n}
                      {item.approx ? (
                        <sup className="ml-0.5 text-xs text-[#B3261E] font-semibold" title="Board rate verified at counter">
                          *
                        </sup>
                      ) : null}
                    </div>
                    {item.available === false ? (
                      <p className="text-xs font-medium text-[#B3261E] mt-0.5">
                        Currently Unavailable
                      </p>
                    ) : null}
                    {item.desc ? (
                      <p className="text-xs text-[#5A483A] mt-1 leading-relaxed">{item.desc}</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 sm:gap-3 shrink-0">
                  {item.available === false ? (
                    <span className="text-xs font-semibold text-[#5A483A] px-2.5 py-1.5 border border-[#1E1612]/20 bg-[#FAF3E3]">
                      Sold Out
                    </span>
                  ) : item.h !== undefined && item.f !== undefined ? (
                    <>
                      <div className="w-[82px] flex justify-end">
                        <PriceActionButton
                          priceText={`₹${item.h}`}
                          qty={halfQty}
                          ariaLabel={`${item.n} Half`}
                          onAdd={() => onAddItem(item, 'Half', item.h!)}
                          onIncrement={() => onUpdateQty(halfKey, 1)}
                          onDecrement={() => onUpdateQty(halfKey, -1)}
                        />
                      </div>
                      <div className="w-[82px] flex justify-end">
                        <PriceActionButton
                          priceText={`₹${item.f}`}
                          qty={fullQty}
                          ariaLabel={`${item.n} Full`}
                          onAdd={() => onAddItem(item, 'Full', item.f!)}
                          onIncrement={() => onUpdateQty(fullKey, 1)}
                          onDecrement={() => onUpdateQty(fullKey, -1)}
                        />
                      </div>
                    </>
                  ) : item.p !== undefined ? (
                    <div className="flex justify-end">
                      <PriceActionButton
                        priceText={`₹${item.p}`}
                        qty={regQty}
                        ariaLabel={item.n}
                        onAdd={() => onAddItem(item, 'Regular', item.p!)}
                        onIncrement={() => onUpdateQty(regKey, 1)}
                        onDecrement={() => onUpdateQty(regKey, -1)}
                      />
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <PriceActionButton
                        priceText={item.price_note || 'On MRP'}
                        qty={mrpQty}
                        ariaLabel={`${item.n} (${item.price_note || 'On MRP'})`}
                        onAdd={() => onAddItem(item, 'MRP', null, item.price_note || 'On MRP')}
                        onIncrement={() => onUpdateQty(mrpKey, 1)}
                        onDecrement={() => onUpdateQty(mrpKey, -1)}
                      />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {hasApprox ? (
        <p className="mt-4 pt-2.5 border-t border-[#1E1612]/15 text-xs text-[#5A483A]">
          *Rates matched from the H Pocket dining hall board; please confirm at counter if needed.
        </p>
      ) : null}
    </section>
  );
}
