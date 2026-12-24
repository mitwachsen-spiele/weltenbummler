// Nachthimmel: wo die Sterne stehen und wo die Sternschnuppe gerade ist (rein, ohne DOM), dazu die Zeichnung auf das
// Canvas, das man hereinreicht (`drawNightSky`, gerufen von `Renderer.nightSky` in mitwachsen-render.ts, gleich für 2D
// und 3D: die Ebene darüber). Überall stehen nachts 46 Sterne und eine Mondsichel am Himmel. Eine Welt kann einen klareren Himmel mitbringen (`View2D.stars`, Wüste seit #217 Aufgabe 12): mehr Sterne,
// die ersten 46 stehen wie überall, die übrigen kleiner dazwischen; dazu einmal je Nacht eine stumme Sternschnuppe, ein
// Stück nach dem Einschlafen, wenn die gute Nacht verklungen ist. Bei reduzierter Bewegung funkelt nichts und keine
// Schnuppe zieht. Gleiche Zahl, gleiche Sterne.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Wetter, Abend, Sternenhimmel und Gute Nacht)

import { hash } from '../../lib/games/rng';
import { GAME_COLORS } from '../../data/games/mitwachsen';
import { BEDTIME } from './mitwachsen-bedtime';

/** So viele Sterne stehen überall am Nachthimmel */
export const STARS = 46;

/** Ein Stern: Lage im Bild (0 … 1, nur im oberen Teil), groß oder klein, Phase des Funkelns */
export type Star = { x: number; y: number; big: boolean; phase: number };

/** Bis so weit hinab (Anteil der Höhe) stehen Sterne */
const TOP = 0.7;

/**
 * Die ersten `count` Sterne: die 46 wie seit jeher (jeder dritte groß), dahinter weitere aus dem Hash, kleiner (jeder
 * siebte groß), damit kein Raster entsteht
 */
export function starsOf(count: number): Star[] {
  const out: Star[] = [];
  for (let i = 0; i < count; i++)
    out.push(
      i < STARS
        ? { x: ((i * 7919) % 1000) / 1000, y: (((i * 104729) % 1000) / 1000) * TOP, big: i % 3 === 0, phase: i }
        : {
            x: (hash(11, i) % 1000) / 1000,
            y: ((hash(12, i) % 1000) / 1000) * TOP,
            big: i % 7 === 0,
            phase: hash(13, i) % 628,
          },
    );
  return out;
}

/**
 * Die Sternschnuppe: ms nach Beginn der Nacht (`from`, nach der guten Nacht, die höchstens `BEDTIME.from` +
 * `BEDTIME.max` s dauert, und einer Pause), so lange zieht sie (`ms`), von `a` nach `b` (Anteile des Bilds), mit einem
 * Schweif von `tail` ihres Wegs
 */
export const SHOOTING = {
  from: (BEDTIME.from + BEDTIME.max) * 1000 + 1500,
  ms: 1400,
  a: [0.18, 0.1] as const,
  b: [0.52, 0.3] as const,
  tail: 0.3,
} as const;

/** Wo die Sternschnuppe gerade ist: Kopf und Ende des Schweifs (Anteile des Bilds) und wie hell (0 … 1); sonst null */
export function shootingAt(
  since: number,
): { head: readonly [number, number]; end: readonly [number, number]; alpha: number } | null {
  const t = (since - SHOOTING.from) / SHOOTING.ms;
  if (t < 0 || t >= 1) return null;
  const { a, b } = SHOOTING;
  const at = (q: number) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q] as const;
  // sie leuchtet weich auf und verlischt am Ende
  const alpha = Math.min(1, t / 0.15, (1 - t) / 0.35);
  return { head: at(t), end: at(Math.max(0, t - SHOOTING.tail)), alpha };
}

/** Was die Nacht von der Szene braucht */
type NightScene = { width: number; height: number; zoom: number; now: number; night: number; reduced: boolean };

/**
 * Nacht auf `ctx`: dunkelblau über allem, die Sterne (funkeln, außer bei reduzierter Bewegung), mit einem klareren Himmel
 * (`clear`, `View2D.stars`) mehr und, `since` ms nach Beginn der Nacht, die Sternschnuppe; zuletzt die Mondsichel
 */
export function drawNightSky(
  ctx: CanvasRenderingContext2D,
  sc: NightScene,
  clear: { readonly count: number; readonly shooting?: true } | undefined,
  since: number,
) {
  ctx.globalAlpha = sc.night;
  ctx.fillStyle = GAME_COLORS.night;
  ctx.fillRect(0, 0, sc.width, sc.height);
  ctx.fillStyle = GAME_COLORS.star;
  starsOf(clear?.count ?? STARS).forEach((star, i) => {
    const twinkle = sc.reduced ? 1 : 0.5 + 0.5 * Math.sin(sc.now / 600 + star.phase);
    const s = (i < STARS ? (star.big ? 4 : 2) : star.big ? 3 : 2) * sc.zoom;
    ctx.globalAlpha = sc.night * (0.4 + 0.6 * twinkle);
    ctx.fillRect(Math.round(star.x * sc.width), Math.round(star.y * sc.height), s, s);
  });
  const shot = clear?.shooting && !sc.reduced ? shootingAt(since) : null;
  if (shot) {
    // Kopf hell, der Schweif aus Pixeln wird nach hinten blasser
    const n = 14;
    const s = Math.max(2, Math.round(2 * sc.zoom));
    for (let k = 0; k <= n; k++) {
      const q = k / n;
      const x = shot.end[0] + (shot.head[0] - shot.end[0]) * q;
      const y = shot.end[1] + (shot.head[1] - shot.end[1]) * q;
      ctx.globalAlpha = sc.night * shot.alpha * q;
      ctx.fillRect(Math.round(x * sc.width), Math.round(y * sc.height), k === n ? 2 * s : s, k === n ? 2 * s : s);
    }
  }
  // Mondsichel aus zwei Rechtecken
  ctx.globalAlpha = sc.night;
  ctx.fillStyle = GAME_COLORS.star;
  const mx = sc.width * 0.82,
    my = sc.height * 0.16,
    r = 22 * sc.zoom;
  ctx.fillRect(mx - r, my - r, 0.8 * r, 2 * r);
  ctx.fillRect(mx - 0.2 * r, my + 0.4 * r, 1.2 * r, 0.6 * r);
  ctx.globalAlpha = 1;
}
