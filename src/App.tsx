import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Search, ShoppingBag, X } from 'lucide-react';
import { RESTAURANT_INFO } from './data/menuData';
import {
  FolkLotusEmblem,
  MadhubaniCorner,
  MadhubaniDivider,
  MadhubaniTopRibbon,
} from './components/MadhubaniMotifs';
import { CartItem, MenuCategoryCard, PortionType } from './components/MenuCategoryCard';
import { OrderDrawer } from './components/OrderDrawer';
import { ResilientFoodImage } from './components/ResilientFoodImage';
import { DesktopBlockedNotice } from './components/DesktopBlockedNotice';
import { OrderHistorySection } from './components/OrderHistorySection';
import { BottomOrderNotification } from './components/BottomOrderNotification';
import { StartupAppPrompt } from './components/StartupAppPrompt';
import { ServiceModeGate, ZOMATO_DELIVERY_URL } from './components/ServiceModeGate';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  getCustomerOrderTokens,
  getEffectiveMenuCategories,
  loadCustomerOrderHistory,
  loadShopSettings,
  ManagedMenuCategory,
  ManagedMenuItem,
  ORDERS_UPDATED_EVENT,
  purgeLegacySharedPiiStorage,
  recordCustomerOrderAccess,
  ShopSettings,
  StoredOrder,
  upsertCustomerOrdersCache,
} from './utils/adminStore';
import { notifyOrderReadyAlert, unlockAudioContext } from './utils/soundAlert';
import { useFirebase } from './contexts/FirebaseContext';
import {
  fetchCustomerOrdersFromServer,
  fetchSettingsFromServer,
  subscribeCustomerOrdersFromFirestore,
  subscribeServerSyncStream,
  subscribeSettingsFromFirestore,
} from './utils/cloudSync';

import HERO_THALI_IMG from './assets/images/annapurna_hero_thali_1795937470542.jpg';
import CHAAP_PLATTER_IMG from './assets/images/soya_chaap_platter_1795937471751.jpg';
import CHINESE_FEAST_IMG from './assets/images/indo_chinese_feast_1795937471945.jpg';

function isDesktopOrLaptopDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const ua = navigator.userAgent || '';

  // Allow search-engine & social crawlers to index full menu metadata and dishes
  if (/Googlebot|bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|facebookexternalhit|Twitterbot|WhatsApp/i.test(ua)) {
    return false;
  }

  const navWithUAData = navigator as Navigator & {
    userAgentData?: { mobile?: boolean; platform?: string };
  };

  const isMobileUA =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  const isTouchTabletLike = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;

  if (navWithUAData.userAgentData?.mobile === true || isMobileUA || isTouchTabletLike) {
    return false;
  }

  if (/Windows NT|Macintosh|X11|Linux x86_64|CrOS/i.test(ua)) {
    return true;
  }

  const hasFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
  return hasFinePointer && window.innerWidth >= 768;
}

const LazyAdminDashboard = React.lazy(() =>
  import('./components/AdminDashboard').then((mod) => ({
    default: mod.AdminDashboard,
  }))
);

function isRunningAsInstalledApp(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    (window.matchMedia?.('(display-mode: standalone)').matches ?? false) ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isNoEntryAreaUrl(): boolean {
  if (typeof window === 'undefined') return false;
  if (isRunningAsInstalledApp()) return false;
  const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const cleanHash = window.location.hash.replace(/\/+$/, '').toLowerCase();
  const searchParams = new URLSearchParams(window.location.search);
  return (
    cleanPath.endsWith('/noentryarea') ||
    cleanPath === 'noentryarea' ||
    cleanPath.endsWith('/noentry') ||
    cleanPath === 'noentry' ||
    cleanHash.endsWith('/noentryarea') ||
    cleanHash === '#noentryarea' ||
    cleanHash.endsWith('/noentry') ||
    cleanHash === '#noentry' ||
    searchParams.has('noentryarea') ||
    searchParams.has('noentry')
  );
}

const STARTUP_PROMPT_SEEN_KEY = 'annapurna_startup_prompt_v1';

const SENSITIVE_LINK_PARAMS = new Set([
  'token',
  'accesstoken',
  'access_token',
  'phone',
  'mobile',
  'name',
  'customername',
  'customer_name',
  'address',
  'email',
  'order',
  'orderid',
  'order_id',
  'ordernumber',
  'order_number',
  'customer',
  'notes',
]);

function stripSensitiveLinkParams(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    let changed = false;
    for (const key of Array.from(url.searchParams.keys())) {
      if (SENSITIVE_LINK_PARAMS.has(key.toLowerCase())) {
        url.searchParams.delete(key);
        changed = true;
      }
    }
    if (
      url.hash &&
      /(?:^|[?#&])(token|accesstoken|access_token|phone|mobile|name|customername|customer_name|address|email|order|orderid|order_id|ordernumber|order_number|customer|notes)=/i.test(
        url.hash
      )
    ) {
      url.hash = /noentry/i.test(url.hash) ? '#noentry' : '';
      changed = true;
    }
    if (changed) {
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  } catch {
    // Ignore URL parsing errors
  }
}

function isOrderReadyOrCompleted(order: StoredOrder): boolean {
  const status = order.status ?? 'Pending';
  return status === 'Completed' || status === 'Out for Delivery' || status === 'Closed';
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isNoEntryAreaUrl());
  const [isDesktopBlocked, setIsDesktopBlocked] = useState<boolean>(() =>
    isDesktopOrLaptopDevice()
  );
  const [hasSelectedDineInOrTakeaway, setHasSelectedDineInOrTakeaway] = useState<boolean>(false);
  const { isInstallable, isInstalled, isIOS, install: installPwa } = usePWAInstall();
  const [isStartupPromptOpen, setIsStartupPromptOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(STARTUP_PROMPT_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [menuCategories, setMenuCategories] = useState<ManagedMenuCategory[]>(() =>
    getEffectiveMenuCategories()
  );
  const [shopSettings, setShopSettings] = useState<ShopSettings>(() => loadShopSettings());
  const [orderHistory, setOrderHistory] = useState<StoredOrder[]>(() =>
    loadCustomerOrderHistory()
  );
  const [dismissedOrderKey, setDismissedOrderKey] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  const prevOrderReadyRef = useRef<Record<string, boolean>>({});
  const hasSeededStatusRef = useRef(false);
  const { user: firebaseUser, authReady: firebaseAuthReady } = useFirebase();

  const refreshStoreData = () => {
    setMenuCategories(getEffectiveMenuCategories());
    setShopSettings(loadShopSettings());
    setOrderHistory(loadCustomerOrderHistory());
  };

  const handleCloseStartupPrompt = () => {
    setIsStartupPromptOpen(false);
    try {
      window.localStorage.setItem(STARTUP_PROMPT_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!hasSeededStatusRef.current) {
      const initial: Record<string, boolean> = {};
      for (const ord of orderHistory) {
        initial[ord.orderNumber] = isOrderReadyOrCompleted(ord);
      }
      prevOrderReadyRef.current = initial;
      hasSeededStatusRef.current = true;
      return;
    }

    let triggeredOrder: StoredOrder | null = null;
    const nextMap: Record<string, boolean> = {};
    for (const ord of orderHistory) {
      const isReady = isOrderReadyOrCompleted(ord);
      const prevReady = prevOrderReadyRef.current[ord.orderNumber];
      if (isReady && prevReady === false) {
        triggeredOrder = ord;
      }
      nextMap[ord.orderNumber] = isReady;
    }
    prevOrderReadyRef.current = nextMap;

    if (triggeredOrder) {
      notifyOrderReadyAlert(
        triggeredOrder.orderNumber,
        triggeredOrder.orderType === 'Counter Pickup'
      );
    }
  }, [orderHistory]);

  useEffect(() => {
    const canonicalUrl = window.location.origin + window.location.pathname;
    const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.href = canonicalUrl;
    }
    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;

    purgeLegacySharedPiiStorage();
    stripSensitiveLinkParams();

    const handleUnlockAudio = () => {
      unlockAudioContext();
    };
    const syncDeviceCheck = () => {
      setIsDesktopBlocked(isDesktopOrLaptopDevice());
    };
    const syncRoute = () => {
      stripSensitiveLinkParams();
      if (isRunningAsInstalledApp()) {
        const nextUrl = new URL(window.location.href);
        if (
          /\/noentry(?:area)?\/?$/i.test(nextUrl.pathname) ||
          nextUrl.searchParams.has('noentryarea') ||
          nextUrl.searchParams.has('noentry') ||
          nextUrl.hash.toLowerCase().includes('noentry')
        ) {
          nextUrl.searchParams.delete('noentryarea');
          nextUrl.searchParams.delete('noentry');
          if (nextUrl.hash.toLowerCase().includes('noentry')) {
            nextUrl.hash = '';
          }
          if (/\/noentry(?:area)?\/?$/i.test(nextUrl.pathname)) {
            nextUrl.pathname = nextUrl.pathname.replace(/\/noentry(?:area)?\/?$/i, '/') || '/';
          }
          window.history.replaceState({}, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
        }
        setIsAdminRoute(false);
        refreshStoreData();
        return;
      }
      setIsAdminRoute(isNoEntryAreaUrl());
      refreshStoreData();
    };
    syncRoute();
    const standaloneMedia = window.matchMedia?.('(display-mode: standalone)');
    standaloneMedia?.addEventListener?.('change', syncRoute);
    window.addEventListener('pointerdown', handleUnlockAudio, { passive: true });
    window.addEventListener('keydown', handleUnlockAudio, { passive: true });
    window.addEventListener('resize', syncDeviceCheck);
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('storage', refreshStoreData);
    window.addEventListener(ORDERS_UPDATED_EVENT, refreshStoreData);
    return () => {
      standaloneMedia?.removeEventListener?.('change', syncRoute);
      window.removeEventListener('pointerdown', handleUnlockAudio);
      window.removeEventListener('keydown', handleUnlockAudio);
      window.removeEventListener('resize', syncDeviceCheck);
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('storage', refreshStoreData);
      window.removeEventListener(ORDERS_UPDATED_EVENT, refreshStoreData);
    };
  }, []);

  // Live cross-device order status & store settings sync via Express SSE + batch polling
  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;

    const syncFromServer = async () => {
      const latestSettings = await fetchSettingsFromServer();
      if (active && latestSettings) {
        setShopSettings(latestSettings);
      }
      const tokens = getCustomerOrderTokens();
      if (tokens.length === 0) return;
      const serverOrders = await fetchCustomerOrdersFromServer(tokens);
      if (!active || !serverOrders) return;
      upsertCustomerOrdersCache(serverOrders);
      setOrderHistory(loadCustomerOrderHistory());
    };

    void syncFromServer();
    const unsubscribeStream = subscribeServerSyncStream(() => {
      void syncFromServer();
    });
    const pollTimer = window.setInterval(() => {
      void syncFromServer();
    }, 6000);

    return () => {
      active = false;
      unsubscribeStream();
      window.clearInterval(pollTimer);
    };
  }, [isAdminRoute]);

  // Real-time Firestore cloud sync for signed-in verified customers + public store settings
  useEffect(() => {
    if (isAdminRoute) return;
    const unsubSettings = subscribeSettingsFromFirestore(
      (nextSettings) => {
        setShopSettings(nextSettings);
      },
      () => {
        // Ignore transient offline/settings listener errors
      }
    );

    let unsubCustomerOrders: (() => void) | null = null;
    if (firebaseAuthReady && firebaseUser?.emailVerified) {
      unsubCustomerOrders = subscribeCustomerOrdersFromFirestore(
        firebaseUser.uid,
        (cloudOrders) => {
          for (const ord of cloudOrders) {
            recordCustomerOrderAccess(ord.orderNumber);
          }
          upsertCustomerOrdersCache(cloudOrders);
          setOrderHistory(loadCustomerOrderHistory());
        },
        () => {
          // Ignore transient permission/offline listener errors
        }
      );
    }

    return () => {
      unsubSettings();
      if (unsubCustomerOrders) unsubCustomerOrders();
    };
  }, [isAdminRoute, firebaseAuthReady, firebaseUser]);

  const handleExitAdmin = () => {
    if (typeof window !== 'undefined') {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('noentryarea');
      nextUrl.searchParams.delete('noentry');
      if (nextUrl.hash.toLowerCase().includes('noentry')) {
        nextUrl.hash = '';
      }
      if (/\/noentry(?:area)?\/?$/i.test(nextUrl.pathname)) {
        nextUrl.pathname = nextUrl.pathname.replace(/\/noentry(?:area)?\/?$/i, '/') || '/';
      }
      window.history.pushState({}, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
    }
    setIsAdminRoute(false);
    refreshStoreData();
  };

  const handleAddItem = (
    item: ManagedMenuItem,
    portion: PortionType,
    unitPrice: number | null,
    priceNote?: string
  ) => {
    const key = `${item.id}::${portion}`;
    setCart((prev) => {
      const existing = prev[key];
      return {
        ...prev,
        [key]: {
          key,
          itemId: item.id,
          name: item.n,
          portion,
          unitPrice,
          priceNote,
          quantity: existing ? existing.quantity + 1 : 1,
        },
      };
    });
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) => {
      const current = prev[key];
      if (!current) return prev;
      const nextQty = current.quantity + delta;
      if (nextQty <= 0) {
        const updated = { ...prev };
        delete updated[key];
        return updated;
      }
      return {
        ...prev,
        [key]: { ...current, quantity: nextQty },
      };
    });
  };

  const handleClearCart = () => {
    setCart({});
  };

  const handleReorderItems = (reorderItems: CartItem[]) => {
    setCart((prev) => {
      const next = { ...prev };
      for (const item of reorderItems) {
        const existing = next[item.key];
        next[item.key] = {
          ...item,
          quantity: existing ? existing.quantity + item.quantity : item.quantity,
        };
      }
      return next;
    });
  };

  const cartItems = useMemo(() => Object.values(cart), [cart]);
  const totalCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  const totalSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => (item.unitPrice !== null ? sum + item.unitPrice * item.quantity : sum),
        0
      ),
    [cartItems]
  );

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return menuCategories
      .filter((cat) => (selectedCategory === 'all' ? true : cat.id === selectedCategory))
      .map((cat) => {
        if (!query) return cat;
        const matchesCat = cat.name.toLowerCase().includes(query);
        const filteredItems = matchesCat
          ? cat.items
          : cat.items.filter(
              (item) =>
                item.n.toLowerCase().includes(query) ||
                (item.desc && item.desc.toLowerCase().includes(query))
            );
        return { ...cat, items: filteredItems };
      })
      .filter((cat) => cat.items.length > 0);
  }, [menuCategories, selectedCategory, searchQuery]);

  const activeNotificationOrder = useMemo(() => {
    const latest = orderHistory[0];
    if (!latest) return null;
    if (latest.status === 'Cancelled') return null;
    return latest;
  }, [orderHistory]);

  const thaliItem = menuCategories[0]?.items[0];
  const malaiChaapItem = menuCategories[3]?.items[0];
  const afghaniChaapItem = menuCategories[3]?.items[4];
  const hakaNoodlesItem = menuCategories[5]?.items[4];
  const paneerChilliItem = menuCategories[6]?.items[5];

  if (isAdminRoute && !isRunningAsInstalledApp()) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#FAF3E3] text-[#1E1612] text-sm font-semibold">
            Loading Owner Desk...
          </div>
        }
      >
        <LazyAdminDashboard
          onExitToCustomerView={handleExitAdmin}
          onStoreChanged={refreshStoreData}
        />
      </Suspense>
    );
  }

  if (isDesktopBlocked) {
    return <DesktopBlockedNotice />;
  }

  if (!hasSelectedDineInOrTakeaway) {
    return (
      <ServiceModeGate
        onSelectDineInTakeaway={() => setHasSelectedDineInOrTakeaway(true)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF3E3] text-[#1E1612]">
      {/* Optional Kitchen Notice configured from Owner Desk */}
      {shopSettings.kitchenNotice.trim() ? (
        <div className="bg-[#1D3E6E] text-[#FFFDF7] text-center text-xs font-medium px-4 py-1.5 no-print">
          {shopSettings.kitchenNotice}
        </div>
      ) : null}

      {/* Authentic Hand-Painted Madhubani Scallop Border */}
      <MadhubaniTopRibbon className="no-print" />

      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FFFDF7]/95 backdrop-blur-sm border-b-2 border-[#1E1612] no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex flex-col leading-none whitespace-nowrap shrink-0 group"
          >
            <span className="font-display text-2xl sm:text-3xl text-[#1E1612] tracking-wide group-hover:text-[#B3261E] transition-colors leading-none">
              अnnapurna
            </span>
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#B3261E] tracking-wide mt-0.5">
              Ravi Chaap Corner
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A483A]"
          >
            <a
              href="#special-thali"
              className="hover:text-[#B3261E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Special Thali
            </a>
            <a
              href="#platters"
              className="hover:text-[#B3261E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              House Platters
            </a>
            <a
              href="#menu"
              className="hover:text-[#B3261E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Full Menu
            </a>
            <a
              href="#order-history"
              className="hover:text-[#B3261E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Order History
            </a>
            <a
              href="#delivery"
              className="hover:text-[#B3261E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Delivery Info
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E1612]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                {totalCount > 0 ? `Order Bag (${totalCount})` : 'Order Bag'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Hero Menu Board Header */}
        <section
          id="special-thali"
          className="relative bg-[#FFFDF7] madhubani-frame p-6 sm:p-10"
        >
          <MadhubaniCorner position="top-left" />
          <MadhubaniCorner position="top-right" />
          <MadhubaniCorner position="bottom-left" />
          <MadhubaniCorner position="bottom-right" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Copy & House Thali */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <FolkLotusEmblem className="w-11 h-11 shrink-0" />
                  <p className="text-xs sm:text-sm font-semibold text-[#5A483A]">
                    {RESTAURANT_INFO.location} · Pure Veg · Free Home Delivery
                  </p>
                </div>

                <div>
                  <h1 className="font-display text-4xl sm:text-5xl text-[#1E1612] leading-[1.12] text-balance">
                    अnnapurna Restaurant
                  </h1>
                  <p className="text-sm sm:text-base font-semibold text-[#B3261E] mt-1">
                    Ravi Chaap Corner
                  </p>
                </div>

                <p className="mt-4 text-base text-[#5A483A] leading-relaxed max-w-xl">
                  Known in H Pocket, Sarita Vihar for creamy charcoal-grilled Malai Chaap, homestyle North Indian curries, hot tawa rotis, and street-style Indo-Chinese cooked fresh to order.
                </p>
              </div>

              {/* Special Veg Deluxe Thali Feature Box (All-around border, zero left-bar cliché) */}
              <div className="bg-[#FAF3E3] border border-[#1E1612]/30 p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-4 border-b border-[#1E1612]/15 pb-2.5">
                  <div>
                    <span className="text-xs font-semibold text-[#B3261E]">House Special</span>
                    <h2 className="font-display text-2xl text-[#1E1612] mt-0.5">
                      {thaliItem.n}
                    </h2>
                  </div>
                  <span className="font-display text-2xl text-[#B3261E] tabular-nums shrink-0">
                    ₹{thaliItem.p}
                  </span>
                </div>

                <p className="text-sm text-[#5A483A] leading-relaxed">
                  {thaliItem.desc}
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleAddItem(thaliItem, 'Regular', thaliItem.p!)}
                    className="px-4 py-2.5 min-h-[42px] bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Add Deluxe Thali — ₹{thaliItem.p}
                  </button>
                  <a
                    href="#menu"
                    className="px-4 py-2.5 min-h-[42px] inline-flex items-center border border-[#1E1612] bg-[#FFFDF7] hover:bg-[#F2E5CA] text-[#1E1612] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Browse Full Menu
                  </a>
                </div>
              </div>
            </div>

            {/* Right Framed Thali Photography */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="flex-1 border-2 border-[#1E1612] p-2 bg-[#FAF3E3] flex flex-col">
                <div className="relative flex-1 min-h-[260px] overflow-hidden">
                  <ResilientFoodImage
                    src={HERO_THALI_IMG}
                    alt="Annapurna Veg Deluxe Thali served on a traditional brass plate with curries, dal makhani, rice, rotis, raita, and sweet"
                    fallbackTitle="Veg Deluxe Thali — ₹210"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="pt-2.5 pb-1 px-1 flex items-center justify-between text-xs text-[#5A483A]">
                  <span className="font-medium text-[#1E1612]">Veg Deluxe Thali</span>
                  <span>Served hot for dine-in &amp; free home delivery</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <MadhubaniDivider label="From Our Tandoor & Wok" />

        {/* Two-Column House Platters Showcase */}
        <section id="platters" className="grid grid-cols-1 md:grid-cols-2 gap-7 items-stretch">
          {/* Card 1: Tandoori Soya Chaap & Tikka */}
          <article className="bg-[#FFFDF7] madhubani-sheet p-5 flex flex-col justify-between">
            <div>
              <div className="aspect-[4/3] w-full overflow-hidden border border-[#1E1612]/30 bg-[#FAF3E3]">
                <ResilientFoodImage
                  src={CHAAP_PLATTER_IMG}
                  alt="Smoky tandoori Malai Chaap and Paneer Tikka skewers on hammered copper plate at Annapurna Restaurant, Sarita Vihar"
                  fallbackTitle="Malai Chaap & Paneer Tikka"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="mt-4">
                <span className="text-xs font-semibold text-[#17594A]">
                  Sarita Vihar Favourite · Charcoal Tandoor
                </span>
                <h3 className="font-display text-2xl text-[#1E1612] mt-1">
                  Signature Malai Chaap &amp; Paneer Tikka
                </h3>
                <p className="text-sm text-[#5A483A] mt-1.5 leading-relaxed">
                  Rich, creamy Malai Chaap, Malai Staffed Chaap, Afghani, Masala, and Achari soya chaap roasted over charcoal embers and served with onion rings and mint chutney.
                </p>
              </div>
            </div>

            <div className="mt-5 pt-3.5 border-t border-[#1E1612]/15 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => handleAddItem(malaiChaapItem, 'Full', malaiChaapItem.f!)}
                className="px-3.5 py-2 min-h-[40px] border border-[#1E1612]/40 bg-[#FAF3E3] hover:bg-[#17594A] hover:text-[#FFFDF7] hover:border-[#17594A] text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Malai Chaap (Full ₹150)
              </button>
              <button
                type="button"
                onClick={() => handleAddItem(afghaniChaapItem, 'Full', afghaniChaapItem.f!)}
                className="px-3.5 py-2 min-h-[40px] border border-[#1E1612]/40 bg-[#FAF3E3] hover:bg-[#17594A] hover:text-[#FFFDF7] hover:border-[#17594A] text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Afghani Chaap (Full ₹160)
              </button>
            </div>
          </article>

          {/* Card 2: Indo-Chinese Wok */}
          <article className="bg-[#FFFDF7] madhubani-sheet p-5 flex flex-col justify-between">
            <div>
              <div className="aspect-[4/3] w-full overflow-hidden border border-[#1E1612]/30 bg-[#FAF3E3]">
                <ResilientFoodImage
                  src={CHINESE_FEAST_IMG}
                  alt="Wok-tossed Veg Hakka Noodles, Paneer Chilli Dry, and golden crispy Veg Spring Rolls"
                  fallbackTitle="Sarita Vihar Chinese Corner"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="mt-4">
                <span className="text-xs font-semibold text-[#1D3E6E]">
                  Chinese &amp; Veg Chinese Snacks · High-Flame Wok
                </span>
                <h3 className="font-display text-2xl text-[#1E1612] mt-1">
                  Hakka Noodles, Chilli Paneer &amp; Rolls
                </h3>
                <p className="text-sm text-[#5A483A] mt-1.5 leading-relaxed">
                  Classic Delhi-style Schezwan Fried Rice, Singapuri Chowmein, crispy Honey Chilli Potato, and KFC Momos tossed to order.
                </p>
              </div>
            </div>

            <div className="mt-5 pt-3.5 border-t border-[#1E1612]/15 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => handleAddItem(hakaNoodlesItem, 'Full', hakaNoodlesItem.f!)}
                className="px-3.5 py-2 min-h-[40px] border border-[#1E1612]/40 bg-[#FAF3E3] hover:bg-[#1D3E6E] hover:text-[#FFFDF7] hover:border-[#1D3E6E] text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Haka Noodles (Full ₹160)
              </button>
              <button
                type="button"
                onClick={() => handleAddItem(paneerChilliItem, 'Half', paneerChilliItem.h!)}
                className="px-3.5 py-2 min-h-[40px] border border-[#1E1612]/40 bg-[#FAF3E3] hover:bg-[#1D3E6E] hover:text-[#FFFDF7] hover:border-[#1D3E6E] text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Paneer Chilli (Half ₹170)
              </button>
            </div>
          </article>
        </section>

        <MadhubaniDivider label="Complete Menu Card" />

        {/* Full Interactive Menu Card Section */}
        <section id="menu" className="space-y-6">
          {/* Search & Category Filter Bar */}
          <div className="bg-[#FFFDF7] madhubani-sheet p-4 sm:p-5 space-y-4 no-print">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#1E1612]">
                  अnnapurna Rate Card
                </h2>
                <p className="text-xs sm:text-sm text-[#5A483A]">
                  Tap any Half, Full, or single rate button to add dishes to your order bag.
                </p>
              </div>

              {/* Search Input */}
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-[#5A483A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search paneer, chaap, chowmein..."
                  aria-label="Search menu dishes"
                  className="w-full pl-9 pr-9 py-2.5 min-h-[42px] bg-[#FAF3E3] border border-[#1E1612]/35 text-sm text-[#1E1612] placeholder:text-[#5A483A]/80 focus:outline-none focus:border-[#B3261E]"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A483A] hover:text-[#1E1612] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
              role="tablist"
              aria-label="Menu categories"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
                className={`px-3.5 py-2 min-h-[38px] text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#B3261E] text-[#FFFDF7] border-[#B3261E]'
                    : 'bg-[#FAF3E3] text-[#1E1612] border-[#1E1612]/30 hover:bg-[#F2E5CA]'
                }`}
              >
                All Sections (11)
              </button>
              {menuCategories.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-2 min-h-[38px] text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#B3261E] text-[#FFFDF7] border-[#B3261E]'
                        : 'bg-[#FAF3E3] text-[#1E1612] border-[#1E1612]/30 hover:bg-[#F2E5CA]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Menu Card Spread Grid */}
          {filteredCategories.length === 0 ? (
            <div className="bg-[#FFFDF7] madhubani-sheet p-10 text-center">
              <FolkLotusEmblem className="w-12 h-12 mx-auto mb-3" />
              <p className="font-display text-2xl text-[#1E1612]">
                No matching dish found
              </p>
              <p className="text-sm text-[#5A483A] mt-1.5">
                Try another dish name or reset the section filter to view the full Annapurna menu.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-5 px-5 py-2.5 bg-[#B3261E] text-[#FFFDF7] text-sm font-semibold hover:bg-[#931E17] transition-colors cursor-pointer"
              >
                Show Full Menu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-start">
              {filteredCategories.map((category) => (
                <MenuCategoryCard
                  key={category.id}
                  category={category}
                  cart={cart}
                  onAddItem={handleAddItem}
                  onUpdateQty={handleUpdateQty}
                />
              ))}
            </div>
          )}
        </section>

        <MadhubaniDivider label="Your Order History" />

        <OrderHistorySection
          orders={orderHistory}
          onReorder={(items) => {
            handleReorderItems(items);
            setIsDrawerOpen(true);
          }}
        />
      </main>

      {/* Neighborhood Delivery & Print Footer */}
      <footer
        id="delivery"
        className={`mt-14 bg-[#FFFDF7] border-t-2 border-[#1E1612] ${
          (activeNotificationOrder &&
            dismissedOrderKey !==
              `${activeNotificationOrder.orderNumber}::${activeNotificationOrder.status ?? 'Pending'}`) ||
          totalCount > 0
            ? 'pb-12'
            : ''
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            <div>
              <div className="flex items-center gap-3">
                <FolkLotusEmblem className="w-9 h-9 shrink-0" />
                <div>
                  <span className="block font-display text-2xl text-[#1E1612] leading-tight">
                    अnnapurna Restaurant
                  </span>
                  <span className="block text-xs font-semibold text-[#B3261E]">
                    Ravi Chaap Corner
                  </span>
                </div>
              </div>
              <p className="text-sm text-[#5A483A] mt-2.5 leading-relaxed">
                H Pocket, Sarita Vihar, Delhi. Fresh vegetarian North Indian curries, tandoori soya chaap, rotis, and Chinese dishes.
              </p>
            </div>

            <div className="space-y-1.5 text-sm">
              <h4 className="font-display text-lg text-[#1E1612]">
                Dine-In, Takeaway &amp; Delivery
              </h4>
              {shopSettings.acceptingOrders ? (
                <p className="font-semibold text-[#17594A] tabular-nums">
                  Counter &amp; Dine-In orders ready in 10-20 mins
                </p>
              ) : (
                <p className="font-semibold text-[#B3261E]">
                  Online ordering currently paused
                </p>
              )}
              <p className="text-[#5A483A]">
                For doorstep Home Delivery:{' '}
                <a
                  href={ZOMATO_DELIVERY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#B3261E] hover:underline"
                >
                  Order via Zomato
                </a>
              </p>
              <p className="text-[#5A483A]">
                Payment: Cash / UPI at Counter
              </p>
              <p className="text-[#5A483A]">
                All prices in Indian Rupees (INR) · Beverages on MRP
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end gap-3 no-print">
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="px-4 py-2.5 min-h-[42px] bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {totalCount > 0
                  ? `Review Order Bag (${totalCount} · ₹${totalSubtotal})`
                  : 'Open Order Bag'}
              </button>

              {!isInstalled ? (
                <button
                  type="button"
                  onClick={() => setIsStartupPromptOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] border border-[#1E1612] bg-[#FAF3E3] hover:bg-[#F2E5CA] text-[#1E1612] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download App &amp; Alerts</span>
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-7 pt-4 border-t border-[#1E1612]/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5A483A]">
            <span>अnnapurna Restaurant · Ravi Chaap Corner · H Pocket, Sarita Vihar, New Delhi</span>
            <a
              href="https://www.instagram.com/harshxt.xi/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#1E1612] hover:text-[#B3261E] transition-colors"
            >
              <span>Designed by Harshit Singh (@harshxt.xi</span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5 shrink-0"
                aria-label="Instagram"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span>)</span>
            </a>
          </div>
        </div>
        <MadhubaniTopRibbon className="no-print" />
      </footer>

      {/* Bottom Live Order Status Notification Bar */}
      {!isDrawerOpen ? (
        <BottomOrderNotification
          latestOrder={activeNotificationOrder}
          isDismissed={
            activeNotificationOrder
              ? dismissedOrderKey ===
                `${activeNotificationOrder.orderNumber}::${activeNotificationOrder.status ?? 'Pending'}`
              : false
          }
          onDismiss={() => {
            if (activeNotificationOrder) {
              setDismissedOrderKey(
                `${activeNotificationOrder.orderNumber}::${activeNotificationOrder.status ?? 'Pending'}`
              );
            }
          }}
          cartCount={totalCount}
          cartSubtotal={totalSubtotal}
          onOpenBag={() => setIsDrawerOpen(true)}
          onPlayAlert={() => {
            if (activeNotificationOrder) {
              notifyOrderReadyAlert(
                activeNotificationOrder.orderNumber,
                activeNotificationOrder.orderType === 'Counter Pickup'
              );
            }
          }}
        />
      ) : null}

      {/* Slide-Over Order Bag & Kitchen Slip Drawer */}
      <OrderDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        items={cartItems}
        onUpdateQty={handleUpdateQty}
        onClearCart={handleClearCart}
        onReorderItems={handleReorderItems}
        shopSettings={shopSettings}
      />

      {/* Automatic Startup App Download & Permissions Dialog */}
      <StartupAppPrompt
        isOpen={isStartupPromptOpen}
        onClose={handleCloseStartupPrompt}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallApp={installPwa}
      />
    </div>
  );
}
