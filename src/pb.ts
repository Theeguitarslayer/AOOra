import PocketBase, { RecordModel, RecordSubscription } from 'pocketbase';

export const PB_URL_STORAGE_KEY = 'aoora_pb_url';
export const DEFAULT_DEV_PB_URL = 'http://127.0.0.1:8090';

export const PB_COLLECTIONS = [
  'settings',
  'inventory',
  'orders',
  'customers',
  'aura_ledger',
  'reels',
  'dm_threads',
] as const;

export type PbCollectionName = (typeof PB_COLLECTIONS)[number];

export interface InventoryItem {
  id: string;
  sku: string;
  title: string;
  brand: string;
  category: string;
  gender: string;
  weekNumber: number;
  batch: string;
  size: string;
  pitToPitCm: number;
  lengthCm: number;
  condition: string;
  costUsd: number;
  priceUsd: number;
  washed: boolean;
  steamed: boolean;
  hasFlaws: boolean;
  status: string;
  photoUrl: string;
  linkedReelId: string;
  linkedPostUrl: string;
}

export interface OrderItem {
  id: string;
  orderCode: string;
  itemId: string;
  customerId: string;
  igHandle: string;
  phone: string;
  district: string;
  customDistrict: string;
  arabicAddress: string;
  priceUsd: number;
  deliveryFeeUsd: number;
  deliveryLoop: string;
  assignedCourier: string;
  customCourierName: string;
  status: string;
  source: string;
  sourceReelId: string;
  pingSent: boolean;
  pingConfirmed: boolean;
  createdAt: string;
}

export interface CustomerItem {
  id: string;
  igHandle: string;
  name: string;
  phone: string;
  district: string;
  arabicAddress: string;
  auraPoints: number;
  noShowCount: number;
}

export interface AuraLedgerItem {
  id: string;
  customerId: string;
  orderId: string;
  points: number;
  reason: string;
  createdAt: string;
}

export interface BoostHistoryEntry {
  id: string;
  amountUsd: number;
  note: string;
  date: string;
}

export interface ReelItem {
  id: string;
  code: string;
  title: string;
  reelUrl: string;
  reelCode: string;
  syncState: string;
  status: string;
  spendUsd: number;
  reach: number;
  saves: number;
  shares: number;
  dms: number;
  postedAgo: string;
  boostHistory: BoostHistoryEntry[];
}

export interface DmMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
}

export interface DmThreadItem {
  id: string;
  igHandle: string;
  phone: string;
  district: string;
  arabicAddress: string;
  source: string;
  sourceReelId: string;
  reelCode: string;
  unread: boolean;
  answered: boolean;
  storyPending: boolean;
  auraApproved: boolean;
  timeAgo: string;
  messages: DmMessage[];
}

export interface SettingsState {
  id: string;
  fxRate: number;
  adBudgetCapUsd: number;
  totalBudgetCapUsd: number;
}

export function normalizePbUrl(raw?: string | null): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return getAutoPbUrl();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

export function getAutoPbUrl(): string {
  if (typeof window !== 'undefined') {
    const { protocol, origin, port } = window.location;
    if ((protocol === 'http:' || protocol === 'https:') && port !== '5173' && port !== '4173') {
      return origin;
    }
  }
  return DEFAULT_DEV_PB_URL;
}

export function getPbUrl(): string {
  try {
    const saved = localStorage.getItem(PB_URL_STORAGE_KEY);
    if (saved && saved.trim()) return normalizePbUrl(saved);
  } catch {
    // ignore
  }
  return getAutoPbUrl();
}

export const pb = new PocketBase(getPbUrl());
pb.autoCancellation(false);

export async function updatePbUrl(nextUrl: string): Promise<string> {
  const normalized = normalizePbUrl(nextUrl);
  try {
    localStorage.setItem(PB_URL_STORAGE_KEY, normalized);
  } catch {
    // ignore
  }
  try {
    await pb.realtime.unsubscribe();
  } catch {
    // ignore
  }
  pb.baseURL = normalized;
  return normalized;
}

export async function resetPbUrlToAuto(): Promise<string> {
  try {
    localStorage.removeItem(PB_URL_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    await pb.realtime.unsubscribe();
  } catch {
    // ignore
  }
  const auto = getAutoPbUrl();
  pb.baseURL = auto;
  return auto;
}

export async function checkPbHealth(): Promise<boolean> {
  try {
    const res = await pb.health.check();
    return res?.code === 200;
  } catch {
    return false;
  }
}

function formatShortTime(iso?: string): string {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Just now';
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getItemPhotoUrl(record?: RecordModel | null): string {
  if (!record || !record.photo) return '';
  return pb.files.getURL(record, String(record.photo));
}

export function mapSettings(r?: RecordModel | null): SettingsState | null {
  if (!r) return null;
  return {
    id: r.id,
    fxRate: Number(r.fxRate) || 14500,
    adBudgetCapUsd: Number(r.adPoolUsd) || 40,
    totalBudgetCapUsd: Number(r.totalBudgetCapUsd) || 200,
  };
}

export function mapInventory(r: RecordModel): InventoryItem {
  const wk = Math.max(1, Math.floor(Number(r.weekNumber) || 1));
  return {
    id: r.id,
    sku: String(r.sku || '#AOR-0001'),
    title: String(r.title || ''),
    brand: String(r.brand || 'Archive'),
    category: String(r.category || 'Other'),
    gender: String(r.gender || 'Unisex'),
    weekNumber: wk,
    batch: `Week ${wk}`,
    size: String(r.size || 'L'),
    pitToPitCm: Number(r.pitToPit) || 56,
    lengthCm: Number(r.length) || 68,
    condition: String(r.condition || '9/10'),
    costUsd: Number(r.costUsd) || 0,
    priceUsd: Number(r.priceUsd) || 0,
    washed: Boolean(r.washed),
    steamed: Boolean(r.steamed),
    hasFlaws: Boolean(r.hasFlaws),
    status: String(r.status || 'available'),
    photoUrl: getItemPhotoUrl(r),
    linkedReelId: String(r.linkedReelId || ''),
    linkedPostUrl: String(r.postUrl || ''),
  };
}

export function mapOrder(r: RecordModel): OrderItem {
  return {
    id: r.id,
    orderCode: String(r.orderCode || `ORD-${r.id.slice(-4).toUpperCase()}`),
    itemId: String(r.itemId || ''),
    customerId: String(r.customerId || ''),
    igHandle: String(r.igHandle || ''),
    phone: String(r.phone || ''),
    district: String(r.district || 'Mezzeh'),
    customDistrict: String(r.customDistrict || ''),
    arabicAddress: String(r.arabicAddress || ''),
    priceUsd: Number(r.priceUsd) || 0,
    deliveryFeeUsd: Number(r.deliveryFeeUsd) || 0,
    deliveryLoop: String(r.deliveryLoop || 'thursday'),
    assignedCourier: String(r.assignedCourier || 'Omar'),
    customCourierName: String(r.customCourierName || ''),
    status: String(r.status || 'confirmed'),
    source: String(r.source || 'ig_dm'),
    sourceReelId: String(r.sourceReelId || ''),
    pingSent: Boolean(r.pingSent),
    pingConfirmed: Boolean(r.pingConfirmed),
    createdAt: formatShortTime(r.created),
  };
}

export function mapCustomer(r: RecordModel): CustomerItem {
  return {
    id: r.id,
    igHandle: String(r.igHandle || ''),
    name: String(r.name || ''),
    phone: String(r.phone || '+963 9'),
    district: String(r.district || 'Mezzeh'),
    arabicAddress: String(r.arabicAddress || ''),
    auraPoints: Number(r.auraPoints) || 0,
    noShowCount: Number(r.noShowCount) || 0,
  };
}

export function mapAuraLedger(r: RecordModel): AuraLedgerItem {
  return {
    id: r.id,
    customerId: String(r.customerId || ''),
    orderId: String(r.orderId || ''),
    points: Number(r.points) || 0,
    reason: String(r.reason || 'Aura Adjustment'),
    createdAt: formatShortTime(r.created),
  };
}

export function mapReel(r: RecordModel): ReelItem {
  const history = Array.isArray(r.boostHistory) ? r.boostHistory : [];
  const derivedSpend = history.reduce((sum: number, b: BoostHistoryEntry) => sum + (Number(b?.amountUsd) || 0), 0);
  const spendUsd = Number(r.spendUsd) || derivedSpend;
  return {
    id: r.id,
    code: String(r.code || `Reel #${r.id.slice(-2).toUpperCase()}`),
    title: String(r.title || ''),
    reelUrl: String(r.reelUrl || ''),
    reelCode: String(r.reelCode || ''),
    syncState: String(r.syncState || 'awaiting_ig_sync'),
    status: String(r.status || (spendUsd > 0 ? 'boosted' : 'organic')),
    spendUsd,
    reach: Number(r.reach) || 0,
    saves: Number(r.saves) || 0,
    shares: Number(r.shares) || 0,
    dms: Number(r.dms) || 0,
    postedAgo: formatShortTime(r.created),
    boostHistory: history,
  };
}

export function mapDmThread(r: RecordModel): DmThreadItem {
  const msgs: DmMessage[] = Array.isArray(r.messages) ? r.messages : [];
  const unanswered = Boolean(r.unanswered);
  return {
    id: r.id,
    igHandle: String(r.igHandle || ''),
    phone: String(r.phone || '+963 9'),
    district: String(r.district || 'Mezzeh'),
    arabicAddress: String(r.arabicAddress || ''),
    source: String(r.source || 'ig_dm'),
    sourceReelId: String(r.sourceReelId || ''),
    reelCode: String(r.reelCode || ''),
    unread: unanswered,
    answered: !unanswered,
    storyPending: Boolean(r.storyPending),
    auraApproved: Boolean(r.auraApproved),
    timeAgo: formatShortTime(r.updated || r.created),
    messages: msgs,
  };
}

function buildInventoryPayload(
  data: Partial<Omit<InventoryItem, 'id' | 'batch' | 'photoUrl'>>,
  photoFile?: File | null,
  clearPhoto = false
): FormData | Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  if (data.sku !== undefined) fields.sku = data.sku;
  if (data.title !== undefined) fields.title = data.title;
  if (data.brand !== undefined) fields.brand = data.brand;
  if (data.category !== undefined) fields.category = data.category;
  if (data.gender !== undefined) fields.gender = data.gender;
  if (data.weekNumber !== undefined) fields.weekNumber = data.weekNumber;
  if (data.size !== undefined) fields.size = data.size;
  if (data.pitToPitCm !== undefined) fields.pitToPit = String(data.pitToPitCm);
  if (data.lengthCm !== undefined) fields.length = String(data.lengthCm);
  if (data.condition !== undefined) fields.condition = data.condition;
  if (data.costUsd !== undefined) fields.costUsd = data.costUsd;
  if (data.priceUsd !== undefined) fields.priceUsd = data.priceUsd;
  if (data.washed !== undefined) fields.washed = data.washed;
  if (data.steamed !== undefined) fields.steamed = data.steamed;
  if (data.hasFlaws !== undefined) fields.hasFlaws = data.hasFlaws;
  if (data.status !== undefined) fields.status = data.status;
  if (data.linkedReelId !== undefined) fields.linkedReelId = data.linkedReelId;
  if (data.linkedPostUrl !== undefined) fields.postUrl = data.linkedPostUrl;

  if (photoFile instanceof File) {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) {
      if (v === undefined || v === null) continue;
      fd.append(k, String(v));
    }
    fd.append('photo', photoFile);
    return fd;
  }

  if (clearPhoto) {
    fields.photo = '';
  }

  return fields;
}

export const pbApi = {
  settings: {
    upsertGlobal: async (data: {
      fxRate?: number;
      adPoolUsd?: number;
      totalBudgetCapUsd?: number;
    }): Promise<SettingsState> => {
      const existing = await pb.collection('settings').getFullList({ filter: 'key = "global"' });
      if (existing.length > 0) {
        const updated = await pb.collection('settings').update(existing[0].id, data);
        return mapSettings(updated)!;
      }
      const created = await pb.collection('settings').create({
        key: 'global',
        fxRate: data.fxRate ?? 14500,
        adPoolUsd: data.adPoolUsd ?? 40,
        totalBudgetCapUsd: data.totalBudgetCapUsd ?? 200,
      });
      return mapSettings(created)!;
    },
  },

  inventory: {
    create: async (
      data: Partial<Omit<InventoryItem, 'id' | 'batch' | 'photoUrl'>>,
      photoFile?: File | null
    ): Promise<InventoryItem> => {
      const rec = await pb.collection('inventory').create(buildInventoryPayload(data, photoFile));
      return mapInventory(rec);
    },
    update: async (
      id: string,
      data: Partial<Omit<InventoryItem, 'id' | 'batch' | 'photoUrl'>>,
      photoFile?: File | null,
      clearPhoto = false
    ): Promise<InventoryItem> => {
      const rec = await pb.collection('inventory').update(id, buildInventoryPayload(data, photoFile, clearPhoto));
      return mapInventory(rec);
    },
    remove: (id: string) => pb.collection('inventory').delete(id),
  },

  orders: {
    create: async (data: Record<string, unknown>): Promise<OrderItem> =>
      mapOrder(await pb.collection('orders').create(data)),
    update: async (id: string, data: Record<string, unknown>): Promise<OrderItem> =>
      mapOrder(await pb.collection('orders').update(id, data)),
    remove: (id: string) => pb.collection('orders').delete(id),
  },

  customers: {
    create: async (data: Record<string, unknown>): Promise<CustomerItem> =>
      mapCustomer(await pb.collection('customers').create(data)),
    update: async (id: string, data: Record<string, unknown>): Promise<CustomerItem> =>
      mapCustomer(await pb.collection('customers').update(id, data)),
    remove: (id: string) => pb.collection('customers').delete(id),
  },

  aura_ledger: {
    create: async (data: Record<string, unknown>): Promise<AuraLedgerItem> =>
      mapAuraLedger(await pb.collection('aura_ledger').create(data)),
    update: async (id: string, data: Record<string, unknown>): Promise<AuraLedgerItem> =>
      mapAuraLedger(await pb.collection('aura_ledger').update(id, data)),
    remove: (id: string) => pb.collection('aura_ledger').delete(id),
  },

  reels: {
    create: async (data: Record<string, unknown>): Promise<ReelItem> =>
      mapReel(await pb.collection('reels').create(data)),
    update: async (id: string, data: Record<string, unknown>): Promise<ReelItem> =>
      mapReel(await pb.collection('reels').update(id, data)),
    remove: (id: string) => pb.collection('reels').delete(id),
  },

  dm_threads: {
    create: async (data: Record<string, unknown>): Promise<DmThreadItem> =>
      mapDmThread(await pb.collection('dm_threads').create(data)),
    update: async (id: string, data: Record<string, unknown>): Promise<DmThreadItem> =>
      mapDmThread(await pb.collection('dm_threads').update(id, data)),
    remove: (id: string) => pb.collection('dm_threads').delete(id),
  },

  loadAll: async () => {
    const [settings, inventory, orders, customers, aura_ledger, reels, dm_threads] = await Promise.all([
      pb.collection('settings').getFullList({ sort: '-created' }),
      pb.collection('inventory').getFullList({ sort: '-created' }),
      pb.collection('orders').getFullList({ sort: '-created' }),
      pb.collection('customers').getFullList({ sort: '-created' }),
      pb.collection('aura_ledger').getFullList({ sort: '-created' }),
      pb.collection('reels').getFullList({ sort: '-created' }),
      pb.collection('dm_threads').getFullList({ sort: '-created' }),
    ]);

    const globalSetting = settings.find((s) => s.key === 'global') || settings[0] || null;
    return {
      settings: mapSettings(globalSetting),
      inventory: inventory.map(mapInventory),
      orders: orders.map(mapOrder),
      customers: customers.map(mapCustomer),
      auraLedger: aura_ledger.map(mapAuraLedger),
      reels: reels.map(mapReel),
      dmThreads: dm_threads.map(mapDmThread),
    };
  },

  subscribeAll: async (
    onEvent: (collection: PbCollectionName, event: RecordSubscription<RecordModel>) => void
  ): Promise<() => Promise<void>> => {
    const unsubs: Array<() => Promise<void>> = [];
    for (const col of PB_COLLECTIONS) {
      const unsub = await pb.collection(col).subscribe('*', (e) => onEvent(col, e));
      unsubs.push(unsub);
    }
    return async () => {
      await Promise.allSettled(unsubs.map((fn) => fn()));
    };
  },
};

export function upsertById<T extends { id: string }>(list: T[], record: T): T[] {
  const idx = list.findIndex((item) => item.id === record.id);
  if (idx === -1) return [record, ...list];
  const next = list.slice();
  next[idx] = record;
  return next;
}

export function removeById<T extends { id: string }>(list: T[], id: string): T[] {
  return list.filter((item) => item.id !== id);
}
