import type { ToolContext } from "@/modules/assistant/tools/tool.utils";

/** Shapes stored in the conversation tables' JSON columns and sent to the web app (which mirrors them). */

export const ITEM_KINDS = [
  "task", "list", "event", "reminder", "habit", "goal", "note", "idea", "shopping", "focus",
] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/** A record the assistant actually read or that its answer names. `meta` is raw data; the client formats it. */
export interface Source {
  kind: ItemKind;
  id: string;
  title: string;
  /** The answer (or the proposed changes) names it; otherwise it was only looked at */
  cited: boolean;
  meta?: {
    date?: string; // yyyy-MM-dd
    time?: string; // HH:mm
    priority?: string;
    done?: boolean;
    progress?: number;
    text?: string;
  };
}

export type OperationStatus =
  | "draft" | "approved" | "executing" | "completed" | "failed" | "rejected" | "undone";
export type OperationError = "missing" | "changed" | "interrupted" | "invalid";

/** How to take a finished change back. Refused when the record changed after `stamp`. */
export interface Undo {
  type: "delete" | "restore";
  kind: ItemKind;
  id: string;
  stamp: string; // the record's updatedAt right after the change
  tool?: string; // restore: the update tool and the old values
  args?: Record<string, any>;
}

/** One proposed change: a real tool call that runs only once the user approves it. */
export interface Operation {
  id: string; // "op1", unique inside its proposal
  tool: string;
  args: Record<string, any>;
  kind: ItemKind;
  action: "create" | "update" | "delete";
  title: string;
  /** update / delete: the record's values when this was prepared, in the arguments' vocabulary */
  before?: Record<string, any>;
  /** Names behind ids in the arguments (listId → "Work") */
  labels?: Record<string, string>;
  /** Events at the same time */
  overlaps?: { title: string; time: string; endTime: string }[];
  status: OperationStatus;
  result?: any;
  error?: { code: OperationError; message: string };
  undo?: Undo;
}

export type ProposalStatus = "draft" | "executing" | "completed" | "partial" | "failed" | "rejected";

/** A data-changing tool call that already ran (simple, explicitly requested changes). */
export interface AppliedAction {
  name: string;
  args: any;
  result: any;
  undo?: Undo;
  undone?: boolean;
}

export type ActivityStatus = "active" | "done" | "failed";
/** One real step of a run: `key` is "read_workspace" or a tool's name; the client words it. */
export interface Activity {
  id: string;
  key: string;
  status: ActivityStatus;
  /** Records found, for lookups */
  count?: number;
}

export type RunPhase = "understanding" | "retrieving_context" | "planning" | "executing";

/** A change that couldn't be prepared. `past`: it would have started before now. */
export interface Refusal {
  /** Missing when the model only gave an id */
  title?: string;
  reason: "past" | "invalid";
}

export interface MessageData {
  // user messages: what to send again on a retry
  mode?: string;
  references?: { id: string; title: string; type: string }[];
  // assistant messages
  actions?: AppliedAction[];
  activities?: Activity[];
  sources?: Source[];
  proposalId?: string;
  error?: "busy" | "failed";
  cancelled?: boolean;
  /** Asked for, but refused while preparing the draft: whatever the reply says, these are not in it */
  refused?: Refusal[];
  /** Changes were made but the reply was cut short */
  interrupted?: boolean;
  capture?: { status: "review" | "saved" | "cancelled"; items: any[]; saved?: any[] };
}

export type RunEvent =
  | { type: "start"; conversation: { id: string; title: string } }
  | { type: "phase"; phase: RunPhase }
  | { type: "activity"; activity: Activity }
  | { type: "done"; message: unknown; proposal: unknown }
  | { type: "title"; id: string; title: string }
  | { type: "error"; error: "busy" | "failed"; message: unknown };

export type Emit = (event: RunEvent) => void;

export type { ToolContext };
