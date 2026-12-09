import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search, Plus, Package, Truck, MessageSquare, Users, LayoutDashboard,
  Pencil, Trash2, Check, X, Copy, Send, Flame, Rocket, Star,
  ShieldCheck, AlertTriangle, Download, Upload, Grid, List,
  ExternalLink, Phone, CheckCircle2, Film, Server, Link2, RefreshCw,
} from 'lucide-react';
import {
  pbApi, getPbUrl, updatePbUrl, resetPbUrlToAuto, checkPbHealth,
  upsertById, removeById, mapSettings, mapInventory, mapOrder,
  mapCustomer, mapAuraLedger, mapReel, mapDmThread,
  type InventoryItem, type OrderItem, type CustomerItem,
  type AuraLedgerItem, type ReelItem, type DmThreadItem,
} from './pb';
import {
  GENDERS, DISTRICTS, STATUS_META, SOURCE_META,
  getWeekNumber, extractReelCode, extractIgUrlFromText, isThreadUnanswered,
  isArabicText, formatSYP, getDistrict, getInitials, normalizeHandle, getAuraTier,
  CurrencyInput, type SaleFormState, type PieceFormState, type BoostFormState,
  type NewReelFormState, type ReelStatsDraft, type ManualAuraFormState,
  type EditCustomerFormState, type EditOrderFormState, type EditAuraEntryFormState,
  type ToastState,
} from './shared';
import { AppModals } from './Modals';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [igSubTab, setIgSubTab] = useState<'inbox' | 'reels'>('inbox');

  // --- POCKETBASE CONNECTION ---
  const [pbUrl, setPbUrl] = useState(() => getPbUrl());
  const [pbOnline, setPbOnline] = useState(false);
  const [pbLoading, setPbLoading] = useState(true);
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [serverUrlDraft, setServerUrlDraft] = useState(() => getPbUrl());
  const [igConnectModalOpen, setIgConnectModalOpen] = useState(false);

  // --- SETTINGS (SYNCED TO POCKETBASE) ---
  const [fxRate, setFxRate] = useState(14500);
  const [editingFx, setEditingFx] = useState(false);
  const [fxDraft, setFxDraft] = useState('14500');
  const [totalBudgetCapUsd, setTotalBudgetCapUsd] = useState('200');
  const [editingTotalCap, setEditingTotalCap] = useState(false);
  const [adBudgetCapUsd, setAdBudgetCapUsd] = useState('40');
  const [editingAdCap, setEditingAdCap] = useState(false);

  // --- CENTRAL STATE ---
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [reels, setReels] = useState<ReelItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [auraLedger, setAuraLedger] = useState<AuraLedgerItem[]>([]);
  const [dmThreads, setDmThreads] = useState<DmThreadItem[]>([]);

  // --- MODALS & UI FEEDBACK ---
  const [toast, setToast] = useState<ToastState | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const cmdInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [deleteOrderTarget, setDeleteOrderTarget] = useState<OrderItem | null>(null);

  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [saleForm, setSaleForm] = useState<SaleFormState>({
    itemId: '', priceUsd: '', deliveryFeeUsd: '1.5', igHandle: '', phone: '+963 9', district: 'Mezzeh',
    customDistrict: '', arabicAddress: '', deliveryLoop: 'thursday', assignedCourier: 'Omar',
    customCourierName: '', source: 'ig_dm', sourceReelId: '', isHold: false,
  });

  const [pieceModalOpen, setPieceModalOpen] = useState(false);
  const [editingPieceId, setEditingPieceId] = useState<string | null>(null);
  const [pieceForm, setPieceForm] = useState<PieceFormState>({
    title: '', brand: '', category: 'Hoodie', gender: 'Unisex', weekNumber: '1', size: 'L',
    pitToPitCm: '58', lengthCm: '70', condition: '9/10', costUsd: '5', priceUsd: '16',
    washed: true, steamed: true, hasFlaws: false, status: 'available',
    photoPreview: '', photoFile: null, photoCleared: false,
    linkedReelId: '', linkedPostUrl: '',
  });
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // --- TAB FILTERS ---
  const [ovSearch, setOvSearch] = useState('');
  const [ovStatusFilter, setOvStatusFilter] = useState('all');

  const [invBatchFilter, setInvBatchFilter] = useState('All Weeks');
  const [invStatusFilter, setInvStatusFilter] = useState('all');
  const [invGenderFilter, setInvGenderFilter] = useState('All');
  const [invSearch, setInvSearch] = useState('');
  const [invViewMode, setInvViewMode] = useState<'grid' | 'table'>('grid');

  const [deliveryLoop, setDeliveryLoop] = useState('thursday');
  const [delSearch, setDelSearch] = useState('');
  const [delStatusFilter, setDelStatusFilter] = useState('all');
  const [cancelPromptOrderId, setCancelPromptOrderId] = useState<string | null>(null);

  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [showOrderPanel, setShowOrderPanel] = useState(true);
  const [dmFilter, setDmFilter] = useState('all');
  const [dmSearch, setDmSearch] = useState('');
  const [dmInput, setDmInput] = useState('');
  const [inboxOrderForm, setInboxOrderForm] = useState<Omit<SaleFormState, 'isHold'>>({
    itemId: '', priceUsd: '', deliveryFeeUsd: '1.5', igHandle: '', phone: '+963 9',
    district: 'Mezzeh', customDistrict: '', arabicAddress: '',
    deliveryLoop: 'thursday', assignedCourier: 'Omar', customCourierName: '',
    source: 'ig_dm', sourceReelId: '',
  });

  const [reelFilter, setReelFilter] = useState('all');
  const [boostModalOpen, setBoostModalOpen] = useState(false);
  const [boostForm, setBoostForm] = useState<BoostFormState>({ reelId: '', amountUsd: '', note: '' });
  const [selectedReelId, setSelectedReelId] = useState<string | null>(null);
  const [editingReelStats, setEditingReelStats] = useState(false);
  const [reelStatsDraft, setReelStatsDraft] = useState<ReelStatsDraft>({ title: '', reach: '', saves: '', shares: '', dms: '' });
  const [newReelModalOpen, setNewReelModalOpen] = useState(false);
  const [newReelForm, setNewReelForm] = useState<NewReelFormState>({ title: '', reelUrl: '' });

  const [custSearch, setCustSearch] = useState('');
  const [custFilter, setCustFilter] = useState('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [clientDrawerTab, setClientDrawerTab] = useState<'purchases' | 'ledger'>('purchases');
  const [manualAuraOpen, setManualAuraOpen] = useState(false);
  const [manualAuraForm, setManualAuraForm] = useState<ManualAuraFormState>({
    customerId: '', points: '300', reasonPreset: 'Unboxing Story Tag', customReason: '',
  });

  const [editCustomerForm, setEditCustomerForm] = useState<EditCustomerFormState | null>(null);
  const [deleteCustomerTarget, setDeleteCustomerTarget] = useState<CustomerItem | null>(null);
  const [deleteCustomerWithOrders, setDeleteCustomerWithOrders] = useState(false);
  const [editOrderForm, setEditOrderForm] = useState<EditOrderFormState | null>(null);
  const [editAuraForm, setEditAuraForm] = useState<EditAuraEntryFormState | null>(null);

  const showToast = useCallback((msg: string, type: ToastState['type'] = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast((cur) => (cur?.msg === msg ? null : cur)), 3200);
  }, []);

  // ============================================================================
  // POCKETBASE INITIAL LOAD + REALTIME SUBSCRIPTIONS
  // ============================================================================
  const syncFromPocketBase = useCallback(async (silent = false) => {
    if (!silent) setPbLoading(true);
    try {
      const ok = await checkPbHealth();
      if (!ok) {
        setPbOnline(false);
        return false;
      }
      const data = await pbApi.loadAll();
      setInventory(data.inventory);
      setOrders(data.orders);
      setCustomers(data.customers);
      setAuraLedger(data.auraLedger);
      setReels(data.reels);
      setDmThreads(data.dmThreads);
      if (data.settings) {
        setFxRate(data.settings.fxRate);
        setFxDraft(String(data.settings.fxRate));
        setAdBudgetCapUsd(String(data.settings.adBudgetCapUsd));
        setTotalBudgetCapUsd(String(data.settings.totalBudgetCapUsd));
      }
      setPbOnline(true);
      return true;
    } catch {
      setPbOnline(false);
      return false;
    } finally {
      if (!silent) setPbLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let unsub: (() => Promise<void>) | null = null;

    const connect = async () => {
      const connected = await syncFromPocketBase();
      if (!active || !connected) return;
      try {
        unsub = await pbApi.subscribeAll((col, e) => {
          if (!active) return;
          setPbOnline(true);
          if (col === 'settings' && e.action !== 'delete') {
            const s = mapSettings(e.record);
            if (s) {
              setFxRate(s.fxRate);
              setAdBudgetCapUsd(String(s.adBudgetCapUsd));
              setTotalBudgetCapUsd(String(s.totalBudgetCapUsd));
            }
          } else if (col === 'inventory') {
            setInventory((prev) => (e.action === 'delete' ? removeById(prev, e.record.id) : upsertById(prev, mapInventory(e.record))));
          } else if (col === 'orders') {
            setOrders((prev) => (e.action === 'delete' ? removeById(prev, e.record.id) : upsertById(prev, mapOrder(e.record))));
          } else if (col === 'customers') {
            setCustomers((prev) => (e.action === 'delete' ? removeById(prev, e.record.id) : upsertById(prev, mapCustomer(e.record))));
          } else if (col === 'aura_ledger') {
            setAuraLedger((prev) => (e.action === 'delete' ? removeById(prev, e.record.id) : upsertById(prev, mapAuraLedger(e.record))));
          } else if (col === 'reels') {
            setReels((prev) => (e.action === 'delete' ? removeById(prev, e.record.id) : upsertById(prev, mapReel(e.record))));
          } else if (col === 'dm_threads') {
            setDmThreads((prev) => (e.action === 'delete' ? removeById(prev, e.record.id) : upsertById(prev, mapDmThread(e.record))));
          }
        });
      } catch {
        setPbOnline(false);
      }
    };

    void connect();
    const healthTimer = setInterval(async () => {
      const ok = await checkPbHealth();
      if (active) setPbOnline(ok);
    }, 15000);

    return () => {
      active = false;
      clearInterval(healthTimer);
      if (unsub) void unsub();
    };
  }, [pbUrl, syncFromPocketBase]);

  const saveSettings = async (patch: { fxRate?: number; adPoolUsd?: number; totalBudgetCapUsd?: number }) => {
    try {
      await pbApi.settings.upsertGlobal(patch);
    } catch {
      showToast('PocketBase offline — could not save setting', 'error');
    }
  };

  // --- SERVER URL SWITCHER ---
  const handleSaveServerUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = await updatePbUrl(serverUrlDraft);
    setPbUrl(next);
    setServerModalOpen(false);
    showToast(`Connecting to ${next}...`);
  };

  const handleResetServerUrl = async () => {
    const auto = await resetPbUrlToAuto();
    setPbUrl(auto);
    setServerUrlDraft(auto);
    setServerModalOpen(false);
    showToast(`Auto-detected server: ${auto}`);
  };

  // --- EXPORT / IMPORT / RESET ---
  const handleExportBackup = () => {
    try {
      const payload = {
        app: 'AOORa Store', version: '2.5-pb', exportedAt: new Date().toISOString(),
        fxRate, totalBudgetCapUsd, adBudgetCapUsd,
        inventory, orders, customers, auraLedger, reels, dmThreads,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aoora-store-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Exported aoora-store-backup-${dateStr}.json`);
    } catch {
      showToast('Failed to export backup file', 'error');
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(String(reader.result || '{}'));
        if (!data || typeof data !== 'object') throw new Error('Invalid JSON');
        if (Number(data.fxRate) >= 1000) {
          setFxRate(Number(data.fxRate));
          await saveSettings({
            fxRate: Number(data.fxRate),
            totalBudgetCapUsd: Number(data.totalBudgetCapUsd) || 200,
            adPoolUsd: Number(data.adBudgetCapUsd) || 40,
          });
        }
        const reelMap = new Map<string, string>();
        if (Array.isArray(data.reels)) {
          for (const r of data.reels) {
            const c = await pbApi.reels.create({
              code: r.code || '', title: r.title || 'Imported Reel', reelUrl: r.reelUrl || '',
              reelCode: r.reelCode || '', syncState: r.syncState || 'awaiting_ig_sync',
              status: r.status || 'organic', spendUsd: Number(r.spendUsd) || 0,
              reach: Number(r.reach) || 0, saves: Number(r.saves) || 0,
              shares: Number(r.shares) || 0, dms: Number(r.dms) || 0,
              boostHistory: Array.isArray(r.boostHistory) ? r.boostHistory : [],
            });
            if (r.id) reelMap.set(r.id, c.id);
          }
        }
        const itemMap = new Map<string, string>();
        if (Array.isArray(data.inventory)) {
          for (const it of data.inventory) {
            const c = await pbApi.inventory.create({
              sku: it.sku || '#AOR-0101', title: it.title || 'Imported Piece',
              brand: it.brand || 'Archive', category: it.category || 'Other',
              gender: it.gender || 'Unisex', weekNumber: getWeekNumber(it),
              size: it.size || 'L', pitToPitCm: Number(it.pitToPitCm) || 56,
              lengthCm: Number(it.lengthCm) || 68, condition: it.condition || '9/10',
              costUsd: Number(it.costUsd) || 0, priceUsd: Number(it.priceUsd) || 0,
              washed: Boolean(it.washed), steamed: Boolean(it.steamed), hasFlaws: Boolean(it.hasFlaws),
              status: it.status || 'available',
              linkedReelId: (it.linkedReelId && reelMap.get(it.linkedReelId)) || '',
              linkedPostUrl: it.linkedPostUrl || '',
            });
            if (it.id) itemMap.set(it.id, c.id);
          }
        }
        const custMap = new Map<string, string>();
        if (Array.isArray(data.customers)) {
          for (const c of data.customers) {
            const created = await pbApi.customers.create({
              igHandle: normalizeHandle(c.igHandle || '@client'), name: c.name || '',
              phone: c.phone || '+963 9', district: c.district || 'Mezzeh',
              arabicAddress: c.arabicAddress || '', auraPoints: Number(c.auraPoints) || 0,
              noShowCount: Number(c.noShowCount) || 0,
            });
            if (c.id) custMap.set(c.id, created.id);
          }
        }
        if (Array.isArray(data.orders)) {
          for (const o of data.orders) {
            await pbApi.orders.create({
              orderCode: o.orderCode || o.id || 'ORD-1001',
              itemId: (o.itemId && itemMap.get(o.itemId)) || '',
              customerId: (o.customerId && custMap.get(o.customerId)) || '',
              igHandle: o.igHandle || '', phone: o.phone || '',
              district: o.district || 'Mezzeh', customDistrict: o.customDistrict || '',
              arabicAddress: o.arabicAddress || '', priceUsd: Number(o.priceUsd) || 0,
              deliveryFeeUsd: Number(o.deliveryFeeUsd) || 0, deliveryLoop: o.deliveryLoop || 'thursday',
              assignedCourier: o.assignedCourier || 'Omar', customCourierName: o.customCourierName || '',
              status: o.status || 'confirmed', source: o.source || 'ig_dm',
              sourceReelId: (o.sourceReelId && reelMap.get(o.sourceReelId)) || '',
              pingSent: Boolean(o.pingSent), pingConfirmed: Boolean(o.pingConfirmed), loggedBy: '',
            });
          }
        }
        if (Array.isArray(data.auraLedger)) {
          for (const al of data.auraLedger) {
            await pbApi.aura_ledger.create({
              customerId: (al.customerId && custMap.get(al.customerId)) || '',
              orderId: al.orderId || '', points: Number(al.points) || 0,
              reason: al.reason || 'Imported Aura', loggedBy: '',
            });
          }
        }
        await syncFromPocketBase(true);
        showToast('Backup imported into PocketBase');
      } catch {
        showToast('Failed to import backup into PocketBase', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetAllData = async () => {
    try {
      await Promise.all([
        ...orders.map((o) => pbApi.orders.remove(o.id)),
        ...inventory.map((i) => pbApi.inventory.remove(i.id)),
        ...customers.map((c) => pbApi.customers.remove(c.id)),
        ...auraLedger.map((a) => pbApi.aura_ledger.remove(a.id)),
        ...reels.map((r) => pbApi.reels.remove(r.id)),
        ...dmThreads.map((t) => pbApi.dm_threads.remove(t.id)),
      ]);
      setInventory([]); setOrders([]); setCustomers([]); setAuraLedger([]); setReels([]); setDmThreads([]);
      setSelectedThreadId(null); setSelectedCustomerId(null); setSelectedReelId(null);
      setResetConfirmOpen(false);
      showToast('All PocketBase records cleared', 'warn');
    } catch {
      showToast('Failed to clear PocketBase records', 'error');
    }
  };

  // --- SYNC INBOX INSPECTOR ---
  const selectedThread = useMemo(
    () => dmThreads.find((t) => t.id === selectedThreadId) || null,
    [dmThreads, selectedThreadId]
  );

  useEffect(() => {
    if (!selectedThread) return;
    const cust = customers.find((c) => c.igHandle.toLowerCase() === selectedThread.igHandle.toLowerCase());
    const firstAvail = inventory.find((i) => i.status === 'available');
    const isFreeDel = (cust?.auraPoints || 0) >= 1500;
    const distKey = cust?.district || selectedThread.district || 'Mezzeh';
    const isKnownDist = DISTRICTS.some((d) => d.key === distKey);
    setInboxOrderForm({
      itemId: firstAvail ? firstAvail.id : '',
      priceUsd: firstAvail ? String(firstAvail.priceUsd) : '',
      deliveryFeeUsd: isFreeDel ? '0' : '1.5',
      igHandle: selectedThread.igHandle,
      phone: cust?.phone || selectedThread.phone || '+963 9',
      district: isKnownDist ? distKey : 'Custom',
      customDistrict: isKnownDist ? '' : distKey,
      arabicAddress: cust?.arabicAddress || selectedThread.arabicAddress || '',
      deliveryLoop: 'thursday',
      assignedCourier: 'Omar',
      customCourierName: '',
      source: selectedThread.source || 'ig_dm',
      sourceReelId: selectedThread.sourceReelId || '',
    });
  }, [selectedThreadId, dmThreads.length, customers, inventory]);

  // --- AURA ACTIONS ---
  const awardAura = async ({
    customerId, igHandle, points, reason, orderId = '',
  }: { customerId?: string; igHandle?: string; points: number; reason: string; orderId?: string }) => {
    const pts = Number(points) || 0;
    if (!pts) return;
    const normHandle = normalizeHandle(igHandle || '');
    const existing = customers.find(
      (c) => (customerId && c.id === customerId) || (normHandle && c.igHandle.toLowerCase() === normHandle.toLowerCase())
    );
    try {
      let targetId = existing?.id || '';
      if (existing) {
        const updatedCust = await pbApi.customers.update(existing.id, { auraPoints: Math.max(0, existing.auraPoints + pts) });
        setCustomers((prev) => upsertById(prev, updatedCust));
      } else if (normHandle) {
        const createdCust = await pbApi.customers.create({
          igHandle: normHandle, name: '', phone: '+963 9', district: 'Mezzeh',
          arabicAddress: '', auraPoints: Math.max(0, pts), noShowCount: 0,
        });
        targetId = createdCust.id;
        setCustomers((prev) => upsertById(prev, createdCust));
      } else {
        return;
      }
      const ledgerRec = await pbApi.aura_ledger.create({
        customerId: targetId, orderId, points: pts, reason: reason || 'Aura Adjustment', loggedBy: '',
      });
      setAuraLedger((prev) => upsertById(prev, ledgerRec));
      showToast(`${pts > 0 ? `+${pts}` : pts} Aura logged for ${existing?.igHandle || normHandle}`);
    } catch {
      showToast('Failed to save Aura entry to PocketBase', 'error');
    }
  };

  const redeemAuraPerk = async (cust: CustomerItem) => {
    const tier = getAuraTier(cust.auraPoints);
    const perkLabel = cust.auraPoints >= 6000
      ? 'Redeemed Tier 3 Exclusive Vault Reward'
      : cust.auraPoints >= 3000
        ? 'Redeemed Tier 2 15% Off / Mystery Piece'
        : cust.auraPoints >= 1500
          ? 'Redeemed Tier 1 Free Damascus Delivery'
          : 'Not enough Aura for Tier 1 (need 1,500)';
    if (cust.auraPoints < 1500) {
      showToast(perkLabel, 'warn');
      return;
    }
    try {
      const ledgerRec = await pbApi.aura_ledger.create({
        customerId: cust.id, orderId: '', points: 0, reason: `${perkLabel} (${tier.tier})`, loggedBy: '',
      });
      setAuraLedger((prev) => upsertById(prev, ledgerRec));
      showToast(`${perkLabel} for ${cust.igHandle}`);
    } catch {
      showToast('Failed to record perk redemption', 'error');
    }
  };

  // --- ORDER CREATION / DELIVERY / DELETE ---
  const createOrder = async (payload: SaleFormState) => {
    const item = inventory.find((i) => i.id === payload.itemId);
    if (!item) { showToast('Select an available 1-of-1 piece first', 'error'); return false; }
    if (item.status !== 'available') { showToast(`${item.sku} is already ${item.status} — cannot double-book`, 'error'); return false; }
    const handle = normalizeHandle(payload.igHandle);
    if (!handle || !payload.phone?.trim() || !payload.arabicAddress?.trim()) {
      showToast('Customer @handle, phone, and Arabic address are required', 'error');
      return false;
    }
    const price = Number(payload.priceUsd);
    if (Number.isNaN(price) || price <= 0) { showToast('Enter a valid selling price', 'error'); return false; }
    const delFee = Math.max(0, Number(payload.deliveryFeeUsd) || 0);
    const finalDistrict = payload.district === 'Custom' ? (payload.customDistrict?.trim() || 'Custom') : payload.district;

    try {
      const existingCust = customers.find((c) => c.igHandle.toLowerCase() === handle.toLowerCase());
      let customerId: string;
      if (existingCust) {
        const updated = await pbApi.customers.update(existingCust.id, {
          phone: payload.phone.trim(), district: finalDistrict, arabicAddress: payload.arabicAddress.trim(),
        });
        customerId = updated.id;
        setCustomers((prev) => upsertById(prev, updated));
      } else {
        const created = await pbApi.customers.create({
          igHandle: handle, name: '', phone: payload.phone.trim(), district: finalDistrict,
          arabicAddress: payload.arabicAddress.trim(), auraPoints: 0, noShowCount: 0,
        });
        customerId = created.id;
        setCustomers((prev) => upsertById(prev, created));
      }

      const updatedPiece = await pbApi.inventory.update(item.id, { status: 'reserved' });
      setInventory((prev) => upsertById(prev, updatedPiece));

      const orderCode = `ORD-${1001 + orders.length}`;
      const newOrder = await pbApi.orders.create({
        orderCode, itemId: item.id, customerId, igHandle: handle, phone: payload.phone.trim(),
        district: payload.district, customDistrict: payload.district === 'Custom' ? (payload.customDistrict?.trim() || '') : '',
        arabicAddress: payload.arabicAddress.trim(), priceUsd: Number(price.toFixed(2)),
        deliveryFeeUsd: Number(delFee.toFixed(2)), deliveryLoop: payload.deliveryLoop || 'thursday',
        assignedCourier: payload.assignedCourier || 'Omar',
        customCourierName: payload.assignedCourier === 'Custom' ? (payload.customCourierName?.trim() || 'Courier') : '',
        status: payload.isHold ? 'pending' : 'confirmed', source: payload.source || 'ig_dm',
        sourceReelId: payload.source === 'ig_boosted_reel' ? (payload.sourceReelId || item.linkedReelId || '') : (item.linkedReelId || ''),
        pingSent: false, pingConfirmed: false, loggedBy: '',
      });
      setOrders((prev) => upsertById(prev, newOrder));
      showToast(`${orderCode} booked (${item.sku} locked for ${newOrder.deliveryLoop} delivery)`);
      return true;
    } catch {
      showToast('Failed to book order in PocketBase', 'error');
      return false;
    }
  };

  const markOrderDelivered = async (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status === 'delivered') return;
    try {
      const updatedOrder = await pbApi.orders.update(order.id, { status: 'delivered' });
      setOrders((prev) => upsertById(prev, updatedOrder));
      const item = inventory.find((i) => i.id === order.itemId);
      if (item) {
        const updatedPiece = await pbApi.inventory.update(item.id, { status: 'sold' });
        setInventory((prev) => upsertById(prev, updatedPiece));
      }
      await awardAura({
        customerId: order.customerId, igHandle: order.igHandle, points: 500, orderId: order.id,
        reason: `Delivered & Paid: ${item ? `${item.title} (${item.sku})` : order.orderCode}`,
      });
    } catch {
      showToast('Failed to mark order delivered', 'error');
    }
  };

  const cancelOrNoShowOrder = async (orderId: string, mode: 'cancelled' | 'no_show') => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    try {
      const updatedOrder = await pbApi.orders.update(order.id, { status: mode });
      setOrders((prev) => upsertById(prev, updatedOrder));
      const item = inventory.find((i) => i.id === order.itemId);
      if (item) {
        const updatedPiece = await pbApi.inventory.update(item.id, { status: 'available' });
        setInventory((prev) => upsertById(prev, updatedPiece));
      }
      if (mode === 'no_show') {
        const cust = customers.find((c) => c.id === order.customerId);
        if (cust) {
          const updatedCust = await pbApi.customers.update(cust.id, { noShowCount: (cust.noShowCount || 0) + 1 });
          setCustomers((prev) => upsertById(prev, updatedCust));
        }
        showToast(`${order.orderCode} marked No-Show — piece returned to Available`, 'warn');
      } else {
        showToast(`${order.orderCode} cancelled — piece returned to Available`, 'warn');
      }
      setCancelPromptOrderId(null);
    } catch {
      showToast('Failed to update order status', 'error');
    }
  };

  const confirmDeleteOrder = async () => {
    if (!deleteOrderTarget) return;
    const target = deleteOrderTarget;
    try {
      await pbApi.orders.remove(target.id);
      setOrders((prev) => removeById(prev, target.id));

      if (target.itemId) {
        const otherActive = orders.some(
          (o) => o.id !== target.id && o.itemId === target.itemId && !['cancelled', 'no_show'].includes(o.status)
        );
        const piece = inventory.find((i) => i.id === target.itemId);
        if (piece && !otherActive) {
          const restored = await pbApi.inventory.update(piece.id, { status: 'available' });
          setInventory((prev) => upsertById(prev, restored));
        }
      }

      if (target.status === 'delivered') {
        const linkedEntries = auraLedger.filter((a) => a.orderId === target.id);
        let pointsToSubtract = 0;
        for (const entry of linkedEntries) {
          pointsToSubtract += Number(entry.points) || 0;
          await pbApi.aura_ledger.remove(entry.id);
          setAuraLedger((prev) => removeById(prev, entry.id));
        }
        if (pointsToSubtract > 0 && target.customerId) {
          const cust = customers.find((c) => c.id === target.customerId);
          if (cust) {
            const updatedCust = await pbApi.customers.update(cust.id, {
              auraPoints: Math.max(0, cust.auraPoints - pointsToSubtract),
            });
            setCustomers((prev) => upsertById(prev, updatedCust));
          }
        }
      }

      if (target.status === 'no_show' && target.customerId) {
        const cust = customers.find((c) => c.id === target.customerId);
        if (cust && cust.noShowCount > 0) {
          const updatedCust = await pbApi.customers.update(cust.id, {
            noShowCount: Math.max(0, cust.noShowCount - 1),
          });
          setCustomers((prev) => upsertById(prev, updatedCust));
        }
      }

      setDeleteOrderTarget(null);
      showToast(`Deleted ${target.orderCode} — piece & Aura synced`, 'warn');
    } catch {
      showToast('Failed to delete order from PocketBase', 'error');
    }
  };

  // --- EDIT CUSTOMER / DELETE CUSTOMER / EDIT ORDER / EDIT & DELETE AURA LEDGER ---
  const openEditCustomerModal = (cust: CustomerItem) => {
    const isKnownDist = DISTRICTS.some((d) => d.key === cust.district);
    setEditCustomerForm({
      id: cust.id,
      igHandle: cust.igHandle,
      name: cust.name || '',
      phone: cust.phone || '+963 9',
      district: isKnownDist ? cust.district : 'Custom',
      customDistrict: isKnownDist ? '' : (cust.district || ''),
      arabicAddress: cust.arabicAddress || '',
      auraPoints: String(cust.auraPoints || 0),
      noShowCount: String(cust.noShowCount || 0),
    });
  };

  const submitEditCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCustomerForm) return;
    const handle = normalizeHandle(editCustomerForm.igHandle);
    if (!handle) { showToast('Customer @handle is required', 'error'); return; }
    const finalDistrict = editCustomerForm.district === 'Custom'
      ? (editCustomerForm.customDistrict.trim() || 'Custom')
      : editCustomerForm.district;
    try {
      const updated = await pbApi.customers.update(editCustomerForm.id, {
        igHandle: handle,
        name: editCustomerForm.name.trim(),
        phone: editCustomerForm.phone.trim(),
        district: finalDistrict,
        arabicAddress: editCustomerForm.arabicAddress.trim(),
        auraPoints: Math.max(0, Math.floor(Number(editCustomerForm.auraPoints) || 0)),
        noShowCount: Math.max(0, Math.floor(Number(editCustomerForm.noShowCount) || 0)),
      });
      setCustomers((prev) => upsertById(prev, updated));
      setEditCustomerForm(null);
      showToast(`Updated ${updated.igHandle}`);
    } catch {
      showToast('Failed to update customer in PocketBase', 'error');
    }
  };

  const confirmDeleteCustomer = async () => {
    if (!deleteCustomerTarget) return;
    const target = deleteCustomerTarget;
    try {
      const linkedLedger = auraLedger.filter((a) => a.customerId === target.id);
      for (const entry of linkedLedger) {
        await pbApi.aura_ledger.remove(entry.id);
        setAuraLedger((prev) => removeById(prev, entry.id));
      }

      const custOrders = orders.filter((o) => o.customerId === target.id);
      if (deleteCustomerWithOrders) {
        for (const ord of custOrders) {
          await pbApi.orders.remove(ord.id);
          setOrders((prev) => removeById(prev, ord.id));
          if (ord.itemId) {
            const otherActive = orders.some(
              (o) => o.customerId !== target.id && o.itemId === ord.itemId && !['cancelled', 'no_show'].includes(o.status)
            );
            const piece = inventory.find((i) => i.id === ord.itemId);
            if (piece && !otherActive) {
              const restored = await pbApi.inventory.update(piece.id, { status: 'available' });
              setInventory((prev) => upsertById(prev, restored));
            }
          }
        }
      } else {
        for (const ord of custOrders) {
          const detached = await pbApi.orders.update(ord.id, { customerId: '' });
          setOrders((prev) => upsertById(prev, detached));
        }
      }

      await pbApi.customers.remove(target.id);
      setCustomers((prev) => removeById(prev, target.id));
      if (selectedCustomerId === target.id) setSelectedCustomerId(null);
      setDeleteCustomerTarget(null);
      setDeleteCustomerWithOrders(false);
      showToast(`Deleted customer ${target.igHandle}`, 'warn');
    } catch {
      showToast('Failed to delete customer from PocketBase', 'error');
    }
  };

  const openEditOrderModal = (o: OrderItem) => {
    const isKnownDist = DISTRICTS.some((d) => d.key === o.district);
    setEditOrderForm({
      id: o.id,
      orderCode: o.orderCode,
      itemId: o.itemId,
      customerId: o.customerId,
      igHandle: o.igHandle,
      phone: o.phone,
      district: isKnownDist ? o.district : 'Custom',
      customDistrict: isKnownDist ? o.customDistrict : (o.district || ''),
      arabicAddress: o.arabicAddress,
      priceUsd: String(o.priceUsd),
      deliveryFeeUsd: String(o.deliveryFeeUsd || 0),
      deliveryLoop: o.deliveryLoop || 'thursday',
      assignedCourier: o.assignedCourier || 'Omar',
      customCourierName: o.customCourierName || '',
      status: o.status,
      source: o.source || 'ig_dm',
      sourceReelId: o.sourceReelId || '',
    });
  };

  const submitEditOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editOrderForm) return;
    const orig = orders.find((o) => o.id === editOrderForm.id);
    if (!orig) return;
    const handle = normalizeHandle(editOrderForm.igHandle);
    if (!handle) { showToast('Customer @handle is required', 'error'); return; }
    const price = Number(editOrderForm.priceUsd);
    if (Number.isNaN(price) || price < 0) { showToast('Enter a valid price', 'error'); return; }
    const delFee = Math.max(0, Number(editOrderForm.deliveryFeeUsd) || 0);
    const nextStatus = editOrderForm.status;

    try {
      const updatedOrder = await pbApi.orders.update(orig.id, {
        igHandle: handle,
        phone: editOrderForm.phone.trim(),
        district: editOrderForm.district,
        customDistrict: editOrderForm.district === 'Custom' ? editOrderForm.customDistrict.trim() : '',
        arabicAddress: editOrderForm.arabicAddress.trim(),
        priceUsd: Number(price.toFixed(2)),
        deliveryFeeUsd: Number(delFee.toFixed(2)),
        deliveryLoop: editOrderForm.deliveryLoop,
        assignedCourier: editOrderForm.assignedCourier,
        customCourierName: editOrderForm.assignedCourier === 'Custom' ? (editOrderForm.customCourierName.trim() || 'Courier') : '',
        status: nextStatus,
        source: editOrderForm.source,
        sourceReelId: editOrderForm.sourceReelId,
      });
      setOrders((prev) => upsertById(prev, updatedOrder));

      if (orig.itemId) {
        const piece = inventory.find((i) => i.id === orig.itemId);
        if (piece) {
          const targetPieceStatus = nextStatus === 'delivered'
            ? 'sold'
            : ['cancelled', 'no_show'].includes(nextStatus)
              ? 'available'
              : 'reserved';
          if (piece.status !== targetPieceStatus) {
            const updatedPiece = await pbApi.inventory.update(piece.id, { status: targetPieceStatus });
            setInventory((prev) => upsertById(prev, updatedPiece));
          }
        }
      }

      if (orig.status !== 'delivered' && nextStatus === 'delivered') {
        const piece = inventory.find((i) => i.id === orig.itemId);
        await awardAura({
          customerId: orig.customerId,
          igHandle: handle,
          points: 500,
          orderId: orig.id,
          reason: `Delivered & Paid: ${piece ? `${piece.title} (${piece.sku})` : orig.orderCode}`,
        });
      } else if (orig.status === 'delivered' && nextStatus !== 'delivered') {
        const linkedEntries = auraLedger.filter((a) => a.orderId === orig.id);
        let ptsToRemove = 0;
        for (const entry of linkedEntries) {
          ptsToRemove += Number(entry.points) || 0;
          await pbApi.aura_ledger.remove(entry.id);
          setAuraLedger((prev) => removeById(prev, entry.id));
        }
        if (ptsToRemove > 0 && orig.customerId) {
          const cust = customers.find((c) => c.id === orig.customerId);
          if (cust) {
            const updatedCust = await pbApi.customers.update(cust.id, {
              auraPoints: Math.max(0, cust.auraPoints - ptsToRemove),
            });
            setCustomers((prev) => upsertById(prev, updatedCust));
          }
        }
      }

      if (orig.status !== 'no_show' && nextStatus === 'no_show' && orig.customerId) {
        const cust = customers.find((c) => c.id === orig.customerId);
        if (cust) {
          const updatedCust = await pbApi.customers.update(cust.id, { noShowCount: (cust.noShowCount || 0) + 1 });
          setCustomers((prev) => upsertById(prev, updatedCust));
        }
      } else if (orig.status === 'no_show' && nextStatus !== 'no_show' && orig.customerId) {
        const cust = customers.find((c) => c.id === orig.customerId);
        if (cust && cust.noShowCount > 0) {
          const updatedCust = await pbApi.customers.update(cust.id, { noShowCount: Math.max(0, cust.noShowCount - 1) });
          setCustomers((prev) => upsertById(prev, updatedCust));
        }
      }

      setEditOrderForm(null);
      showToast(`Updated ${updatedOrder.orderCode}`);
    } catch {
      showToast('Failed to update order in PocketBase', 'error');
    }
  };

  const openEditAuraModal = (entry: AuraLedgerItem) => {
    setEditAuraForm({
      id: entry.id,
      customerId: entry.customerId,
      points: String(entry.points),
      reason: entry.reason,
      originalPoints: Number(entry.points) || 0,
    });
  };

  const submitEditAura = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAuraForm) return;
    const nextPoints = Number(editAuraForm.points);
    if (Number.isNaN(nextPoints)) { showToast('Enter a valid points number', 'error'); return; }
    const delta = nextPoints - editAuraForm.originalPoints;
    try {
      const updatedEntry = await pbApi.aura_ledger.update(editAuraForm.id, {
        points: nextPoints,
        reason: editAuraForm.reason.trim() || 'Aura Adjustment',
      });
      setAuraLedger((prev) => upsertById(prev, updatedEntry));

      if (delta !== 0 && editAuraForm.customerId) {
        const cust = customers.find((c) => c.id === editAuraForm.customerId);
        if (cust) {
          const updatedCust = await pbApi.customers.update(cust.id, {
            auraPoints: Math.max(0, cust.auraPoints + delta),
          });
          setCustomers((prev) => upsertById(prev, updatedCust));
        }
      }
      setEditAuraForm(null);
      showToast('Aura ledger entry updated');
    } catch {
      showToast('Failed to update Aura entry', 'error');
    }
  };

  const deleteAuraEntry = async (entry: AuraLedgerItem) => {
    try {
      await pbApi.aura_ledger.remove(entry.id);
      setAuraLedger((prev) => removeById(prev, entry.id));
      const pts = Number(entry.points) || 0;
      if (pts !== 0 && entry.customerId) {
        const cust = customers.find((c) => c.id === entry.customerId);
        if (cust) {
          const updatedCust = await pbApi.customers.update(cust.id, {
            auraPoints: Math.max(0, cust.auraPoints - pts),
          });
          setCustomers((prev) => upsertById(prev, updatedCust));
        }
      }
      showToast('Aura ledger entry deleted', 'warn');
    } catch {
      showToast('Failed to delete Aura entry', 'error');
    }
  };

  // --- INVENTORY HANDLERS ---
  const openSaleModal = (preselectedItem: InventoryItem | null = null) => {
    const avail = inventory.filter((i) => i.status === 'available');
    const chosen = preselectedItem && preselectedItem.status === 'available' ? preselectedItem : avail[0];
    if (!chosen) { showToast('No available 1-of-1 pieces in stock — add a piece first', 'warn'); return; }
    setSaleForm({
      itemId: chosen.id, priceUsd: String(chosen.priceUsd), deliveryFeeUsd: '1.5',
      igHandle: '', phone: '+963 9', district: 'Mezzeh', customDistrict: '', arabicAddress: '',
      deliveryLoop: 'thursday', assignedCourier: 'Omar', customCourierName: '',
      source: 'ig_dm', sourceReelId: chosen.linkedReelId || reels[0]?.id || '', isHold: false,
    });
    setSaleModalOpen(true);
  };

  const openAddPieceModal = () => {
    setEditingPieceId(null);
    setPieceForm({
      title: '', brand: '', category: 'Hoodie', gender: 'Unisex', weekNumber: '1', size: 'L',
      pitToPitCm: '58', lengthCm: '70', condition: '9/10', costUsd: '5', priceUsd: '16',
      washed: true, steamed: true, hasFlaws: false, status: 'available',
      photoPreview: '', photoFile: null, photoCleared: false, linkedReelId: '', linkedPostUrl: '',
    });
    setPieceModalOpen(true);
  };

  const openEditPieceModal = (item: InventoryItem) => {
    setEditingPieceId(item.id);
    setPieceForm({
      title: item.title, brand: item.brand, category: item.category, gender: item.gender || 'Unisex',
      weekNumber: String(getWeekNumber(item)), size: item.size, pitToPitCm: String(item.pitToPitCm),
      lengthCm: String(item.lengthCm), condition: item.condition || '9/10',
      costUsd: String(item.costUsd), priceUsd: String(item.priceUsd),
      washed: Boolean(item.washed), steamed: Boolean(item.steamed), hasFlaws: Boolean(item.hasFlaws),
      status: item.status, photoPreview: item.photoUrl || '', photoFile: null, photoCleared: false,
      linkedReelId: item.linkedReelId || '', linkedPostUrl: item.linkedPostUrl || '',
    });
    setPieceModalOpen(true);
  };

  const handlePiecePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPieceForm((prev) => ({ ...prev, photoFile: file, photoPreview: URL.createObjectURL(file), photoCleared: false }));
  };

  const savePiece = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pieceForm.title.trim()) { showToast('Enter a piece title', 'error'); return; }
    const cost = Math.max(0, Number(pieceForm.costUsd) || 0);
    const price = Math.max(1, Number(pieceForm.priceUsd) || 1);
    const weekNum = Math.max(1, parseInt(pieceForm.weekNumber, 10) || 1);
    const payload = {
      title: pieceForm.title.trim(), brand: pieceForm.brand.trim() || 'Archive',
      category: pieceForm.category, gender: pieceForm.gender, weekNumber: weekNum,
      size: pieceForm.size.trim() || 'L', pitToPitCm: Number(pieceForm.pitToPitCm) || 56,
      lengthCm: Number(pieceForm.lengthCm) || 68, condition: pieceForm.condition || '9/10',
      costUsd: Number(cost.toFixed(2)), priceUsd: Number(price.toFixed(2)),
      washed: pieceForm.washed, steamed: pieceForm.steamed, hasFlaws: pieceForm.hasFlaws,
      status: editingPieceId ? pieceForm.status : 'available',
      linkedReelId: pieceForm.linkedReelId, linkedPostUrl: pieceForm.linkedPostUrl.trim(),
    };
    try {
      if (editingPieceId) {
        const updated = await pbApi.inventory.update(editingPieceId, payload, pieceForm.photoFile, pieceForm.photoCleared);
        setInventory((prev) => upsertById(prev, updated));
        showToast('1-of-1 piece updated');
      } else {
        const sku = `#AOR-${String(101 + inventory.length).padStart(4, '0')}`;
        const created = await pbApi.inventory.create({ ...payload, sku }, pieceForm.photoFile);
        setInventory((prev) => upsertById(prev, created));
        showToast(`Added ${sku} to PocketBase Inventory`);
      }
      setPieceModalOpen(false);
    } catch {
      showToast('Failed to save piece to PocketBase', 'error');
    }
  };

  const requestDeletePiece = (item: InventoryItem) => {
    const linked = orders.some((o) => o.itemId === item.id && !['cancelled', 'no_show'].includes(o.status));
    if (linked) { showToast('Linked to an active order — delete or cancel order first', 'error'); return; }
    setDeleteConfirmId(item.id);
  };

  const confirmDeletePiece = async (itemId: string) => {
    try {
      await pbApi.inventory.remove(itemId);
      setInventory((prev) => removeById(prev, itemId));
      setDeleteConfirmId(null);
      showToast('Piece deleted from PocketBase', 'warn');
    } catch {
      showToast('Failed to delete piece', 'error');
    }
  };

  // --- REELS & DM HANDLERS ---
  const openBoostModal = (reelId = '') => {
    const targetId = reelId || reels[0]?.id || '';
    if (!targetId) { showToast('Log a reel first before recording a boost', 'warn'); return; }
    setBoostForm({ reelId: targetId, amountUsd: '', note: '' });
    setBoostModalOpen(true);
  };

  const saveBoostSpend = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(boostForm.amountUsd);
    const target = reels.find((r) => r.id === boostForm.reelId);
    if (!target || Number.isNaN(amt) || amt <= 0) { showToast('Enter a valid boost amount', 'error'); return; }
    const nextSpend = Number((target.spendUsd + amt).toFixed(2));
    const nextHistory = [
      { id: `bh-${Date.now()}`, amountUsd: Number(amt.toFixed(2)), note: boostForm.note.trim() || 'IG Boost', date: new Date().toLocaleDateString() },
      ...(target.boostHistory || []),
    ];
    try {
      const updated = await pbApi.reels.update(target.id, { status: 'boosted', spendUsd: nextSpend, boostHistory: nextHistory });
      setReels((prev) => upsertById(prev, updated));
      setBoostModalOpen(false);
      showToast(`Logged $${amt.toFixed(2)} boost spend`);
    } catch {
      showToast('Failed to save boost spend', 'error');
    }
  };

  const saveNewReel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReelForm.title.trim()) { showToast('Enter a reel name', 'error'); return; }
    const { reelCode, reelUrl } = extractReelCode(newReelForm.reelUrl);
    if (!reelUrl) { showToast('Paste an Instagram Reel or Post link', 'error'); return; }
    const code = `Reel #${String(reels.length + 1).padStart(2, '0')}`;
    try {
      const created = await pbApi.reels.create({
        code, title: newReelForm.title.trim(), reelUrl, reelCode, syncState: 'awaiting_ig_sync',
        status: 'organic', spendUsd: 0, reach: 0, saves: 0, shares: 0, dms: 0, boostHistory: [],
      });
      setReels((prev) => upsertById(prev, created));
      if (reelCode) {
        const toLink = inventory.filter((it) => !it.linkedReelId && it.linkedPostUrl && extractReelCode(it.linkedPostUrl).reelCode === reelCode);
        for (const it of toLink) {
          const updatedItem = await pbApi.inventory.update(it.id, { linkedReelId: created.id });
          setInventory((prev) => upsertById(prev, updatedItem));
        }
      }
      setNewReelModalOpen(false);
      setNewReelForm({ title: '', reelUrl: '' });
      showToast(`${code} logged${reelCode ? ` (${reelCode})` : ''} — ready for IG webhook`);
    } catch {
      showToast('Failed to save reel to PocketBase', 'error');
    }
  };

  const deleteReel = async (reelId: string) => {
    try {
      await pbApi.reels.remove(reelId);
      setReels((prev) => removeById(prev, reelId));
      if (selectedReelId === reelId) {
        setSelectedReelId(null);
        setEditingReelStats(false);
      }
      showToast('Reel deleted', 'warn');
    } catch {
      showToast('Failed to delete reel', 'error');
    }
  };

  const openReelDetails = (r: ReelItem) => {
    setSelectedReelId(r.id);
    setEditingReelStats(false);
    setReelStatsDraft({ title: r.title, reach: String(r.reach), saves: String(r.saves), shares: String(r.shares), dms: String(r.dms) });
  };

  const saveReelStats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReelId) return;
    const current = reels.find((r) => r.id === selectedReelId);
    if (!current) return;
    try {
      const updated = await pbApi.reels.update(selectedReelId, {
        title: reelStatsDraft.title.trim() || current.title,
        reach: Number(reelStatsDraft.reach) || 0, saves: Number(reelStatsDraft.saves) || 0,
        shares: Number(reelStatsDraft.shares) || 0, dms: Number(reelStatsDraft.dms) || 0,
        syncState: 'manual_override',
      });
      setReels((prev) => upsertById(prev, updated));
      setEditingReelStats(false);
      showToast('Reel stats updated');
    } catch {
      showToast('Failed to update reel stats', 'error');
    }
  };

  const sendDmMessage = async (customText: string | null = null) => {
    const text = (customText ?? dmInput).trim();
    if (!text || !selectedThread) return;
    const { reelCode } = extractReelCode(extractIgUrlFromText(text));
    const matchedReel = reelCode ? reels.find((r) => r.reelCode === reelCode) : null;
    const nextMessages = [...selectedThread.messages, { id: `m-${Date.now()}`, sender: 'AOORa Store', text, time: 'Now' }];
    try {
      const updated = await pbApi.dm_threads.update(selectedThread.id, {
        lastMessage: text, unanswered: false, messages: nextMessages,
        ...(matchedReel ? { sourceReelId: matchedReel.id, reelCode: matchedReel.reelCode } : {}),
      });
      setDmThreads((prev) => upsertById(prev, updated));
      if (matchedReel) showToast(`Recognized & linked ${matchedReel.code} · ${matchedReel.title}`);
      if (customText === null) setDmInput('');
    } catch {
      showToast('Failed to send message to PocketBase', 'error');
    }
  };

  const toggleThreadAnswered = async (thread: DmThreadItem) => {
    try {
      const updated = await pbApi.dm_threads.update(thread.id, { unanswered: !isThreadUnanswered(thread) });
      setDmThreads((prev) => upsertById(prev, updated));
    } catch {
      showToast('Failed to update DM status', 'error');
    }
  };

  // --- KEYBOARD SHORTCUTS ---
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setCmdQuery('');
        setTimeout(() => cmdInputRef.current?.focus(), 40);
        return;
      }
      if (e.key === 'Escape') {
        setCmdOpen(false); setSaleModalOpen(false); setPieceModalOpen(false);
        setNewReelModalOpen(false); setBoostModalOpen(false); setSelectedReelId(null);
        setEditingReelStats(false); setManualAuraOpen(false); setResetConfirmOpen(false);
        setServerModalOpen(false); setIgConnectModalOpen(false); setDeleteOrderTarget(null);
        setEditCustomerForm(null); setDeleteCustomerTarget(null); setEditOrderForm(null); setEditAuraForm(null);
        setEditingFx(false); setEditingTotalCap(false); setEditingAdCap(false);
        setDeleteConfirmId(null); setCancelPromptOrderId(null);
        return;
      }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')) return;
      if (e.key.toLowerCase() === 'n' && activeTab === 'inventory') { e.preventDefault(); openAddPieceModal(); }
      else if (e.key.toLowerCase() === 'o' && activeTab === 'overview') { e.preventDefault(); openSaleModal(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, inventory, reels]);

  // --- COMPUTED METRICS ---
  const unansweredDmCount = useMemo(() => dmThreads.filter(isThreadUnanswered).length, [dmThreads]);
  const availPieces = useMemo(() => inventory.filter((i) => i.status === 'available'), [inventory]);
  const soldCount = useMemo(() => inventory.filter((i) => i.status === 'sold').length, [inventory]);
  const reservedCount = useMemo(() => inventory.filter((i) => i.status === 'reserved').length, [inventory]);
  const totalStockCost = useMemo(() => inventory.reduce((s, i) => s + i.costUsd, 0), [inventory]);
  const totalAdSpend = useMemo(() => reels.reduce((s, r) => s + r.spendUsd, 0), [reels]);
  const deliveredOrders = useMemo(() => orders.filter((o) => o.status === 'delivered'), [orders]);
  const pendingCodOrders = useMemo(() => orders.filter((o) => ['pending', 'confirmed', 'out_for_delivery'].includes(o.status)), [orders]);
  const confirmedRevenue = useMemo(() => deliveredOrders.reduce((s, o) => s + o.priceUsd, 0), [deliveredOrders]);
  const confirmedCogs = useMemo(() => deliveredOrders.reduce((s, o) => {
    const it = inventory.find((i) => i.id === o.itemId);
    return s + (it ? it.costUsd : 0);
  }, 0), [deliveredOrders, inventory]);
  const confirmedNetProfit = confirmedRevenue - confirmedCogs - totalAdSpend;
  const pendingCodTotal = useMemo(() => pendingCodOrders.reduce((s, o) => s + o.priceUsd + (o.deliveryFeeUsd || 0), 0), [pendingCodOrders]);

  const cmdResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return { inv: inventory.slice(0, 4), ord: orders.slice(0, 4), cust: customers.slice(0, 4) };
    return {
      inv: inventory.filter((i) => `${i.sku} ${i.title} ${i.brand} ${i.category}`.toLowerCase().includes(q)).slice(0, 5),
      ord: orders.filter((o) => `${o.orderCode} ${o.igHandle} ${o.phone} ${o.district} ${o.arabicAddress}`.toLowerCase().includes(q)).slice(0, 5),
      cust: customers.filter((c) => `${c.igHandle} ${c.phone} ${c.district}`.toLowerCase().includes(q)).slice(0, 5),
    };
  }, [cmdQuery, inventory, orders, customers]);

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, badge: null, badgeCls: '' },
    { id: 'instagram', label: 'Instagram', icon: MessageSquare, badge: unansweredDmCount > 0 ? `${unansweredDmCount} Unanswered` : null, badgeCls: 'bg-[#ee9800]/20 text-[#ffb95f] border border-[#ffb95f]/30' },
    { id: 'inventory', label: 'Inventory (1-of-1)', icon: Package, badge: String(inventory.length), badgeCls: 'bg-[#292931] text-[#bbcabf]' },
    { id: 'delivery', label: 'Delivery Sheet', icon: Truck, badge: pendingCodOrders.length ? `${pendingCodOrders.length} COD` : '0', badgeCls: 'bg-[#4edea3]/10 text-[#4edea3] border border-[#4edea3]/25' },
    { id: 'customers', label: 'Customers & Aura', icon: Users, badge: String(customers.length), badgeCls: 'bg-[#292931] text-[#bbcabf]' },
  ];

  const saleMatchedCustomer = useMemo(() => {
    const h = normalizeHandle(saleForm.igHandle);
    return h ? customers.find((c) => c.igHandle.toLowerCase() === h.toLowerCase()) || null : null;
  }, [saleForm.igHandle, customers]);

  const handleSaleHandleChange = (val: string) => {
    const h = normalizeHandle(val);
    const match = customers.find((c) => c.igHandle.toLowerCase() === h.toLowerCase());
    if (match) {
      const known = DISTRICTS.some((d) => d.key === match.district);
      setSaleForm((f) => ({
        ...f, igHandle: val, phone: match.phone || f.phone,
        district: known ? match.district : 'Custom', customDistrict: known ? '' : match.district,
        arabicAddress: match.arabicAddress || f.arabicAddress,
        deliveryFeeUsd: match.auraPoints >= 1500 ? '0' : f.deliveryFeeUsd,
      }));
    } else {
      setSaleForm((f) => ({ ...f, igHandle: val }));
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0e15] text-[#e3e1ec] antialiased selection:bg-[#4edea3]/30">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        body { font-family: 'Inter', system-ui, sans-serif; background: #0d0e15; color: #e3e1ec; margin: 0; }
        .font-mono-num { font-family: 'JetBrains Mono', monospace; font-variant-numeric: tabular-nums; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: #12131a; }
        ::-webkit-scrollbar-thumb { background: #33343c; border-radius: 2px; }
        ::-webkit-scrollbar-thumb:hover { background: #4edea3; }
      `}</style>

      {/* ==================== TOP HEADER ==================== */}
      <header className="fixed top-0 left-0 right-0 h-9 bg-[#0d0e15] border-b border-[#3c4a42]/35 z-50 flex items-center justify-between px-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#3c4a42]/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#3c4a42]/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#3c4a42]/70" />
          </div>
          <div className="h-3 w-[1px] bg-[#3c4a42]/50" />
          <span className="font-mono-num text-[11px] text-[#bbcabf] flex items-center gap-1.5 truncate">
            <span className="font-semibold text-[#e3e1ec]">AOORa Store</span>
            <span className="text-[#86948a]">·</span><span>v2.5</span><span className="text-[#86948a]">·</span>
            <span className={`flex items-center gap-1 ${pbOnline ? 'text-[#4edea3]' : 'text-[#ffb4ab]'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${pbOnline ? 'bg-[#4edea3] animate-pulse' : 'bg-[#fc7c78]'}`} />
              {pbLoading ? 'Connecting...' : pbOnline ? 'Live' : 'Offline'}
            </span>
          </span>
        </div>

        <button
          onClick={() => { setCmdOpen(true); setCmdQuery(''); setTimeout(() => cmdInputRef.current?.focus(), 40); }}
          className="hidden sm:flex items-center gap-2 bg-[#1a1b22] border border-[#3c4a42]/45 hover:border-[#86948a] px-2.5 py-0.5 rounded transition-colors"
        >
          <Search className="w-3 h-3 text-[#86948a]" />
          <span className="font-mono-num text-[10px] text-[#bbcabf]">Jump to order, client, or SKU...</span>
          <kbd className="font-mono-num text-[9px] bg-[#33343c] text-[#bbcabf] px-1 rounded border border-[#3c4a42]/40">⌘K</kbd>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {editingFx ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const parsed = Number(fxDraft.replace(/,/g, ''));
                if (parsed >= 1000) {
                  setFxRate(parsed);
                  await saveSettings({ fxRate: parsed });
                  showToast(`FX updated: 1 USD = ${parsed.toLocaleString()} SYP`);
                }
                setEditingFx(false);
              }}
              className="flex items-center gap-1 bg-[#1e1f26] border border-[#4edea3]/60 px-2 py-0.5 rounded"
            >
              <span className="font-mono-num text-[10px] text-[#86948a]">1 USD =</span>
              <input autoFocus value={fxDraft} onChange={(e) => setFxDraft(e.target.value)} className="w-16 bg-transparent font-mono-num text-[10px] text-[#4edea3] focus:outline-none" />
              <button type="submit" className="text-[#4edea3]"><Check className="w-3 h-3" /></button>
            </form>
          ) : (
            <button
              onClick={() => { setFxDraft(String(fxRate)); setEditingFx(true); }}
              className="flex items-center gap-1.5 bg-[#1a1b22] hover:bg-[#1e1f26] border border-[#3c4a42]/45 px-2 py-0.5 rounded font-mono-num text-[10px] text-[#bbcabf]"
            >
              <span className="text-[#ffb95f]">FX:</span>
              <span>1 USD = <strong className="text-[#e3e1ec]">{fxRate.toLocaleString()}</strong> SYP</span>
              <Pencil className="w-2.5 h-2.5 text-[#86948a]" />
            </button>
          )}
        </div>
      </header>

      {/* ==================== LEFT SIDEBAR ==================== */}
      <aside className="fixed left-0 top-9 bottom-0 w-60 bg-[#1a1b22] border-r border-[#3c4a42]/35 z-40 flex flex-col justify-between p-2.5">
        <div className="space-y-3 overflow-y-auto">
          <div className="space-y-1">
            <div className="flex items-center justify-between px-1.5 py-0.5 font-mono-num text-[10px]">
              <span className="uppercase tracking-wider text-[#86948a]">Active Store</span>
              <span className="text-[#4edea3] font-semibold">1 Active · 2 Paused</span>
            </div>
            <div className="flex items-center justify-between px-2 py-1.5 rounded bg-[#1e1f26] border border-[#3c4a42]/45">
              <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[#4edea3]" /><span className="text-[12px] font-semibold">Clothes</span></div>
              <span className="font-mono-num text-[9px] bg-[#4edea3]/10 text-[#4edea3] px-1.5 py-0.5 rounded border border-[#4edea3]/25">Week 1 Drop</span>
            </div>
            {['Watches', 'Accessories'].map((store) => (
              <div key={store} className="flex items-center justify-between px-2 py-1 rounded opacity-45">
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[#3c4a42]" /><span className="text-[12px] text-[#bbcabf]">{store}</span></div>
                <span className="font-mono-num text-[9px] bg-[#1e1f26] text-[#86948a] px-1 rounded">Coming Soon</span>
              </div>
            ))}
          </div>

          <div className="h-[1px] bg-[#3c4a42]/25" />

          <div className="space-y-1">
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#86948a] px-1.5 block">Operations</span>
            <nav className="flex flex-col gap-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left transition-colors ${
                      active ? 'bg-[#1e1f26] text-[#e3e1ec] border border-[#3c4a42]/45 font-semibold' : 'text-[#bbcabf] hover:bg-[#292931] hover:text-[#e3e1ec] border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-[12px]">
                      <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#4edea3]' : 'text-[#86948a]'}`} />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && <span className={`font-mono-num text-[9px] px-1.5 py-0.5 rounded ${item.badgeCls}`}>{item.badge}</span>}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* PocketBase Live Badge + Server URL + Backups */}
        <div className="flex flex-col gap-2 pt-2 border-t border-[#3c4a42]/25">
          <div className="px-2 py-1.5 rounded bg-[#0d0e15] border border-[#3c4a42]/40 space-y-1.5">
            <div className="flex items-center justify-between font-mono-num text-[10px]">
              <span className={`flex items-center gap-1.5 font-semibold ${pbOnline ? 'text-[#4edea3]' : 'text-[#ffb4ab]'}`}>
                <span className={`w-2 h-2 rounded-full ${pbOnline ? 'bg-[#4edea3] animate-pulse' : 'bg-[#fc7c78]'}`} />
                {pbOnline ? 'PocketBase Live' : 'PocketBase Offline'}
              </span>
              <button type="button" onClick={() => void syncFromPocketBase()} title="Refresh sync" className="text-[#86948a] hover:text-[#4edea3]">
                <RefreshCw className="w-3 h-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => { setServerUrlDraft(pbUrl); setServerModalOpen(true); }}
              className="w-full h-6 px-2 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/40 font-mono-num text-[9px] text-[#bbcabf] hover:text-[#e3e1ec] flex items-center justify-between gap-1"
            >
              <span className="flex items-center gap-1 truncate"><Server className="w-2.5 h-2.5 text-[#4edea3] shrink-0" /><span>Server URL</span></span>
              <span className="text-[#86948a] truncate max-w-[95px]">{pbUrl.replace(/^https?:\/\//, '')}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button type="button" onClick={handleExportBackup} className="h-6 px-1.5 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/40 font-mono-num text-[9px] text-[#4edea3] flex items-center justify-center gap-1">
              <Download className="w-2.5 h-2.5 shrink-0" /><span className="truncate">Export (.json)</span>
            </button>
            <button type="button" onClick={() => backupInputRef.current?.click()} className="h-6 px-1.5 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/40 font-mono-num text-[9px] text-[#bbcabf] hover:text-[#e3e1ec] flex items-center justify-center gap-1">
              <Upload className="w-2.5 h-2.5 shrink-0" /><span className="truncate">Import Backup</span>
            </button>
            <input ref={backupInputRef} type="file" accept=".json,application/json" onChange={handleImportBackup} className="hidden" />
          </div>

          <button type="button" onClick={() => setResetConfirmOpen(true)} className="w-full h-6 px-2 rounded bg-[#0d0e15] hover:bg-[#93000a]/30 border border-[#3c4a42]/30 hover:border-[#ffb4ab]/40 font-mono-num text-[9px] text-[#86948a] hover:text-[#ffb4ab] flex items-center justify-center gap-1">
            <Trash2 className="w-2.5 h-2.5 shrink-0" /><span>Reset / Clear All Data</span>
          </button>
        </div>
      </aside>

      {/* ==================== MAIN VIEWPORT ==================== */}
      <main className="pl-60 pt-9 min-h-screen bg-[#0d0e15]">

        {/* ================= TAB 1: OVERVIEW ================= */}
        {activeTab === 'overview' && (() => {
          const capNum = Math.max(1, Number(totalBudgetCapUsd) || 200);
          const deployed = totalStockCost + totalAdSpend;
          const burnPct = Math.min(100, Math.round((deployed / capNum) * 100));
          const sellPct = inventory.length ? Math.round((soldCount / inventory.length) * 100) : 0;
          const marginPct = confirmedRevenue > 0 ? Math.round((confirmedNetProfit / confirmedRevenue) * 100) : 0;
          const roas = totalAdSpend > 0 ? (confirmedRevenue / totalAdSpend).toFixed(2) : '0.00';

          const filteredOrders = orders.filter((o) => {
            if (ovStatusFilter !== 'all' && o.status !== ovStatusFilter) return false;
            if (ovSearch.trim()) {
              const q = ovSearch.toLowerCase();
              const it = inventory.find((i) => i.id === o.itemId);
              if (!`${o.orderCode} ${o.igHandle} ${o.district} ${o.customDistrict || ''} ${it?.title || ''}`.toLowerCase().includes(q)) return false;
            }
            return true;
          });

          const thursdayOrders = orders.filter((o) => o.deliveryLoop === 'thursday' && ['pending', 'confirmed', 'out_for_delivery'].includes(o.status));
          const thursdayCod = thursdayOrders.reduce((s, o) => s + o.priceUsd + (o.deliveryFeeUsd || 0), 0);

          return (
            <div className="p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#3c4a42]/35">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-[18px] font-semibold tracking-tight">AOORa Store — Command Center</h1>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#4edea3]/10 border border-[#4edea3]/30 text-[#4edea3] font-mono-num text-[10px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4edea3] animate-pulse" />WEEK 1 ACTIVE DROP
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-[#bbcabf] mt-0.5 font-mono-num">
                    <span>AOORa Store · Local COD</span><span className="text-[#86948a]">·</span>
                    <span>{inventory.length} Pieces Tracked</span><span className="text-[#86948a]">·</span>
                    <span className={pbOnline ? 'text-[#4edea3]' : 'text-[#ffb4ab]'}>
                      {pbOnline ? 'PocketBase Realtime Active' : 'PocketBase Offline'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={openAddPieceModal} className="h-7 px-2.5 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/45 text-[12px] flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-[#bbcabf]" /><span>Add Piece</span>
                  </button>
                  <button onClick={() => openSaleModal()} className="h-7 px-3 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[12px] flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" /><span>Log Order</span>
                    <kbd className="font-mono-num text-[9px] bg-[#003824]/20 px-1 rounded">O</kbd>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#86948a]">Budget Deployed</span>
                    <button onClick={async () => { if (editingTotalCap) await saveSettings({ totalBudgetCapUsd: Number(totalBudgetCapUsd) || 200 }); setEditingTotalCap((v) => !v); }} className="font-mono-num text-[9px] text-[#4edea3] hover:underline">
                      {editingTotalCap ? 'Save' : 'Edit Cap'}
                    </button>
                  </div>
                  {editingTotalCap ? (
                    <CurrencyInput compact valueUsd={totalBudgetCapUsd} onChangeUsd={setTotalBudgetCapUsd} fxRate={fxRate} />
                  ) : (
                    <>
                      <div className="flex items-baseline gap-1.5 font-mono-num">
                        <span className="text-[18px] font-semibold">${deployed.toFixed(0)}</span>
                        <span className="text-[11px] text-[#86948a]">/ ${capNum.toFixed(0)} Cap</span>
                      </div>
                      <div className="w-full h-1 bg-[#33343c] rounded-full overflow-hidden"><div className="h-full bg-[#4edea3]" style={{ width: `${burnPct}%` }} /></div>
                    </>
                  )}
                  <div className="flex items-center justify-between font-mono-num text-[10px] text-[#bbcabf]">
                    <span>${totalStockCost.toFixed(0)} stock + ${totalAdSpend.toFixed(0)} ads</span>
                    <span className="text-[#4edea3]">{burnPct}%</span>
                  </div>
                </div>

                <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#86948a]">Confirmed Revenue</span>
                    <span className="font-mono-num text-[10px] px-1.5 py-0.2 rounded bg-[#4edea3]/10 text-[#4edea3] border border-[#4edea3]/25">{marginPct}% Net</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 font-mono-num">
                    <span className="text-[18px] font-semibold text-[#4edea3]">${confirmedRevenue.toFixed(0)} Paid</span>
                    <span className="text-[#86948a]">·</span>
                    <span className="text-[11px] text-[#e3e1ec]">${confirmedNetProfit.toFixed(0)} Net</span>
                  </div>
                  <div className="flex items-center justify-between font-mono-num text-[10px]">
                    <span className="text-[#ffb95f]">Pending COD: ${pendingCodTotal.toFixed(0)}</span>
                    <span className="text-[#86948a]">{deliveredOrders.length} paid</span>
                  </div>
                </div>

                <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#86948a]">Sell-Through Rate</span>
                    <span className="font-mono-num text-[10px] text-[#4edea3]">{sellPct}%</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 font-mono-num">
                    <span className="text-[18px] font-semibold">{soldCount} / {inventory.length}</span>
                    <span className="text-[11px] text-[#4edea3]">Sold</span>
                  </div>
                  <div className="w-full h-1 bg-[#33343c] rounded-full overflow-hidden"><div className="h-full bg-[#4edea3]" style={{ width: `${sellPct}%` }} /></div>
                  <div className="flex items-center justify-between font-mono-num text-[10px] text-[#bbcabf]">
                    <span>{availPieces.length} available</span>
                    <span className="text-[#ffb95f]">{reservedCount} pending del</span>
                  </div>
                </div>

                <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#86948a]">Reels Boost ROI</span>
                    <span className="font-mono-num text-[10px] px-1.5 py-0.2 rounded bg-[#ee9800]/15 text-[#ffb95f] border border-[#ffb95f]/30">{roas}x ROAS</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 font-mono-num">
                    <span className="text-[18px] font-semibold">${totalAdSpend.toFixed(0)} Spent</span>
                    <span className="text-[11px] text-[#86948a]">· {reels.length} Reels</span>
                  </div>
                  <div className="flex items-center justify-between font-mono-num text-[10px] text-[#bbcabf]">
                    <span>{formatSYP(totalAdSpend, fxRate)}</span>
                    <button onClick={() => { setActiveTab('instagram'); setIgSubTab('reels'); }} className="text-[#4edea3] hover:underline">Open Reels →</button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-8 bg-[#1a1b22] border border-[#3c4a42]/40 rounded overflow-hidden">
                  <div className="p-2.5 border-b border-[#3c4a42]/30 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold">Recent Orders</span>
                      <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#292931] text-[#bbcabf]">{filteredOrders.length}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-3 h-3 text-[#86948a] absolute left-2 top-2" />
                        <input value={ovSearch} onChange={(e) => setOvSearch(e.target.value)} placeholder="Filter handle, item, area..." className="h-7 w-44 pl-7 pr-2 rounded bg-[#0d0e15] border border-[#3c4a42]/40 font-mono-num text-[10px] focus:outline-none focus:border-[#4edea3]" />
                      </div>
                      <div className="flex items-center gap-0.5 bg-[#0d0e15] p-0.5 rounded border border-[#3c4a42]/40 font-mono-num text-[10px]">
                        {['all', 'pending', 'confirmed', 'delivered'].map((st) => (
                          <button key={st} onClick={() => setOvStatusFilter(st)} className={`px-2 py-0.5 rounded capitalize ${ovStatusFilter === st ? 'bg-[#1e1f26] text-[#e3e1ec]' : 'text-[#86948a] hover:text-[#e3e1ec]'}`}>{st}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="h-8 bg-[#1e1f26]/70 border-b border-[#3c4a42]/30 font-mono-num text-[10px] text-[#86948a] uppercase">
                          <th className="px-3">Customer</th><th className="px-3">Piece</th><th className="px-3">Area &amp; Source</th>
                          <th className="px-3 text-right">COD</th><th className="px-3">Status</th><th className="px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#3c4a42]/20 text-[12px]">
                        {filteredOrders.length === 0 ? (
                          <tr><td colSpan={6} className="px-4 py-8 text-center font-mono-num text-[11px] text-[#86948a]">
                            {orders.length === 0 ? 'No orders logged yet — add a piece in Inventory, then click + Log Order.' : 'No orders match your current filter.'}
                          </td></tr>
                        ) : (
                          filteredOrders.map((o) => {
                            const item = inventory.find((i) => i.id === o.itemId);
                            const dist = getDistrict(o.district, o.customDistrict);
                            const st = STATUS_META[o.status] || STATUS_META.pending;
                            const src = SOURCE_META[o.source] || SOURCE_META.ig_dm;
                            const totalCod = o.priceUsd + (o.deliveryFeeUsd || 0);
                            return (
                              <tr key={o.id} className="h-10 hover:bg-[#1e1f26]/75 transition-colors">
                                <td className="px-3">
                                  <button onClick={() => { setSelectedCustomerId(o.customerId); setActiveTab('customers'); }} className="font-mono-num text-[11px] text-[#4edea3] font-medium hover:underline block">{o.igHandle}</button>
                                  <span className="font-mono-num text-[9px] text-[#86948a]">{o.orderCode} · {o.deliveryLoop}</span>
                                </td>
                                <td className="px-3">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate max-w-[140px]">{item ? item.title : 'Archived'}</span>
                                    {item && <span className="font-mono-num text-[9px] bg-[#33343c] text-[#bbcabf] px-1 rounded">{item.size}</span>}
                                  </div>
                                </td>
                                <td className="px-3">
                                  <div className="flex items-center gap-1 flex-wrap">
                                    <span className="font-mono-num text-[10px] bg-[#1e1f26] px-1.5 py-0.5 rounded border border-[#3c4a42]/30"><span dir="rtl">{dist.ar}</span> · {dist.en}</span>
                                    <span className={`font-mono-num text-[9px] px-1 py-0.2 rounded border ${src.cls}`}>{src.label}</span>
                                  </div>
                                </td>
                                <td className="px-3 text-right font-mono-num">
                                  <div className="text-[11px] font-semibold">${totalCod}</div>
                                  <div className="text-[9px] text-[#86948a]">{formatSYP(totalCod, fxRate)}</div>
                                </td>
                                <td className="px-3">
                                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono-num text-[10px] ${st.cls}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />{st.label}
                                  </span>
                                </td>
                                <td className="px-3 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button type="button" onClick={() => openEditOrderModal(o)} title="Edit order" className="p-1.5 rounded bg-[#0d0e15] hover:bg-[#4edea3]/20 text-[#86948a] hover:text-[#4edea3]">
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button type="button" onClick={() => setDeleteOrderTarget(o)} title="Delete order" className="p-1.5 rounded bg-[#0d0e15] hover:bg-[#93000a]/50 text-[#86948a] hover:text-[#ffb4ab]">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-4 bg-[#1a1b22] border border-[#3c4a42]/40 rounded overflow-hidden">
                  <div className="p-3 border-b border-[#3c4a42]/30 flex items-center justify-between">
                    <div className="flex items-center gap-2"><Truck className="w-4 h-4 text-[#ffb95f]" /><span className="text-[13px] font-semibold">Next Delivery Loop</span></div>
                    <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#ee9800]/15 text-[#ffb95f] border border-[#ffb95f]/30">Thursday</span>
                  </div>
                  <div className="p-3 space-y-2.5">
                    <div className="p-2.5 rounded bg-[#1e1f26] border border-[#3c4a42]/35 flex items-center justify-between">
                      <div>
                        <div className="font-mono-num text-[12px] font-semibold">{thursdayOrders.length} Active Drops</div>
                        <div className="font-mono-num text-[10px] text-[#86948a]">Couriers: Omar &amp; Co-Founder</div>
                      </div>
                      <div className="text-right font-mono-num">
                        <div className="text-[12px] font-semibold text-[#4edea3]">${thursdayCod.toFixed(0)} COD</div>
                        <div className="text-[9px] text-[#86948a]">{formatSYP(thursdayCod, fxRate)}</div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {thursdayOrders.length === 0 ? (
                        <div className="p-4 text-center rounded bg-[#0d0e15] border border-[#3c4a42]/25 font-mono-num text-[10px] text-[#86948a]">No Thursday drops scheduled yet.</div>
                      ) : (
                        thursdayOrders.map((o, idx) => {
                          const dist = getDistrict(o.district, o.customDistrict);
                          const totalCod = o.priceUsd + (o.deliveryFeeUsd || 0);
                          return (
                            <div key={o.id} className="p-2 rounded bg-[#1e1f26]/70 border border-[#3c4a42]/25 flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-[11px]">
                                  <span className="w-4 h-4 rounded-full bg-[#33343c] flex items-center justify-center font-mono-num text-[9px] font-bold shrink-0">{idx + 1}</span>
                                  <span className="font-medium truncate"><span dir="rtl">{dist.ar}</span> · {dist.en}</span>
                                </div>
                                <div className="pl-5 font-mono-num text-[10px] text-[#86948a] flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[#4edea3]">{o.igHandle}</span><span>·</span>
                                  <span className="text-[#e3e1ec] font-semibold">${totalCod}</span><span>·</span>
                                  <span className="text-[#ffb95f]">{o.assignedCourier === 'Custom' ? o.customCourierName || 'Custom' : o.assignedCourier}</span>
                                </div>
                              </div>
                              <button onClick={() => { navigator.clipboard?.writeText(o.phone); showToast(`Copied ${o.phone}`); }} className="p-1 text-[#86948a] hover:text-[#4edea3]"><Copy className="w-3.5 h-3.5" /></button>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <button onClick={() => { setDeliveryLoop('thursday'); setActiveTab('delivery'); }} className="w-full h-7 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/40 text-[11px] font-medium">
                      Open Full Delivery Sheet →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ================= TAB 2: INVENTORY (1-OF-1) ================= */}
        {activeTab === 'inventory' && (() => {
          const weekOptions = ['All Weeks', ...Array.from(new Set(inventory.map((i) => getWeekNumber(i)))).sort((a, b) => a - b).map((w) => `Week ${w}`)];
          const filtered = inventory.filter((i) => {
            if (invBatchFilter !== 'All Weeks' && `Week ${getWeekNumber(i)}` !== invBatchFilter) return false;
            if (invStatusFilter !== 'all' && i.status !== invStatusFilter) return false;
            if (invGenderFilter !== 'All' && (i.gender || 'Unisex') !== invGenderFilter) return false;
            if (invSearch.trim() && !`${i.sku} ${i.title} ${i.brand} ${i.category} ${i.size}`.toLowerCase().includes(invSearch.toLowerCase())) return false;
            return true;
          });

          const totCost = filtered.reduce((s, i) => s + i.costUsd, 0);
          const totGross = filtered.reduce((s, i) => s + i.priceUsd, 0);
          const totNet = totGross - totCost;
          const prepPct = filtered.length ? Math.round((filtered.filter((i) => i.washed).length / filtered.length) * 100) : 0;
          const activePieces = filtered.filter((i) => i.status !== 'sold');
          const soldPieces = filtered.filter((i) => i.status === 'sold');

          const renderCard = (item: InventoryItem, isSoldCard: boolean) => {
            const profit = item.priceUsd - item.costUsd;
            const margin = item.priceUsd > 0 ? Math.round((profit / item.priceUsd) * 100) : 0;
            const linkedReel = reels.find((r) => r.id === item.linkedReelId);
            return (
              <div key={item.id} className={`relative flex flex-col rounded bg-[#1e1f26] border overflow-hidden transition-all ${isSoldCard ? 'border-[#fc7c78]/30 opacity-75 hover:opacity-95' : item.status === 'available' ? 'border-[#4edea3]/40' : 'border-[#ffb95f]/40'}`}>
                {deleteConfirmId === item.id && (
                  <div className="absolute inset-0 z-20 bg-[#0d0e15]/95 flex flex-col items-center justify-center p-4 text-center gap-2.5">
                    <AlertTriangle className="w-6 h-6 text-[#fc7c78]" />
                    <div className="text-[12px] font-semibold">Delete {item.sku}?</div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setDeleteConfirmId(null)} className="px-2.5 h-7 rounded bg-[#292931] text-[11px]">Cancel</button>
                      <button onClick={() => void confirmDeletePiece(item.id)} className="px-2.5 h-7 rounded bg-[#fc7c78] text-[#0d0e15] font-semibold text-[11px]">Delete</button>
                    </div>
                  </div>
                )}

                <div className="relative h-36 bg-[#0d0e15] overflow-hidden flex items-center justify-center">
                  {item.photoUrl ? (
                    <img src={item.photoUrl} alt={item.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-[#3c4a42]"><Package className="w-8 h-8" /><span className="font-mono-num text-[9px] text-[#86948a]">No Photo Uploaded</span></div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1e1f26] via-transparent to-black/50" />
                  {isSoldCard && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="-rotate-12 px-4 py-1 border-2 border-[#fc7c78] bg-[#93000a]/85 text-[#ffdad6] font-mono-num text-[14px] font-bold tracking-[0.25em] uppercase shadow-lg">SOLD</div>
                    </div>
                  )}
                  <div className="absolute top-2 left-2 flex items-center gap-1">
                    <span className="font-mono-num text-[9px] px-1.5 py-0.5 rounded bg-black/75 text-[#e3e1ec] font-semibold">{item.sku}</span>
                    <span className="font-mono-num text-[9px] px-1.5 py-0.5 rounded bg-black/70 text-[#bbcabf]">{item.gender || 'Unisex'}</span>
                  </div>
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <button onClick={() => openEditPieceModal(item)} className="w-6 h-6 rounded bg-black/70 hover:bg-[#4edea3] hover:text-[#003824] flex items-center justify-center"><Pencil className="w-3 h-3" /></button>
                    <button onClick={() => requestDeletePiece(item)} className="w-6 h-6 rounded bg-black/70 hover:bg-[#fc7c78] hover:text-[#0d0e15] flex items-center justify-center"><Trash2 className="w-3 h-3" /></button>
                  </div>
                  <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between font-mono-num text-[9px]">
                    <span className="px-1.5 py-0.5 rounded bg-black/70 text-[#bbcabf]">Week {getWeekNumber(item)}</span>
                    <span className={`px-1.5 py-0.5 rounded font-semibold uppercase ${item.status === 'available' ? 'bg-[#4edea3] text-[#003824]' : item.status === 'reserved' ? 'bg-[#ffb95f] text-[#472a00]' : 'bg-[#93000a] text-[#ffdad6]'}`}>
                      {item.status === 'reserved' ? 'Pending Del' : item.status}
                    </span>
                  </div>
                </div>

                <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between font-mono-num text-[9px] text-[#86948a] uppercase">
                      <span className="truncate">{item.category} · {item.brand}</span>
                      <span className="text-[#4edea3] shrink-0">Size {item.size}</span>
                    </div>
                    <h3 className="text-[12px] font-semibold truncate mt-0.5">{item.title}</h3>
                    <div className="mt-1.5 p-1.5 rounded bg-[#0d0e15] flex items-center justify-between font-mono-num text-[9px] text-[#86948a]">
                      <span>Pit: <strong className="text-[#e3e1ec]">{item.pitToPitCm}cm</strong></span>
                      <span>Len: <strong className="text-[#e3e1ec]">{item.lengthCm}cm</strong></span>
                      <span className="text-[#4edea3]">{item.condition}</span>
                    </div>
                  </div>
                  {(linkedReel || item.linkedPostUrl) && (
                    <div className="flex items-center justify-between px-1.5 py-1 rounded bg-[#1a1b22] font-mono-num text-[9px]">
                      {linkedReel ? (
                        <button onClick={() => { setActiveTab('instagram'); setIgSubTab('reels'); openReelDetails(linkedReel); }} className="text-[#ffb95f] hover:underline flex items-center gap-1 truncate">
                          <Film className="w-2.5 h-2.5 shrink-0" />{linkedReel.code}
                        </button>
                      ) : <span className="text-[#86948a]">IG Post Linked</span>}
                      {item.linkedPostUrl && <a href={item.linkedPostUrl} target="_blank" rel="noreferrer" className="text-[#4edea3] hover:underline flex items-center gap-0.5 shrink-0">IG <ExternalLink className="w-2.5 h-2.5" /></a>}
                    </div>
                  )}
                  <div className="p-2 rounded bg-[#1a1b22] font-mono-num">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#86948a]">Cost <strong className="text-[#e3e1ec]">${item.costUsd}</strong></span>
                      <span className="text-[#4edea3] font-bold">${item.priceUsd} <span className="text-[9px] text-[#86948a] font-normal">COD</span></span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] mt-1 pt-1 border-t border-[#3c4a42]/25">
                      <span className="text-[#86948a]">{formatSYP(item.priceUsd, fxRate)}</span>
                      <span className="text-[#4edea3] font-semibold">+${profit.toFixed(0)} ({margin}%)</span>
                    </div>
                  </div>
                  {item.status === 'available' && (
                    <button onClick={() => openSaleModal(item)} className="w-full h-7 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[11px] flex items-center justify-center gap-1">
                      <Plus className="w-3.5 h-3.5" /><span>Mark Sold / Log Order</span>
                    </button>
                  )}
                </div>
              </div>
            );
          };

          return (
            <div className="flex flex-col">
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#3c4a42]/30">
                <div>
                  <div className="font-mono-num text-[10px] text-[#86948a]">AOORa Store / Clothes / <span className="text-[#4edea3]">Inventory (1-of-1)</span></div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <h1 className="text-[18px] font-semibold">Inventory — 1-of-1 Archive</h1>
                    <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#1e1f26] text-[#bbcabf]">{inventory.length} Tracked</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-[#1a1b22] p-0.5 rounded border border-[#3c4a42]/40">
                    <button onClick={() => setInvViewMode('grid')} className={`p-1 rounded ${invViewMode === 'grid' ? 'bg-[#292931] text-[#4edea3]' : 'text-[#86948a]'}`}><Grid className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setInvViewMode('table')} className={`p-1 rounded ${invViewMode === 'table' ? 'bg-[#292931] text-[#4edea3]' : 'text-[#86948a]'}`}><List className="w-3.5 h-3.5" /></button>
                  </div>
                  <button onClick={openAddPieceModal} className="h-7 px-3 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[12px] flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" /><span>Add Piece</span>
                    <kbd className="font-mono-num text-[9px] bg-[#003824]/20 px-1 rounded">N</kbd>
                  </button>
                </div>
              </div>

              <div className="px-4 py-2.5 bg-[#1a1b22] border-b border-[#3c4a42]/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {weekOptions.map((w) => (
                      <button key={w} onClick={() => setInvBatchFilter(w)} className={`px-2 py-1 rounded font-mono-num text-[10px] whitespace-nowrap ${invBatchFilter === w ? 'bg-[#1e1f26] text-[#e3e1ec] border border-[#3c4a42]/50' : 'text-[#86948a] hover:text-[#e3e1ec]'}`}>{w}</button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 font-mono-num text-[10px]">
                    {['all', 'available', 'reserved', 'sold'].map((st) => (
                      <button key={st} onClick={() => setInvStatusFilter(st)} className={`px-2 py-0.5 rounded capitalize ${invStatusFilter === st ? 'bg-[#292931] text-[#4edea3]' : 'text-[#86948a] hover:text-[#e3e1ec]'}`}>
                        {st === 'reserved' ? 'Pending Del' : st}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 font-mono-num text-[10px]">
                    <span className="text-[#86948a] mr-1">Gender:</span>
                    {['All', ...GENDERS].map((g) => (
                      <button key={g} onClick={() => setInvGenderFilter(g)} className={`px-2 py-0.5 rounded ${invGenderFilter === g ? 'bg-[#4edea3]/15 text-[#4edea3] border border-[#4edea3]/30' : 'bg-[#0d0e15] text-[#86948a] hover:text-[#e3e1ec]'}`}>{g}</button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3 h-3 text-[#86948a] absolute left-2.5 top-2" />
                    <input value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder="Filter SKU, title, brand, category..." className="w-full h-7 pl-7 pr-2 rounded bg-[#0d0e15] border border-[#3c4a42]/40 font-mono-num text-[10px] focus:outline-none focus:border-[#4edea3]" />
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 font-mono-num text-[10px]">
                  <div className="p-2 rounded bg-[#0d0e15] flex items-center justify-between"><span className="text-[#86948a]">Acquired Cost</span><span className="font-semibold">${totCost.toFixed(2)}</span></div>
                  <div className="p-2 rounded bg-[#0d0e15] flex items-center justify-between"><span className="text-[#86948a]">Projected Gross</span><span className="text-[#4edea3] font-semibold">${totGross.toFixed(2)}</span></div>
                  <div className="p-2 rounded bg-[#0d0e15] flex items-center justify-between"><span className="text-[#86948a]">Projected Net</span><span className="text-[#ffb95f] font-semibold">+${totNet.toFixed(2)}</span></div>
                  <div className="p-2 rounded bg-[#0d0e15] flex items-center justify-between"><span className="text-[#86948a]">Washed &amp; Ready</span><span className="text-[#4edea3] font-semibold">{prepPct}%</span></div>
                </div>
              </div>

              {invViewMode === 'grid' ? (
                <div className="p-4 space-y-6">
                  {invStatusFilter === 'all' ? (
                    <>
                      <section className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h2 className="text-[13px] font-semibold flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[#4edea3]" />Active Stock ({activePieces.length})</h2>
                          <span className="font-mono-num text-[10px] text-[#86948a]">Available &amp; Pending Delivery</span>
                        </div>
                        {activePieces.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">{activePieces.map((item) => renderCard(item, false))}</div>
                        ) : (
                          <div className="p-8 text-center rounded bg-[#1a1b22] border border-[#3c4a42]/30 space-y-2">
                            <div className="font-mono-num text-[11px] text-[#86948a]">
                              {inventory.length === 0 ? 'No pieces logged yet — click + Add Piece to start your Week 1 stock.' : 'No active pieces match the current filter.'}
                            </div>
                            {inventory.length === 0 && (
                              <button onClick={openAddPieceModal} className="px-3 h-7 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[11px] inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Add First Piece</button>
                            )}
                          </div>
                        )}
                      </section>
                      {soldPieces.length > 0 && (
                        <section className="space-y-2.5 pt-3 border-t border-[#fc7c78]/25">
                          <div className="flex items-center justify-between">
                            <h2 className="text-[13px] font-semibold text-[#ffb4ab] flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[#fc7c78]" />Sold Archive ({soldPieces.length})</h2>
                            <span className="font-mono-num text-[10px] text-[#86948a]">Delivered &amp; Paid History</span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">{soldPieces.map((item) => renderCard(item, true))}</div>
                        </section>
                      )}
                    </>
                  ) : filtered.length === 0 ? (
                    <div className="p-8 text-center rounded bg-[#1a1b22] border border-[#3c4a42]/30 font-mono-num text-[11px] text-[#86948a]">No pieces match this filter.</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">{filtered.map((item) => renderCard(item, item.status === 'sold'))}</div>
                  )}
                </div>
              ) : (
                <div className="p-4 overflow-x-auto">
                  <table className="w-full text-left border-collapse bg-[#1a1b22] rounded border border-[#3c4a42]/40">
                    <thead>
                      <tr className="h-8 bg-[#1e1f26] border-b border-[#3c4a42]/35 font-mono-num text-[10px] text-[#86948a] uppercase">
                        <th className="px-3">SKU</th><th className="px-3">Piece</th><th className="px-3">Week</th><th className="px-3">Size / cm</th>
                        <th className="px-3 text-right">Cost → COD</th><th className="px-3">Status</th><th className="px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3c4a42]/20 text-[12px]">
                      {filtered.length === 0 ? (
                        <tr><td colSpan={7} className="px-4 py-8 text-center font-mono-num text-[11px] text-[#86948a]">No pieces found.</td></tr>
                      ) : filtered.map((item) => (
                        <tr key={item.id} className="h-10 hover:bg-[#1e1f26]/80">
                          <td className="px-3 font-mono-num text-[11px] text-[#4edea3]">{item.sku}</td>
                          <td className="px-3 font-medium">
                            <div className="flex items-center gap-2">
                              {item.photoUrl && <img src={item.photoUrl} alt="" className="w-6 h-6 rounded object-cover shrink-0 border border-[#3c4a42]/40" />}
                              <span>{item.title} <span className="text-[10px] text-[#86948a]">· {item.category} · {item.gender || 'Unisex'}</span></span>
                            </div>
                          </td>
                          <td className="px-3 font-mono-num text-[10px] text-[#bbcabf]">Week {getWeekNumber(item)}</td>
                          <td className="px-3 font-mono-num text-[10px]">{item.size} ({item.pitToPitCm}×{item.lengthCm}cm)</td>
                          <td className="px-3 text-right font-mono-num text-[11px]">${item.costUsd} → <span className="text-[#4edea3] font-semibold">${item.priceUsd}</span></td>
                          <td className="px-3 font-mono-num text-[10px] uppercase">{item.status === 'reserved' ? 'pending del' : item.status}</td>
                          <td className="px-3 text-right space-x-1">
                            {item.status === 'available' && <button onClick={() => openSaleModal(item)} className="px-2 py-0.5 rounded bg-[#4edea3] text-[#003824] font-mono-num text-[10px] font-semibold">Book</button>}
                            <button onClick={() => openEditPieceModal(item)} className="p-1 text-[#bbcabf] hover:text-[#4edea3]"><Pencil className="w-3.5 h-3.5 inline" /></button>
                            <button onClick={() => requestDeletePiece(item)} className="p-1 text-[#bbcabf] hover:text-[#fc7c78]"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })()}

        {/* ================= TAB 3: DELIVERY SHEET ================= */}
        {activeTab === 'delivery' && (() => {
          const loopOrders = orders.filter((o) => o.deliveryLoop === deliveryLoop);
          const activeLoopOrders = loopOrders.filter((o) => !['cancelled', 'no_show'].includes(o.status));
          const visible = loopOrders.filter((o) => {
            if (delStatusFilter === 'pending' && ['delivered', 'cancelled', 'no_show'].includes(o.status)) return false;
            if (delStatusFilter === 'delivered' && o.status !== 'delivered') return false;
            if (delStatusFilter === 'cancelled' && !['cancelled', 'no_show'].includes(o.status)) return false;
            if (delSearch.trim() && !`${o.orderCode} ${o.igHandle} ${o.phone} ${o.district} ${o.customDistrict || ''} ${o.arabicAddress}`.toLowerCase().includes(delSearch.toLowerCase())) return false;
            return true;
          });

          const totalCod = activeLoopOrders.reduce((s, o) => s + o.priceUsd + (o.deliveryFeeUsd || 0), 0);
          const collectedCod = activeLoopOrders.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.priceUsd + (o.deliveryFeeUsd || 0), 0);
          const omarCash = activeLoopOrders.filter((o) => o.status === 'delivered' && o.assignedCourier === 'Omar').reduce((s, o) => s + o.priceUsd + (o.deliveryFeeUsd || 0), 0);
          const coFounderCash = activeLoopOrders.filter((o) => o.status === 'delivered' && o.assignedCourier === 'Co-Founder').reduce((s, o) => s + o.priceUsd + (o.deliveryFeeUsd || 0), 0);
          const pingConfirmedCount = activeLoopOrders.filter((o) => o.pingConfirmed).length;

          const grouped: Record<string, OrderItem[]> = {};
          visible.forEach((o) => {
            const key = o.district === 'Custom' ? `Custom:${o.customDistrict || 'Other'}` : o.district;
            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(o);
          });

          return (
            <div className="p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#3c4a42]/35">
                <div>
                  <div className="font-mono-num text-[10px] text-[#86948a]">AOORa Store / Clothes / <span className="text-[#4edea3]">Delivery Sheet</span></div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <h1 className="text-[18px] font-semibold">Delivery Sheet — COD Dispatch Loop</h1>
                    <span className="px-1.5 py-0.5 rounded bg-[#4edea3]/10 text-[#4edea3] font-mono-num text-[10px]">Confirmed Sales Trigger</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 bg-[#1a1b22] p-1 rounded border border-[#3c4a42]/40 font-mono-num text-[11px]">
                  {[{ id: 'monday', label: 'Monday Loop' }, { id: 'thursday', label: 'Thursday Loop' }, { id: 'custom', label: 'Custom Run' }].map((l) => (
                    <button key={l.id} onClick={() => setDeliveryLoop(l.id)} className={`px-2.5 py-1 rounded ${deliveryLoop === l.id ? 'bg-[#1e1f26] text-[#4edea3] font-semibold' : 'text-[#86948a] hover:text-[#e3e1ec]'}`}>
                      {l.label} ({orders.filter((o) => o.deliveryLoop === l.id && !['cancelled', 'no_show'].includes(o.status)).length})
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 font-mono-num">
                <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40">
                  <div className="text-[9px] uppercase text-[#86948a]">Active Stops</div>
                  <div className="text-[18px] font-semibold mt-1">{activeLoopOrders.length}</div>
                  <div className="text-[10px] text-[#bbcabf]">{activeLoopOrders.filter((o) => o.status === 'delivered').length} delivered</div>
                </div>
                <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40">
                  <div className="text-[9px] uppercase text-[#86948a]">Total Loop COD</div>
                  <div className="text-[18px] font-semibold text-[#ffb95f] mt-1">${totalCod.toFixed(0)}</div>
                  <div className="text-[10px] text-[#86948a]">{formatSYP(totalCod, fxRate)}</div>
                </div>
                <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40">
                  <div className="text-[9px] uppercase text-[#86948a]">Collected Paid</div>
                  <div className="text-[18px] font-semibold text-[#4edea3] mt-1">${collectedCod.toFixed(0)}</div>
                  <div className="text-[10px] text-[#86948a]">{formatSYP(collectedCod, fxRate)}</div>
                </div>
                <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40">
                  <div className="text-[9px] uppercase text-[#86948a]">Cash Held Breakdown</div>
                  <div className="text-[12px] font-semibold text-[#e3e1ec] mt-1.5">Omar: <span className="text-[#4edea3]">${omarCash.toFixed(0)}</span></div>
                  <div className="text-[11px] text-[#bbcabf]">Co-Founder: <span className="text-[#ffb95f]">${coFounderCash.toFixed(0)}</span></div>
                </div>
                <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40">
                  <div className="text-[9px] uppercase text-[#86948a]">2hr WA Pings</div>
                  <div className="text-[18px] font-semibold mt-1">{pingConfirmedCount} / {activeLoopOrders.length}</div>
                  <div className="text-[10px] text-[#4edea3]">{activeLoopOrders.length ? Math.round((pingConfirmedCount / activeLoopOrders.length) * 100) : 0}% confirmed</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1a1b22] p-2 rounded border border-[#3c4a42]/35">
                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 text-[#86948a] absolute left-2.5 top-2" />
                  <input value={delSearch} onChange={(e) => setDelSearch(e.target.value)} placeholder="Filter handle, address, phone..." className="w-full h-7 pl-8 pr-2 rounded bg-[#0d0e15] border border-[#3c4a42]/40 font-mono-num text-[10px] focus:outline-none focus:border-[#4edea3]" />
                </div>
                <div className="flex items-center gap-1 font-mono-num text-[10px]">
                  {[{ id: 'all', label: 'All' }, { id: 'pending', label: 'Pending' }, { id: 'delivered', label: 'Delivered' }, { id: 'cancelled', label: 'Cancelled / No-Show' }].map((st) => (
                    <button key={st.id} onClick={() => setDelStatusFilter(st.id)} className={`px-2.5 py-1 rounded ${delStatusFilter === st.id ? 'bg-[#1e1f26] text-[#4edea3]' : 'text-[#86948a] hover:text-[#e3e1ec]'}`}>{st.label}</button>
                  ))}
                </div>
              </div>

              {Object.keys(grouped).length === 0 ? (
                <div className="p-10 text-center rounded bg-[#1a1b22] border border-[#3c4a42]/35 space-y-2">
                  <Truck className="w-7 h-7 text-[#3c4a42] mx-auto" />
                  <div className="text-[13px] font-semibold">No deliveries scheduled on this loop</div>
                  <p className="font-mono-num text-[10px] text-[#86948a]">Book an order from Overview, Inventory, or IG Inbox to populate this dispatch sheet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(grouped).map(([groupKey, groupOrders]) => {
                    const first = groupOrders[0];
                    const dist = getDistrict(first.district, first.customDistrict);
                    const groupCod = groupOrders.filter((o) => !['cancelled', 'no_show'].includes(o.status)).reduce((s, o) => s + o.priceUsd + (o.deliveryFeeUsd || 0), 0);
                    return (
                      <div key={groupKey} className="space-y-2">
                        <div className="flex items-center justify-between px-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[14px] font-semibold"><span dir="rtl">{dist.ar}</span> · {dist.en}</span>
                            <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#292931] text-[#bbcabf]">[{dist.code}] · {groupOrders.length} stops</span>
                          </div>
                          <span className="font-mono-num text-[11px] text-[#ffb95f] font-semibold">COD: ${groupCod.toFixed(0)} ({formatSYP(groupCod, fxRate)})</span>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                          {groupOrders.map((o) => {
                            const item = inventory.find((i) => i.id === o.itemId);
                            const src = SOURCE_META[o.source] || SOURCE_META.ig_dm;
                            const delFee = o.deliveryFeeUsd || 0;
                            const totalStopCod = o.priceUsd + delFee;
                            const isDelivered = o.status === 'delivered';
                            const isClosed = ['delivered', 'cancelled', 'no_show'].includes(o.status);
                            return (
                              <div key={o.id} className={`p-3 rounded bg-[#1a1b22] border space-y-2.5 ${isDelivered ? 'border-[#4edea3]/30 opacity-85' : isClosed ? 'border-[#fc7c78]/30 opacity-75' : 'border-[#3c4a42]/45'}`}>
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-1.5 font-mono-num text-[10px]">
                                    <span className="px-1.5 py-0.5 rounded bg-[#292931] text-[#e3e1ec] font-semibold">{o.orderCode}</span>
                                    <span className={`px-1.5 py-0.5 rounded border ${src.cls}`}>{src.label}</span>
                                    <select
                                      disabled={isClosed}
                                      value={o.assignedCourier}
                                      onChange={async (e) => {
                                        try {
                                          const updated = await pbApi.orders.update(o.id, { assignedCourier: e.target.value });
                                          setOrders((prev) => upsertById(prev, updated));
                                        } catch { showToast('Failed to update courier', 'error'); }
                                      }}
                                      className="h-5 px-1.5 rounded bg-[#0d0e15] border border-[#3c4a42]/40 text-[#4edea3] text-[10px]"
                                    >
                                      <option value="Omar">Omar</option><option value="Co-Founder">Co-Founder</option><option value="Custom">{o.customCourierName || 'Custom'}</option>
                                    </select>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded border ${(STATUS_META[o.status] || STATUS_META.confirmed).cls}`}>
                                      {(STATUS_META[o.status] || STATUS_META.confirmed).label}
                                    </span>
                                    <button type="button" onClick={() => openEditOrderModal(o)} title="Edit order" className="p-1 rounded bg-[#0d0e15] hover:bg-[#4edea3]/20 text-[#86948a] hover:text-[#4edea3]">
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button type="button" onClick={() => setDeleteOrderTarget(o)} title="Delete order" className="p-1 rounded bg-[#0d0e15] hover:bg-[#93000a]/50 text-[#86948a] hover:text-[#ffb4ab]">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                                  <div className="sm:col-span-5">
                                    <div className="text-[12px] font-semibold text-[#4edea3]">{o.igHandle}</div>
                                    <div className="font-mono-num text-[10px] text-[#bbcabf] flex items-center gap-1 mt-0.5">
                                      <Phone className="w-3 h-3 text-[#86948a]" />{o.phone}
                                      <button onClick={() => { navigator.clipboard?.writeText(o.phone); showToast(`Copied ${o.phone}`); }} className="text-[#86948a] hover:text-[#4edea3]"><Copy className="w-3 h-3" /></button>
                                    </div>
                                  </div>
                                  <div className="sm:col-span-7 text-right"><p dir="rtl" className="text-[12px] text-[#e3e1ec] leading-snug">{o.arabicAddress}</p></div>
                                </div>

                                <div className="p-2 rounded bg-[#0d0e15] flex flex-wrap items-center justify-between gap-2 font-mono-num text-[10px]">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <Package className="w-3.5 h-3.5 text-[#4edea3] shrink-0" />
                                    <span className="text-[#e3e1ec] truncate">{item ? `${item.title} (${item.size})` : 'Piece'}</span>
                                    {item && <span className="text-[#86948a]">{item.sku}</span>}
                                  </div>
                                  <div className="text-right">
                                    <span className="text-[#bbcabf]">${o.priceUsd} + ${delFee} del = </span>
                                    <span className="text-[#ffb95f] font-bold">${totalStopCod}</span>
                                    <span className="text-[#86948a] ml-1">({formatSYP(totalStopCod, fxRate)})</span>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <button
                                    disabled={isClosed}
                                    onClick={async () => {
                                      try {
                                        const updated = await pbApi.orders.update(o.id, { pingSent: true, pingConfirmed: !o.pingConfirmed });
                                        setOrders((prev) => upsertById(prev, updated));
                                      } catch { showToast('Failed to update ping', 'error'); }
                                    }}
                                    className={`h-6 px-2 rounded font-mono-num text-[10px] flex items-center gap-1 border disabled:opacity-50 ${o.pingConfirmed ? 'bg-[#4edea3]/15 text-[#4edea3] border-[#4edea3]/30' : 'bg-[#1e1f26] text-[#bbcabf] border-[#3c4a42]/40'}`}
                                  >
                                    <CheckCircle2 className="w-3 h-3" />{o.pingConfirmed ? '2hr WA Ping Confirmed' : 'Toggle 2hr WA Ping'}
                                  </button>

                                  {!isClosed && (cancelPromptOrderId === o.id ? (
                                    <div className="flex items-center gap-1.5 font-mono-num text-[10px]">
                                      <button onClick={() => void cancelOrNoShowOrder(o.id, 'no_show')} className="h-6 px-2 rounded bg-[#fc7c78] text-[#0d0e15] font-semibold">Mark No-Show</button>
                                      <button onClick={() => void cancelOrNoShowOrder(o.id, 'cancelled')} className="h-6 px-2 rounded bg-[#292931] text-[#ffb4ab]">Cancel</button>
                                      <button onClick={() => setCancelPromptOrderId(null)} className="h-6 px-1.5 text-[#86948a]"><X className="w-3 h-3" /></button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <button onClick={() => setCancelPromptOrderId(o.id)} className="h-7 px-2 rounded bg-[#1e1f26] hover:bg-[#93000a]/40 text-[#ffb4ab] font-mono-num text-[10px]">✕ No-Show / Cancel</button>
                                      <button onClick={() => void markOrderDelivered(o.id)} className="h-7 px-2.5 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[11px]">✓ Mark Delivered &amp; Paid</button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* ================= TAB 4: INSTAGRAM (WEBHOOK INBOX + REELS) ================= */}
        {activeTab === 'instagram' && (
          <div className="flex flex-col min-h-[calc(100vh-36px)] w-full max-w-full overflow-x-hidden">
            <div className="px-4 py-2 bg-[#1a1b22] border-b border-[#3c4a42]/35 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#0d0e15] p-0.5 rounded border border-[#3c4a42]/40 font-mono-num text-[11px]">
                <button onClick={() => setIgSubTab('inbox')} className={`px-3 py-1 rounded flex items-center gap-1.5 ${igSubTab === 'inbox' ? 'bg-[#1e1f26] text-[#4edea3] font-semibold' : 'text-[#86948a] hover:text-[#e3e1ec]'}`}>
                  <MessageSquare className="w-3.5 h-3.5" /><span>IG Inbox &amp; DMs</span>
                  <span className={`px-1.5 rounded text-[9px] ${unansweredDmCount > 0 ? 'bg-[#ee9800]/20 text-[#ffb95f]' : 'bg-[#292931] text-[#86948a]'}`}>{unansweredDmCount} Unanswered</span>
                </button>
                <button onClick={() => setIgSubTab('reels')} className={`px-3 py-1 rounded flex items-center gap-1.5 ${igSubTab === 'reels' ? 'bg-[#1e1f26] text-[#4edea3] font-semibold' : 'text-[#86948a] hover:text-[#e3e1ec]'}`}>
                  <Film className="w-3.5 h-3.5" /><span>Reels &amp; Boosts</span>
                  <span className="px-1 rounded bg-[#292931] text-[#bbcabf] text-[9px]">{reels.length}</span>
                </button>
              </div>

              {igSubTab === 'inbox' ? (
                <div className="flex items-center flex-wrap gap-2 font-mono-num text-[10px]">
                  <span className="hidden lg:flex items-center gap-1.5 text-[#86948a]">@aoora.store · Webhook Ready</span>
                  <button onClick={() => setShowOrderPanel((v) => !v)} className="h-7 px-2.5 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/45 text-[#bbcabf] flex items-center gap-1">
                    <Package className="w-3 h-3 text-[#4edea3]" /><span>{showOrderPanel ? 'Hide Order Panel' : 'Open Order Panel'}</span>
                  </button>
                  <button onClick={() => setIgConnectModalOpen(true)} className="h-7 px-2.5 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold flex items-center gap-1.5">
                    <Link2 className="w-3 h-3" /><span>Connect Instagram</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button onClick={() => setNewReelModalOpen(true)} className="h-7 px-2.5 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/45 text-[11px] flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Log New Reel</button>
                  <button onClick={() => openBoostModal()} className="h-7 px-2.5 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[11px] flex items-center gap-1"><Rocket className="w-3.5 h-3.5" />Record Boost</button>
                </div>
              )}
            </div>

            {igSubTab === 'inbox' ? (() => {
              const filteredThreads = dmThreads.filter((t) => {
                if (dmFilter === 'unanswered' && !isThreadUnanswered(t)) return false;
                if (dmFilter === 'ad' && !t.sourceReelId && !t.reelCode) return false;
                if (dmFilter === 'story' && !t.storyPending) return false;
                if (dmSearch.trim() && !`${t.igHandle} ${t.messages.map((m) => m.text).join(' ')}`.toLowerCase().includes(dmSearch.toLowerCase())) return false;
                return true;
              });
              const activeCust = selectedThread ? customers.find((c) => c.igHandle.toLowerCase() === selectedThread.igHandle.toLowerCase()) : null;
              const auraPts = activeCust?.auraPoints || 0;
              const tierInfo = getAuraTier(auraPts);
              const activeThreadReel = selectedThread ? reels.find((r) => r.id === selectedThread.sourceReelId || (selectedThread.reelCode && r.reelCode === selectedThread.reelCode)) : null;
              const activeUnanswered = isThreadUnanswered(selectedThread);

              return (
                <div className="flex flex-1 h-[calc(100vh-80px)] w-full max-w-full overflow-hidden">
                  <section className="w-60 xl:w-64 shrink-0 min-w-0 bg-[#1a1b22] border-r border-[#3c4a42]/35 flex flex-col overflow-hidden">
                    <div className="p-2.5 space-y-2 border-b border-[#3c4a42]/30">
                      <div className="relative">
                        <Search className="w-3 h-3 text-[#86948a] absolute left-2 top-2" />
                        <input value={dmSearch} onChange={(e) => setDmSearch(e.target.value)} placeholder="Search @handle..." className="w-full h-7 pl-7 pr-2 rounded bg-[#0d0e15] border border-[#3c4a42]/40 font-mono-num text-[10px] focus:outline-none focus:border-[#4edea3]" />
                      </div>
                      <div className="flex items-center gap-1 font-mono-num text-[9px] flex-wrap">
                        {[{ id: 'all', label: 'All' }, { id: 'unanswered', label: `Unanswered (${unansweredDmCount})` }, { id: 'ad', label: 'Reel' }, { id: 'story', label: 'Story +300' }].map((f) => (
                          <button key={f.id} onClick={() => setDmFilter(f.id)} className={`px-1.5 py-0.5 rounded ${dmFilter === f.id ? 'bg-[#292931] text-[#4edea3]' : 'text-[#86948a] hover:text-[#e3e1ec]'}`}>{f.label}</button>
                        ))}
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto divide-y divide-[#3c4a42]/20">
                      {filteredThreads.length === 0 ? (
                        <div className="p-6 text-center font-mono-num text-[10px] text-[#86948a]">
                          {dmThreads.length === 0 ? 'Waiting for live Instagram webhook DMs...' : 'No threads match this filter.'}
                        </div>
                      ) : filteredThreads.map((t) => {
                        const active = selectedThread?.id === t.id;
                        const lastMsg = t.messages[t.messages.length - 1];
                        const linkedReel = reels.find((r) => r.id === t.sourceReelId || (t.reelCode && r.reelCode === t.reelCode));
                        return (
                          <button key={t.id} onClick={() => setSelectedThreadId(t.id)} className={`w-full text-left p-2.5 relative ${active ? 'bg-[#1e1f26]' : 'hover:bg-[#1e1f26]/60'}`}>
                            {active && <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#4edea3]" />}
                            <div className="flex items-start gap-2 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-[#33343c] flex items-center justify-center font-mono-num text-[10px] font-bold text-[#4edea3] shrink-0">{getInitials(t.igHandle)}</div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-1"><span className="text-[12px] font-semibold truncate">{t.igHandle}</span><span className="font-mono-num text-[9px] text-[#86948a] shrink-0">{t.timeAgo}</span></div>
                                <p dir={isArabicText(lastMsg?.text) ? 'rtl' : 'ltr'} className={`text-[11px] text-[#bbcabf] truncate mt-0.5 ${isArabicText(lastMsg?.text) ? 'text-right' : ''}`}>{lastMsg?.text}</p>
                                <div className="flex items-center gap-1 mt-1 flex-wrap">
                                  {linkedReel && <span className="font-mono-num text-[9px] px-1 rounded border bg-[#ee9800]/15 text-[#ffb95f] border-[#ffb95f]/30 truncate max-w-[130px]">{linkedReel.code}</span>}
                                  {t.storyPending && !t.auraApproved && <span className="font-mono-num text-[9px] px-1 rounded bg-[#fc7c78]/15 text-[#ffb3af]">Story +300</span>}
                                  {isThreadUnanswered(t) && <span className="ml-auto w-2 h-2 rounded-full bg-[#ffb95f]" />}
                                </div>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="flex-1 flex flex-col bg-[#0d0e15] min-w-0 overflow-hidden">
                    {!selectedThread ? (
                      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2.5">
                        <MessageSquare className="w-7 h-7 text-[#3c4a42]" />
                        <div className="text-[13px] font-semibold text-[#e3e1ec]">Instagram Webhook Inbox Ready</div>
                        <p className="font-mono-num text-[10px] text-[#86948a] max-w-xs">Connect @aoora.store to automatically stream live DMs and Reel stats into PocketBase.</p>
                        <button onClick={() => setIgConnectModalOpen(true)} className="h-7 px-3 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[11px] flex items-center gap-1.5">
                          <Link2 className="w-3.5 h-3.5" />Connect Instagram
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="px-3 py-2 bg-[#1e1f26] border-b border-[#3c4a42]/35 flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0 flex-wrap">
                            <div className="w-6 h-6 rounded-full bg-[#4edea3]/15 text-[#4edea3] font-mono-num text-[10px] font-bold flex items-center justify-center shrink-0">{getInitials(selectedThread.igHandle)}</div>
                            <span className="text-[13px] font-semibold truncate">{selectedThread.igHandle}</span>
                            {activeThreadReel && (
                              <button onClick={() => { setIgSubTab('reels'); openReelDetails(activeThreadReel); }} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#ee9800]/15 text-[#ffb95f] border border-[#ffb95f]/30 font-mono-num text-[9px] truncate max-w-[200px]">
                                <Film className="w-2.5 h-2.5 shrink-0" /><span className="truncate">{activeThreadReel.title}</span>
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button onClick={() => void toggleThreadAnswered(selectedThread)} className={`h-6 px-2 rounded font-mono-num text-[10px] border ${activeUnanswered ? 'bg-[#ee9800]/15 text-[#ffb95f] border-[#ffb95f]/35' : 'bg-[#4edea3]/10 text-[#4edea3] border-[#4edea3]/30'}`}>
                              {activeUnanswered ? 'Mark Answered' : 'Answered ✓'}
                            </button>
                            <button onClick={() => setSelectedThreadId(null)} className="w-6 h-6 rounded bg-[#292931] text-[#86948a] hover:text-[#e3e1ec] flex items-center justify-center"><X className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                          {selectedThread.messages.map((m) => {
                            const isOut = m.sender !== 'customer';
                            const rtl = isArabicText(m.text);
                            return (
                              <div key={m.id} className={`flex flex-col max-w-[82%] ${isOut ? 'ml-auto items-end' : 'items-start'}`}>
                                <div className="font-mono-num text-[9px] text-[#86948a] mb-0.5 px-1">{isOut ? `AOORa Store · ${m.time}` : `${selectedThread.igHandle} · ${m.time}`}</div>
                                <div dir={rtl ? 'rtl' : 'ltr'} className={`p-2.5 rounded-lg text-[12px] leading-relaxed break-words ${rtl ? 'text-right' : ''} ${isOut ? 'bg-[#292931]' : 'bg-[#1e1f26] border border-[#3c4a42]/30'}`}>{m.text}</div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="px-3 py-1.5 bg-[#1a1b22] border-t border-[#3c4a42]/25 flex items-center gap-1.5 overflow-x-auto">
                          {[
                            { label: '📐 Measurements', text: 'القياسات بالسنتيمتر جاهزة، قطعة 1-of-1 مغسولة ومكوية وجاهزة للتوصيل.' },
                            { label: '📍 Ask Area & Phone', text: 'لو سمحت ابعتلنا الحي بالتفصيل بدمشق ورقم الموبايل للتأكيد.' },
                            { label: '🚚 Thursday Loop', text: 'تم الحجز! التوصيل يوم الخميس مع اتصال تأكيد قبل بساعتين.' },
                          ].map((chip) => (
                            <button key={chip.label} onClick={() => void sendDmMessage(chip.text)} className="px-2 py-1 rounded bg-[#292931] hover:bg-[#33343c] font-mono-num text-[10px] text-[#bbcabf] whitespace-nowrap">{chip.label}</button>
                          ))}
                        </div>

                        <form onSubmit={(e) => { e.preventDefault(); void sendDmMessage(); }} className="p-2.5 bg-[#1e1f26] border-t border-[#3c4a42]/35 flex gap-2 min-w-0">
                          <input value={dmInput} onChange={(e) => setDmInput(e.target.value)} placeholder={`Reply to ${selectedThread.igHandle}...`} className="flex-1 min-w-0 h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/40 text-[12px] focus:outline-none focus:border-[#4edea3]" />
                          <button type="submit" className="h-8 px-3 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[12px] flex items-center gap-1 shrink-0"><Send className="w-3.5 h-3.5" />Send</button>
                        </form>
                      </>
                    )}
                  </section>

                  {showOrderPanel && (
                    <aside className="w-72 xl:w-80 shrink-0 min-w-0 bg-[#1a1b22] border-l border-[#3c4a42]/35 overflow-y-auto p-3 space-y-3">
                      {!selectedThread ? (
                        <div className="p-4 rounded bg-[#1e1f26] border border-[#3c4a42]/35 text-center font-mono-num text-[10px] text-[#86948a]">Select a DM thread to use Fast Order Entry &amp; Aura Inspector.</div>
                      ) : (
                        <>
                          <div className="p-2.5 rounded bg-[#1e1f26] border border-[#3c4a42]/35 space-y-2">
                            <div className="flex items-center justify-between gap-2"><span className="text-[12px] font-semibold truncate">{selectedThread.igHandle}</span><span className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${tierInfo.badgeCls}`}>{tierInfo.tier}</span></div>
                            <div className="flex items-baseline justify-between font-mono-num"><span className="text-[16px] font-bold text-[#4edea3]">{auraPts.toLocaleString()} Aura</span><span className="text-[10px] text-[#86948a]">{tierInfo.needed > 0 ? `${tierInfo.needed} to next` : 'Max Tier'}</span></div>
                            <div className="w-full h-1.5 rounded-full bg-[#0d0e15] overflow-hidden"><div className="h-full bg-[#4edea3]" style={{ width: `${tierInfo.pct}%` }} /></div>
                            {selectedThread.storyPending && (
                              <button
                                disabled={selectedThread.auraApproved}
                                onClick={async () => {
                                  await awardAura({ customerId: activeCust?.id, igHandle: selectedThread.igHandle, points: 300, reason: 'Verified IG Story Mention (@aoora.store)' });
                                  const updated = await pbApi.dm_threads.update(selectedThread.id, { auraApproved: true });
                                  setDmThreads((prev) => upsertById(prev, updated));
                                }}
                                className={`w-full h-7 rounded font-mono-num text-[11px] font-semibold flex items-center justify-center gap-1 ${selectedThread.auraApproved ? 'bg-[#292931] text-[#4edea3]' : 'bg-[#4edea3] text-[#003824]'}`}
                              >
                                <Star className="w-3.5 h-3.5" />{selectedThread.auraApproved ? 'Approved (+300 Aura)' : 'Approve +300 Aura'}
                              </button>
                            )}
                          </div>

                          <div className="p-2.5 rounded bg-[#1e1f26] border border-[#3c4a42]/35 space-y-2">
                            <div className="flex items-center justify-between"><span className="text-[12px] font-semibold">Fast Order Entry (COD)</span><span className="font-mono-num text-[9px] text-[#4edea3]">1-of-1 Lock</span></div>
                            <select value={inboxOrderForm.itemId} onChange={(e) => { const it = availPieces.find((x) => x.id === e.target.value); setInboxOrderForm((f) => ({ ...f, itemId: e.target.value, priceUsd: it ? String(it.priceUsd) : '' })); }} className="w-full h-7 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 text-[11px]">
                              {availPieces.length === 0 && <option value="">No available pieces</option>}
                              {availPieces.map((p) => <option key={p.id} value={p.id}>{p.sku} · {p.title} ({p.size}) — ${p.priceUsd}</option>)}
                            </select>
                            <div className="grid grid-cols-2 gap-2">
                              <div><label className="font-mono-num text-[9px] text-[#86948a] block mb-0.5">Price</label><CurrencyInput compact valueUsd={inboxOrderForm.priceUsd} onChangeUsd={(v) => setInboxOrderForm((f) => ({ ...f, priceUsd: v }))} fxRate={fxRate} /></div>
                              <div><label className="font-mono-num text-[9px] text-[#86948a] block mb-0.5">Delivery</label><CurrencyInput compact valueUsd={inboxOrderForm.deliveryFeeUsd} onChangeUsd={(v) => setInboxOrderForm((f) => ({ ...f, deliveryFeeUsd: v }))} fxRate={fxRate} /></div>
                            </div>
                            <select value={inboxOrderForm.district} onChange={(e) => setInboxOrderForm((f) => ({ ...f, district: e.target.value }))} className="w-full h-7 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 text-[11px]">
                              {DISTRICTS.map((d) => <option key={d.key} value={d.key}>{d.en} · {d.ar}</option>)}
                              <option value="Custom">Custom Area...</option>
                            </select>
                            <textarea dir="rtl" rows={2} value={inboxOrderForm.arabicAddress} onChange={(e) => setInboxOrderForm((f) => ({ ...f, arabicAddress: e.target.value }))} placeholder="العنوان التفصيلي..." className="w-full p-1.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 text-[11px] text-right resize-none" />
                            <div className="grid grid-cols-2 gap-1.5">
                              <input value={inboxOrderForm.phone} onChange={(e) => setInboxOrderForm((f) => ({ ...f, phone: e.target.value }))} className="w-full h-7 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-[10px]" />
                              <select value={inboxOrderForm.deliveryLoop} onChange={(e) => setInboxOrderForm((f) => ({ ...f, deliveryLoop: e.target.value }))} className="w-full h-7 px-1.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-[10px]">
                                <option value="monday">Monday</option><option value="thursday">Thursday</option><option value="custom">Custom</option>
                              </select>
                            </div>
                            <button disabled={!inboxOrderForm.itemId} onClick={() => void createOrder({ ...inboxOrderForm, isHold: false })} className="w-full h-8 rounded bg-[#4edea3] hover:bg-[#6ffbbe] disabled:opacity-40 text-[#003824] font-semibold text-[11px]">Confirm Order (Lock Piece)</button>
                            <button disabled={!inboxOrderForm.itemId} onClick={() => void createOrder({ ...inboxOrderForm, isHold: true })} className="w-full h-6 rounded bg-[#292931] disabled:opacity-40 text-[#bbcabf] font-mono-num text-[10px]">Hold Stock 2h (Pending)</button>
                          </div>
                        </>
                      )}
                    </aside>
                  )}
                </div>
              );
            })() : (() => {
              const adPoolCap = Math.max(1, Number(adBudgetCapUsd) || 40);
              const totalDms = reels.reduce((s, r) => s + r.dms, 0);
              const avgCostPerDm = totalDms > 0 ? (totalAdSpend / totalDms).toFixed(2) : '0.00';
              const enrichedReels = reels.map((r) => {
                const reelOrders = orders.filter((o) => o.sourceReelId === r.id && !['cancelled', 'no_show'].includes(o.status));
                const paid = reelOrders.filter((o) => o.status === 'delivered');
                const grossProfit = paid.reduce((s, o) => {
                  const it = inventory.find((i) => i.id === o.itemId);
                  return s + (o.priceUsd - (it ? it.costUsd : 0));
                }, 0);
                return { ...r, closedOrders: paid.length, pendingCount: reelOrders.length - paid.length, grossProfit, costPerDm: r.dms > 0 ? (r.spendUsd / r.dms).toFixed(2) : '0.00', selfFunded: r.spendUsd > 0 && grossProfit >= r.spendUsd };
              });
              const organicWinners = enrichedReels.filter((r) => r.status === 'organic' && r.saves >= 100);
              const totalFlywheelOrders = enrichedReels.reduce((s, r) => s + r.closedOrders, 0);
              const totalFlywheelProfit = enrichedReels.reduce((s, r) => s + r.grossProfit, 0);
              const visibleReels = enrichedReels.filter((r) => reelFilter === 'organic' ? r.status === 'organic' : reelFilter === 'boosted' ? r.status === 'boosted' : reelFilter === 'top' ? (r.closedOrders >= 1 || r.grossProfit > 0) : true);

              return (
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono-num">
                    <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40 space-y-1.5">
                      <div className="text-[10px] uppercase text-[#86948a]">Monthly Reel Cadence</div>
                      <div className="flex items-baseline justify-between"><span className="text-[18px] font-semibold">{reels.length} / 10</span><span className="text-[11px] text-[#4edea3]">{Math.min(100, Math.round((reels.length / 10) * 100))}%</span></div>
                      <div className="w-full h-1 bg-[#33343c] rounded-full overflow-hidden"><div className="h-full bg-[#4edea3]" style={{ width: `${Math.min(100, Math.round((reels.length / 10) * 100))}%` }} /></div>
                    </div>
                    <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase text-[#86948a]">Total Ad Spend</span>
                        <button onClick={async () => { if (editingAdCap) await saveSettings({ adPoolUsd: Number(adBudgetCapUsd) || 40 }); setEditingAdCap((v) => !v); }} className="text-[9px] text-[#4edea3] hover:underline">{editingAdCap ? 'Save' : 'Edit Pool'}</button>
                      </div>
                      {editingAdCap ? <CurrencyInput compact valueUsd={adBudgetCapUsd} onChangeUsd={setAdBudgetCapUsd} fxRate={fxRate} /> : (
                        <div className="flex items-baseline gap-1"><span className="text-[18px] font-semibold">${totalAdSpend.toFixed(0)}</span><span className="text-[11px] text-[#86948a]">/ ${adPoolCap.toFixed(0)} Pool</span></div>
                      )}
                      <div className="text-[10px] text-[#86948a]">{formatSYP(totalAdSpend, fxRate)}</div>
                    </div>
                    <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40 space-y-1.5">
                      <div className="text-[10px] uppercase text-[#86948a]">Cost per DM</div>
                      <div className="flex items-baseline justify-between"><span className="text-[18px] font-semibold">${avgCostPerDm}</span><span className="text-[10px] text-[#4edea3]">{totalDms} DMs</span></div>
                      <div className="text-[10px] text-[#86948a]">IG Direct routed</div>
                    </div>
                    <div className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40 space-y-1.5">
                      <div className="text-[10px] uppercase text-[#86948a]">Boost Flywheel ROI</div>
                      <div className="text-[18px] font-semibold text-[#4edea3]">{totalFlywheelOrders} Paid · +${totalFlywheelProfit.toFixed(0)}</div>
                      <div className="text-[10px] text-[#bbcabf]">Net vs ads: ${(totalFlywheelProfit - totalAdSpend).toFixed(0)}</div>
                    </div>
                  </div>

                  {organicWinners.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2"><Flame className="w-4 h-4 text-[#ffb95f]" /><h2 className="text-[13px] font-semibold">Ready to Boost (Organic Winners)</h2></div>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {organicWinners.map((r) => (
                          <div key={r.id} className="p-3 rounded bg-[#1a1b22] border border-[#ffb95f]/35 flex items-center justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="font-mono-num text-[10px] text-[#ffb95f]">{r.code} · Algorithm Push Detected</div>
                              <div className="text-[13px] font-semibold truncate">{r.title}</div>
                              <div className="font-mono-num text-[10px] text-[#bbcabf]">{(r.reach / 1000).toFixed(1)}k reach · <span className="text-[#4edea3]">{r.saves} saves</span> · {r.shares} shares</div>
                            </div>
                            <button onClick={() => openBoostModal(r.id)} className="h-7 px-3 rounded bg-[#4edea3] text-[#003824] font-semibold text-[11px] shrink-0 flex items-center gap-1"><Rocket className="w-3.5 h-3.5" />Boost Reel</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="bg-[#1a1b22] border border-[#3c4a42]/40 rounded overflow-hidden">
                    <div className="p-2.5 border-b border-[#3c4a42]/30 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold">All Reels Performance Log</span>
                      <div className="flex items-center gap-1 bg-[#0d0e15] p-0.5 rounded border border-[#3c4a42]/40 font-mono-num text-[10px]">
                        {[{ id: 'all', label: 'All' }, { id: 'organic', label: 'Organic' }, { id: 'boosted', label: 'Boosted' }, { id: 'top', label: 'Top Converters' }].map((t) => (
                          <button key={t.id} onClick={() => setReelFilter(t.id)} className={`px-2 py-0.5 rounded ${reelFilter === t.id ? 'bg-[#1e1f26] text-[#4edea3]' : 'text-[#86948a]'}`}>{t.label}</button>
                        ))}
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[760px]">
                        <thead>
                          <tr className="h-8 bg-[#1e1f26] border-b border-[#3c4a42]/30 font-mono-num text-[10px] text-[#86948a] uppercase">
                            <th className="px-3">Reel</th><th className="px-3">Status</th><th className="px-3">Reach · Saves · Shares</th><th className="px-3">Ad Spend</th>
                            <th className="px-3">DMs</th><th className="px-3">Orders</th><th className="px-3">Gross Profit</th><th className="px-3 text-right">Flywheel</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#3c4a42]/20 text-[12px]">
                          {visibleReels.length === 0 ? (
                            <tr><td colSpan={8} className="px-4 py-8 text-center font-mono-num text-[11px] text-[#86948a]">No reels logged yet — click + Log New Reel above.</td></tr>
                          ) : visibleReels.map((r) => (
                            <tr key={r.id} onClick={() => openReelDetails(r)} className="h-10 hover:bg-[#292931]/70 cursor-pointer">
                              <td className="px-3 font-medium"><span className="font-mono-num text-[10px] text-[#4edea3] mr-1.5">{r.code}</span>{r.title}</td>
                              <td className="px-3"><span className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded ${r.status === 'boosted' ? 'bg-[#4edea3]/10 text-[#4edea3]' : 'bg-[#292931] text-[#bbcabf]'}`}>{r.status === 'boosted' ? `Boosted ($${r.spendUsd})` : 'Organic Only'}</span></td>
                              <td className="px-3 font-mono-num text-[11px] text-[#bbcabf]">{(r.reach / 1000).toFixed(1)}k · {r.saves}s · {r.shares}sh</td>
                              <td className="px-3 font-mono-num text-[11px]">${r.spendUsd.toFixed(2)}</td>
                              <td className="px-3 font-mono-num text-[11px] text-[#bbcabf]">{r.dms} · ${r.costPerDm}/DM</td>
                              <td className="px-3 font-mono-num text-[11px] font-semibold">{r.closedOrders} paid{r.pendingCount > 0 ? <span className="text-[#ffb95f] font-normal"> (+{r.pendingCount})</span> : ''}</td>
                              <td className={`px-3 font-mono-num text-[11px] font-semibold ${r.grossProfit > 0 ? 'text-[#4edea3]' : 'text-[#86948a]'}`}>+${r.grossProfit.toFixed(0)}</td>
                              <td className="px-3 text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  {r.selfFunded ? <span className="font-mono-num text-[10px] bg-[#4edea3]/15 text-[#4edea3] border border-[#4edea3]/30 px-2 py-0.5 rounded font-semibold">Self-Funded ✓</span>
                                    : <button onClick={() => openBoostModal(r.id)} className="font-mono-num text-[10px] bg-[#292931] hover:bg-[#4edea3] hover:text-[#003824] text-[#ffb95f] px-2 py-0.5 rounded">{r.status === 'organic' ? 'Boost Reel →' : '+ Add Spend'}</button>}
                                  <button
                                    type="button"
                                    onClick={() => void deleteReel(r.id)}
                                    title="Delete reel"
                                    className="p-1 rounded bg-[#0d0e15] hover:bg-[#93000a]/50 text-[#86948a] hover:text-[#ffb4ab]"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ================= TAB 5: CUSTOMERS & AURA CRM ================= */}
        {activeTab === 'customers' && (() => {
          const enrichedCustomers = customers.map((c) => {
            const allOrders = orders.filter((o) => o.customerId === c.id);
            const paid = allOrders.filter((o) => o.status === 'delivered');
            return { ...c, allOrders, orderCount: allOrders.length, deliveredOrdersCount: paid.length, lifetimeSpend: paid.reduce((s, o) => s + o.priceUsd, 0), tier: getAuraTier(c.auraPoints) };
          });
          const filteredCustomers = enrichedCustomers.filter((c) => {
            if (custFilter === 'repeat' && c.deliveredOrdersCount < 2) return false;
            if (custFilter === 'near' && c.tier.needed > 500) return false;
            if (custFilter === 'noshow' && (c.noShowCount || 0) === 0) return false;
            if (custSearch.trim() && !`${c.igHandle} ${c.phone} ${c.district}`.toLowerCase().includes(custSearch.toLowerCase())) return false;
            return true;
          });
          const activeClient = enrichedCustomers.find((c) => c.id === selectedCustomerId) || enrichedCustomers[0] || null;
          const clientLedger = auraLedger.filter((l) => l.customerId === activeClient?.id);
          const clientOrders = activeClient?.allOrders || [];

          return (
            <div className="p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#3c4a42]/35">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-[18px] font-semibold">Customers &amp; Aura CRM</h1>
                    <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#4edea3]/10 text-[#4edea3] border border-[#4edea3]/25">AURA ENGINE v2.1</span>
                  </div>
                  <p className="text-[11px] text-[#bbcabf] mt-0.5">Cross-Store Buyer Ledger &amp; Tier Progression · AOORa Store Community</p>
                </div>
                <button
                  onClick={() => {
                    if (customers.length === 0) { showToast('No customers yet — book an order first', 'warn'); return; }
                    setManualAuraForm({ customerId: activeClient?.id || customers[0].id, points: '300', reasonPreset: 'Unboxing Story Tag', customReason: '' });
                    setManualAuraOpen(true);
                  }}
                  className="h-7 px-3 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[12px] flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /><span>Add Manual Aura</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { tier: 'TIER 1 · 1,500 AURA', title: 'Free Damascus Delivery', perk: '$0 delivery fee on all loops', count: `${enrichedCustomers.filter((c) => c.auraPoints >= 1500).length} unlocked`, cls: 'text-[#4edea3]' },
                  { tier: 'TIER 2 · 3,000 AURA', title: '15% Off / Mystery Piece', perk: '15% off or archival vintage gift', count: `${enrichedCustomers.filter((c) => c.auraPoints >= 3000).length} unlocked`, cls: 'text-[#ffb95f]' },
                  { tier: 'TIER 3 · 6,000 AURA', title: 'Exclusive Aura Reward', perk: '24h archive early access + custom piece', count: `${enrichedCustomers.filter((c) => c.auraPoints >= 6000).length} unlocked`, cls: 'text-[#ffb3af]' },
                ].map((t) => (
                  <div key={t.tier} className="p-3 rounded bg-[#1a1b22] border border-[#3c4a42]/40 space-y-1.5">
                    <div className="flex items-center justify-between font-mono-num text-[10px]"><span className={`font-semibold ${t.cls}`}>{t.tier}</span><span className="px-1.5 py-0.5 rounded bg-[#292931] text-[#e3e1ec]">{t.count}</span></div>
                    <div className="text-[14px] font-semibold">{t.title}</div>
                    <div className="text-[11px] text-[#86948a]">{t.perk}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                <div className="xl:col-span-8 bg-[#1a1b22] border border-[#3c4a42]/40 rounded overflow-hidden">
                  <div className="p-2.5 border-b border-[#3c4a42]/30 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 font-mono-num text-[10px] flex-wrap">
                      {[{ id: 'all', label: `All (${customers.length})` }, { id: 'repeat', label: 'Repeat Buyers' }, { id: 'near', label: 'Near Tier Unlock' }, { id: 'noshow', label: 'No-Show Flagged' }].map((f) => (
                        <button key={f.id} onClick={() => setCustFilter(f.id)} className={`px-2 py-1 rounded ${custFilter === f.id ? 'bg-[#292931] text-[#4edea3]' : 'text-[#86948a]'}`}>{f.label}</button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-56">
                      <Search className="w-3 h-3 text-[#86948a] absolute left-2 top-2" />
                      <input value={custSearch} onChange={(e) => setCustSearch(e.target.value)} placeholder="Search handle, phone, area..." className="w-full h-7 pl-7 pr-2 rounded bg-[#0d0e15] border border-[#3c4a42]/40 font-mono-num text-[10px]" />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="h-8 bg-[#1e1f26] border-b border-[#3c4a42]/30 font-mono-num text-[10px] text-[#86948a] uppercase">
                          <th className="px-2.5">Customer</th><th className="px-2.5">Area</th><th className="px-2.5">Orders</th><th className="px-2.5">Aura</th>
                          <th className="px-2.5">Tier</th><th className="px-2.5">Reliability</th><th className="px-2.5 text-right">Quick</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#3c4a42]/20 text-[12px]">
                        {filteredCustomers.length === 0 ? (
                          <tr><td colSpan={7} className="px-4 py-8 text-center font-mono-num text-[11px] text-[#86948a]">No customers yet — book an order first.</td></tr>
                        ) : filteredCustomers.map((c) => {
                          const dist = getDistrict(c.district);
                          return (
                            <tr key={c.id} onClick={() => setSelectedCustomerId(c.id)} className={`h-11 cursor-pointer ${activeClient?.id === c.id ? 'bg-[#292931]' : 'hover:bg-[#1e1f26]/80'}`}>
                              <td className="px-2.5">
                                <div className="flex items-center gap-2">
                                  <div className={`w-6 h-6 rounded flex items-center justify-center font-mono-num text-[10px] font-bold shrink-0 ${c.noShowCount > 0 ? 'bg-red-900/50 text-[#ffb4ab]' : 'bg-[#4edea3]/15 text-[#4edea3]'}`}>{getInitials(c.igHandle)}</div>
                                  <div className="min-w-0"><div className="font-mono-num text-[11px] font-semibold truncate">{c.igHandle}</div><div className="font-mono-num text-[9px] text-[#86948a]">{c.phone}</div></div>
                                </div>
                              </td>
                              <td className="px-2.5 font-mono-num text-[10px] whitespace-nowrap"><span dir="rtl">{dist.ar}</span> · {dist.en}</td>
                              <td className="px-2.5 font-mono-num text-[10px] whitespace-nowrap"><div className="font-semibold">{c.orderCount} · ${c.lifetimeSpend}</div><div className="text-[9px] text-[#86948a]">{c.deliveredOrdersCount} paid</div></td>
                              <td className="px-2.5">
                                <div className="w-20 space-y-1">
                                  <div className="flex justify-between font-mono-num text-[10px]"><span className="text-[#4edea3] font-semibold">{c.auraPoints.toLocaleString()}</span><span className="text-[#86948a]">{(c.tier.next / 1000).toFixed(1)}k</span></div>
                                  <div className="w-full h-1 rounded-full bg-[#0d0e15] overflow-hidden"><div className="h-full bg-[#4edea3]" style={{ width: `${c.tier.pct}%` }} /></div>
                                </div>
                              </td>
                              <td className="px-2.5 whitespace-nowrap"><span className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded border ${c.tier.badgeCls}`}>{c.tier.tier}</span></td>
                              <td className="px-2.5 font-mono-num text-[10px] whitespace-nowrap">
                                {c.noShowCount > 0 ? <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#93000a]/30 text-[#ffb4ab] border border-[#ffb4ab]/30 font-semibold"><AlertTriangle className="w-3 h-3" />{c.noShowCount} No-Show</span>
                                  : <span className="inline-flex items-center gap-1 text-[#4edea3] font-medium"><ShieldCheck className="w-3 h-3" />100% COD</span>}
                              </td>
                              <td className="px-2.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                  <button onClick={() => void awardAura({ customerId: c.id, igHandle: c.igHandle, points: 300, reason: 'IG Story Tag Bonus' })} className="px-2 py-0.5 rounded bg-[#1e1f26] hover:bg-[#4edea3] hover:text-[#003824] font-mono-num text-[10px] text-[#4edea3]">+300 Tag</button>
                                  <button type="button" onClick={() => openEditCustomerModal(c)} title="Edit customer" className="p-1 rounded bg-[#1e1f26] hover:bg-[#4edea3]/20 text-[#86948a] hover:text-[#4edea3]">
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button type="button" onClick={() => { setDeleteCustomerWithOrders(false); setDeleteCustomerTarget(c); }} title="Delete customer" className="p-1 rounded bg-[#1e1f26] hover:bg-[#93000a]/50 text-[#86948a] hover:text-[#ffb4ab]">
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {!activeClient ? (
                  <div className="xl:col-span-4 bg-[#1a1b22] border border-[#3c4a42]/40 rounded p-6 text-center space-y-2">
                    <Users className="w-6 h-6 text-[#3c4a42] mx-auto" /><div className="text-[13px] font-semibold">No Client Selected</div>
                    <p className="font-mono-num text-[10px] text-[#86948a]">Book your first order to see buyer profiles and Aura history.</p>
                  </div>
                ) : (
                  <div className="xl:col-span-4 bg-[#1a1b22] border border-[#3c4a42]/40 rounded p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-[#4edea3] text-[#003824] font-mono-num text-[14px] font-bold flex items-center justify-center shrink-0">{getInitials(activeClient.igHandle)}</div>
                        <div className="min-w-0"><div className="text-[14px] font-semibold truncate">{activeClient.igHandle}</div><div className="font-mono-num text-[10px] text-[#86948a]">{activeClient.phone}</div></div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded border ${activeClient.tier.badgeCls}`}>{activeClient.tier.tier}</span>
                        <button type="button" onClick={() => openEditCustomerModal(activeClient)} title="Edit customer" className="p-1.5 rounded bg-[#0d0e15] hover:bg-[#4edea3]/20 text-[#86948a] hover:text-[#4edea3]">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => { setDeleteCustomerWithOrders(false); setDeleteCustomerTarget(activeClient); }} title="Delete customer" className="p-1.5 rounded bg-[#0d0e15] hover:bg-[#93000a]/50 text-[#86948a] hover:text-[#ffb4ab]">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded bg-[#0d0e15] space-y-1.5">
                      <div className="flex items-baseline justify-between font-mono-num"><span className="text-[22px] font-bold text-[#4edea3]">{activeClient.auraPoints.toLocaleString()} <span className="text-[10px] font-normal">AURA</span></span><span className="text-[10px] text-[#ffb95f]">{activeClient.tier.needed > 0 ? `${activeClient.tier.needed} to next` : 'Max Rank'}</span></div>
                      <div className="w-full h-1.5 rounded-full bg-[#292931] overflow-hidden"><div className="h-full bg-[#4edea3]" style={{ width: `${activeClient.tier.pct}%` }} /></div>
                      <div className="text-[10px] text-[#bbcabf]">{activeClient.tier.perk}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 font-mono-num text-[10px]">
                      <button onClick={() => void awardAura({ customerId: activeClient.id, igHandle: activeClient.igHandle, points: 500, reason: 'Piece Purchase Bonus' })} className="h-7 px-2 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/40 text-[#4edea3]">+500 Piece</button>
                      <button onClick={() => void awardAura({ customerId: activeClient.id, igHandle: activeClient.igHandle, points: 800, reason: 'Hero Piece Bonus' })} className="h-7 px-2 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/40 text-[#4edea3]">+800 Hero</button>
                      <button onClick={() => void awardAura({ customerId: activeClient.id, igHandle: activeClient.igHandle, points: 300, reason: 'IG Story Tag Bonus' })} className="h-7 px-2 rounded bg-[#1e1f26] hover:bg-[#292931] border border-[#3c4a42]/40 text-[#ffb95f]">+300 Story Tag</button>
                      <button onClick={() => void redeemAuraPerk(activeClient)} className="h-7 px-2 rounded bg-[#4edea3]/15 hover:bg-[#4edea3]/25 border border-[#4edea3]/30 text-[#4edea3] font-semibold">Redeem Perk</button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 font-mono-num text-[10px]">
                      <div className="p-2 rounded bg-[#0d0e15]"><div className="text-[#86948a]">Lifetime Paid</div><div className="text-[13px] font-semibold text-[#4edea3]">${activeClient.lifetimeSpend.toFixed(0)}</div><div className="text-[9px] text-[#86948a]">{formatSYP(activeClient.lifetimeSpend, fxRate)}</div></div>
                      <div className="p-2 rounded bg-[#0d0e15]"><div className="text-[#86948a]">Delivered Pieces</div><div className="text-[13px] font-semibold">{activeClient.deliveredOrdersCount}</div><div className="text-[9px] text-[#86948a]">{activeClient.orderCount} total orders</div></div>
                    </div>

                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-1 bg-[#0d0e15] p-0.5 rounded border border-[#3c4a42]/35 font-mono-num text-[10px]">
                        <button onClick={() => setClientDrawerTab('purchases')} className={`py-1 rounded ${clientDrawerTab === 'purchases' ? 'bg-[#1e1f26] text-[#4edea3] font-semibold' : 'text-[#86948a]'}`}>Orders ({clientOrders.length})</button>
                        <button onClick={() => setClientDrawerTab('ledger')} className={`py-1 rounded ${clientDrawerTab === 'ledger' ? 'bg-[#1e1f26] text-[#4edea3] font-semibold' : 'text-[#86948a]'}`}>Aura Ledger ({clientLedger.length})</button>
                      </div>
                      {clientDrawerTab === 'purchases' ? (
                        <div className="space-y-1.5 max-h-60 overflow-y-auto">
                          {clientOrders.length === 0 ? <div className="p-3 text-center font-mono-num text-[10px] text-[#86948a] bg-[#0d0e15] rounded">No orders yet.</div> : clientOrders.map((o) => {
                            const item = inventory.find((i) => i.id === o.itemId);
                            const st = STATUS_META[o.status] || STATUS_META.pending;
                            return (
                              <div key={o.id} className="p-2 rounded bg-[#0d0e15] border border-[#3c4a42]/25 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold truncate">{item ? `${item.title} (${item.size})` : o.orderCode}</span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className={`font-mono-num text-[9px] px-1.5 py-0.2 rounded border ${st.cls}`}>{st.label}</span>
                                    <button type="button" onClick={() => openEditOrderModal(o)} title="Edit order" className="text-[#86948a] hover:text-[#4edea3]"><Pencil className="w-3 h-3" /></button>
                                    <button type="button" onClick={() => setDeleteOrderTarget(o)} title="Delete order" className="text-[#86948a] hover:text-[#ffb4ab]"><Trash2 className="w-3 h-3" /></button>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between font-mono-num text-[9px] text-[#86948a]">
                                  <span>{item ? item.sku : o.orderCode}</span>
                                  <span className="text-[#4edea3] font-semibold">${o.priceUsd} + ${o.deliveryFeeUsd || 0} del</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-60 overflow-y-auto">
                          {clientLedger.length === 0 ? <div className="p-3 text-center font-mono-num text-[10px] text-[#86948a] bg-[#0d0e15] rounded">No Aura transactions yet.</div> : clientLedger.map((entry) => (
                            <div key={entry.id} className="p-2 rounded bg-[#0d0e15] border border-[#3c4a42]/25">
                              <div className="flex items-center justify-between gap-2 font-mono-num text-[10px]">
                                <span className={entry.points > 0 ? 'text-[#4edea3] font-semibold' : entry.points < 0 ? 'text-[#ffb4ab] font-semibold' : 'text-[#ffb95f] font-semibold'}>
                                  {entry.points > 0 ? `+${entry.points} Aura` : entry.points < 0 ? `${entry.points} Aura` : 'Perk Redeemed'}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[#86948a]">{entry.createdAt}</span>
                                  <button type="button" onClick={() => openEditAuraModal(entry)} title="Edit Aura entry" className="text-[#86948a] hover:text-[#4edea3]"><Pencil className="w-3 h-3" /></button>
                                  <button type="button" onClick={() => void deleteAuraEntry(entry)} title="Delete Aura entry" className="text-[#86948a] hover:text-[#ffb4ab]"><Trash2 className="w-3 h-3" /></button>
                                </div>
                              </div>
                              <div className="text-[11px] text-[#e3e1ec] mt-0.5">{entry.reason}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </main>

      <AppModals
        fxRate={fxRate} pbUrl={pbUrl} pbOnline={pbOnline}
        inventory={inventory} availPieces={availPieces} orders={orders} customers={customers} reels={reels}
        saleModalOpen={saleModalOpen} setSaleModalOpen={setSaleModalOpen}
        saleForm={saleForm} setSaleForm={setSaleForm} saleMatchedCustomer={saleMatchedCustomer}
        handleSaleHandleChange={handleSaleHandleChange} onSubmitSale={() => createOrder(saleForm)}
        pieceModalOpen={pieceModalOpen} setPieceModalOpen={setPieceModalOpen}
        editingPieceId={editingPieceId} pieceForm={pieceForm} setPieceForm={setPieceForm}
        onPhotoChange={handlePiecePhotoUpload} onSubmitPiece={savePiece}
        selectedReelId={selectedReelId} setSelectedReelId={setSelectedReelId}
        editingReelStats={editingReelStats} setEditingReelStats={setEditingReelStats}
        reelStatsDraft={reelStatsDraft} setReelStatsDraft={setReelStatsDraft}
        onSaveReelStats={saveReelStats} onOpenBoost={openBoostModal}
        onJumpToSku={(sku) => { setInvBatchFilter('All Weeks'); setInvStatusFilter('all'); setInvGenderFilter('All'); setInvSearch(sku); setActiveTab('inventory'); }}
        boostModalOpen={boostModalOpen} setBoostModalOpen={setBoostModalOpen}
        boostForm={boostForm} setBoostForm={setBoostForm} onSubmitBoost={saveBoostSpend}
        newReelModalOpen={newReelModalOpen} setNewReelModalOpen={setNewReelModalOpen}
        newReelForm={newReelForm} setNewReelForm={setNewReelForm} onSubmitNewReel={saveNewReel}
        manualAuraOpen={manualAuraOpen} setManualAuraOpen={setManualAuraOpen}
        manualAuraForm={manualAuraForm} setManualAuraForm={setManualAuraForm}
        onSubmitManualAura={async (e) => {
          e.preventDefault();
          const pts = Number(manualAuraForm.points);
          if (!pts || Number.isNaN(pts)) { showToast('Enter a non-zero Aura amount', 'error'); return; }
          const reason = manualAuraForm.reasonPreset === 'Custom Reason...' ? (manualAuraForm.customReason.trim() || 'Custom Aura Adjustment') : manualAuraForm.reasonPreset;
          await awardAura({ customerId: manualAuraForm.customerId, points: pts, reason });
          setManualAuraOpen(false);
        }}
        editCustomerForm={editCustomerForm} setEditCustomerForm={setEditCustomerForm}
        onSubmitEditCustomer={submitEditCustomer}
        deleteCustomerTarget={deleteCustomerTarget} setDeleteCustomerTarget={setDeleteCustomerTarget}
        deleteCustomerWithOrders={deleteCustomerWithOrders} setDeleteCustomerWithOrders={setDeleteCustomerWithOrders}
        onConfirmDeleteCustomer={confirmDeleteCustomer}
        editOrderForm={editOrderForm} setEditOrderForm={setEditOrderForm}
        onSubmitEditOrder={submitEditOrder}
        editAuraForm={editAuraForm} setEditAuraForm={setEditAuraForm}
        onSubmitEditAura={submitEditAura}
        cmdOpen={cmdOpen} setCmdOpen={setCmdOpen} cmdQuery={cmdQuery} setCmdQuery={setCmdQuery}
        cmdInputRef={cmdInputRef} cmdResults={cmdResults}
        onJumpToOrder={(code) => { setOvSearch(code); setOvStatusFilter('all'); setActiveTab('overview'); }}
        onJumpToCustomer={(id) => { setSelectedCustomerId(id); setActiveTab('customers'); }}
        deleteOrderTarget={deleteOrderTarget} setDeleteOrderTarget={setDeleteOrderTarget}
        onConfirmDeleteOrder={confirmDeleteOrder}
        resetConfirmOpen={resetConfirmOpen} setResetConfirmOpen={setResetConfirmOpen}
        onConfirmReset={handleResetAllData}
        serverModalOpen={serverModalOpen} setServerModalOpen={setServerModalOpen}
        serverUrlDraft={serverUrlDraft} setServerUrlDraft={setServerUrlDraft}
        onSaveServerUrl={handleSaveServerUrl} onResetServerUrl={handleResetServerUrl}
        igConnectModalOpen={igConnectModalOpen} setIgConnectModalOpen={setIgConnectModalOpen}
        toast={toast}
      />
    </div>
  );
}
