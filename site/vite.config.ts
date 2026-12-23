import { defineConfig } from 'vitest/config';
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'serve' && !isPreview ? '/' : process.env.VITE_BASE_PATH || '/dev-digest-ai-marketplace/',
  test: { environment: 'jsdom', setupFiles: ['./src/test-setup.ts'], include: ['src/**/*.test.{ts,tsx}'] },
}));
