import { env } from "@/config/env";

// Both speak the OpenAI chat format, so only the URL and the key differ
const PROVIDERS = {
  groq: { url: "https://api.groq.com/openai/v1/chat/completions", apiKey: env.GROQ_API_KEY },
  openrouter: { url: "https://openrouter.ai/api/v1/chat/completions", apiKey: env.OPENROUTER_API_KEY },
};

interface ModelSpec {
  id: string;
  provider: keyof typeof PROVIDERS;
  noJsonMode?: boolean; // doesn't accept response_format
}

// Limits per model (your org): 30 RPM, 1K RPD, 8K TPM, 200K TPD — each model has its own quota.
const MODEL_POOL: ModelSpec[] = [
  { provider: "groq", id: "openai/gpt-oss-120b" },
  { provider: "groq", id: "openai/gpt-oss-20b" },
  { provider: "groq", id: "qwen/qwen3.8-27b" }, // preview model — may be discontinued without notice
  // Fallbacks only (about 50 free requests a day, shared), so they stay at the end
  { provider: "openrouter", id: "google/gemma-4-26b-a4b-it:free" },
  { provider: "openrouter", id: "nvidia/nemotron-3.5-super-vl:free" },
  { provider: "openrouter", id: "nvidia/nemotron-3.5-lightning:free", noJsonMode: true },
  { provider: "openrouter", id: "z-ai/glm-5.3:free" }, // often congested, so last
];

const REQUEST_TIMEOUT_MS = 25_000;
// Groq counts requested completion tokens toward TPM, so keep this modest.
const MAX_COMPLETION_TOKENS = 1500;
const MAX_TOOL_RESULT_CHARS = 6000;
const SHORT_WAIT_MAX_MS = 3000; // wait + retry same model only if the limit resets this fast
const DEFAULT_COOLDOWN_MS = 15_000;
const MAX_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const BAD_KEY_COOLDOWN_MS = 10 * 60_000;
const APPROX_TOKEN_WARN = 6000; // warn when a single request nears the 8K TPM cap

// ---------- Errors ----------

/** A failure that is worth trying on another model. */
class RetryableModelError extends Error {
  cooldownMs: number;
  waitable: boolean;
  constructor(message: string, cooldownMs = 0, waitable = false) {
    super(message);
    this.cooldownMs = cooldownMs;
    this.waitable = waitable;
  }
}

/** Thrown when every model is rate-limited / unavailable right now. */
export class AssistantBusyError extends Error {
  retryAfterSec: number;
  constructor(retryAfterSec: number) {
    super(`All assistant models are busy. Retry in ~${retryAfterSec}s`);
    this.retryAfterSec = retryAfterSec;
  }
}

/** The caller's signal was aborted (the user pressed Stop). */
export class AssistantCancelledError extends Error {
  constructor() {
    super("Cancelled");
  }
}

// ---------- Model rotation + cooldowns ----------

let rotationCursor = 0;
// Spreads the load over the Groq models; the others are never a first choice
function getModelOrder(): ModelSpec[] {
  const groq = MODEL_POOL.filter((m) => m.provider === "groq");
  const rest = MODEL_POOL.filter((m) => m.provider !== "groq");
  const start = rotationCursor % groq.length;
  rotationCursor++;
  return [...groq.slice(start), ...groq.slice(0, start), ...rest];
}

// model -> epoch ms until which we skip it (set from 429 retry-after etc.)
const cooldownUntil = new Map<string, number>();
const isCoolingDown = (model: string) => (cooldownUntil.get(model) ?? 0) > Date.now();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function soonestRetrySec(): number {
  const waits = MODEL_POOL.map((m) => (cooldownUntil.get(m.id) ?? 0) - Date.now()).filter((w) => w > 0);
  return waits.length ? Math.ceil(Math.min(...waits) / 1000) : 5;
}

// ---------- Types ----------

interface ToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

type GroqMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

// ---------- Helpers ----------

// Converts Gemini-style [{ functionDeclarations: [...] }] into OpenAI/Groq-style tools,
// so task-tools.service.ts and habit-tools.service.ts stay untouched.
function toGroqTools(tools?: any[]) {
  if (!tools) return undefined;
  return tools.flatMap((group) =>
    (group.functionDeclarations ?? []).map((fn: any) => ({
      type: "function",
      function: {
        name: fn.name,
        description: fn.description,
        parameters: fn.parameters ?? { type: "object", properties: {} },
      },
    }))
  );
}

function serializeToolResult(result: any): string {
  const json = JSON.stringify(result ?? null);
  return json.length > MAX_TOOL_RESULT_CHARS
    ? json.slice(0, MAX_TOOL_RESULT_CHARS) + '… [truncated]'
    : json;
}

// Qwen may include <think>…</think> reasoning in content; never show it to the user.
function cleanReply(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}

// ---------- Single model call ----------

type ToolChoice = "auto" | "none";

/** Extra body fields for one-shot calls (JSON mode, a smaller token budget). */
interface CallOptions {
  maxTokens?: number;
  temperature?: number;
  json?: boolean;
  signal?: AbortSignal;
  /** Leave out the scarce fallback models (nice-to-have calls) */
  groqOnly?: boolean;
}

async function callGroqModel(
  { id: model, provider, noJsonMode }: ModelSpec,
  messages: GroqMessage[],
  tools?: any[],
  toolChoice: ToolChoice = "auto",
  options: CallOptions = {},
) {
  const { url, apiKey } = PROVIDERS[provider];
  if (!apiKey) throw new RetryableModelError(`${model} skipped: no ${provider} API key`);
  const maxTokens = options.maxTokens ?? MAX_COMPLETION_TOKENS;

  let res: Awaited<ReturnType<typeof fetch>>;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options.temperature ?? 0.6,
        ...(provider === "groq" ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens }),
        ...(options.json && !noJsonMode ? { response_format: { type: "json_object" } } : {}),
        // gpt-oss models reason by default; "low" saves tokens/latency (don't send to Qwen)
        ...(provider === "groq" && model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
        ...(tools?.length ? { tools, tool_choice: toolChoice } : {}),
      }),
      signal: AbortSignal.any([AbortSignal.timeout(REQUEST_TIMEOUT_MS), ...(options.signal ? [options.signal] : [])]),
    });
  } catch (err) {
    if (options.signal?.aborted) throw new AssistantCancelledError();
    // Network error or timeout
    throw new RetryableModelError(`${model} network/timeout: ${(err as Error).message}`, 5_000);
  }

  if (res.ok) {
    // the time limit also covers reading the answer
    const data: any = await res.json().catch((err: Error) => {
      if (options.signal?.aborted) throw new AssistantCancelledError();
      throw new RetryableModelError(`${model} unreadable answer: ${err.message}`, 5_000);
    });
    // OpenRouter can answer 200 with only an error inside
    if (!data.choices?.length) throw new RetryableModelError(`${model} returned no answer`, 5_000);
    return data;
  }

  const text = await res.text();

  if (res.status === 429) {
    const sec = parseFloat(res.headers.get("retry-after") ?? "");
    const ms = Number.isFinite(sec)
      ? Math.min(Math.ceil(sec * 1000), MAX_COOLDOWN_MS)
      : DEFAULT_COOLDOWN_MS;
    throw new RetryableModelError(`${model} rate limited (retry in ~${Math.ceil(ms / 1000)}s)`, ms, true);
  }
  if (res.status === 413) {
    // Request exceeds this model's TPM — another model may have a fresh window
    throw new RetryableModelError(`${model} request too large (413)`, 0);
  }
  if (res.status >= 500) {
    throw new RetryableModelError(`${model} server error (${res.status})`, 5_000);
  }
  if (res.status === 404) {
    throw new RetryableModelError(`${model} not available on this account`, 10 * 60_000);
  }
  if (res.status === 400 && text.includes("tool_use_failed")) {
    throw new RetryableModelError(`${model} produced a malformed tool call`, 0);
  }
  if (res.status === 401 || res.status === 402 || res.status === 403) {
    console.error(`[assistant] ${provider} refused the API key (${res.status}): ${text}`);
    throw new RetryableModelError(`${model} skipped: ${provider} key problem`, BAD_KEY_COOLDOWN_MS);
  }

  throw new Error(`${provider} API error (${model}): ${res.status} ${text}`);
}

// ---------- Fallback across models ----------

async function callGroqWithFallback(
  order: ModelSpec[],
  messages: GroqMessage[],
  tools?: any[],
  toolChoice?: ToolChoice,
  options?: CallOptions,
) {
  for (const spec of order) {
    const model = spec.id;
    if (isCoolingDown(model) || (options?.groqOnly && spec.provider !== "groq")) continue;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const data = await callGroqModel(spec, messages, tools, toolChoice, options);
        return { data, modelUsed: model };
      } catch (err) {
        if (!(err instanceof RetryableModelError)) throw err; // config/bad-request errors: fail fast

        console.warn(`[assistant] ${err.message}`);

        // Limit resets almost immediately → wait and retry this same model once
        if (err.waitable && err.cooldownMs <= SHORT_WAIT_MAX_MS && attempt === 0) {
          await sleep(err.cooldownMs + 100);
          continue;
        }
        if (err.cooldownMs > 0) cooldownUntil.set(model, Date.now() + err.cooldownMs);
        break; // next model
      }
    }
  }

  throw new AssistantBusyError(soonestRetrySec());
}

// ---------- Public API ----------

// The pool with one model moved to the front (sort is stable, so the rest keep their order)
const startingWith = (id: string) =>
  [...MODEL_POOL].sort((a, b) => Number(b.id === id) - Number(a.id === id));

// The small model first: one-shot calls don't need the big one, and it has its own quota
const JSON_MODEL_ORDER = startingWith("openai/gpt-oss-20b");

/** One call, no tools, a JSON object back (quick capture). Throws AssistantBusyError like the chat. */
export async function runJsonCompletion({
  systemPrompt,
  userPrompt,
  maxTokens = 700,
  groqOnly,
}: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  groqOnly?: boolean;
}): Promise<unknown> {
  const messages: GroqMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];
  const { data, modelUsed } = await callGroqWithFallback(JSON_MODEL_ORDER, messages, undefined, undefined, {
    maxTokens,
    temperature: 0.1,
    json: true,
    groqOnly,
  });
  console.log(`[json] ${modelUsed} tokens=${data.usage?.total_tokens ?? "?"}`);

  const text = cleanReply(data.choices?.[0]?.message?.content ?? "")
    .replace(/^```(?:json)?\s*|\s*```$/g, "");
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * The tool loop of one turn. Returns the model's reply ("" when it had nothing to say). Tool results
 * are the caller's to keep: when this throws (busy, cancelled), whatever already ran has still happened.
 */
export async function runAssistantTurn({
  systemPrompt,
  userPrompt,
  getTools,
  executeTool,
  onRound,
  finishedReply,
  objection,
  signal,
  maxToolRounds = 6,
}: {
  systemPrompt: string;
  userPrompt: string;
  /** Read before every round: a tool call can make more tools available for the next one. */
  getTools: () => any[];
  executeTool: (name: string, args: any) => Promise<any>;
  /** Called before each model call */
  onRound?: (round: number) => void;
  /** Checked after a round's tools ran: a text ends the turn without another model call */
  finishedReply?: () => string | null;
  /** What is wrong with a final reply, if anything; the model gets one chance to put it right */
  objection?: (reply: string) => string | null;
  signal?: AbortSignal;
  maxToolRounds?: number;
}): Promise<string> {
  const messages: GroqMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];
  let currentOrder = getModelOrder();
  let objected = false;

  for (let round = 0; round < maxToolRounds; round++) {
    if (signal?.aborted) throw new AssistantCancelledError();
    onRound?.(round);

    const groqTools = toGroqTools(getTools());
    const approxTokens = Math.ceil(
      (JSON.stringify(messages).length + JSON.stringify(groqTools ?? []).length) / 3.5
    );
    if (approxTokens > APPROX_TOKEN_WARN) {
      console.warn(`[assistant] request ≈${approxTokens} tokens — close to the 8K TPM limit`);
    }

    // The last round has to end in words
    const toolChoice: ToolChoice = round === maxToolRounds - 1 ? "none" : "auto";
    const { data, modelUsed } = await callGroqWithFallback(currentOrder, messages, groqTools, toolChoice, { signal });
    // Stick with the winning model for the remaining rounds, others stay as fallbacks
    currentOrder = startingWith(modelUsed);

    console.log(
      `[assistant] ${modelUsed} round=${round} tokens=${data.usage?.total_tokens ?? "?"}`
    );

    const msg = data.choices?.[0]?.message;
    const toolCalls: ToolCall[] = msg?.tool_calls ?? [];
    if (toolCalls.length === 0) {
      const text = cleanReply(msg?.content ?? "");
      const problem = objected ? null : objection?.(text);
      if (!problem || round === maxToolRounds - 1) return text;
      objected = true;
      messages.push({ role: "assistant", content: text }, { role: "user", content: problem });
      continue;
    }

    // Echo the assistant message with ALL its tool_calls, then answer each one
    messages.push({ role: "assistant", content: msg.content ?? null, tool_calls: toolCalls });

    for (const call of toolCalls) {
      if (signal?.aborted) throw new AssistantCancelledError();
      let args: any = {};
      try {
        args = JSON.parse(call.function.arguments || "{}") ?? {};
      } catch {
        /* malformed args → run with {} and let the tool report its own error */
      }

      let result: any;
      try {
        result = await executeTool(call.function.name, args);
      } catch (err) {
        console.error(`[assistant] tool ${call.function.name} failed:`, err);
        result = { error: "Tool execution failed." };
      }
      messages.push({ role: "tool", tool_call_id: call.id, content: serializeToolResult(result) });
    }

    const reply = finishedReply?.();
    if (reply) return reply;
  }

  return "";
}
