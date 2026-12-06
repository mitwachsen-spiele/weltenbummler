// Bild und Ton der Orte, die antworten (#137 Aufgabe 2 „kein stummer Platz“, Regeln in mitwachsen-lava-antwort.ts),
// gleich für 2D und 3D – rein, ohne DOM und Three.js:
// - Glutstern: Die Risse glühen vom Herz nach außen hell auf, aus dem Herz steigt eine kleine Feuerfontäne (unten Rot,
//   darüber Orangerot und Honig, Spitze in Vanille, sie flackert) mit vier Funken und sinkt zurück; dazu ein warmes
//   „wuff“ und drei Töne aufwärts.
// - Dampfgarten: Die sechs Dampflöcher pusten schnell nacheinander rund um die Figur, sechs leise Töne aufwärts;
//   ein angelaufenes Dampfloch pustet ein großes Wölkchen mit einem „pff“.
// - Warmes Becken: vier weiße Tropfen spritzen auseinander, eine Welle läuft um die Füße, „plitsch“.
// - Blubberschlamm: eine große Blase wächst und platzt, „blobb“.
// - Plattenreihe vor dem Lavator (nach dem Öffnen, `PlattenTritt`): Jede Platte, auf die die Figur tritt, klingt mit ihrem
//   „blubb“ (dem Ton, mit dem sie sich gelegt hat), aus ihrer Fuge steigt ein weißes Wölkchen.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht das Bild still (das Aufglühen des Sterns, ein Wölkchen, eine
// Blase), die Töne bleiben. Nichts tut weh, nichts leuchtet auf dem Boden.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Kein stummer Platz“)

import type { Part } from '../../../../lib/games/front';
import { dress } from '../../../../data/games/mitwachsen-fine';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { LavaOrt, PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { answering, type Answer } from './mitwachsen-lava-antwort';
import { orteOf, puffParts } from './mitwachsen-lava-orte-look';
import { ROW, plattenOf } from './mitwachsen-lava-save';
import { GATE, rowAt } from './mitwachsen-puenktchen';
import { blubb } from './mitwachsen-puenktchen-look';

const K = C.orte;
const F = K.flame;
/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? Dann zeigt jeder Ort ein festes Bild */
const still = (at: RideAt) => at.reduced || !!at.calm;
/**
 * Kennung eines Körpers einer Antwort mit ihrem Feld: Zwei Orte derselben Art antworten oft zugleich (die Figur läuft
 * über zwei Felder des Beckens, stößt zwei Dampflöcher kurz nacheinander an); 3D hält je Kennung einen Körper, ohne das
 * Feld zeigte es nur einen und 2D und 3D wichen voneinander ab
 */
const idOf = (name: string, a: Answer, i?: number) => `${name}:${a.x},${a.y}${i === undefined ? '' : `:${i}`}`;
/** Ein Bogen hinauf und zurück (0 … 1 … 0) */
const arc = (p: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, p)));

/* ---------- Glutstern ---------- */

/** So viele Stufen hat das Aufglühen der Risse (1: Herz, 2: das Kreuz, 3: dazu die schrägen Risse) */
export const STAR_STEPS = 3;
/** So hoch steigt die Feuerfontäne aus dem Herz höchstens (Blöcke über der Platte) */
export const FLAME_TALL = 1.5;

/** Aufgeglühte Risse des Glutsterns in Stufe `s` (1 … 3), gleich über den Rissen der Platte (mitwachsen-lava-orte-look.ts) */
const LIT = new Map<number, readonly Part[]>();
export function litParts(s: number): readonly Part[] {
  let parts = LIT.get(s);
  if (parts) return parts;
  const [honey, tip] = K.lit;
  const z = 0.21;
  const reach = s >= 2 ? 0.36 : 0.14; // so weit vom Herz glühen die geraden Risse
  const out: Part[] = [
    [-0.04, -reach, z, 0.08, 2 * reach, 0.012, honey, tip],
    [-reach, -0.04, z, 2 * reach, 0.08, 0.012, honey, tip],
    [-0.1, -0.1, z, 0.2, 0.2, 0.025, tip, tip],
  ];
  if (s >= 3)
    for (const [dx, dy] of [
      [-0.28, -0.28],
      [0.2, -0.28],
      [-0.28, 0.2],
      [0.2, 0.2],
    ] as const)
      out.push([dx, dy, z, 0.08, 0.08, 0.012, honey, tip]);
  LIT.set(s, (parts = dress(out, { [honey]: { halo: true }, [tip]: { halo: true } })));
  return parts;
}

/** So viele Stufen hat die Höhe der Feuerfontäne (je Stufe ein Modell) */
export const FLAME_STEPS = 8;
/**
 * Feuerfontäne in Stufe `s` (1 … `FLAME_STEPS`, so hoch) und Flackern `f` (0 … 2): unten ein breiter roter Fuß, darüber
 * Orangerot, Honig und eine Spitze in Vanille, nach oben schmaler; nur die Spitze leuchtet weich (`halo`)
 */
const FLAMES = new Map<string, readonly Part[]>();
export function flameParts(s: number, f: number): readonly Part[] {
  const k = `${s}:${f}`;
  let parts = FLAMES.get(k);
  if (parts) return parts;
  const t = (FLAME_TALL * s) / FLAME_STEPS;
  const lean = (f - 1) * 0.025; // das Flackern neigt die oberen Teile ein wenig
  parts = dress(
    [
      [-0.2, -0.2, 0, 0.4, 0.4, t * 0.4, F.red, F.ember],
      [-0.15 + lean, -0.15, t * 0.3, 0.3, 0.3, t * 0.35, F.ember, F.honey],
      [-0.09 + 2 * lean, -0.09, t * 0.6, 0.18, 0.18, t * 0.28, F.honey, F.tip],
      [-0.04 + 3 * lean, -0.04, t * 0.85, 0.08, 0.08, t * 0.15 + 0.04, F.tip, F.tip],
    ],
    { [F.tip]: { halo: true } },
  );
  FLAMES.set(k, parts);
  return parts;
}

/** Ein Funke: ein Würfelchen in Honig mit heller Oberseite */
const SPARK: readonly Part[] = [[-0.035, -0.035, 0, 0.07, 0.07, 0.07, F.honey, F.tip]];

/**
 * Der Glutstern antwortet bei Fortschritt `p` (0 … 1): erst glühen die Risse auf (bis 0,2), dann steigt die Fontäne
 * (0,15 … 0,9, ein Bogen hinauf und zurück) mit vier Funken, die steigen und schräg auseinandergehen; danach erlöschen
 * die Risse wieder. Bei stillem Bild nur die ganz aufgeglühten Risse
 */
export function starBodies(a: Answer, z: number, at: RideAt): RideBody[] {
  const p = still(at) ? 0.5 : a.p;
  const lit = p < 0.92 ? Math.max(1, Math.min(STAR_STEPS, 1 + Math.floor(p * 15))) : 0;
  const out: RideBody[] = [];
  const base = { x: a.x, y: a.y, z, dir: 's' as const, foot: 0 };
  if (lit) out.push({ ...base, id: idOf('lava:stern:risse', a), key: `lava:stern:risse:${lit}`, parts: litParts(lit) });
  if (still(at)) return out;
  const q = (p - 0.15) / 0.75;
  const s = Math.round(arc(q) * FLAME_STEPS);
  if (q > 0 && q < 1 && s > 0) {
    const f = Math.floor(at.now / 90) % 3;
    out.push({
      ...base,
      id: idOf('lava:stern:feuer', a),
      key: `lava:stern:feuer:${s}:${f}`,
      z: z + 0.2,
      parts: flameParts(s, f),
    });
    for (let i = 0; i < 4; i++) {
      const r = q * 2 - i * 0.18; // je Funke etwas später
      if (r <= 0 || r >= 1) continue;
      const ang = (i * Math.PI) / 2 + 0.6;
      out.push({
        ...base,
        id: idOf('lava:stern:funke', a, i),
        key: 'lava:stern:funke',
        x: a.x + Math.cos(ang) * 0.35 * r,
        y: a.y + Math.sin(ang) * 0.35 * r,
        z: z + 0.4 + 1.4 * r,
        parts: SPARK,
      });
    }
  }
  return out;
}

/* ---------- Dampfgarten, Dampfloch, Becken, Blubberschlamm ---------- */

/** Die sechs Dampflöcher um die Mitte (x, y) des Dampfgartens, im Kreis sortiert */
const ringOf = (world: World, x: number, y: number) =>
  orteOf(world, 'dampfloch')
    .filter(([vx, vy]) => Math.max(Math.abs(vx - x), Math.abs(vy - y)) <= 2)
    .sort((p, q) => Math.atan2(p[1] - y, p[0] - x) - Math.atan2(q[1] - y, q[0] - x));

/** Ein Wölkchen über dem Feld (x, y), das bei Fortschritt `p` (0 … 1) steigt und wächst; leer außerhalb */
function puffAt(id: string, x: number, y: number, z: number, p: number): RideBody[] {
  if (p < 0 || p >= 1) return [];
  const stage = Math.min(3, 1 + Math.floor(p * 3));
  return [{ id, key: `lava:dampf:${stage}`, x, y, z: z + 0.3 + 0.9 * p, dir: 's', parts: puffParts(stage), foot: 0 }];
}

/** Die Dampflöcher rund um die Mitte des Dampfgartens pusten schnell nacheinander (je 0,1 der Zeit später) */
function gardenBodies(world: World, a: Answer, at: RideAt): RideBody[] {
  return ringOf(world, a.x, a.y).flatMap(([x, y], i) =>
    puffAt(idOf('lava:garten', a, i), x, y, world.cell(x, y).h, still(at) ? 0.5 : (a.p - i * 0.1) / 0.45),
  );
}

/** Ein Tropfen aus dem Becken: weiß mit hellem Schatten, so sieht man ihn über dem cremefarbenen Wasser */
const DROP: readonly Part[] = [[-0.07, -0.07, 0, 0.14, 0.14, 0.14, C.steam.shade, C.steam.white]];
/** So viele Stufen hat die Welle im Becken (je Stufe ein Modell) */
const WAVE_STEPS = 4;
/** Welle auf dem Wasser in Stufe `s` (1 … `WAVE_STEPS`): ein flacher Ring in der Farbe des Steinrands, jede Stufe weiter */
const WAVES = new Map<number, readonly Part[]>();
export function waveParts(s: number): readonly Part[] {
  let parts = WAVES.get(s);
  if (!parts) {
    const r = 0.12 + 0.08 * s;
    const t = 0.05;
    const [side, top] = C.pool.rim;
    parts = [
      [-r, -r, 0, 2 * r, t, 0.015, side, top],
      [-r, r - t, 0, 2 * r, t, 0.015, side, top],
      [-r, -r, 0, t, 2 * r, 0.015, side, top],
      [r - t, -r, 0, t, 2 * r, 0.015, side, top],
    ];
    WAVES.set(s, parts);
  }
  return parts;
}
/** Vier Tropfen spritzen schräg auseinander und fallen zurück ins Becken, um die Füße läuft eine Welle */
function splashBodies(world: World, a: Answer, at: RideAt): RideBody[] {
  const p = still(at) ? 0.35 : a.p;
  const z = world.cell(a.x, a.y).h + 0.1;
  const s = Math.min(WAVE_STEPS, 1 + Math.floor(p * WAVE_STEPS));
  const wave: RideBody = {
    id: idOf('lava:becken:welle', a),
    key: `lava:becken:welle:${s}`,
    x: a.x,
    y: a.y,
    z,
    dir: 's',
    parts: waveParts(s),
    foot: 0,
  };
  return [
    wave,
    ...[0, 1, 2, 3].map((i): RideBody => {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      return {
        id: idOf('lava:becken:tropfen', a, i),
        key: 'lava:becken:tropfen',
        x: a.x + Math.cos(ang) * 0.5 * p,
        y: a.y + Math.sin(ang) * 0.5 * p,
        z: z + 0.7 * arc(p),
        dir: 's',
        parts: DROP,
        foot: 0,
      };
    }),
  ];
}

/** Große Blase im Blubberschlamm in Stufe `s` (1 … 3): eine Kuppel in hellem Braun, jede Stufe größer */
const MUD_BUBBLES = new Map<number, readonly Part[]>();
export function mudBubble(s: number): readonly Part[] {
  let parts = MUD_BUBBLES.get(s);
  if (!parts) {
    const r = 0.14 * s;
    parts = [
      [-r, -r, 0, 2 * r, 2 * r, r * 0.9, C.mud.bubble, C.mud.bubble],
      [-r * 0.4, -r * 0.6, r * 0.9, r * 0.4, r * 0.4, 0.02, C.steam.white, C.steam.white],
    ];
    MUD_BUBBLES.set(s, parts);
  }
  return parts;
}
/** Die große Blase wächst bis 0,75 der Zeit, dann platzt sie in einen weißen Hauch */
function mudBodies(world: World, a: Answer, at: RideAt): RideBody[] {
  const z = world.cell(a.x, a.y).h + 0.22;
  const p = still(at) ? 0.5 : a.p;
  if (p < 0.75) {
    const s = Math.min(3, 1 + Math.floor((p / 0.75) * 3));
    return [
      {
        id: idOf('lava:schlamm:gross', a),
        key: `lava:schlamm:gross:${s}`,
        x: a.x,
        y: a.y,
        z,
        dir: 's',
        parts: mudBubble(s),
        foot: 0,
      },
    ];
  }
  return puffAt(idOf('lava:schlamm:hauch', a), a.x, a.y, z - 0.3, (p - 0.75) / 0.25);
}

/** Körper der Orte, die gerade antworten (nur in der Welt, deren Ort antwortet; leer im Schlaf) */
export function answerBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (state.sleeping) return [];
  return answering(state.tick, at.frac).flatMap((a): RideBody[] => {
    const z = world.cell(a.x, a.y).h;
    switch (a.what) {
      case 'stern':
        return starBodies(a, z, at);
      case 'garten':
        return gardenBodies(world, a, at);
      case 'loch':
        return puffAt(idOf('lava:loch', a), a.x, a.y, z + 0.1, still(at) ? 0.5 : a.p);
      case 'becken':
        return splashBodies(world, a, at);
      case 'schlamm':
        return mudBodies(world, a, at);
    }
  });
}

/* ---------- Töne ---------- */

const PENTA = [261.63, 293.66, 329.63, 392, 440, 523.25]; // C4 D4 E4 G4 A4 C5
/** Töne je Ort: warm, tief, einmal (kein Takt) */
export const ANSWER_SCORE: Readonly<Record<LavaOrt, readonly Scored[]>> = {
  // warmes „wuff“ (gleitet hinauf), dann C4 E4 G4
  stern: [
    [98, 0.5, 'sine', 0.07, 2, 0],
    [261.63, 0.22, 'triangle', 0.04, 1, 0.3],
    [329.63, 0.22, 'triangle', 0.04, 1, 0.44],
    [392, 0.35, 'triangle', 0.04, 1, 0.58],
  ],
  // sechs leise Töne aufwärts, je ein Dampfloch, jeder gleitet ein wenig hinab wie ein „pff“
  garten: PENTA.map((f, i): Scored => [f, 0.25, 'sine', 0.03, 0.85, i * 0.2]),
  loch: [[330, 0.3, 'sine', 0.035, 0.8, 0]],
  becken: [
    [523.25, 0.08, 'triangle', 0.035, 0.6, 0],
    [392, 0.16, 'sine', 0.03, 0.7, 0.06],
  ],
  schlamm: [
    [110, 0.35, 'sine', 0.08, 2.2, 0],
    [440, 0.06, 'triangle', 0.03, 1, 1.2],
  ],
};

/** Töne eines Orts, der antwortet; ein anderes Ereignis: undefined */
export const answerScore = (e: PackEvent): Scored[] | undefined =>
  e.type === 'lavaort' ? [...ANSWER_SCORE[e.ort]] : undefined;

/* ---------- Plattenreihe vor dem Lavator ---------- */

/** So lange (ms) steigt das Wölkchen aus der Fuge einer Platte */
export const PLATE_MS = 900;

/**
 * Die Plattenreihe vor dem Lavator antwortet nach dem Öffnen: Tritt die Figur auf eine Platte, klingt ihr „blubb“, aus
 * ihrer Fuge steigt ein Wölkchen. `step` je Bild (Ton aus `View2D.ambient`); in einer neuen Welt merkt sie sich nur, wo
 * die Figur steht. Nicht im Schlaf und nicht beim Fahren
 */
export class PlattenTritt {
  private seen: World | undefined;
  private was = '';
  private at: { k: number; x: number; y: number; now: number } | undefined;

  step(state: State, world: World, now: number): Scored[] {
    const { x, y } = state.player;
    const here = `${x},${y}`;
    const fresh = this.seen !== world || here === this.was;
    this.seen = world;
    this.was = here;
    if (fresh || state.sleeping || state.ride || !state.openGates.includes(GATE)) return [];
    const row = rowAt(world);
    const laid = plattenOf(state.packs);
    for (let k = 1; k <= laid; k++) {
      const p = row[ROW - k];
      if (p?.[0] !== x || p[1] !== y) continue;
      this.at = { k, x, y, now };
      return [blubb(k)];
    }
    return [];
  }

  bodies(world: World, at: RideAt): RideBody[] {
    const a = this.at;
    if (!a || this.seen !== world) return [];
    const p = still(at) ? 0.5 : (at.now - a.now) / PLATE_MS;
    if (at.now - a.now >= PLATE_MS) return [];
    return puffAt('lava:platte:dampf', a.x, a.y, world.cell(a.x, a.y).h, p);
  }
}
/** Die Plattenreihe in dieser Ansicht (Ton und Bild lesen dasselbe) */
export const tritt = new PlattenTritt();
