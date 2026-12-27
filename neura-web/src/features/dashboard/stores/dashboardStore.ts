import { create } from "zustand";
import { persist } from "zustand/middleware";

const DISMISSED_FOR_MS = 7 * 86_400_000;

interface DashboardState {
  briefingOpen: boolean;
  setBriefingOpen: (open: boolean) => void;
  /** Secondary sections the user opened on a phone (they start folded there) */
  openSections: Record<string, boolean>;
  toggleSection: (id: string) => void;
  /** "userId:insight" → when it was dismissed. It stays away for a week. */
  dismissed: Record<string, number>;
  dismiss: (userId: string, key: string) => void;
}

/** How the dashboard is laid out on this device. */
export const useDashboardStore = create<DashboardState>()(
  persist(
    (set) => ({
      briefingOpen: true,
      setBriefingOpen: (briefingOpen) => set({ briefingOpen }),
      openSections: {},
      toggleSection: (id) => set((s) => ({ openSections: { ...s.openSections, [id]: !s.openSections[id] } })),
      dismissed: {},
      dismiss: (userId, key) =>
        set((s) => ({
          dismissed: {
            ...Object.fromEntries(Object.entries(s.dismissed).filter(([, at]) => Date.now() - at < DISMISSED_FOR_MS)),
            [`${userId}:${key}`]: Date.now(),
          },
        })),
    }),
    { name: "neura-dashboard" },
  ),
);

export const isStillDismissed = (at: number | undefined, now: Date) => at !== undefined && now.getTime() - at < DISMISSED_FOR_MS;
