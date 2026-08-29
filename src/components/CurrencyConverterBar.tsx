import React, { useState } from 'react';
import { 
  DollarSign, 
  Euro, 
  Coins, 
  ChevronDown, 
  RefreshCw, 
  Sliders, 
  Check, 
  Info,
  Globe
} from 'lucide-react';
import { CurrencyConfig, SUPPORTED_CURRENCIES } from '../utils/currency';

interface CurrencyConverterBarProps {
  selectedCurrency: CurrencyConfig;
  onCurrencyChange: (currency: CurrencyConfig) => void;
}

export const CurrencyConverterBar: React.FC<CurrencyConverterBarProps> = ({
  selectedCurrency,
  onCurrencyChange,
}) => {
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customCode, setCustomCode] = useState('CAD');
  const [customSymbol, setCustomSymbol] = useState('$');
  const [customRate, setCustomRate] = useState('1.50');
  const [customName, setCustomName] = useState('Custom Currency');

  const handleApplyCustom = () => {
    const rate = parseFloat(customRate) || 1.0;
    const newConfig: CurrencyConfig = {
      code: customCode.trim().toUpperCase() || 'CUSTOM',
      symbol: customSymbol.trim() || '$',
      name: customName.trim() || 'Custom',
      rateToEur: rate,
      decimals: 2,
    };
    onCurrencyChange(newConfig);
    setShowCustomModal(false);
  };

  const isBaseEuro = selectedCurrency.code === 'EUR';

  return (
    <div id="currency-converter-bar" className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        
        {/* Left: Currency Status */}
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold">
            <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-900 dark:text-white">
                Display Currency
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                Base: Euro (€)
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {isBaseEuro 
                ? 'Showing standard Euro (€) figures across all dashboards.'
                : `Converted live to ${selectedCurrency.name} (${selectedCurrency.code} ${selectedCurrency.symbol}) at rate 1 EUR = ${selectedCurrency.rateToEur} ${selectedCurrency.code}`}
            </p>
          </div>
        </div>

        {/* Right: Quick Currency Selection Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SUPPORTED_CURRENCIES.map((curr) => {
            const isSelected = selectedCurrency.code === curr.code;
            return (
              <button
                key={curr.code}
                type="button"
                onClick={() => onCurrencyChange(curr)}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 shadow-xs scale-105'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
                title={`${curr.name} (1 EUR = ${curr.rateToEur} ${curr.code})`}
              >
                <span>{curr.symbol}</span>
                <span className="ml-1 text-[10px] opacity-80">{curr.code}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowCustomModal(!showCustomModal)}
            className="px-2.5 py-1 rounded-xl text-xs font-bold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 inline-flex items-center gap-1 cursor-pointer"
            title="Add or edit custom currency & exchange rate"
          >
            <Sliders className="w-3 h-3" />
            <span>Custom Rate</span>
          </button>
        </div>

      </div>

      {/* Custom Currency Config Dropdown */}
      {showCustomModal && (
        <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-neutral-900 dark:text-white">
              Configure Custom Currency & Exchange Rate against EUR (€)
            </span>
            <button
              type="button"
              onClick={() => setShowCustomModal(false)}
              className="text-neutral-400 hover:text-neutral-600 font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-neutral-600 dark:text-neutral-400 mb-0.5">
                Currency Code
              </label>
              <input
                type="text"
                value={customCode}
                placeholder="e.g. SEK, BRL, NZD"
                onChange={(e) => setCustomCode(e.target.value)}
                className="w-full px-2.5 py-1 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-neutral-600 dark:text-neutral-400 mb-0.5">
                Symbol
              </label>
              <input
                type="text"
                value={customSymbol}
                placeholder="e.g. kr, R$, $"
                onChange={(e) => setCustomSymbol(e.target.value)}
                className="w-full px-2.5 py-1 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-neutral-600 dark:text-neutral-400 mb-0.5">
                Rate (1 EUR = X)
              </label>
              <input
                type="number"
                step="0.01"
                value={customRate}
                placeholder="1.0"
                onChange={(e) => setCustomRate(e.target.value)}
                className="w-full px-2.5 py-1 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-neutral-600 dark:text-neutral-400 mb-0.5">
                Full Name
              </label>
              <input
                type="text"
                value={customName}
                placeholder="e.g. Swedish Krona"
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full px-2.5 py-1 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-neutral-500">
              1.00 € will convert to {(parseFloat(customRate) || 1).toFixed(2)} {customSymbol}
            </span>
            <button
              type="button"
              onClick={handleApplyCustom}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 hover:bg-neutral-800 cursor-pointer"
            >
              Apply Custom Currency
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
