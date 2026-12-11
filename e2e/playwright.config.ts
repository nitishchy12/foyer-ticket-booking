import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 45_000,
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ["json", { outputFile: "test-results/results.json" }],
  ],
  use: {
    baseURL: "http://127.0.0.1:4175",
    viewport: { width: 1440, height: 1000 },
    timezoneId: "Asia/Kolkata",
    reducedMotion: "reduce",
  },
  webServer: [
    {
      command: "npm start",
      cwd: "../apps/api",
      url: "http://127.0.0.1:4101/ready",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --host 127.0.0.1 --port 4175 --strictPort",
      cwd: "../apps/web",
      url: "http://127.0.0.1:4175",
      reuseExistingServer: false,
    },
  ],
});
