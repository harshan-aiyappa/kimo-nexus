import { SeverityNumber } from "@opentelemetry/api-logs";
import { after } from "next/server";
import { posthogLogProvider } from "../../instrumentation";

type LogAttributes = Record<string, string | number | boolean>;

// This dedicated logger is the only source routed to the PostHog OTLP exporter.
const posthogLogger = posthogLogProvider?.getLogger("kimo-nexus.posthog-exporter");

export function emitPostHogLog(message: string, attributes: LogAttributes = {}) {
  posthogLogger?.emit({
    body: message,
    severityNumber: SeverityNumber.INFO,
    attributes,
  });
}

export function schedulePostHogLogFlush() {
  after(() => posthogLogProvider?.forceFlush().catch(() => {}));
}
