export type ShopCategory =
  | 'Groceries'
  | 'Subscriptions'
  | 'Necessities'
  | 'Travel expenses'
  | 'Entertainment'
  | 'Dining & Food'
  | 'Utilities'
  | 'Shopping'
  | 'Other';

export interface ReceiptItem {
  id: string;
  name: string; // e.g. "eggs x12", "gym subscription", "Milk 1L"
  quantity: number; // default 1 if can't be specified
  unitPrice: number;
  totalPrice: number;
  isAvoidable?: boolean;
  isAllocatedToLeisure?: boolean; // explicitly funded from the Leisure Fund
  isOneTimePurchase?: boolean; // Once-in-a-lifetime or non-recurring expense (excluded from recurring monthly budget worry)
  oneTimeReason?: string;
  avoidableReason?: string; // Reason why this expense could be avoided or optimized
  avoidableSavings?: number;
  categoryTag?: string; // e.g. "Impulse Snack", "Subscription", "Convenience Mark-up"
}

export interface AvoidableSummary {
  totalAvoidable: number;
  avoidableItemsCount: number;
  advice: string;
  keySuggestions: string[];
}

export interface ReceiptData {
  id: string;
  shopName: string; // e.g. LIDL, WALMART
  shopCategory: ShopCategory;
  date: string; // YYYY-MM-DD
  time?: string;
  currency: string;
  totalAmount: number;
  subtotal?: number;
  taxAmount?: number;
  items: ReceiptItem[];
  paymentMethod?: string;
  avoidableSummary?: AvoidableSummary;
  rawText?: string;
  createdAt: number;
  imageUrl?: string;
}

export interface TrendCategoryStat {
  category: ShopCategory;
  totalSpent: number;
  itemCount: number;
  receiptCount: number;
  percentage: number;
  avoidableAmount: number;
}

export interface AvoidableExpenseInsight {
  id: string;
  title: string;
  description: string;
  totalPotentialSavings: number;
  frequency: string;
  category: ShopCategory;
  affectedItems: Array<{
    receiptId: string;
    shopName: string;
    itemName: string;
    date: string;
    cost: number;
  }>;
  actionableTip: string;
}

export interface SpendingTrends {
  totalSpent: number;
  totalReceipts: number;
  totalItems: number;
  totalAvoidableSpent: number;
  totalAllocatedLeisure: number;
  totalUnallocatedAvoidable: number;
  totalOneTimeSpent: number;
  recurringMonthlyProjectedSpent: number;
  leisureLimit: number;
  leisureRemaining: number;
  leisureOverspend: number;
  isLeisureExhausted: boolean;
  avoidablePercentage: number;
  categoryStats: TrendCategoryStat[];
  insights: AvoidableExpenseInsight[];
  topShops: Array<{ name: string; total: number; count: number }>;
  monthlyTrend: Array<{ month: string; total: number; avoidable: number }>;
}
