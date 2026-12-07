import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLATEWISE_TEST_PORT ?? 3067);
const baseURL = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 75_000,
  expect: { timeout: 12_000 },
  reporter: "list",
  use: {
    ...devices["Pixel 7"],
    defaultBrowserType: "chromium",
    channel: "chrome",
    baseURL,
    reducedMotion: "reduce",
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port " + port,
    url: baseURL,
    timeout: 55_000,
    reuseExistingServer: true,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
  },
});
