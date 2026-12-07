/**
 * Reads the owner's ?me= switch (instrumentation-client.ts). Copy-paste debris around the value is
 * ignored, so a link copied out of a chat or a doc still works: "1`" from code formatting, "1." or
 * "1)" from a sentence, quotes. Live failure, 7 Dec: three visits arrived as ?me=1` and were counted.
 *
 *   "out" — opt this browser out of PostHog
 *   "in"  — clear the opt-out
 *   null  — no switch, or a value that isn't one
 */
export function ownerSwitch(value: string | null): "out" | "in" | null {
  if (value === null) return null;
  const digits = value.replace(/[^01]/g, "");
  return digits === "1" ? "out" : digits === "0" ? "in" : null;
}
