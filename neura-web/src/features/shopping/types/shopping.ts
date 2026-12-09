import type { colors } from "@/types/color";

export interface ShoppingItem {
  id: string;
  listId: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  category: string | null;
  /** Estimated price of the whole line */
  price: number | null;
  note: string | null;
  checked: boolean;
  checkedAt: string | null;
  position: number;
  createdAt: string;
}

interface ListTotals {
  itemCount: number;
  checkedCount: number;
  /** Sum of the item prices (0 when none has one) */
  total: number;
  remainingTotal: number;
}

/** A card on /shopping */
export interface ShoppingListSummary extends ListTotals {
  id: string;
  name: string;
  color: colors;
  position: number;
  createdAt: string;
  updatedAt: string;
  /** First few names still to buy */
  preview: string[];
}

/** /shopping/:id */
export interface ShoppingListDetail extends ListTotals {
  id: string;
  name: string;
  color: colors;
  position: number;
  createdAt: string;
  updatedAt: string;
  items: ShoppingItem[];
}

export interface ShoppingListInput {
  name: string;
  color: colors;
}

export interface ShoppingItemInput {
  name: string;
  quantity?: number | null;
  unit?: string | null;
  category?: string | null;
  price?: number | null;
  note?: string | null;
}

export type ShoppingItemPatch = Partial<ShoppingItemInput> & { checked?: boolean };

/** Something bought before: quick-add autocomplete and "buy again" chips */
export interface ShoppingSuggestion {
  name: string;
  unit: string | null;
  category: string | null;
  count: number;
}
