import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import i18n from "@/i18n/i18n";
import type { CalendarEvent, EventInput, EventOccurrence, EventView } from "@/features/events/types/event";

export function useEvents(view: EventView, enabled = true) {
  return useQuery({
    queryKey: ["events", view],
    queryFn: async () => (await api.get<CalendarEvent[]>("/events", { params: { view } })).data,
    enabled,
    // "happening now" / "next up" move with the clock
    refetchInterval: 5 * 60_000,
  });
}

/** Every occurrence overlapping the range (the calendar's visible days). */
export function useCalendarEvents(range: { start: Date; end: Date }) {
  const from = range.start.toISOString();
  const to = range.end.toISOString();
  return useQuery({
    queryKey: ["events", "calendar", from, to],
    queryFn: async () => (await api.get<EventOccurrence[]>("/events/calendar", { params: { from, to } })).data,
    placeholderData: (prev) => prev,
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: EventInput) => (await api.post<CalendarEvent>("/events", input)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
    onError: () => toast.error(i18n.t("events.toast.createFailed")),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: EventInput & { id: string }) =>
      (await api.patch<CalendarEvent>(`/events/${id}`, input)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
    onError: () => toast.error(i18n.t("events.toast.saveFailed")),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await api.delete(`/events/${id}`); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
    onError: () => toast.error(i18n.t("events.toast.deleteFailed")),
  });
}
