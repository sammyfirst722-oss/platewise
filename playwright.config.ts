import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 35_000,
  reporter: "list",
  use: {
    ...devices["Pixel 7"],
    defaultBrowserType: "chromium",
    channel: "chrome",
    baseURL: "http://127.0.0.1:3067",
    reducedMotion: "reduce",
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3067",
    url: "http://127.0.0.1:3067",
    timeout: 55_000,
    reuseExistingServer: true,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
  },
});
