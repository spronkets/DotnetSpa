import { defineConfig, devices } from '@playwright/test';

const clients = [
  ['angular', 'DotnetSpa.AngularClient', 4200],
  ['react', 'DotnetSpa.ReactClient', 5173],
  ['svelte', 'DotnetSpa.SvelteClient', 5174],
  ['vue', 'DotnetSpa.Vue3Client', 5175],
] as const;

export default defineConfig({
  testDir: './tests',
  forbidOnly: Boolean(process.env.CI),
  workers: 4,
  use: {
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
  },
  projects: clients.map(([name, , port]) => ({
    name,
    use: { baseURL: `http://localhost:${port}` },
  })),
  webServer: clients.map(([name, cwd, port]) => ({
    name,
    command: 'npm run dev',
    cwd,
    url: `http://localhost:${port}/dashboard`,
    reuseExistingServer: !process.env.CI,
  })),
});
