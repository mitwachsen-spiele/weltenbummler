// Bild und Ton des Abbaus einer Portal-Plattform (#187 Aufgabe E2; Regeln: mitwachsen-abbau.ts), gleich für 2D und 3D:
// eine kurze, ruhige Szene von `RAZE_MS`. Ein Tier der Welt (`CARRIER`: Pinguin, Tok, Pünktchen, der alte Specht, ein
// Wolkenalpaka) kommt von der Seite, die von der Figur abgewandt ist, an die Plattform, nimmt die Steine auf (sie stapeln
// sich auf seinem Kopf, die Plattform zieht sich zur Mitte zusammen), trägt sie weg, dreht sich zur Figur und winkt (hüpft zweimal)
// und wird klein, bis es weg ist. Währenddessen wachsen an der Stelle Blumen in den Farben der Welt (`meadowVoxels`). Das
// Tier ist ein Körper wie die der Fahrzeuge (`RideBody`), nur Bild: Es steht nirgends im Weg und zählt nirgends. Bei
// reduzierter Bewegung kommt kein Tier: Die Plattform blendet in `FADE_MS` aus, die Blumen ein. Nach dem Laden ist
// Abgebautes einfach Wiese, ohne Szene. Ton: ein einziger sanfter, fallender Zweiklang beim Beginn (`RAZE_SCORE`), kein
// Dauerton.
// Spezifikation: docs/specs/mitwachsen.md (Regel 9a „Portal-Plattformen“, Abbau)

import { THEME_COLORS, SPECIES, type Point } from '../../data/games/mitwachsen';
import { CARRIER } from '../../data/games/mitwachsen-abbau';
import { PORTALS, type PortalId } from '../../data/games/mitwachsen-portals';
import type { Dir, Part } from '../../lib/games/front';
import { razeKey, worldOfPortal, type PlatformSide } from './mitwachsen-abbau';
import type { RideBody } from './mitwachsen-ride-view';
import type { Scored } from './sfx';

/** So lange dauert die Szene (ms), bei reduzierter Bewegung das Ausblenden */
export const RAZE_MS = 4000;
export const FADE_MS = 800;
/** Ablauf der Szene (ms ab Beginn): herankommen, aufnehmen, wegtragen, winken, klein werden */
export const RAZE_STEPS = { come: 800, lift: 2200, carry: 3200, wave: 3800 } as const;
/** So weit (Felder von der Mitte) kommt das Tier her, steht beim Aufnehmen und trägt die Steine hin */
const FROM = 4;
const RIM = 1.7;
const AWAY = 5;
/** Höchstens so viele Steine auf dem Kopf */
const STACK = 3;

/**
 * Ein Zweiklang beim Beginn des Abbaus: C5, dann G4, weich und leise (so leise wie das Freuen des Funkelfreunds), kein
 * Ton wiederholt sich, nichts im Takt
 */
export const RAZE_SCORE: readonly Scored[] = [
  [523.25, 0.14, 'sine', 0.035, 1, 0],
  [392, 0.2, 'sine', 0.03, 1, 0.15],
];

/**
 * Wie weit der Abbau einer Plattform im Bild ist: `k` 0 … 1 (so viel der Plattform ist weg, sie wird so viel kleiner), `g` 0 … 1 (so weit sind die
 * Blumen gewachsen), `fade`: ausblenden statt schrumpfen (reduzierte Bewegung). Plattformen ohne Eintrag: abgebaut ganz
 * Wiese, sonst ganz Plattform
 */
export type RazeFrame = { k: number; g: number; fade: boolean };

/**
 * Eine laufende Szene: Plattform, Beginn, Mitte, Richtung, aus der das Tier kommt (`away`; keine: kein Platz für das Tier,
 * die Plattform schwindet ohne es), wo die Figur stand (`fig`)
 */
type Scene = {
  id: PortalId;
  side: PlatformSide;
  since: number;
  centre: Point;
  away: Point | undefined;
  fig: Point;
  fade: boolean;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Schwinden der Plattform und Wachsen der Blumen zur Zeit `t` (ms) einer Szene */
export function razeFrame(t: number, fade: boolean): RazeFrame {
  if (fade) return { k: clamp(t / FADE_MS), g: clamp(t / FADE_MS), fade };
  const { come, lift } = RAZE_STEPS;
  return { k: clamp((t - come) / (lift - 200 - come)), g: clamp((t - (come + lift) / 2) / 1200), fade };
}

/** Teile eines Modells um `s` vergrößert (Lage und Maße; Farben und Feinheit bleiben) */
const scaled = (parts: readonly Part[], s: number): Part[] =>
  parts.map((p) => [p[0] * s, p[1] * s, p[2] * s, p[3] * s, p[4] * s, p[5] * s, ...p.slice(6)] as unknown as Part);

const dirOf = (dx: number, dy: number): Dir =>
  Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';

/** Der Abbau im Bild: merkt sich, wann welche Plattform zu sinken begann, und zeichnet das Tier, das die Steine trägt */
export class RazeLook {
  private seen: Set<string> | null = null; // abgebaute Plattformen beim letzten Bild (null: noch keins, nach dem Laden)
  private scenes: Scene[] = [];

  /**
   * Eine andere Welt (ein anderer Spielstand) wurde geladen: Was dort schon abgebaut ist, ist beim nächsten Bild ohne
   * Szene Wiese, auch wenn ihre Liste die der vorigen Welt enthält
   */
  reset() {
    this.seen = null;
    this.scenes = [];
  }

  /**
   * Neues Bild: Plattformen, die seit dem letzten Bild abgebaut wurden, beginnen ihre Szene; was beim ersten Bild schon
   * abgebaut war (Laden) oder fehlt (eine andere Welt), ist ohne Szene Wiese. `centre`: Mitte einer Plattform; `player`:
   * wo die Figur steht; `open`: Kann man auf (x, y) stehen, und ist es erkundet? Das Tier kommt von der Seite (quer zum
   * Blick der Figur, so bleibt es im Bild), wo es Platz hat, sonst von hinten. Liefert je laufender Szene, wie weit sie ist
   */
  frame(
    razed: readonly string[],
    centre: (id: PortalId, side: PlatformSide) => Point | undefined,
    player: { x: number; y: number },
    now: number,
    reduced: boolean,
    open: (x: number, y: number) => boolean = () => true,
  ): ReadonlyMap<string, RazeFrame> {
    if (!this.seen || [...this.seen].some((k) => !razed.includes(k))) {
      this.seen = new Set(razed);
      this.scenes = [];
    }
    for (const key of razed) {
      if (this.seen.has(key)) continue;
      this.seen.add(key);
      const [id, side] = key.split(':') as [PortalId, PlatformSide];
      const c = centre(id, side);
      if (!c) continue;
      const away = comeFrom(c, player, open);
      this.scenes.push({ id, side, since: now, centre: c, away, fig: [player.x, player.y], fade: reduced });
    }
    this.scenes = this.scenes.filter((s) => now - s.since < (s.fade ? FADE_MS : RAZE_MS));
    return new Map(this.scenes.map((s) => [razeKey(s.id, s.side), razeFrame(now - s.since, s.fade)]));
  }

  /** Das Tier jeder laufenden Szene (bei reduzierter Bewegung und ohne Platz keins), auf dem Boden dort (`h`) */
  bodies(h: (x: number, y: number) => number, now: number): RideBody[] {
    const out: RideBody[] = [];
    for (const s of this.scenes) {
      const away = s.away;
      if (s.fade || !away) continue; // reduziert oder ohne Platz: kein Tier
      const body = carrierAt({ ...s, away }, now - s.since, h);
      if (body) out.push(body);
    }
    return out;
  }
}

/**
 * Aus welcher Richtung (Einheitsvektor von der Mitte) das Tier kommt: quer zur Linie von der Figur zur Plattform, auf
 * der Seite, wo es dort, wo es herkommt und hinträgt, stehen kann (`open`); sonst von der Figur abgewandt, wenn es dort
 * stehen kann. Sonst keine (etwa auf einem Wolkenkissen am Rand, ringsum Himmel): Dann kommt kein Tier, die Plattform
 * schwindet allein, wie ohne Modell
 */
export function comeFrom(
  c: Point,
  player: { x: number; y: number },
  open: (x: number, y: number) => boolean,
): Point | undefined {
  const [dx, dy] = [c[0] - player.x, c[1] - player.y];
  const len = Math.hypot(dx, dy);
  const u: Point = len > 0.5 ? [dx / len, dy / len] : [0, 1];
  const fits = (d: Point) => [FROM, AWAY].every((r) => open(Math.round(c[0] + d[0] * r), Math.round(c[1] + d[1] * r)));
  const ways: Point[] = [[-u[1], u[0]], [u[1], -u[0]], u];
  return ways.find(fits);
}

/** Das tragende Tier einer Szene zur Zeit `t` (ms): Lage, Blick, Steine auf dem Kopf, Hüpfen, Größe */
export function carrierAt(
  s: Pick<Scene, 'id' | 'side' | 'centre' | 'fig'> & { away: Point },
  t: number,
  h: (x: number, y: number) => number,
): RideBody | undefined {
  const gate = worldOfPortal(s.id);
  if (!gate || t < 0 || t >= RAZE_MS) return undefined;
  const species = CARRIER[gate];
  const sp = SPECIES[species];
  const model = sp.solo ?? sp.parts;
  if (!model.length) return undefined; // ohne Modell (Paket fehlt): nur die Plattform schwindet
  const { come, lift, carry, wave } = RAZE_STEPS;
  const [cx, cy] = s.centre;
  const at = (r: number): Point => [cx + s.away[0] * r, cy + s.away[1] * r];
  const ease = (a: number) => a * a * (3 - 2 * a);
  let r = FROM + (RIM - FROM) * ease(Math.min(1, t / come)); // so weit von der Mitte
  let look: Point = [-s.away[0], -s.away[1]]; // zur Plattform
  let hop = 0;
  let stack = 0;
  let size = 1;
  if (t < come) {
    // kommt heran
  } else if (t < lift) {
    stack = Math.min(STACK, 1 + Math.floor(((t - come) / (lift - come)) * STACK));
    hop = 0.06 * Math.abs(Math.sin(((t - come) / 350) * Math.PI)); // bückt sich und hebt
  } else if (t < carry) {
    r = RIM + (AWAY - RIM) * ease((t - lift) / (carry - lift));
    look = s.away; // trägt fort
    stack = STACK;
  } else {
    r = AWAY;
    look = [s.fig[0] - (cx + s.away[0] * r), s.fig[1] - (cy + s.away[1] * r)]; // dreht sich zur Figur und winkt
    stack = STACK;
    if (t < wave) hop = 0.18 * Math.abs(Math.sin(((t - carry) / (wave - carry)) * 2 * Math.PI));
    else size = 1 - Math.ceil(((t - wave) / (RAZE_MS - wave)) * 3) / 3; // in drei Stufen klein, dann weg
  }
  if (size <= 0) return undefined;
  const [x, y] = at(r);
  const body = scaled(model, sp.scale * size);
  const top = body.reduce((m, p) => Math.max(m, p[2] + p[5]), 0);
  const { side: stone, top: face } = THEME_COLORS[PORTALS[s.id].theme];
  const stones: Part[] = Array.from({ length: stack }, (_, i) => [
    -0.14 * size,
    -0.15 * size + (i % 2) * 0.03,
    top + i * 0.11 * size,
    0.28 * size,
    0.3 * size,
    0.1 * size,
    stone,
    face,
  ]);
  return {
    id: `abbau:${razeKey(s.id, s.side)}`,
    key: `abbau:${species}:${stack}:${size.toFixed(2)}`,
    x,
    y,
    z: h(Math.round(x), Math.round(y)) + hop,
    dir: dirOf(look[0], look[1]),
    yaw: Math.atan2(look[1], look[0]),
    parts: [...body, ...stones],
  };
}
