// Werkzeug der Bildraten-Messungen im Stand (kein Gate): die fertige Seite (dist/) auf einem Port ausliefern, die erste
// neue Welt auf Seed 1 festlegen und im Stand messen, wie oft ein Bild kommt (requestAnimationFrame) und wie lange das
// Zeichnen dauert (3D: `World3D.stats`, 2D: `Renderer.draw`). Aus der See-Probe der Wasserwelt (scripts/measure-wasser.ts,
// #235 W0) gelöst für die Pilz-Probe des Pilzwalds (scripts/measure-pilze.ts, #298 PZ0); spätere Messungen nehmen es mit.
import { spawn } from 'node:child_process';
import type { BrowserContext, Page } from '@playwright/test';

type Stats = { frames: number; ms: number; maxMs: number };
type El = { gl3d: { stats: Stats } | null; renderer: { draw(...a: unknown[]): unknown } };
type Probe = { __gaps: number[]; __stop: boolean; __draw: Stats };

/** Was eine Messung im Stand liefert: Bilder je Sekunde, Abstände (Median, 95 %, längster) und Zeit im Zeichnen */
export type Still = { fps: number; p50: number; p95: number; max: number; renderMs: number; maxRenderMs: number };

/** Die fertige Seite auf `port` ausliefern (e2e/serve.ts), bis sie antwortet; zurück kommt das Ende */
export async function serve(port: number): Promise<() => void> {
  const server = spawn(process.execPath, ['e2e/serve.ts'], {
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`http://localhost:${port}`)).ok) return () => server.kill();
    } catch {
      /* noch nicht da */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  server.kill();
  throw new Error('Server kommt nicht');
}

/** Seed 1: Die erste neue Welt bekommt den Seed aus crypto.getRandomValues */
export const seedOne = (ctx: BrowserContext) =>
  ctx.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });

/** Im Stand `ms` lang messen, im Spiel `larmic-mitwachsen` der Seite `page` */
export async function still(page: Page, ms: number): Promise<Still> {
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => {
    const el = node as unknown as El;
    if (el.gl3d) Object.assign(el.gl3d.stats, { frames: 0, ms: 0, maxMs: 0 });
    const w = window as unknown as Probe;
    // 2D: Zeit in `Renderer.draw` je Bild (wie `World3D.stats` in 3D)
    w.__draw = { frames: 0, ms: 0, maxMs: 0 };
    if (!el.gl3d) {
      const r = el.renderer;
      const draw = r.draw.bind(r);
      r.draw = (...a: unknown[]) => {
        const t0 = performance.now();
        const out = draw(...a);
        const took = performance.now() - t0;
        if (!w.__stop)
          Object.assign(w.__draw, {
            frames: w.__draw.frames + 1,
            ms: w.__draw.ms + took,
            maxMs: Math.max(w.__draw.maxMs, took),
          });
        return out;
      };
    }
    w.__gaps = [];
    w.__stop = false;
    let last = performance.now();
    const loop = (t: number) => {
      w.__gaps.push(t - last);
      last = t;
      if (!w.__stop) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  const t0 = Date.now();
  await page.waitForFunction((until) => Date.now() >= until, t0 + ms, { polling: 200, timeout: ms + 60_000 });
  const secs = (Date.now() - t0) / 1000;
  return game.evaluate((node, s) => {
    const el = node as unknown as El;
    const w = window as unknown as Probe;
    w.__stop = true;
    const gaps = w.__gaps.slice(2).sort((a, b) => a - b);
    const q = (p: number) => gaps[Math.min(gaps.length - 1, Math.floor(p * gaps.length))] ?? 0;
    const st = el.gl3d?.stats ?? w.__draw;
    return {
      fps: +(gaps.length / s).toFixed(1),
      p50: +q(0.5).toFixed(1),
      p95: +q(0.95).toFixed(1),
      max: +(gaps.at(-1) ?? 0).toFixed(1),
      renderMs: +(st.ms / Math.max(1, st.frames)).toFixed(2),
      maxRenderMs: +st.maxMs.toFixed(1),
    };
  }, secs);
}
