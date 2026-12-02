import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Cloud,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { MENU_CATEGORIES, RESTAURANT_INFO } from '../data/menuData';
import {
  FolkLotusEmblem,
  MadhubaniCorner,
  MadhubaniTopRibbon,
} from './MadhubaniMotifs';
import {
  computeQueueEstimate,
  formatCountdownRemaining,
  generateOrderNumber,
  getEffectiveMenuCategories,
  getOrderStatusLabel,
  isOrderTimerStopped,
  loadAdminOrders,
  loadMenuState,
  loadShopSettings,
  ManagedMenuCategory,
  ManagedMenuItem,
  ORDERS_UPDATED_EVENT,
  OrderStatus,
  resetMenuState,
  saveAdminOrders,
  saveMenuState,
  saveShopSettings,
  ShopSettings,
  StoredMenuState,
  StoredOrder,
  TIMER_EXPIRED_MESSAGE,
  upsertAdminOrdersCache,
} from '../utils/adminStore';
import { AdminQrScanner } from './AdminQrScanner';
import { playLoudOrderAlert, vibrateOrderAlert } from '../utils/soundAlert';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  createAdminOrderOnServer,
  createOrderInFirestore,
  deleteOrderInFirestore,
  deleteOrderOnServer,
  fetchAdminOrdersFromServer,
  saveSettingsToServerAndCloud,
  subscribeAdminOrdersFromFirestore,
  subscribeServerSyncStream,
  subscribeSettingsFromFirestore,
  updateOrderStatusInFirestore,
  updateOrderStatusOnServer,
} from '../utils/cloudSync';

type AdminTab = 'orders' | 'scanner' | 'menu' | 'settings';
type AdminStatusFilter = 'All' | 'Ready' | 'Completed';

interface AdminDashboardProps {
  onExitToCustomerView: () => void;
  onStoreChanged: () => void;
}

export function AdminDashboard({
  onExitToCustomerView,
  onStoreChanged,
}: AdminDashboardProps) {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'loading' | 'unclaimed' | 'env' | 'claimed'>('loading');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');

  // Orders state
  const [orders, setOrders] = useState<StoredOrder[]>(() => loadAdminOrders());
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Quick counter/phone order form state
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestPhone, setNewGuestPhone] = useState('');
  const [newGuestAddress, setNewGuestAddress] = useState('H Pocket, Sarita Vihar, Delhi');
  const [newGuestType, setNewGuestType] = useState<'Home Delivery' | 'Counter Pickup'>('Home Delivery');
  const [newOrderSummary, setNewOrderSummary] = useState('Malai Chaap (Full)');
  const [newOrderTotal, setNewOrderTotal] = useState('150');
  const [newOrderError, setNewOrderError] = useState('');

  // Menu editor state
  const [menuState, setMenuState] = useState<StoredMenuState>(() => loadMenuState());
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<string>('all');
  const [editingItem, setEditingItem] = useState<{
    categoryId: string;
    item: ManagedMenuItem;
  } | null>(null);
  const [editName, setEditName] = useState('');
  const [editHalf, setEditHalf] = useState('');
  const [editFull, setEditFull] = useState('');
  const [editSingle, setEditSingle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Add new dish state
  const [isAddDishOpen, setIsAddDishOpen] = useState(false);
  const [addCategoryId, setAddCategoryId] = useState(MENU_CATEGORIES[3].id);
  const [addDishName, setAddDishName] = useState('');
  const [addPricingMode, setAddPricingMode] = useState<'half_full' | 'single'>('half_full');
  const [addHalfPrice, setAddHalfPrice] = useState('');
  const [addFullPrice, setAddFullPrice] = useState('');
  const [addSinglePrice, setAddSinglePrice] = useState('');
  const [addDishDesc, setAddDishDesc] = useState('');
  const [addDishError, setAddDishError] = useState('');

  // Shop settings state
  const [shopSettings, setShopSettings] = useState<ShopSettings>(() => loadShopSettings());
  const [settingsSavedNotice, setSettingsSavedNotice] = useState('');
  const [cloudSyncError, setCloudSyncError] = useState('');
  const [isSyncingOrders, setIsSyncingOrders] = useState(false);

  const {
    user: firebaseUser,
    authReady: firebaseAuthReady,
    isAdminEmail,
    authError: firebaseAuthError,
    signInWithGoogle,
    signOutUser,
  } = useFirebase();

  // Prevent search engines from indexing this private admin route and load auth mode
  useEffect(() => {
    const robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previousRobots = robotsMeta?.content ?? '';
    if (robotsMeta) {
      robotsMeta.content = 'noindex, nofollow';
    }
    const previousTitle = document.title;
    document.title = 'Annapurna Owner Desk — Private Management';

    let cancelled = false;
    fetch('/api/admin/status')
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('Server auth endpoint unavailable');
        }
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        if (data?.mode === 'env' || data?.mode === 'claimed' || data?.mode === 'unclaimed') {
          setAuthMode(data.mode);
        } else {
          setAuthMode('env');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthError('Unable to reach authentication service.');
          setAuthMode('env');
        }
      });

    return () => {
      cancelled = true;
      if (robotsMeta && previousRobots) {
        robotsMeta.content = previousRobots;
      }
      document.title = previousTitle;
    };
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!passwordInput) {
      setAuthError('Please enter the owner password.');
      return;
    }

    setIsSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setAuthError('Unable to reach authentication service.');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Incorrect password.');
        return;
      }
      setAuthToken(data.token);
      setPasswordInput('');
    } catch {
      setAuthError('Unable to verify password right now.');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleClaimPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setIsSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setAuthError('Unable to reach authentication service.');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Could not save owner password.');
        if (res.status === 409) {
          setAuthMode('claimed');
        }
        return;
      }
      setAuthToken(data.token);
      setAuthMode('claimed');
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch {
      setAuthError('Unable to configure password right now.');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleLockDesk = async () => {
    const token = authToken;
    setAuthToken(null);
    setPasswordInput('');
    setAuthError('');
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
  };

  const effectiveCategories: ManagedMenuCategory[] = useMemo(
    () => getEffectiveMenuCategories(menuState),
    [menuState]
  );

  // Order Metrics
  const totalOrdersCount = orders.length;
  const activeOrdersCount = orders.filter((o) => !isOrderTimerStopped(o)).length;
  const recordedRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + (o.subtotal || 0), 0);

  const hasRunningTimer =
    Boolean(authToken) &&
    orders.some((o) => !isOrderTimerStopped(o) && typeof o.readyDeadlineAt === 'number');

  useEffect(() => {
    if (!hasRunningTimer) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasRunningTimer]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const currentStatus = order.status ?? 'Pending';
      if (statusFilter === 'Ready') {
        if (currentStatus !== 'Out for Delivery' && currentStatus !== 'Completed') {
          return false;
        }
      } else if (statusFilter === 'Completed') {
        if (currentStatus !== 'Closed') {
          return false;
        }
      }
      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        order.address.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, orderSearch]);

  const syncOrdersFromServer = async (token: string) => {
    setIsSyncingOrders(true);
    try {
      const serverOrders = await fetchAdminOrdersFromServer(token);
      if (serverOrders) {
        const merged = upsertAdminOrdersCache(serverOrders);
        setOrders(merged);
        onStoreChanged();
      }
    } finally {
      setIsSyncingOrders(false);
    }
  };

  // Real-time Express Server + SSE sync when unlocked
  useEffect(() => {
    if (!authToken) return;
    let active = true;

    const refresh = async () => {
      const serverOrders = await fetchAdminOrdersFromServer(authToken);
      if (!active || !serverOrders) return;
      const merged = upsertAdminOrdersCache(serverOrders);
      setOrders(merged);
      onStoreChanged();
    };

    void refresh();
    const unsubscribeStream = subscribeServerSyncStream(() => {
      void refresh();
    });
    const pollInterval = window.setInterval(() => {
      void refresh();
    }, 5000);

    const handleLocalUpdate = () => {
      setOrders(loadAdminOrders());
      setShopSettings(loadShopSettings());
    };
    window.addEventListener(ORDERS_UPDATED_EVENT, handleLocalUpdate);
    window.addEventListener('storage', handleLocalUpdate);

    return () => {
      active = false;
      unsubscribeStream();
      window.clearInterval(pollInterval);
      window.removeEventListener(ORDERS_UPDATED_EVENT, handleLocalUpdate);
      window.removeEventListener('storage', handleLocalUpdate);
    };
  }, [authToken]);

  // Real-time Firebase Firestore cloud sync when signed in as verified owner email
  useEffect(() => {
    if (!authToken || !firebaseAuthReady || !isAdminEmail || !firebaseUser) return;
    setCloudSyncError('');

    const unsubOrders = subscribeAdminOrdersFromFirestore(
      (merged) => {
        setOrders(merged);
        onStoreChanged();
      },
      () => {
        setCloudSyncError('Cloud sync paused for this Google account.');
      }
    );

    const unsubSettings = subscribeSettingsFromFirestore((nextSettings) => {
      setShopSettings(nextSettings);
      onStoreChanged();
    });

    return () => {
      unsubOrders();
      unsubSettings();
    };
  }, [authToken, firebaseAuthReady, isAdminEmail, firebaseUser]);

  const handleStatusChange = (orderNumber: string, nextStatus: OrderStatus) => {
    const updated = orders.map((order) =>
      order.orderNumber === orderNumber ? { ...order, status: nextStatus } : order
    );
    setOrders(updated);
    saveAdminOrders(updated);
    const isReadyOrDone = nextStatus === 'Completed' || nextStatus === 'Out for Delivery';
    if (isReadyOrDone) {
      playLoudOrderAlert();
      vibrateOrderAlert();
    }
    onStoreChanged();

    if (authToken) {
      void updateOrderStatusOnServer(authToken, orderNumber, nextStatus);
    }
    if (isAdminEmail && firebaseUser) {
      void updateOrderStatusInFirestore(orderNumber, nextStatus).catch(() => {
        // Order may exist only in local/server queue if placed without customer Google sign-in
      });
    }
  };

  const handleCompleteScannedOrder = (scanned: {
    orderNumber: string;
    customerName: string;
    amount: number;
    hasMrp: boolean;
    orderType: 'Home Delivery' | 'Counter Pickup';
    paymentMode?: 'Cash on Delivery' | 'UPI on Delivery';
  }) => {
    const matched = orders.find(
      (o) => o.orderNumber.toUpperCase() === scanned.orderNumber.toUpperCase()
    );
    let updated: StoredOrder[];
    if (matched) {
      updated = orders.map((order) =>
        order.orderNumber.toUpperCase() === scanned.orderNumber.toUpperCase()
          ? { ...order, status: 'Closed' as OrderStatus }
          : order
      );
      setOrders(updated);
      saveAdminOrders(updated);
      onStoreChanged();

      if (authToken) {
        void updateOrderStatusOnServer(authToken, matched.orderNumber, 'Closed');
      }
      if (isAdminEmail && firebaseUser) {
        void updateOrderStatusInFirestore(matched.orderNumber, 'Closed').catch(() => {});
      }
      return;
    }

    const now = new Date();
    const closedRecord: StoredOrder = {
      orderNumber: scanned.orderNumber,
      customerName: scanned.customerName,
      phone: 'QR Verified',
      address:
        scanned.orderType === 'Counter Pickup'
          ? 'Counter Pickup — H Pocket, Sarita Vihar'
          : 'Sarita Vihar, Delhi',
      paymentMode: scanned.paymentMode ?? 'Cash on Delivery',
      orderType: scanned.orderType,
      notes: 'Closed via QR Scanner',
      items: [
        {
          key: `qr-${scanned.orderNumber}`,
          itemId: 'qr-verified',
          name: 'QR Verified Order',
          portion: 'Regular',
          unitPrice: scanned.amount,
          quantity: 1,
        },
      ],
      subtotal: scanned.amount,
      hasMrpItems: scanned.hasMrp,
      placedAt: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      placedDate: now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      status: 'Closed',
    };
    updated = [closedRecord, ...orders];
    setOrders(updated);
    saveAdminOrders(updated);
    onStoreChanged();

    if (authToken) {
      void createAdminOrderOnServer(authToken, closedRecord);
    }
    if (isAdminEmail && firebaseUser) {
      void createOrderInFirestore(closedRecord, firebaseUser.uid).catch(() => {});
    }
  };

  const handleDeleteOrder = (orderNumber: string) => {
    const updated = orders.filter((order) => order.orderNumber !== orderNumber);
    setOrders(updated);
    saveAdminOrders(updated);
    if (authToken) {
      void deleteOrderOnServer(authToken, orderNumber);
    }
    if (isAdminEmail && firebaseUser) {
      void deleteOrderInFirestore(orderNumber).catch(() => {});
    }
  };

  const handleCreateCounterOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewOrderError('');
    if (!newGuestName.trim()) {
      setNewOrderError('Enter customer name.');
      return;
    }
    const amount = Number(newOrderTotal);
    if (!Number.isFinite(amount) || amount < 0) {
      setNewOrderError('Enter a valid amount in INR.');
      return;
    }

    const now = new Date();
    const orderNumber = generateOrderNumber(now);
    const queueEstimate = computeQueueEstimate(orders, now.getTime(), 1);
    const newOrder: StoredOrder = {
      orderNumber,
      customerName: newGuestName.trim(),
      phone: newGuestPhone.trim() || 'Counter',
      address:
        newGuestType === 'Counter Pickup'
          ? 'Counter Pickup — H Pocket, Sarita Vihar'
          : newGuestAddress.trim() || 'Sarita Vihar, Delhi',
      paymentMode: 'Cash on Delivery',
      orderType: newGuestType,
      notes: 'Logged from Owner Desk',
      items: [
        {
          key: `manual-${orderNumber}`,
          itemId: 'manual-entry',
          name: newOrderSummary.trim() || 'Counter Order',
          portion: 'Regular',
          unitPrice: amount,
          quantity: 1,
        },
      ],
      subtotal: amount,
      hasMrpItems: false,
      placedAt: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      placedDate: now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      estimatedMinutes: queueEstimate.estimatedMinutes,
      readyDeadlineAt: queueEstimate.readyDeadlineAt,
      queueAheadCount: queueEstimate.queueAheadCount,
      status: 'Pending',
    };

    let finalOrder = newOrder;
    if (authToken) {
      const serverCreated = await createAdminOrderOnServer(authToken, newOrder);
      if (serverCreated) {
        finalOrder = serverCreated;
      }
    }

    const updated = [
      finalOrder,
      ...loadAdminOrders().filter((o) => o.orderNumber !== finalOrder.orderNumber),
    ];
    setOrders(updated);
    saveAdminOrders(updated);
    onStoreChanged();

    if (isAdminEmail && firebaseUser) {
      void createOrderInFirestore(finalOrder, firebaseUser.uid).catch(() => {});
    }

    setNewGuestName('');
    setNewGuestPhone('');
    setIsNewOrderOpen(false);
  };

  // Menu Editing Handlers
  const filteredMenuRows = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    const rows: { category: ManagedMenuCategory; item: ManagedMenuItem }[] = [];
    for (const cat of effectiveCategories) {
      if (menuCategoryFilter !== 'all' && cat.id !== menuCategoryFilter) continue;
      for (const item of cat.items) {
        if (q && !item.n.toLowerCase().includes(q) && !cat.name.toLowerCase().includes(q)) {
          continue;
        }
        rows.push({ category: cat, item });
      }
    }
    return rows;
  }, [effectiveCategories, menuSearch, menuCategoryFilter]);

  const handleToggleAvailability = (item: ManagedMenuItem) => {
    const nextAvailable = item.available === false ? true : false;
    const nextState: StoredMenuState = {
      ...menuState,
      overrides: {
        ...menuState.overrides,
        [item.id]: {
          ...(menuState.overrides[item.id] ?? {}),
          available: nextAvailable,
        },
      },
    };
    setMenuState(nextState);
    saveMenuState(nextState);
    onStoreChanged();
  };

  const startEditingItem = (categoryId: string, item: ManagedMenuItem) => {
    setEditingItem({ categoryId, item });
    setEditName(item.n);
    setEditHalf(item.h !== undefined ? String(item.h) : '');
    setEditFull(item.f !== undefined ? String(item.f) : '');
    setEditSingle(item.p !== undefined ? String(item.p) : '');
    setEditDesc(item.desc ?? '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editName.trim()) return;

    const patch: StoredMenuState['overrides'][string] = {
      ...(menuState.overrides[editingItem.item.id] ?? {}),
      n: editName.trim(),
      desc: editDesc.trim() || undefined,
    };

    if (editHalf.trim() !== '' && editFull.trim() !== '') {
      const hNum = Number(editHalf);
      const fNum = Number(editFull);
      if (Number.isFinite(hNum) && Number.isFinite(fNum) && hNum > 0 && fNum > 0) {
        patch.h = hNum;
        patch.f = fNum;
        delete patch.p;
      }
    } else if (editSingle.trim() !== '') {
      const pNum = Number(editSingle);
      if (Number.isFinite(pNum) && pNum > 0) {
        patch.p = pNum;
        delete patch.h;
        delete patch.f;
      }
    }

    const nextState: StoredMenuState = {
      ...menuState,
      overrides: {
        ...menuState.overrides,
        [editingItem.item.id]: patch,
      },
    };
    setMenuState(nextState);
    saveMenuState(nextState);
    onStoreChanged();
    setEditingItem(null);
  };

  const handleAddNewDish = (e: React.FormEvent) => {
    e.preventDefault();
    setAddDishError('');
    if (!addDishName.trim()) {
      setAddDishError('Please enter a dish name.');
      return;
    }

    const newId = `custom-${Date.now()}`;
    const newItem: ManagedMenuItem = {
      id: newId,
      n: addDishName.trim(),
      available: true,
      isCustom: true,
      desc: addDishDesc.trim() || undefined,
    };

    if (addPricingMode === 'half_full') {
      const hVal = Number(addHalfPrice);
      const fVal = Number(addFullPrice);
      if (!Number.isFinite(hVal) || !Number.isFinite(fVal) || hVal <= 0 || fVal <= 0) {
        setAddDishError('Enter valid Half and Full prices in INR.');
        return;
      }
      newItem.h = hVal;
      newItem.f = fVal;
    } else {
      const pVal = Number(addSinglePrice);
      if (!Number.isFinite(pVal) || pVal <= 0) {
        setAddDishError('Enter a valid price in INR.');
        return;
      }
      newItem.p = pVal;
    }

    const nextState: StoredMenuState = {
      ...menuState,
      customDishes: [
        ...menuState.customDishes,
        { categoryId: addCategoryId, item: newItem },
      ],
    };
    setMenuState(nextState);
    saveMenuState(nextState);
    onStoreChanged();

    setAddDishName('');
    setAddHalfPrice('');
    setAddFullPrice('');
    setAddSinglePrice('');
    setAddDishDesc('');
    setIsAddDishOpen(false);
  };

  const handleResetMenu = () => {
    const fresh = resetMenuState();
    setMenuState(fresh);
    onStoreChanged();
  };

  const handleUpdateSettings = (patch: Partial<ShopSettings>) => {
    const next = { ...shopSettings, ...patch };
    setShopSettings(next);
    saveShopSettings(next);
    onStoreChanged();
    if (authToken || isAdminEmail) {
      void saveSettingsToServerAndCloud(authToken, next, isAdminEmail).catch(() => {});
    }
    setSettingsSavedNotice('Saved & synced across devices');
    setTimeout(() => setSettingsSavedNotice(''), 2000);
  };

  const handleExportMenuJson = () => {
    const payload = {
      restaurant: RESTAURANT_INFO.restaurant,
      location: RESTAURANT_INFO.location,
      currency: RESTAURANT_INFO.currency,
      free_home_delivery: shopSettings.freeHomeDelivery,
      categories: effectiveCategories.map((c) => ({
        name: c.name,
        items: c.items.map((item) => ({
          n: item.n,
          ...(item.h !== undefined ? { h: item.h } : {}),
          ...(item.f !== undefined ? { f: item.f } : {}),
          ...(item.p !== undefined ? { p: item.p } : {}),
          ...(item.price_note ? { price_note: item.price_note } : {}),
          ...(item.desc ? { desc: item.desc } : {}),
          ...(item.available === false ? { available: false } : {}),
        })),
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'annapurna-menu.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalDishesCount = effectiveCategories.reduce((s, c) => s + c.items.length, 0);
  const soldOutCount = effectiveCategories.reduce(
    (s, c) => s + c.items.filter((i) => i.available === false).length,
    0
  );

  if (!authToken) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF3E3] text-[#1E1612]">
        <MadhubaniTopRibbon />

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <section
            aria-labelledby="owner-auth-heading"
            className="relative w-full max-w-md bg-[#FFFDF7] madhubani-frame p-7 sm:p-9"
          >
            <MadhubaniCorner position="top-left" />
            <MadhubaniCorner position="top-right" />
            <MadhubaniCorner position="bottom-left" />
            <MadhubaniCorner position="bottom-right" />

            <div className="text-center space-y-2 mb-6">
              <FolkLotusEmblem className="w-12 h-12 mx-auto" />
              <p className="text-xs font-semibold text-[#5A483A]">
                {RESTAURANT_INFO.restaurant} · Owner Desk
              </p>
              <h1
                id="owner-auth-heading"
                className="font-display text-3xl text-[#1E1612]"
              >
                {authMode === 'unclaimed' ? 'Set Owner Password' : 'Owner Verification'}
              </h1>
            </div>

            {authMode === 'loading' ? (
              <div className="py-8 text-center text-sm text-[#5A483A]">
                Checking security status...
              </div>
            ) : authMode === 'unclaimed' ? (
              <form onSubmit={handleClaimPassword} className="space-y-4">
                <p className="text-xs text-[#5A483A] leading-relaxed bg-[#FAF3E3] p-3 border border-[#1E1612]/20">
                  No server secret is set yet. Claim your owner password for this session, or configure <span className="font-semibold text-[#1E1612]">ADMIN_DASHBOARD_PASSWORD</span> in Secrets before sharing.
                </p>

                <div>
                  <label htmlFor="claim-password" className="block text-xs font-semibold text-[#1E1612] mb-1">
                    Owner Password
                  </label>
                  <div className="relative">
                    <input
                      id="claim-password"
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Enter password (min 6 chars)"
                      className="w-full pl-3 pr-10 py-2.5 text-sm bg-[#FAF3E3] border border-[#1E1612]/35 text-[#1E1612] focus:outline-none focus:border-[#B3261E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A483A] hover:text-[#1E1612] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="claim-confirm" className="block text-xs font-semibold text-[#1E1612] mb-1">
                    Confirm Password
                  </label>
                  <input
                    id="claim-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF3E3] border border-[#1E1612]/35 text-[#1E1612] focus:outline-none focus:border-[#B3261E]"
                  />
                </div>

                {authError ? (
                  <p role="alert" className="text-xs font-semibold text-[#B3261E]">
                    {authError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[42px] bg-[#B3261E] hover:bg-[#931E17] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>{isSubmittingAuth ? 'Saving...' : 'Save & Open Dashboard'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label htmlFor="admin-password" className="block text-xs font-semibold text-[#1E1612] mb-1">
                    Enter Owner Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      autoComplete="current-password"
                      placeholder="Enter password"
                      className="w-full pl-3 pr-10 py-2.5 text-sm bg-[#FAF3E3] border border-[#1E1612]/35 text-[#1E1612] focus:outline-none focus:border-[#B3261E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A483A] hover:text-[#1E1612] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {authError ? (
                  <p role="alert" className="text-xs font-semibold text-[#B3261E]">
                    {authError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[42px] bg-[#B3261E] hover:bg-[#931E17] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>{isSubmittingAuth ? 'Verifying...' : 'Unlock Dashboard'}</span>
                </button>
              </form>
            )}

            <div className="mt-5 pt-4 border-t border-[#1E1612]/15 text-center">
              <button
                type="button"
                onClick={onExitToCustomerView}
                className="text-xs font-semibold text-[#5A483A] hover:text-[#1E1612] hover:underline cursor-pointer"
              >
                Return to Customer Website
              </button>
            </div>
          </section>
        </main>

        <MadhubaniTopRibbon />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF3E3] text-[#1E1612] flex flex-col lg:flex-row">
      {/* Left Sidebar Navigation (256px on desktop) */}
      <aside className="lg:w-64 shrink-0 bg-[#FFFDF7] border-b lg:border-b-0 lg:border-r border-[#1E1612]/25 flex flex-col justify-between">
        <div>
          <div className="px-5 py-4 border-b border-[#1E1612]/20">
            <h1 className="font-display text-2xl text-[#1E1612]">Annapurna</h1>
            <p className="text-xs font-medium text-[#5A483A] mt-0.5">
              Owner Desk · H Pocket, Sarita Vihar
            </p>
          </div>

          <nav aria-label="Admin sections" className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#B3261E] text-[#FFFDF7]'
                  : 'text-[#1E1612] hover:bg-[#FAF3E3]'
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>Orders Queue ({orders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('scanner')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'scanner'
                  ? 'bg-[#B3261E] text-[#FFFDF7]'
                  : 'text-[#1E1612] hover:bg-[#FAF3E3]'
              }`}
            >
              <QrCode className="w-4 h-4 shrink-0" />
              <span>Scan Order QR</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'menu'
                  ? 'bg-[#B3261E] text-[#FFFDF7]'
                  : 'text-[#1E1612] hover:bg-[#FAF3E3]'
              }`}
            >
              <UtensilsCrossed className="w-4 h-4 shrink-0" />
              <span>Menu &amp; Rates ({totalDishesCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#B3261E] text-[#FFFDF7]'
                  : 'text-[#1E1612] hover:bg-[#FAF3E3]'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Kitchen Settings</span>
            </button>
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-[#1E1612]/20 space-y-2.5 text-xs text-[#5A483A]">
          <p className="font-semibold text-[#1E1612]">
            Store Status: {shopSettings.acceptingOrders ? 'Accepting Orders' : 'Paused'}
          </p>
          <p>
            Unavailable Dishes: <span className="tabular-nums font-semibold">{soldOutCount}</span>
          </p>
          <div className="pt-2 border-t border-[#1E1612]/15 space-y-2">
            <p className="font-semibold text-[#1E1612] flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-[#17594A] shrink-0" />
              <span>Multi-Device Sync: Active</span>
            </p>
            {isAdminEmail && firebaseUser ? (
              <div className="space-y-1.5">
                <p className="text-[11px] text-[#17594A] font-medium break-all">
                  Cloud Sync: {firebaseUser.email}
                </p>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="text-[11px] font-semibold text-[#B3261E] hover:underline cursor-pointer"
                >
                  Disconnect Google Cloud Sync
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full px-2.5 py-1.5 text-[11px] font-semibold border border-[#1E1612]/35 bg-[#FAF3E3] hover:bg-[#F2E5CA] text-[#1E1612] text-left cursor-pointer"
              >
                Connect Google Cloud Sync
              </button>
            )}
            {cloudSyncError || firebaseAuthError ? (
              <p className="text-[11px] text-[#B3261E]">
                {cloudSyncError || firebaseAuthError}
              </p>
            ) : null}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="bg-[#FFFDF7] border-b border-[#1E1612]/25 px-5 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-[#5A483A] truncate">
            <span>Owner Desk</span>
            <span className="mx-2">/</span>
            <span className="font-semibold text-[#1E1612]">
              {activeTab === 'orders'
                ? 'Orders Queue'
                : activeTab === 'scanner'
                  ? 'Scan Order QR'
                  : activeTab === 'menu'
                    ? 'Menu & Pricing'
                    : 'Kitchen Settings'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (authToken) void syncOrdersFromServer(authToken);
              }}
              disabled={isSyncingOrders}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] border border-[#1E1612]/40 bg-[#FFFDF7] hover:bg-[#FAF3E3] text-xs font-semibold text-[#1E1612] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingOrders ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isSyncingOrders ? 'Syncing' : 'Sync Orders'}</span>
            </button>
            <button
              type="button"
              onClick={handleLockDesk}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] border border-[#1E1612]/40 bg-[#FFFDF7] hover:bg-[#FAF3E3] text-xs font-semibold text-[#1E1612] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Desk</span>
            </button>
            <button
              type="button"
              onClick={onExitToCustomerView}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] border border-[#1E1612]/40 bg-[#FAF3E3] hover:bg-[#F2E5CA] text-xs font-semibold text-[#1E1612] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Customer View</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full space-y-6">
          {/* TAB 1: ORDERS QUEUE */}
          {activeTab === 'orders' ? (
            <>
              {/* Metrics Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-4">
                  <p className="text-xs font-medium text-[#5A483A]">Total Logged Orders</p>
                  <p className="text-2xl font-bold tabular-nums text-[#1E1612] mt-1">
                    {totalOrdersCount}
                  </p>
                </div>
                <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-4">
                  <p className="text-xs font-medium text-[#5A483A]">Active Kitchen Queue</p>
                  <p className="text-2xl font-bold tabular-nums text-[#1D3E6E] mt-1">
                    {activeOrdersCount}
                  </p>
                </div>
                <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-4">
                  <p className="text-xs font-medium text-[#5A483A]">Recorded Order Value</p>
                  <p className="text-2xl font-bold tabular-nums text-[#17594A] mt-1">
                    ₹{recordedRevenue}
                  </p>
                </div>
              </div>

              {/* Toolbar */}
              <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {(['All', 'Ready', 'Completed'] as const).map((filterOption) => (
                    <button
                      key={filterOption}
                      type="button"
                      onClick={() => setStatusFilter(filterOption)}
                      className={`px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === filterOption
                          ? 'bg-[#1E1612] text-[#FFFDF7] border-[#1E1612]'
                          : 'bg-[#FAF3E3] text-[#1E1612] border-[#1E1612]/25 hover:bg-[#F2E5CA]'
                      }`}
                    >
                      {filterOption}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <div className="relative w-52 sm:w-60">
                    <Search className="w-4 h-4 text-[#5A483A] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search order #, phone..."
                      aria-label="Search orders"
                      className="w-full pl-8 pr-3 py-1.5 min-h-[38px] bg-[#FAF3E3] border border-[#1E1612]/30 text-xs text-[#1E1612] focus:outline-none focus:border-[#B3261E]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('scanner')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] border border-[#1E1612] bg-[#FAF3E3] hover:bg-[#F2E5CA] text-[#1E1612] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Scan QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsNewOrderOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log Counter Order</span>
                  </button>
                </div>
              </div>

              {/* Quick Counter Order Form */}
              {isNewOrderOpen ? (
                <form
                  onSubmit={handleCreateCounterOrder}
                  className="bg-[#FFFDF7] border border-[#1E1612] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-[#1E1612]/15 pb-2.5">
                    <h2 className="font-display text-lg text-[#1E1612]">
                      Log Phone or Walk-In Order
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsNewOrderOpen(false)}
                      aria-label="Close new order form"
                      className="p-1 text-[#5A483A] hover:text-[#1E1612] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Customer Name</label>
                      <input
                        type="text"
                        value={newGuestName}
                        onChange={(e) => setNewGuestName(e.target.value)}
                        placeholder="e.g. Amit Verma"
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Phone</label>
                      <input
                        type="tel"
                        value={newGuestPhone}
                        onChange={(e) => setNewGuestPhone(e.target.value)}
                        placeholder="Mobile number"
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Service Type</label>
                      <select
                        value={newGuestType}
                        onChange={(e) =>
                          setNewGuestType(e.target.value as 'Home Delivery' | 'Counter Pickup')
                        }
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                      >
                        <option value="Home Delivery">Home Delivery</option>
                        <option value="Counter Pickup">Counter Pickup</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Items Summary</label>
                      <input
                        type="text"
                        value={newOrderSummary}
                        onChange={(e) => setNewOrderSummary(e.target.value)}
                        placeholder="e.g. 2x Malai Chaap Full, 4x Tawa Roti"
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Total Amount (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={newOrderTotal}
                        onChange={(e) => setNewOrderTotal(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30 tabular-nums"
                      />
                    </div>
                  </div>

                  {newGuestType === 'Home Delivery' ? (
                    <div>
                      <label className="block text-xs font-semibold mb-1">Delivery Address</label>
                      <input
                        type="text"
                        value={newGuestAddress}
                        onChange={(e) => setNewGuestAddress(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                      />
                    </div>
                  ) : null}

                  {newOrderError ? (
                    <p className="text-xs font-semibold text-[#B3261E]">{newOrderError}</p>
                  ) : null}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsNewOrderOpen(false)}
                      className="px-4 py-2 text-xs font-semibold border border-[#1E1612]/30 bg-[#FAF3E3] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold bg-[#B3261E] text-[#FFFDF7] cursor-pointer"
                    >
                      Save to Queue
                    </button>
                  </div>
                </form>
              ) : null}

              {/* Orders Table / Empty State */}
              {filteredOrders.length === 0 ? (
                <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-10 text-center">
                  <p className="font-display text-2xl text-[#1E1612]">
                    No orders in this view
                  </p>
                  <p className="text-sm text-[#5A483A] mt-1.5 max-w-md mx-auto">
                    Confirmed customer orders from the menu and walk-in orders logged from the desk appear here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsNewOrderOpen(true)}
                    className="mt-4 px-4 py-2.5 bg-[#B3261E] text-[#FFFDF7] text-xs font-semibold cursor-pointer"
                  >
                    Log First Counter Order
                  </button>
                </div>
              ) : (
                <div className="bg-[#FFFDF7] border border-[#1E1612]/25 overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[720px]">
                    <thead>
                      <tr className="border-b border-[#1E1612]/20 bg-[#FAF3E3] text-xs font-semibold text-[#5A483A]">
                        <th className="py-3 px-4">Order</th>
                        <th className="py-3 px-4">Guest &amp; Address</th>
                        <th className="py-3 px-4">Items</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E1612]/15 text-sm">
                      {filteredOrders.map((order) => {
                        const currentStatus = order.status ?? 'Pending';
                        const timerStopped = isOrderTimerStopped(order);
                        const countdown = formatCountdownRemaining(order.readyDeadlineAt, nowMs);
                        const isReadySelected =
                          currentStatus === 'Out for Delivery' || currentStatus === 'Completed';
                        const isCompletedSelected = currentStatus === 'Closed';

                        return (
                          <tr key={order.orderNumber} className="hover:bg-[#FAF3E3]/60">
                            <td className="py-3 px-4 align-top whitespace-nowrap">
                              <div className="font-semibold tabular-nums text-[#1E1612]">
                                #{order.orderNumber}
                              </div>
                              <div className="text-xs text-[#5A483A] tabular-nums">
                                {order.placedDate ? `${order.placedDate} · ` : ''}
                                {order.placedAt}
                              </div>
                            </td>
                            <td className="py-3 px-4 align-top">
                              <div className="font-semibold text-[#1E1612]">
                                {order.customerName}
                              </div>
                              <div className="text-xs text-[#5A483A] tabular-nums">
                                {order.phone} · {order.orderType}
                              </div>
                              <div className="text-xs text-[#5A483A] mt-0.5 max-w-xs truncate">
                                {order.address}
                              </div>
                            </td>
                            <td className="py-3 px-4 align-top text-xs text-[#1E1612] max-w-xs">
                              {order.items
                                .map((i) => `${i.quantity} × ${i.name} (${i.portion})`)
                                .join(', ')}
                              {order.notes ? (
                                <p className="text-[#5A483A] mt-1">Note: {order.notes}</p>
                              ) : null}
                            </td>
                            <td className="py-3 px-4 align-top text-right font-semibold tabular-nums whitespace-nowrap">
                              ₹{order.subtotal}
                              {order.hasMrpItems ? ' + MRP' : ''}
                            </td>
                            <td className="py-3 px-4 align-top">
                              {!timerStopped && order.readyDeadlineAt ? (
                                countdown.isExpired ? (
                                  <p className="text-[11px] font-semibold text-[#B3261E] max-w-[210px] leading-snug mb-1.5">
                                    Timer ended · {TIMER_EXPIRED_MESSAGE}
                                  </p>
                                ) : (
                                  <p className="text-xs font-semibold tabular-nums text-[#8F5108] mb-1.5 whitespace-nowrap">
                                    {countdown.formatted} left · Est. {order.estimatedMinutes ?? 10}m
                                    {typeof order.queueAheadCount === 'number'
                                      ? ` (${order.queueAheadCount} ahead)`
                                      : ''}
                                  </p>
                                )
                              ) : isReadySelected ? (
                                <p className="text-xs font-semibold text-[#17594A] mb-1.5 whitespace-nowrap">
                                  {getOrderStatusLabel(currentStatus, order.orderType)} · Timer stopped
                                </p>
                              ) : isCompletedSelected ? (
                                <p className="text-xs font-semibold text-[#5A483A] mb-1.5 whitespace-nowrap">
                                  Completed · Timer stopped
                                </p>
                              ) : (
                                <p className="text-xs font-semibold text-[#8F5108] mb-1.5 whitespace-nowrap">
                                  {getOrderStatusLabel(currentStatus, order.orderType)}
                                </p>
                              )}

                              <div
                                className="flex items-center gap-1.5"
                                role="group"
                                aria-label={`Status options for order ${order.orderNumber}`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleStatusChange(order.orderNumber, 'Out for Delivery')
                                  }
                                  aria-pressed={isReadySelected}
                                  className={`px-2.5 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                                    isReadySelected
                                      ? 'bg-[#17594A] text-[#FFFDF7] border-[#17594A]'
                                      : 'bg-[#FFFDF7] text-[#17594A] border-[#17594A] hover:bg-[#17594A]/10'
                                  }`}
                                >
                                  Ready
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(order.orderNumber, 'Closed')}
                                  aria-pressed={isCompletedSelected}
                                  className={`px-2.5 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                                    isCompletedSelected
                                      ? 'bg-[#1E1612] text-[#FFFDF7] border-[#1E1612]'
                                      : 'bg-[#FFFDF7] text-[#1E1612] border-[#1E1612]/40 hover:bg-[#FAF3E3]'
                                  }`}
                                >
                                  Completed
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4 align-top text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(order.orderNumber)}
                                aria-label={`Delete order ${order.orderNumber}`}
                                className="p-1.5 text-[#5A483A] hover:text-[#B3261E] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : null}

          {/* TAB 2: ORDER QR SCANNER */}
          {activeTab === 'scanner' ? (
            <AdminQrScanner
              orders={orders}
              onCompleteScannedOrder={handleCompleteScannedOrder}
              autoStartCamera
            />
          ) : null}

          {/* TAB 2: MENU & PRICING */}
          {activeTab === 'menu' ? (
            <>
              <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative w-56">
                    <Search className="w-4 h-4 text-[#5A483A] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      placeholder="Filter dishes..."
                      aria-label="Filter dishes in admin"
                      className="w-full pl-8 pr-3 py-1.5 min-h-[38px] bg-[#FAF3E3] border border-[#1E1612]/30 text-xs text-[#1E1612]"
                    />
                  </div>

                  <select
                    aria-label="Filter by menu category"
                    value={menuCategoryFilter}
                    onChange={(e) => setMenuCategoryFilter(e.target.value)}
                    className="px-3 py-1.5 min-h-[38px] bg-[#FAF3E3] border border-[#1E1612]/30 text-xs font-semibold text-[#1E1612]"
                  >
                    <option value="all">All Categories (11)</option>
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetMenu}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] border border-[#1E1612]/35 bg-[#FAF3E3] hover:bg-[#F2E5CA] text-xs font-semibold text-[#1E1612] whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Board Rates</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddDishOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Dish</span>
                  </button>
                </div>
              </div>

              {/* Add Dish Form */}
              {isAddDishOpen ? (
                <form
                  onSubmit={handleAddNewDish}
                  className="bg-[#FFFDF7] border border-[#1E1612] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-[#1E1612]/15 pb-2">
                    <h2 className="font-display text-lg text-[#1E1612]">Add New Dish to Menu</h2>
                    <button
                      type="button"
                      onClick={() => setIsAddDishOpen(false)}
                      aria-label="Close add dish form"
                      className="p-1 text-[#5A483A] hover:text-[#1E1612] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Category</label>
                      <select
                        value={addCategoryId}
                        onChange={(e) => setAddCategoryId(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                      >
                        {MENU_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Dish Name</label>
                      <input
                        type="text"
                        value={addDishName}
                        onChange={(e) => setAddDishName(e.target.value)}
                        placeholder="e.g. Special Tandoori Chaap"
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Pricing Style</label>
                      <select
                        value={addPricingMode}
                        onChange={(e) => setAddPricingMode(e.target.value as 'half_full' | 'single')}
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                      >
                        <option value="half_full">Half &amp; Full</option>
                        <option value="single">Single Price</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {addPricingMode === 'half_full' ? (
                      <>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Half Price (₹)</label>
                          <input
                            type="number"
                            value={addHalfPrice}
                            onChange={(e) => setAddHalfPrice(e.target.value)}
                            placeholder="100"
                            className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Full Price (₹)</label>
                          <input
                            type="number"
                            value={addFullPrice}
                            onChange={(e) => setAddFullPrice(e.target.value)}
                            placeholder="180"
                            className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30 tabular-nums"
                          />
                        </div>
                      </>
                    ) : (
                      <div>
                        <label className="block text-xs font-semibold mb-1">Rate (₹)</label>
                        <input
                          type="number"
                          value={addSinglePrice}
                          onChange={(e) => setAddSinglePrice(e.target.value)}
                          placeholder="120"
                          className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30 tabular-nums"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold mb-1">Short Note (Optional)</label>
                      <input
                        type="text"
                        value={addDishDesc}
                        onChange={(e) => setAddDishDesc(e.target.value)}
                        placeholder="Optional description"
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                      />
                    </div>
                  </div>

                  {addDishError ? (
                    <p className="text-xs font-semibold text-[#B3261E]">{addDishError}</p>
                  ) : null}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddDishOpen(false)}
                      className="px-4 py-2 text-xs font-semibold border border-[#1E1612]/30 bg-[#FAF3E3] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold bg-[#B3261E] text-[#FFFDF7] cursor-pointer"
                    >
                      Add to Menu
                    </button>
                  </div>
                </form>
              ) : null}

              {/* Inline Edit Panel */}
              {editingItem ? (
                <form
                  onSubmit={handleSaveEdit}
                  className="bg-[#FFFDF7] border border-[#1E1612] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-[#1E1612]/15 pb-2">
                    <h2 className="font-display text-lg text-[#1E1612]">
                      Edit Rate — {editingItem.item.n}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingItem(null)}
                      aria-label="Close edit dish form"
                      className="p-1 text-[#5A483A] hover:text-[#1E1612] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Dish Name</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                      />
                    </div>
                    {editingItem.item.h !== undefined || editingItem.item.f !== undefined ? (
                      <>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Half (₹)</label>
                          <input
                            type="number"
                            value={editHalf}
                            onChange={(e) => setEditHalf(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Full (₹)</label>
                          <input
                            type="number"
                            value={editFull}
                            onChange={(e) => setEditFull(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30 tabular-nums"
                          />
                        </div>
                      </>
                    ) : editingItem.item.p !== undefined ? (
                      <div>
                        <label className="block text-xs font-semibold mb-1">Rate (₹)</label>
                        <input
                          type="number"
                          value={editSingle}
                          onChange={(e) => setEditSingle(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30 tabular-nums"
                        />
                      </div>
                    ) : null}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Description (Optional)</label>
                    <input
                      type="text"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/30"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingItem(null)}
                      className="px-4 py-2 text-xs font-semibold border border-[#1E1612]/30 bg-[#FAF3E3] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold bg-[#17594A] text-[#FFFDF7] cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              ) : null}

              {/* High-Density Menu Pricing Table */}
              <div className="bg-[#FFFDF7] border border-[#1E1612]/25 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[#1E1612]/20 bg-[#FAF3E3] text-xs font-semibold text-[#5A483A]">
                      <th className="py-3 px-4">Dish Name</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Half</th>
                      <th className="py-3 px-4 text-right">Full / Rate</th>
                      <th className="py-3 px-4">Stock</th>
                      <th className="py-3 px-4 text-right">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E1612]/12 text-sm">
                    {filteredMenuRows.map(({ category, item }) => {
                      const isAvailable = item.available !== false;
                      return (
                        <tr key={item.id} className="hover:bg-[#FAF3E3]/55">
                          <td className="py-2.5 px-4 font-medium text-[#1E1612]">
                            {item.n}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-[#5A483A]">
                            {category.name}
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums text-[#1E1612]">
                            {item.h !== undefined ? `₹${item.h}` : '—'}
                          </td>
                          <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-[#1E1612]">
                            {item.f !== undefined
                              ? `₹${item.f}`
                              : item.p !== undefined
                                ? `₹${item.p}`
                                : item.price_note || 'On MRP'}
                          </td>
                          <td className="py-2.5 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleAvailability(item)}
                              className={`px-2.5 py-1 text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                                isAvailable
                                  ? 'border-[#17594A] text-[#17594A] bg-[#FFFDF7] hover:bg-[#17594A] hover:text-[#FFFDF7]'
                                  : 'border-[#B3261E] text-[#B3261E] bg-[#FAF3E3] hover:bg-[#B3261E] hover:text-[#FFFDF7]'
                              }`}
                            >
                              {isAvailable ? 'Available' : 'Sold Out'}
                            </button>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => startEditingItem(category.id, item)}
                              className="px-2.5 py-1 text-xs font-semibold border border-[#1E1612]/30 bg-[#FAF3E3] hover:bg-[#F2E5CA] cursor-pointer"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}

          {/* TAB 3: KITCHEN SETTINGS */}
          {activeTab === 'settings' ? (
            <div className="bg-[#FFFDF7] border border-[#1E1612]/25 p-6 max-w-2xl space-y-6">
              <div className="border-b border-[#1E1612]/15 pb-3 flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl text-[#1E1612]">Kitchen &amp; Delivery Settings</h2>
                  <p className="text-xs text-[#5A483A] mt-0.5">
                    Updates apply immediately on this browser to the live customer menu.
                  </p>
                </div>
                {settingsSavedNotice ? (
                  <span className="text-xs font-semibold text-[#17594A]">
                    {settingsSavedNotice}
                  </span>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-4 py-2 border-b border-[#1E1612]/12">
                <div>
                  <p className="text-sm font-semibold text-[#1E1612]">Accept Online Orders</p>
                  <p className="text-xs text-[#5A483A]">
                    Pause incoming customer orders during rush hours or closing time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSettings({ acceptingOrders: !shopSettings.acceptingOrders })
                  }
                  className={`px-4 py-2 min-w-[110px] text-xs font-semibold border cursor-pointer ${
                    shopSettings.acceptingOrders
                      ? 'bg-[#17594A] text-[#FFFDF7] border-[#17594A]'
                      : 'bg-[#FAF3E3] text-[#B3261E] border-[#B3261E]'
                  }`}
                >
                  {shopSettings.acceptingOrders ? 'Open' : 'Paused'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 py-2 border-b border-[#1E1612]/12">
                <div>
                  <p className="text-sm font-semibold text-[#1E1612]">Free Home Delivery</p>
                  <p className="text-xs text-[#5A483A]">
                    Display Free Home Delivery for Sarita Vihar orders.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSettings({ freeHomeDelivery: !shopSettings.freeHomeDelivery })
                  }
                  className={`px-4 py-2 min-w-[110px] text-xs font-semibold border cursor-pointer ${
                    shopSettings.freeHomeDelivery
                      ? 'bg-[#17594A] text-[#FFFDF7] border-[#17594A]'
                      : 'bg-[#FAF3E3] text-[#1E1612] border-[#1E1612]/35'
                  }`}
                >
                  {shopSettings.freeHomeDelivery ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div className="space-y-2">
                <label htmlFor="kitchen-notice" className="block text-sm font-semibold text-[#1E1612]">
                  Menu Notice Line (Optional)
                </label>
                <p className="text-xs text-[#5A483A]">
                  Leave blank to hide, or enter a short note shown at the top of the menu card (e.g. timings or special updates).
                </p>
                <div className="flex gap-2">
                  <input
                    id="kitchen-notice"
                    type="text"
                    value={shopSettings.kitchenNotice}
                    onChange={(e) => handleUpdateSettings({ kitchenNotice: e.target.value })}
                    placeholder="e.g. Open 12:00 PM – 11:00 PM · Fresh Tandoor Ready"
                    className="flex-1 px-3 py-2 text-sm bg-[#FAF3E3] border border-[#1E1612]/35 text-[#1E1612]"
                  />
                  {shopSettings.kitchenNotice ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateSettings({ kitchenNotice: '' })}
                      className="px-3 py-2 text-xs font-semibold border border-[#1E1612]/35 bg-[#FAF3E3] cursor-pointer"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="pt-2 border-t border-[#1E1612]/15 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#1E1612]">Download Menu Backup</p>
                  <p className="text-xs text-[#5A483A]">
                    Export current categories, dishes, and updated rates as JSON.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportMenuJson}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] border border-[#1E1612] bg-[#FAF3E3] hover:bg-[#F2E5CA] text-xs font-semibold text-[#1E1612] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Export Menu JSON</span>
                </button>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
