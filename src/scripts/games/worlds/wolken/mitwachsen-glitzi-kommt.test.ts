// Regression „Glitzi kommt nicht, obwohl alle Tiere getroffen“ (29.11.2026) mit den echten Spielständen aus dem
// localStorage (ohne Nebel, Schneemänner gekürzt): Beim Vater zog der verlaufene Pinguin auf die Schneewiese, ohne je in
// `met` zu stehen; die Leiste hakte ihn ab (getroffen oder daheim), `unmet` vermisste ihn, und Glitzi wurde nie fällig.
// Beim Sohn war Glitzi fällig und lag am Bett, aber nichts kündigte ihn an: Auf dem Gast-Platz der Lichtung stand Tok
// (der nach dem Höhlentor nur noch im Lokschuppen wohnt), kein Ruf, kein Funkelfreund. Geprüft wird der Ablauf des
// Vaters: alles getroffen, in der Höhle schlafen, Glitzi liegt am Höhlenbett; ebenso im Bett der Lichtung. Ohne Migration:
// Die alten Stände laufen unverändert durch `migrate`. Reine Regeln über `step` mit allen Paketen wie im Spiel.
import { describe, expect, it } from 'vitest';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { RegionId } from '../../../../data/games/mitwachsen';
import { slots } from '../../mitwachsen-album';
import { OPENING, allMet, unmet } from '../../mitwachsen-guide';
import { heraldOf } from '../../mitwachsen-herald';
import { arrowTo } from '../../mitwachsen-map';
import { wolkenWanted } from '../../mitwachsen-pack';
import { rideOf } from '../../mitwachsen-ride-save';
import { VERSION, migrate, progressFrom } from '../../mitwachsen-save';
import { CALM, goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, createWorld, standHeight, type World } from '../../mitwachsen-world';
import { BAHN_PACK, EIS_PACK, FAHRT_PACK, GRUBE_PACK, HOEHLE_PACK, WOLKEN_PACK } from '../../test-worlds';
import { BEDSIDE, DRACHE, GLITZI } from './mitwachsen-drache';
import { bettOf } from './mitwachsen-wolken-save';

/** Alle Pakete, die das Spiel mit diesen Ständen lädt */
const RULES = [FAHRT_PACK, EIS_PACK, BAHN_PACK, GRUBE_PACK, HOEHLE_PACK, WOLKEN_PACK];
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);

const LICHTUNG = [
  'hase',
  'igel',
  'schaf',
  'eichhoernchen',
  'ente',
  'kuh',
  'fuchs',
  'frosch',
  'biene',
  'schildkroete',
  'baer',
  'ziege',
];
const HOEHLE = [
  'maulwurf',
  'dachs',
  'grottenolm',
  'eidechse',
  'siebenschlaefer',
  'fledermaus',
  'murmeltier',
  'gluehwuermchen',
];
const EIS = [
  'eisbaer',
  'lemming',
  'moschusochse',
  'papageitaucher',
  'polarfuchs',
  'rentier',
  'robbe',
  'schneeeule',
  'walross',
];
const ids = (region: string, species: readonly string[]) => species.map((sp) => `${region}:${sp}`);

/** Vater, frischer Stand: kein `eis:pinguin` und kein `hoehle:tok` in `met`, der Pinguin wohnt auf der Schneewiese */
const FATHER = {
  v: VERSION,
  game: 'mitwachsen',
  age: 3,
  id: '1e03a3imwzgjp3m',
  seed: 1143164873,
  worldName: 'Lars',
  figureName: 'Lars',
  openGates: ['eis', 'hoehle'],
  metAnimals: [...ids('lichtung', LICHTUNG), ...ids('hoehle', HOEHLE), ...ids('eis', EIS)].sort(),
  homeAnimals: [
    { id: 'eis:pinguin', species: 'pinguin' },
    { id: 'hoehle:maulwurf', species: 'maulwurf' },
  ],
  position: [-134, -11],
  visits: 13,
  day: 11,
  packs: {
    eis: { v: 1, snow: { '110,-49': 3 }, gast: 2, lit: ['119,-41'] },
    fahrt: {
      raupe: { stage: 'bereit', gefahren: true },
      schlitten: { stage: 'fest' },
      hoehle: { stage: 'fest', gefahren: true },
      grube: { stage: 'bereit' },
    },
    bahn: { built: 2 },
    hoehle: { v: 1, lit: ['-191,20'], towers: {} },
  },
};

/** Sohn, alter Stand: alles getroffen, Glitzi fällig am Höhlenbett */
const SON = {
  v: VERSION,
  game: 'mitwachsen',
  age: 3,
  id: '1nck5clmwyyma1h',
  seed: 2456740615,
  worldName: 'Jonas Welt',
  figureName: 'Jonas',
  openGates: ['eis', 'hoehle'],
  metAnimals: [
    ...ids('lichtung', LICHTUNG),
    ...ids('hoehle', HOEHLE),
    ...ids('eis', ['pinguin', ...EIS]),
    'eis:pinguin:2',
    'eis:pinguin:3',
    'eis:pinguin:4',
    'hoehle:tok',
  ].sort(),
  homeAnimals: [
    { id: 'eis:pinguin', species: 'pinguin' },
    { id: 'hoehle:maulwurf', species: 'maulwurf' },
  ],
  position: [134, 0],
  visits: 9,
  day: 8,
  packs: {
    eis: { v: 1, snow: { '31,-126': 3, '35,-140': 3 }, gast: 2, lit: ['31,-142', '59,-237'] },
    fahrt: {
      rodel: { stage: 'offen' },
      schlitten: { stage: 'fest' },
      hoehle: { stage: 'fest', gefahren: true },
      grube: { stage: 'bereit', gefahren: true },
      raupe: { stage: 'bereit', gefahren: true },
      wolken: { stage: 'faellig' },
    },
    bahn: { built: 2 },
    hoehle: { v: 1, lit: ['205,-22'], towers: { '122,-11': 1 } },
    wolken: { bett: 'hoehle' },
  },
};

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

const worlds = new Map<number, World>();
/** Spielstand laden wie die Spielseite (`migrate`, ohne Migration auf eine neue Version) und starten: im Bett, schlafend */
function load(raw: unknown): { s: State; w: World } {
  const saved = migrate(JSON.parse(JSON.stringify(raw)));
  if (!saved) throw new Error('Spielstand lädt nicht');
  const p = progressFrom(saved);
  const w = worlds.get(saved.seed) ?? createWorld(saved.seed, RULES, p.packs);
  worlds.set(saved.seed, w);
  return { s: initialState(w, p, saved.seed ^ saved.visits), w };
}

const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);
const cheb = (a: { x: number; y: number }, [x, y]: readonly [number, number]) =>
  Math.max(Math.abs(a.x - x), Math.abs(a.y - y));

/** Aufwachen (eine Taste nach der Sperre beim Einschlafen) */
function wake(s: State, w: World): Run {
  const r = run(s, w, [...ticks(40), { type: 'move', dir: 's' }, ...ticks(5)]);
  expect(r.s.sleeping).toBe(false);
  return r;
}

/** Zum Bett der Gegend `realm` gehen (ein freies Nachbarfeld, zum Bett schauen) und schlafen */
function sleepIn(s: State, w: World, realm: RegionId): Run {
  const bed = w.homes[realm].bed;
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [bed[0] - dx, bed[1] - dy];
    if (standHeight(w, s.openGates, x, y) === null || w.realm(x, y) !== realm) continue;
    if (s.animals.some((a) => a.x === x && a.y === y)) continue;
    const r = run({ ...s, player: { x, y, dir } }, w, [{ type: 'action' }]);
    if (r.s.sleeping) return r;
  }
  throw new Error(`kein Platz am Bett ${realm}`);
}

/** Die Figur steht auf einem freien Nachbarfeld von Glitzi und schaut zu ihm */
function besideGlitzi(s: State, w: World): State {
  const d = glitzi(s)!;
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [d.x - dx, d.y - dy];
    if (standHeight(w, s.openGates, x, y) === null || s.animals.some((a) => a.x === x && a.y === y)) continue;
    if (!canStep(w, s.openGates, x, y, d.x, d.y)) continue;
    return { ...s, player: { x, y, dir } };
  }
  throw new Error('kein Platz neben Glitzi');
}

/** Leiste der Gegend: Ist jede Art abgehakt (getroffen oder daheim, ohne Gast und Landschaft)? */
const ticked = (s: State, realm: RegionId) => (slots(s, realm)[0] ?? []).every((slot) => slot.met);

describe('Glitzi kommt nicht, obwohl alle Tiere getroffen (Stand des Vaters)', () => {
  it('die Leiste ist voll abgehakt, also sind alle getroffen: Das Paket kommt, Glitzi kann kommen', () => {
    const { s } = load(FATHER);
    expect(s.met).not.toContain('eis:pinguin'); // so steht es im echten Stand
    for (const realm of ['lichtung', 'eis', 'hoehle'] as const) expect(ticked(s, realm), realm).toBe(true);
    expect(unmet(s, OPENING.wolken)).toBeUndefined(); // vorher: 'pinguin'
    expect(allMet(s, OPENING.wolken)).toBe(true);
    expect(wolkenWanted(s)).toBe(true);
  });

  for (const realm of ['hoehle', 'lichtung'] as const) {
    it(`in ${realm === 'hoehle' ? 'der Höhle' : 'der Lichtung'} schlafen: Glitzi wird fällig und liegt beim Aufwachen am Bett`, () => {
      const { s: s0, w } = load(FATHER);
      const awake = wake(s0, w).s;
      expect(rideOf(awake.packs).wolken).toBeUndefined(); // noch nicht fällig
      const night = sleepIn(awake, w, realm);
      expect(night.events.some((e) => e.type === 'herald' && e.id === DRACHE && e.what === 'appear')).toBe(true);
      expect(rideOf(night.s.packs).wolken?.stage).toBe('faellig');
      expect(bettOf(night.s.packs)).toBe(realm);
      const morning = wake(night.s, w).s;
      const d = glitzi(morning)!;
      expect(d).toBeDefined();
      expect(d.nap).toBe(true);
      expect(w.realm(d.x, d.y)).toBe(realm);
      expect(cheb(d, w.homes[realm].bed)).toBeLessThanOrEqual(BEDSIDE);
    });
  }

  it('das Männchen mit der Spitzhacke: Tok steht nicht mehr grau auf dem Gast-Platz, sobald Glitzi da ist', () => {
    const { s: s0, w } = load(FATHER);
    const morning = wake(sleepIn(wake(s0, w).s, w, 'lichtung').s, w).s;
    expect(heraldOf(morning)?.id).toBe(DRACHE); // vor Tok, dessen Tor schon offen ist
    const guest = slots(morning, 'lichtung').at(-1)?.[0];
    expect(guest?.species).toBe('drache');
    expect(guest?.met).toBe(false); // ein neuer Gast, noch nicht getroffen
    // hineinlaufen weckt ihn (sein Paket erledigt den Schritt, er singt nicht) und zählt als getroffen
    const woke = run(besideGlitzi(morning, w), w, [{ type: 'move', dir: besideGlitzi(morning, w).player.dir }]).s;
    expect(rideOf(woke.packs).wolken?.stage).toBe('bereit');
    expect(woke.met).toContain(DRACHE);
  });
});

describe('Glitzi kommt nicht: fällig, aber nicht angekündigt (Stand des Sohns)', () => {
  it('nach dem Laden liegt er schlafend am Höhlenbett; im Bett der Lichtung geschlafen, liegt er dort', () => {
    const { s: s0, w } = load(SON);
    expect(w.realm(s0.player.x, s0.player.y)).toBe('hoehle');
    const morning = wake(s0, w).s;
    const d = glitzi(morning)!;
    expect(d?.nap).toBe(true);
    expect(cheb(d, w.homes.hoehle.bed)).toBeLessThanOrEqual(BEDSIDE);
    const next = wake(sleepIn(morning, w, 'lichtung').s, w).s;
    const e = glitzi(next)!;
    expect(w.realm(e.x, e.y)).toBe('lichtung');
    expect(cheb(e, w.homes.lichtung.bed)).toBeLessThanOrEqual(BEDSIDE);
    expect(heraldOf(next)?.id).toBe(DRACHE); // Gast der Lichtungsleiste: Glitzi, nicht Tok
    expect(arrowTo(next, w)).toEqual(w.homes.lichtung.bed); // er schläft: Der Pfeil zeigt nicht zu ihm
  });

  it('er ruft leise mit seinem Schnarchen und der Funkelfreund führt zu ihm, bis er geweckt ist', () => {
    const { s: s0, w } = load(SON);
    let s = wake(s0, w).s;
    // ein paar Schritte vom Kissen weg, damit der Freund vorausfliegen kann
    const d = glitzi(s)!;
    const far = [...Array(9).keys()]
      .flatMap((r) => [
        [d.x + r + 4, d.y],
        [d.x - r - 4, d.y],
        [d.x, d.y + r + 4],
        [d.x, d.y - r - 4],
      ])
      .find(([x, y]) => standHeight(w, s.openGates, x!, y!) !== null && w.realm(x!, y!) === 'hoehle');
    s = { ...s, player: { x: far![0]!, y: far![1]!, dir: 's' } };
    // nach der Ruhe des Aufwachens drückt das Kind den Pfeil (es läuft): Gerufen wird nur, solange es läuft (#122)
    const r = run(s, w, [...ticks(CALM + 40), { type: 'tick', held: true }, ...ticks(40)]);
    const sights = r.events.flatMap((e) => (e.type === 'sight' && e.id === GLITZI ? [e] : []));
    const call = sights.find((e) => e.what === 'call');
    expect(call?.call).toEqual({ type: 'herald', what: 'snore', id: DRACHE, x: d.x, y: d.y });
    expect(sights.some((e) => e.what === 'friend')).toBe(true);
    // Vorrang vor Laterne und Klangstein, die näher am Bett stehen
    expect(goalsOf(r.s, w, sightsOf(RULES))[0]?.sight.id).toBe(GLITZI);
    // geweckt: Ruhe (danach lockt sein Sattel am Kissen)
    const near = besideGlitzi(r.s, w);
    const woke = run(near, w, [{ type: 'move', dir: near.player.dir }, ...ticks(CALM + 80)]);
    expect(rideOf(woke.s.packs).wolken?.stage).toBe('bereit');
    expect(woke.events.some((e) => e.type === 'sight' && e.id === GLITZI && e.what === 'call')).toBe(false);
  });

  it('am Abend schlafend (`schlaeft`) lockt er nicht: wecken geht erst am nächsten Spieltag', () => {
    const late = {
      ...SON,
      packs: { ...SON.packs, fahrt: { ...SON.packs.fahrt, wolken: { stage: 'faellig', schlaeft: true } } },
    };
    const { s: s0, w } = load(late);
    const r = run(wake(s0, w).s, w, ticks(CALM + 200));
    expect(r.events.some((e) => e.type === 'sight' && e.id === GLITZI)).toBe(false);
  });
});
