// Aussehen der Feuerwesen der Lava-Welt neben ihren Modellen (#125 Aufgabe 5 „Tiere und Lava-Wesen“, seit #137 Aufgabe 5
// die acht Feuerwesen), gleich für 2D und 3D – rein, ohne DOM und Three.js. Das warme Becken am Ostufer des Glutsees
// (Tierleben A): hellcremefarbenes Wasser in einem niedrigen Steinrand, darüber zwei weiße Dampffäden, die sich langsam
// heben und senken (`poolBodies`); seit #137 Aufgabe 5 sitzt niemand mehr darin. Die Eierschale des Glutdinos liegt an
// seinem Wohnort im Obsidianfeld (`eggBodies`). Die Wesen zeigen sich, statt zu rufen
// (Begegnung A): Über jedem Tier einer Art, die das Kind noch nicht getroffen hat, schwebt in Hörweite ein kleiner warmer
// Schimmer in Vanille (`shimmerBodies`, weicher Schein `halo`, nie Licht auf dem Boden), auch über dem Nebel ein wenig zu
// sehen; er gleitet mit dem Tier mit (`Glide`). Bewegtes ruht bei reduzierter Bewegung und bei „Kamera bewegen: aus“.
// Alles stumm. Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import type { Fine, Part } from '../../../../lib/games/front';
import { SPECIES, animalId, speciesOf, type Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { EGGSHELL } from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { HEAR } from '../../mitwachsen-sight';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { inLava, lavaField } from './mitwachsen-lava-wetter';
import { LAVA_IDS } from './mitwachsen-lava-tiere';

const STEIN: Fine = {};
const WASSER: Fine = { skin: 'lack' };

/** Oberkante des Steinrands und Höhe des Wassers im Becken über dem Boden */
export const RIM_TOP = 0.14;
export const WATER_TOP = 0.09;

/** Felder des warmen Beckens dieser Welt (Sitzplätze, `Cell.perch` 0); leer ohne Lava-Welt */
export function poolCells(world: World): Point[] {
  const field = lavaField(world);
  if (!field) return [];
  return LAVA.pool.map((s) => field(...s)).filter(([x, y]) => world.cell(x, y).perch === 0);
}

/**
 * Ein Stück des Beckens als Körper (`w` Felder nach vorn, also nach Süden, × `d` Felder quer, um die Mitte): Wasser,
 * ringsum der Steinrand, der an den Ecken nicht doppelt liegt; `north`/`south`: ob dort der Rand liegt (sonst geht das
 * Wasser in das nächste Stück über)
 */
const POOLS = new Map<string, readonly Part[]>();
export function poolParts(w: number, d: number, north = true, south = true): readonly Part[] {
  const k = `${w}x${d}:${north}:${south}`;
  const had = POOLS.get(k);
  if (had) return had;
  const [rs, rt] = C.pool.rim;
  const [ws, wt] = C.pool.water;
  const [hw, hd] = [w / 2, d / 2];
  const t = 0.08; // Breite des Rands
  const [a, b] = [north ? t : 0, south ? t : 0];
  const parts: Part[] = [
    [-hw + a, -hd + t, 0, w - a - b, d - 2 * t, WATER_TOP, ws, wt, undefined, WASSER],
    [-hw + a, -hd, 0, w - a - b, t, RIM_TOP, rs, rt, undefined, STEIN],
    [-hw + a, hd - t, 0, w - a - b, t, RIM_TOP, rs, rt, undefined, STEIN],
  ];
  if (south) parts.push([hw - t, -hd, 0, t, d, RIM_TOP, rs, rt, undefined, STEIN]);
  if (north) parts.push([-hw, -hd, 0, t, d, RIM_TOP, rs, rt, undefined, STEIN]);
  POOLS.set(k, parts);
  return parts;
}

/** Ein weißer Dampffaden über dem Becken (nie grau) */
const WISP: readonly Part[] = [
  [-0.04, -0.04, 0, 0.08, 0.08, 0.22, C.steam.shade, C.steam.white],
  [-0.03, -0.05, 0.26, 0.06, 0.06, 0.18, C.steam.white, C.steam.white],
];
/** So lange (ms) hebt und senkt sich ein Dampffaden einmal, ganz langsam */
export const WISP_MS = 5200;

/**
 * Körper des warmen Beckens, solange die Figur in der Lava-Welt ist: Wasser mit Steinrand und zwei Dampffäden (bei
 * reduzierter Bewegung und „Kamera bewegen: aus“ stehen sie still). Leer ohne Becken
 */
export function poolBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const cells = poolCells(world);
  if (!cells.length || !inLava(world, state)) return [];
  const xs = cells.map((p) => p[0]);
  const ys = cells.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
  // Mitte der Felder: Ein Körper steht mit x, y auf der Mitte des Felds (x + 0,5, `RideBody`), darum ein halbes Feld
  // weniger als die Mitte der Kanten x0 … x1 (bis #137 lag das Becken ein halbes Feld daneben, die Figur stand am Rand)
  const [x, y] = [(x0 + x1 - 1) / 2, (y0 + y1 - 1) / 2];
  const h = world.cell(...cells[0]!).h;
  // Je Reihe ein Stück: 2D zeichnet einen Körper in der Reihe seiner Mitte, nach dem Boden dieser Reihe und vor den
  // Wesen darin. Ein Körper über zwei Reihen läge in der hinteren über der Figur, den Tieren und der Welle, die in der
  // vorderen Reihe des Beckens stehen (die Figur nur noch halb durchsichtig obenauf); 3D zeigt beides gleich.
  // Der Körper schaut nach Süden: vorn ist +y der Welt, rechts −x (`DIRS` in front.ts); quer und längs vertauscht
  const rows = y1 - y0;
  const pool = Array.from({ length: rows }, (_, i): RideBody => ({
    id: `lava:becken:reihe:${i}`,
    key: `lava:becken:${x1 - x0}:${i === 0}:${i === rows - 1}`,
    x,
    y: y0 + i,
    z: h,
    dir: 's',
    parts: poolParts(1, x1 - x0, i === 0, i === rows - 1),
    foot: 0,
  }));
  const still = at.reduced || !!at.calm;
  const wisps = [0, 1].map((k): RideBody => {
    const phase = still ? 0.5 : 0.5 + 0.5 * Math.sin((at.now / WISP_MS + k * 0.45) * 2 * Math.PI);
    return {
      id: `lava:becken:dampf:${k}`,
      key: 'lava:becken:dampf',
      x: x + (k ? 0.45 : -0.4),
      y: y + (k ? -0.35 : 0.3),
      z: h + RIM_TOP + 0.25 + 0.15 * phase,
      dir: 's',
      parts: WISP,
      foot: 0,
    };
  });
  return [...pool, ...wisps];
}

/** Der Schimmer über einem Wesen, das noch niemand getroffen hat: ein kleiner Würfel in Vanille, leuchtet weich */
export const SHIMMER_PARTS: readonly Part[] = [
  [-0.05, -0.05, 0, 0.1, 0.1, 0.1, C.tip, C.tip, undefined, { halo: true }],
];
/** So hoch über dem Kopf schwebt der Schimmer */
export const SHIMMER_UP = 0.3;
/** So lange (ms) gleitet der Schimmer zum neuen Feld, wenn das Tier weiterläuft (wie ein Schritt) */
export const SHIMMER_GLIDE = 400;

/** Arten der Lava-Welt, die das Kind noch nicht getroffen hat */
export const unmetOf = (met: readonly string[]): ReadonlySet<string> =>
  new Set<string>(LAVA_IDS.filter((id) => !met.some((m) => m.startsWith('lava:') && speciesOf(m) === id)));

/** Oberkante des Modells einer Art über ihren Füßen (in Feldern, mit ihrer Größe) */
const tops = new Map<string, number>();
const topOf = (id: keyof typeof SPECIES) => {
  const sp = SPECIES[id];
  let t = tops.get(id);
  if (t === undefined && sp.parts.length) tops.set(id, (t = Math.max(...sp.parts.map((p) => p[2] + p[5])) * sp.scale));
  return t ?? 0.6 * sp.scale;
};

/**
 * Gleitet ein Feld zum nächsten (je Kennung): Springt das Ziel, wandert die Lage in `SHIMMER_GLIDE` ms dorthin, damit
 * der Schimmer dem Tier folgt statt zu springen; bei reduzierter Bewegung sofort
 */
export class Glide {
  private at = new Map<string, { from: Point; to: Point; t: number }>();

  pos(id: string, to: Point, now: number, reduced: boolean): Point {
    const had = this.at.get(id);
    if (!had || reduced) {
      this.at.set(id, { from: to, to, t: now });
      return to;
    }
    if (had.to[0] !== to[0] || had.to[1] !== to[1]) {
      const cur = this.lerp(had, now);
      this.at.set(id, { from: cur, to, t: now });
    }
    return this.lerp(this.at.get(id)!, now);
  }

  private lerp({ from, to, t }: { from: Point; to: Point; t: number }, now: number): Point {
    const k = Math.max(0, Math.min(1, (now - t) / SHIMMER_GLIDE));
    return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
  }
}
const glide = new Glide();

/**
 * Schimmer über den Tieren der Arten, die das Kind noch nicht getroffen hat (#125 Aufgabe 5, „zeigen sich statt zu
 * rufen“): je Tier, das frei in der Lava-Welt umherläuft oder sitzt (nicht in der Luft, nicht zu Hause), höchstens
 * `HEAR` Felder von der Figur, ein Schimmer über dem Kopf, der sich sanft wiegt; als Wegzeichen auch über dem Nebel
 * (`landmark`). Nicht im Schlaf und nicht beim Fahren
 */
export function shimmerBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (state.sleeping || state.ride || !inLava(world, state)) return []; // beim Fahren (Topfboot, Kran, Ballon) keiner
  const unmet = unmetOf(state.met);
  if (!unmet.size) return [];
  const { x: px, y: py } = state.player;
  const out: RideBody[] = [];
  for (const a of state.animals) {
    if (!a.id.startsWith('lava:') || (a.mode !== 'wander' && a.mode !== 'wait') || a.aloft) continue;
    const sp = speciesOf(a.id);
    if (!sp || !unmet.has(sp) || world.realm(a.x, a.y) !== 'lava') continue;
    if (Math.hypot(a.x - px, a.y - py) > HEAR) continue;
    const [x, y] = glide.pos(a.id, [a.x + 0.5, a.y + 0.5], at.now, at.reduced);
    const bob = at.reduced || at.calm ? 0 : 0.04 * Math.sin((at.now / 1800 + (a.x + a.y) * 0.3) * 2 * Math.PI);
    const top = topOf(sp);
    out.push({
      id: `lava:schimmer:${a.id}`,
      key: 'lava:schimmer',
      x,
      y,
      z: world.cell(a.x, a.y).h + top + SHIMMER_UP + bob,
      dir: 's',
      parts: SHIMMER_PARTS,
      foot: 0,
      landmark: true,
    });
  }
  return out;
}

/** Ein wenig neben dem Wohnort des ersten Glutdinos liegt seine Eierschale (Versatz in Feldern) */
export const EGG_AT = [0.42, -0.3] as const;

/**
 * Die Eierschale des Glutdinos (#137 Aufgabe 5): Obsidianschwarz mit glimmendem Rand, neben dem Wohnort seines ersten
 * Tiers im Obsidianfeld, aus der er geschlüpft ist; stumm, bleibt liegen. Leer ohne Lava-Welt oder ohne Glutdino
 */
export function eggBodies(state: State, world: World): readonly RideBody[] {
  const home = world.spawns.get(animalId('lava', 'glutdino'));
  if (!home || !inLava(world, state)) return [];
  const [x, y] = home;
  return [
    {
      id: 'lava:eierschale',
      key: 'lava:eierschale',
      x: x + EGG_AT[0],
      y: y + EGG_AT[1],
      z: world.cell(x, y).h,
      dir: 's',
      parts: EGGSHELL,
      foot: 0,
    },
  ];
}
