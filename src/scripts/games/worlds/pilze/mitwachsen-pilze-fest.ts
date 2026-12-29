// Das Besondere des Pilzwalds (#298 PZ13, Plan docs/games/pilzwelt.md; Konzept „Pilzwelt öffnen“, „Das Besondere:
// die letzte Welt“, Variante A) – rein, ohne DOM. Mit dem Pilzwald ist die Reise durch alle acht Welten fertig; das soll
// das Kind spüren, festlich, aber ruhig, ohne Fanfare und ohne Ende des Spiels. Bild und Ton:
// mitwachsen-pilze-fest-look.ts.
// - Rückblick auf dem Weltenpilz (`rueckblick`, gespeichert `packs.pilze.rueckblick`, 0 … 8): Beim ersten Aufstieg
//   leuchtet an jeder Kehre der Rampe der nächste Fleck auf, in der Reihenfolge der Reise (Eis, Grotte, Wolken, Lava,
//   Wald, Wüste, Wasser), mit dem Ton der Torplatte seiner Welt; oben auf dem Hut leuchten alle, zuletzt der Pilzwald,
//   Glitzi fliegt einmal im großen Bogen um den Hut, Sporen steigen (`oben`). Nur weil das Kind geht, nie nach einer Uhr;
//   danach sind die Flecken einfach an, ohne Ton.
// - Fest auf der Lichtung (`fest`, gespeichert `packs.pilze.fest`): Ist das Pilztor offen, hat das Kind von jeder Art
//   aller Welten eines getroffen (die acht Pilz-Arten zuletzt; „getroffen genügt“) und schläft ein, ist das Fest fällig
//   (`faellig`). Am Morgen holt Glitzi es zur Lichtung (aus jedem anderen Bett mit dem warmen Abblenden des Morgen-Rufs,
//   `morgen`), dort ist das Fest gleich da (`tag`): Die Boten aller Welten sitzen auf den Blumenplätzen der abgebauten
//   Portale im Kreis um das Bett und winken, wenn das Kind zu ihnen kommt (einmal je Besuch ihr eigener Ton). Glitzi
//   hängt die Wimpelkette der acht Welten vom Riesenpilz über das Bett (`kette`, gespeichert) und spielt dabei einmal die
//   acht Töne der Torplatten. Am Abend gehen die Boten einer nach dem anderen heim (`abend`); mit dem Schlaf ist das Fest
//   vorbei (`vorbei`). Die Wimpelkette bleibt für immer und glimmt nachts. Das Kind muss nichts tun: Es kann gleich in
//   eine Welt fahren, das Fest wartet bis zum Abend.
// - Reise-Geschichte: Schläft das Kind nach dem Fest zum ersten Mal im Bett der Lichtung ein, erzählt der Gute-Nacht-Stein
//   einmal die ganze Reise (`erzaehlt`, gespeichert); die Wimpel leuchten dazu einer nach dem anderen.
// Kein neues Format des Spielstands (`VERSION` bleibt): Ältere Stände ohne Eintrag gelten als „noch nicht“, ein kaputter
// Eintrag fällt weg, andere Felder von `packs.pilze` bleiben. Nichts davon im Schlaf, nichts kommt auf das Kind zu.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Das Besondere)

import { type GateId, type Point } from '../../../../data/games/mitwachsen';
import { CARRIER } from '../../../../data/games/mitwachsen-abbau';
import { PILZE, FLECKEN } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { isRazed } from '../../mitwachsen-abbau';
import { allMet } from '../../mitwachsen-guide';
import type { HeraldEvents, HeraldRules, Heralded } from '../../mitwachsen-herald';
import type { PilzortEvent } from '../../mitwachsen-pack-types';
import type { Sight } from '../../mitwachsen-sight';
import { MORNING_FADE } from '../../mitwachsen-stage-door';
import type { World } from '../../mitwachsen-world';
import { weltenpilzOf } from './mitwachsen-weltenpilz';

type Packs = Readonly<Record<string, unknown>>;
const record = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/* ---------- Spielstand ---------- */

/** So viele Flecken leuchten (`packs.pilze.rueckblick`, 0 … 8); kaputt oder fehlend: 0 */
export function rueckblickOf(packs: Packs): number {
  const n = record(packs.pilze).rueckblick;
  return typeof n === 'number' && Number.isInteger(n) ? Math.max(0, Math.min(FLECKEN.length, n)) : 0;
}
/** Neuer Zustand der Pakete mit `n` leuchtenden Flecken; andere Felder von `packs.pilze` bleiben */
export const withRueckblick = (packs: Packs, n: number): Record<string, unknown> => ({
  ...packs,
  pilze: { ...record(packs.pilze), rueckblick: n },
});

/** Wie weit das Fest ist */
export type FestStage = 'faellig' | 'tag' | 'abend' | 'vorbei';
const STAGES: readonly FestStage[] = ['faellig', 'tag', 'abend', 'vorbei'];
/** Das Fest im Spielstand: Stufe, ob die Wimpelkette hängt, ob der Stein die Reise erzählt hat */
export type Fest = { stage: FestStage; kette?: true; erzaehlt?: true };

/** Das Fest (`packs.pilze.fest`); undefined: noch nicht fällig, kaputt oder unbekannte Stufe */
export function festOf(packs: Packs): Fest | undefined {
  const f = record(record(packs.pilze).fest);
  const stage = f.stage as FestStage;
  if (!STAGES.includes(stage)) return undefined;
  return {
    stage,
    ...(f.kette === true && { kette: true as const }),
    ...(f.erzaehlt === true && { erzaehlt: true as const }),
  };
}
/** Neuer Zustand der Pakete mit diesem Fest; andere Felder von `packs.pilze` und alle Pakete bleiben */
export const withFest = (packs: Packs, fest: Fest): Record<string, unknown> => ({
  ...packs,
  pilze: { ...record(packs.pilze), fest },
});

/** Hängt die Wimpelkette über dem Lichtungsbett? (für immer, sobald Glitzi sie aufgehängt hat) */
export const ketteHangs = (packs: Packs): boolean => !!festOf(packs)?.kette;

/* ---------- Was nur das Bild braucht (flüchtig, nie gespeichert) ---------- */

/**
 * Wann (Takt) etwas zuletzt geschah, damit das Bild die Szene spielt: je Fleck, wann er aufleuchtete; wann oben alle
 * leuchteten (`oben`); wann die Kette hing (`kette`); wann ein Bote winkte (je Welt); wann die Boten heimgingen
 * (`heim`); in welcher Nacht der Stein erzählte (`erzaehlt`: Takt des Einschlafens). Nach dem Laden leer: Was gespeichert
 * ist, ist dann einfach da (die Flecken an, die Kette hängt, ohne Szene)
 */
export const scene: {
  fleck: Map<number, number>;
  oben?: number;
  kette?: number;
  wink: Map<GateId, number>;
  heim?: number;
  erzaehlt?: number;
  near: Set<GateId>;
} = { fleck: new Map(), wink: new Map(), near: new Set() };

/** Vergessen, was im Bild läuft (für Tests und eine neue Welt) */
export function forgetFest() {
  scene.fleck.clear();
  scene.wink.clear();
  scene.near.clear();
  delete scene.oben;
  delete scene.kette;
  delete scene.heim;
  delete scene.erzaehlt;
}

/* ---------- Rückblick ---------- */

/** Die acht Flecken in der Welt: Feld je Stelle in `FLECKEN` (je Welt einmal gesucht); leer ohne Weltenpilz */
const spots = new WeakMap<World, readonly Point[]>();
export function fleckSpots(world: World): readonly Point[] {
  let out = spots.get(world);
  if (out) return out;
  const pilz = weltenpilzOf(world);
  const found: Point[] = [];
  for (const [x, y] of pilz?.cells ?? []) {
    const n = world.cell(x, y).note;
    if (n !== undefined && n >= 0 && n < FLECKEN.length) found[n] = [x, y];
  }
  out = found.length === FLECKEN.length && found.every(Boolean) ? found : [];
  spots.set(world, out);
  return out;
}

/** Winkel eines Felds um die Mitte des Weltenpilzes (Bogenmaß) */
const angleOf = (mid: readonly [number, number], x: number, y: number) =>
  Math.atan2(y + 0.5 - mid[1], x + 0.5 - mid[0]);
/** Abstand zweier Winkel (0 … π) */
const apart = (a: number, b: number) => Math.abs(((((a - b) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
/** Halbe Breite der Kehre um einen Fleck: So weit (Bogenmaß) vom Winkel seines Flecks leuchtet er auf */
export const KEHRE = Math.PI / 8;

/** Steht die Figur auf der Rampe des Weltenpilzes (Erdpfad über dem Moos, rund um den Hut)? */
export function onRampe(world: World, x: number, y: number): boolean {
  const pilz = weltenpilzOf(world);
  const c = world.cell(x, y);
  if (!pilz || c.deco || c.region !== 'pilze' || c.h <= PILZE.floor) return false;
  const r = Math.hypot(x + 0.5 - pilz.mid[0], y + 0.5 - pilz.mid[1]);
  const { inner, outer } = PILZE.weltenpilz.rampe;
  return r > inner - 1 && r < outer + 1;
}

/** Steht die Figur oben auf dem Hut des Weltenpilzes? */
export const onHut = (world: World, x: number, y: number): boolean =>
  world.cell(x, y).deco === 'weltenpilz' && world.cell(x, y).region === 'pilze';

/**
 * Der nächste Schritt des Rückblicks, wo die Figur steht (rein): Auf der Rampe leuchtet der nächste Fleck `n` (die
 * ersten sieben liegen neben der Rampe), wenn sie in seiner Kehre steht (höchstens `KEHRE` von seinem Winkel); oben auf
 * dem Hut alle übrigen (`oben`). Sonst nichts. Undefined, wenn alle schon leuchten
 */
export function rueckblickStep(
  world: World,
  n: number,
  x: number,
  y: number,
): { what: 'fleck'; n: number } | { what: 'oben'; n: number } | undefined {
  if (n >= FLECKEN.length) return undefined;
  const flecken = fleckSpots(world);
  const pilz = weltenpilzOf(world);
  if (!pilz || !flecken.length) return undefined;
  if (onHut(world, x, y)) return { what: 'oben', n };
  if (n >= FLECKEN.length - 1 || !onRampe(world, x, y)) return undefined;
  const [fx, fy] = flecken[n]!;
  return apart(angleOf(pilz.mid, x, y), angleOf(pilz.mid, fx, fy)) <= KEHRE ? { what: 'fleck', n } : undefined;
}

/** Der Fuß der Rampe: das Feld der Rampe am nächsten am ersten Fleck (dorthin führt Glitzi bis zum Rückblick) */
const feet = new WeakMap<World, readonly Point[]>();
export function rampeFoot(world: World): readonly Point[] {
  let out = feet.get(world);
  if (out) return out;
  const pilz = weltenpilzOf(world);
  const first = fleckSpots(world)[0];
  out = [];
  if (pilz && first) {
    const reach = Math.ceil(PILZE.weltenpilz.rampe.outer) + 2;
    let best: Point | undefined;
    let low = Infinity;
    for (let y = Math.floor(pilz.mid[1]) - reach; y <= pilz.mid[1] + reach; y++)
      for (let x = Math.floor(pilz.mid[0]) - reach; x <= pilz.mid[0] + reach; x++) {
        if (!onRampe(world, x, y) || world.cell(x, y).h !== Math.min(...PILZE.weltenpilz.rampe.levels)) continue;
        const d = Math.hypot(x - first[0], y - first[1]) + world.cell(x, y).h;
        if (d < low) [low, best] = [d, [x, y]];
      }
    if (best) out = [best];
  }
  feet.set(world, out);
  return out;
}

/* ---------- Fest ---------- */

/** Die Boten der Welten, die auf der Lichtung sitzen: je Welt der, der sie geöffnet hat (`CARRIER`), ohne Glitzi */
export const FEST_BOTEN: readonly GateId[] = ['eis', 'hoehle', 'lava', 'wald', 'sand', 'wasser', 'pilze'];

/**
 * Ist das Fest fällig, wenn das Kind jetzt einschläft? Das Pilztor ist offen und von jeder Art aller Gegenden ist ein
 * Tier getroffen (die Pilz-Arten zuletzt; `allMet` ohne Ausnahme), und es gab noch kein Fest
 */
export const festWanted = (s: Pick<Heralded, 'openGates' | 'met' | 'packs'> & Partial<Pick<Heralded, 'garden'>>) =>
  s.openGates.includes('pilze') && !festOf(s.packs) && allMet(s, []);

/**
 * Plätze der Boten (je Welt, in der Reihe `FEST_BOTEN`): vorn auf der Plattform ihres Portals im Kreis um das
 * Lichtungsbett (ein Feld von der Mitte zum Bett hin), wo nach dem Abbau die Blumen ihrer Welt blühen; steht sie noch,
 * sitzt der Bote auf ihr. Ohne Portal kein Platz
 */
export function seatsOf(world: World): { gate: GateId; at: Point }[] {
  const out: { gate: GateId; at: Point }[] = [];
  const [bx, by] = world.homes.lichtung.bed;
  for (const gate of FEST_BOTEN) {
    const p = world.portals.get(gate);
    if (!p) continue;
    // ein Feld vor der Mitte, zum Bett hin: nicht im Stein oder Kristall des Portals
    const [hx, hy] = p.home;
    out.push({ gate, at: [hx + Math.sign(bx - hx), hy + Math.sign(by - hy)] });
  }
  return out;
}

/** Steht die Plattform des Portals dieser Welt am Bett noch (dann sitzt der Bote obenauf)? */
export const seatRaised = (razed: readonly string[], gate: GateId) => !isRazed(razed, gate, 'home');

/** So nah (Felder, auch schräg) muss das Kind einem Boten kommen, damit er winkt; so weit weg, damit er es wieder tut */
export const WINK_NEAR = 2;
export const WINK_AGAIN = 4;
/** So viele Takte nach dem Aufwachen (oder Ankommen am Bett) hängt Glitzi die Kette auf */
export const KETTE_AFTER = 15;
/** So nah am Lichtungsbett (Felder) muss das Kind sein, damit Glitzi die Kette aufhängt */
export const KETTE_NEAR = 8;
/** So viele Takte nach dem Abend geht der nächste Bote heim */
export const HEIM_GAP = 30;

const cheb = (ax: number, ay: number, bx: number, by: number) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
/**
 * Steht die Figur auf der Lichtung selbst? Nach der Gegend des Felds, nicht nach der Karte (`realm`): Der Pilzwald und
 * die anderen Kessel liegen auf derselben Karte wie die Lichtung
 */
const onLichtung = (world: World, x: number, y: number) => world.cell(x, y).region === 'lichtung';

/** Was der Schritt des Festes vom Zustand sieht (`step` reicht den ganzen Zustand herein) */
type Fested = Heralded & { wokeAt?: number; sleptAt?: number; razed?: readonly string[] };

/** Ein freies Feld zum Aufwachen am Lichtungsbett (wie `wake` im Kern: die Plätze neben dem Bett) */
function lichtungSpot(s: Fested, world: World): Point | undefined {
  const home = world.homes.lichtung;
  const taken = (x: number, y: number) => s.animals.some((a) => a.x === x && a.y === y);
  return home.wake.find(([x, y]) => !world.cell(x, y).solid && !taken(x, y));
}

/** Nach jedem Befehl: der Rückblick (nur gehend), das Fest (Schlaf, Morgen, Kette, Winken, Abend) */
function step(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: HeraldEvents) {
  const f = s as Fested;
  const answers = events as unknown as { push(e: PilzortEvent): unknown };
  if (events.some((e) => e.type === 'sleep')) return sleepIn(f, world);
  if (s.sleeping) return;
  if (events.some((e) => e.type === 'wake')) wakeUp(f, world, events);
  if (cmd === 'move' && !s.ride) rueckblick(f, world, answers);
  fest(f, world, answers);
}

/** Einschlafen: Erzählt der Stein heute die Reise? Ist das Fest fällig? Ist es vorbei? */
function sleepIn(s: Fested, world: World) {
  const was = festOf(s.packs);
  if (was && was.stage !== 'faellig' && !was.erzaehlt && onLichtung(world, s.player.x, s.player.y)) {
    s.packs = withFest(s.packs, { ...was, erzaehlt: true });
    scene.erzaehlt = s.sleptAt ?? s.tick;
  }
  const now = festOf(s.packs);
  if (now && (now.stage === 'tag' || now.stage === 'abend')) {
    s.packs = withFest(s.packs, { ...now, stage: 'vorbei' });
    delete scene.heim;
  } else if (!now && festWanted(s)) s.packs = withFest(s.packs, { stage: 'faellig' });
}

/**
 * Aufwachen am Morgen des Festes: Glitzi holt das Kind zur Lichtung (aus einem anderen Bett mit dem warmen Abblenden des
 * Morgen-Rufs, `morgen`, wie vor eine Tür, die über Nacht aufwachte), das Fest ist da (`tag`)
 */
function wakeUp(s: Fested, world: World, events: HeraldEvents) {
  const f = festOf(s.packs);
  if (f?.stage !== 'faellig') return;
  if (!onLichtung(world, s.player.x, s.player.y)) {
    const at = lichtungSpot(s, world);
    if (!at) return; // kein Platz am Bett: Das Fest wartet auf den nächsten Morgen
    s.player = { x: at[0], y: at[1], dir: 's' };
    events.push({ type: 'inside', what: 'morgen', region: 'lichtung', fade: MORNING_FADE });
  }
  s.packs = withFest(s.packs, { ...f, stage: 'tag' });
  s.wokeAt = s.tick;
}

/** Der Rückblick: Steht die Figur in der Kehre des nächsten Flecks oder oben, leuchtet er (bzw. alle übrigen) */
function rueckblick(s: Fested, world: World, answers: { push(e: PilzortEvent): unknown }) {
  const n = rueckblickOf(s.packs);
  const next = rueckblickStep(world, n, s.player.x, s.player.y);
  if (!next) return;
  const flecken = fleckSpots(world);
  if (next.what === 'fleck') {
    const [x, y] = flecken[next.n]!;
    s.packs = withRueckblick(s.packs, next.n + 1);
    scene.fleck.set(next.n, s.tick);
    answers.push({ type: 'pilzort', x, y, ort: 'fleck', n: next.n });
    return;
  }
  const pilz = weltenpilzOf(world)!;
  s.packs = withRueckblick(s.packs, FLECKEN.length);
  for (let i = next.n; i < FLECKEN.length; i++) scene.fleck.set(i, s.tick + (i - next.n) * OBEN_GAP);
  scene.oben = s.tick;
  answers.push({ type: 'pilzort', x: Math.floor(pilz.mid[0]), y: Math.floor(pilz.mid[1]), ort: 'oben', n: next.n });
}
/** So viele Takte nach einander leuchten oben die übrigen Flecken */
export const OBEN_GAP = 4;

/** Das Fest am Tag: Kette aufhängen, Boten winken, am Abend gehen sie heim */
function fest(s: Fested, world: World, answers: { push(e: PilzortEvent): unknown }) {
  const f = festOf(s.packs);
  if (!f || (f.stage !== 'tag' && f.stage !== 'abend')) return;
  const bed = world.homes.lichtung.bed;
  const here = onLichtung(world, s.player.x, s.player.y);
  if (f.stage === 'tag' && s.late) {
    s.packs = withFest(s.packs, { ...f, stage: 'abend' });
    scene.heim = s.tick;
    return;
  }
  if (f.stage !== 'tag' || s.ride || !here) return;
  const near = cheb(s.player.x, s.player.y, bed[0], bed[1]) <= KETTE_NEAR;
  if (!f.kette && near && s.tick - (s.wokeAt ?? -Infinity) >= KETTE_AFTER) {
    s.packs = withFest(s.packs, { ...f, kette: true });
    scene.kette = s.tick;
    answers.push({ type: 'pilzort', x: bed[0], y: bed[1], ort: 'kette', n: 0 });
  }
  for (const { gate, at } of seatsOf(world)) {
    const d = cheb(s.player.x, s.player.y, at[0], at[1]);
    if (d >= WINK_AGAIN) scene.near.delete(gate);
    if (d > WINK_NEAR || scene.near.has(gate)) continue;
    scene.near.add(gate);
    scene.wink.set(gate, s.tick);
    answers.push({ type: 'pilzort', x: at[0], y: at[1], ort: 'bote', n: FLECKEN.indexOf(gate) });
  }
}

/** Die Regeln des Besonderen für `step` (`WorldRules.herald`); niemand läuft in sie hinein */
export const FEST_RULES: HeraldRules = { step, meet: () => false };

/** Welche Art auf dem Platz einer Welt sitzt (`CARRIER`: wer sie geöffnet hat; Lava: Pünktchen) */
export const boteOf = (gate: GateId) => CARRIER[gate];

/**
 * Sehenswürdigkeit des Rückblicks: Glitzi führt an den Fuß der Rampe des Weltenpilzes, bis der erste Fleck leuchtet
 * (still gerufen: `n` −1, kein Ton, kein Bild; PZ5 ließ das offen)
 */
export const RUECKBLICK_SIGHT: Sight = {
  id: 'pilze:weltenpilz',
  cells: (world) => rampeFoot(world),
  call: (_world, [x, y]) => ({ type: 'pilzort', x, y, ort: 'fleck', n: -1 }),
  color: '#c4b3ee',
};
