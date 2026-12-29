// Die vollständige Liste der Töne der Wüstenwelt (docs/games/wuestenwelt.md, Aufgabe 13 „Alle Töne der Wüste“, #217)
// stimmt mit dem Code überein: Jeder Ton, den die Wüste selbst spielt, steht dort in seiner Zeile mit seinen Noten (aus
// den Frequenzen gerechnet; bei Gleiten der Anfang), was stumm ist, steht unter „Immer stumm“ oder bei seinem Ort.
// Dafür läuft jedes Ereignis, das es gibt (alle Arten von `PackEvent`, alle Orte von `SandOrt`, `RideEvent` und
// `HeraldEvent`, vom Typprüfer vollständig verlangt), durch die Ton-Haken des Bilds der Wüste (`score`, `rideFx`,
// `heraldFx` in view-2d.ts): Klingt eines, muss es einer Zeile zugeordnet sein, die seine Noten nennt. Kommt ein Ton dazu
// oder ändert sich eine Note, schlägt der Test an, bis die Liste nachgezogen ist. Die gute Nacht (`goodNight`) prüft er
// über ihre Noten (`HAUCH`, `SEGLER_NIGHT`); die gebauten Töne des Kerns stehen nur mit Namen da. Bis Aufgabe 14 nur
// mit Schalter (`tryLive('sand')`).
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { SAND_BEINGS } from '../../../../data/games/mitwachsen-sand';
import { STORIES } from '../../../../data/games/mitwachsen-stories';
import type { HeraldEvent } from '../../mitwachsen-herald';
import type { PackEvent, RideEvent, SandOrt } from '../../mitwachsen-pack-types';
import type { State } from '../../mitwachsen-state';
import type { Scored } from '../../sfx';
import { DATTELBAHN } from './mitwachsen-dattelbahn-place';
import { ERD } from './mitwachsen-erdmaennchen';
import { CAMEL_SONG, HUM, POP_NOTES, SPLASH, WHISTLE } from './mitwachsen-erdmaennchen-look';
import { FUND_NOTES } from './mitwachsen-sand-buddel-look';
import { FACKEL_NOTES, STURM_CHORD } from './mitwachsen-sand-feuer-look';
import { DOOR_AWAKE } from './mitwachsen-sand-orte';
import { KRUG } from './mitwachsen-sand-orte-bild';
import { DUENENRUTSCHE } from './mitwachsen-sand-rutsche';
import { SWOOSH } from './mitwachsen-sand-rutsche-look';
import { HAUCH } from './mitwachsen-sand-wetter';
import { SEGLER } from './mitwachsen-segler';
import { GLOECKCHEN, HUII, SEGLER_NIGHT } from './mitwachsen-segler-look';
import { BELL, signal } from './mitwachsen-dattelbahn-look';
import { view } from './view-2d';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'H'];
/** Name der nächsten Note in gleichstufiger Stimmung (A4 = 440 Hz), etwa 261,63 → „C4“; H statt B wie im Deutschen */
const note = (hz: number): string => {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
};
const notesOf = (score: readonly Scored[]): string[] => score.map(([hz]) => note(hz));
const hz = (list: readonly number[]): Scored[] => list.map((f): Scored => [f, 0, 'sine', 0, 1, 0]);

/** Die Zeilen der Liste „Alle Töne der Wüste“, je Zeile die Zellen ohne Rand */
function table(): string[][] {
  const doc = readFileSync('docs/games/wuestenwelt.md', 'utf8');
  const from = doc.indexOf('### Alle Töne der Wüste');
  expect(from, 'Abschnitt „Alle Töne der Wüste“').toBeGreaterThan(0);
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
/** Jede Note von `score` steht in einer der Zeilen `labels` */
function namedIn(what: string, labels: readonly string[], score: readonly Scored[]): void {
  expect(labels.length, `${what}: klingt, steht aber in keiner Zeile der Liste`).toBeGreaterThan(0);
  const lines = labels.map(row);
  for (const n of notesOf(score))
    expect(
      lines.some((l) => said(l, n)),
      `${what}: ${n} nicht in ${labels.join(', ')}`,
    ).toBe(true);
}

/** Die acht Arten und die Erdmännchen: Name in der Liste (Zeile beginnt mit dem Namen) */
const BEINGS = Object.keys(SAND_BEINGS) as (keyof typeof SAND_BEINGS)[];
const nameOf = (s: string) => `${SAND_BEINGS[s as keyof typeof SAND_BEINGS].name} beim ersten Treffen`;

describe('Wüstenwelt: die Liste der Töne in der Doku stimmt mit dem Code', () => {
  it('Noten werden richtig benannt', () => {
    expect([261.63, 196, 440, 783.99, 110, 1046.5, 98].map(note)).toEqual(['C4', 'G3', 'A4', 'G5', 'A2', 'C6', 'G2']);
  });

  it('jede Zeile hat vier Zellen: wann, Ton, wie oft, Aufgabe', () => {
    expect(rows.length).toBeGreaterThan(40);
    for (const r of rows) expect(r, r[0]).toHaveLength(4);
  });

  it('die acht Arten: Name und Ruf beim ersten Treffen', () => {
    for (const s of BEINGS.filter((b) => b !== 'erdmaennchen')) names(nameOf(s), hz(SAND_BEINGS[s].tone.notes));
  });

  it('die Orte: Krüge, Düne, Blüte, Echo, Sandburg, Bau, Tür, Brunnen', () => {
    names('Klangkrüge', hz([...KRUG, ...KRUG.map((f) => f * 2)]));
    names('Erdmännchenbau', hz([392]));
    names('Funde der Buddelstellen', hz(FUND_NOTES.flat()));
  });

  it('Pyramide: Feuerschalen, Abzug des Sturms', () => {
    names('Feuerschale: Glitzi pustet sie an', hz([110, ...FACKEL_NOTES]));
    names('Der Sturm zieht ab', hz([196, ...STURM_CHORD]));
  });

  it('die Fahrzeuge: Rutsche, Dattelbahn, Segler', () => {
    names('Dünenrutsche: Losrutschen', SWOOSH);
    names(
      'Dünenrutsche: Losrutschen',
      SWOOSH.map(([f, l, w, g, s, d]): Scored => [f * s, l, w, g, 1, d]),
    ); // Ziel
    names('Dattelbahn: Losfahren', signal());
    names('Dattelbahn: Glocke am Halt', BELL);
    names('Sandsegler: Anfahren', HUII);
    names('Sandsegler: Ankommen', GLOECKCHEN);
    names('Sandsegler: Gute Nacht', SEGLER_NIGHT);
  });

  it('die Öffnung: Pfiff, Ploppen, Gießen, Melodie, Kamel; der Klangstein', () => {
    names('Morgen: die Erdmännchen', WHISTLE);
    names('Ritual: Erdmännchen ploppen', hz(POP_NOTES));
    names('Ritual: Gießen', SPLASH);
    names('Ritual: offen', CAMEL_SONG);
    names('Kamel legt sich ans Wasserloch', HUM);
    expect(STORIES['sand-offen'].melody).toBe(STORIES.sand.melody);
    names('Klangstein', hz(STORIES.sand.melody.notes.map(([f]) => f)));
  });

  it('die gute Nacht im Zeltbett: der Windhauch (Anfang und Ziel des Gleitens), danach alles still', () => {
    names('Gute Nacht im Zeltbett', HAUCH);
    names(
      'Gute Nacht im Zeltbett',
      HAUCH.map(([f, l, w, g, s, d]): Scored => [f * s, l, w, g, 1, d]),
    );
  });

  it('immer stumm: Sandwind, Sterne und Sternschnuppe, Abendrot, Licht im Zelt, Sandfahnen, Sturmglocke, Feuer, Boden und Gruppen', () => {
    const quiet = row('Immer stumm');
    for (const w of [
      'Sandwind',
      'Sternschnuppe',
      'Sternenhimmel',
      'Abendrot',
      'Licht im Zelt',
      'eingerollte Fennek',
      'Sandfahnen',
      'Sturmglocke',
      'brennende Feuerschalen',
      'Sandrose',
      'Chamäleon',
      'Echsen', // eingraben und auftauchen (#217 Review D)
      'Windrippeln', // #336 R2: Boden, Gruppen, Steppenläufer, Sandrose zum Finden
      'Schirmakazien',
      'Wüstengras',
      'Steppenläufer',
      'Sandrose im Sand',
    ])
      expect(quiet, w).toContain(w);
  });
});

/* ---------- Alle Ereignisse durch die Ton-Haken des Bilds der Wüste ---------- */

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
const ORTE: Record<SandOrt, true> = {
  ...{ krug: true, duene: true, bluete: true, garten: true, echo: true, burg: true, bau: true, puff: true },
  ...{ gipfel: true, tuer: true, halt: true, rad: true, wasser: true, palme: true, kaktus: true, trog: true },
  ...{ becken: true, schoepfen: true, datteln: true, feigen: true, fackel: true, warm: true, wind: true },
  ...{ sturm: true, buddeln: true, fund: true, zu: true },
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

/** Alle Spielarten eines Ereignisses: jede Zahl 0 … 9, jeder Ort der Wüste, jede Stimme der Wüste */
function packVariants(type: PackEvent['type']): PackEvent[] {
  const out: PackEvent[] = [];
  for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    for (const ort of keys(ORTE))
      for (const voice of BEINGS)
        out.push({
          type,
          x: 0,
          y: 0,
          n,
          stage: n,
          note: n,
          band: n,
          boat: 'an',
          voice,
          who: 'x',
          ort,
          dx: 0,
          dy: 0,
        } as unknown as PackEvent);
  return out;
}

/** In welchen Zeilen der Liste ein Ereignis eines Orts steht (klingt es und fehlt hier, schlägt der Test an) */
function packRows(e: PackEvent): string[] {
  if (e.type === 'meet') return [nameOf(e.voice)];
  if (e.type !== 'sandort') return [];
  const rows: Partial<Record<SandOrt, string>> = {
    krug: 'Klangkrüge',
    duene: 'Singende Düne',
    bluete: 'Blüte im Kakteengarten',
    echo: 'Echo am Sandsteinfelsen',
    burg: 'Sandburg',
    bau: 'Erdmännchenbau',
    tuer: e.n === DOOR_AWAKE ? 'Die wache Tür' : 'Schlafende Tür',
    rad: 'Brunnen mit voller Kanne',
    fackel: e.n ? 'Feuerschale: Glitzi pustet sie an' : 'Feuerschale: Glitzi ruft',
    wind: 'Wind in der Türnische',
    sturm: 'Der Sturm zieht ab',
    fund: 'Funde der Buddelstellen',
  };
  const label = rows[e.ort];
  return label ? [label] : [];
}

/** Die Zeilen eines Fahrzeug-Ereignisses der Wüste (Dünenrutsche, Dattelbahn, Sandsegler) */
function rideRows(e: RideEvent): string[] {
  if (e.id === DUENENRUTSCHE) return e.what === 'go' ? ['Dünenrutsche: Losrutschen'] : [];
  if (e.id === DATTELBAHN) {
    const rows: Partial<Record<RideEvent['what'], string>> = {
      go: 'Dattelbahn: Losfahren',
      nudge: 'Dattelbahn: Losfahren',
      stop: 'Dattelbahn: vor einem Tier',
      board: 'Dattelbahn: Einsteigen',
      arrive: 'Dattelbahn: Ankommen',
      leave: 'Dattelbahn: gleich wieder aussteigen',
      wave: 'Dattelbahn: Winken',
      alight: 'Dattelbahn: Aussteigen',
      halt: 'Dattelbahn: Glocke am Halt',
      snore: 'Dattelbahn: schläft',
    };
    const label = rows[e.what];
    return label ? [label] : [];
  }
  const rows: Partial<Record<RideEvent['what'], string>> = {
    go: 'Sandsegler: Anfahren',
    arrive: 'Sandsegler: Ankommen',
    nudge: 'Sandsegler: Anstoßen',
    stop: 'Sandsegler: Anstoßen',
    snort: 'Sandsegler: Anstoßen',
    leave: 'Sandsegler: Anstoßen',
  };
  const label = rows[e.what];
  return label ? [label] : [];
}

/** Die Zeilen eines Ereignisses der Erdmännchen und des Kamels */
function heraldRows(e: HeraldEvent): string[] {
  const rows: Partial<Record<HeraldEvent['what'], string>> = {
    call: 'Morgen: die Erdmännchen',
    pop: 'Ritual: Erdmännchen ploppen',
    pour: 'Ritual: Gießen',
    song: 'Ritual: offen',
    hum: 'Kamel legt sich ans Wasserloch',
  };
  const label = rows[e.what];
  return label ? [label] : [];
}

describe('Wüstenwelt: jedes Ereignis, das klingt, steht mit seinen Noten in der Liste', () => {
  it('Orte, Begegnungen, Feuerschalen, Sturm und Funde (`score`)', () => {
    const sounding = new Set<string>();
    for (const type of keys(PACK_TYPES))
      for (const e of packVariants(type)) {
        const score = view.score!(e) ?? [];
        if (!score.length) continue;
        sounding.add(e.type === 'sandort' ? `sandort ${e.ort}` : type);
        namedIn(`Ereignis ${type} ${e.type === 'sandort' ? e.ort : ''}`, packRows(e), score);
      }
    // wer klingt, steht hier; der Rest ist stumm (Garten ohne Wasser, Dünen, Gipfel, Halte, Wasserloch, Palme, Kaktus,
    // Trog, Becken, Buddeln, warme Hände …; Pflücken und Schöpfen spielt der Kern)
    expect([...sounding].sort()).toEqual(
      [
        'meet',
        ...['bau', 'bluete', 'burg', 'duene', 'echo', 'fackel', 'fund', 'krug', 'rad', 'sturm', 'tuer', 'wind'].map(
          (o) => `sandort ${o}`,
        ),
      ].sort(),
    );
  });

  it('die Fahrzeuge der Wüste (`rideFx`): jedes Ereignis mit und ohne Bimmeln, wartend und fahrend', () => {
    const extras = [{}, { ring: true }, { persist: true }, { persist: true, first: true }] as const;
    const states = [
      { player: { x: 0, y: 0 } }, // wartet am Halt
      { player: { x: 50, y: 50 }, ride: { id: DATTELBAHN } }, // fährt mit
    ] as unknown as State[];
    const events = [DUENENRUTSCHE, DATTELBAHN, SEGLER].flatMap((id) =>
      keys(RIDE_WHATS).flatMap((what) =>
        extras.map((extra) => ({ type: 'ride', what, id, x: 0, y: 0, ...extra }) as RideEvent),
      ),
    );
    const sounding = new Set<string>();
    for (const e of events)
      for (const state of states) {
        const score = view.rideFx!(e, state)?.score ?? [];
        if (!score.length) continue;
        sounding.add(`${e.id} ${e.what}`);
        namedIn(`${e.id} ${e.what}`, rideRows(e), score);
      }
    // wer klingt, steht hier; der Rest ist stumm (Einsteigen und Aussteigen von Rutsche und Segler, unterwegs …)
    expect([...sounding].sort()).toEqual(
      [
        `${DUENENRUTSCHE} go`,
        ...['go', 'nudge', 'stop', 'board', 'arrive', 'leave', 'wave', 'alight', 'halt', 'snore'].map(
          (w) => `${DATTELBAHN} ${w}`,
        ),
        ...['go', 'arrive', 'nudge', 'stop', 'snort', 'leave'].map((w) => `${SEGLER} ${w}`),
      ].sort(),
    );
  });

  it('die Erdmännchen und das Kamel (`heraldFx`)', () => {
    const sounding = new Set<string>();
    for (const what of keys(HERALD_WHATS))
      for (const n of [undefined, 0, 1, 2]) {
        const e = { type: 'herald', what, id: ERD, x: 0, y: 0, ...(n !== undefined && { n }) } as HeraldEvent;
        const score = view.heraldFx!(e, {} as State)?.score ?? [];
        if (!score.length) continue;
        sounding.add(what);
        namedIn(`Erdmännchen ${what}`, heraldRows(e), score);
      }
    expect([...sounding].sort()).toEqual(['call', 'hum', 'pop', 'pour', 'song']);
  });
});
