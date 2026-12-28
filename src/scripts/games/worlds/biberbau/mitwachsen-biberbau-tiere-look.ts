// Der Biberbau von innen – Bild des großen Bibers und der Teichfische (#255 X6c), gleich für 2D und 3D – rein, ohne DOM
// und Three.js. Jedes Wesen ist ein Körper (`RideBody`) wie die Moospuschel (mitwachsen-biberbau-wesen-look.ts, dort
// auch die Töne). Eigene, runde, freundliche Formen, kein Gold.
// - Der große Biber (Hub-Seite: „ein großer Biber in der Werkstatt. Sie dösen, kichern im Schlaf, bleiben an ihrem
//   Platz“): sitzt aufrecht neben seiner Nagebank, der flache Schwanz liegt hinter ihm, die Vorderpfoten vor dem Bauch,
//   der Kopf leicht gesenkt, die Augen zu. Er döst und atmet langsam (nur Bild). Läuft Jonas hinein, kichert er im
//   Schlaf: Die Schultern hüpfen ein paar Mal, er lächelt, die Augen bleiben zu; dann döst er weiter.
// - Die Teichfische (Hub-Seite: „die Teichfische hinter den Fenstern, nur zum Schauen“): je Fenster ein runder Fisch von
//   der Seite, dicht am Glas, die Wand mit dem Fenster rechts. Er zieht langsam hin und her, so weit das Fenster reicht
//   (nur Bild, nie im Takt: jeder mit eigener Zeit). Tritt Jonas vor sein Fenster, kommt er zu ihm ans Glas, schlägt
//   mit der Schwanzflosse, öffnet das Maul und lässt eine Blase aufsteigen.
// - Die Biberkinder (seit Schritt d; Hub-Seite: „zwei Biberkinder im Nest … Die Biberkinder können nicht einschlafen,
//   weil es durch drei Löcher zieht … die Kinder kuscheln sich ins Nest und schlafen ein“): kleiner als der große Biber,
//   sitzen im Blätternest, eine Decke aus einem großen grünen Blatt um den Körper. Solange ein Loch offen ist, sind die
//   Augen offen und sie zappeln sacht (nie im Takt: jedes mit eigener Zeit); mit jedem Loch, das zu ist, liegt die Decke
//   höher, ab dem zweiten werden die Augen schwer. Ist das letzte zu, schlafen sie: die Augen zu, tiefer im Nest,
//   einander zugewandt (von oben in 2D dicht beieinander nach vorn, so sieht man die Augen zu), die Decke bis zum Kinn.
//   Läuft Jonas ins Nest, kichert das Kind auf dieser Hälfte (wach mit offenen Augen, am Ende im Schlaf).
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Biberbau: Zonen 2 und 3 (#255 X6c)“ und „Biberbau: Zone 4 und
// die Geschichte (#255 X6d)“)

import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import type { BeingShown } from '../../mitwachsen-inside-wesen';
import { answerProgress, answerPulse } from '../../mitwachsen-inside-wesen-look';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { BIBERBAU_ARTEN } from './mitwachsen-biberbau-wesen';
import { FENSTER_GLAS } from './mitwachsen-biberbau-dinge';
import { geschichteOf, progressOf, waerme, LICHTER } from './mitwachsen-biberbau-geschichte';
import { NEST } from './mitwachsen-biberbau';
import { cellsOn } from './mitwachsen-biberbau-teile';
import { NEST_FORM } from './mitwachsen-biberbau-wohnkessel';

/** Farben des Bibers: warmes Braun, ein hellerer Bauch, der dunkle Schwanz, helle Zähne; kein Gold */
export const BIBER_COLORS = {
  fur: '#7a5236',
  furTop: '#8e6242',
  belly: '#a07a56',
  tail: '#4a3426',
  tailTop: '#5a4232',
  snout: '#9a7458',
  nose: '#2a1c14',
  teeth: '#f2e6cc',
  eye: '#1e140c',
  smile: '#3a2618',
} as const;
const B = BIBER_COLORS;

/** Ein Quader im Modell um die Mitte: vorn, rechts, unten, Länge, Breite, Höhe */
const bx = (f: number, r: number, z: number, lf: number, wr: number, h: number, color: string, top?: string): Part => [
  f - lf / 2,
  r - wr / 2,
  z,
  lf,
  wr,
  h,
  color,
  top ?? color,
];

/** Größe des großen Bibers (Felder): sitzend gut so hoch wie Jonas' Schulter, ein knappes Feld lang mit Schwanz */
export const BIBER_SIZE = { h: 0.86, w: 0.5 } as const;

/** Wie die Augen eines Bibers stehen: zu (Strich), schwer (halb offen) oder offen (Punkt mit Glanz) */
export type BiberAugen = 'zu' | 'schwer' | 'auf';

/**
 * Die Teile des großen Bibers, sitzend, den Blick nach vorn: `bob` hebt Schultern und Kopf (Atmen, Kichern), `smile`
 * zeigt das Lächeln beim Kichern. Die Augen sind zu (er döst); die Biberkinder haben sie seit Schritt d auch offen
 */
export function biberParts(bob = 0, smile = false, augen: BiberAugen = 'zu'): Part[] {
  const z = bob;
  const out: Part[] = [
    bx(-0.4, 0, 0, 0.36, 0.28, 0.06, B.tail, B.tailTop), // der flache Schwanz hinten auf dem Boden
    bx(-0.06, 0, 0, 0.48, BIBER_SIZE.w, 0.34, B.fur, B.furTop), // Hinterteil
    bx(0.02, 0, 0.34 + z, 0.38, 0.42, 0.24, B.fur, B.furTop), // Brust und Schultern
    bx(0.2, 0, 0.08, 0.06, 0.3, 0.46 + z, B.belly), // der helle Bauch vorn
    bx(0.08, 0, 0.58 + z, 0.3, 0.32, 0.22, B.fur, B.furTop), // Kopf, leicht gesenkt
    bx(0.27, 0, 0.6 + z, 0.12, 0.2, 0.11, B.snout), // Schnauze
    bx(0.33, 0, 0.67 + z, 0.04, 0.08, 0.04, B.nose), // Nase
    bx(0.33, 0, 0.56 + z, 0.02, 0.08, 0.05, B.teeth), // die zwei Zähne
    bx(0.0, -0.13, 0.79 + z, 0.07, 0.07, 0.05, B.fur, B.furTop), // Ohren
    bx(0.0, 0.13, 0.79 + z, 0.07, 0.07, 0.05, B.fur, B.furTop),
    bx(0.27, -0.12, 0.3 + z * 0.5, 0.08, 0.09, 0.07, B.fur, B.furTop), // Vorderpfoten vor dem Bauch
    bx(0.27, 0.12, 0.3 + z * 0.5, 0.08, 0.09, 0.07, B.fur, B.furTop),
  ];
  // die Augen: zu zwei Striche, schwer ein breiterer Strich, offen ein Punkt mit hellem Glanz
  for (const side of [-1, 1])
    if (augen === 'zu') out.push([0.22, side * 0.1 - 0.035, 0.72 + z, 0.02, 0.07, 0.02, B.eye, B.eye, 'f']);
    else if (augen === 'schwer') out.push([0.22, side * 0.1 - 0.035, 0.715 + z, 0.02, 0.07, 0.035, B.eye, B.eye, 'f']);
    else {
      out.push([0.22, side * 0.1 - 0.03, 0.7 + z, 0.02, 0.06, 0.06, B.eye, B.eye, 'f']);
      out.push([0.225, side * 0.1 - 0.005, 0.74 + z, 0.02, 0.02, 0.02, B.teeth, B.teeth, 'f']);
    }
  if (smile) out.push([0.33, -0.06, 0.54 + z, 0.02, 0.12, 0.02, B.smile, B.smile, 'f']);
  return out;
}

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/**
 * Wie der Biber gerade sitzt: beim Kichern (`p` 0 … 1) hüpfen die Schultern dreimal ungleich hoch (nie im Takt mit
 * etwas), er lächelt; still: ein festes Bild mit Lächeln. Sonst döst er und atmet langsam (zwei Stufen)
 */
export function biberPose(p: number | undefined, quiet: boolean, now: number): { bob: number; smile: boolean } {
  if (p !== undefined) {
    if (quiet) return { bob: 0.02, smile: true };
    const hop = [0.04, 0.025, 0.035][Math.min(2, Math.floor(p * 3))]!;
    return { bob: Math.sin(p * Math.PI * 6) > 0 ? hop : 0, smile: p < 0.9 };
  }
  if (quiet) return { bob: 0, smile: false };
  return { bob: Math.sin(now / 2600) > 0.2 ? 0.015 : 0, smile: false };
}

/** Der große Biber im Bild: an seinem Platz neben der Nagebank, im Blick seines Plans */
export function biber(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const p = answerProgress(b, BIBERBAU_ARTEN.biber.answer, state, at);
  const pose = biberPose(p, still(at), at.now);
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:biber:${pose.bob}:${pose.smile}`,
    x: b.x,
    y: b.y,
    z: world.cell(b.x, b.y).h,
    dir: b.plan.dir,
    parts: biberParts(pose.bob, pose.smile),
    landmark: true,
    foot: 0.3,
  };
}

/** Farben der Teichfische: ein graugrüner Rücken, ein heller Bauch, Flossen etwas heller; der große im Erker rötlich */
export const TEICHFISCH_COLORS = {
  back: '#5e7e70',
  side: '#7a9a8a',
  belly: '#b4c8b8',
  fin: '#9ab8a6',
  eye: '#1e2a24',
  bubble: '#e8f6fc',
  bigBack: '#8a5a48',
  bigSide: '#a8705a',
  bigFin: '#c49078',
} as const;
const F = TEICHFISCH_COLORS;

/** Maße eines Teichfischs (Felder): Länge, Dicke, Höhe; `glass`: so weit von der Mitte vor dem Fenster zur Wand hin */
export const TEICHFISCH = { l: 0.44, w: 0.07, h: 0.2, glass: 0.4 } as const;

/**
 * Die Teile eines Teichfischs von der Seite (vorn: der Kopf, rechts: das Glas), in der Größe `size`, auf Höhe `z` über
 * dem Boden: Körper aus Rücken, Seite und Bauch, Rücken- und Schwanzflosse (um `tail` auf und ab), das Auge zum Gang,
 * mit `mouth` ein offenes Maul und mit `bubble` (0 … 1) eine Blase, die vor dem Glas aufsteigt
 */
export function teichfischParts(
  size: number,
  z: number,
  big: boolean,
  tail = 0,
  mouth = false,
  bubble?: number,
): Part[] {
  const l = TEICHFISCH.l * size;
  const h = TEICHFISCH.h * size;
  const r = TEICHFISCH.glass;
  const w = TEICHFISCH.w;
  const [back, side, fin] = big ? [F.bigBack, F.bigSide, F.bigFin] : [F.back, F.side, F.fin];
  const face = r - w / 2 - 0.006; // die Seite zum Gang
  const out: Part[] = [
    bx(0, r, z, l * 0.8, w, h * 0.35, F.belly),
    bx(0, r, z + h * 0.35, l * 0.9, w, h * 0.4, side),
    bx(-0.02, r, z + h * 0.75, l * 0.7, w, h * 0.25, back),
    bx(-0.04, r, z + h, l * 0.36, w * 0.6, 0.06 * size, fin), // Rückenflosse
    bx(-l / 2 - 0.04, r, z + h * 0.15 + tail, 0.1 * size, w * 0.8, h * 0.7, fin), // Schwanzflosse
  ];
  out.push(bx(l * 0.3, face, z + h * 0.55, 0.06, 0.01, 0.06, F.bubble));
  out.push(bx(l * 0.31, face - 0.004, z + h * 0.57, 0.03, 0.01, 0.03, F.eye));
  if (mouth) out.push(bx(l * 0.45, face, z + h * 0.35, 0.03, 0.01, 0.04, F.eye));
  if (bubble !== undefined) {
    const s = (0.06 + bubble * 0.03) * size;
    out.push(bx(l * 0.5, face, z + h + 0.04 + bubble * 0.4, s, 0.01, s, F.bubble));
  }
  return out;
}

/** Vierteldrehung gegen den Uhrzeigersinn (von oben): links vom Blick; gegenüber: zweimal */
const LEFT: Readonly<Record<Dir, Dir>> = { n: 'w', w: 's', s: 'e', e: 'n' };

/** Fester Wert 0 … 1 je Fisch (keine Uhr, kein `Math.random`): eigene Zeit, eigene Höhe */
const fishSeed = (id: string) => {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

/**
 * Wo ein Teichfisch längs seines Fensters schwimmt (Felder von der Mitte, + vorwärts im Körper): langsam hin und her, so
 * weit sein Fenster reicht (`span`), jeder mit eigener Zeit; still: an einem festen Platz. Antwortet er, schwimmt er zu
 * Jonas (`toward`, schon längs gemessen) und bleibt dort
 */
export function fischOffset(span: number, seed: number, now: number, quiet: boolean, toward?: number): number {
  if (toward !== undefined) return Math.max(-span, Math.min(span, toward));
  if (quiet) return span * (seed - 0.5);
  return span * Math.sin(now / (5200 + seed * 2400) + seed * 6.28);
}

/** Ein Teichfisch im Bild: hinter seinem Fenster, das Glas rechts, zieht hin und her; antwortet am Glas bei Jonas */
export function teichfisch(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const quiet = still(at);
  const p = answerProgress(b, BIBERBAU_ARTEN.teichfisch.answer, state, at);
  const cells = b.plan.cells;
  const big = cells.length > 2;
  const dir = LEFT[b.plan.dir]; // längs des Fensters, das Glas (der Blick des Plans) rechts
  const [ax, ay] = DIRS[dir];
  const size = big ? 1.5 : 1;
  // so weit, dass der ganze Fisch samt Schwanz innerhalb des Rahmens bleibt
  const span = cells.length / 2 - 0.25 - TEICHFISCH.l * size * 0.6;
  const seed = fishSeed(b.plan.id);
  const toward = p !== undefined ? (state.player.x - b.x) * ax + (state.player.y - b.y) * ay : undefined;
  const off = Math.round(fischOffset(span, seed, at.now, quiet, toward) * 20) / 20;
  // die Richtung, in die er gerade schwimmt: der Kopf voran (beim Antworten zu Jonas hin, still nach vorn)
  const back =
    toward !== undefined ? toward < off - 0.05 : !quiet && Math.cos(at.now / (5200 + seed * 2400) + seed * 6.28) < 0;
  const heading: Dir = back ? LEFT[LEFT[dir]] : dir;
  const pulse = answerPulse(p, quiet);
  const tail = p !== undefined && !quiet ? 0.03 * Math.sign(Math.sin(p * Math.PI * 8)) : 0;
  const bubble = p !== undefined && !quiet && p >= 0.3 && p < 0.9 ? Math.round(((p - 0.3) / 0.6) * 8) / 8 : undefined;
  const z = FENSTER_GLAS.z0 + 0.3 + seed * 0.45;
  // schwimmt er zurück, liegt das Glas links: Er wird gespiegelt, indem die Seite zum Glas wechselt
  const parts = teichfischParts(size, z, big, tail, pulse > 0, bubble).map((q): Part => {
    if (!back) return q;
    const m = [...q] as unknown[];
    m[1] = -q[1] - q[4];
    return m as unknown as Part;
  });
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:teichfisch:${big}:${back}:${tail}:${pulse > 0}:${bubble ?? '-'}`,
    x: b.x + ax * off,
    y: b.y + ay * off,
    z: world.cell(cells[0]![0], cells[0]![1]).h,
    dir: heading,
    parts,
    landmark: true,
    foot: 0,
  };
}

/* ---------- die Biberkinder (seit Schritt d) ---------- */

/** So groß ist ein Biberkind im Vergleich zum großen Biber */
export const KIND_SCALE = 0.95;
/**
 * Farbe der Blätterdecke: ein großes grünes Blatt, oben heller (grün, damit es sich vom Herbstlaub des Nests abhebt und
 * man die Decke auch klein im Bild erkennt)
 */
export const DECKE_COLORS = { leaf: '#6f9a4a', top: '#8cb860', vein: '#4f7434' } as const;
/**
 * Wie hoch die Blätterdecke reicht (über dem Nest, Anteil der Höhe des Kinds) nach der Wärme (0 bis 3 Löcher zu): erst
 * über den Füßen, dann bis zum Bauch, bis zur Brust, schlafend bis zum Kinn
 */
export const DECKE_HOCH = [0.12, 0.32, 0.5, 0.66] as const;

/** Teile um `k` verkleinert (alle Maße, nicht die Farben) */
const scaled = (parts: readonly Part[], k: number): Part[] =>
  parts.map((p): Part => {
    const m = [...p] as unknown[];
    for (let i = 0; i < 6; i++) m[i] = (p[i] as number) * k;
    return m as unknown as Part;
  });

/**
 * Ein Biberkind im Nest, Blick nach vorn: der Körper wie der große Biber, kleiner (`KIND_SCALE`), mit `bob`, `smile` und
 * den Augen `augen`; darum die Blätterdecke bis `decke` (Anteil der Höhe), um den ganzen Körper gelegt, vorn mit einer
 * Blattader. Mit geschlossenen Augen auch je ein Strich an den Seiten des Kopfs: Schlafend liegen die Kinder einander
 * zugewandt, man sieht sie dann von der Seite
 */
export function kindParts(bob: number, smile: boolean, augen: BiberAugen, decke: number): Part[] {
  const K = KIND_SCALE;
  const out = scaled(biberParts(bob, smile, augen), K);
  if (augen === 'zu')
    for (const [r, face] of [
      [0.165, 'r'],
      [-0.165, 'l'],
    ] as const)
      out.push([0.1 * K, (r - 0.01) * K, (0.715 + bob) * K, 0.1 * K, 0.02 * K, 0.03 * K, B.eye, B.eye, face]);
  const h = BIBER_SIZE.h * K * decke;
  const w = BIBER_SIZE.w * K + 0.12;
  out.push(bx(0.02, 0, 0, 0.56 * K, w, h, DECKE_COLORS.leaf, DECKE_COLORS.top));
  out.push(bx(0.02 + 0.28 * K + 0.005, 0, h * 0.2, 0.01, 0.03, h * 0.75, DECKE_COLORS.vein));
  return out;
}

/**
 * Wie ein Biberkind gerade sitzt, nach der Wärme `w` (Löcher zu), ob es schon schläft (`schlaf`) und seiner Antwort
 * (`p`): wach zappelt es sacht (zwei Stufen nach seiner eigenen Zeit `seed`), die Augen offen, ab zwei Löchern schwer;
 * schlafend sinkt es tiefer ins Nest, atmet langsam, die Augen zu. Beim Kichern hüpfen die Schultern und es lächelt.
 * Still: ein festes Bild je Zustand
 */
export function kindPose(
  w: number,
  schlaf: boolean,
  p: number | undefined,
  quiet: boolean,
  now: number,
  seed: number,
): { bob: number; smile: boolean; augen: BiberAugen; decke: number; sink: number } {
  const decke = DECKE_HOCH[schlaf ? 3 : Math.max(0, Math.min(2, w))]!;
  const augen: BiberAugen = schlaf ? 'zu' : w >= 2 ? 'schwer' : 'auf';
  const sink = schlaf ? 0.04 : 0;
  if (p !== undefined) {
    if (quiet) return { bob: 0.015, smile: true, augen, decke, sink };
    const hop = [0.03, 0.018, 0.026][Math.min(2, Math.floor(p * 3))]!;
    return { bob: Math.sin(p * Math.PI * 6) > 0 ? hop : 0, smile: p < 0.9, augen, decke, sink };
  }
  if (quiet) return { bob: 0, smile: false, augen, decke, sink };
  if (schlaf) return { bob: Math.sin(now / 3100 + seed * 6.28) > 0.3 ? 0.01 : 0, smile: false, augen, decke, sink };
  // wach: zappelt sacht, nie im Takt (eigene Zeit), seltener, je wärmer es ist
  const zappel = Math.sin(now / (900 + seed * 500) + seed * 6.28) > 0.55 + w * 0.12;
  return { bob: zappel ? 0.02 : 0, smile: false, augen, decke, sink };
}

const NEST_MITTE = new WeakMap<World, readonly [number, number] | null>();

/** Die Mitte des Blätternests auf der Karte (je Welt einmal gerechnet); ohne Nest null */
function nestMitte(world: World): readonly [number, number] | null {
  if (NEST_MITTE.has(world)) return NEST_MITTE.get(world)!;
  const cells = cellsOn(world, NEST);
  const m = cells.length
    ? ([
        cells.reduce((s, c) => s + c[0], 0) / cells.length,
        cells.reduce((s, c) => s + c[1], 0) / cells.length,
      ] as const)
    : null;
  NEST_MITTE.set(world, m);
  return m;
}

/**
 * Wohin ein Kind am Ende schaut: von der Mitte seiner Hälfte zur Mitte des Nests, dort liegt das andere Kind (so sind
 * sie einander zugewandt, nie voneinander weg); ohne Nest nach vorn
 */
export function towardNest(world: World, cx: number, cy: number, fallback: Dir): Dir {
  const m = nestMitte(world);
  if (!m) return fallback;
  const [dx, dy] = [m[0] - cx, m[1] - cy];
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return fallback;
  return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';
}

/**
 * Ein Biberkind im Bild: auf seiner Hälfte des Nests, im Blätterlaub (`NEST_FORM.leaves`), nach dem Stand der
 * Geschichte; am Ende einander zugewandt und ein Stück zueinander gerückt
 */
export function biberkind(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const quiet = still(at);
  const st = geschichteOf(state.packs);
  const schlaf = st.fertig !== undefined && progressOf(st.fertig, state.tick + at.frac, LICHTER) >= 0.5;
  const p = answerProgress(b, BIBERBAU_ARTEN.biberkind.answer, state, at);
  const pose = kindPose(waerme(st), schlaf, p, quiet, at.now, fishSeed(b.plan.id));
  // mitten auf seiner Hälfte des Nests (die Felder des Wesens), nicht auf ihrem ersten Feld hinten in der Ecke
  const cells = b.plan.cells;
  const cx = cells.reduce((s, c) => s + c[0], 0) / cells.length;
  const cy = cells.reduce((s, c) => s + c[1], 0) / cells.length;
  const toward = towardNest(world, cx, cy, b.plan.dir);
  const [tx, ty] = DIRS[toward];
  const near = schlaf ? 0.45 : 0; // schlafend ein Stück zueinander gerückt
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:biberkind:${pose.bob}:${pose.smile}:${pose.augen}:${pose.decke}:${schlaf}`,
    x: cx + tx * near,
    y: cy + ty * near,
    z: world.cell(...b.plan.cells[0]!).h + NEST_FORM.leaves - 0.12 - pose.sink,
    // von oben in 2D schauen sie auch schlafend nach vorn (dicht beieinander): so sieht man die Augen zu
    dir: schlaf && !at.plan ? toward : b.plan.dir,
    parts: kindParts(pose.bob, pose.smile, pose.augen, pose.decke),
    landmark: true,
    foot: 0,
  };
}
