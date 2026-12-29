// Die vollständige Liste der Töne der Wald-Welt (docs/games/waldwelt.md, Aufgabe 11 „Alle Töne der Wald-Welt“, #147)
// stimmt mit dem Code überein: Jeder Ton, den die Wald-Welt selbst spielt, steht dort in seiner Zeile mit seinen Noten
// (aus den Frequenzen gerechnet), was stumm ist, steht unter „Immer stumm“ oder bei seinem Ort. Dafür läuft jedes
// Ereignis, das es gibt (alle Arten von `PackEvent`, `RideEvent` und `HeraldEvent`, vom Typprüfer vollständig verlangt),
// durch die Ton-Haken des Wald-Bilds (`score`, `rideFx`, `heraldFx` in view-2d.ts): Klingt eines, muss es einer Zeile
// zugeordnet sein, die seine Noten nennt. Kommt ein Ton dazu oder ändert sich eine Note, schlägt der Test an, bis die
// Liste nachgezogen ist. Die gute Nacht (`goodNight`) und die Höhepunkte der Gondel (`ambient`) prüfen die Tests unten
// über ihre Noten (`HUHU`, `TRAKTOR_NIGHT`, `markScore`); die gebauten Töne des Kerns stehen nur mit Namen da.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { STORIES } from '../../../../data/games/mitwachsen-stories';
import { WALD_SPECIES } from '../../../../data/games/mitwachsen-wald';
import type { HeraldEvent } from '../../mitwachsen-herald';
import type { PackEvent, RideEvent } from '../../mitwachsen-pack-types';
import type { State } from '../../mitwachsen-state';
import type { Scored } from '../../sfx';
import { FRIEND, markScore, stoneScore } from './mitwachsen-gondel-look';
import { KRONE, KRONE_SPEC } from './mitwachsen-gondel';
import { DISC, KNOCKS, MORNING, SONG } from './mitwachsen-specht-look';
import { SPECHT } from './mitwachsen-specht';
import { ANKUNFT, BRUMM, TRAKTOR_NIGHT } from './mitwachsen-traktor-look';
import { TRAKTOR, TRAKTOR_SPEC } from './mitwachsen-traktor';
import { SEILZUG } from './mitwachsen-seilzug';
import { BAUMRUTSCHE } from './mitwachsen-rutsche';
import { orteScore } from './mitwachsen-wald-orte-look';
import { HUHU } from './mitwachsen-wald-wetter';
import { view } from './view-2d';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'H'];
/** Name der nächsten Note in gleichstufiger Stimmung (A4 = 440 Hz), etwa 261,63 → „C4“; H statt B wie im Deutschen */
const note = (hz: number): string => {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
};
const notesOf = (score: readonly Scored[]): string[] => score.map(([hz]) => note(hz));

/** Die Zeilen der Liste „Alle Töne der Wald-Welt“, je Zeile die Zellen ohne Rand */
function table(): string[][] {
  const doc = readFileSync('docs/games/waldwelt.md', 'utf8');
  const from = doc.indexOf('### Alle Töne der Wald-Welt');
  expect(from, 'Abschnitt „Alle Töne der Wald-Welt“').toBeGreaterThan(0);
  const end = doc.indexOf('\n### ', from + 1);
  return doc
    .slice(from, end < 0 ? undefined : end)
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| ---') && !l.startsWith('| Wann '))
    .map((l) => l.slice(2, -2).split(' | '));
}
const rows = table();
/** Die Zeile, deren erste Zelle mit `label` beginnt (genau eine) */
function row(label: string): string {
  const hits = rows.filter(([first]) => first!.startsWith(label));
  expect(
    hits.map(([first]) => first),
    label,
  ).toHaveLength(1);
  return hits[0]!.join(' | ');
}
/** Nennt `line` die Note `n` als ganzes Wort („C4“ nicht in „C45“)? */
const said = (line: string, n: string) => new RegExp(`(^|[^A-Z#])${n}(?![0-9])`).test(line);
/** Die Zeile nennt jede Note von `score` */
function names(label: string, score: readonly Scored[]): void {
  const line = row(label);
  for (const n of notesOf(score)) expect(said(line, n), `${label}: ${n}`).toBe(true);
}
/** Jede Note von `score` steht in einer der Zeilen `labels` (ein Ton aus mehreren Teilen, etwa Stimme und Freundesklang) */
function namedIn(what: string, labels: readonly string[], score: readonly Scored[]): void {
  expect(labels.length, `${what}: klingt, steht aber in keiner Zeile der Liste`).toBeGreaterThan(0);
  const lines = labels.map(row);
  for (const n of notesOf(score))
    expect(
      lines.some((l) => said(l, n)),
      `${what}: ${n} nicht in ${labels.join(', ')}`,
    ).toBe(true);
}
const ev = (e: PackEvent): Scored[] => orteScore(e) ?? [];

describe('Wald-Welt: die Liste der Töne in der Doku stimmt mit dem Code', () => {
  it('Noten werden richtig benannt', () => {
    expect([261.63, 196, 440, 783.99, 73.42, 1046.5].map(note)).toEqual(['C4', 'G3', 'A4', 'G5', 'D2', 'C6']);
  });

  it('jede Zeile hat vier Zellen: wann, Ton, wie oft, Aufgabe', () => {
    expect(rows.length).toBeGreaterThan(30);
    for (const r of rows) expect(r, r[0]).toHaveLength(4);
  });

  it('die acht Arten: Name und Ruf beim ersten Treffen', () => {
    for (const s of Object.values(WALD_SPECIES))
      names(
        `${s.name} `,
        s.tone.notes.map((hz): Scored => [hz, 0, 'sine', 0, 1, 0]),
      );
    names('Klang des ersten Treffens', FRIEND);
  });

  it('die Orte: Rindenschiffchen, Laubhaufen, Klanghölzer, Zahlenpfad; der Wurzelbogen ist stumm', () => {
    names('Rindenschiffchen landet', ev({ type: 'schiffchen', x: 0, y: 0, boat: 'an' }));
    expect(ev({ type: 'schiffchen', x: 0, y: 0, boat: 'ab' })).toEqual([]);
    expect(row('Rindenschiffchen landet')).toContain('losschwimmen');
    names('Laubhaufen', ev({ type: 'laubhaufen', x: 0, y: 0 }));
    for (const n of [0, 1, 2, 3, 4]) {
      names('Klanghölzer', ev({ type: 'klangholz', x: 0, y: 0, n })); // mit der leisen Oktave darüber
      names('Zahlenpfad', ev({ type: 'waldzahl', x: 0, y: 0, n: n + 1 }));
    }
    expect(ev({ type: 'wurzelbogen', x: 0, y: 0 })).toEqual([]);
    expect(row('Immer stumm')).toContain('Wurzelbogen');
  });

  it('der Klangstein: die Melodie der Wald-Geschichte', () => {
    const melody = STORIES['wald-offen'].melody.notes.map(([hz]): Scored => [hz, 0, 'sine', 0, 1, 0]);
    expect(STORIES['wald-offen'].melody).toBe(STORIES.wald.melody);
    names('Klangstein', melody);
  });

  it('die Eichelgondel: Signal, drei Höhepunkte, Baumscheiben', () => {
    const signal = KRONE_SPEC.signal.map((hz): Scored => [hz, 0, 'sine', 0, 1, 0]);
    names('Eichelgondel: Losfahren', signal);
    names('Eichelgondel: Einsteigen', signal.slice(0, 1));
    for (const n of [1, 2, 3]) names(`Eichelgondel: Höhepunkt ${n}`, markScore(n));
    names('Baumscheiben der Gondel', stoneScore(3));
  });

  it('der Traktor: Signal, Brummen, Ankommen, gute Nacht', () => {
    const tut: Scored[] = [[TRAKTOR_SPEC.signal[1]!, 0, 'sine', 0, 1, 0]];
    names('Traktor: Einsteigen', tut);
    names('Traktor: Anstoßen', tut);
    // D3 gleitet auf A3, darunter D2: die Startnoten und das Ziel des Gleitens
    names('Traktor: Anfahren', BRUMM);
    names(
      'Traktor: Anfahren',
      BRUMM.map(([hz, len, wave, gain, slide, at]): Scored => [hz * slide, len, wave, gain, 1, at]),
    );
    names('Traktor: Ankommen', ANKUNFT);
    names('Traktor: Gute Nacht', TRAKTOR_NIGHT);
  });

  it('der alte Specht: Morgen, drei Klopfer, Vogellied; die gute Nacht im Waldbett', () => {
    names('Morgen: der alte Specht', MORNING);
    names(
      'Ritual: drei Klopfer',
      KNOCKS.map((hz): Scored => [hz, 0, 'sine', 0, 1, 0]),
    );
    names('Ritual: offen', SONG);
    names('Gute Nacht im Waldbett', HUHU);
  });

  it('Ritual: der Halt auf der Baumscheibe nennt ihren hohlen Ton', () => {
    names('Ritual: Halt auf der Baumscheibe', [DISC]);
  });
});

/* ---------- Alle Ereignisse durch die Ton-Haken des Wald-Bilds ---------- */

// Jede Art von Ereignis einmal; fehlt eine (oder kommt eine dazu), meldet sich der Typprüfer
const PACK_TYPES: Record<PackEvent['type'], true> = {
  ...{ snowman: true, icicle: true, column: true, olm: true, web: true, chimegate: true, lantern: true, heave: true },
  ...{ lapstone: true, numflag: true, treelamp: true, caveshroom: true, cavetower: true, numstone: true, echo: true },
  ...{ friends: true, bridge: true, stripe: true, sheep: true, bleat: true, cloudstone: true, potstone: true },
  ...{ numstar: true, bounce: true, fountain: true, pond: true, dandelion: true, geysir: true, meet: true },
  ...{ lavanum: true, organ: true, kuller: true, cairn: true, punkt: true, lavaort: true, wesen: true },
  ...{ wurzelbogen: true, laubhaufen: true, schiffchen: true, klangholz: true, waldzahl: true, waldbeeren: true },
  ...{
    waldteich: true,
    gondelzahl: true,
    sandort: true,
    wasserort: true,
    pilzort: true,
    innenwesen: true,
    waldamm: true,
  },
};
const RIDE_WHATS: Record<RideEvent['what'], true> = {
  ...{ appear: true, come: true, snort: true, nudge: true, board: true, leave: true, go: true, wave: true },
  ...{ stop: true, shoo: true, arrive: true, alight: true, feast: true, cheer: true, farewell: true, tunnel: true },
  ...{ guest: true, snore: true, lap: true, halt: true, onward: true },
};
const HERALD_WHATS: Record<HeraldEvent['what'], true> = {
  ...{ appear: true, arrive: true, call: true, nap: true, snore: true, wake: true, build: true, sink: true },
  ...{ pop: true, board: true, dig: true, dug: true, rolled: true, glitter: true, tap: true, plate: true },
  ...{ cool: true, song: true, pour: true, hum: true, stone: true, rush: true },
  ...{ blubb: true, pomf: true, feel: true },
};
const keys = <K extends string>(r: Record<K, true>) => Object.keys(r) as K[];
const SPECIES = Object.keys(WALD_SPECIES) as (keyof typeof WALD_SPECIES)[];
const nameOf = (s: string) => `${WALD_SPECIES[s as keyof typeof WALD_SPECIES].name} `;
/** Je ein Tier jeder Art der Wald-Welt (die Gondel fragt nach der Art eines Tiers, das ihr antwortet) */
const STATE = { animals: SPECIES.map((s) => ({ id: `t-${s}`, species: s })) } as unknown as State;

/** Alle Spielarten eines Ereignisses: jede Zahl 0 … 9, jedes Schiffchen, jede Stimme der Wald-Welt */
function packVariants(type: PackEvent['type']): PackEvent[] {
  const out: PackEvent[] = [];
  for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    for (const boat of ['ab', 'voll', 'an'] as const)
      for (const voice of SPECIES)
        out.push({
          type,
          x: 0,
          y: 0,
          n,
          stage: n,
          note: n,
          band: n,
          boat,
          voice,
          who: 'x',
          ort: 'stern',
          dx: 0,
          dy: 0,
        } as unknown as PackEvent);
  return out;
}

/** In welchen Zeilen der Liste ein Ereignis des Orts steht (klingt es und fehlt hier, schlägt der Test an) */
function packRows(e: PackEvent): string[] {
  switch (e.type) {
    case 'meet':
      return [nameOf(e.voice)];
    case 'schiffchen':
      return ['Rindenschiffchen landet'];
    case 'laubhaufen':
      return ['Laubhaufen'];
    case 'klangholz':
      return ['Klanghölzer'];
    case 'waldzahl':
      return ['Zahlenpfad'];
    case 'gondelzahl':
      return ['Baumscheiben der Gondel'];
    case 'waldamm': // die Damm-Aufgabe am Biberteich (#255 X6e)
      return e.was === 'nehmen' ? ['Damm: Stöcke nehmen'] : ['Damm: Lücke zu', 'Damm: zu'];
    default:
      return [];
  }
}

/** Die Zeilen eines Fahrzeug-Ereignisses der Wald-Welt (Eichelgondel, Traktor, Seilzug, Baumrutsche) */
function rideRows(e: RideEvent): string[] {
  if (e.id === BAUMRUTSCHE) return e.what === 'go' ? ['Baumrutsche: Losrutschen'] : [];
  if (e.id === SEILZUG) {
    const rows: Partial<Record<RideEvent['what'], string[]>> = {
      board: ['Seilzug: Einsteigen'],
      go: ['Seilzug: Anziehen'],
      wave: ['Seilzug: Winken'],
      arrive: ['Seilzug: Absetzen'],
      alight: ['Seilzug: Aussteigen'],
      nudge: ['Seilzug: Anstoßen'],
      appear: ['Seilzug: holt das Kind ab'],
      snore: ['Seilzug: schläft'],
    };
    return rows[e.what] ?? [];
  }
  if (e.id === KRONE) {
    const rows: Partial<Record<RideEvent['what'], string[]>> = {
      board: ['Eichelgondel: Einsteigen'],
      go: ['Eichelgondel: Losfahren'],
      wave: ['Eichelgondel: Winken'],
      arrive: ['Eichelgondel: Ankommen'],
      alight: ['Eichelgondel: Aussteigen'],
      nudge: ['Eichelgondel: Anstoßen'],
      stop: ['Eichelgondel: Anstoßen'],
      shoo: ['Eichelgondel: ein Tier hüpft'],
      snore: ['Eichelgondel: schläft'],
      // ein Tier antwortet der Gondel zum ersten Mal: seine Stimme und der Klang des ersten Treffens
      cheer: e.who ? [nameOf(e.who.slice(2)), 'Klang des ersten Treffens'] : [],
    };
    return rows[e.what] ?? [];
  }
  const rows: Partial<Record<RideEvent['what'], string[]>> = {
    board: ['Traktor: Einsteigen'],
    go: ['Traktor: Anfahren'],
    arrive: ['Traktor: Ankommen'],
    nudge: ['Traktor: Anstoßen'],
    stop: ['Traktor: Anstoßen'],
    snort: ['Traktor: Anstoßen'],
    leave: ['Traktor: Anstoßen'],
  };
  return rows[e.what] ?? [];
}

/** Die Zeilen eines Ereignisses des alten Spechts */
function heraldRows(e: HeraldEvent): string[] {
  if (e.what === 'tap') return [e.n === undefined ? 'Morgen: der alte Specht' : 'Ritual: drei Klopfer'];
  if (e.what === 'arrive') return ['Ritual: Halt auf der Baumscheibe'];
  if (e.what === 'song') return ['Ritual: offen'];
  return [];
}

describe('Wald-Welt: jedes Ereignis, das klingt, steht mit seinen Noten in der Liste', () => {
  it('Orte, Begegnungen und Baumscheiben (`score`)', () => {
    const sounding = new Set<string>();
    for (const type of keys(PACK_TYPES))
      for (const e of packVariants(type)) {
        const score = view.score!(e) ?? [];
        if (!score.length) continue;
        sounding.add(type);
        namedIn(`Ereignis ${type}`, packRows(e), score);
      }
    // wer klingt, steht hier; der Rest ist stumm (Wurzelbogen, Losschwimmen, Pflücken und Schöpfen spielt der Kern)
    expect([...sounding].sort()).toEqual([
      'gondelzahl',
      'klangholz',
      'laubhaufen',
      'meet',
      'schiffchen',
      'waldamm',
      'waldzahl',
    ]);
  });

  it('die Fahrzeuge der Wald-Welt (`rideFx`): jedes Ereignis mit und ohne Bimmeln, Tier und erstes Treffen', () => {
    const extras = [{}, { ring: true }, { persist: true }, { persist: true, first: true }] as const;
    const events = [KRONE, TRAKTOR, SEILZUG, BAUMRUTSCHE].flatMap((id) =>
      keys(RIDE_WHATS).flatMap((what) =>
        [undefined, ...SPECIES.map((s) => `t-${s}`)].flatMap((who) =>
          extras.map((extra) => ({ type: 'ride', what, id, x: 0, y: 0, ...(who && { who }), ...extra }) as RideEvent),
        ),
      ),
    );
    const sounding = new Set<string>();
    for (const e of events) {
      const score = view.rideFx!(e, STATE)?.score ?? [];
      if (!score.length) continue;
      sounding.add(`${e.id} ${e.what}`);
      namedIn(`${e.id} ${e.what}`, rideRows(e), score);
    }
    // wer klingt, steht hier; der Rest ist stumm (Erscheinen, Winken aus dem Traktor, Aussteigen aus dem Traktor …)
    expect([...sounding].sort()).toEqual(
      [
        ...['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'stop', 'shoo', 'snore', 'cheer'].map(
          (w) => `${KRONE} ${w}`,
        ),
        ...['board', 'go', 'arrive', 'nudge', 'stop', 'snort', 'leave'].map((w) => `${TRAKTOR} ${w}`),
        ...['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'appear', 'snore'].map((w) => `${SEILZUG} ${w}`),
        `${BAUMRUTSCHE} go`, // der einzige Ton der Baumrutsche (#168 Aufgabe C4)
      ].sort(),
    );
  });

  it('der alte Specht (`heraldFx`)', () => {
    const sounding = new Set<string>();
    for (const what of keys(HERALD_WHATS))
      for (const n of [undefined, 0, 1, 2]) {
        const e = { type: 'herald', what, id: SPECHT, x: 0, y: 0, ...(n !== undefined && { n }) } as HeraldEvent;
        const score = view.heraldFx!(e, STATE)?.score ?? [];
        if (!score.length) continue;
        sounding.add(what);
        namedIn(`Specht ${what}`, heraldRows(e), score);
      }
    expect([...sounding].sort()).toEqual(['arrive', 'song', 'tap']);
  });
});
