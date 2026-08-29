import React, { useState } from 'react';
import { 
  Building2, 
  Tag, 
  Calendar, 
  CreditCard, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowLeft, 
  Save, 
  Copy, 
  Check, 
  Palmtree, 
  ShieldCheck, 
  Edit3, 
  Trash2, 
  PlusCircle, 
  Sparkles,
  X,
  Zap,
  Info
} from 'lucide-react';
import { ReceiptData, ReceiptItem, ShopCategory } from '../types';
import { LeisureFundSlider } from './LeisureFundSlider';

interface ReceiptResultProps {
  receipt: ReceiptData;
  imagePreview?: string;
  onSaveToDB: (receipt: ReceiptData) => void;
  onScanAnother: () => void;
  isAlreadySaved?: boolean;
  leisureLimit: number;
  onLeisureLimitChange: (limit: number) => void;
  allocatedSpendAcrossAllReceipts: number;
}

const CATEGORIES: ShopCategory[] = [
  'Groceries',
  'Subscriptions',
  'Necessities',
  'Travel expenses',
  'Entertainment',
  'Dining & Food',
  'Utilities',
  'Shopping',
  'Other',
];

export const ReceiptResult: React.FC<ReceiptResultProps> = ({
  receipt,
  imagePreview,
  onSaveToDB,
  onScanAnother,
  isAlreadySaved = false,
  leisureLimit,
  onLeisureLimitChange,
  allocatedSpendAcrossAllReceipts,
}) => {
  const [data, setData] = useState<ReceiptData>(receipt);
  const [isEditingMetadata, setIsEditingMetadata] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  
  // Edit forms state
  const [editShopName, setEditShopName] = useState(data.shopName);
  const [editCategory, setEditCategory] = useState<ShopCategory>(data.shopCategory);
  const [editDate, setEditDate] = useState(data.date);
  const [editCurrency, setEditCurrency] = useState(data.currency || '€');
  const [editPaymentMethod, setEditPaymentMethod] = useState(data.paymentMethod || '');
  
  // Edit item form state
  const [itemFormName, setItemFormName] = useState('');
  const [itemFormQty, setItemFormQty] = useState(1);
  const [itemFormPrice, setItemFormPrice] = useState(0);
  const [itemFormAvoidable, setItemFormAvoidable] = useState(false);
  const [itemFormOneTime, setItemFormOneTime] = useState(false);
  const [itemFormReason, setItemFormReason] = useState('');
  const [itemFormOneTimeReason, setItemFormOneTimeReason] = useState('');

  // Add new item state
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState(1);
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemAvoidable, setNewItemAvoidable] = useState(false);
  const [newItemOneTime, setNewItemOneTime] = useState(false);
  const [newItemReason, setNewItemReason] = useState('');
  const [newItemOneTimeReason, setNewItemOneTimeReason] = useState('');

  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(isAlreadySaved);

  const currency = data.currency || '€';

  // 1-Click Toggle for One-Time Lifetime Purchase
  const toggleOneTimePurchase = (itemId: string) => {
    const updatedItems = data.items.map((it) => {
      if (it.id === itemId) {
        const nextState = !it.isOneTimePurchase;
        return {
          ...it,
          isOneTimePurchase: nextState,
          oneTimeReason: nextState ? (it.oneTimeReason || 'Once-in-a-lifetime / durable investment (excluded next month)') : undefined,
        };
      }
      return it;
    });
    recalculateAndSetData(updatedItems);
  };

  // 1-Click Toggle for Avoidable / Essential
  const toggleAvoidable = (itemId: string) => {
    const updatedItems = data.items.map((it) => {
      if (it.id === itemId) {
        const nextIsAvoidable = !it.isAvoidable;
        return {
          ...it,
          isAvoidable: nextIsAvoidable,
          isAllocatedToLeisure: nextIsAvoidable ? it.isAllocatedToLeisure : false,
          avoidableReason: nextIsAvoidable ? (it.avoidableReason || 'Flagged as discretionary expense') : undefined,
          avoidableSavings: nextIsAvoidable ? it.totalPrice : 0,
        };
      }
      return it;
    });
    recalculateAndSetData(updatedItems);
  };

  // 1-Click Toggle for Leisure Fund Allocation
  const toggleLeisureAllocation = (itemId: string) => {
    const updatedItems = data.items.map((it) => {
      if (it.id === itemId) {
        return {
          ...it,
          isAllocatedToLeisure: !it.isAllocatedToLeisure,
        };
      }
      return it;
    });
    recalculateAndSetData(updatedItems);
  };

  const recalculateAndSetData = (items: ReceiptItem[], customHeader?: Partial<ReceiptData>) => {
    const totalAmount = items.reduce((sum, i) => sum + (i.totalPrice || 0), 0);
    const totalAvoidable = items
      .filter((i) => i.isAvoidable)
      .reduce((sum, i) => sum + (i.totalPrice || 0), 0);

    const updatedData: ReceiptData = {
      ...data,
      ...customHeader,
      items,
      totalAmount: Math.round(totalAmount * 100) / 100,
      avoidableSummary: {
        totalAvoidable: Math.round(totalAvoidable * 100) / 100,
        avoidableItemsCount: items.filter((i) => i.isAvoidable).length,
        advice: data.avoidableSummary?.advice || 'Customized items list.',
        keySuggestions: data.avoidableSummary?.keySuggestions || [],
      },
    };

    setData(updatedData);
    setSaved(false);
  };

  // Save edited receipt header
  const handleSaveHeaderEdit = () => {
    recalculateAndSetData(data.items, {
      shopName: editShopName.trim() || 'Unknown Shop',
      shopCategory: editCategory,
      currency: editCurrency.trim() || '€',
      date: editDate || new Date().toISOString().split('T')[0],
      paymentMethod: editPaymentMethod.trim() || undefined,
    });
    setIsEditingMetadata(false);
  };

  // Start editing a specific item row
  const startEditItem = (item: ReceiptItem) => {
    setEditingItemId(item.id);
    setItemFormName(item.name);
    setItemFormQty(item.quantity || 1);
    setItemFormPrice(item.totalPrice);
    setItemFormAvoidable(!!item.isAvoidable);
    setItemFormOneTime(!!item.isOneTimePurchase);
    setItemFormReason(item.avoidableReason || '');
    setItemFormOneTimeReason(item.oneTimeReason || '');
  };

  const handleSaveItemEdit = (itemId: string) => {
    const parsedPrice = parseFloat(itemFormPrice as any) || 0;
    const parsedQty = Math.max(1, parseInt(itemFormQty as any, 10) || 1);
    
    const updatedItems = data.items.map((it) => {
      if (it.id === itemId) {
        return {
          ...it,
          name: itemFormName.trim() || 'Item',
          quantity: parsedQty,
          unitPrice: Math.round((parsedPrice / parsedQty) * 100) / 100,
          totalPrice: Math.round(parsedPrice * 100) / 100,
          isAvoidable: itemFormAvoidable,
          isAllocatedToLeisure: itemFormAvoidable ? it.isAllocatedToLeisure : false,
          isOneTimePurchase: itemFormOneTime,
          oneTimeReason: itemFormOneTime ? (itemFormOneTimeReason || 'Once-in-a-lifetime purchase') : undefined,
          avoidableReason: itemFormAvoidable ? (itemFormReason || 'Discretionary spend') : undefined,
          avoidableSavings: itemFormAvoidable ? parsedPrice : 0,
        };
      }
      return it;
    });

    recalculateAndSetData(updatedItems);
    setEditingItemId(null);
  };

  const handleDeleteItem = (itemId: string) => {
    const updatedItems = data.items.filter((it) => it.id !== itemId);
    recalculateAndSetData(updatedItems);
  };

  const handleAddNewItem = () => {
    const parsedPrice = parseFloat(newItemPrice) || 0;
    const parsedQty = Math.max(1, newItemQty || 1);
    if (!newItemName.trim()) return;

    const newItem: ReceiptItem = {
      id: `it-custom-${Date.now()}`,
      name: newItemName.trim(),
      quantity: parsedQty,
      unitPrice: Math.round((parsedPrice / parsedQty) * 100) / 100,
      totalPrice: Math.round(parsedPrice * 100) / 100,
      isAvoidable: newItemAvoidable,
      isAllocatedToLeisure: false,
      isOneTimePurchase: newItemOneTime,
      oneTimeReason: newItemOneTime ? (newItemOneTimeReason.trim() || 'Once-in-a-lifetime purchase') : undefined,
      avoidableReason: newItemAvoidable ? (newItemReason.trim() || 'Discretionary item') : undefined,
      avoidableSavings: newItemAvoidable ? parsedPrice : 0,
    };

    recalculateAndSetData([...data.items, newItem]);
    setNewItemName('');
    setNewItemPrice('');
    setNewItemQty(1);
    setNewItemAvoidable(false);
    setNewItemOneTime(false);
    setNewItemReason('');
    setNewItemOneTimeReason('');
    setIsAddingItem(false);
  };

  const handleSave = () => {
    onSaveToDB(data);
    setSaved(true);
  };

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const totalAvoidable = data.items
    .filter((i) => i.isAvoidable)
    .reduce((sum, i) => sum + i.totalPrice, 0);

  const thisReceiptAllocatedLeisure = data.items
    .filter((i) => i.isAllocatedToLeisure)
    .reduce((sum, i) => sum + i.totalPrice, 0);

  const thisReceiptOneTimeTotal = data.items
    .filter((i) => i.isOneTimePurchase)
    .reduce((sum, i) => sum + i.totalPrice, 0);

  const avoidablePercent = data.totalAmount > 0 ? Math.round((totalAvoidable / data.totalAmount) * 100) : 0;

  return (
    <div id="receipt-result-view" className="w-full max-w-4xl mx-auto space-y-6">
      
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-neutral-200 dark:border-neutral-800">
        <button
          id="btn-scan-another"
          type="button"
          onClick={onScanAnother}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Scan Another Receipt</span>
        </button>

        <div className="flex items-center gap-2.5">
          <button
            id="btn-copy-json"
            type="button"
            onClick={handleCopyJSON}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied JSON' : 'Copy JSON'}</span>
          </button>

          <button
            id="btn-save-database"
            type="button"
            onClick={handleSave}
            disabled={saved}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold shadow-xs transition-all cursor-pointer ${
              saved
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                : 'bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-950'
            }`}
          >
            {saved ? <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Save className="w-4 h-4" />}
            <span>{saved ? 'Saved in Database' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Helpful 1-Click Guide Banner */}
      <div className="p-3.5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/60 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-purple-950 dark:text-purple-200">
          <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/80 text-purple-700 dark:text-purple-300 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold block">How to mark an item as a One-Time Purchase:</span>
            <span className="text-purple-800 dark:text-purple-300">
              Simply click the <strong>"✨ One-Time" / "Recurring"</strong> button on any product row below. It instantly isolates the expense so you won't worry about it next month!
            </span>
          </div>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-purple-200/80 dark:bg-purple-900/80 text-purple-900 dark:text-purple-200 shrink-0 hidden sm:inline-block">
          1-Click Toggle
        </span>
      </div>

      {/* Leisure Fund Pool Manager */}
      <LeisureFundSlider
        leisureLimit={leisureLimit}
        onLimitChange={onLeisureLimitChange}
        allocatedSpend={allocatedSpendAcrossAllReceipts}
        currency={currency}
      />

      {/* Main Formatted Receipt Card */}
      <div id="receipt-card" className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
        
        {/* Receipt Header & Editable Metadata */}
        {!isEditingMetadata ? (
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
            <div className="space-y-2">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  <Building2 className="w-4 h-4" />
                  <span>Shop / Merchant</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingMetadata(true)}
                  className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1 font-semibold underline underline-offset-2 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit Shop Details</span>
                </button>
              </div>

              <h2 id="receipt-shop-name" className="text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white tracking-tight">
                {data.shopName}
              </h2>
              
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span id="receipt-shop-category" className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700">
                  <Tag className="w-3 h-3" />
                  <span>{data.shopCategory}</span>
                </span>

                {data.paymentMethod && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <CreditCard className="w-3 h-3" />
                    <span>{data.paymentMethod}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="sm:text-right flex flex-col justify-between space-y-2">
              <div className="flex items-center sm:justify-end gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                <Calendar className="w-3.5 h-3.5" />
                <span>{data.date} {data.time ? `• ${data.time}` : ''}</span>
              </div>

              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block">
                  Total Amount Paid
                </span>
                <div id="receipt-total-amount" className="text-3xl sm:text-4xl font-black text-neutral-950 dark:text-white tracking-tight">
                  {currency}{data.totalAmount.toFixed(2)}
                </div>
                {thisReceiptOneTimeTotal > 0 && (
                  <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 block mt-0.5">
                    ✨ Includes {currency}{thisReceiptOneTimeTotal.toFixed(2)} in One-Time Purchases (Non-recurring)
                  </span>
                )}
                {thisReceiptAllocatedLeisure > 0 && (
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 block mt-0.5">
                    Includes {currency}{thisReceiptAllocatedLeisure.toFixed(2)} in Leisure Funded items
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Editable Header Form */
          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-700 pb-2">
              <h4 className="text-sm font-bold text-neutral-950 dark:text-white">Edit Receipt Header & Category</h4>
              <button
                type="button"
                onClick={() => setIsEditingMetadata(false)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Shop / Merchant Name</label>
                <input
                  type="text"
                  value={editShopName}
                  onChange={(e) => setEditShopName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Currency Symbol</label>
                <input
                  type="text"
                  value={editCurrency}
                  onChange={(e) => setEditCurrency(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as ShopCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white font-medium"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Date (YYYY-MM-DD)</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Payment Method</label>
                <input
                  type="text"
                  value={editPaymentMethod}
                  placeholder="e.g. Visa, Cash, Apple Pay"
                  onChange={(e) => setEditPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditingMetadata(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveHeaderEdit}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 hover:bg-neutral-800 cursor-pointer"
              >
                Save Details
              </button>
            </div>
          </div>
        )}

        {/* Avoidable Expenses Summary Box */}
        {totalAvoidable > 0 && (
          <div id="avoidable-callout-box" className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Avoidable / Discretionary Expenses Detected</span>
              </div>
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 self-start sm:self-auto">
                {currency}{totalAvoidable.toFixed(2)} ({avoidablePercent}% of receipt)
              </span>
            </div>

            {data.avoidableSummary?.advice && (
              <p className="text-xs sm:text-sm text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                {data.avoidableSummary.advice}
              </p>
            )}

            <div className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
              💡 Tip: Click <strong>"+ Add to Leisure"</strong> to fund discretionary items from your allowance pool, or tag <strong>"✨ One-Time"</strong> for non-recurring lifetime investments.
            </div>
          </div>
        )}

        {/* Products & Items Table */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white uppercase tracking-wider">
                Scanned Products ({data.items.length})
              </h3>
              <span className="text-[11px] text-neutral-500 font-medium">
                • 1-Click toggles for One-Time & Leisure
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsAddingItem(!isAddingItem)}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white self-start sm:self-auto cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{isAddingItem ? 'Cancel Item' : '+ Add Missing Item'}</span>
            </button>
          </div>

          {/* Add Missing Item Inline Form */}
          {isAddingItem && (
            <div className="p-4 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 space-y-3">
              <h4 className="text-xs font-bold text-neutral-950 dark:text-white uppercase tracking-wider">
                Add Missing Product
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-0.5">Product Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Cast Iron Cocotte / Premium Blender"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-0.5">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={newItemQty}
                    onChange={(e) => setNewItemQty(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-0.5">Total Price ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer select-none p-2 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40">
                  <input
                    type="checkbox"
                    checked={newItemAvoidable}
                    onChange={(e) => setNewItemAvoidable(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <span className="font-bold text-amber-800 dark:text-amber-300">Flag as Discretionary / Avoidable</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none p-2 rounded-lg bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-800/40">
                  <input
                    type="checkbox"
                    checked={newItemOneTime}
                    onChange={(e) => setNewItemOneTime(e.target.checked)}
                    className="rounded text-purple-600"
                  />
                  <span className="font-bold text-purple-800 dark:text-purple-300">✨ One-Time Lifetime Purchase (Exclude next month)</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setIsAddingItem(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-500 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddNewItem}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 cursor-pointer"
                >
                  Add Product
                </button>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-xl">
            <table id="receipt-products-table" className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-xs font-bold text-neutral-600 dark:text-neutral-300 uppercase">
                  <th className="py-3 px-3">#</th>
                  <th className="py-3 px-3">Product Name</th>
                  <th className="py-3 px-3 text-center">Qty</th>
                  <th className="py-3 px-3 text-right">Unit Price</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-3 text-center">One-Time / Recurring</th>
                  <th className="py-3 px-3 text-center">Necessity</th>
                  <th className="py-3 px-3 text-right">Leisure Allocation</th>
                  <th className="py-3 px-2 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {data.items.map((item, idx) => {
                  const isEditingThis = editingItemId === item.id;

                  if (isEditingThis) {
                    return (
                      <tr key={item.id} className="bg-amber-50/50 dark:bg-amber-950/30">
                        <td className="p-3 text-xs font-medium">{idx + 1}</td>
                        <td className="p-3" colSpan={8}>
                          <div className="space-y-2 text-xs">
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                              <div className="sm:col-span-2">
                                <label className="block font-bold mb-0.5">Item Name</label>
                                <input
                                  type="text"
                                  value={itemFormName}
                                  onChange={(e) => setItemFormName(e.target.value)}
                                  className="w-full px-2.5 py-1 rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
                                />
                              </div>
                              <div>
                                <label className="block font-bold mb-0.5">Qty</label>
                                <input
                                  type="number"
                                  min="1"
                                  value={itemFormQty}
                                  onChange={(e) => setItemFormQty(parseInt(e.target.value) || 1)}
                                  className="w-full px-2.5 py-1 rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
                                />
                              </div>
                              <div>
                                <label className="block font-bold mb-0.5">Total ({currency})</label>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={itemFormPrice}
                                  onChange={(e) => setItemFormPrice(parseFloat(e.target.value) || 0)}
                                  className="w-full px-2.5 py-1 rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                              <label className="flex items-center gap-2 cursor-pointer p-2 rounded bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800">
                                <input
                                  type="checkbox"
                                  checked={itemFormOneTime}
                                  onChange={(e) => setItemFormOneTime(e.target.checked)}
                                />
                                <span className="font-bold text-purple-700 dark:text-purple-300">✨ One-Time Lifetime Purchase (Exclude next month)</span>
                              </label>

                              <label className="flex items-center gap-2 cursor-pointer p-2 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                                <input
                                  type="checkbox"
                                  checked={itemFormAvoidable}
                                  onChange={(e) => setItemFormAvoidable(e.target.checked)}
                                />
                                <span className="font-bold text-amber-700 dark:text-amber-300">Flag as Discretionary / Avoidable spend</span>
                              </label>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setEditingItemId(null)}
                                className="px-2.5 py-1 rounded text-neutral-500 font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveItemEdit(item.id)}
                                className="px-3 py-1 rounded bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-bold cursor-pointer"
                              >
                                Save Item
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={item.id || idx}
                      className={`transition-colors ${
                        item.isOneTimePurchase
                          ? 'bg-purple-50/40 dark:bg-purple-950/20 hover:bg-purple-50/70 dark:hover:bg-purple-950/35'
                          : item.isAvoidable
                          ? 'bg-amber-50/30 dark:bg-amber-950/15 hover:bg-amber-50/60 dark:hover:bg-amber-950/30'
                          : 'hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40'
                      }`}
                    >
                      <td className="py-3 px-3 text-xs font-medium text-neutral-500 dark:text-neutral-400">{idx + 1}</td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-neutral-950 dark:text-white flex items-center gap-2">
                          <span>{item.name}</span>
                          {item.isOneTimePurchase && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-purple-600 text-white shadow-2xs inline-flex items-center gap-1">
                              <Sparkles className="w-2.5 h-2.5" />
                              One-Time
                            </span>
                          )}
                        </div>
                        {item.isOneTimePurchase && (
                          <div className="text-[11px] text-purple-700 dark:text-purple-400 mt-0.5 flex items-center gap-1 font-medium">
                            <span>✨ Once-in-a-lifetime purchase — safely excluded from next month's recurring baseline</span>
                          </div>
                        )}
                        {item.isAvoidable && item.avoidableReason && !item.isOneTimePurchase && (
                          <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5 flex items-center gap-1 font-medium">
                            <span>💡 {item.avoidableReason}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center font-medium text-neutral-700 dark:text-neutral-300 text-xs">
                        {item.quantity || 1}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-neutral-600 dark:text-neutral-400 text-xs">
                        {currency}{item.unitPrice ? item.unitPrice.toFixed(2) : (item.totalPrice / (item.quantity || 1)).toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-neutral-950 dark:text-white text-xs sm:text-sm">
                        {currency}{item.totalPrice.toFixed(2)}
                      </td>

                      {/* 1-Click One-Time Purchase Toggle Button */}
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleOneTimePurchase(item.id)}
                          className={`text-xs font-bold px-2.5 py-1.5 rounded-xl transition-all inline-flex items-center gap-1.5 shadow-2xs cursor-pointer ${
                            item.isOneTimePurchase
                              ? 'bg-purple-600 text-white hover:bg-purple-700 dark:bg-purple-500 scale-105'
                              : 'bg-neutral-100 hover:bg-purple-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
                          }`}
                          title="Click to toggle One-Time / Lifetime purchase (excluded from next month's recurring budget)"
                        >
                          <Sparkles className={`w-3.5 h-3.5 ${item.isOneTimePurchase ? 'text-white' : 'text-purple-500'}`} />
                          <span>{item.isOneTimePurchase ? '✓ One-Time' : '+ One-Time'}</span>
                        </button>
                      </td>
                      
                      {/* Classification Badge & Toggle */}
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleAvoidable(item.id)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-all inline-flex items-center gap-1 cursor-pointer ${
                            item.isAvoidable
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-200'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                          }`}
                          title="Click to toggle Essential vs Avoidable classification"
                        >
                          {item.isAvoidable ? (
                            <>
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              <span>Avoidable</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              <span>Essential</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Leisure Fund Action */}
                      <td className="py-3 px-3 text-right">
                        {item.isAvoidable ? (
                          <button
                            type="button"
                            onClick={() => toggleLeisureAllocation(item.id)}
                            className={`text-xs font-bold px-2.5 py-1 rounded-lg transition-all inline-flex items-center gap-1.5 shadow-2xs cursor-pointer ${
                              item.isAllocatedToLeisure
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500'
                                : 'bg-neutral-100 hover:bg-amber-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
                            }`}
                            title={item.isAllocatedToLeisure ? 'Funded from Leisure Fund' : 'Click to fund this item using Leisure Allowance'}
                          >
                            <Palmtree className="w-3.5 h-3.5" />
                            <span>{item.isAllocatedToLeisure ? '✓ Leisure Funded' : '+ Add to Leisure'}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-neutral-400 italic">Unavoidable</span>
                        )}
                      </td>

                      {/* Edit & Delete Action icons */}
                      <td className="py-3 px-2 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditItem(item)}
                            className="p-1 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
                            title="Edit product details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            className="p-1 rounded text-neutral-400 hover:text-rose-600 cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

        {/* Footer Subtotal & Totals Breakdown */}
        <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
          <div>
            <span>Receipt ID: <code className="font-mono text-neutral-700 dark:text-neutral-300">{data.id}</code></span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-right">
            {data.subtotal ? (
              <span>Subtotal: <strong className="text-neutral-900 dark:text-white">{currency}{data.subtotal.toFixed(2)}</strong></span>
            ) : null}
            <span>Total Items: <strong className="text-neutral-900 dark:text-white">{data.items.reduce((s, i) => s + (i.quantity || 1), 0)}</strong></span>
            {thisReceiptOneTimeTotal > 0 && (
              <span>One-Time Purchases: <strong className="text-purple-600 dark:text-purple-400">{currency}{thisReceiptOneTimeTotal.toFixed(2)}</strong></span>
            )}
            <span>Total Avoidable: <strong className="text-amber-600 dark:text-amber-400">{currency}{totalAvoidable.toFixed(2)}</strong></span>
          </div>
        </div>

      </div>
    </div>
  );
};
