// Was es vom Tretboot „Plitsch“ aus zu sehen gibt (#336 R3b; Hub-Seite „Rückmeldung 28.12.“, Punkt 4, „Was es dort zu
// sehen gibt“) – rein, ohne DOM. Die Regeln des Boots (mitwachsen-tretboot.ts) rufen `seeStep` in jedem Takt, in dem das
// Kind darin sitzt; alles ist still (kein Ton), nur Bild (mitwachsen-tretboot-see-look.ts):
// - Seerosenfeld im Westteil des Sees (`WASSER.tretboot.seerosen`, feste Stellen, gleich in jeder Welt, alle im Gebiet
//   des Boots): Fährt das Boot hindurch (Mitte höchstens `ROSE_REACH` von einer Knospe), geht die Blüte auf und bleibt
//   offen bis zum Abend (`late`, Schlafen; dazu am Morgen eines neuen Spieltags, `dawnRoses`). Gespeichert in
//   `packs.wasser.seerosen` (je Seerose der Takt, an dem sie aufging; fertig aufgegangen oder aus einem früheren Laden:
//   `OPENED`, damit das Aufgehen nie von selbst wieder spielt).
// - Die Klippe im Norden: Kommt das Boot ganz nah an den Fels (Mitte höchstens `CLIFF_NEAR` von einem Feld des Gebiets an
//   der Klippe), tropft es dort vom Fels, und ein paar Fische springen am Bug. Einmal je Ankunft: erst wenn das Boot
//   wieder weiter als `CLIFF_LEAVE` weg war, wieder (im Stand des Boots `klippe`: Takt, Lage, Kurs, wo es tropft).
// - Die Seekühe an der Brücke aus der Nähe: Kommt das Boot nah an eine (`COW_NEAR`), hebt sie den Kopf, wie beim ersten
//   Treffen (Gruß des Schwimmers, nur Bild); einmal je Ankunft.
// - Die Delfine an der Inselspitze hinter den Bojen: Kommt das Boot an die Bojen bei einem Delfin (`DOLPHIN_NEAR`),
//   springt er einmal in seinem Bogen; einmal je Ankunft.
// Wo das Boot gerade ist, steht in `near` (Kennungen der Stellen), damit jede nur beim Ankommen antwortet.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“, R3b)

import type { Point } from '../../../../data/games/mitwachsen';
import { WASSER, type Spot } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Heralded } from '../../mitwachsen-herald';
import type { World } from '../../mitwachsen-world';
import { key, tretGebiet, type Gebiet } from './mitwachsen-tretboot-gebiet';
import { ownOf, type Own, type Paddle } from './mitwachsen-tretboot-stand';
import { wasserPlan } from './mitwachsen-wasser';
import { greetSwimmer, swimmersIn, wasserField } from './mitwachsen-wasser-schwimmer';

/** So nah (Felder, Mitte des Boots zur Seerose) geht eine Knospe auf */
export const ROSE_REACH = 0.75;
/** So nah (Felder, Mitte des Boots zur Mitte eines Felds an der Klippe) ist das Boot an der Klippe angekommen */
export const CLIFF_NEAR = 0.9;
/** Erst weiter weg als so viel (Felder) zählt das nächste Herankommen wieder als Ankunft */
export const CLIFF_LEAVE = 2.4;
/** Seekuh: so nah (Felder, Mitte zu Mitte, wie das Treffen) hebt sie den Kopf; weiter als `COW_LEAVE` weg, dann wieder */
export const COW_NEAR = WASSER.swimReach;
export const COW_LEAVE = WASSER.swimReach + 1.2;
/** Delfin hinter den Bojen: so nah springt er; weiter als `DOLPHIN_LEAVE` weg, dann wieder */
export const DOLPHIN_NEAR = 4.4;
export const DOLPHIN_LEAVE = 5.6;
/**
 * Ab dieser Reihe nach Norden ist das Riff am Gebiet die Klippe: die hohe, schräge Felswand im Nordwesten, an die der See
 * reicht (weiter südlich liegt Strand oder Wiese am Ufer)
 */
export const CLIFF_V = -4;

/** Eine Seerose dieser Welt: die wievielte, Mitte in der Karte (auch zwischen Feldern); `leaf`: nur ein Blatt */
export type Rose = { i: number; x: number; y: number; leaf?: true };

const ROSES = new WeakMap<World, readonly Rose[]>();
/** Die Seerosen und Blätter dieser Welt an ihren festen Stellen (je Welt einmal); leer ohne Wasserwelt */
export function rosesIn(world: World): readonly Rose[] {
  const had = ROSES.get(world);
  if (had) return had;
  const at = wasserField(world);
  const { roses, leaves } = WASSER.tretboot.seerosen;
  const out: Rose[] = at
    ? [
        ...roses.map(([u, v], i): Rose => {
          const [x, y] = at(u, v);
          return { i, x, y };
        }),
        ...leaves.map(([u, v], i): Rose => {
          const [x, y] = at(u, v);
          return { i: roses.length + i, x, y, leaf: true };
        }),
      ]
    : [];
  ROSES.set(world, out);
  return out;
}

/** Welche Seerosen offen sind: je Seerose der Takt, an dem sie aufging (`packs.wasser.seerosen`) */
export function bloomOf(packs: Readonly<Record<string, unknown>>): ReadonlyMap<number, number> {
  const raw = ownOf(packs).seerosen;
  const out = new Map<number, number>();
  if (!Array.isArray(raw)) return out;
  for (const e of raw)
    if (Array.isArray(e) && typeof e[0] === 'number' && typeof e[1] === 'number' && Number.isFinite(e[1]))
      out.set(e[0], e[1]);
  return out;
}

/** Die offenen Seerosen schreiben (leer: der Eintrag fällt weg) */
function withBloom(s: Heralded, open: ReadonlyMap<number, number>) {
  const rest: Own = { ...ownOf(s.packs) };
  delete rest.seerosen;
  if (open.size) rest.seerosen = [...open].sort((a, b) => a[0] - b[0]);
  s.packs = { ...s.packs, wasser: rest };
}

/** Takt einer Seerose, die fertig offen ist: Ihr Aufgehen spielt nie wieder (auch nicht nach dem Laden) */
export const OPENED = -1;
/** Wie weit (0 … 1) eine Seerose offen ist, die zum Takt `at` aufging (fertig, `OPENED`, oder nach dem Laden: ganz) */
export const OPEN_TICKS = 6;
export const openness = (at: number | undefined, tick: number, frac = 0): number =>
  at === undefined ? 0 : at < 0 || at > tick ? 1 : Math.min(1, (tick - at + frac) / OPEN_TICKS);

/**
 * In jedem Takt, auch ohne Boot: Am Abend und im Schlaf gehen die Seerosen wieder zu. Sonst wird jede Seerose, die fertig
 * aufgegangen ist oder aus einem früheren Laden stammt (Takt nach dem jetzigen; `tick` beginnt nach dem Laden bei 0),
 * auf `OPENED` gesetzt, damit sie nie von selbst zugeht und wieder aufgeht
 */
export function closeRoses(s: Heralded) {
  if (!('seerosen' in ownOf(s.packs))) return;
  if (s.late || s.sleeping) return withBloom(s, new Map());
  const open = bloomOf(s.packs);
  const done = [...open].filter(([, at]) => at !== OPENED && (at > s.tick || s.tick - at >= OPEN_TICKS));
  if (!done.length) return;
  const next = new Map(open);
  for (const [i] of done) next.set(i, OPENED);
  withBloom(s, next);
}

/** Morgen eines neuen Spieltags (Haken `dawn` des Pakets): Die Seerosen sind wieder Knospen */
export function dawnRoses(packs: Record<string, unknown>): Record<string, unknown> {
  const own = ownOf(packs);
  if (!('seerosen' in own)) return packs;
  const rest = { ...own };
  delete rest.seerosen;
  return { ...packs, wasser: rest };
}

/** Ein Feld des Gebiets an der Klippe und das Feld des Felsens daneben, von dem es tropft */
export type CliffCell = { x: number; y: number; rock: Point };

const CLIFFS = new WeakMap<World, readonly CliffCell[]>();
/**
 * Die Felder des Gebiets an der Klippe (je Welt einmal): Wasser des Gebiets mit einem Feld des Riffs daneben (auch schräg),
 * nördlich von `CLIFF_V`; je eines das nächste Feld des Felsens
 */
export function cliffOf(world: World, g: Gebiet): readonly CliffCell[] {
  const had = CLIFFS.get(world);
  if (had) return had;
  const at = wasserField(world);
  const plan = wasserPlan();
  const out: CliffCell[] = [];
  if (at)
    for (const c of plan.values()) {
      if (c.kind !== 'water' || c.v < CLIFF_V) continue;
      const [x, y] = at(c.u, c.v);
      if (!g.cells.has(key(x, y))) continue;
      const rims: Spot[] = [];
      for (const [du, dv] of [
        [0, 1],
        [-1, 0],
        [1, 0],
        [-1, 1],
        [1, 1],
      ] as const)
        if (plan.get(`${c.u + du},${c.v + dv}`)?.kind === 'rim') rims.push([c.u + du, c.v + dv]);
      const rock = rims[0];
      if (rock) out.push({ x, y, rock: at(...rock) });
    }
  CLIFFS.set(world, out);
  return out;
}

/**
 * Ein Takt mit dem Kind im Boot (nach dem Fahren): Seerosen in Reichweite gehen auf; an der Klippe, bei einer Seekuh und
 * bei einem Delfin antwortet jede Stelle einmal je Ankunft (`near`, `klippe`). Ändert `p` und den Spielstand der Seerosen
 */
export function seeStep(s: Heralded, world: World, p: Paddle) {
  const g = tretGebiet(world);
  if (!g) return;
  if (!s.late) bloom(s, world, p);
  const was = new Set(p.near ?? []);
  const now: string[] = [];
  // an der Klippe: das nächste Feld des Gebiets an der Klippe
  let best: CliffCell | undefined;
  let d = Infinity;
  for (const c of cliffOf(world, g)) {
    const e = Math.hypot(c.x - p.x, c.y - p.y);
    if (e < d) [best, d] = [c, e];
  }
  if (best && (d <= CLIFF_NEAR || (was.has('klippe') && d <= CLIFF_LEAVE))) {
    now.push('klippe');
    if (!was.has('klippe')) p.klippe = { at: s.tick, x: p.x, y: p.y, yaw: p.yaw, rock: best.rock };
  }
  for (const sw of swimmersIn(world)) {
    const id = `${sw.species}:${sw.n}`;
    const [near, leave] = sw.species === 'seekuh' ? [COW_NEAR, COW_LEAVE] : [DOLPHIN_NEAR, DOLPHIN_LEAVE];
    const e = Math.hypot(sw.x - p.x, sw.y - p.y);
    if (e > (was.has(id) ? leave : near)) continue;
    now.push(id);
    if (!was.has(id)) greetSwimmer(sw, s.tick); // die Seekuh hebt den Kopf, der Delfin springt (nur Bild)
  }
  if (now.length) p.near = now;
  else delete p.near;
}

/** Seerosen, deren Knospe in Reichweite der Mitte des Boots liegt, gehen auf (gespeichert mit dem Takt) */
function bloom(s: Heralded, world: World, p: Paddle) {
  const open = bloomOf(s.packs);
  const more = rosesIn(world).filter(
    (r) => !r.leaf && !open.has(r.i) && Math.hypot(r.x - p.x, r.y - p.y) <= ROSE_REACH,
  );
  if (!more.length) return;
  const next = new Map(open);
  for (const r of more) next.set(r.i, s.tick);
  withBloom(s, next);
}
