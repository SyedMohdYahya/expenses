import { ReceiptData, SpendingTrends, TrendCategoryStat, AvoidableExpenseInsight, ShopCategory } from '../types';

const DB_STORAGE_KEY = 'receipt_ocr_db_records_v1';
const LEISURE_LIMIT_STORAGE_KEY = 'receipt_ocr_leisure_limit_v1';
export const DEFAULT_LEISURE_LIMIT = 50;

export function getStoredLeisureLimit(): number {
  try {
    const raw = localStorage.getItem(LEISURE_LIMIT_STORAGE_KEY);
    if (raw !== null) {
      const parsed = parseFloat(raw);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
    return DEFAULT_LEISURE_LIMIT;
  } catch {
    return DEFAULT_LEISURE_LIMIT;
  }
}

export function saveStoredLeisureLimit(limit: number): void {
  try {
    localStorage.setItem(LEISURE_LIMIT_STORAGE_KEY, limit.toString());
  } catch (e) {
    console.error('Failed to save leisure limit:', e);
  }
}

// Seed sample data to showcase trend computation, One-Time purchase isolation, and avoidable expense analysis immediately
export const SAMPLE_RECEIPTS: ReceiptData[] = [
  {
    id: 'rcpt-seed-laptop-1',
    shopName: 'APPLE STORE / TECH SHOP',
    shopCategory: 'Shopping',
    date: '2026-08-15',
    time: '11:30',
    currency: '€',
    totalAmount: 899.00,
    subtotal: 899.00,
    taxAmount: 0.00,
    paymentMethod: 'Mastercard Contactless',
    items: [
      { 
        id: 'it-lp-1', 
        name: 'MacBook Air M2 (13-inch, Space Gray)', 
        quantity: 1, 
        unitPrice: 849.00, 
        totalPrice: 849.00, 
        isAvoidable: false,
        isOneTimePurchase: true,
        oneTimeReason: 'Major durable computing investment (1-time lifetime purchase, excluded from next month baseline)'
      },
      { 
        id: 'it-lp-2', 
        name: 'USB-C Multi-Port Adapter', 
        quantity: 1, 
        unitPrice: 35.00, 
        totalPrice: 35.00, 
        isAvoidable: false,
        isOneTimePurchase: true,
        oneTimeReason: 'Essential durable hardware accessory'
      },
      { 
        id: 'it-lp-3', 
        name: 'Premium Neoprene Sleeve Case', 
        quantity: 1, 
        unitPrice: 15.00, 
        totalPrice: 15.00, 
        isAvoidable: true, 
        avoidableReason: 'Branded accessory markup, could use existing sleeve',
        avoidableSavings: 15.00,
        categoryTag: 'Branded Accessory'
      },
    ],
    avoidableSummary: {
      totalAvoidable: 15.00,
      avoidableItemsCount: 1,
      advice: 'This large expense is justified by durable lifetime hardware purchases (€884.00) that will not repeat next month.',
      keySuggestions: ['Exclude €884.00 from recurring monthly baseline projection'],
    },
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 13,
  },
  {
    id: 'rcpt-seed-1',
    shopName: 'LIDL',
    shopCategory: 'Groceries',
    date: '2026-08-26',
    time: '14:22',
    currency: '€',
    totalAmount: 48.75,
    subtotal: 45.15,
    taxAmount: 3.6,
    paymentMethod: 'Contactless Visa',
    items: [
      { id: 'it-1', name: 'eggs x12', quantity: 1, unitPrice: 3.49, totalPrice: 3.49, isAvoidable: false },
      { id: 'it-2', name: 'Milk 1 str (Whole)', quantity: 2, unitPrice: 2.29, totalPrice: 4.58, isAvoidable: false },
      { id: 'it-3', name: 'Whole Wheat Bread', quantity: 1, unitPrice: 2.19, totalPrice: 2.19, isAvoidable: false },
      { id: 'it-4', name: 'Fresh Bananas 1kg', quantity: 1, unitPrice: 1.89, totalPrice: 1.89, isAvoidable: false },
      { id: 'it-5', name: 'Kinder Chocolate Pack', quantity: 2, unitPrice: 4.29, totalPrice: 8.58, isAvoidable: true, avoidableReason: 'Impulse checkout candy snack with high markup', avoidableSavings: 8.58, categoryTag: 'Impulse Snack' },
      { id: 'it-6', name: 'Energy Drink 4-pack', quantity: 1, unitPrice: 7.99, totalPrice: 7.99, isAvoidable: true, avoidableReason: 'High markup caffeinated drink, brew coffee instead', avoidableSavings: 6.50, categoryTag: 'Convenience Drink' },
      { id: 'it-7', name: 'Chicken Breast 1kg', quantity: 1, unitPrice: 11.49, totalPrice: 11.49, isAvoidable: false },
      { id: 'it-8', name: 'Greek Yogurt 500g', quantity: 2, unitPrice: 4.27, totalPrice: 8.54, isAvoidable: false },
    ],
    avoidableSummary: {
      totalAvoidable: 16.57,
      avoidableItemsCount: 2,
      advice: 'About 34% of this Lidl trip was spent on checkout impulse snacks and energy drinks.',
      keySuggestions: ['Avoid checkout aisle candy', 'Substitute canned energy drinks with home-brewed tea or coffee'],
    },
    createdAt: Date.now() - 1000 * 60 * 60 * 48,
  },
  {
    id: 'rcpt-seed-2',
    shopName: 'CARREFOUR / SUPERMARKET',
    shopCategory: 'Groceries',
    date: '2026-08-20',
    time: '18:05',
    currency: '€',
    totalAmount: 64.30,
    subtotal: 59.80,
    taxAmount: 4.50,
    paymentMethod: 'Mastercard',
    items: [
      { id: 'it-201', name: 'Jasmine Rice 5kg', quantity: 1, unitPrice: 12.99, totalPrice: 12.99, isAvoidable: false },
      { id: 'it-202', name: 'Olive Oil 1L', quantity: 1, unitPrice: 14.50, totalPrice: 14.50, isAvoidable: false },
      { id: 'it-203', name: 'Potato Chips Party Size', quantity: 2, unitPrice: 4.99, totalPrice: 9.98, isAvoidable: true, avoidableReason: 'Discretionary ultra-processed snack purchase', avoidableSavings: 9.98, categoryTag: 'Impulse Snack' },
      { id: 'it-204', name: 'Soda 12-can pack', quantity: 1, unitPrice: 8.49, totalPrice: 8.49, isAvoidable: true, avoidableReason: 'Recurring sugary drink expense', avoidableSavings: 8.49, categoryTag: 'Convenience Drink' },
      { id: 'it-205', name: 'Dish Soap 750ml', quantity: 1, unitPrice: 3.89, totalPrice: 3.89, isAvoidable: false },
      { id: 'it-206', name: 'Paper Towels 6-roll', quantity: 1, unitPrice: 14.45, totalPrice: 14.45, isAvoidable: false },
    ],
    avoidableSummary: {
      totalAvoidable: 18.47,
      avoidableItemsCount: 2,
      advice: 'Soda and party size chips added €18.47 of avoidable spend on this grocery run.',
      keySuggestions: ['Stick strictly to a written grocery list before entering', 'Drink filtered water rather than soda packs'],
    },
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 8,
  },
  {
    id: 'rcpt-seed-4',
    shopName: 'STARBUCKS & BISTRO',
    shopCategory: 'Dining & Food',
    date: '2026-08-25',
    time: '08:45',
    currency: '€',
    totalAmount: 18.25,
    paymentMethod: 'Apple Pay',
    items: [
      { id: 'it-401', name: 'Caramel Macchiato Grande', quantity: 1, unitPrice: 6.25, totalPrice: 6.25, isAvoidable: true, isAllocatedToLeisure: true, avoidableReason: 'Daily cafe coffee outing, make espresso at home', avoidableSavings: 5.00, categoryTag: 'Dining Outing' },
      { id: 'it-402', name: 'Butter Croissant Heated', quantity: 1, unitPrice: 4.50, totalPrice: 4.50, isAvoidable: true, isAllocatedToLeisure: true, avoidableReason: 'Convenience breakfast pastry impulse purchase', avoidableSavings: 4.50, categoryTag: 'Dining Outing' },
      { id: 'it-403', name: 'Artisan Sandwich Lunch', quantity: 1, unitPrice: 7.50, totalPrice: 7.50, isAvoidable: true, avoidableReason: 'Outing takeout meal', avoidableSavings: 6.00, categoryTag: 'Dining Outing' },
    ],
    avoidableSummary: {
      totalAvoidable: 18.25,
      avoidableItemsCount: 3,
      advice: 'Frequent coffee and restaurant stops are a primary avoidable leak if repeated multiple times weekly.',
      keySuggestions: ['Brew espresso at home before commute', 'Pack lunch twice a week to save ~€60/mo'],
    },
    createdAt: Date.now() - 1000 * 60 * 60 * 60,
  },
  {
    id: 'rcpt-seed-july-1',
    shopName: 'TRATTORIA ROMANA & DINING',
    shopCategory: 'Dining & Food',
    date: '2026-07-22',
    time: '20:15',
    currency: '€',
    totalAmount: 52.50,
    subtotal: 48.00,
    taxAmount: 4.50,
    paymentMethod: 'Contactless Visa',
    items: [
      { id: 'it-j1', name: 'Homemade Lasagna Al Forno', quantity: 1, unitPrice: 18.00, totalPrice: 18.00, isAvoidable: true, isAllocatedToLeisure: true, categoryTag: 'Dining Outing' },
      { id: 'it-j2', name: 'Tiramisu Della Casa', quantity: 1, unitPrice: 7.50, totalPrice: 7.50, isAvoidable: true, isAllocatedToLeisure: true, categoryTag: 'Dining Outing' },
      { id: 'it-j3', name: 'Chianti Classico Glass x2', quantity: 2, unitPrice: 8.50, totalPrice: 17.00, isAvoidable: true, avoidableReason: 'Restaurant wine markup', avoidableSavings: 12.00, categoryTag: 'Dining Outing' },
      { id: 'it-j4', name: 'Mineral Sparkling Water', quantity: 2, unitPrice: 5.00, totalPrice: 10.00, isAvoidable: false },
    ],
    avoidableSummary: {
      totalAvoidable: 42.50,
      avoidableItemsCount: 3,
      advice: 'July dining outing was mostly allocated to Leisure Fund with €17.00 in beverage markups.',
      keySuggestions: ['Choose house beverage or tap water at dinner'],
    },
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 37,
  },
  {
    id: 'rcpt-seed-july-2',
    shopName: 'ALDI NORD',
    shopCategory: 'Groceries',
    date: '2026-07-10',
    time: '16:40',
    currency: '€',
    totalAmount: 38.90,
    subtotal: 36.20,
    taxAmount: 2.70,
    paymentMethod: 'Debit Card',
    items: [
      { id: 'it-j5', name: 'Oats 1kg Organic', quantity: 2, unitPrice: 1.89, totalPrice: 3.78, isAvoidable: false },
      { id: 'it-j6', name: 'Almond Milk Unsweetened', quantity: 3, unitPrice: 1.99, totalPrice: 5.97, isAvoidable: false },
      { id: 'it-j7', name: 'Extra Virgin Olive Oil', quantity: 1, unitPrice: 8.99, totalPrice: 8.99, isAvoidable: false },
      { id: 'it-j8', name: 'Assorted Gourmet Cookies', quantity: 2, unitPrice: 4.50, totalPrice: 9.00, isAvoidable: true, avoidableReason: 'Discretionary dessert impulse purchase', avoidableSavings: 9.00, categoryTag: 'Impulse Snack' },
      { id: 'it-j9', name: 'Fresh Apples 1.5kg', quantity: 1, unitPrice: 3.49, totalPrice: 3.49, isAvoidable: false },
      { id: 'it-j10', name: 'Organic Tofu 400g', quantity: 2, unitPrice: 3.835, totalPrice: 7.67, isAvoidable: false },
    ],
    avoidableSummary: {
      totalAvoidable: 9.00,
      avoidableItemsCount: 1,
      advice: 'Gourmet cookie packs accounted for €9.00 in avoidable July grocery spend.',
      keySuggestions: ['Stick strictly to the pantry checklist'],
    },
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 49,
  },
];

export function getStoredReceipts(): ReceiptData[] {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      // Seed initially
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(SAMPLE_RECEIPTS));
      return SAMPLE_RECEIPTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return SAMPLE_RECEIPTS;
  } catch (err) {
    console.error('Error reading receipt database:', err);
    return SAMPLE_RECEIPTS;
  }
}

export function saveReceiptToDB(receipt: ReceiptData): ReceiptData[] {
  const existing = getStoredReceipts();
  // Check if updating existing or inserting new
  const index = existing.findIndex((r) => r.id === receipt.id);
  let updated: ReceiptData[];
  if (index >= 0) {
    updated = [...existing];
    updated[index] = receipt;
  } else {
    updated = [receipt, ...existing];
  }
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Error saving receipt to database:', err);
  }
  return updated;
}

export function deleteReceiptFromDB(id: string): ReceiptData[] {
  const existing = getStoredReceipts();
  const filtered = existing.filter((r) => r.id !== id);
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error('Error deleting receipt from database:', err);
  }
  return filtered;
}

export function resetDatabaseWithSamples(): ReceiptData[] {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(SAMPLE_RECEIPTS));
  } catch (err) {
    console.error('Error resetting database:', err);
  }
  return SAMPLE_RECEIPTS;
}

export function clearDatabase(): ReceiptData[] {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify([]));
  } catch (err) {
    console.error('Error clearing database:', err);
  }
  return [];
}

// Compute aggregate metrics, category breakdowns, and avoidable expenses
export function computeTrends(
  receipts: ReceiptData[], 
  userLeisureLimit?: number,
  targetMonthKey?: string
): SpendingTrends {
  const leisureLimit = userLeisureLimit !== undefined ? userLeisureLimit : getStoredLeisureLimit();

  // If targetMonthKey is provided and not 'all', filter receipts
  const activeReceipts = targetMonthKey && targetMonthKey !== 'all'
    ? receipts.filter((r) => r.date && r.date.startsWith(targetMonthKey))
    : receipts;

  if (!activeReceipts || activeReceipts.length === 0) {
    return {
      totalSpent: 0,
      totalReceipts: 0,
      totalItems: 0,
      totalAvoidableSpent: 0,
      totalAllocatedLeisure: 0,
      totalUnallocatedAvoidable: 0,
      totalOneTimeSpent: 0,
      recurringMonthlyProjectedSpent: 0,
      leisureLimit,
      leisureRemaining: leisureLimit,
      leisureOverspend: 0,
      isLeisureExhausted: false,
      avoidablePercentage: 0,
      categoryStats: [],
      insights: [],
      topShops: [],
      monthlyTrend: [],
    };
  }

  let totalSpent = 0;
  let totalItems = 0;
  let totalAvoidableSpent = 0;
  let totalAllocatedLeisure = 0;
  let totalUnallocatedAvoidable = 0;
  let totalOneTimeSpent = 0;

  const categoryMap: Record<string, { totalSpent: number; itemCount: number; receiptCount: number; avoidableAmount: number }> = {};
  const shopMap: Record<string, { total: number; count: number }> = {};
  const monthMap: Record<string, { total: number; avoidable: number }> = {};

  const avoidableItemsAggregate: Array<{
    receiptId: string;
    shopName: string;
    itemName: string;
    date: string;
    cost: number;
    reason: string;
    categoryTag: string;
  }> = [];

  for (const r of activeReceipts) {
    totalSpent += r.totalAmount;
    const cat = r.shopCategory || 'Other';
    if (!categoryMap[cat]) {
      categoryMap[cat] = { totalSpent: 0, itemCount: 0, receiptCount: 0, avoidableAmount: 0 };
    }
    categoryMap[cat].totalSpent += r.totalAmount;
    categoryMap[cat].receiptCount += 1;

    const shop = r.shopName || 'Unknown';
    if (!shopMap[shop]) {
      shopMap[shop] = { total: 0, count: 0 };
    }
    shopMap[shop].total += r.totalAmount;
    shopMap[shop].count += 1;

    const monthKey = r.date ? r.date.substring(0, 7) : 'Recent';
    if (!monthMap[monthKey]) {
      monthMap[monthKey] = { total: 0, avoidable: 0 };
    }
    monthMap[monthKey].total += r.totalAmount;

    for (const it of r.items || []) {
      totalItems += 1;
      categoryMap[cat].itemCount += it.quantity || 1;
      
      const itemCost = it.totalPrice || 0;
      if (it.isAllocatedToLeisure) {
        totalAllocatedLeisure += itemCost;
      }

      if (it.isOneTimePurchase) {
        totalOneTimeSpent += itemCost;
      }

      if (it.isAvoidable) {
        totalAvoidableSpent += itemCost;
        categoryMap[cat].avoidableAmount += itemCost;
        monthMap[monthKey].avoidable += itemCost;

        if (!it.isAllocatedToLeisure) {
          totalUnallocatedAvoidable += itemCost;
        }

        avoidableItemsAggregate.push({
          receiptId: r.id,
          shopName: r.shopName,
          itemName: it.name,
          date: r.date,
          cost: itemCost,
          reason: it.avoidableReason || 'Impulse/avoidable item',
          categoryTag: it.categoryTag || 'Impulse',
        });
      }
    }
  }

  // Calculate category stats
  const categoryStats: TrendCategoryStat[] = Object.entries(categoryMap)
    .map(([cat, data]) => ({
      category: cat as ShopCategory,
      totalSpent: Math.round(data.totalSpent * 100) / 100,
      itemCount: data.itemCount,
      receiptCount: data.receiptCount,
      percentage: totalSpent > 0 ? Math.round((data.totalSpent / totalSpent) * 100) : 0,
      avoidableAmount: Math.round(data.avoidableAmount * 100) / 100,
    }))
    .sort((a, b) => b.totalSpent - a.totalSpent);

  // Generate automated pattern insights from aggregated data
  const insights: AvoidableExpenseInsight[] = [];

  // Group avoidable items by tag
  const tagGroups: Record<string, typeof avoidableItemsAggregate> = {};
  for (const it of avoidableItemsAggregate) {
    const key = it.categoryTag || 'General Discretionary';
    if (!tagGroups[key]) tagGroups[key] = [];
    tagGroups[key].push(it);
  }

  let insightIndex = 1;
  for (const [tag, items] of Object.entries(tagGroups)) {
    const groupSum = items.reduce((sum, i) => sum + i.cost, 0);
    let title = `${tag} Spending Leak`;
    let tip = `Cut down on ${tag.toLowerCase()} purchases to save immediately.`;

    if (tag.toLowerCase().includes('snack') || tag.toLowerCase().includes('impulse')) {
      title = 'Impulse Snack & Checkout Traps';
      tip = 'Prepare snacks beforehand and avoid picking up treats in the checkout line.';
    } else if (tag.toLowerCase().includes('drink') || tag.toLowerCase().includes('convenience')) {
      title = 'Convenience & Takeout Beverages';
      tip = 'Brew coffee or carry a reusable water bottle instead of buying single drinks on the go.';
    } else if (tag.toLowerCase().includes('subscription')) {
      title = 'Subscription Add-on & Fee Creep';
      tip = 'Audit your monthly memberships and cancel optional add-on fees or unused services.';
    }

    insights.push({
      id: `insight-${insightIndex++}`,
      title,
      description: `Identified ${items.length} purchases totaling $${groupSum.toFixed(2)} in discretionary ${tag.toLowerCase()} spending.`,
      totalPotentialSavings: Math.round(groupSum * 100) / 100,
      frequency: items.length > 2 ? 'Frequent' : 'Occasional',
      category: (items[0]?.shopName ? 'Groceries' : 'Other') as ShopCategory,
      affectedItems: items.map((i) => ({
        receiptId: i.receiptId,
        shopName: i.shopName,
        itemName: i.itemName,
        date: i.date,
        cost: i.cost,
      })),
      actionableTip: tip,
    });
  }

  // Top shops
  const topShops = Object.entries(shopMap)
    .map(([name, data]) => ({
      name,
      total: Math.round(data.total * 100) / 100,
      count: data.count,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  // Monthly trends
  const monthlyTrend = Object.entries(monthMap)
    .map(([month, data]) => ({
      month,
      total: Math.round(data.total * 100) / 100,
      avoidable: Math.round(data.avoidable * 100) / 100,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const leisureRemaining = Math.max(0, leisureLimit - totalAllocatedLeisure);
  const leisureOverspend = Math.max(0, totalAllocatedLeisure - leisureLimit);
  const isLeisureExhausted = totalAllocatedLeisure >= leisureLimit && leisureLimit > 0;
  const recurringMonthlyProjectedSpent = Math.max(0, totalSpent - totalOneTimeSpent);

  return {
    totalSpent: Math.round(totalSpent * 100) / 100,
    totalReceipts: receipts.length,
    totalItems,
    totalAvoidableSpent: Math.round(totalAvoidableSpent * 100) / 100,
    totalAllocatedLeisure: Math.round(totalAllocatedLeisure * 100) / 100,
    totalUnallocatedAvoidable: Math.round(totalUnallocatedAvoidable * 100) / 100,
    totalOneTimeSpent: Math.round(totalOneTimeSpent * 100) / 100,
    recurringMonthlyProjectedSpent: Math.round(recurringMonthlyProjectedSpent * 100) / 100,
    leisureLimit,
    leisureRemaining: Math.round(leisureRemaining * 100) / 100,
    leisureOverspend: Math.round(leisureOverspend * 100) / 100,
    isLeisureExhausted,
    avoidablePercentage: totalSpent > 0 ? Math.round((totalAvoidableSpent / totalSpent) * 100) : 0,
    categoryStats,
    insights: insights.sort((a, b) => b.totalPotentialSavings - a.totalPotentialSavings),
    topShops,
    monthlyTrend,
  };
}
