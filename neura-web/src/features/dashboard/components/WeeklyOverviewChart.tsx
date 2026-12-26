import { useMemo } from "react";
import { Activity } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import { Bar, Line, ComposedChart, XAxis, YAxis, CartesianGrid } from "recharts";


import { eachDayOfInterval, format, isSameDay, parseISO, startOfDay } from "date-fns";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useFocusSessions } from "@/features/focus/hooks/useFocusSessions";
import { useHabits } from "@/features/habits/hooks/useHabits";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const dateKey = (d: Date) => format(d, "yyyy-MM-dd");

function WeeklyOverviewChart({ className }: { className?: string }) {
  const { t } = useTranslation();
  const chartConfig = {
    focusMinutes: { label: t("dashboard.weekly.focusMinutes"), color: "var(--chart-3)" },
    habitPercent: { label: t("dashboard.weekly.habitPercent"), color: "var(--chart-2)" },
  } satisfies ChartConfig;
  const today = startOfDay(new Date());
  const { data: habitsData, isPending: habitsPending } = useHabits(
    "week",
    today
  );
  const { data: sessionsData, isPending: sessionsPending } = useFocusSessions(
    "week",
    undefined,
    1,
    200 // grab enough of the week's sessions to aggregate client-side
  );

  const chartData = useMemo(() => {
    if (!habitsData) return [];

    const days = eachDayOfInterval({
      start: parseISO(habitsData.rangeStart),
      end: parseISO(habitsData.rangeEnd),
    });

    const activeHabits = habitsData.habits.filter((h) => !h.isArchived);

    return days.map((day) => {
      const key = dateKey(day);

      const focusMinutes = Math.round(
        (sessionsData?.sessions ?? [])
          .filter((s) => isSameDay(new Date(s.startTime), day))
          .reduce((sum, s) => sum + s.duration, 0) / 60
      );

      const habitPercent =
        activeHabits.length > 0
          ? Math.round(
              (activeHabits.filter((h) => h.entries.includes(key)).length /
                activeHabits.length) *
                100
            )
          : 0;

      return {
        date: format(day, "EEE"),
        focusMinutes,
        habitPercent,
      };
    });
  }, [habitsData, sessionsData]);

  const isPending = habitsPending || sessionsPending;
  const totalFocus = chartData.reduce((sum, d) => sum + d.focusMinutes, 0);

  return (
    <SectionCard
      icon={<Activity className="size-4 text-muted-foreground" />}
      title={t("dashboard.weekly.title")}
      description={t("dashboard.weekly.minutesThisWeek", { count: totalFocus })}
      className={cn("h-full", className)}
      contentClassName="flex flex-col"
    >
      {isPending ? (
        <div className="min-h-44 md:min-h-[220px] flex-1 animate-pulse rounded-lg bg-muted/60" />
      ) : (
        // absolute, so the chart fills the card without holding the row open
        <div className="relative min-h-44 md:min-h-[220px] flex-1">
          <ChartContainer config={chartConfig} className="absolute inset-0 aspect-auto">
            <ComposedChart data={chartData}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
              />
              <YAxis
                yAxisId="left"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
                width={30}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
                width={30}
                domain={[0, 100]}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                yAxisId="left"
                dataKey="focusMinutes"
                fill="var(--color-focusMinutes)"
                radius={[4, 4, 0, 0]}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="habitPercent"
                stroke="var(--color-habitPercent)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </ChartContainer>
        </div>
      )}
    </SectionCard>
  );
}

export default WeeklyOverviewChart;