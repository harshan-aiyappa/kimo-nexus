import { defineConfig } from "@playwright/test";

// E2E against a production build. PostHog gets a dummy token and every /ingest request is
// intercepted in the browser (see e2e/), so tests never send data to the real project.
const PORT = 3107;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Uses the installed Google Chrome; no browser download needed locally.
    channel: process.env.CI ? undefined : "chrome",
    acceptDownloads: true,
    // posthog-js also treats navigator.webdriver (true under automation) as a bot.
    launchOptions: { args: ["--disable-blink-features=AutomationControlled"] },
    // posthog-js drops events from bot-like user agents ("HeadlessChrome"), so tests present
    // as a normal desktop Chrome. The site's own bot filter stays on for real traffic.
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
  },
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    env: {
      NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: "phc_e2e_dummy_token_not_real",
      NEXT_PUBLIC_POSTHOG_HOST: "https://us.i.posthog.com",
      // No model key and no Redis: Ask answers from local data, deterministically.
      OPENROUTER_API_KEY: "",
      UPSTASH_REDIS_REST_URL: "",
      KV_REST_API_URL: "",
    },
  },
});
