// Free-tier providers sometimes finish the text and then hold the stream open: on 2026-12-03 an eval
// answer had its first token at 3 s, ~60 output tokens, and closed at 32 s. Once text is flowing, a
// read that brings nothing for this long is treated as the end of the answer.
export const STREAM_IDLE_MS = 8_000;

export const IDLE = Symbol("idle");

/** Resolves with the read, or with IDLE if nothing arrives within `ms`. Never leaves a timer behind. */
export async function readOrIdle<T>(read: Promise<T>, ms: number): Promise<T | typeof IDLE> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const idle = new Promise<typeof IDLE>((resolve) => {
    timer = setTimeout(() => resolve(IDLE), ms);
  });
  try {
    return await Promise.race([read, idle]);
  } finally {
    clearTimeout(timer);
  }
}
