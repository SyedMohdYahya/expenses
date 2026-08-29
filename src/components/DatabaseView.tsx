import React, { useState, useMemo } from 'react';
import { ReceiptData, ShopCategory } from '../types';
import { 
  Search, 
  Trash2, 
  Download, 
  RotateCcw, 
  Calendar, 
  AlertTriangle,
  Filter,
  Palmtree,
  Edit3,
  Sparkles,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Clock,
  Layers,
  CheckCircle2
} from 'lucide-react';
import { 
  getAvailableMonths, 
  groupReceiptsByMonth, 
  formatMonthName, 
  getCurrentMonthKey, 
  getNextResetDate 
} from '../utils/monthUtils';

interface DatabaseViewProps {
  receipts: ReceiptData[];
  onSelectReceipt: (receipt: ReceiptData) => void;
  onDeleteReceipt: (id: string) => void;
  onResetSamples: () => void;
  onClearAll: () => void;
}

const CATEGORIES: Array<ShopCategory | 'All'> = [
  'All',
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

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  receipts,
  onSelectReceipt,
  onDeleteReceipt,
  onResetSamples,
  onClearAll,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ShopCategory | 'All'>('All');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [isGroupedByMonth, setIsGroupedByMonth] = useState<boolean>(true);
  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({});
  const [confirmClear, setConfirmClear] = useState(false);

  const currentMonthKey = getCurrentMonthKey();
  const resetInfo = getNextResetDate();
  const availableMonths = useMemo(() => getAvailableMonths(receipts), [receipts]);

  const toggleMonthCollapse = (monthKey: string) => {
    setCollapsedMonths((prev) => ({
      ...prev,
      [monthKey]: !prev[monthKey],
    }));
  };

  // Filter receipts based on search, category, and month
  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      const matchesCategory = selectedCategory === 'All' || r.shopCategory === selectedCategory;
      const matchesMonth = selectedMonth === 'all' || (r.date && r.date.startsWith(selectedMonth));
      
      const term = searchTerm.toLowerCase().trim();
      if (!term) return matchesCategory && matchesMonth;

      const matchesShop = r.shopName.toLowerCase().includes(term);
      const matchesCategoryName = (r.shopCategory || '').toLowerCase().includes(term);
      const matchesItems = r.items.some((it) => it.name.toLowerCase().includes(term));
      return matchesCategory && matchesMonth && (matchesShop || matchesCategoryName || matchesItems);
    });
  }, [receipts, searchTerm, selectedCategory, selectedMonth]);

  // Group filtered receipts by month
  const monthlyGroups = useMemo(() => {
    return groupReceiptsByMonth(filteredReceipts);
  }, [filteredReceipts]);

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(receipts, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `receipts-monthly-database-${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const currency = receipts[0]?.currency || '€';

  return (
    <div id="database-view-root" className="w-full max-w-5xl mx-auto space-y-6">
      
      {/* Monthly Cycle & Auto-Reset Header Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-neutral-900 text-white dark:bg-neutral-950 border border-neutral-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Auto-Resets 1st of Every Month
            </span>
            <span className="text-[11px] text-neutral-400 font-medium">
              Cycle: {resetInfo.currentCycleFormatted}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-black tracking-tight text-neutral-100">
            Receipt Archive Categorized by Month
          </h2>
          <p className="text-xs text-neutral-400">
            Spendings are partitioned per calendar month. Next cycle reset occurs on <strong className="text-emerald-300">{resetInfo.resetDateFormatted}</strong> ({resetInfo.daysRemaining} days remaining).
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          <button
            type="button"
            onClick={() => setIsGroupedByMonth(!isGroupedByMonth)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer border ${
              isGroupedByMonth 
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30' 
                : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {isGroupedByMonth ? 'Monthly Folders ON' : 'Flat List View'}
          </button>
        </div>
      </div>

      {/* Controls & Search & Month Filters */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4 shadow-xs">
        
        {/* Top search & database actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="input-db-search"
              type="text"
              placeholder="Search by shop (Lidl, Apple), item (MacBook, eggs), or tag..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition-all"
            />
          </div>

          {/* Database Actions */}
          <div className="flex items-center gap-2">
            <button
              id="btn-export-database"
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>

            <button
              id="btn-reset-sample-data"
              type="button"
              onClick={onResetSamples}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
              title="Reset sample receipts"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Samples
            </button>

            {confirmClear ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-2 rounded-xl text-xs text-neutral-500 hover:text-neutral-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                id="btn-clear-database"
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Month Selector Tabs */}
        <div className="space-y-1.5 pt-1 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-neutral-400 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Categorize by Month:
            </span>
            <span className="text-[11px] text-neutral-500 font-medium">
              {filteredReceipts.length} receipt{filteredReceipts.length === 1 ? '' : 's'} shown
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedMonth('all')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-bold text-xs transition-all cursor-pointer ${
                selectedMonth === 'all'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-xs'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              All Months ({receipts.length})
            </button>

            {availableMonths.map((mKey) => {
              const isCurrent = mKey === currentMonthKey;
              const count = receipts.filter((r) => r.date && r.date.startsWith(mKey)).length;
              return (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => setSelectedMonth(mKey)}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                    selectedMonth === mKey
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-xs'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <span>{formatMonthName(mKey)}</span>
                  <span className={`px-1.5 py-0.2 rounded text-[10px] ${
                    isCurrent 
                      ? selectedMonth === mKey ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'opacity-70'
                  }`}>
                    {isCurrent ? 'Current' : count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs pt-1 border-t border-neutral-100 dark:border-neutral-800">
          <span className="text-neutral-400 font-semibold uppercase text-[10px] tracking-wider shrink-0 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Category:
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap font-medium text-xs transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900 font-bold'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Receipts Display: Grouped by Month vs Flat List */}
      {filteredReceipts.length === 0 ? (
        <div className="p-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl text-center space-y-2">
          <FolderOpen className="w-8 h-8 text-neutral-300 dark:text-neutral-600 mx-auto" />
          <p className="text-sm font-bold text-neutral-900 dark:text-white">
            No receipts found for this selection
          </p>
          <p className="text-xs text-neutral-500">
            Try selecting "All Months" or reset the category and search filters.
          </p>
        </div>
      ) : isGroupedByMonth ? (
        <div className="space-y-6">
          {monthlyGroups.map((group) => {
            if (group.receipts.length === 0) return null;
            const isCollapsed = !!collapsedMonths[group.monthKey];

            return (
              <div
                key={group.monthKey}
                id={`monthly-group-${group.monthKey}`}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs transition-all"
              >
                {/* Month Category Header */}
                <div 
                  onClick={() => toggleMonthCollapse(group.monthKey)}
                  className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer border-b transition-colors select-none ${
                    group.isCurrentMonth
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/50 hover:bg-emerald-50/80'
                      : 'bg-neutral-50/70 dark:bg-neutral-850 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {isCollapsed ? (
                      <ChevronRight className="w-5 h-5 text-neutral-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-neutral-400 shrink-0" />
                    )}

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base sm:text-lg font-black text-neutral-950 dark:text-white tracking-tight">
                          {group.monthName}
                        </h3>
                        {group.isCurrentMonth ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white uppercase tracking-wider">
                            Active Cycle (Resets on 1st)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300">
                            Archived Month
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                        {group.receipts.length} receipt{group.receipts.length === 1 ? '' : 's'} recorded
                      </span>
                    </div>
                  </div>

                  {/* Monthly Summary Badges */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {group.totalOneTime > 0 && (
                      <span className="px-2.5 py-1 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-900 dark:text-purple-300 font-bold border border-purple-200 dark:border-purple-800">
                        <Sparkles className="w-3 h-3 inline mr-1" />
                        {currency}{group.totalOneTime.toFixed(2)} 1-Time
                      </span>
                    )}

                    {group.totalAvoidable > 0 && (
                      <span className="px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800">
                        <AlertTriangle className="w-3 h-3 inline mr-1" />
                        {currency}{group.totalAvoidable.toFixed(2)} Avoidable
                      </span>
                    )}

                    {group.totalLeisure > 0 && (
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800">
                        <Palmtree className="w-3 h-3 inline mr-1" />
                        {currency}{group.totalLeisure.toFixed(2)} Leisure
                      </span>
                    )}

                    <div className="px-3 py-1 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono font-black text-neutral-900 dark:text-white">
                      Total: {currency}{group.totalSpent.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Monthly Receipt Rows */}
                {!isCollapsed && (
                  <div className="p-4 sm:p-5 space-y-3">
                    {group.receipts.map((receipt) => renderReceiptCard(receipt, currency, onSelectReceipt, onDeleteReceipt))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Flat List of Receipts */
        <div className="space-y-3">
          {filteredReceipts.map((receipt) => renderReceiptCard(receipt, currency, onSelectReceipt, onDeleteReceipt))}
        </div>
      )}
    </div>
  );
};

function renderReceiptCard(
  receipt: ReceiptData,
  currency: string,
  onSelectReceipt: (r: ReceiptData) => void,
  onDeleteReceipt: (id: string) => void
) {
  const avoidableTotal = receipt.items
    .filter((i) => i.isAvoidable)
    .reduce((sum, i) => sum + i.totalPrice, 0);

  const leisureAllocatedTotal = receipt.items
    .filter((i) => i.isAllocatedToLeisure)
    .reduce((sum, i) => sum + i.totalPrice, 0);

  const oneTimeTotal = receipt.items
    .filter((i) => i.isOneTimePurchase)
    .reduce((sum, i) => sum + i.totalPrice, 0);

  return (
    <div
      key={receipt.id}
      id={`receipt-row-${receipt.id}`}
      className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all"
    >
      <div className="space-y-1.5 flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-extrabold text-neutral-950 dark:text-white truncate">
            {receipt.shopName}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
            {receipt.shopCategory}
          </span>
          
          {oneTimeTotal > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
              <Sparkles className="w-3 h-3" />
              {currency}{oneTimeTotal.toFixed(2)} One-Time Lifetime
            </span>
          )}

          {avoidableTotal > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-3 h-3" />
              {currency}{avoidableTotal.toFixed(2)} Avoidable
            </span>
          )}

          {leisureAllocatedTotal > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
              <Palmtree className="w-3 h-3" />
              {currency}{leisureAllocatedTotal.toFixed(2)} Leisure Funded
            </span>
          )}
        </div>

        {/* Items summary */}
        <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
          {receipt.items.map((i) => `${i.name}${i.isOneTimePurchase ? ' (1-Time)' : ''} (x${i.quantity || 1})`).join(' • ')}
        </p>

        <div className="flex items-center gap-3 text-[11px] text-neutral-400">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {receipt.date}
          </span>
          <span>• {receipt.items.length} items</span>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100 dark:border-neutral-800">
        <div className="text-left sm:text-right">
          <span className="text-xs text-neutral-400 block font-medium">Total Paid</span>
          <span className="text-lg font-black text-neutral-900 dark:text-white font-mono">
            {currency}{receipt.totalAmount.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            id={`btn-view-receipt-${receipt.id}`}
            type="button"
            onClick={() => onSelectReceipt(receipt)}
            className="px-3 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            title="View and edit receipt details"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>View / Edit</span>
          </button>

          <button
            id={`btn-delete-receipt-${receipt.id}`}
            type="button"
            onClick={() => onDeleteReceipt(receipt.id)}
            className="p-2 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            title="Delete receipt from database"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
