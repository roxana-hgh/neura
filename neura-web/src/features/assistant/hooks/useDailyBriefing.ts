import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { useLanguage } from "@/hooks/useLanguage";

const STORAGE_KEY = "neura-daily-briefing";
/** Neura writes by itself at most once in this time; sooner only when the user asks */
const AUTO_EVERY = 60 * 60_000;

interface Briefing {
  /** Null when no attempt has worked yet */
  summary: string | null;
  writtenAt: number | null;
  /** What the day looked like then (`dayFingerprint`) */
  fingerprint: string;
  /** The last attempt, failed ones included, so refreshing the page can't repeat a failing call either */
  triedAt: number;
  failed: boolean;
}

// In localStorage, so a refresh or a second tab doesn't cost a new AI call.
// The key of an entry is the account, day and language it was written for.
type Saved = Record<string, Briefing>;

function readSaved(): Saved {
  try {
    return (JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Saved | null) ?? {};
  } catch {
    return {};
  }
}

/** Keeps the other language of the same account and day; everything older is dropped. */
function save(owner: string, briefing: Briefing) {
  const accountAndDay = owner.slice(0, owner.lastIndexOf(":") + 1);
  const kept = Object.entries(readSaved()).filter(([key]) => key.startsWith(accountAndDay));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...Object.fromEntries(kept), [owner]: briefing }));
  } catch {
    // storage blocked: it just won't survive a reload
  }
}

/** On sign-out: the summary names the user's own tasks, so it doesn't stay in the browser. */
export const forgetDailyBriefing = () => localStorage.removeItem(STORAGE_KEY);

interface Options {
  /** False until the day's data is loaded, or when there is nothing to write about */
  enabled: boolean;
  fingerprint: string;
  nextTaskId?: string;
}

/** Neura's words about today: written at most once an hour by itself, or when `refresh` is called. */
export function useDailyBriefing({ enabled, fingerprint, nextTaskId }: Options) {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const { language } = useLanguage();
  const userId = session?.user?.id;
  const owner = `${userId}:${format(new Date(), "yyyy-MM-dd")}:${language}`;
  const queryKey = ["daily-briefing", owner];

  const query = useQuery({
    queryKey,
    queryFn: async (): Promise<Briefing> => {
      let briefing: Briefing;
      try {
        const { data } = await api.post<{ summary: string }>("/assistant", {
          mode: "daily_plan",
          nextTaskId,
          clientDate: format(new Date(), "yyyy-MM-dd"),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          language,
        });
        briefing = { summary: data.summary, writtenAt: Date.now(), fingerprint, triedAt: Date.now(), failed: false };
      } catch {
        // kept as a result, not an error: the last summary stays, and the hour counts from this attempt
        const last = queryClient.getQueryData<Briefing>(queryKey);
        briefing = { summary: last?.summary ?? null, writtenAt: last?.writtenAt ?? null, fingerprint: last?.fingerprint ?? fingerprint, triedAt: Date.now(), failed: true };
      }
      save(owner, briefing);
      return briefing;
    },
    enabled: enabled && !!userId,
    initialData: () => readSaved()[owner],
    initialDataUpdatedAt: () => readSaved()[owner]?.triedAt,
    staleTime: AUTO_EVERY,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const briefing = query.data;

  return {
    summary: briefing?.summary ?? null,
    writtenAt: briefing?.writtenAt ? new Date(briefing.writtenAt) : null,
    /** The day has changed since it was written */
    changed: !!briefing?.summary && briefing.fingerprint !== fingerprint,
    isWriting: query.isFetching,
    failed: !!briefing?.failed,
    refresh: () => void query.refetch(),
  };
}
