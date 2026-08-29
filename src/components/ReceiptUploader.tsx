import React, { useState, useRef, useCallback } from 'react';
import { UploadCloud, Camera, Sparkles, RefreshCw, FileText, Cpu, CheckCircle2 } from 'lucide-react';
import { ReceiptData } from '../types';
import { extractTextFromImage } from '../services/ocrService';
import { optimizeReceiptImage } from '../utils/imageUtils';

interface ReceiptUploaderProps {
  onScanComplete: (receiptData: ReceiptData, imagePreview?: string) => void;
  isScanning: boolean;
  setIsScanning: (scanning: boolean) => void;
  onError: (error: string) => void;
}

// Preset samples for fast 1-click testing
const SAMPLE_PRESETS = [
  {
    name: 'Lidl Groceries',
    category: 'Groceries',
    desc: 'Eggs, milk, bananas & checkout snacks',
    svgColor: 'from-blue-600 to-yellow-500',
    mockData: {
      shopName: 'LIDL',
      shopCategory: 'Groceries' as const,
      date: new Date().toISOString().split('T')[0],
      currency: '$',
      totalAmount: 37.85,
      subtotal: 35.10,
      taxAmount: 2.75,
      paymentMethod: 'Contactless Visa',
      items: [
        { id: 'p1', name: 'eggs x12', quantity: 1, unitPrice: 3.49, totalPrice: 3.49, isAvoidable: false },
        { id: 'p2', name: 'Milk 1 str', quantity: 2, unitPrice: 2.19, totalPrice: 4.38, isAvoidable: false },
        { id: 'p3', name: 'Whole Grain Sliced Bread', quantity: 1, unitPrice: 2.29, totalPrice: 2.29, isAvoidable: false },
        { id: 'p4', name: 'Fresh Bananas 1.2kg', quantity: 1, unitPrice: 1.99, totalPrice: 1.99, isAvoidable: false },
        { id: 'p5', name: 'Kinder Bueno Chocolate 3-pack', quantity: 2, unitPrice: 3.99, totalPrice: 7.98, isAvoidable: true, avoidableReason: 'Checkout impulse candy with high retail markup', avoidableSavings: 7.98, categoryTag: 'Impulse Snack' },
        { id: 'p6', name: 'Energy Drink 500ml', quantity: 2, unitPrice: 3.49, totalPrice: 6.98, isAvoidable: true, avoidableReason: 'Convenience canned beverage, substitute with brewed coffee/water', avoidableSavings: 6.98, categoryTag: 'Convenience Drink' },
        { id: 'p7', name: 'Fresh Tomatoes 500g', quantity: 1, unitPrice: 2.75, totalPrice: 2.75, isAvoidable: false },
        { id: 'p8', name: 'Avocados x2', quantity: 1, unitPrice: 3.99, totalPrice: 3.99, isAvoidable: false },
      ],
      avoidableSummary: {
        totalAvoidable: 14.96,
        avoidableItemsCount: 2,
        advice: 'You spent 39.5% ($14.96) on impulse checkout chocolates and energy drinks on this Lidl trip.',
        keySuggestions: [
          'Stick strictly to your grocery checklist',
          'Keep home-brewed drinks in a thermos rather than buying $3.50 energy cans',
        ],
      },
    },
  },
  {
    name: 'Walmart Necessities',
    category: 'Necessities',
    desc: 'Household goods, chips & soda',
    svgColor: 'from-blue-700 to-sky-500',
    mockData: {
      shopName: 'WALMART',
      shopCategory: 'Necessities' as const,
      date: new Date().toISOString().split('T')[0],
      currency: '$',
      totalAmount: 52.40,
      subtotal: 48.90,
      taxAmount: 3.50,
      paymentMethod: 'Debit Card',
      items: [
        { id: 'w1', name: 'Laundry Detergent Pods 42ct', quantity: 1, unitPrice: 15.99, totalPrice: 15.99, isAvoidable: false },
        { id: 'w2', name: 'Paper Towels 8-pack', quantity: 1, unitPrice: 13.50, totalPrice: 13.50, isAvoidable: false },
        { id: 'w3', name: 'Potato Chips BBQ Family Pack', quantity: 2, unitPrice: 4.99, totalPrice: 9.98, isAvoidable: true, avoidableReason: 'Discretionary ultra-processed snack purchase', avoidableSavings: 9.98, categoryTag: 'Impulse Snack' },
        { id: 'w4', name: 'Sugar Soda 12-can pack', quantity: 1, unitPrice: 8.49, totalPrice: 8.49, isAvoidable: true, avoidableReason: 'Recurring sugary beverage expense', avoidableSavings: 8.49, categoryTag: 'Convenience Drink' },
        { id: 'w5', name: 'Hand Soap Refill 1L', quantity: 1, unitPrice: 4.44, totalPrice: 4.44, isAvoidable: false },
      ],
      avoidableSummary: {
        totalAvoidable: 18.47,
        avoidableItemsCount: 2,
        advice: 'Soda and party-sized chips added $18.47 in avoidable spending at Walmart.',
        keySuggestions: [
          'Eat a small meal before shopping to avoid snack cravings',
          'Buy soda alternatives in bulk or drink infused water',
        ],
      },
    },
  },
  {
    name: 'Gym Subscription',
    category: 'Subscriptions',
    desc: 'Monthly membership & locker rental',
    svgColor: 'from-amber-600 to-orange-500',
    mockData: {
      shopName: 'FITNESS FIRST',
      shopCategory: 'Subscriptions' as const,
      date: new Date().toISOString().split('T')[0],
      currency: '$',
      totalAmount: 49.99,
      paymentMethod: 'Auto-Debit',
      items: [
        { id: 'g1', name: 'gym subscription (Gold Tier)', quantity: 1, unitPrice: 39.99, totalPrice: 39.99, isAvoidable: false },
        { id: 'g2', name: 'Dedicated Locker Rental', quantity: 1, unitPrice: 10.00, totalPrice: 10.00, isAvoidable: true, avoidableReason: 'Optional locker add-on fee can be avoided by carrying a gym duffel', avoidableSavings: 10.00, categoryTag: 'Subscription Add-on' },
      ],
      avoidableSummary: {
        totalAvoidable: 10.00,
        avoidableItemsCount: 1,
        advice: 'Cancel the $10/month locker rental to save $120 each year without losing gym access.',
        keySuggestions: [
          'Bring a padlocked gym bag instead of renting a dedicated locker',
          'Check if an off-peak membership tier fits your routine for lower monthly rates',
        ],
      },
    },
  },
];

export const ReceiptUploader: React.FC<ReceiptUploaderProps> = ({
  onScanComplete,
  isScanning,
  setIsScanning,
  onError,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string>('');
  const [ocrProgress, setOcrProgress] = useState<number>(0);
  const [directTextInput, setDirectTextInput] = useState<string>('');
  const [showManualText, setShowManualText] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const processImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onError('Please upload a valid image file (PNG, JPG, WEBP, or JPEG).');
      return;
    }

    setIsScanning(true);
    setOcrProgress(0.2);
    setOcrStatus('Scanning receipt with Turbo OCR...');

    try {
      // Step 1: Ultra-fast downscale & compress image client-side (takes ~30ms)
      const { base64: optimizedBase64, mimeType } = await optimizeReceiptImage(file, 900, 0.75);
      setOcrProgress(0.6);
      setOcrStatus('Extracting products & detecting avoidable spend...');

      // Step 2: Instant server AI processing (~1 second)
      const response = await fetch('/api/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: optimizedBase64,
          mimeType: mimeType || 'image/jpeg',
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || `Server error: ${response.status}`);
      }

      setOcrProgress(1.0);
      const data = await response.json();
      onScanComplete(data, optimizedBase64);
    } catch (err: any) {
      console.error('Scan error:', err);
      onError(err.message || 'Failed to scan receipt. Please ensure the receipt is clear.');
    } finally {
      setIsScanning(false);
      setOcrStatus('');
      setOcrProgress(0);
    }
  };

  const handleManualTextSubmit = async () => {
    if (!directTextInput.trim()) {
      onError('Please paste or type receipt text to analyze.');
      return;
    }

    setIsScanning(true);
    setOcrStatus('AI structuring receipt text & detecting avoidable spend...');
    setOcrProgress(0.5);

    try {
      const response = await fetch('/api/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ocrText: directTextInput.trim(),
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || `Server error: ${response.status}`);
      }

      const data = await response.json();
      onScanComplete(data);
    } catch (err: any) {
      console.error('Text parsing error:', err);
      onError(err.message || 'Failed to parse receipt text.');
    } finally {
      setIsScanning(false);
      setOcrStatus('');
      setOcrProgress(0);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        processImageFile(e.dataTransfer.files[0]);
      }
    },
    []
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0]);
    }
  };

  // Allow pasting an image directly from clipboard
  React.useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files.length > 0) {
        const file = e.clipboardData.files[0];
        if (file.type.startsWith('image/')) {
          processImageFile(file);
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const loadPreset = (preset: (typeof SAMPLE_PRESETS)[0]) => {
    const generated = {
      ...preset.mockData,
      id: `rcpt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      createdAt: Date.now(),
    };
    onScanComplete(generated);
  };

  return (
    <div id="receipt-uploader-root" className="w-full max-w-3xl mx-auto space-y-6">
      
      {/* Primary Clean Dropzone */}
      <div
        id="dropzone-area"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !isScanning && fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all cursor-pointer select-none ${
          dragOver
            ? 'border-neutral-900 bg-neutral-100 dark:border-neutral-100 dark:bg-neutral-800/80 scale-[0.99]'
            : 'border-neutral-300 hover:border-neutral-800 bg-white dark:bg-neutral-900 dark:border-neutral-700 shadow-xs'
        } ${isScanning ? 'pointer-events-none opacity-90' : ''}`}
      >
        <input
          id="file-upload-input"
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
          disabled={isScanning}
        />
        <input
          id="camera-capture-input"
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
          disabled={isScanning}
        />

        {isScanning ? (
          <div className="flex flex-col items-center justify-center space-y-4 py-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center shadow-lg">
                <RefreshCw className="w-7 h-7 animate-spin text-emerald-400 dark:text-emerald-600" />
              </div>
            </div>
            <div className="space-y-1.5 max-w-md">
              <p className="text-sm font-bold text-neutral-900 dark:text-white">
                {ocrStatus || 'Processing receipt OCR...'}
              </p>
              <div className="w-64 mx-auto bg-neutral-200 dark:bg-neutral-800 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full transition-all duration-300 rounded-full"
                  style={{ width: `${Math.max(10, Math.round(ocrProgress * 100))}%` }}
                />
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Free OCR extracts text locally → AI parses items & avoidable spend
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <UploadCloud className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <p className="text-base font-bold text-neutral-900 dark:text-white">
                Drop receipt here, paste clipboard image, or browse
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Free OCR text extraction • AI itemization • Avoidable spend detection
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                id="btn-upload-file"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-xs"
              >
                Select Receipt Photo
              </button>

              <button
                id="btn-camera-capture"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  cameraInputRef.current?.click();
                }}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Snap Camera</span>
              </button>

              <button
                id="btn-toggle-manual-text"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowManualText(!showManualText);
                }}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Paste Text / E-Receipt</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manual Direct Text / E-Receipt Input (Optional Collapsible) */}
      {showManualText && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>Paste E-Receipt or OCR Text directly</span>
            </span>
            <span className="text-[11px] text-neutral-400">Pure text parsed directly by AI</span>
          </div>

          <textarea
            id="manual-receipt-textarea"
            rows={4}
            value={directTextInput}
            onChange={(e) => setDirectTextInput(e.target.value)}
            placeholder={`LIDL Store #402\nEggs x12  $3.49\nMilk 1 str  $4.38\nKinder Bueno chocolate  $7.98\nTotal: $37.85`}
            className="w-full text-xs font-mono p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 focus:outline-hidden focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualText(false)}
              className="px-3 py-1.5 text-xs text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Cancel
            </button>
            <button
              id="btn-submit-manual-text"
              type="button"
              disabled={isScanning || !directTextInput.trim()}
              onClick={handleManualTextSubmit}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-50 transition-colors"
            >
              Parse Text with AI
            </button>
          </div>
        </div>
      )}

      {/* Preset 1-Click Samples for Instant Testing */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
          <span className="font-semibold uppercase tracking-wider text-[10px]">Or try instant test presets:</span>
          <span>1-click demo</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SAMPLE_PRESETS.map((preset) => (
            <div
              key={preset.name}
              id={`preset-card-${preset.name.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => !isScanning && loadPreset(preset)}
              className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all cursor-pointer select-none group flex flex-col justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {preset.name}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 font-medium text-neutral-600 dark:text-neutral-300">
                    {preset.category}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1">
                  {preset.desc}
                </p>
              </div>

              <div className="mt-3 pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px]">
                <span className="font-mono font-bold text-neutral-800 dark:text-neutral-200">
                  ${preset.mockData.totalAmount.toFixed(2)}
                </span>
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  ${preset.mockData.avoidableSummary.totalAvoidable.toFixed(2)} avoidable
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
