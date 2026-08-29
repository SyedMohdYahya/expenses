import React, { useState, useEffect } from 'react';
import { ReceiptData, SpendingTrends } from './types';
import { 
  getStoredReceipts, 
  saveReceiptToDB, 
  deleteReceiptFromDB, 
  resetDatabaseWithSamples, 
  clearDatabase, 
  computeTrends,
  getStoredLeisureLimit,
  saveStoredLeisureLimit
} from './services/db';
import { ReceiptUploader } from './components/ReceiptUploader';
import { ReceiptResult } from './components/ReceiptResult';
import { TrendsDashboard } from './components/TrendsDashboard';
import { DatabaseView } from './components/DatabaseView';
import { 
  Scan, 
  TrendingUp, 
  Database, 
  Sun, 
  Moon, 
  CheckCircle2, 
  AlertCircle,
  Palmtree
} from 'lucide-react';

type TabView = 'scan' | 'trends' | 'database';

export default function App() {
  const [receipts, setReceipts] = useState<ReceiptData[]>([]);
  const [activeTab, setActiveTab] = useState<TabView>('scan');
  const [currentReceipt, setCurrentReceipt] = useState<ReceiptData | null>(null);
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [leisureLimit, setLeisureLimit] = useState<number>(() => getStoredLeisureLimit());
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Load database on mount
  useEffect(() => {
    const loaded = getStoredReceipts();
    setReceipts(loaded);
  }, []);

  // Update html dark class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const trends: SpendingTrends = computeTrends(receipts, leisureLimit);

  const handleLeisureLimitChange = (newLimit: number) => {
    setLeisureLimit(newLimit);
    saveStoredLeisureLimit(newLimit);
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleScanComplete = (scannedData: ReceiptData, previewUrl?: string) => {
    setCurrentReceipt(scannedData);
    setImagePreview(previewUrl);
    // Automatically save into database as well
    const updated = saveReceiptToDB(scannedData);
    setReceipts(updated);
    setActiveTab('scan');
    showNotification(`Successfully parsed receipt from ${scannedData.shopName}! You can edit details below.`);
  };

  const handleSaveToDB = (receiptToSave: ReceiptData) => {
    const updated = saveReceiptToDB(receiptToSave);
    setReceipts(updated);
    setCurrentReceipt(receiptToSave);
    showNotification(`Saved changes for ${receiptToSave.shopName} to database.`);
  };

  const handleDeleteReceipt = (id: string) => {
    const updated = deleteReceiptFromDB(id);
    setReceipts(updated);
    if (currentReceipt?.id === id) {
      setCurrentReceipt(null);
    }
    showNotification('Receipt removed from database.');
  };

  const handleResetSamples = () => {
    const samples = resetDatabaseWithSamples();
    setReceipts(samples);
    showNotification('Reset database with sample receipts.');
  };

  const handleClearAll = () => {
    const cleared = clearDatabase();
    setReceipts(cleared);
    setCurrentReceipt(null);
    showNotification('Database cleared.');
  };

  const handleSelectReceipt = (receipt: ReceiptData) => {
    setCurrentReceipt(receipt);
    setActiveTab('scan');
  };

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans antialiased transition-colors flex flex-col">
      
      {/* Straight-to-Point Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          
          {/* Logo & Direct Title */}
          <div
            id="brand-logo-btn"
            onClick={() => {
              setCurrentReceipt(null);
              setActiveTab('scan');
            }}
            className="flex items-center gap-2.5 cursor-pointer select-none group"
          >
            <div className="w-9 h-9 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center font-black text-base shadow-xs group-hover:scale-105 transition-transform">
              <Scan className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-neutral-950 dark:text-white tracking-tight leading-none">
                Receipt OCR & Leisure Optimizer
              </h1>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                AI OCR extraction • Editable items • Leisure Fund allowance
              </p>
            </div>
          </div>

          {/* Clean Segment Navigation */}
          <nav className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl text-xs font-bold">
            <button
              id="tab-btn-scan"
              type="button"
              onClick={() => setActiveTab('scan')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeTab === 'scan'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Scan className="w-3.5 h-3.5" />
              <span>Scan & Edit</span>
            </button>

            <button
              id="tab-btn-trends"
              type="button"
              onClick={() => setActiveTab('trends')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeTab === 'trends'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Trends & Leisure</span>
              {trends.totalAllocatedLeisure > 0 && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>

            <button
              id="tab-btn-database"
              type="button"
              onClick={() => setActiveTab('database')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeTab === 'database'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Database</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-neutral-200 dark:bg-neutral-700 font-mono">
                {receipts.length}
              </span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              id="btn-toggle-theme"
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="p-1.5 ml-1 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors"
              title="Toggle theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </nav>

        </div>
      </header>

      {/* Notification Toast */}
      {notification && (
        <div id="toast-notification" className="fixed bottom-6 right-6 z-50 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* Error Banner */}
      {errorMessage && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4">
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-xs font-bold text-rose-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        
        {/* Tab 1: Scan & Result */}
        {activeTab === 'scan' && (
          <div className="space-y-8">
            {currentReceipt ? (
              <ReceiptResult
                receipt={currentReceipt}
                imagePreview={imagePreview}
                onSaveToDB={handleSaveToDB}
                onScanAnother={() => {
                  setCurrentReceipt(null);
                  setImagePreview(undefined);
                }}
                isAlreadySaved={receipts.some((r) => r.id === currentReceipt.id)}
                leisureLimit={leisureLimit}
                onLeisureLimitChange={handleLeisureLimitChange}
                allocatedSpendAcrossAllReceipts={trends.totalAllocatedLeisure}
              />
            ) : (
              <div className="space-y-6">
                <ReceiptUploader
                  onScanComplete={handleScanComplete}
                  isScanning={isScanning}
                  setIsScanning={setIsScanning}
                  onError={(err) => setErrorMessage(err)}
                />
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Trends & Avoidable Expenses Analysis */}
        {activeTab === 'trends' && (
          <TrendsDashboard
            trends={trends}
            receipts={receipts}
            onSelectReceipt={handleSelectReceipt}
            leisureLimit={leisureLimit}
            onLeisureLimitChange={handleLeisureLimitChange}
          />
        )}

        {/* Tab 3: Database Storage & Ledger */}
        {activeTab === 'database' && (
          <DatabaseView
            receipts={receipts}
            onSelectReceipt={handleSelectReceipt}
            onDeleteReceipt={handleDeleteReceipt}
            onResetSamples={handleResetSamples}
            onClearAll={handleClearAll}
          />
        )}

      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-4 text-center text-xs text-neutral-400 dark:text-neutral-500">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Receipt OCR & Leisure Optimizer • Powered by Gemini 3.7 Flash</span>
          <span className="text-[11px]">Database records stored locally</span>
        </div>
      </footer>

    </div>
  );
}
