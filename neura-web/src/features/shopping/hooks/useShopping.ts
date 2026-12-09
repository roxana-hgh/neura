import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import i18n from "@/i18n/i18n";
import type {
  ShoppingItem,
  ShoppingItemInput,
  ShoppingItemPatch,
  ShoppingListDetail,
  ShoppingListInput,
  ShoppingListSummary,
  ShoppingSuggestion,
} from "@/features/shopping/types/shopping";

const KEY = ["shopping"] as const;
const LISTS_KEY = [...KEY, "lists"] as const;
const listKey = (id: string) => [...KEY, "list", id] as const;

const invalidate = (qc: QueryClient) => qc.invalidateQueries({ queryKey: KEY });

/** Same counts the API computes, so an optimistic change keeps the header right. */
function withTotals(list: ShoppingListDetail, items: ShoppingItem[]): ShoppingListDetail {
  const open = items.filter((i) => !i.checked);
  const sum = (xs: ShoppingItem[]) => xs.reduce((n, i) => n + (i.price ?? 0), 0);
  return {
    ...list,
    items,
    itemCount: items.length,
    checkedCount: items.length - open.length,
    total: sum(items),
    remainingTotal: sum(open),
  };
}

/** Applies `change` to a cached list at once. Returns a rollback. */
async function patchCachedList(
  qc: QueryClient,
  listId: string,
  change: (items: ShoppingItem[]) => ShoppingItem[],
) {
  const key = listKey(listId);
  await qc.cancelQueries({ queryKey: key });
  const previous = qc.getQueryData<ShoppingListDetail>(key);
  if (previous) qc.setQueryData(key, withTotals(previous, change(previous.items)));
  return () => qc.setQueryData(key, previous);
}

// ── Lists ────────────────────────────────────────────────────────────────

export function useShoppingLists() {
  return useQuery({
    queryKey: LISTS_KEY,
    queryFn: async () => (await api.get<ShoppingListSummary[]>("/shopping/lists")).data,
  });
}

export function useShoppingList(id: string | undefined) {
  return useQuery({
    queryKey: listKey(id ?? ""),
    queryFn: async () => (await api.get<ShoppingListDetail>(`/shopping/lists/${id}`)).data,
    enabled: !!id,
    retry: (count, error: { response?: { status?: number } }) => error?.response?.status !== 404 && count < 2,
  });
}

export function useCreateShoppingList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ShoppingListInput) =>
      (await api.post<ShoppingListSummary>("/shopping/lists", input)).data,
    onSuccess: () => invalidate(qc),
    onError: () => toast.error(i18n.t("shopping.toast.listSaveFailed")),
  });
}

export function useUpdateShoppingList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: Partial<ShoppingListInput> & { id: string }) =>
      (await api.patch(`/shopping/lists/${id}`, input)).data,
    onSuccess: () => invalidate(qc),
    onError: () => toast.error(i18n.t("shopping.toast.listSaveFailed")),
  });
}

export function useDeleteShoppingList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/shopping/lists/${id}`);
    },
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: listKey(id) });
      invalidate(qc);
    },
    onError: () => toast.error(i18n.t("shopping.toast.deleteFailed")),
  });
}

// ── Items ────────────────────────────────────────────────────────────────

export function useAddShoppingItems(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (items: ShoppingItemInput[]) =>
      (await api.post<ShoppingItem[]>(`/shopping/lists/${listId}/items`, { items })).data,
    onSuccess: () => invalidate(qc),
    onError: () => toast.error(i18n.t("shopping.toast.addFailed")),
  });
}

/** Adds items to any list, picked when calling (another feature, e.g. a brainstorm → shopping) */
export function useAddItemsToList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ listId, items }: { listId: string; items: ShoppingItemInput[] }) =>
      (await api.post<ShoppingItem[]>(`/shopping/lists/${listId}/items`, { items })).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateShoppingItem(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: ShoppingItemPatch & { id: string }) =>
      (await api.patch<ShoppingItem>(`/shopping/items/${id}`, patch)).data,
    // checking off happens in the aisle: it has to feel instant
    onMutate: ({ id, ...patch }) =>
      patchCachedList(qc, listId, (items) =>
        items.map((i) =>
          i.id === id
            ? {
                ...i,
                ...patch,
                ...(patch.checked !== undefined && { checkedAt: patch.checked ? new Date().toISOString() : null }),
              }
            : i,
        ),
      ),
    onError: (_e, _v, rollback) => {
      rollback?.();
      toast.error(i18n.t("shopping.toast.saveFailed"));
    },
    onSettled: () => invalidate(qc),
  });
}

export function useDeleteShoppingItem(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/shopping/items/${id}`);
    },
    onMutate: (id) => patchCachedList(qc, listId, (items) => items.filter((i) => i.id !== id)),
    onError: (_e, _v, rollback) => {
      rollback?.();
      toast.error(i18n.t("shopping.toast.deleteFailed"));
    },
    onSettled: () => invalidate(qc),
  });
}

/** Removes everything already bought */
export function useClearCheckedItems(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (await api.delete<{ deleted: number }>(`/shopping/lists/${listId}/items/checked`)).data,
    onMutate: () => patchCachedList(qc, listId, (items) => items.filter((i) => !i.checked)),
    onError: (_e, _v, rollback) => {
      rollback?.();
      toast.error(i18n.t("shopping.toast.clearFailed"));
    },
    onSettled: () => invalidate(qc),
  });
}

/** "Shop again": puts every bought item back on the list */
export function useUncheckAllItems(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (await api.post<{ updated: number }>(`/shopping/lists/${listId}/uncheck-all`)).data,
    onMutate: () =>
      patchCachedList(qc, listId, (items) => items.map((i) => ({ ...i, checked: false, checkedAt: null }))),
    onError: (_e, _v, rollback) => {
      rollback?.();
      toast.error(i18n.t("shopping.toast.saveFailed"));
    },
    onSettled: () => invalidate(qc),
  });
}

export function useShoppingSuggestions() {
  return useQuery({
    queryKey: [...KEY, "suggestions"],
    queryFn: async () => (await api.get<ShoppingSuggestion[]>("/shopping/suggestions")).data,
    staleTime: 60_000,
  });
}
