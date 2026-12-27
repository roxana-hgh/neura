import type { AgentState } from "@/features/assistant/types/agent";

export type SignalState = "idle" | "listening" | "understanding" | "thinking" | "working" | "completed" | "attention";

/** What the mark does in each agent state. */
export const SIGNAL_OF: Record<AgentState, SignalState> = {
  idle: "idle",
  understanding: "understanding",
  retrieving_context: "thinking",
  planning: "thinking",
  awaiting_approval: "attention",
  executing: "working",
  completed: "completed",
  failed: "attention",
  cancelled: "idle",
};
