import React from 'react';
import { 
  Sparkles, 
  AlertTriangle, 
  ShieldCheck, 
  TrendingDown, 
  Palmtree, 
  Laptop, 
  Coffee, 
  Calendar, 
  HelpCircle,
  ArrowRight,
  Info,
  CheckCircle2,
  Utensils
} from 'lucide-react';
import { SpendingTrends, ReceiptData } from '../types';
import { CurrencyConfig, formatCurrencyValue } from '../utils/currency';

interface MonthlyExpenseDiagnosisProps {
  trends: SpendingTrends;
  receipts: ReceiptData[];
  currency: CurrencyConfig;
  monthLabel?: string;
  isCurrentMonth?: boolean;
}

export type DiagnosisType = 
  | 'JUSTIFIED_ONE_TIME'
  | 'UNNECESSARILY_HIGH_OUTINGS'
  | 'JUSTIFIED_LEISURE_CONTROLLED'
  | 'BALANCED_HEALTHY'
  | 'UNFUNDED_LEAKS_OVERSPEND';

export const MonthlyExpenseDiagnosis: React.FC<MonthlyExpenseDiagnosisProps> = ({
  trends,
  receipts,
  currency,
  monthLabel,
  isCurrentMonth = true,
}) => {
  // Collect all items across all receipts
  const allItems = receipts.flatMap((r) => r.items.map((it) => ({ ...it, receiptShop: r.shopName, date: r.date })));
  
  // Find One-Time Purchase items
  const oneTimeItems = allItems.filter((i) => i.isOneTimePurchase);
  
  // Find Dining / Outing / Food Avoidable items
  const outingAndDiningItems = allItems.filter(
    (i) => i.isAvoidable && (
      i.categoryTag?.toLowerCase().includes('dining') ||
      i.categoryTag?.toLowerCase().includes('outing') ||
      i.categoryTag?.toLowerCase().includes('snack') ||
      i.categoryTag?.toLowerCase().includes('takeout') ||
      i.name.toLowerCase().includes('coffee') ||
      i.name.toLowerCase().includes('restaurant') ||
      i.name.toLowerCase().includes('burger') ||
      i.name.toLowerCase().includes('pizza') ||
      i.name.toLowerCase().includes('bar')
    )
  );

  const totalOneTimeSpend = trends.totalOneTimeSpent;
  const totalAvoidableSpend = trends.totalAvoidableSpent;
  const recurringBaseline = trends.recurringMonthlyProjectedSpent;
  const avoidablePct = trends.avoidablePercentage;

  const cyclePrefix = monthLabel ? `${monthLabel.toUpperCase()}’S` : 'THIS MONTH’S';

  // Determine the primary Diagnosis Reason
  let diagnosisType: DiagnosisType = 'BALANCED_HEALTHY';
  let badgeTitle = '';
  let headline = '';
  let rationale = '';
  let recommendation = '';
  let bannerTheme = 'emerald';

  if (totalOneTimeSpend > 0 && (totalOneTimeSpend >= 100 || totalOneTimeSpend / Math.max(1, trends.totalSpent) >= 0.25)) {
    // Condition 1: High One-Time purchases (e.g. Laptop, durable goods)
    diagnosisType = 'JUSTIFIED_ONE_TIME';
    badgeTitle = 'JUSTIFIED EXPENSES: ONE-TIME PURCHASES';
    headline = `${cyclePrefix} EXPENSES ARE FULLY JUSTIFIED DUE TO ONE-TIME PURCHASES`;
    
    const oneTimeNames = oneTimeItems.map((i) => i.name).slice(0, 3).join(', ');
    rationale = `Your spending for ${monthLabel || 'this period'} reached ${formatCurrencyValue(trends.totalSpent, currency)}, but ${formatCurrencyValue(totalOneTimeSpend, currency)} was dedicated to non-recurring lifetime investments (${oneTimeNames}${oneTimeItems.length > 3 ? '...' : ''}). Your true recurring monthly baseline is only ${formatCurrencyValue(recurringBaseline, currency)}.`;
    recommendation = isCurrentMonth 
      ? `🛡️ Peace of mind: Since these one-time investments will not repeat next month, your projected next month expenditure will drop back to ${formatCurrencyValue(recurringBaseline, currency)}.`
      : `🛡️ Historical record: In ${monthLabel || 'this month'}, non-recurring investments represented ${Math.round((totalOneTimeSpend / Math.max(1, trends.totalSpent)) * 100)}% of expenses.`;
    bannerTheme = 'purple';
  } else if (avoidablePct >= 30 || trends.totalUnallocatedAvoidable > 80 || outingAndDiningItems.length >= 3) {
    // Condition 2: Unnecessarily high because of outings / discretionary leaks
    diagnosisType = 'UNNECESSARILY_HIGH_OUTINGS';
    badgeTitle = 'UNNECESSARILY HIGH: OUTINGS & DISCRETIONARY LEAKS';
    headline = `${cyclePrefix} EXPENSES WERE UNNECESSARILY HIGH DUE TO FREQUENT OUTINGS & LEAKS`;
    
    rationale = `${avoidablePct}% of ${monthLabel || 'this month’s'} budget (${formatCurrencyValue(totalAvoidableSpend, currency)}) went toward avoidable discretionary expenses, with repeated spending on dining, outings, convenience markups, and impulsive extras.`;
    recommendation = `💡 Actionable Fix: Cap spontaneous outings and dining to a set weekly quota, or allocate them to your Leisure Fund allowance to keep recurring cash flow secure.`;
    bannerTheme = 'amber';
  } else if (trends.totalAllocatedLeisure > 0 && trends.leisureRemaining >= 0) {
    // Condition 3: Justified & Controlled Leisure
    diagnosisType = 'JUSTIFIED_LEISURE_CONTROLLED';
    badgeTitle = 'JUSTIFIED: CONTROLLED LEISURE ALLOWANCE';
    headline = `${cyclePrefix} EXPENSES ARE JUSTIFIED & WELL-MANAGED UNDER YOUR LEISURE FUND`;
    rationale = `All discretionary leisure spending (${formatCurrencyValue(trends.totalAllocatedLeisure, currency)}) was successfully funded within your ${formatCurrencyValue(trends.leisureLimit, currency)} monthly Leisure Fund allowance, leaving ${formatCurrencyValue(trends.leisureRemaining, currency)} in remaining allowance.`;
    recommendation = `✨ Excellent financial discipline: You balanced guilt-free enjoyment with disciplined budget limits.`;
    bannerTheme = 'emerald';
  } else if (trends.leisureOverspend > 0) {
    // Condition 4: Leisure Fund Overspend
    diagnosisType = 'UNFUNDED_LEAKS_OVERSPEND';
    badgeTitle = 'OVERSPENT: LEISURE ALLOWANCE EXCEEDED';
    headline = `${cyclePrefix} EXPENSES EXCEEDED YOUR LEISURE ALLOWANCE`;
    rationale = `You overspent your monthly Leisure Fund by ${formatCurrencyValue(trends.leisureOverspend, currency)}. Unallocated avoidable leaks totaled ${formatCurrencyValue(trends.totalUnallocatedAvoidable, currency)}.`;
    recommendation = `⚠️ Recalibrate: Either increase your Leisure Fund ceiling or pause discretionary purchases for the remainder of the cycle.`;
    bannerTheme = 'rose';
  } else {
    // Condition 5: Balanced & Healthy
    diagnosisType = 'BALANCED_HEALTHY';
    badgeTitle = 'HEALTHY & BALANCED: ESSENTIAL BASELINE';
    headline = `${cyclePrefix} EXPENSES ARE BALANCED AND WITHIN HEALTHY RECURRING LIMITS`;
    rationale = `Spending in ${monthLabel || 'this period'} consists primarily of unavoidable essentials and groceries (${formatCurrencyValue(trends.totalSpent - trends.totalAvoidableSpent, currency)}), with minimal avoidable leaks (${avoidablePct}% of budget).`;
    recommendation = `👍 Consistent financial health: Your recurring cash flow is stable and predictable.`;
    bannerTheme = 'neutral';
  }

  return (
    <div 
      id="monthly-expense-diagnosis-card"
      className={`rounded-2xl border p-5 sm:p-6 space-y-4 shadow-xs transition-all ${
        bannerTheme === 'purple'
          ? 'bg-purple-50/80 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800/80 text-purple-950 dark:text-purple-100'
          : bannerTheme === 'amber'
          ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/80 text-amber-950 dark:text-amber-100'
          : bannerTheme === 'rose'
          ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/80 text-rose-950 dark:text-rose-100'
          : bannerTheme === 'emerald'
          ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-100'
          : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100'
      }`}
    >
      {/* Header Badge & Reason Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b pb-3 border-current/10">
        <div className="flex items-center gap-2">
          {bannerTheme === 'purple' ? (
            <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0" />
          ) : bannerTheme === 'amber' ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          ) : bannerTheme === 'rose' ? (
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}

          <div>
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/10 dark:bg-white/10 block w-fit mb-0.5">
              {badgeTitle}
            </span>
            <h3 className="text-base sm:text-lg font-black tracking-tight leading-snug">
              {headline}
            </h3>
          </div>
        </div>

        {/* Total Spend Pill in Active Converted Currency */}
        <div className="sm:text-right shrink-0 bg-white/70 dark:bg-neutral-900/70 px-3.5 py-1.5 rounded-xl border border-current/15">
          <span className="text-[10px] uppercase font-bold text-neutral-500 dark:text-neutral-400 block">Total Spend</span>
          <span className="text-lg font-black font-mono">
            {formatCurrencyValue(trends.totalSpent, currency)}
          </span>
        </div>
      </div>

      {/* Rationale explanation */}
      <div className="space-y-2 text-xs sm:text-sm leading-relaxed opacity-90">
        <p className="font-medium">{rationale}</p>
        <p className="font-bold text-xs flex items-start gap-1.5 pt-0.5">
          <span>{recommendation}</span>
        </p>
      </div>

      {/* 3-Pillar Breakdown Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
        
        {/* Pillar 1: Recurring Baseline */}
        <div className="p-3 rounded-xl bg-white/60 dark:bg-neutral-900/60 border border-current/10 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider block opacity-70">
            1. True Recurring Baseline
          </span>
          <div className="text-base font-black font-mono">
            {formatCurrencyValue(recurringBaseline, currency)}
          </div>
          <span className="text-[11px] opacity-75 block">
            Essentials & predictable expenses
          </span>
        </div>

        {/* Pillar 2: One-Time Purchases */}
        <div className={`p-3 rounded-xl border space-y-1 ${
          totalOneTimeSpend > 0 
            ? 'bg-purple-100/70 dark:bg-purple-900/40 border-purple-300 dark:border-purple-700' 
            : 'bg-white/60 dark:bg-neutral-900/60 border-current/10'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider block opacity-70">
              2. One-Time Purchases
            </span>
            {totalOneTimeSpend > 0 && (
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-600 text-white">
                Excluded Next Month
              </span>
            )}
          </div>
          <div className="text-base font-black font-mono text-purple-700 dark:text-purple-300">
            {formatCurrencyValue(totalOneTimeSpend, currency)}
          </div>
          <span className="text-[11px] opacity-75 block truncate">
            {oneTimeItems.length > 0 ? oneTimeItems.map(i => i.name).join(', ') : 'No lifetime investments'}
          </span>
        </div>

        {/* Pillar 3: Avoidable & Outings */}
        <div className={`p-3 rounded-xl border space-y-1 ${
          totalAvoidableSpend > 0 
            ? 'bg-amber-100/70 dark:bg-amber-900/40 border-amber-300 dark:border-amber-700' 
            : 'bg-white/60 dark:bg-neutral-900/60 border-current/10'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider block opacity-70">
              3. Avoidable Leaks / Outings
            </span>
            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-600 text-white">
              {avoidablePct}% of spend
            </span>
          </div>
          <div className="text-base font-black font-mono text-amber-700 dark:text-amber-300">
            {formatCurrencyValue(totalAvoidableSpend, currency)}
          </div>
          <span className="text-[11px] opacity-75 block">
            {outingAndDiningItems.length > 0 ? `${outingAndDiningItems.length} outing/dining item(s)` : 'Discretionary extras'}
          </span>
        </div>

      </div>

    </div>
  );
};
