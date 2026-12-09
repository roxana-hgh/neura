/** Quick capture: what `POST /capture/parse` returns and `POST /capture/commit` takes. */
export type CaptureKind = "task" | "reminder" | "event" | "shopping" | "idea" | "note";

export interface CaptureShoppingItem {
  name: string;
  quantity?: number;
  unit?: string;
}

export interface CaptureItem {
  /** Client-only key for React lists; stripped before commit */
  key: string;
  kind: CaptureKind;
  title: string;
  /** yyyy-MM-dd, local */
  date?: string;
  /** HH:mm, local */
  time?: string;
  location?: string;
  details?: string;
  priority?: "low" | "medium" | "high";
  /** Task tag, e.g. "Read later", "Meal" */
  tag?: string;
  /** Shopping list name */
  list?: string;
  items?: CaptureShoppingItem[];
}

export interface CaptureParseResponse {
  /** The text was a question for the assistant, not something to save */
  ask: boolean;
  items: Omit<CaptureItem, "key">[];
}
