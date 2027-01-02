// Playwright is installed globally in the render environment; only what render.ts uses is declared here.
declare module "playwright" { export type Page = any; export type Browser = any; export const chromium: { launch(o?: unknown): Promise<any> }; }
