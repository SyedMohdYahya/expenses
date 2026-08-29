import React from 'react';
import { Palmtree, AlertTriangle, ShieldCheck, DollarSign } from 'lucide-react';

interface LeisureFundSliderProps {
  leisureLimit: number;
  onLimitChange: (limit: number) => void;
  allocatedSpend: number;
  currency?: string;
}

export const LeisureFundSlider: React.FC<LeisureFundSliderProps> = ({
  leisureLimit,
  onLimitChange,
  allocatedSpend,
  currency = '$',
}) => {
  const remaining = Math.max(0, leisureLimit - allocatedSpend);
  const overspend = Math.max(0, allocatedSpend - leisureLimit);
  const isExhausted = allocatedSpend >= leisureLimit && leisureLimit > 0;
  const percentUsed = leisureLimit > 0 ? Math.min(100, (allocatedSpend / leisureLimit) * 100) : (allocatedSpend > 0 ? 100 : 0);

  const presets = [25, 50, 100, 150, 250, 500];

  return (
    <div id="leisure-fund-slider-card" className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs space-y-4">
      {/* Header & Status Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 flex items-center justify-center">
              <Palmtree className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-neutral-950 dark:text-white flex items-center gap-2">
              <span>Leisure Fund Allowance</span>
            </h3>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Set your custom discretionary spending pool. Add specific avoidable items to this fund until exhausted.
          </p>
        </div>

        {/* Status Pill */}
        <div>
          {isExhausted ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Fund Exhausted ({currency}{overspend.toFixed(2)} Over)</span>
            </span>
          ) : leisureLimit === 0 ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-xs font-bold">
              <span>$0.00 Limit (Strict Zero)</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{currency}{remaining.toFixed(2)} Available</span>
            </span>
          )}
        </div>
      </div>

      {/* Numeric Stats */}
      <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700/80">
        <div>
          <span className="text-[10px] font-bold uppercase text-neutral-500">Fund Limit</span>
          <p className="text-base sm:text-lg font-black font-mono text-neutral-950 dark:text-white">
            {currency}{leisureLimit.toFixed(2)}
          </p>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">Allocated Spend</span>
          <p className="text-base sm:text-lg font-black font-mono text-amber-600 dark:text-amber-400">
            {currency}{allocatedSpend.toFixed(2)}
          </p>
        </div>
        <div>
          <span className={`text-[10px] font-bold uppercase ${isExhausted ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {isExhausted ? 'Deficit' : 'Remaining Pool'}
          </span>
          <p className={`text-base sm:text-lg font-black font-mono ${isExhausted ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {isExhausted ? `-${currency}${overspend.toFixed(2)}` : `${currency}{remaining.toFixed(2)}`}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500">
          <span>{Math.round(percentUsed)}% consumed</span>
          <span>{currency}{allocatedSpend.toFixed(2)} of {currency}{leisureLimit.toFixed(2)}</span>
        </div>
        <div className="h-3 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden flex">
          <div
            className={`h-full transition-all duration-300 ${
              isExhausted ? 'bg-rose-500' : percentUsed > 75 ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${percentUsed}%` }}
          />
        </div>
      </div>

      {/* Interactive Slider & Presets */}
      <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <label htmlFor="leisure-fund-range" className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
            Adjust Leisure Fund Limit Slider:
          </label>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-mono font-bold text-neutral-900 dark:text-white px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800">
              {currency}{leisureLimit}
            </span>
          </div>
        </div>

        <input
          id="leisure-fund-range"
          type="range"
          min="0"
          max="500"
          step="5"
          value={leisureLimit}
          onChange={(e) => onLimitChange(parseFloat(e.target.value) || 0)}
          className="w-full h-2 bg-neutral-200 dark:bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-neutral-900 dark:accent-white"
        />

        {/* Preset quick buttons */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] uppercase font-bold text-neutral-400 mr-1">Presets:</span>
          {presets.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => onLimitChange(val)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                leisureLimit === val
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 shadow-2xs'
                  : 'bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300'
              }`}
            >
              {currency}{val}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
