// Die vollständige Liste der Töne drinnen (docs/games/pyramide-innen.md, „Alle Töne drinnen“, #234 P9; Konzeptseite:
// „Die Spec bekommt eine vollständige Liste der Töne drinnen“) stimmt mit dem Code überein: Jedes Ereignis eines Wesens
// (jede Art, Antwort und Melden) läuft durch den Ton-Haken der Pyramide (`score`); klingt es, nennt seine Zeile seine
// Noten (aus den Frequenzen gerechnet) bzw. bei Rauschen seine Mitte. Dazu der Stille-Test drinnen (Konzeptseite:
// „Töne: Stille-Test drinnen, nichts im Takt“): zehn Minuten an jeder Mumie, im Bett der Bettkammer und an jeder Bahn
// eines Skarabäus; von selbst klingt höchstens einmal das Rieseln je Mumie.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryInside, tryLive } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { InsideEvent, PackEvent } from '../../mitwachsen-pack-types';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { packScore } from '../../mitwachsen-view';
import { createWorld, type World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { view } from './index';
import { SONNE_TOENE } from './mitwachsen-pyramide-sonne-look';
import { WESEN_ARTEN, wesenOf, type WesenArt } from './mitwachsen-pyramide-wesen';

const RULES = [SAND_PACK, PYRAMIDE_PACK];
const AWAKE = { sand: { fackeln: [0, 1, 2, 3, 4, 5] }, innen: { wach: ['pyramide'] } };

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'H'];
/** Name der nächsten Note (A4 = 440 Hz), H statt B wie im Deutschen; Rauschen als „Rauschen um 2,8 kHz“ */
const nameOf = ([hz, , wave]: Scored): string => {
  if (wave === RAUSCHEN) return `Rauschen um ${(hz / 1000).toFixed(1).replace('.', ',')} kHz`;
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
};
/** Gleitet ein Ton um einen Ganzton oder mehr, auch seine Zielnote (weniger ist nur Färbung: Kichern, Zirpen) */
const glides = (t: Scored) => t[2] !== RAUSCHEN && Math.abs(12 * Math.log2(t[4])) >= 2;
const namesOf = (score: readonly Scored[]): string[] =>
  score.flatMap((t) =>
    glides(t) ? [nameOf(t), nameOf([t[0] * t[4], ...t.slice(1)] as unknown as Scored)] : [nameOf(t)],
  );

/** Die Zeilen der Liste „Alle Töne drinnen“, je Zeile die Zellen ohne Rand */
function table(): string[][] {
  const doc = readFileSync('docs/games/pyramide-innen.md', 'utf8');
  const from = doc.indexOf('### Alle Töne drinnen');
  expect(from, 'Abschnitt „Alle Töne drinnen“').toBeGreaterThan(0);
  const end = doc.slice(from + 1).search(/\n#{2,3} /);
  return doc
    .slice(from, end < 0 ? undefined : from + 1 + end)
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| ---') && !l.startsWith('| Wann '))
    .map((l) => l.slice(2, -2).split(' | '));
}
/** Nennt `line` die Note `n` als ganzes Wort („C4“ nicht in „C45“)? */
const said = (line: string, n: string) =>
  n.startsWith('Rauschen') ? line.includes(n) : new RegExp(`(^|[^A-Z#])${n}(?![0-9])`).test(line);

/** Die Zeile je Art und Ereignis */
const ROW: Readonly<Record<WesenArt, string>> = {
  mumie: 'Mumie kichert',
  skarabaeus: 'Skarabäus zirpt',
  pharao: 'Pharao gähnt',
  krug: 'Krug „tsss“',
};

/** Die Zeile je Ereignis der Geschichte und des Geheimgangs (P11) */
const STORY_ROW: Readonly<Record<string, string>> = {
  kaeferwand: 'Käferwand gleitet',
  kugel: 'Skarabäus gibt eine Sonnenkugel',
  spiegel: 'Spiegel glänzt',
  sonnenstueck: 'Spiegel wird hell',
  sonne: 'Die Sonne leuchtet wieder',
};

describe('Alle Töne drinnen (#234 P9)', () => {
  const rows = table();
  const row = (label: string) => rows.filter(([first]) => first!.startsWith(label));

  it('jedes Ereignis jedes Wesens: klingt es, nennt seine Zeile jede Note (bzw. das Rauschen)', () => {
    const bad: string[] = [];
    for (const who of Object.keys(WESEN_ARTEN) as WesenArt[])
      for (const act of ['antwort', 'nah'] as const) {
        const e: PackEvent = { type: 'innenwesen', x: 0, y: 0, who, act };
        const score = packScore([view], e);
        if (!score.length) continue;
        const label = act === 'nah' ? 'Sand rieselt' : ROW[who];
        const hits = row(label);
        if (hits.length !== 1) {
          bad.push(`${who}/${act}: ${hits.length} Zeilen „${label}“`);
          continue;
        }
        const line = hits[0]!.join(' | ');
        for (const n of namesOf(score)) if (!said(line, n)) bad.push(`${label}: ${n} fehlt`);
      }
    expect(bad).toEqual([]);
  });

  it('jedes Ereignis der Geschichte und des Geheimgangs (P11): seine Zeile nennt jede Note (bzw. das Rauschen)', () => {
    const bad: string[] = [];
    for (const [who, label] of Object.entries(STORY_ROW)) {
      const score = packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' });
      const hits = row(label);
      if (!score.length || hits.length !== 1) {
        bad.push(`${who}: ${score.length} Töne, ${hits.length} Zeilen „${label}“`);
        continue;
      }
      const line = hits[0]!.join(' | ');
      for (const n of namesOf(score)) if (!said(line, n)) bad.push(`${label}: ${n} fehlt`);
    }
    expect(Object.keys(STORY_ROW).sort()).toEqual(Object.keys(SONNE_TOENE).sort());
    expect(bad).toEqual([]);
  });

  it('nur die Mumie meldet sich hörbar von selbst, alles andere nur als Antwort; das Zischen gehört dem Krug', () => {
    const quiet = (Object.keys(WESEN_ARTEN) as WesenArt[]).filter(
      (who) => packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'nah' }).length === 0,
    );
    expect(quiet.sort()).toEqual(['krug', 'pharao', 'skarabaeus']);
    const hiss = (Object.keys(WESEN_ARTEN) as WesenArt[]).filter((who) =>
      packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' }).some(
        ([hz, , w]) => w === RAUSCHEN && hz > 4000,
      ),
    );
    expect(hiss).toEqual(['krug']);
    expect(row('Sand rieselt')[0]!.join(' ')).toContain('höchstens einmal je Mumie und Besuch');
  });

  it('die Töne von Tür, Treppe, Raus (P5), Mond-Knopf (P10), Geheimgang und Flug (P11), Morgen-Ruf (#255 K2), Korb-Aufzug (#255 X1d) stehen mit Namen da, jede Art des Ereignisses', () => {
    const whats: Record<InsideEvent['what'], string> = {
      in: 'Tür hinein',
      stair: 'Treppe',
      out: 'Tür hinaus zu Fuß',
      raus: 'Tür hinaus zu Fuß, Raus-Knopf',
      mond: 'Mond-Knopf',
      geheim: 'Durch den offenen Geheimgang',
      flug: 'Lichtschacht',
      sinken: 'Korb-Aufzug',
      morgen: 'Morgen-Ruf',
    };
    expect(Object.values(whats).filter((label) => row(label).length !== 1)).toEqual([]);
  });
});

describe('Stille-Test drinnen: zehn Minuten, nichts im Takt (#234 P9)', () => {
  beforeAll(() => {
    tryLive('sand');
    tryInside('pyramide');
  });
  afterAll(() => {
    tryLive('sand', false);
    tryInside('pyramide', false);
  });

  let built: World | undefined;
  const world = () => (built ??= createWorld(1, RULES));
  const at = (p: Point, dir: Dir): State => {
    const s = initialState(world(), { openGates: ['sand'], packs: structuredClone(AWAKE) }, 1, 4);
    return { ...s, sleeping: false, wokeAt: -100, player: { x: p[0], y: p[1], dir } };
  };
  /** Zehn Minuten Takte an Feld `p`: die Takte, zu denen etwas von selbst klingt */
  function heard(s: State): number[] {
    const out: number[] = [];
    const tick: Cmd = { type: 'tick' };
    for (let t = 0; t < 6000; t++) {
      const r = step(s, world(), tick, undefined, undefined, RULES);
      s = r.state;
      const sounds = r.events.filter((e: GameEvent) => e.type === 'innenwesen' && packScore([view], e).length > 0);
      if (sounds.length) out.push(t);
    }
    return out;
  }

  it('an jeder Mumie höchstens einmal das Rieseln, an Pharao, Krug, Skarabäen und im Bett nichts', () => {
    const w = world();
    const places: { name: string; p: Point; dir: Dir; most: number }[] = [];
    for (const b of wesenOf(w)) {
      const c = b.lane?.[0] ?? b.cells[0]!;
      const [dx, dy] = DIRS[b.lane ? 's' : b.dir];
      places.push({
        name: b.id,
        p: [c[0] + dx * 2, c[1] + dy * 2],
        dir: b.lane ? 'n' : b.dir,
        most: b.kind === 'mumie' ? 1 : 0,
      });
    }
    const bad: string[] = [];
    for (const { name, p, dir, most } of places) {
      const ticks = heard(at(p, dir));
      if (ticks.length > most) bad.push(`${name}: ${ticks.length} Mal (${ticks.slice(0, 5).join(', ')})`);
    }
    // im Bett der Bettkammer schlafend
    const bed = findBed(w);
    if (bed) {
      const s = { ...at(bed, 's'), sleeping: true };
      const ticks = heard(s);
      if (ticks.length) bad.push(`Bett: ${ticks.length} Mal`);
    } else bad.push('kein Bett gefunden');
    expect(bad).toEqual([]);
  });
});

/** Das Bett der Bettkammer (Feld mit `deco` 'bed' in der Pyramide) */
function findBed(w: World): Point | undefined {
  const way = w.insides!.get('pyramide')!;
  const [x0, y0] = way.landing[0]!;
  for (let r = 0; r < 30; r++)
    for (let x = x0 - r; x <= x0 + r; x++)
      for (let y = y0 - r; y <= y0 + r; y++)
        if (w.realm(x, y) === 'pyramide' && w.cell(x, y).deco === 'bed') return [x, y];
  return undefined;
}
