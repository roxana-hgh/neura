import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import i18n from "@/i18n/i18n";
import type { Intention } from "@/features/dashboard/types/intention";

const KEY = ["intentions"] as const;

const invalidate = (qc: QueryClient) => qc.invalidateQueries({ queryKey: KEY });
const onError = () => toast.error(i18n.t("dashboard.intentions.saveFailed"));

export function useIntentions() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await api.get<Intention[]>("/intentions")).data,
  });
}

export function useCreateIntention() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (title: string) => (await api.post<Intention>("/intentions", { title })).data,
    onSuccess: () => invalidate(qc),
    onError,
  });
}

export function useUpdateIntention() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, title }: { id: string; title: string }) =>
      (await api.patch<Intention>(`/intentions/${id}`, { title })).data,
    onSuccess: () => invalidate(qc),
    onError,
  });
}

export function useDeleteIntention() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/intentions/${id}`);
    },
    onSuccess: () => invalidate(qc),
    onError,
  });
}
