export type RecordModel = Record<string, any> & { id: string };

export const PB_URL_STORAGE_KEY = 'aoora_api_url';
export const DEFAULT_DEV_PB_URL = '';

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
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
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

let currentBaseUrl = getPbUrl();

export async function updatePbUrl(nextUrl: string): Promise<string> {
  const normalized = normalizePbUrl(nextUrl);
  currentBaseUrl = normalized;
  try {
    localStorage.setItem(PB_URL_STORAGE_KEY, normalized);
  } catch {
    // ignore
  }
  return normalized;
}

export async function resetPbUrlToAuto(): Promise<string> {
  try {
    localStorage.removeItem(PB_URL_STORAGE_KEY);
  } catch {
    // ignore
  }
  const auto = getAutoPbUrl();
  currentBaseUrl = auto;
  return auto;
}

export async function checkPbHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${currentBaseUrl || getAutoPbUrl()}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}

async function apiList(col: PbCollectionName, filter?: string): Promise<RecordModel[]> {
  const q = filter ? `?filter=${encodeURIComponent(filter)}` : '';
  const res = await fetch(`${currentBaseUrl || getAutoPbUrl()}/api/${col}${q}`);
  if (!res.ok) throw new Error(`GET ${col} failed`);
  return res.json();
}

async function apiCreate(col: PbCollectionName, data: Record<string, unknown>): Promise<RecordModel> {
  const res = await fetch(`${currentBaseUrl || getAutoPbUrl()}/api/${col}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`POST ${col} failed`);
  return res.json();
}

async function apiUpdate(col: PbCollectionName, id: string, data: Record<string, unknown>): Promise<RecordModel> {
  const res = await fetch(`${currentBaseUrl || getAutoPbUrl()}/api/${col}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`PATCH ${col}/${id} failed`);
  return res.json();
}

async function apiDelete(col: PbCollectionName, id: string): Promise<void> {
  const res = await fetch(`${currentBaseUrl || getAutoPbUrl()}/api/${col}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(`DELETE ${col}/${id} failed`);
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
  return String(record.photo);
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
    orderCode: String(r.orderCode || `ORD-${String(r.id).slice(-4).toUpperCase()}`),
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
    code: String(r.code || `Reel #${String(r.id).slice(-2).toUpperCase()}`),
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

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function buildInventoryPayload(
  data: Partial<Omit<InventoryItem, 'id' | 'batch' | 'photoUrl'>>,
  photoFile?: File | null,
  clearPhoto = false
): Promise<Record<string, unknown>> {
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
    fields.photo = await fileToDataUrl(photoFile);
  } else if (clearPhoto) {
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
      const existing = await apiList('settings', 'key = "global"');
      if (existing.length > 0) {
        const updated = await apiUpdate('settings', existing[0].id, data);
        return mapSettings(updated)!;
      }
      const created = await apiCreate('settings', {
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
      const payload = await buildInventoryPayload(data, photoFile);
      return mapInventory(await apiCreate('inventory', payload));
    },
    update: async (
      id: string,
      data: Partial<Omit<InventoryItem, 'id' | 'batch' | 'photoUrl'>>,
      photoFile?: File | null,
      clearPhoto = false
    ): Promise<InventoryItem> => {
      const payload = await buildInventoryPayload(data, photoFile, clearPhoto);
      return mapInventory(await apiUpdate('inventory', id, payload));
    },
    remove: (id: string) => apiDelete('inventory', id),
  },

  orders: {
    create: async (data: Record<string, unknown>): Promise<OrderItem> =>
      mapOrder(await apiCreate('orders', data)),
    update: async (id: string, data: Record<string, unknown>): Promise<OrderItem> =>
      mapOrder(await apiUpdate('orders', id, data)),
    remove: (id: string) => apiDelete('orders', id),
  },

  customers: {
    create: async (data: Record<string, unknown>): Promise<CustomerItem> =>
      mapCustomer(await apiCreate('customers', data)),
    update: async (id: string, data: Record<string, unknown>): Promise<CustomerItem> =>
      mapCustomer(await apiUpdate('customers', id, data)),
    remove: (id: string) => apiDelete('customers', id),
  },

  aura_ledger: {
    create: async (data: Record<string, unknown>): Promise<AuraLedgerItem> =>
      mapAuraLedger(await apiCreate('aura_ledger', data)),
    update: async (id: string, data: Record<string, unknown>): Promise<AuraLedgerItem> =>
      mapAuraLedger(await apiUpdate('aura_ledger', id, data)),
    remove: (id: string) => apiDelete('aura_ledger', id),
  },

  reels: {
    create: async (data: Record<string, unknown>): Promise<ReelItem> =>
      mapReel(await apiCreate('reels', data)),
    update: async (id: string, data: Record<string, unknown>): Promise<ReelItem> =>
      mapReel(await apiUpdate('reels', id, data)),
    remove: (id: string) => apiDelete('reels', id),
  },

  dm_threads: {
    create: async (data: Record<string, unknown>): Promise<DmThreadItem> =>
      mapDmThread(await apiCreate('dm_threads', data)),
    update: async (id: string, data: Record<string, unknown>): Promise<DmThreadItem> =>
      mapDmThread(await apiUpdate('dm_threads', id, data)),
    remove: (id: string) => apiDelete('dm_threads', id),
  },

  loadAll: async () => {
    const [settings, inventory, orders, customers, aura_ledger, reels, dm_threads] = await Promise.all([
      apiList('settings'),
      apiList('inventory'),
      apiList('orders'),
      apiList('customers'),
      apiList('aura_ledger'),
      apiList('reels'),
      apiList('dm_threads'),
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

  subscribeAll: async (): Promise<() => Promise<void>> => {
    return async () => {};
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
