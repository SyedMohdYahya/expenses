import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Sparkles, 
  DollarSign, 
  ShoppingBag, 
  Receipt, 
  Layers, 
  PieChart, 
  Lightbulb, 
  ArrowRight,
  ShieldAlert,
  Calendar,
  CheckCircle,
  RefreshCw,
  Palmtree,
  ShieldCheck,
  Ban,
  Clock,
  Compass,
  Laptop,
  CheckCircle2
} from 'lucide-react';
import { SpendingTrends, ReceiptData } from '../types';
import { LeisureFundSlider } from './LeisureFundSlider';
import { MonthlyExpenseDiagnosis } from './MonthlyExpenseDiagnosis';
import { CurrencyConverterBar } from './CurrencyConverterBar';
import { CurrencyConfig, SUPPORTED_CURRENCIES, formatCurrencyValue } from '../utils/currency';
import { 
  getCurrentMonthKey, 
  getAvailableMonths, 
  formatMonthName, 
  getNextResetDate 
} from '../utils/monthUtils';
import { computeTrends } from '../services/db';

interface TrendsDashboardProps {
  trends: SpendingTrends;
  receipts: ReceiptData[];
  onSelectReceipt: (receipt: ReceiptData) => void;
  leisureLimit: number;
  onLeisureLimitChange: (limit: number) => void;
}

export const TrendsDashboard: React.FC<TrendsDashboardProps> = ({
  trends: globalTrends,
  receipts,
  onSelectReceipt,
  leisureLimit,
  onLeisureLimitChange,
}) => {
  const currentMonthKey = getCurrentMonthKey();
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(currentMonthKey);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyConfig>(SUPPORTED_CURRENCIES[0]); // Base EUR (€)
  const [isAnalyzingDeep, setIsAnalyzingDeep] = useState(false);
  const [deepAiInsights, setDeepAiInsights] = useState<{
    overallVerdict: string;
    monthlyJustificationReason: string;
    estimatedMonthlyAvoidableSavings: number;
    insights: Array<{
      title: string;
      category: string;
      description: string;
      frequency: string;
      totalPotentialSavings: number;
      actionableTip: string;
    }>;
    smartBudgetRecommendations: string[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetInfo = getNextResetDate();
  const availableMonths = useMemo(() => getAvailableMonths(receipts), [receipts]);

  // Compute active trends for the selected month or all time
  const activeTrends = useMemo(() => {
    if (selectedMonthKey === 'all') {
      return computeTrends(receipts, leisureLimit, 'all');
    }
    return computeTrends(receipts, leisureLimit, selectedMonthKey);
  }, [receipts, leisureLimit, selectedMonthKey]);

  // Active receipts matching selected month
  const activeReceipts = useMemo(() => {
    if (selectedMonthKey === 'all') return receipts;
    return receipts.filter((r) => r.date && r.date.startsWith(selectedMonthKey));
  }, [receipts, selectedMonthKey]);

  const runDeepAIAnalysis = async () => {
    if (activeReceipts.length === 0) return;
    setIsAnalyzingDeep(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/analyze-trends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receipts: activeReceipts }),
      });
      if (!res.ok) {
        throw new Error('Failed to compute deep trends');
      }
      const data = await res.json();
      setDeepAiInsights(data);
    } catch (err: any) {
      console.error('Deep AI error:', err);
      setErrorMsg(err.message || 'Failed to run deep AI analysis');
    } finally {
      setIsAnalyzingDeep(false);
    }
  };

  const unavoidableSpent = Math.max(0, activeTrends.totalSpent - activeTrends.totalAvoidableSpent);
  const isViewingCurrentMonth = selectedMonthKey === currentMonthKey;
  const monthTitle = formatMonthName(selectedMonthKey);

  return (
    <div id="trends-dashboard-view" className="w-full max-w-5xl mx-auto space-y-6 sm:space-y-8">
      
      {/* Monthly Cycle & Auto-Reset Header Banner */}
      <div className="p-5 rounded-2xl bg-neutral-900 text-white dark:bg-neutral-950 border border-neutral-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Auto-Resets on 1st of Every Month
              </span>
              <span className="text-xs text-neutral-400 font-semibold">
                Current Cycle: {resetInfo.currentCycleFormatted}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Spending Trends & Financial Health ({monthTitle})
            </h2>
          </div>

          <div className="text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-300 self-start sm:self-center">
            Next Reset: <span className="text-emerald-300">{resetInfo.resetDateFormatted}</span> ({resetInfo.daysRemaining}d)
          </div>
        </div>

        {/* Month Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-neutral-800">
          <span className="text-[10px] font-black uppercase tracking-wider text-neutral-400 shrink-0 mr-1 flex items-center gap-1">
            <Calendar className="w-3 h-3" /> Select Period:
          </span>

          <button
            type="button"
            onClick={() => setSelectedMonthKey(currentMonthKey)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              selectedMonthKey === currentMonthKey
                ? 'bg-emerald-500 text-neutral-950 shadow-xs'
                : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
            }`}
          >
            <span>Current Month ({formatMonthName(currentMonthKey)})</span>
            <span className="text-[9px] px-1 py-0.2 rounded bg-neutral-950/20 font-black">ACTIVE</span>
          </button>

          {availableMonths
            .filter((m) => m !== currentMonthKey)
            .map((mKey) => (
              <button
                key={mKey}
                type="button"
                onClick={() => setSelectedMonthKey(mKey)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedMonthKey === mKey
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
                }`}
              >
                {formatMonthName(mKey)}
              </button>
            ))}

          <button
            type="button"
            onClick={() => setSelectedMonthKey('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedMonthKey === 'all'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
            }`}
          >
            All-Time Overview
          </button>
        </div>
      </div>

      {/* Currency Converter Bar */}
      <CurrencyConverterBar
        selectedCurrency={selectedCurrency}
        onCurrencyChange={setSelectedCurrency}
      />

      {/* Monthly Financial Health Justification & Executive Reason Engine */}
      <MonthlyExpenseDiagnosis
        trends={activeTrends}
        receipts={activeReceipts}
        currency={selectedCurrency}
        monthLabel={monthTitle}
        isCurrentMonth={isViewingCurrentMonth}
      />

      {/* Leisure Fund Pool Manager in Trends */}
      <LeisureFundSlider
        leisureLimit={leisureLimit}
        onLimitChange={onLeisureLimitChange}
        allocatedSpend={activeTrends.totalAllocatedLeisure}
        currency={selectedCurrency.symbol}
      />

      {/* Primary KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1: Total Spending */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 rounded-2xl space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 text-xs font-semibold uppercase tracking-wider">
            <span>{monthTitle} Total</span>
            <DollarSign className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-neutral-950 dark:text-white font-mono">
            {formatCurrencyValue(activeTrends.totalSpent, selectedCurrency)}
          </div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Across {activeTrends.totalReceipts} receipt{activeTrends.totalReceipts === 1 ? '' : 's'} ({activeTrends.totalItems} items)
          </div>
        </div>

        {/* Metric 2: One-Time Lifetime Purchases */}
        <div className="bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/60 p-5 rounded-2xl space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-purple-900 dark:text-purple-300 text-xs font-semibold uppercase tracking-wider">
            <span>One-Time Purchases</span>
            <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-purple-950 dark:text-purple-100 font-mono">
            {formatCurrencyValue(activeTrends.totalOneTimeSpent, selectedCurrency)}
          </div>
          <div className="text-xs font-bold text-purple-800 dark:text-purple-300">
            Excluded from next month's recurring baseline
          </div>
        </div>

        {/* Metric 3: Avoidable / Discretionary Spend */}
        <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-5 rounded-2xl space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-amber-900 dark:text-amber-300 text-xs font-semibold uppercase tracking-wider">
            <span>Avoidable / Outings</span>
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-950 dark:text-amber-100 font-mono">
            {formatCurrencyValue(activeTrends.totalAvoidableSpent, selectedCurrency)}
          </div>
          <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
            {activeTrends.avoidablePercentage}% of {monthTitle.toLowerCase()} spend
          </div>
        </div>

        {/* Metric 4: True Recurring Baseline */}
        <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 p-5 rounded-2xl space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-emerald-900 dark:text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <span>Recurring Baseline</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-950 dark:text-emerald-100 font-mono">
            {formatCurrencyValue(activeTrends.recurringMonthlyProjectedSpent, selectedCurrency)}
          </div>
          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
            True recurring spend (Total − One-Time)
          </div>
        </div>

      </div>

      {/* Spending Breakdown: Unavoidable vs Leisure vs Unfunded Leaks */}
      <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-neutral-950 dark:text-white uppercase tracking-wider">
          {monthTitle} Budget Distribution Matrix
        </h3>
        
        {/* Multi-segment Bar */}
        <div className="h-4 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden flex">
          {activeTrends.totalSpent > 0 && (
            <>
              <div 
                style={{ width: `${(unavoidableSpent / activeTrends.totalSpent) * 100}%` }}
                className="bg-neutral-800 dark:bg-neutral-200 h-full"
                title={`Unavoidable Essentials: ${formatCurrencyValue(unavoidableSpent, selectedCurrency)}`}
              />
              <div 
                style={{ width: `${(activeTrends.totalAllocatedLeisure / activeTrends.totalSpent) * 100}%` }}
                className="bg-emerald-500 h-full"
                title={`Leisure Funded: ${formatCurrencyValue(activeTrends.totalAllocatedLeisure, selectedCurrency)}`}
              />
              <div 
                style={{ width: `${(activeTrends.totalUnallocatedAvoidable / activeTrends.totalSpent) * 100}%` }}
                className="bg-rose-500 h-full"
                title={`Unfunded Avoidable Leaks: ${formatCurrencyValue(activeTrends.totalUnallocatedAvoidable, selectedCurrency)}`}
              />
            </>
          )}
        </div>

        {/* Legend */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-neutral-800 dark:bg-neutral-200" />
            <div>
              <span className="font-bold text-neutral-900 dark:text-white">Unavoidable Essentials: </span>
              <span className="font-mono">{formatCurrencyValue(unavoidableSpent, selectedCurrency)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <div>
              <span className="font-bold text-emerald-700 dark:text-emerald-300">Leisure Allowance: </span>
              <span className="font-mono">{formatCurrencyValue(activeTrends.totalAllocatedLeisure, selectedCurrency)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-500" />
            <div>
              <span className="font-bold text-rose-700 dark:text-rose-300">Unfunded Avoidable Leaks: </span>
              <span className="font-mono">{formatCurrencyValue(activeTrends.totalUnallocatedAvoidable, selectedCurrency)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Avoidable Expenses Identification Engine */}
      <div id="avoidable-insights-section" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              Identified Avoidable Expenses & Outings ({monthTitle})
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Specific spending patterns and items flagged for immediate cost-cutting
            </p>
          </div>

          <button
            id="btn-deep-ai-analysis"
            type="button"
            onClick={runDeepAIAnalysis}
            disabled={isAnalyzingDeep}
            className="px-3.5 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            {isAnalyzingDeep ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {isAnalyzingDeep ? 'Synthesizing...' : `Audit ${monthTitle} with AI`}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 text-xs rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
            {errorMsg}
          </div>
        )}

        {/* AI Deep Analysis Response if run */}
        {deepAiInsights && (
          <div className="p-5 rounded-2xl bg-neutral-900 text-white dark:bg-neutral-950 border border-neutral-800 space-y-3.5">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-300">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>AI Spending Audit & Monthly Justification</span>
              </div>
              <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 font-mono">
                Est. Avoidable Leaks: {formatCurrencyValue(deepAiInsights.estimatedMonthlyAvoidableSavings, selectedCurrency)}
              </span>
            </div>

            {deepAiInsights.monthlyJustificationReason && (
              <div className="p-3 rounded-xl bg-neutral-800 border border-neutral-700 font-bold text-xs text-amber-300">
                📢 Executive Diagnosis: {deepAiInsights.monthlyJustificationReason}
              </div>
            )}

            <p className="text-sm text-neutral-200 leading-relaxed">
              {deepAiInsights.overallVerdict}
            </p>

            {deepAiInsights.smartBudgetRecommendations && deepAiInsights.smartBudgetRecommendations.length > 0 && (
              <div className="pt-2">
                <span className="text-xs font-bold uppercase text-neutral-400 block mb-1.5">Actionable Recommendations:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {deepAiInsights.smartBudgetRecommendations.map((rec, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-neutral-800/80 text-xs text-neutral-300 flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Insights list */}
        {activeTrends.insights.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-center text-xs text-neutral-500">
            No avoidable expense patterns detected for {monthTitle}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeTrends.insights.map((ins) => (
              <div
                key={ins.id}
                className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300">
                      {ins.frequency} Pattern
                    </span>
                    <h4 className="text-sm font-bold text-neutral-950 dark:text-white">
                      {ins.title}
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-neutral-400 block font-medium">Potential Savings</span>
                    <span className="text-base font-black text-amber-600 dark:text-amber-400 font-mono">
                      {formatCurrencyValue(ins.totalPotentialSavings, selectedCurrency)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {ins.description}
                </p>

                <div className="p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{ins.actionableTip}</span>
                </div>

                {/* Affected items toggle view */}
                <div className="pt-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
                  <span>{ins.affectedItems.length} affected purchase{ins.affectedItems.length === 1 ? '' : 's'}</span>
                  <div className="flex items-center gap-1 font-semibold text-neutral-600 dark:text-neutral-300">
                    {ins.affectedItems.slice(0, 2).map((item, idx) => (
                      <span key={idx} className="truncate max-w-[120px] bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">
                        {item.itemName}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Category Breakdown Table & Top Shops Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Category Breakdown */}
        <div className="lg:col-span-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-neutral-950 dark:text-white uppercase tracking-wider">
              {monthTitle} Category Distribution
            </h3>
            <span className="text-xs text-neutral-500">
              Sorted by spend
            </span>
          </div>

          <div className="space-y-3">
            {activeTrends.categoryStats.length === 0 ? (
              <p className="text-xs text-neutral-500 py-4 text-center">No category spending recorded for this period.</p>
            ) : (
              activeTrends.categoryStats.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-neutral-900 dark:text-white">{cat.category}</span>
                    <div className="flex items-center gap-3">
                      {cat.avoidableAmount > 0 && (
                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                          ({formatCurrencyValue(cat.avoidableAmount, selectedCurrency)} avoidable)
                        </span>
                      )}
                      <span className="font-bold text-neutral-900 dark:text-white font-mono">
                        {formatCurrencyValue(cat.totalSpent, selectedCurrency)} ({cat.percentage}%)
                      </span>
                    </div>
                  </div>

                  <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-neutral-900 dark:bg-white transition-all duration-300"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Merchants / Shops */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <h3 className="text-sm font-bold text-neutral-950 dark:text-white uppercase tracking-wider">
            {monthTitle} Top Merchants
          </h3>

          <div className="space-y-3">
            {activeTrends.topShops.length === 0 ? (
              <p className="text-xs text-neutral-500 py-4 text-center">No merchant data for this period.</p>
            ) : (
              activeTrends.topShops.map((shop, i) => (
                <div key={shop.name} className="flex items-center justify-between text-xs py-2 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px] flex items-center justify-center font-bold text-neutral-600 dark:text-neutral-300">
                      {i + 1}
                    </span>
                    <span className="font-bold text-neutral-900 dark:text-white truncate">
                      {shop.name}
                    </span>
                  </div>
                  <div className="text-right font-mono font-bold text-neutral-900 dark:text-white shrink-0 ml-2">
                    {formatCurrencyValue(shop.total, selectedCurrency)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
