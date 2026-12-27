import { api } from "@/lib/api";
import i18n from "@/i18n/i18n";
import type { RunEvent } from "@/features/assistant/types/agent";

/** The request was refused before it started (rate limit, still busy…). `message` is for the user. */
export class RunRefusedError extends Error {}

/**
 * Posts a request and reports each event as it arrives (NDJSON). Uses fetch because axios can't read
 * a response piece by piece in the browser; the address and the session cookie are the API client's.
 */
export async function streamRun(body: object, onEvent: (event: RunEvent) => void) {
  const res = await fetch(`${api.defaults.baseURL}/assistant/stream`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    const answer = await res.json().catch(() => null);
    throw new RunRefusedError(answer?.message ?? answer?.error ?? i18n.t("assistant.unreachable"));
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  for (;;) {
    const { value, done } = await reader.read();
    const lines = (rest + (value ?? "")).split("\n");
    rest = done ? "" : lines.pop()!;
    for (const line of lines) if (line.trim()) onEvent(JSON.parse(line) as RunEvent);
    if (done) return;
  }
}
