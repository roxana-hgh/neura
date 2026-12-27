/** What a request is: free text ("custom") or a quick action the server has its own instruction for. */
export type AssistantMode =
  | "custom"
  | "plan_day" | "next_up" | "find_time" | "review_overdue" | "reschedule_overdue" | "plan_week" | "habit_checkin" | "wrap_up"
  | "weekly_review" | "goal_coach" | "sort_brainstorms" | "connect_dots";
