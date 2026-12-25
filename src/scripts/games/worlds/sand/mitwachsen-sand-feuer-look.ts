// Die sechs Feuerschalen vor der Pyramide im Bild (#217 Aufgabe 11, Regeln in mitwachsen-sand-fackeln.ts), gleich für 2D
// und 3D – rein, ohne DOM und Three.js. Säule aus hellem Sandstein, runde Bronzeschale (`bowlBoxes`); kalt mit goldenem
// Rand (Aktion), brennend mit echtem Feuer aus den Bausteinen des Kerns in den Farben der Wüste (mitwachsen-fire.ts:
// Zungen, die sich wiegen, ab und zu ein Funke; still bei reduzierter Bewegung), Glitzis Funke, der hineinfliegt, und
// ihre warmen Hände (`fackelBodies`). Töne (`fackelScore`): beim Anpusten ein weiches „wuff“, dann je Schale ein Ton
// höher (C4 D4 E4 G4 A4 C5); der Abzug des Sturms ein langes, leiser werdendes Rauschen, dann C4 E4 G4 C5 einmal; der
// Wind in der Türnische ein leises Rauschen; die wache Tür hell (C4, E4). Brennende Schalen, Glocke und Haufen sind
// stumm. Feuer nur in Schalen, ihre Felder sind fest, nichts tut weh, kein Rauch. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramide außen)

import type { Fine, Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import {
  FEUERSCHALEN as F,
  PYRAMIDE_COLORS as C,
  SAND_FIRE,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import type { Cell } from '../../mitwachsen-cell';
import { fireKit, stillFire, swayAt } from '../../mitwachsen-fire';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { leaving, litOf, puffAt, pyramidOf, warmAt, type Bowl } from './mitwachsen-sand-fackeln';
import { DOOR_AWAKE } from './mitwachsen-sand-orte';
import { body, clamp, mp, twinkle } from './mitwachsen-sand-pyramide-look';

const SCHALE: Fine = {};
const FIRE = fireKit(SAND_FIRE);
/** Flammen: ohne Muster und Schatten, nur die Spitze leuchtet weich */
const FLACH: Fine = { plain: true, noShadow: true };
const GLUT: Fine = { plain: true, noShadow: true, halo: true };

/* ---------- Feuerschalen (feste Quader) ---------- */

/** Maße einer Schale: an der Tür groß, am Weg klein */
const sizeOf = (big: boolean) => (big ? F.door : F.way);
/** Oberkante der Bronzeschale über dem Boden */
export const bowlTop = (big: boolean) => sizeOf(big).pillar + 0.24;

/**
 * Eine Feuerschale (Feld mit `note`: ihre Nummer, 0 und 1 an der Tür): Sockel, Säule aus hellem Sandstein mit
 * Kapitell, darauf eine runde Bronzeschale, die sich nach oben weitet (schmaler Fuß, Bauch, breiter Rand mit hellerer
 * Lippe; #217 Aufgabe 11d: vorher las man sie als gestapelte Kegel), darin dunkle Glut. Das Feuer und der goldene Rand
 * kommen als Körper
 */
export function bowlBoxes(c: Cell, x: number, y: number): Box[] {
  const s = sizeOf((c.note ?? 0) < 2);
  const [cx, cy, h] = [x + 0.5, y + 0.5, c.h];
  const [pw, b] = [s.bowl * 0.5, s.bowl];
  const top = h + s.pillar;
  /** ein Ring in der Breite `k` · b ab `z`, `hh` hoch: zwei Quader über Kreuz (achteckig, rund genug) */
  const ring = (k: number, z: number, hh: number, side: string, up: string): Box[] => [
    [cx - (b * k) / 2, cy - b * k * 0.35, z, b * k, b * k * 0.7, hh, side, up, undefined, SCHALE],
    [cx - b * k * 0.35, cy - (b * k) / 2, z, b * k * 0.7, b * k, hh, side, up, undefined, SCHALE],
  ];
  return [
    [cx - 0.36, cy - 0.36, h, 0.72, 0.72, 0.12, C.pillar[0], C.pillar[1], undefined, SCHALE],
    [cx - pw / 2, cy - pw / 2, h + 0.12, pw, pw, s.pillar - 0.2, C.pillar[0], C.pillar[1], undefined, SCHALE],
    [cx - pw * 0.65, cy - pw * 0.65, top - 0.08, pw * 1.3, pw * 1.3, 0.08, C.pillar[0], C.pillar[1], undefined, SCHALE],
    [cx - b * 0.17, cy - b * 0.17, top, b * 0.34, b * 0.34, 0.05, C.bronze[0], C.bronze[1], undefined, SCHALE],
    ...ring(0.62, top + 0.05, 0.06, C.bronze[0], C.bronze[1]),
    ...ring(0.86, top + 0.11, 0.07, C.bronze[0], C.bronze[1]),
    ...ring(1, top + 0.18, 0.06, C.bronze[1], C.lip),
    [cx - b * 0.36, cy - b * 0.36, top + 0.2, b * 0.72, b * 0.72, 0.045, C.coal, C.coal, undefined, SCHALE],
  ];
}

/** Wo Glitzi gerade ist (ihr Feld, wenn sie in der Nähe der Figur fliegt), sonst über der Figur */
function glitziAt(state: State, world: World): [number, number, number] {
  const { x: px, y: py } = state.player;
  const g = state.animals.find((a) => a.species === 'drache' && Math.max(Math.abs(a.x - px), Math.abs(a.y - py)) <= 6);
  if (g) return [g.x + 0.5, g.y + 0.5, world.cell(g.x, g.y).h + 1.3];
  return [px + 0.5, py + 0.5, world.cell(px, py).h + 2.4];
}

/**
 * Flamme einer Schale (#217 Aufgabe 11d: vorher las man drei gestufte Kegel, dann ein Bündel gelber Stäbe; Wunsch des
 * Vaters vom 24.12.2026 „Flammen nachziehen“: noch immer Stäbe): auf einem Bett aus Glut eine große Flammenzunge aus
 * dem Kern in der Mitte (`FIRE.flame`: unten breit, nach oben spitz, innen gelb, außen orange) und vier kleinere rundum
 * ohne Züngeln, verschieden hoch und deutlich niedriger (Review vom 24.12.2026: von der Platte las man sonst Türmchen), jede zu ihrer Zeit gewiegt und ein wenig höher oder tiefer (`f` 0 … 2); Größe `g` (0 … 1,5). Die
 * Spitzen flackern, der Fuß steht ruhig. Nur die Spitze der großen Zunge und ihr Züngeln leuchten weich (`HALOS`),
 * sonst läse sich das Feuer wie Gold
 */
const TONGUES: readonly [number, number, number, number][] = [
  // quer, vorn (Anteile der Schale), Höhe (Anteil der Flamme), Breite (Anteil von `wide`)
  [0, 0, 1.25, 0.68],
  [-0.21, 0.06, 0.62, 0.42],
  [0.21, -0.05, 0.7, 0.42],
  [0.04, 0.22, 0.55, 0.38],
  [-0.06, -0.22, 0.6, 0.38],
];
/** So viele Teile der Flamme leuchten weich: die Spitze der großen Zunge und ihr Züngeln */
export const HALOS = 2;
const FLAMES = new Map<string, readonly Part[]>();
/** Teile der Flamme einer Schale (an der Tür groß), Mitte unten bei (0, 0, 0); auch für die Postkarte */
export function flameParts(big: boolean, f: number, g: number): readonly Part[] {
  const k = `${big}:${f}:${g.toFixed(2)}`;
  let parts = FLAMES.get(k);
  if (parts) return parts;
  const s = sizeOf(big);
  const bed = s.bowl * 0.6;
  parts = [
    mp(-bed / 2, -bed / 2, 0, bed, bed, 0.05, SAND_FIRE.foot, SAND_FIRE.ember, FLACH),
    ...TONGUES.flatMap(([dx, dy, kt, kw], i) => {
      const tall = s.flame * kt * g * (1 + 0.08 * [0, 1, -1][(f + 2 * i) % 3]!);
      // die Zunge aus dem Kern an ihre Stelle in der Schale (Teile wie `mp`: erst −y, dann x)
      return FIRE.flame(tall, (f + i) % 3, s.wide * kw, -Math.sign(dy), i === 0).map((p): Part => [
        p[0] - dy * s.bowl,
        p[1] + dx * s.bowl,
        p[2],
        p[3],
        p[4],
        p[5],
        p[6],
        p[7],
        undefined,
        i === 0 && (p[6] === SAND_FIRE.tip || p[7] === SAND_FIRE.tip) ? GLUT : FLACH,
      ]);
    }),
  ];
  FLAMES.set(k, parts);
  return parts;
}

/** Wann ein Funke aus Schale `n` steigt (Runde und Fortschritt 0 … 1), null dazwischen: je Schale eigener Takt */
function sparkAt(n: number, now: number): { round: number; p: number } | null {
  const [every, jitter, life] = F.spark;
  const period = every + n * 211;
  const t = now + (hash(217, n, 11) % jitter);
  const round = Math.floor(t / period);
  const p = (t - round * period) / life;
  return p < 1 ? { round, p } : null;
}

/**
 * Der goldene Rand einer kalten Schale (Aktion: hier kannst du etwas tun, wie der Rand der Trittplatten): ein flacher
 * Ring am Boden rund um den Sockel, innen ein Sonnenbild aus vier kurzen Strahlen in Vanille
 */
const RING: Part[] = (() => {
  const [o, t, z] = [0.47, 0.07, 0.035];
  const sun = C.cap[1];
  return [
    mp(-o, -o, 0, 2 * o, t, z, ACTION_GOLD),
    mp(-o, o - t, 0, 2 * o, t, z, ACTION_GOLD),
    mp(-o, -o + t, 0, t, 2 * o - 2 * t, z, ACTION_GOLD),
    mp(o - t, -o + t, 0, t, 2 * o - 2 * t, z, ACTION_GOLD),
    mp(-0.03, -o + t + 0.02, 0, 0.06, 0.05, z * 0.6, sun),
    mp(-0.03, o - t - 0.07, 0, 0.06, 0.05, z * 0.6, sun),
    mp(-o + t + 0.02, -0.03, 0, 0.05, 0.06, z * 0.6, sun),
    mp(o - t - 0.07, -0.03, 0, 0.05, 0.06, z * 0.6, sun),
  ];
})();

/**
 * Die Feuerschalen je Bild: kalt der goldene Rand; brennend die Flamme (beim Anpusten springt sie nach Glitzis Funken
 * auf, beim Abzug des Sturms züngeln alle einmal hoch) und ab und zu ein Funke; Glitzis Funke unterwegs zur Schale; vor
 * einer brennenden Schale ihre warmen Hände (ein weiches Glimmen). Still: keine Funken, die Flammen wiegen sich nicht
 */
export function fackelBodies(state: State, world: World, at: RideAt): RideBody[] {
  const pyr = pyramidOf(world);
  if (!pyr) return [];
  const lit = litOf(state.packs);
  const still = stillFire(at);
  const tick = state.tick;
  const leave = leaving(tick, at.frac);
  const flare = leave !== undefined && leave < 0.15 ? 1 + 0.5 * Math.sin((leave / 0.15) * Math.PI) : 1;
  const out: RideBody[] = [];
  for (const b of pyr.bowls) {
    const [x, y] = [b.at[0] + 0.5, b.at[1] + 0.5];
    const z = world.cell(...b.at).h + bowlTop(b.big);
    const puff = puffAt(b.n, tick, at.frac);
    if (!lit.has(b.n)) {
      out.push(body(`sand:schale:rand:${b.n}`, 'sand:schale:rand', x, y, world.cell(...b.at).h + 0.005, RING));
      continue;
    }
    if (puff !== undefined && puff < 1) {
      out.push(...puffBodies(state, world, b, x, y, z, puff));
      continue;
    }
    const grow = puff !== undefined ? clamp(((puff - 1) * F.puff) / F.grow) : 1;
    const g = Math.round(grow * flare * 8) / 8;
    const f = swayAt(at.now, still, F.every, b.n * 157);
    out.push(body(`sand:flamme:${b.n}`, `sand:flamme:${b.big}:${f}:${g}`, x, y, z - 0.04, flameParts(b.big, f, g)));
    if (!still && !state.sleeping) {
      const sp = sparkAt(b.n, at.now);
      if (sp) {
        const lean = ((hash(217, b.n, sp.round) % 60) - 30) / 100;
        const k = Math.min(2, Math.floor(sp.p * 3));
        const parts = FIRE.ember(k);
        out.push(body(`sand:funke:${b.n}`, `sand:funke:${k}`, x + lean * sp.p, y, z + 0.5 + 1.2 * sp.p, parts));
      }
    }
  }
  const w = warmAt(tick, at.frac);
  const wb = w && pyr.bowls.find((b) => b.n === w.n);
  if (w && wb) {
    // Glitzi hält die Hände warm: zwischen Figur und Schale ein weiches, warmes Glimmen, das kommt und geht
    const [px, py] = [state.player.x + 0.5, state.player.y + 0.5];
    const [x, y] = [(px + wb.at[0] + 0.5) / 2, (py + wb.at[1] + 0.5) / 2];
    const s = Math.round(Math.sin(w.p * Math.PI) * 4) / 4;
    if (s > 0)
      out.push(
        body(
          'sand:warm',
          `sand:warm:${s}`,
          x,
          y,
          world.cell(state.player.x, state.player.y).h + 1,
          twinkle(C.puff[0], 0.16 * s),
        ),
      );
  }
  return out;
}

/** Glitzis Funke fliegt in einem Bogen von ihr in die Schale (fünf Funkeln hintereinander, in ihren Farben) */
function puffBodies(state: State, world: World, b: Bowl, x: number, y: number, z: number, p: number): RideBody[] {
  const [gx, gy, gz] = glitziAt(state, world);
  const out: RideBody[] = [];
  for (let i = 0; i < 5; i++) {
    const q = p - i * 0.07;
    if (q <= 0) continue;
    const arc = Math.sin(q * Math.PI) * 0.8;
    const color = C.puff[i % C.puff.length]!;
    out.push(
      body(
        `sand:puste:${b.n}:${i}`,
        `sand:puste:${color}`,
        gx + (x - gx) * q,
        gy + (y - gy) * q,
        gz + (z + 0.2 - gz) * q + arc,
        twinkle(color, i ? 0.07 : 0.1),
      ),
    );
  }
  return out;
}

/* ---------- Töne ---------- */

/** Je brennender Schale ein Ton höher: C4 D4 E4 G4 A4 C5 */
export const FACKEL_NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25] as const;
/** Der Akkord, wenn der Sturm fort ist: C4 E4 G4 C5 */
export const STURM_CHORD = [261.63, 329.63, 392, 523.25] as const;
/** So viele Sekunden nach dem Abzug klingt der Akkord (wenn die Haube sich aufgelöst hat) */
export const CHORD_AT = 7.2;

/**
 * Töne der Feuerschalen, des Winds und des Abzugs: Anpusten ein weiches „wuff“ (ein tiefer, kurzer Schub nach oben,
 * wenn der Funke ankommt), dann der Ton der Schale; der Ruf beim Hinführen nur ein leises „wuff“; der Wind in der
 * Türnische ein leises Rauschen hinab; der Abzug ein langes, leiser werdendes Rauschen, dann der Akkord einmal.
 * Warme Hände still. Sonst undefined (andere Orte)
 */
export function fackelScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'sandort') return undefined;
  const at = (F.puff / 10) * 0.9; // wenn der Funke in der Schale ankommt
  switch (e.ort) {
    case 'fackel': {
      const n = e.n ?? 0;
      const wuff: Scored = [110, 0.22, 'sine', n ? 0.06 : 0.03, 1.6, n ? at : 0];
      const note = FACKEL_NOTES[n - 1];
      return note ? [wuff, [note, 0.6, 'sine', 0.045, 1, at + 0.08]] : [wuff];
    }
    case 'wind':
      return [[98, 0.6, 'sine', 0.02, 0.8, 0]];
    case 'sturm':
      return [
        [196, 2.6, 'sine', 0.03, 0.5, at + 0.6],
        ...STURM_CHORD.map((f, i): Scored => [f, 1.4, 'sine', 0.035, 1, CHORD_AT + i * 0.14]),
      ];
    case 'warm':
      return [];
    case 'tuer': // die wache Tür (#234 P2) klingt hell: C4, dann E4; schlafend antwortet sie wie seit Aufgabe 5
      return e.n === DOOR_AWAKE
        ? [
            [261.63, 0.5, 'sine', 0.04, 1, 0],
            [329.63, 0.6, 'sine', 0.035, 1, 0.14],
          ]
        : undefined;
    default:
      return undefined;
  }
}
