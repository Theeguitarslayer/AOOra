import React, { useState, useEffect, useCallback } from 'react';
import type { InventoryItem, DmThreadItem } from './pb';

export const CATEGORIES = [
  'T-Shirt', 'Shirt / Button-Up', 'Polo', 'Hoodie', 'Sweatshirt', 'Knitwear',
  'Jacket / Coat', 'Overshirt', 'Vest', 'Jeans / Denim', 'Trousers / Cargo',
  'Shorts', 'Joggers / Tracksuit', 'Dress / Skirt', 'Accessories', 'Other',
];

export const GENDERS = ['Men', 'Women', 'Unisex'];

export const AURA_REASON_PRESETS = [
  'Order Delivered',
  'Unboxing Story Tag',
  'Repeat Buyer Bonus',
  'Referral',
  'VIP / Giveaway',
  'Reward Redeemed',
  'Custom Reason...',
];

export const DISTRICTS = [
  { key: 'Mezzeh', en: 'Mezzeh', ar: 'المزة', code: 'MEZ' },
  { key: 'Mazzeh 86', en: 'Mazzeh 86', ar: 'مزة 86', code: 'M86' },
  { key: 'Malki', en: 'Malki', ar: 'المالكي', code: 'MAL' },
  { key: 'Abu Rummaneh', en: 'Abu Rummaneh', ar: 'أبو رمانة', code: 'ABU' },
  { key: 'Shaalan', en: 'Shaalan', ar: 'الشعلان', code: 'SHA' },
  { key: 'Kafr Sousa', en: 'Kafr Sousa', ar: 'كفرسوسة', code: 'KAF' },
  { key: 'Baramkeh', en: 'Baramkeh', ar: 'البرامكة', code: 'BAR' },
  { key: 'Muhajirin', en: 'Muhajirin', ar: 'المهاجرين', code: 'MUH' },
  { key: 'Salhiyeh', en: 'Salhiyeh', ar: 'الصالحية', code: 'SAL' },
  { key: 'Rukn al-Din', en: 'Rukn al-Din', ar: 'ركن الدين', code: 'RUK' },
  { key: 'Barzeh', en: 'Barzeh', ar: 'برزة', code: 'BRZ' },
  { key: 'Dummar', en: 'Dummar / Mashrou Dummar', ar: 'دمر ومشروع دمر', code: 'DUM' },
  { key: 'Qudsaya', en: 'Qudsaya', ar: 'قدسيا', code: 'QUD' },
  { key: 'Midan', en: 'Midan', ar: 'الميدان', code: 'MID' },
  { key: 'Bab Touma', en: 'Bab Touma', ar: 'باب توما', code: 'BTM' },
  { key: 'Bab Sharqi', en: 'Bab Sharqi', ar: 'باب شرقي', code: 'BSQ' },
  { key: 'Qassaa', en: 'Qassaa', ar: 'القصاع', code: 'QAS' },
  { key: 'Tijara', en: 'Tijara', ar: 'التجارة', code: 'TIJ' },
  { key: 'Mazraa', en: 'Mazraa', ar: 'المزرعة', code: 'MZR' },
  { key: 'Adawi', en: 'Adawi', ar: 'العدوي', code: 'ADW' },
  { key: 'Jaramana', en: 'Jaramana', ar: 'جرمانة', code: 'JAR' },
  { key: 'Sahnaya', en: 'Sahnaya', ar: 'صحنايا', code: 'SAH' },
];

export const STATUS_META: Record<string, { label: string; cls: string; dot: string }> = {
  pending: { label: 'Pending', cls: 'bg-[#33343c] text-[#bbcabf] border-[#86948a]/40', dot: 'bg-[#86948a]' },
  confirmed: { label: 'Confirmed', cls: 'bg-[#ee9800]/15 text-[#ffb95f] border-[#ffb95f]/35', dot: 'bg-[#ffb95f]' },
  out_for_delivery: { label: 'Out for Delivery', cls: 'bg-[#ee9800]/20 text-[#ffb95f] border-[#ffb95f]/40', dot: 'bg-[#ffb95f]' },
  delivered: { label: 'Delivered', cls: 'bg-[#4edea3]/10 text-[#4edea3] border-[#4edea3]/30', dot: 'bg-[#4edea3]' },
  cancelled: { label: 'Cancelled', cls: 'bg-[#93000a]/25 text-[#ffb4ab] border-[#ffb4ab]/30', dot: 'bg-[#fc7c78]' },
  no_show: { label: 'No-Show', cls: 'bg-[#93000a]/35 text-[#ffb4ab] border-[#fc7c78]/40', dot: 'bg-[#fc7c78]' },
};

export const SOURCE_META: Record<string, { label: string; cls: string }> = {
  ig_dm: { label: 'IG DM', cls: 'bg-[#292931] text-[#bbcabf] border-[#3c4a42]/40' },
  ig_boosted_reel: { label: 'IG Reel Ad', cls: 'bg-[#ee9800]/15 text-[#ffb95f] border-[#ffb95f]/30' },
  ig_story: { label: 'IG Story', cls: 'bg-[#fc7c78]/15 text-[#ffb3af] border-[#fc7c78]/30' },
  whatsapp_direct: { label: 'Direct', cls: 'bg-[#4edea3]/10 text-[#4edea3] border-[#4edea3]/25' },
};

export const getWeekNumber = (item?: Partial<InventoryItem> | null) => {
  const n = Number(item?.weekNumber);
  if (Number.isFinite(n) && n >= 1) return Math.floor(n);
  const match = String(item?.batch || '').match(/Week\s*(\d+)/i);
  return match ? Math.max(1, parseInt(match[1], 10)) : 1;
};

export const extractReelCode = (url = '') => {
  const trimmed = String(url || '').trim();
  if (!trimmed) return { reelCode: '', reelUrl: '' };
  const match = trimmed.match(/instagram\.com\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
  if (match && match[1]) {
    const reelCode = match[1];
    return { reelCode, reelUrl: `https://www.instagram.com/reel/${reelCode}/` };
  }
  return { reelCode: '', reelUrl: trimmed };
};

export const extractIgUrlFromText = (text = '') => {
  const match =
    String(text || '').match(/https?:\/\/(?:www\.)?instagram\.com\/(?:reel|reels|p|tv)\/[A-Za-z0-9_-]+\/?/i) ||
    String(text || '').match(/instagram\.com\/(?:reel|reels|p|tv)\/[A-Za-z0-9_-]+\/?/i);
  return match ? match[0] : '';
};

export const isThreadUnanswered = (thread?: DmThreadItem | null) => {
  if (!thread) return false;
  if (typeof thread.answered === 'boolean') return !thread.answered;
  const last = thread.messages?.[thread.messages.length - 1];
  return last ? last.sender === 'customer' : Boolean(thread.unread);
};

export const isArabicText = (txt = '') => /[\u0600-\u06FF]/.test(txt);

export const formatSYP = (usd: number | string, fx: number) => {
  const val = Math.round((Number(usd) || 0) * (Number(fx) || 14500));
  return `${val.toLocaleString()} SYP`;
};

export const getDistrict = (key: string, custom = '') => {
  if (key === 'Custom') {
    const label = (custom || 'Custom Area').trim();
    return { key: 'Custom', en: label, ar: label, code: 'CUS' };
  }
  const found = DISTRICTS.find((d) => d.key === key);
  if (found) return found;
  return { key: key || 'Mezzeh', en: key || 'Mezzeh', ar: key || 'المزة', code: 'DAM' };
};

export const getInitials = (handle = '') => {
  const clean = handle.replace(/^@/, '').replace(/[^a-zA-Z0-9]/g, '');
  return (clean.slice(0, 2) || 'AO').toUpperCase();
};

export const normalizeHandle = (raw = '') => {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
};

export const getAuraTier = (pts: number) => {
  if (pts >= 6000) return { tier: 'Tier 3', next: 6000, pct: 100, perk: 'Exclusive Aura Reward + 24h Vault Access', needed: 0, badgeCls: 'bg-[#ffb95f]/20 text-[#ffb95f] border-[#ffb95f]/40' };
  if (pts >= 3000) return { tier: 'Tier 2', next: 6000, pct: Math.min(100, Math.round((pts / 6000) * 100)), perk: '15% Off / Mystery Piece', needed: 6000 - pts, badgeCls: 'bg-[#ffb95f]/15 text-[#ffb95f] border-[#ffb95f]/30' };
  if (pts >= 1500) return { tier: 'Tier 1', next: 3000, pct: Math.min(100, Math.round((pts / 3000) * 100)), perk: 'Free Damascus Delivery', needed: 3000 - pts, badgeCls: 'bg-[#4edea3]/15 text-[#4edea3] border-[#4edea3]/30' };
  return { tier: 'Starter', next: 1500, pct: Math.min(100, Math.round((pts / 1500) * 100)), perk: 'Unlock Free Delivery at 1,500', needed: 1500 - pts, badgeCls: 'bg-[#292931] text-[#bbcabf] border-[#3c4a42]/40' };
};

export interface SaleFormState {
  itemId: string;
  priceUsd: string;
  deliveryFeeUsd: string;
  igHandle: string;
  phone: string;
  district: string;
  customDistrict: string;
  arabicAddress: string;
  deliveryLoop: string;
  assignedCourier: string;
  customCourierName: string;
  source: string;
  sourceReelId: string;
  isHold: boolean;
}

export interface PieceFormState {
  title: string;
  brand: string;
  category: string;
  gender: string;
  weekNumber: string;
  size: string;
  pitToPitCm: string;
  lengthCm: string;
  condition: string;
  costUsd: string;
  priceUsd: string;
  washed: boolean;
  steamed: boolean;
  hasFlaws: boolean;
  status: string;
  photoPreview: string;
  photoFile: File | null;
  photoCleared: boolean;
  linkedReelId: string;
  linkedPostUrl: string;
}

export interface BoostFormState {
  reelId: string;
  amountUsd: string;
  note: string;
}

export interface NewReelFormState {
  title: string;
  reelUrl: string;
}

export interface ReelStatsDraft {
  title: string;
  reach: string;
  saves: string;
  shares: string;
  dms: string;
}

export interface ManualAuraFormState {
  customerId: string;
  points: string;
  reasonPreset: string;
  customReason: string;
}

export interface EditCustomerFormState {
  id: string;
  igHandle: string;
  name: string;
  phone: string;
  district: string;
  customDistrict: string;
  arabicAddress: string;
  auraPoints: string;
  noShowCount: string;
}

export interface EditOrderFormState {
  id: string;
  orderCode: string;
  itemId: string;
  customerId: string;
  igHandle: string;
  phone: string;
  district: string;
  customDistrict: string;
  arabicAddress: string;
  priceUsd: string;
  deliveryFeeUsd: string;
  deliveryLoop: string;
  assignedCourier: string;
  customCourierName: string;
  status: string;
  source: string;
  sourceReelId: string;
}

export interface EditAuraEntryFormState {
  id: string;
  customerId: string;
  points: string;
  reason: string;
  originalPoints: number;
}

export interface ToastState {
  msg: string;
  type: 'success' | 'warn' | 'error';
}

interface CurrencyInputProps {
  valueUsd: string | number;
  onChangeUsd: (val: string) => void;
  fxRate: number;
  placeholder?: string;
  className?: string;
  compact?: boolean;
  disabled?: boolean;
}

export function CurrencyInput({
  valueUsd, onChangeUsd, fxRate, placeholder = '0', className = '', compact = false, disabled = false,
}: CurrencyInputProps) {
  const [mode, setMode] = useState<'USD' | 'SYP'>('USD');
  const [isFocused, setIsFocused] = useState(false);

  const formatForMode = useCallback((usdVal: string | number, targetMode: 'USD' | 'SYP') => {
    if (usdVal === '' || usdVal === null || usdVal === undefined) return '';
    const n = Number(usdVal);
    if (Number.isNaN(n)) return '';
    if (targetMode === 'SYP') return String(Math.round(n * fxRate));
    return String(Number(n.toFixed(4)));
  }, [fxRate]);

  const [rawText, setRawText] = useState(() => formatForMode(valueUsd, 'USD'));

  useEffect(() => {
    if (!isFocused) {
      setRawText(formatForMode(valueUsd, mode));
    }
  }, [valueUsd, fxRate, mode, isFocused, formatForMode]);

  const toggleMode = () => {
    const nextMode = mode === 'USD' ? 'SYP' : 'USD';
    setMode(nextMode);
    setRawText(formatForMode(valueUsd, nextMode));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextRaw = e.target.value;
    setRawText(nextRaw);
    const cleaned = nextRaw.replace(/[\s,]/g, '');
    if (cleaned === '') {
      onChangeUsd('');
      return;
    }
    const parsed = parseFloat(cleaned);
    if (!Number.isNaN(parsed)) {
      if (mode === 'USD') {
        onChangeUsd(cleaned);
      } else if (fxRate > 0) {
        onChangeUsd(String(parsed / fxRate));
      }
    }
  };

  const numUsd = Number(valueUsd) || 0;
  const equivLabel = mode === 'USD' ? `≈ ${formatSYP(numUsd, fxRate)}` : `≈ $${numUsd.toFixed(2)} USD`;

  return (
    <div className={className}>
      <div className="relative flex items-center">
        <input
          type="text"
          inputMode="decimal"
          disabled={disabled}
          value={rawText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            setRawText(formatForMode(valueUsd, mode));
          }}
          onChange={handleInputChange}
          placeholder={placeholder}
          className={`w-full ${compact ? 'h-7 text-[11px]' : 'h-8 text-[12px]'} pl-2.5 pr-12 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-[#e3e1ec] placeholder-[#86948a]/60 focus:outline-none focus:border-[#4edea3] disabled:opacity-50`}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={toggleMode}
          title="Click to switch between USD ($) and SYP"
          className={`absolute right-1 px-1.5 py-0.5 rounded font-mono-num text-[9px] font-semibold border transition-colors ${
            mode === 'USD'
              ? 'bg-[#4edea3]/15 text-[#4edea3] border-[#4edea3]/30 hover:bg-[#4edea3]/25'
              : 'bg-[#ee9800]/20 text-[#ffb95f] border-[#ffb95f]/35 hover:bg-[#ee9800]/30'
          }`}
        >
          {mode === 'USD' ? '$' : 'SYP'}
        </button>
      </div>
      <div className="font-mono-num text-[9px] text-[#86948a] mt-0.5 truncate">{equivLabel}</div>
    </div>
  );
}
