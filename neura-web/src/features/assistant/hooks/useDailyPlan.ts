// hooks/useDailyPlan.ts
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import i18n, { currentLanguage } from "@/i18n/i18n";

interface DailyPlanResponse {
  reply: string;
  actions: unknown[];
}

async function fetchDailyPlan() {
  const { data } = await api.post<DailyPlanResponse>("/assistant", {
    mode: "daily_plan",
    question: i18n.t("assistant.dailyPlanQuestion"),
    history: [],
    language: currentLanguage(),
  });
  return data.reply;
}

export function useDailyPlan() {
  return useMutation({
    mutationFn: fetchDailyPlan,
  });
}