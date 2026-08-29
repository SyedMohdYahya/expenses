import { ReceiptData } from '../types';

export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthName(monthKey: string): string {
  if (!monthKey || monthKey === 'all') return 'All Time';
  const parts = monthKey.split('-');
  if (parts.length < 2) return monthKey;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const date = new Date(year, month, 1);
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function getNextResetDate(currentDate: Date = new Date()): {
  resetDateFormatted: string;
  daysRemaining: number;
  currentCycleFormatted: string;
} {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  // 1st of next month
  const nextMonthFirst = new Date(year, month + 1, 1);
  
  // Last day of current month
  const currentMonthLast = new Date(year, month + 1, 0);

  const diffTime = nextMonthFirst.getTime() - currentDate.getTime();
  const daysRemaining = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const currentMonthName = currentDate.toLocaleDateString(undefined, { month: 'short' });
  const resetDateFormatted = nextMonthFirst.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const currentCycleFormatted = `${currentMonthName} 1 – ${currentMonthName} ${currentMonthLast.getDate()}, ${year}`;

  return {
    resetDateFormatted,
    daysRemaining,
    currentCycleFormatted,
  };
}

export function extractMonthFromDate(dateStr?: string): string {
  if (!dateStr) return getCurrentMonthKey();
  if (dateStr.length >= 7) {
    return dateStr.substring(0, 7);
  }
  return getCurrentMonthKey();
}

export function getAvailableMonths(receipts: ReceiptData[]): string[] {
  const monthsSet = new Set<string>();
  const currentMonth = getCurrentMonthKey();
  monthsSet.add(currentMonth);

  for (const r of receipts) {
    const m = extractMonthFromDate(r.date);
    if (m && m.match(/^\d{4}-\d{2}$/)) {
      monthsSet.add(m);
    }
  }

  return Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
}

export function groupReceiptsByMonth(receipts: ReceiptData[]): Array<{
  monthKey: string;
  monthName: string;
  isCurrentMonth: boolean;
  receipts: ReceiptData[];
  totalSpent: number;
  totalAvoidable: number;
  totalLeisure: number;
  totalOneTime: number;
}> {
  const currentMonth = getCurrentMonthKey();
  const groups: Record<string, ReceiptData[]> = {};

  for (const r of receipts) {
    const m = extractMonthFromDate(r.date);
    if (!groups[m]) {
      groups[m] = [];
    }
    groups[m].push(r);
  }

  // Ensure current month exists if needed
  if (!groups[currentMonth]) {
    groups[currentMonth] = [];
  }

  const sortedMonths = Object.keys(groups).sort((a, b) => b.localeCompare(a));

  return sortedMonths.map((monthKey) => {
    const list = groups[monthKey];
    let totalSpent = 0;
    let totalAvoidable = 0;
    let totalLeisure = 0;
    let totalOneTime = 0;

    for (const r of list) {
      totalSpent += r.totalAmount || 0;
      for (const it of r.items || []) {
        if (it.isAvoidable) totalAvoidable += it.totalPrice || 0;
        if (it.isAllocatedToLeisure) totalLeisure += it.totalPrice || 0;
        if (it.isOneTimePurchase) totalOneTime += it.totalPrice || 0;
      }
    }

    return {
      monthKey,
      monthName: formatMonthName(monthKey),
      isCurrentMonth: monthKey === currentMonth,
      receipts: list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt),
      totalSpent: Math.round(totalSpent * 100) / 100,
      totalAvoidable: Math.round(totalAvoidable * 100) / 100,
      totalLeisure: Math.round(totalLeisure * 100) / 100,
      totalOneTime: Math.round(totalOneTime * 100) / 100,
    };
  });
}
