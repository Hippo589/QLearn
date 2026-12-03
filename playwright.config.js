import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: {
    baseURL: 'http://127.0.0.1:4173/qlearn-proof/',
    channel: 'chrome',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort --base /qlearn-proof/',
    url: 'http://127.0.0.1:4173/qlearn-proof/',
  },
});
