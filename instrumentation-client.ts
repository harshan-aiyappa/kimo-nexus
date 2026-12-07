import posthog from "posthog-js";
import { ownerSwitch } from "./src/lib/owner-switch";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();

if (token && host) {
  // Owner self-exclusion: open the site once with ?me=1 on each of your own browsers and phones;
  // ?me=0 undoes it. posthog-js keeps this one flag in localStorage even with memory persistence,
  // so it sticks, and only on devices that asked for it. The param leaves the address bar before
  // anything else runs, so a copied link can never opt a visitor out. Debris copied along with the
  // link ("?me=1`") is ignored, see src/lib/owner-switch.ts.
  const params = new URLSearchParams(window.location.search);
  const me = ownerSwitch(params.get("me"));
  if (params.has("me")) {
    const url = new URL(window.location.href);
    url.searchParams.delete("me");
    window.history.replaceState(window.history.state, "", url);
  }

  posthog.init(token, {
    // First-party proxy (next.config.ts rewrites) so ad-blockers don't drop events.
    api_host: "/ingest",
    ui_host: host.replace(".i.posthog.com", ".posthog.com"),
    defaults: "2026-08-30",
    // Privacy by default: nothing stored on the visitor's device (no cookies, no localStorage),
    // no session recordings, and no person profiles — visitors stay anonymous.
    persistence: "memory",
    disable_session_recording: true,
    person_profiles: "identified_only",
    capture_exceptions: true,
    debug: process.env.NODE_ENV === "development",
    // Runs before the first $pageview is sent, so an opted-out load sends nothing at all.
    loaded: (ph) => {
      if (me === "out") ph.opt_out_capturing();
      else if (me === "in") ph.clear_opt_in_out_capturing();
    },
  });

  // Résumé downloads: the strongest hiring signal on the site. One delegated listener covers
  // every download link (hero, nav, about, experience) without touching server components.
  document.addEventListener(
    "click",
    (e) => {
      const link = (e.target as Element | null)?.closest?.("a[download]");
      const href = link?.getAttribute("href") ?? "";
      if (!link || !href.toLowerCase().endsWith(".pdf")) return;
      posthog.capture("resume_downloaded", {
        file: href.split("/").pop(),
        placement: link.closest("section[id], header, nav, footer")?.getAttribute("id") ?? link.closest("header, nav, footer")?.tagName.toLowerCase() ?? "page",
      });
    },
    { capture: true },
  );

  // Freelance enquiries: the "Tell me about your project" link under Services.
  document.addEventListener(
    "click",
    (e) => {
      const link = (e.target as Element | null)?.closest?.("a[data-ph-freelance]");
      if (link) posthog.capture("freelance_enquiry_clicked", { placement: link.getAttribute("data-ph-freelance") ?? "services" });
    },
    { capture: true },
  );
} else if (process.env.NODE_ENV === "development") {
  const missingVariable = token ? "NEXT_PUBLIC_POSTHOG_HOST" : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
  console.error(
    `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
  );
}
