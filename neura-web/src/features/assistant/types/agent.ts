import type { MentionType } from "@/features/assistant/lib/mentionItems";
import type { CaptureItem } from "@/features/assistant/types/capture";

/** What the API's assistant module stores and streams (mirrors `assistant.types.ts` there). */

/** What Neura is doing, as the user sees it. Exactly one at a time; see `lib/agentState.ts`. */
export type AgentState =
  | "idle"
  | "understanding"
  | "retrieving_context"
  | "planning"
  | "awaiting_approval"
  | "executing"
  | "completed"
  | "failed"
  | "cancelled";

/** The states the server reports while a request is running. */
export type RunPhase = Extract<AgentState, "understanding" | "retrieving_context" | "planning" | "executing">;

/** One real step of a run: `key` is "read_workspace", "propose_changes"… or a tool's name. */
export interface Activity {
  id: string;
  key: string;
  status: "active" | "done" | "failed";
  /** Records found, for lookups */
  count?: number;
}

export type ItemKind =
  | "task" | "list" | "event" | "reminder" | "habit" | "goal" | "note" | "idea" | "shopping" | "focus";

/** A saved record an answer is based on. */
export interface Source {
  kind: ItemKind;
  id: string;
  title: string;
  /** Named in the answer; otherwise it was only looked at */
  cited: boolean;
  meta?: { date?: string; time?: string; priority?: string; done?: boolean; progress?: number; text?: string };
}

export type FieldValue = string | number | boolean | null | undefined | unknown[];

export type OperationStatus = "draft" | "approved" | "executing" | "completed" | "failed" | "rejected" | "undone";

/** One proposed change. `args` is exactly what runs on approval. */
export interface Operation {
  id: string;
  tool: string;
  args: Record<string, FieldValue>;
  kind: ItemKind;
  action: "create" | "update" | "delete";
  title: string;
  /** update / delete: the record's current values, under the same names as `args` */
  before?: Record<string, FieldValue>;
  labels?: Record<string, string>;
  overlaps?: { title: string; time: string; endTime: string }[];
  status: OperationStatus;
  result?: ToolAction["result"];
  error?: { code: "missing" | "changed" | "interrupted" | "invalid"; message: string };
  /** Present when the change can be taken back */
  undo?: object;
}

export type ProposalStatus = "draft" | "executing" | "completed" | "partial" | "failed" | "rejected";

export interface Proposal {
  id: string;
  conversationId: string;
  status: ProposalStatus;
  title: string;
  summary: string | null;
  operations: Operation[];
}

interface ToolActionItem {
  id?: string;
  title: string;
  meta?: string;
  priority?: string;
  durationDays?: number | null;
  dueDate?: string | null;
}

/** A change that was made directly. */
export interface ToolAction {
  name: string; // see TOOL_ACTIONS
  args: Record<string, unknown>;
  result: {
    created?: ToolActionItem;
    updated?: ToolActionItem;
    deleted?: { id: string; title: string };
    habit?: string;
    date?: string;
    completed?: boolean;
    error?: string;
  };
  undo?: object;
  undone?: boolean;
}

export interface MentionRef {
  id: string;
  title: string;
  type: MentionType;
}

export interface CaptureState {
  status: "review" | "saved" | "cancelled";
  items: CaptureItem[];
  saved?: ToolAction[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  // user
  mode?: string;
  references?: MentionRef[];
  // assistant
  actions?: ToolAction[];
  activities?: Activity[];
  sources?: Source[];
  proposalId?: string;
  error?: "busy" | "failed";
  cancelled?: boolean;
  /** Asked for but not in the draft, whatever the reply says */
  refused?: { title?: string; reason: "past" | "invalid" }[];
  /** Something was changed or prepared, but the reply was cut short */
  interrupted?: boolean;
  capture?: CaptureState;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  excludedIds: string[];
  messages: ChatMessage[];
  proposals: Proposal[];
}

export interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
  preview: string;
}

/** One line of the `POST /assistant/stream` answer. */
export type RunEvent =
  | { type: "start"; conversation: { id: string; title: string } }
  | { type: "phase"; phase: RunPhase }
  | { type: "activity"; activity: Activity }
  | { type: "done"; message: ChatMessage; proposal: Proposal | null }
  | { type: "title"; id: string; title: string }
  | { type: "error"; error: "busy" | "failed"; message: ChatMessage | null };
