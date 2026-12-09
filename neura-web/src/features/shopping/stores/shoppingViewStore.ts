import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ShoppingViewState {
  /** Open items in sections by category (aisle) */
  groupByCategory: boolean;
  /** Bought items section collapsed */
  collapseChecked: boolean;
  setGroupByCategory: (value: boolean) => void;
  setCollapseChecked: (value: boolean) => void;
}

export const useShoppingViewStore = create<ShoppingViewState>()(
  persist(
    (set) => ({
      groupByCategory: true,
      collapseChecked: false,
      setGroupByCategory: (groupByCategory) => set({ groupByCategory }),
      setCollapseChecked: (collapseChecked) => set({ collapseChecked }),
    }),
    { name: "neura-shopping-view" },
  ),
);
