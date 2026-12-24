// Wetter, Abend, Sternenhimmel und Gute Nacht der Wüstenwelt „Sandwelt“ (#217 Aufgabe 12, Entwurf „Wetter, Abend und
// Gute Nacht“ auf der Seite wuestenwelt.html) – rein, ohne DOM und Three.js: wo und wann. Welches Wetter gerade ist,
// sagt der Kern (`weatherLook` mit der Gegend `sand`, mitwachsen-weather.ts: Sonne 75 %, sanfter Sandwind 25 %, nie
// Regen, nie Sandsturm). Hier steht, wo im sanften Sandwind die Körner über den Sand hüpfen und flache Sandschleier am
// Boden entlangziehen: nur über freiem Sand der Wüste (nie auf Wegen, Pflaster, Platten, Treppe und Vorplatz der
// Pyramide, nie auf einem Ding, nie unter dem Zelt), nie auf dem Feld der Figur oder gleich neben ihm, klein und flach
// am Boden: Der Wind verdeckt nie die Figur, die Wege oder den Eingang der Pyramide. Abends legt sich der Wind, nachts
// weht er nicht. Dazu die gute Nacht im Zeltbett (ein Bild, ein Geräusch, ein Satz): das Zelt leuchtet von innen (die
// Laterne unter dem First, ab dem Abend, die ganze Nacht), einmal ein leiser Windhauch in den Palmwedeln (`HAUCH`), der
// Fennek rollt sich ein (`curls`, Modell aus den Modellen der Wüste). Der Satz „Gute Nacht, kleine Oase.“ steht zum
// Vorlesen in src/data/games/worlds/sand/mitwachsen-sand-saetze.ts. Den klaren Sternenhimmel mit der Sternschnuppe
// zeichnet der Kern (`View2D.stars`, mitwachsen-night-sky.ts). Alles stumm bis auf den Windhauch; nur Bild, nichts wird
// gespeichert; gleiche Welt, gleicher Tag, gleiche Zeit: gleiches Bild. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Aufgabe 12)

import { hash } from '../../../../lib/games/rng';
import type { State } from '../../mitwachsen-state';
import { weatherLook } from '../../mitwachsen-weather';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';

/**
 * Maße des Sandwinds: Körner bis `reach` Felder um die Figur, höchstens `grains`; jedes hüpft in einer Runde von
 * `round` ms (dazu je Korn bis `spread` ms) `drift` Felder mit dem Wind nach rechts, `hops` flache Sprünge bis `hop`
 * Blöcke hoch; flache Sandschleier am Boden höchstens `wisps`, je Runde `wispRound` ms und `wispDrift` Felder weit; frei
 * bleibt bis `clear` Felder um die Figur (in jeder Richtung)
 */
export const SANDWIND = {
  reach: 7,
  grains: 28,
  round: 2600,
  spread: 1400,
  drift: 2.6,
  hops: 3,
  hop: 0.2,
  wisps: 8,
  wispRound: 4200,
  wispDrift: 3.4,
  clear: 1,
} as const;

/** Steht die Figur in der Wüste? */
export const inSand = (world: World, s: Pick<State, 'player'>) =>
  world.realm(Math.round(s.player.x), Math.round(s.player.y)) === 'sand';

/**
 * Wie stark der sanfte Sandwind dort weht, wo die Figur ist (0 … 1, aus dem Kern, weich überblendet); in der
 * Dämmerung der Nacht legt er sich, nachts weht er nicht. Null außerhalb der Wüste
 */
export function sandSky(
  world: World,
  s: Pick<State, 'player' | 'tick' | 'dayStart' | 'day'>,
  night = 0,
): { wind: number } | null {
  if (!inSand(world, s)) return null;
  const look = weatherLook(world.seed, s.day, s.tick - s.dayStart, 'sand');
  return { wind: (look.sandwind ?? 0) * Math.max(0, 1 - night / 0.6) };
}

/**
 * Freier Sand: Boden aus Sand in der Wüste, nichts darauf, nicht fest, nicht unter dem Zelt, kein Tor und kein Port.
 * Wege, Pflaster des Vorplatzes, Platte und Treppe der Pyramide sind kein Sand (oder tragen ein Ding)
 */
export function openSand(world: World, x: number, y: number): boolean {
  const c = world.cell(x, y);
  return world.realm(x, y) === 'sand' && c.ground === 'sand' && !c.solid && !c.deco && !c.roof && !c.gate && !c.portal;
}

/** Liegt das Feld (x, y) bei der Figur (px, py), wo der Wind nichts zeigt? */
export const nearFigure = (x: number, y: number, px: number, py: number) =>
  Math.max(Math.abs(Math.round(x) - Math.round(px)), Math.abs(Math.round(y) - Math.round(py))) <= SANDWIND.clear;

/**
 * Wo Korn `i` im Sandwind gerade ist (Feld, Höhe über dem Boden): Jede Runde liegt es woanders um die Figur (`px`,
 * `py`), hüpft in flachen Bögen mit dem Wind nach rechts und sinkt am Ende in den Sand; `fade` 0 … 1 (weich am Anfang
 * und am Ende der Runde)
 */
export function grainAt(i: number, now: number, px: number, py: number) {
  const period = SANDWIND.round + (hash(i, 61, 7) % SANDWIND.spread);
  const t = now + (hash(i, 62, 7) % period);
  const round = Math.floor(t / period);
  const q = (t % period) / period;
  const span = 2 * SANDWIND.reach + 1;
  const x = Math.round(px) - SANDWIND.reach - 1 + (hash(i, round, 63) % span) + q * SANDWIND.drift;
  const y = Math.round(py) - SANDWIND.reach + (hash(i, round, 64) % span) + 0.15 * Math.sin(q * 5 + i);
  const lift = SANDWIND.hop * (0.6 + (hash(i, round, 65) % 5) / 10) * Math.abs(Math.sin(q * Math.PI * SANDWIND.hops));
  return { x, y, lift, fade: Math.min(1, q / 0.15, (1 - q) / 0.15) };
}

/** Wo Sandschleier `i` gerade ist (Feld): flach am Boden, zieht mit dem Wind nach rechts */
export function wispAt(i: number, now: number, px: number, py: number) {
  const period = SANDWIND.wispRound + (hash(i, 71, 7) % 1600);
  const t = now + (hash(i, 72, 7) % period);
  const round = Math.floor(t / period);
  const q = (t % period) / period;
  const span = 2 * SANDWIND.reach + 1;
  const x = Math.round(px) - SANDWIND.reach - 2 + (hash(i, round, 73) % span) + q * SANDWIND.wispDrift;
  const y = Math.round(py) - SANDWIND.reach + (hash(i, round, 74) % span);
  return { x, y, fade: Math.min(1, q / 0.25, (1 - q) / 0.25) };
}

/**
 * Gute Nacht im Zeltbett: ein einziger leiser Windhauch in den Palmwedeln, G4 gleitet weich hinab zu E4, darunter ganz
 * leise G3 (Sinus, Pentatonik)
 */
export const HAUCH: readonly Scored[] = [
  [392, 1.1, 'sine', 0.022, 329.63 / 392, 0],
  [196, 0.9, 'sine', 0.01, 1, 0.1],
];

/** Schläft die Figur im Zeltbett der Oase? */
export const asleepInSand = (world: World, s: Pick<State, 'sleeping' | 'player'>) =>
  s.sleeping && inSand(world, s) && !!world.homes.sand;
