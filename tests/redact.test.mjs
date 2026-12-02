import { test } from "node:test";
import assert from "node:assert/strict";
import { redact } from "../src/lib/assistant/redact.ts";

const cases = [
  ["mail me at jane.doe+jobs@example.co.uk", "mail me at [email]"],
  ["call +91 98765 43210 today", "call [phone] today"],
  ["or 098765-43210", "or [phone]"],
  ["US (415) 555-0123", "US [phone]"],
  ["see https://x.io/a?token=abc123&page=2", "see https://x.io/a?token=[redacted]&page=2"],
  ["what did he build in 2024?", "what did he build in 2024?"],
  ["5.8 years, 40+ apps, 250 students", "5.8 years, 40+ apps, 250 students"],
  ["Kafka at 1,100 producers", "Kafka at 1,100 producers"],
];

for (const [input, expected] of cases) {
  test(`redact: ${input}`, () => assert.equal(redact(input), expected));
}
