import type { AgentState, ChatMessage, MentionRef, Activity, Proposal, RunEvent, RunPhase } from "@/features/assistant/types/agent";
import type { AssistantMode } from "@/features/assistant/lib/modes";

/** A request in progress. Only the server's events move it, so nothing shown is simulated. */
export interface Run {
  runId: string;
  /** The user's message */
  messageId: string;
  conversationId: string | null;
  question: string;
  mode: AssistantMode;
  references?: MentionRef[];
  phase: RunPhase;
  activities: Activity[];
  stopping?: boolean;
}

/** Which state may follow which. Anything else is ignored, so contradictory states can't show up. */
const NEXT: Record<AgentState, readonly AgentState[]> = {
  idle: ["understanding"],
  understanding: ["retrieving_context", "planning", "executing", "awaiting_approval", "completed", "failed", "cancelled", "idle"],
  retrieving_context: ["planning", "executing", "awaiting_approval", "completed", "failed", "cancelled", "idle"],
  planning: ["retrieving_context", "executing", "awaiting_approval", "completed", "failed", "cancelled", "idle"],
  awaiting_approval: ["executing", "understanding", "cancelled", "idle"],
  executing: ["planning", "retrieving_context", "awaiting_approval", "completed", "failed", "cancelled", "idle"],
  completed: ["understanding", "executing", "idle"],
  failed: ["understanding", "executing", "idle"],
  cancelled: ["understanding", "idle"],
};

export const transition = <S extends AgentState>(from: S, to: S): S => (NEXT[from].includes(to) ? to : from);

/** The run after one server event. */
export function reduceRun(run: Run, event: RunEvent): Run {
  switch (event.type) {
    case "start":
      return { ...run, conversationId: event.conversation.id };
    case "phase":
      return { ...run, phase: transition(run.phase, event.phase) };
    case "activity": {
      const known = run.activities.some((a) => a.id === event.activity.id);
      return {
        ...run,
        activities: known
          ? run.activities.map((a) => (a.id === event.activity.id ? event.activity : a))
          : [...run.activities, event.activity],
      };
    }
    default:
      return run;
  }
}

/** The one state to show for a conversation: what's running now, else how its last answer ended. */
export function agentStateOf({ run, applying, last, proposal }: {
  run: Run | null;
  /** An approved proposal is being carried out */
  applying: boolean;
  last?: ChatMessage;
  /** The last message's proposal */
  proposal?: Proposal;
}): AgentState {
  if (run) return run.phase;
  if (applying || proposal?.status === "executing") return "executing";
  if (!last || last.role === "user") return "idle";
  if (last.cancelled) return "cancelled";
  if (last.error) return "failed";
  if (proposal) {
    const byStatus = { draft: "awaiting_approval", completed: "completed", partial: "failed", failed: "failed", rejected: "cancelled" } as const;
    return byStatus[proposal.status];
  }
  if (last.actions?.length) return last.actions.every((a) => a.result?.error) ? "failed" : "completed";
  return "idle";
}

export const isRunning = (state: AgentState) =>
  state === "understanding" || state === "retrieving_context" || state === "planning" || state === "executing";
