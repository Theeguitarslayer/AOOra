import React from 'react';
import {
  X, Image, ExternalLink, Rocket, Pencil, Film, Sparkles, Search,
  AlertTriangle, CheckCircle2, Server, Trash2, RotateCcw, Users,
} from 'lucide-react';
import type { InventoryItem, OrderItem, CustomerItem, ReelItem } from './pb';
import {
  CATEGORIES, GENDERS, AURA_REASON_PRESETS, DISTRICTS,
  extractReelCode, formatSYP, CurrencyInput,
  type SaleFormState, type PieceFormState, type BoostFormState,
  type NewReelFormState, type ManualAuraFormState,
  type EditCustomerFormState, type EditOrderFormState, type EditAuraEntryFormState,
  type ToastState,
} from './shared';

export interface EditReelFormState {
  id: string;
  code: string;
  title: string;
  reelUrl: string;
  status: string;
  spendUsd: string;
}

export interface AppModalsProps {
  fxRate: number;
  pbUrl: string;
  pbOnline: boolean;
  inventory: InventoryItem[];
  availPieces: InventoryItem[];
  orders: OrderItem[];
  customers: CustomerItem[];
  reels: ReelItem[];

  // Sale Modal
  saleModalOpen: boolean;
  setSaleModalOpen: (v: boolean) => void;
  saleForm: SaleFormState;
  setSaleForm: React.Dispatch<React.SetStateAction<SaleFormState>>;
  saleMatchedCustomer: CustomerItem | null;
  handleSaleHandleChange: (val: string) => void;
  onSubmitSale: () => Promise<boolean>;

  // Piece Modal
  pieceModalOpen: boolean;
  setPieceModalOpen: (v: boolean) => void;
  editingPieceId: string | null;
  pieceForm: PieceFormState;
  setPieceForm: React.Dispatch<React.SetStateAction<PieceFormState>>;
  onPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmitPiece: (e: React.FormEvent) => Promise<void>;

  // Reel Details Drawer & Edit Reel Modal
  selectedReelId: string | null;
  setSelectedReelId: (id: string | null) => void;
  onOpenEditReel: (r: ReelItem) => void;
  onDeleteReel: (reelId: string) => Promise<void>;
  onDeleteBoostEntry: (reelId: string, boostId: string) => Promise<void>;
  onOpenBoost: (reelId?: string) => void;
  editReelForm: EditReelFormState | null;
  setEditReelForm: React.Dispatch<React.SetStateAction<EditReelFormState | null>>;
  onSubmitEditReel: (e: React.FormEvent) => Promise<void>;
  onJumpToSku: (sku: string) => void;

  // Boost Modal
  boostModalOpen: boolean;
  setBoostModalOpen: (v: boolean) => void;
  boostForm: BoostFormState;
  setBoostForm: React.Dispatch<React.SetStateAction<BoostFormState>>;
  onSubmitBoost: (e: React.FormEvent) => Promise<void>;

  // New Reel Modal
  newReelModalOpen: boolean;
  setNewReelModalOpen: (v: boolean) => void;
  newReelForm: NewReelFormState;
  setNewReelForm: React.Dispatch<React.SetStateAction<NewReelFormState>>;
  onSubmitNewReel: (e: React.FormEvent) => Promise<void>;

  // Manual Aura Modal
  manualAuraOpen: boolean;
  setManualAuraOpen: (v: boolean) => void;
  manualAuraForm: ManualAuraFormState;
  setManualAuraForm: React.Dispatch<React.SetStateAction<ManualAuraFormState>>;
  onSubmitManualAura: (e: React.FormEvent) => Promise<void>;

  // Edit Customer Modal
  editCustomerForm: EditCustomerFormState | null;
  setEditCustomerForm: React.Dispatch<React.SetStateAction<EditCustomerFormState | null>>;
  onSubmitEditCustomer: (e: React.FormEvent) => Promise<void>;

  // Delete Customer Modal
  deleteCustomerTarget: CustomerItem | null;
  setDeleteCustomerTarget: (c: CustomerItem | null) => void;
  deleteCustomerWithOrders: boolean;
  setDeleteCustomerWithOrders: (v: boolean) => void;
  onConfirmDeleteCustomer: () => Promise<void>;

  // Edit Order / Purchase Modal
  editOrderForm: EditOrderFormState | null;
  setEditOrderForm: React.Dispatch<React.SetStateAction<EditOrderFormState | null>>;
  onSubmitEditOrder: (e: React.FormEvent) => Promise<void>;

  // Edit Aura Ledger Entry Modal
  editAuraForm: EditAuraEntryFormState | null;
  setEditAuraForm: React.Dispatch<React.SetStateAction<EditAuraEntryFormState | null>>;
  onSubmitEditAura: (e: React.FormEvent) => Promise<void>;

  // Command Palette
  cmdOpen: boolean;
  setCmdOpen: (v: boolean) => void;
  cmdQuery: string;
  setCmdQuery: (v: string) => void;
  cmdInputRef: React.RefObject<HTMLInputElement | null>;
  cmdResults: { inv: InventoryItem[]; ord: OrderItem[]; cust: CustomerItem[] };
  onJumpToOrder: (orderCode: string) => void;
  onJumpToCustomer: (custId: string) => void;

  // Delete Order Modal
  deleteOrderTarget: OrderItem | null;
  setDeleteOrderTarget: (o: OrderItem | null) => void;
  onConfirmDeleteOrder: () => Promise<void>;

  // Reset Modal
  resetConfirmOpen: boolean;
  setResetConfirmOpen: (v: boolean) => void;
  onConfirmReset: () => Promise<void>;

  // Server URL Modal
  serverModalOpen: boolean;
  setServerModalOpen: (v: boolean) => void;
  serverUrlDraft: string;
  setServerUrlDraft: (v: string) => void;
  onSaveServerUrl: (e: React.FormEvent) => Promise<void>;
  onResetServerUrl: () => Promise<void>;

  // Toast
  toast: ToastState | null;
}

export function AppModals(p: AppModalsProps) {
  return (
    <>
      {/* ==================== UNIFIED SALE & DELIVERY MODAL ==================== */}
      {p.saleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setSaleModalOpen(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (await p.onSubmitSale()) p.setSaleModalOpen(false);
            }}
            className="w-full max-w-lg bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">Complete Sale &amp; Delivery Details</h2>
              <button type="button" onClick={() => p.setSaleModalOpen(false)} className="text-[#86948a] hover:text-[#e3e1ec]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 max-h-[75vh] overflow-y-auto text-[12px]">
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">1-of-1 Piece (Available Only)</label>
                <select
                  value={p.saleForm.itemId}
                  onChange={(e) => {
                    const it = p.availPieces.find((x) => x.id === e.target.value);
                    p.setSaleForm((f) => ({ ...f, itemId: e.target.value, priceUsd: it ? String(it.priceUsd) : f.priceUsd }));
                  }}
                  className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 focus:outline-none focus:border-[#4edea3]"
                >
                  {p.availPieces.map((item) => (
                    <option key={item.id} value={item.id}>{item.sku} · {item.title} ({item.size}) — ${item.priceUsd}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Sale Price</label>
                  <CurrencyInput valueUsd={p.saleForm.priceUsd} onChangeUsd={(v) => p.setSaleForm((f) => ({ ...f, priceUsd: v }))} fxRate={p.fxRate} />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">
                    Delivery Fee {p.saleMatchedCustomer && p.saleMatchedCustomer.auraPoints >= 1500 && <span className="text-[#4edea3]">(Tier 1 Free)</span>}
                  </label>
                  <CurrencyInput valueUsd={p.saleForm.deliveryFeeUsd} onChangeUsd={(v) => p.setSaleForm((f) => ({ ...f, deliveryFeeUsd: v }))} fxRate={p.fxRate} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Customer @handle</label>
                  <input value={p.saleForm.igHandle} onChange={(e) => p.handleSaleHandleChange(e.target.value)} placeholder="@username" className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 focus:outline-none focus:border-[#4edea3]" />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Phone / WhatsApp</label>
                  <input value={p.saleForm.phone} onChange={(e) => p.setSaleForm((f) => ({ ...f, phone: e.target.value }))} className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num focus:outline-none focus:border-[#4edea3]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Damascus District</label>
                  <select value={p.saleForm.district} onChange={(e) => p.setSaleForm((f) => ({ ...f, district: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    {DISTRICTS.map((d) => <option key={d.key} value={d.key}>{d.en} · {d.ar}</option>)}
                    <option value="Custom">Custom Area...</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Order Source</label>
                  <select value={p.saleForm.source} onChange={(e) => p.setSaleForm((f) => ({ ...f, source: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="ig_dm">IG DM</option>
                    <option value="ig_boosted_reel">IG Boosted Reel</option>
                    <option value="ig_story">IG Story</option>
                    <option value="whatsapp_direct">WhatsApp / Direct</option>
                  </select>
                </div>
              </div>

              {p.saleForm.district === 'Custom' && (
                <input value={p.saleForm.customDistrict} onChange={(e) => p.setSaleForm((f) => ({ ...f, customDistrict: e.target.value }))} placeholder="Enter custom neighborhood / suburb..." className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45" />
              )}

              {p.saleForm.source === 'ig_boosted_reel' && p.reels.length > 0 && (
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Attributed Reel</label>
                  <select value={p.saleForm.sourceReelId} onChange={(e) => p.setSaleForm((f) => ({ ...f, sourceReelId: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="">None</option>
                    {p.reels.map((r) => <option key={r.id} value={r.id}>{r.code} · {r.title}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Arabic Street Address</label>
                <textarea dir="rtl" rows={2} value={p.saleForm.arabicAddress} onChange={(e) => p.setSaleForm((f) => ({ ...f, arabicAddress: e.target.value }))} placeholder="العنوان التفصيلي بدمشق..." className="w-full p-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 text-right resize-none focus:outline-none focus:border-[#4edea3]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Delivery Loop</label>
                  <select value={p.saleForm.deliveryLoop} onChange={(e) => p.setSaleForm((f) => ({ ...f, deliveryLoop: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="monday">Monday Loop</option>
                    <option value="thursday">Thursday Loop</option>
                    <option value="custom">Custom Run</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Assigned Courier</label>
                  <select value={p.saleForm.assignedCourier} onChange={(e) => p.setSaleForm((f) => ({ ...f, assignedCourier: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="Omar">Omar</option>
                    <option value="Co-Founder">Co-Founder</option>
                    <option value="Custom">Custom Courier</option>
                  </select>
                </div>
              </div>

              {p.saleForm.assignedCourier === 'Custom' && (
                <input value={p.saleForm.customCourierName} onChange={(e) => p.setSaleForm((f) => ({ ...f, customCourierName: e.target.value }))} placeholder="Custom courier name..." className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45" />
              )}

              <label className="flex items-center gap-2 pt-1 cursor-pointer text-[11px] text-[#ffb95f]">
                <input type="checkbox" checked={p.saleForm.isHold} onChange={(e) => p.setSaleForm((f) => ({ ...f, isHold: e.target.checked }))} />
                <span>Save as 2h Hold / Pending</span>
              </label>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex items-center justify-end gap-2">
              <button type="button" onClick={() => p.setSaleModalOpen(false)} className="px-3 h-8 rounded bg-[#292931] text-[#bbcabf] text-[12px]">Cancel</button>
              <button type="submit" className="px-4 h-8 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[12px]">
                {p.saleForm.isHold ? 'Save 2h Hold' : 'Confirm & Lock Piece'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== EDIT ORDER / PURCHASE MODAL ==================== */}
      {p.editOrderForm && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setEditOrderForm(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={p.onSubmitEditOrder} className="w-full max-w-lg bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold flex items-center gap-1.5">
                <Pencil className="w-4 h-4 text-[#4edea3]" />Edit Order {p.editOrderForm.orderCode}
              </h2>
              <button type="button" onClick={() => p.setEditOrderForm(null)} className="text-[#86948a] hover:text-[#e3e1ec]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 max-h-[75vh] overflow-y-auto text-[12px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Sale Price</label>
                  <CurrencyInput valueUsd={p.editOrderForm.priceUsd} onChangeUsd={(v) => p.setEditOrderForm((f) => (f ? { ...f, priceUsd: v } : null))} fxRate={p.fxRate} />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Delivery Fee</label>
                  <CurrencyInput valueUsd={p.editOrderForm.deliveryFeeUsd} onChangeUsd={(v) => p.setEditOrderForm((f) => (f ? { ...f, deliveryFeeUsd: v } : null))} fxRate={p.fxRate} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Order Status</label>
                  <select value={p.editOrderForm.status} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, status: e.target.value } : null))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered (Paid · +500 Aura)</option>
                    <option value="cancelled">Cancelled (Restores Piece)</option>
                    <option value="no_show">No-Show (Restores Piece)</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Order Source</label>
                  <select value={p.editOrderForm.source} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, source: e.target.value } : null))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="ig_dm">IG DM</option>
                    <option value="ig_boosted_reel">IG Boosted Reel</option>
                    <option value="ig_story">IG Story</option>
                    <option value="whatsapp_direct">WhatsApp / Direct</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Customer @handle</label>
                  <input value={p.editOrderForm.igHandle} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, igHandle: e.target.value } : null))} className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num" />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Phone</label>
                  <input value={p.editOrderForm.phone} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, phone: e.target.value } : null))} className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Damascus District</label>
                  <select value={p.editOrderForm.district} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, district: e.target.value } : null))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    {DISTRICTS.map((d) => <option key={d.key} value={d.key}>{d.en} · {d.ar}</option>)}
                    <option value="Custom">Custom Area...</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Delivery Loop</label>
                  <select value={p.editOrderForm.deliveryLoop} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, deliveryLoop: e.target.value } : null))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="monday">Monday Loop</option>
                    <option value="thursday">Thursday Loop</option>
                    <option value="custom">Custom Run</option>
                  </select>
                </div>
              </div>

              {p.editOrderForm.district === 'Custom' && (
                <input value={p.editOrderForm.customDistrict} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, customDistrict: e.target.value } : null))} placeholder="Enter custom area..." className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45" />
              )}

              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Arabic Street Address</label>
                <textarea dir="rtl" rows={2} value={p.editOrderForm.arabicAddress} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, arabicAddress: e.target.value } : null))} className="w-full p-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 text-right resize-none" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Assigned Courier</label>
                  <select value={p.editOrderForm.assignedCourier} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, assignedCourier: e.target.value } : null))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="Omar">Omar</option>
                    <option value="Co-Founder">Co-Founder</option>
                    <option value="Custom">Custom Courier</option>
                  </select>
                </div>
                {p.editOrderForm.assignedCourier === 'Custom' && (
                  <div>
                    <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Custom Courier Name</label>
                    <input value={p.editOrderForm.customCourierName} onChange={(e) => p.setEditOrderForm((f) => (f ? { ...f, customCourierName: e.target.value } : null))} className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45" />
                  </div>
                )}
              </div>
              <p className="font-mono-num text-[9px] text-[#86948a]">
                Changing status automatically syncs the linked 1-of-1 piece status and delivery Aura (+500).
              </p>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setEditOrderForm(null)} className="px-3 h-8 rounded bg-[#292931] text-[#bbcabf] text-[12px]">Cancel</button>
              <button type="submit" className="px-4 h-8 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold text-[12px]">Save Order Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== EDIT CUSTOMER MODAL ==================== */}
      {p.editCustomerForm && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setEditCustomerForm(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={p.onSubmitEditCustomer} className="w-full max-w-md bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#4edea3]" />Edit Customer Profile
              </h2>
              <button type="button" onClick={() => p.setEditCustomerForm(null)} className="text-[#86948a] hover:text-[#e3e1ec]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 max-h-[75vh] overflow-y-auto text-[12px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Instagram @handle</label>
                  <input value={p.editCustomerForm.igHandle} onChange={(e) => p.setEditCustomerForm((f) => (f ? { ...f, igHandle: e.target.value } : null))} className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-[#4edea3] focus:outline-none focus:border-[#4edea3]" />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Full Name (Optional)</label>
                  <input value={p.editCustomerForm.name} onChange={(e) => p.setEditCustomerForm((f) => (f ? { ...f, name: e.target.value } : null))} placeholder="Customer name" className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 focus:outline-none focus:border-[#4edea3]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Phone / WhatsApp</label>
                  <input value={p.editCustomerForm.phone} onChange={(e) => p.setEditCustomerForm((f) => (f ? { ...f, phone: e.target.value } : null))} className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num" />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Damascus District</label>
                  <select value={p.editCustomerForm.district} onChange={(e) => p.setEditCustomerForm((f) => (f ? { ...f, district: e.target.value } : null))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    {DISTRICTS.map((d) => <option key={d.key} value={d.key}>{d.en} · {d.ar}</option>)}
                    <option value="Custom">Custom Area...</option>
                  </select>
                </div>
              </div>

              {p.editCustomerForm.district === 'Custom' && (
                <input value={p.editCustomerForm.customDistrict} onChange={(e) => p.setEditCustomerForm((f) => (f ? { ...f, customDistrict: e.target.value } : null))} placeholder="Enter custom area..." className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45" />
              )}

              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Arabic Street Address</label>
                <textarea dir="rtl" rows={2} value={p.editCustomerForm.arabicAddress} onChange={(e) => p.setEditCustomerForm((f) => (f ? { ...f, arabicAddress: e.target.value } : null))} className="w-full p-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 text-right resize-none" />
              </div>

              <div className="grid grid-cols-2 gap-3 p-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/35">
                <div>
                  <label className="font-mono-num text-[10px] text-[#4edea3] block mb-1">Aura Points Balance</label>
                  <input type="number" min="0" value={p.editCustomerForm.auraPoints} onChange={(e) => p.setEditCustomerForm((f) => (f ? { ...f, auraPoints: e.target.value } : null))} className="w-full h-8 px-2.5 rounded bg-[#1e1f26] border border-[#3c4a42]/45 font-mono-num text-[#4edea3]" />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#ffb4ab] block mb-1">No-Show Count</label>
                  <input type="number" min="0" value={p.editCustomerForm.noShowCount} onChange={(e) => p.setEditCustomerForm((f) => (f ? { ...f, noShowCount: e.target.value } : null))} className="w-full h-8 px-2.5 rounded bg-[#1e1f26] border border-[#3c4a42]/45 font-mono-num text-[#ffb4ab]" />
                </div>
              </div>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setEditCustomerForm(null)} className="px-3 h-8 rounded bg-[#292931] text-[#bbcabf]">Cancel</button>
              <button type="submit" className="px-4 h-8 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold">Save Customer</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== DELETE CUSTOMER CONFIRM MODAL ==================== */}
      {p.deleteCustomerTarget && (() => {
        const custOrders = p.orders.filter((o) => o.customerId === p.deleteCustomerTarget?.id);
        return (
          <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setDeleteCustomerTarget(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[#1e1f26] border border-[#fc7c78]/50 rounded-lg overflow-hidden shadow-2xl">
              <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
                <h2 className="text-[14px] font-semibold text-[#ffb4ab] flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4" />Delete {p.deleteCustomerTarget.igHandle}?
                </h2>
                <button type="button" onClick={() => p.setDeleteCustomerTarget(null)} className="text-[#86948a]"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-4 space-y-3 text-[12px] text-[#bbcabf]">
                <p>
                  Permanently remove <strong className="text-[#e3e1ec]">{p.deleteCustomerTarget.igHandle}</strong> and their Aura Ledger history from the database.
                </p>
                {custOrders.length > 0 && (
                  <label className="flex items-start gap-2 p-2.5 rounded bg-[#0d0e15] border border-[#ffb95f]/35 cursor-pointer text-[11px] text-[#ffb95f]">
                    <input
                      type="checkbox"
                      checked={p.deleteCustomerWithOrders}
                      onChange={(e) => p.setDeleteCustomerWithOrders(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>Also delete this customer&apos;s {custOrders.length} order(s) and restore linked 1-of-1 pieces to Available.</span>
                  </label>
                )}
              </div>
              <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
                <button type="button" onClick={() => p.setDeleteCustomerTarget(null)} className="px-3 h-7 rounded bg-[#292931] text-[#bbcabf] text-[12px]">Cancel</button>
                <button type="button" onClick={() => void p.onConfirmDeleteCustomer()} className="px-3 h-7 rounded bg-[#fc7c78] hover:bg-[#ffb4ab] text-[#0d0e15] text-[12px] font-semibold">Yes, Delete Customer</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== EDIT AURA LEDGER ENTRY MODAL ==================== */}
      {p.editAuraForm && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setEditAuraForm(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={p.onSubmitEditAura} className="w-full max-w-sm bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-[#4edea3]" />Edit Aura Entry</h2>
              <button type="button" onClick={() => p.setEditAuraForm(null)} className="text-[#86948a]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 text-[12px]">
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Points (+ or -)</label>
                <input
                  type="number"
                  step="any"
                  value={p.editAuraForm.points}
                  onChange={(e) => p.setEditAuraForm((f) => (f ? { ...f, points: e.target.value } : null))}
                  className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num focus:outline-none focus:border-[#4edea3]"
                />
              </div>
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Reason</label>
                <input
                  value={p.editAuraForm.reason}
                  onChange={(e) => p.setEditAuraForm((f) => (f ? { ...f, reason: e.target.value } : null))}
                  className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 focus:outline-none focus:border-[#4edea3]"
                />
              </div>
              <p className="font-mono-num text-[9px] text-[#86948a]">
                Customer&apos;s Aura balance updates automatically by the difference.
              </p>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setEditAuraForm(null)} className="px-3 h-7 rounded bg-[#292931] text-[#bbcabf]">Cancel</button>
              <button type="submit" className="px-3.5 h-7 rounded bg-[#4edea3] text-[#003824] font-semibold">Save Entry</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== ADD / EDIT 1-OF-1 PIECE MODAL ==================== */}
      {p.pieceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setPieceModalOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={p.onSubmitPiece} className="w-full max-w-xl bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">{p.editingPieceId ? 'Edit 1-of-1 Piece' : '+ Add 1-of-1 Piece'}</h2>
              <button type="button" onClick={() => p.setPieceModalOpen(false)} className="text-[#86948a] hover:text-[#e3e1ec]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 max-h-[75vh] overflow-y-auto text-[12px]">
              <div className="flex items-center gap-3 p-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/40">
                <div className="w-16 h-16 rounded bg-[#1a1b22] overflow-hidden flex items-center justify-center shrink-0">
                  {p.pieceForm.photoPreview ? (
                    <img src={p.pieceForm.photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <Image className="w-5 h-5 text-[#86948a]" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="font-medium text-[11px]">Product Photo (Database Storage)</div>
                  <input type="file" accept="image/*" onChange={p.onPhotoChange} className="text-[10px] text-[#bbcabf] file:mr-2 file:px-2 file:py-1 file:rounded file:border-0 file:bg-[#292931] file:text-[#4edea3] file:cursor-pointer" />
                </div>
                {p.pieceForm.photoPreview && (
                  <button
                    type="button"
                    onClick={() => p.setPieceForm((f) => ({ ...f, photoPreview: '', photoFile: null, photoCleared: true }))}
                    className="text-[10px] text-[#ffb4ab] hover:underline shrink-0"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Piece Title</label>
                  <input value={p.pieceForm.title} onChange={(e) => p.setPieceForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Vintage Carhartt Jacket" className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 focus:outline-none focus:border-[#4edea3]" />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Brand</label>
                  <input value={p.pieceForm.brand} onChange={(e) => p.setPieceForm((f) => ({ ...f, brand: e.target.value }))} placeholder="Carhartt" className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Category</label>
                  <select value={p.pieceForm.category} onChange={(e) => p.setPieceForm((f) => ({ ...f, category: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Gender</label>
                  <select value={p.pieceForm.gender} onChange={(e) => p.setPieceForm((f) => ({ ...f, gender: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Week:</label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => p.setPieceForm((f) => ({ ...f, weekNumber: String(Math.max(1, (parseInt(f.weekNumber, 10) || 1) - 1)) }))}
                      className="w-8 h-8 rounded bg-[#0d0e15] hover:bg-[#292931] border border-[#3c4a42]/45 font-mono-num text-[13px] font-semibold text-[#bbcabf] shrink-0"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={p.pieceForm.weekNumber}
                      onChange={(e) => p.setPieceForm((f) => ({ ...f, weekNumber: e.target.value }))}
                      className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-center focus:outline-none focus:border-[#4edea3]"
                    />
                    <button
                      type="button"
                      onClick={() => p.setPieceForm((f) => ({ ...f, weekNumber: String((parseInt(f.weekNumber, 10) || 0) + 1) }))}
                      className="w-8 h-8 rounded bg-[#0d0e15] hover:bg-[#292931] border border-[#3c4a42]/45 font-mono-num text-[13px] font-semibold text-[#4edea3] shrink-0"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Size</label>
                  <input value={p.pieceForm.size} onChange={(e) => p.setPieceForm((f) => ({ ...f, size: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-center" />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Pit (cm)</label>
                  <input type="number" value={p.pieceForm.pitToPitCm} onChange={(e) => p.setPieceForm((f) => ({ ...f, pitToPitCm: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-center" />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Len (cm)</label>
                  <input type="number" value={p.pieceForm.lengthCm} onChange={(e) => p.setPieceForm((f) => ({ ...f, lengthCm: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-center" />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Condition</label>
                  <input value={p.pieceForm.condition} onChange={(e) => p.setPieceForm((f) => ({ ...f, condition: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-center" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Unit Cost</label>
                  <CurrencyInput valueUsd={p.pieceForm.costUsd} onChangeUsd={(v) => p.setPieceForm((f) => ({ ...f, costUsd: v }))} fxRate={p.fxRate} />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Selling Price (COD)</label>
                  <CurrencyInput valueUsd={p.pieceForm.priceUsd} onChangeUsd={(v) => p.setPieceForm((f) => ({ ...f, priceUsd: v }))} fxRate={p.fxRate} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Linked Reel (Optional)</label>
                  <select value={p.pieceForm.linkedReelId} onChange={(e) => p.setPieceForm((f) => ({ ...f, linkedReelId: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="">None</option>
                    {p.reels.map((r) => <option key={r.id} value={r.id}>{r.code} · {r.title}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">IG Post / Reel Link (Auto-Matches)</label>
                  <input
                    value={p.pieceForm.linkedPostUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      const { reelCode } = extractReelCode(val);
                      const matched = reelCode ? p.reels.find((r) => r.reelCode === reelCode) : null;
                      p.setPieceForm((f) => ({
                        ...f,
                        linkedPostUrl: val,
                        ...(matched ? { linkedReelId: matched.id } : {}),
                      }));
                    }}
                    placeholder="https://instagram.com/reel/..."
                    className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-[10px] focus:outline-none focus:border-[#4edea3]"
                  />
                  {(() => {
                    const { reelCode } = extractReelCode(p.pieceForm.linkedPostUrl);
                    const matched = reelCode ? p.reels.find((r) => r.reelCode === reelCode) : null;
                    if (!matched) return null;
                    return (
                      <div className="font-mono-num text-[9px] text-[#4edea3] mt-0.5 truncate">
                        ✓ Auto-linked to {matched.code} · {matched.title}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {p.editingPieceId && (
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Stock Status</label>
                  <select value={p.pieceForm.status} onChange={(e) => p.setPieceForm((f) => ({ ...f, status: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                    <option value="available">Available</option>
                    <option value="reserved">Pending Delivery (Reserved)</option>
                    <option value="sold">Sold</option>
                  </select>
                </div>
              )}

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={p.pieceForm.washed} onChange={(e) => p.setPieceForm((f) => ({ ...f, washed: e.target.checked }))} />Washed</label>
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={p.pieceForm.steamed} onChange={(e) => p.setPieceForm((f) => ({ ...f, steamed: e.target.checked }))} />Steamed</label>
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={p.pieceForm.hasFlaws} onChange={(e) => p.setPieceForm((f) => ({ ...f, hasFlaws: e.target.checked }))} />Minor Flaws</label>
              </div>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setPieceModalOpen(false)} className="px-3 h-8 rounded bg-[#292931] text-[#bbcabf]">Cancel</button>
              <button type="submit" className="px-4 h-8 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold">Save Piece</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== REEL DETAILS DRAWER (z-40) ==================== */}
      {p.selectedReelId && (() => {
        const reel = p.reels.find((r) => r.id === p.selectedReelId);
        if (!reel) return null;
        const linkedPieces = p.inventory.filter((i) => i.linkedReelId === reel.id);
        const linkedSoldCount = linkedPieces.filter((i) => i.status === 'sold').length;
        const reelOrders = p.orders.filter((o) => o.sourceReelId === reel.id && !['cancelled', 'no_show'].includes(o.status));
        const paidOrders = reelOrders.filter((o) => o.status === 'delivered');
        const pendingOrdersCount = reelOrders.length - paidOrders.length;
        const paidRev = paidOrders.reduce((s, o) => s + o.priceUsd, 0);
        const grossProfit = paidOrders.reduce((s, o) => {
          const it = p.inventory.find((i) => i.id === o.itemId);
          return s + (o.priceUsd - (it ? it.costUsd : 0));
        }, 0);
        const netProfit = grossProfit - reel.spendUsd;
        const roas = reel.spendUsd > 0 ? (paidRev / reel.spendUsd).toFixed(1) : null;

        return (
          <div className="fixed inset-0 z-40 pt-9 bg-black/75 backdrop-blur-sm flex justify-end" onClick={() => p.setSelectedReelId(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md h-full bg-[#1a1b22] border-l border-[#3c4a42]/50 flex flex-col shadow-2xl overflow-hidden">
              <div className="px-4 py-3 bg-[#0d0e15] border-b border-[#3c4a42]/40 flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-1.5 font-mono-num text-[10px]">
                    <span className="text-[#4edea3] font-semibold">{reel.code}</span>
                    <span className="text-[#86948a]">·</span>
                    <span className="text-[#bbcabf]">{reel.postedAgo}</span>
                    <span className={`px-1.5 py-0.2 rounded ${reel.status === 'boosted' ? 'bg-[#4edea3]/15 text-[#4edea3]' : 'bg-[#292931] text-[#bbcabf]'}`}>
                      {reel.status === 'boosted' ? `Boosted $${reel.spendUsd.toFixed(2)}` : 'Organic'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 min-w-0">
                    <h2 className="text-[15px] font-semibold truncate">{reel.title}</h2>
                    {reel.reelUrl && (
                      <a href={reel.reelUrl} target="_blank" rel="noreferrer" className="font-mono-num text-[10px] text-[#4edea3] hover:underline flex items-center gap-0.5 shrink-0">
                        Open IG <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
                <button onClick={() => p.setSelectedReelId(null)} className="p-1 text-[#86948a] hover:text-[#e3e1ec] shrink-0"><X className="w-4 h-4" /></button>
              </div>

              <div className="flex-1 w-full max-w-full overflow-y-auto overflow-x-hidden p-4 space-y-4 text-[12px]">
                <div className="flex items-center flex-wrap gap-2 min-w-0">
                  <button
                    onClick={() => { p.setSelectedReelId(null); p.onOpenBoost(reel.id); }}
                    className="h-7 px-3 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold flex items-center gap-1.5 shrink-0"
                  >
                    <Rocket className="w-3.5 h-3.5" /><span>Add Boost Spend</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => p.onOpenEditReel(reel)}
                    className="h-7 px-3 rounded bg-[#292931] hover:bg-[#33343c] text-[#e3e1ec] flex items-center gap-1.5 shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" /><span>Edit Reel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void p.onDeleteReel(reel.id)}
                    title="Delete reel"
                    className="h-7 px-2.5 rounded bg-[#0d0e15] hover:bg-[#93000a]/50 border border-[#3c4a42]/40 text-[#86948a] hover:text-[#ffb4ab] flex items-center gap-1 shrink-0 ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono-num">
                  <div className="p-2.5 rounded bg-[#0d0e15]">
                    <div className="text-[9px] text-[#86948a]">Linked Pieces</div>
                    <div className="text-[15px] font-semibold">{linkedPieces.length} <span className="text-[10px] text-[#4edea3] font-normal">({linkedSoldCount} sold)</span></div>
                  </div>
                  <div className="p-2.5 rounded bg-[#0d0e15]">
                    <div className="text-[9px] text-[#86948a]">Attributed Orders</div>
                    <div className="text-[15px] font-semibold">
                      {paidOrders.length} paid
                      {pendingOrdersCount > 0 && <span className="text-[10px] text-[#ffb95f] font-normal"> (+{pendingOrdersCount})</span>}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-[#0d0e15]">
                    <div className="text-[9px] text-[#86948a]">Gross Profit</div>
                    <div className="text-[15px] font-semibold text-[#4edea3]">+${grossProfit.toFixed(0)} <span className="text-[10px] text-[#86948a] font-normal">(${paidRev.toFixed(0)} rev)</span></div>
                  </div>
                  <div className="p-2.5 rounded bg-[#0d0e15]">
                    <div className="text-[9px] text-[#86948a]">Net Profit vs Ads</div>
                    <div className={`text-[15px] font-semibold ${netProfit >= 0 ? 'text-[#4edea3]' : 'text-[#ffb4ab]'}`}>
                      {netProfit >= 0 ? `+$${netProfit.toFixed(0)}` : `-$${Math.abs(netProfit).toFixed(0)}`}
                      {roas && <span className="text-[10px] text-[#ffb95f] font-normal ml-1">· {roas}x</span>}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between flex-wrap gap-1 min-w-0">
                    <h3 className="text-[12px] font-semibold shrink-0">Boost Spend History</h3>
                    <span className="font-mono-num text-[10px] text-[#ffb95f] font-semibold break-all">Total: ${reel.spendUsd.toFixed(2)} ({formatSYP(reel.spendUsd, p.fxRate)})</span>
                  </div>
                  {(reel.boostHistory || []).length === 0 ? (
                    <div className="p-2.5 rounded bg-[#0d0e15] font-mono-num text-[10px] text-[#86948a]">No boosts recorded yet.</div>
                  ) : (
                    (reel.boostHistory || []).map((b) => (
                      <div key={b.id} className="p-2 rounded bg-[#0d0e15] flex items-center justify-between gap-2 min-w-0 font-mono-num text-[10px]">
                        <span className="truncate text-[#e3e1ec]">{b.note} · <span className="text-[#86948a]">{b.date}</span></span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[#ffb95f] font-semibold">${b.amountUsd.toFixed(2)}</span>
                          <button
                            type="button"
                            onClick={() => void p.onDeleteBoostEntry(reel.id, b.id)}
                            title="Remove boost entry"
                            className="p-0.5 rounded text-[#86948a] hover:text-[#ffb4ab] hover:bg-[#93000a]/40"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between flex-wrap gap-1 min-w-0">
                    <h3 className="text-[12px] font-semibold shrink-0">Linked 1-of-1 Pieces ({linkedPieces.length})</h3>
                    <span className="font-mono-num text-[10px] text-[#86948a]">Click to view in Inventory</span>
                  </div>
                  {linkedPieces.length === 0 ? (
                    <div className="p-2.5 rounded bg-[#0d0e15] font-mono-num text-[10px] text-[#86948a]">No inventory pieces linked to this reel yet.</div>
                  ) : (
                    linkedPieces.map((it) => (
                      <button
                        key={it.id}
                        onClick={() => { p.setSelectedReelId(null); p.onJumpToSku(it.sku); }}
                        className="w-full p-2 rounded bg-[#0d0e15] hover:bg-[#292931] flex items-center justify-between gap-2 min-w-0 text-left"
                      >
                        <span className="truncate text-[11px]"><strong className="font-mono-num text-[#4edea3] mr-1">{it.sku}</strong>{it.title}</span>
                        <span className="font-mono-num text-[10px] text-[#bbcabf] shrink-0">${it.priceUsd} · {it.status}</span>
                      </button>
                    ))
                  )}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between flex-wrap gap-1 min-w-0">
                    <h3 className="text-[12px] font-semibold shrink-0">Attributed Orders ({reelOrders.length})</h3>
                    <span className="font-mono-num text-[10px] text-[#4edea3] shrink-0">${paidRev.toFixed(0)} Paid</span>
                  </div>
                  {reelOrders.length === 0 ? (
                    <div className="p-2.5 rounded bg-[#0d0e15] font-mono-num text-[10px] text-[#86948a]">No orders attributed to this reel yet.</div>
                  ) : (
                    reelOrders.map((o) => (
                      <div key={o.id} className="p-2 rounded bg-[#0d0e15] flex items-center justify-between gap-2 min-w-0 font-mono-num text-[10px]">
                        <span className="truncate text-[#e3e1ec]">{o.igHandle} · {o.orderCode}</span>
                        <span className="text-[#4edea3] shrink-0">${o.priceUsd} ({o.status})</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== EDIT REEL MODAL ==================== */}
      {p.editReelForm && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setEditReelForm(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={p.onSubmitEditReel} className="w-full max-w-md bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold flex items-center gap-1.5">
                <Pencil className="w-4 h-4 text-[#4edea3]" />Edit Reel
              </h2>
              <button type="button" onClick={() => p.setEditReelForm(null)} className="text-[#86948a] hover:text-[#e3e1ec]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 text-[12px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Reel Code</label>
                  <input
                    value={p.editReelForm.code}
                    onChange={(e) => p.setEditReelForm((f) => (f ? { ...f, code: e.target.value } : null))}
                    placeholder="Reel #01"
                    className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-[#4edea3] focus:outline-none focus:border-[#4edea3]"
                  />
                </div>
                <div>
                  <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Status</label>
                  <select
                    value={p.editReelForm.status}
                    onChange={(e) => p.setEditReelForm((f) => (f ? { ...f, status: e.target.value } : null))}
                    className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45"
                  >
                    <option value="organic">Organic</option>
                    <option value="boosted">Boosted</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Reel Name</label>
                <input
                  value={p.editReelForm.title}
                  onChange={(e) => p.setEditReelForm((f) => (f ? { ...f, title: e.target.value } : null))}
                  placeholder="e.g. Week 1 Drop Teaser"
                  className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 focus:outline-none focus:border-[#4edea3]"
                />
              </div>

              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Instagram Reel Link</label>
                <input
                  value={p.editReelForm.reelUrl}
                  onChange={(e) => p.setEditReelForm((f) => (f ? { ...f, reelUrl: e.target.value } : null))}
                  placeholder="https://www.instagram.com/reel/ABC123xyz/"
                  className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-[11px] focus:outline-none focus:border-[#4edea3]"
                />
                {(() => {
                  const { reelCode } = extractReelCode(p.editReelForm.reelUrl);
                  return (
                    <div className="font-mono-num text-[9px] mt-1 text-[#86948a]">
                      {reelCode ? (
                        <span className="text-[#4edea3]">✓ Recognized IG Code: <strong>{reelCode}</strong> · Auto-links matching Inventory pieces</span>
                      ) : (
                        <span>Paste any instagram.com/reel/... or /p/... link</span>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Total Ad Spend</label>
                <CurrencyInput
                  valueUsd={p.editReelForm.spendUsd}
                  onChangeUsd={(v) => p.setEditReelForm((f) => (f ? { ...f, spendUsd: v } : null))}
                  fxRate={p.fxRate}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setEditReelForm(null)} className="px-3 h-7 rounded bg-[#292931] text-[#bbcabf]">Cancel</button>
              <button type="submit" className="px-3.5 h-7 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold">Save Reel</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== RECORD REEL BOOST MODAL ==================== */}
      {p.boostModalOpen && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setBoostModalOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={p.onSubmitBoost} className="w-full max-w-sm bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold flex items-center gap-1.5"><Rocket className="w-4 h-4 text-[#4edea3]" />Record Reel Boost</h2>
              <button type="button" onClick={() => p.setBoostModalOpen(false)} className="text-[#86948a]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 text-[12px]">
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Select Reel</label>
                <select value={p.boostForm.reelId} onChange={(e) => p.setBoostForm((f) => ({ ...f, reelId: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                  {p.reels.map((r) => <option key={r.id} value={r.id}>{r.code} · {r.title}</option>)}
                </select>
              </div>
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Exact Boost Amount Paid</label>
                <CurrencyInput valueUsd={p.boostForm.amountUsd} onChangeUsd={(v) => p.setBoostForm((f) => ({ ...f, amountUsd: v }))} fxRate={p.fxRate} placeholder="e.g. 5 or 10" />
              </div>
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Notes (Optional)</label>
                <input value={p.boostForm.note} onChange={(e) => p.setBoostForm((f) => ({ ...f, note: e.target.value }))} placeholder="e.g. 3-day Damascus 18-28 push" className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45" />
              </div>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setBoostModalOpen(false)} className="px-3 h-7 rounded bg-[#292931] text-[#bbcabf]">Cancel</button>
              <button type="submit" className="px-3.5 h-7 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold">Save Boost</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== LOG NEW REEL MODAL ==================== */}
      {p.newReelModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setNewReelModalOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={p.onSubmitNewReel} className="w-full max-w-md bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold flex items-center gap-1.5"><Film className="w-4 h-4 text-[#4edea3]" />Log New Reel</h2>
              <button type="button" onClick={() => p.setNewReelModalOpen(false)} className="text-[#86948a]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 text-[12px]">
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Reel Name</label>
                <input
                  value={p.newReelForm.title}
                  onChange={(e) => p.setNewReelForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Week 1 Drop Teaser"
                  className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 focus:outline-none focus:border-[#4edea3]"
                />
              </div>
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Instagram Reel Link</label>
                <input
                  value={p.newReelForm.reelUrl}
                  onChange={(e) => p.setNewReelForm((f) => ({ ...f, reelUrl: e.target.value }))}
                  placeholder="https://www.instagram.com/reel/ABC123xyz/"
                  className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-[11px] focus:outline-none focus:border-[#4edea3]"
                />
                {(() => {
                  const { reelCode } = extractReelCode(p.newReelForm.reelUrl);
                  return (
                    <div className="font-mono-num text-[9px] mt-1 text-[#86948a]">
                      {reelCode ? (
                        <span className="text-[#4edea3]">✓ Recognized IG Code: <strong>{reelCode}</strong> · Auto-links matching Inventory pieces</span>
                      ) : (
                        <span>Paste any instagram.com/reel/... or /p/... link to open it quickly &amp; auto-link pieces</span>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setNewReelModalOpen(false)} className="px-3 h-7 rounded bg-[#292931] text-[#bbcabf]">Cancel</button>
              <button type="submit" className="px-3.5 h-7 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold">Save Reel</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MANUAL AURA MODAL ==================== */}
      {p.manualAuraOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setManualAuraOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={p.onSubmitManualAura} className="w-full max-w-sm bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-[#4edea3]" />Add Manual Aura</h2>
              <button type="button" onClick={() => p.setManualAuraOpen(false)} className="text-[#86948a]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 text-[12px]">
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Customer</label>
                <select value={p.manualAuraForm.customerId} onChange={(e) => p.setManualAuraForm((f) => ({ ...f, customerId: e.target.value }))} className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45">
                  {p.customers.map((c) => <option key={c.id} value={c.id}>{c.igHandle} ({c.auraPoints} Aura)</option>)}
                </select>
              </div>
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Aura Points (+ to add, - to deduct)</label>
                <input
                  type="number"
                  step="any"
                  value={p.manualAuraForm.points}
                  onChange={(e) => p.setManualAuraForm((f) => ({ ...f, points: e.target.value }))}
                  placeholder="e.g. 500 or -300"
                  className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num focus:outline-none focus:border-[#4edea3]"
                />
              </div>
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Reason</label>
                <select
                  value={p.manualAuraForm.reasonPreset}
                  onChange={(e) => p.setManualAuraForm((f) => ({ ...f, reasonPreset: e.target.value }))}
                  className="w-full h-8 px-2 rounded bg-[#0d0e15] border border-[#3c4a42]/45 focus:outline-none focus:border-[#4edea3]"
                >
                  {AURA_REASON_PRESETS.map((preset) => (
                    <option key={preset} value={preset}>{preset}</option>
                  ))}
                </select>
                {p.manualAuraForm.reasonPreset === 'Custom Reason...' && (
                  <input
                    value={p.manualAuraForm.customReason}
                    onChange={(e) => p.setManualAuraForm((f) => ({ ...f, customReason: e.target.value }))}
                    placeholder="Enter custom reason..."
                    className="mt-2 w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 focus:outline-none focus:border-[#4edea3]"
                  />
                )}
              </div>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setManualAuraOpen(false)} className="px-3 h-7 rounded bg-[#292931] text-[#bbcabf]">Cancel</button>
              <button type="submit" className="px-3.5 h-7 rounded bg-[#4edea3] text-[#003824] font-semibold">Save Aura</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== GLOBAL ⌘K COMMAND PALETTE ==================== */}
      {p.cmdOpen && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-start justify-center pt-20 p-4" onClick={() => p.setCmdOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[#1a1b22] border border-[#3c4a42]/60 rounded-lg overflow-hidden shadow-2xl">
            <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#3c4a42]/40">
              <Search className="w-4 h-4 text-[#4edea3]" />
              <input
                ref={p.cmdInputRef}
                value={p.cmdQuery}
                onChange={(e) => p.setCmdQuery(e.target.value)}
                placeholder="Search SKU, piece, order, or @handle..."
                className="flex-1 bg-transparent text-[13px] focus:outline-none"
              />
              <kbd className="font-mono-num text-[9px] px-1.5 py-0.5 rounded bg-[#292931] text-[#86948a]">ESC</kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-2 text-[12px]">
              {p.cmdResults.inv.length === 0 && p.cmdResults.ord.length === 0 && p.cmdResults.cust.length === 0 ? (
                <div className="p-6 text-center font-mono-num text-[11px] text-[#86948a]">No matching records yet.</div>
              ) : (
                <>
                  {p.cmdResults.inv.length > 0 && (
                    <div>
                      <div className="font-mono-num text-[9px] uppercase text-[#86948a] px-2 py-1">Inventory</div>
                      {p.cmdResults.inv.map((i) => (
                        <button
                          key={i.id}
                          onClick={() => { p.onJumpToSku(i.sku); p.setCmdOpen(false); }}
                          className="w-full px-2 py-1.5 rounded hover:bg-[#292931] flex items-center justify-between"
                        >
                          <span><strong className="font-mono-num text-[#4edea3] mr-1.5">{i.sku}</strong>{i.title}</span>
                          <span className="font-mono-num text-[10px] text-[#86948a]">${i.priceUsd} · {i.status}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {p.cmdResults.ord.length > 0 && (
                    <div>
                      <div className="font-mono-num text-[9px] uppercase text-[#86948a] px-2 py-1">Orders</div>
                      {p.cmdResults.ord.map((o) => (
                        <button
                          key={o.id}
                          onClick={() => { p.onJumpToOrder(o.orderCode); p.setCmdOpen(false); }}
                          className="w-full px-2 py-1.5 rounded hover:bg-[#292931] flex items-center justify-between"
                        >
                          <span><strong className="font-mono-num text-[#ffb95f] mr-1.5">{o.orderCode}</strong>{o.igHandle}</span>
                          <span className="font-mono-num text-[10px] text-[#86948a]">${o.priceUsd} · {o.status}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {p.cmdResults.cust.length > 0 && (
                    <div>
                      <div className="font-mono-num text-[9px] uppercase text-[#86948a] px-2 py-1">Customers</div>
                      {p.cmdResults.cust.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => { p.onJumpToCustomer(c.id); p.setCmdOpen(false); }}
                          className="w-full px-2 py-1.5 rounded hover:bg-[#292931] flex items-center justify-between"
                        >
                          <span className="font-mono-num text-[#4edea3]">{c.igHandle}</span>
                          <span className="font-mono-num text-[10px] text-[#86948a]">{c.auraPoints} Aura</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== DELETE ORDER CONFIRM MODAL ==================== */}
      {p.deleteOrderTarget && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setDeleteOrderTarget(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[#1e1f26] border border-[#fc7c78]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[#ffb4ab] flex items-center gap-1.5">
                <Trash2 className="w-4 h-4" />Delete {p.deleteOrderTarget.orderCode}?
              </h2>
              <button type="button" onClick={() => p.setDeleteOrderTarget(null)} className="text-[#86948a]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-2 text-[12px] text-[#bbcabf]">
              <p>
                This permanently removes <strong className="text-[#e3e1ec]">{p.deleteOrderTarget.orderCode}</strong> ({p.deleteOrderTarget.igHandle} · ${p.deleteOrderTarget.priceUsd}) from the database.
              </p>
              <ul className="list-disc pl-4 space-y-1 font-mono-num text-[10px] text-[#86948a]">
                <li>Restores the linked 1-of-1 piece back to <span className="text-[#4edea3]">Available</span>.</li>
                {p.deleteOrderTarget.status === 'delivered' && (
                  <li className="text-[#ffb95f]">Reverses auto-awarded delivery Aura (+500) and subtracts revenue.</li>
                )}
                {p.deleteOrderTarget.status === 'no_show' && (
                  <li className="text-[#ffb95f]">Decrements the customer&apos;s No-Show count.</li>
                )}
              </ul>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setDeleteOrderTarget(null)} className="px-3 h-7 rounded bg-[#292931] text-[#bbcabf] text-[12px]">Cancel</button>
              <button type="button" onClick={() => void p.onConfirmDeleteOrder()} className="px-3 h-7 rounded bg-[#fc7c78] hover:bg-[#ffb4ab] text-[#0d0e15] text-[12px] font-semibold">Yes, Delete Order</button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== RESET / CLEAR ALL DATA CONFIRM MODAL ==================== */}
      {p.resetConfirmOpen && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setResetConfirmOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[#1e1f26] border border-[#fc7c78]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[#ffb4ab] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />Clear All Database Data?
              </h2>
              <button type="button" onClick={() => p.setResetConfirmOpen(false)} className="text-[#86948a]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-2 text-[12px] text-[#bbcabf]">
              <p>This will permanently wipe all inventory, orders, customers, Aura ledger entries, and reels from the connected database.</p>
              <p className="font-mono-num text-[10px] text-[#ffb95f]">Tip: Click &quot;Export (.json)&quot; first if you want a backup.</p>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex justify-end gap-2">
              <button type="button" onClick={() => p.setResetConfirmOpen(false)} className="px-3 h-7 rounded bg-[#292931] text-[#bbcabf] text-[12px]">Cancel</button>
              <button type="button" onClick={() => void p.onConfirmReset()} className="px-3 h-7 rounded bg-[#fc7c78] hover:bg-[#ffb4ab] text-[#0d0e15] text-[12px] font-semibold">Yes, Clear Everything</button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SERVER URL MODAL ==================== */}
      {p.serverModalOpen && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => p.setServerModalOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={p.onSaveServerUrl} className="w-full max-w-md bg-[#1e1f26] border border-[#3c4a42]/50 rounded-lg overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#1a1b22] border-b border-[#3c4a42]/40 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold flex items-center gap-1.5"><Server className="w-4 h-4 text-[#4edea3]" />Database Server URL</h2>
              <button type="button" onClick={() => p.setServerModalOpen(false)} className="text-[#86948a]"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3 text-[12px]">
              <div className="flex items-center justify-between p-2 rounded bg-[#0d0e15] border border-[#3c4a42]/35 font-mono-num text-[10px]">
                <span className="text-[#86948a]">Status</span>
                <span className={p.pbOnline ? 'text-[#4edea3] font-semibold' : 'text-[#ffb4ab] font-semibold'}>
                  {p.pbOnline ? '● Database Live' : '● Database Offline'}
                </span>
              </div>
              <div>
                <label className="font-mono-num text-[10px] text-[#86948a] block mb-1">Worker / API Base URL</label>
                <input
                  value={p.serverUrlDraft}
                  onChange={(e) => p.setServerUrlDraft(e.target.value)}
                  placeholder="https://aoora.omar4ala7.workers.dev"
                  className="w-full h-8 px-2.5 rounded bg-[#0d0e15] border border-[#3c4a42]/45 font-mono-num text-[11px] focus:outline-none focus:border-[#4edea3]"
                />
                <p className="font-mono-num text-[9px] text-[#86948a] mt-1">
                  Auto-Detect automatically connects to the current Cloudflare Worker origin.
                </p>
              </div>
            </div>
            <div className="px-4 py-3 bg-[#1a1b22] border-t border-[#3c4a42]/40 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void p.onResetServerUrl()}
                className="px-2.5 h-7 rounded bg-[#292931] hover:bg-[#33343c] text-[#bbcabf] font-mono-num text-[10px] flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />Auto-Detect
              </button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => p.setServerModalOpen(false)} className="px-3 h-7 rounded bg-[#292931] text-[#bbcabf]">Cancel</button>
                <button type="submit" className="px-3.5 h-7 rounded bg-[#4edea3] hover:bg-[#6ffbbe] text-[#003824] font-semibold">Save &amp; Reconnect</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== TOAST NOTIFICATION ==================== */}
      {p.toast && (
        <div className={`fixed bottom-4 right-4 z-[70] px-3.5 py-2 rounded border font-mono-num text-[11px] shadow-xl flex items-center gap-2 ${
          p.toast.type === 'error'
            ? 'bg-[#93000a] text-[#ffdad6] border-[#fc7c78]/50'
            : p.toast.type === 'warn'
              ? 'bg-[#292931] text-[#ffb95f] border-[#ffb95f]/40'
              : 'bg-[#1e1f26] text-[#4edea3] border-[#4edea3]/40'
        }`}>
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{p.toast.msg}</span>
        </div>
      )}
    </>
  );
}
