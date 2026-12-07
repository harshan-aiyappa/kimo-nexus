import { PostHog } from "posthog-node";
import type { Caller } from "@/lib/assistant/caller";

type AiGeneration = {
  distinctId: string | null;
  traceId: string;
  sessionId: string | null;
  /** Who asked: site visitor, script/API, eval run or opted-out browser (src/lib/assistant/caller.ts). */
  caller: Caller;
  model: string;
  /** The visitor's question only, already redacted. Never the system prompt or knowledge. */
  question: string;
  output: string;
  latencyMs: number;
  timeToFirstTokenMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  /** From OpenRouter's usage.cost (credits; 1 credit = $1). */
  costUsd?: number;
  /** OpenRouter's finish_reason ("stop", "length", "error", …). */
  finishReason?: string;
  /** Characters of hidden reasoning streamed; reasoning still spends max_tokens. */
  reasoningChars?: number;
  /** Set when the generation failed or produced no visible answer. */
  error?: string;
};

let posthogClient: PostHog | null | undefined;
let hasWarnedMissingConfig = false;

function getPostHogClient(): PostHog | null {
  if (posthogClient !== undefined) return posthogClient;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
  if (!token || !host) {
    if (!hasWarnedMissingConfig && process.env.NODE_ENV !== "production") {
      hasWarnedMissingConfig = true;
      const missingVariable = token ? "NEXT_PUBLIC_POSTHOG_HOST" : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
      console.warn(
        `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
      );
    }
    posthogClient = null;
    return posthogClient;
  }

  posthogClient = new PostHog(token, {
    host,
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2000,
    fetchRetryCount: 0,
    enableExceptionAutocapture: true,
    privacyMode: false,
  });
  return posthogClient;
}

/** Sends completed OpenRouter generations without allowing analytics failures to affect the response. */
export async function captureAiGeneration(generation: AiGeneration) {
  try {
    // An opted-out browser has said no to analytics; honour it on the server too.
    if (generation.caller === "opted_out") return;
    const posthog = getPostHogClient();
    if (!posthog) return;

    posthog.capture({
      // Visitors without the browser SDK (blocked, or API callers) are still traced: the trace id
      // is a random per-request value, and no person profile is ever created.
      distinctId: generation.distinctId ?? generation.traceId,
      event: "$ai_generation",
      properties: {
        $ai_trace_id: generation.traceId,
        $ai_session_id: generation.sessionId,
        caller: generation.caller,
        $ai_model: generation.model,
        $ai_provider: "openrouter",
        $ai_input: [{ role: "user", content: generation.question }],
        $ai_output_choices: [{ role: "assistant", content: generation.output }],
        $ai_latency: generation.latencyMs / 1000,
        $ai_stream: true,
        ...(generation.timeToFirstTokenMs !== undefined ? { $ai_time_to_first_token: generation.timeToFirstTokenMs / 1000 } : {}),
        ...(generation.inputTokens !== undefined ? { $ai_input_tokens: generation.inputTokens } : {}),
        ...(generation.outputTokens !== undefined ? { $ai_output_tokens: generation.outputTokens } : {}),
        ...(generation.costUsd !== undefined ? { $ai_total_cost_usd: generation.costUsd } : {}),
        ...(generation.finishReason ? { $ai_stop_reason: generation.finishReason } : {}),
        ...(generation.reasoningChars ? { reasoning_chars: generation.reasoningChars } : {}),
        $ai_is_error: Boolean(generation.error),
        ...(generation.error ? { $ai_error: generation.error } : {}),
        // Anonymous by design: never create a person profile for a visitor.
        $process_person_profile: false,
      },
    });
    await posthog.flush().catch(() => {});
  } catch {
    // AI observability must never alter the assistant response when PostHog is unavailable.
  }
}
