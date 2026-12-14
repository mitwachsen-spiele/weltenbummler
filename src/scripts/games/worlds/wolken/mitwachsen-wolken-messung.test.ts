// Messung (kein Gate) für den Umbau der Wolkenwelt (#29, Spike U1 #45, docs/games/wolkenwelt.md, Nachtrag „Umbau
// U1–U8“): je Seed die Lage des Gangs, der Wolkensteg (zu Fuß, seit U4 #48 auch von der Tür), der Weg zu Fuß von der Mündung zum Bett und Glitzis Flüge
// (seit U3 #47 gebaut: Lichtungsbett → Wolkenbett und zurück, Festfahrt; geschätzt: Lichtungsbett → Ankunftswolke wie
// vor U3, → Wolkenbett im Entwurf für U5, aus Gletschertal und Grotte bis zum Wolkenbett durch den Gang) samt Flugzeit
// je `pace` wie `rideTicks`; seit U7 (#51) Kulisse je 100 begehbare Felder, Türmchen und treibende Wölkchen. Läuft nur mit
// `MITWACHSEN_MEASURE=<Datei>` (eine Zeile JSON je Seed, dazu `<Datei>.txt` mit der Zusammenfassung), Seeds aus
// `MITWACHSEN_SEEDS` (etwa `1-900`), in Stücken zu 50; mehrere Bereiche parallel in eigenen Läufen, dann die Zeilen
// zusammen auswerten. Aufruf etwa:
// MITWACHSEN_MEASURE=/tmp/w.jsonl MITWACHSEN_SEEDS=1-300 npx vitest run src/scripts/games/worlds/wolken/mitwachsen-wolken-messung.test.ts
import { appendFileSync, writeFileSync } from 'node:fs';
import { afterAll, describe, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS } from '../../../../lib/games/front';
import { BESIDE, plateRow } from '../../mitwachsen-bay';
import { canStep, createWorld, type World } from '../../mitwachsen-world';
import { BAHN_PACK, BUILT, EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, seedChunks, seedRange } from '../../test-worlds';
import { WOLKEN, WOLKEN_ROOM } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { standHeight } from '../../mitwachsen-world';
import { GUEST, cushionOf } from './mitwachsen-drache';
import { clear, legOf } from './mitwachsen-flight-way';
import { driftTracks } from './mitwachsen-himmel';
import { WOLKEN_SPEC, buddyRoute, feastRoute, flightRoute, wolkenAt } from './mitwachsen-flight';

const OUT = process.env.MITWACHSEN_MEASURE;
const [FROM, TO] = (process.env.MITWACHSEN_SEEDS ?? '1-50').split('-').map(Number) as [number, number];
/** Wolkenbett [quer, vom Tor weg]: vor U5 und im Entwurf V2 (seit U5 #49 gebaut, mitwachsen-wolken-plan.test.ts) */
const BEDS = { heute: [-13, 20], entwurf: [-9, 14] } as const;
/** Glitzis Kissen auf der Ankunftswolke bis U3 (#47) [quer, vom Tor weg], nur noch zum Vergleich */
const ARRIVAL = [-3, 4] as const;
const PACES = [1, 1.1, 1.2, 1.3, 1.36];

const man = (a: readonly number[], b: readonly number[]) => Math.abs(a[0]! - b[0]!) + Math.abs(a[1]! - b[1]!);
/** Takte eines Flugs der Länge `len` wie `rideTicks` (Paket der Fahrzeuge): nie mehr als 10 % über dem Tempo */
const ticks = (len: number, pace: number) =>
  Math.min(Math.max(200, Math.ceil(len / (pace * 1.1))), Math.max(150, Math.round(len / pace)));

function steps(w: World, from: Point, to: Point): number {
  const k = (p: Point) => `${p[0]},${p[1]}`;
  const dist = new Map([[k(from), 0]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    if (k(p) === k(to)) return dist.get(k(p))!;
    for (const [dx, dy] of Object.values(DIRS)) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (dist.has(k(q)) || !canStep(w, ['wolken'], ...p, ...q)) continue;
      dist.set(k(q), dist.get(k(p))! + 1);
      queue.push(q);
    }
  }
  return -1;
}

type Row = Record<string, number | string>;

/**
 * Gebaut seit U8 (#52): aus Gletschertal und Grotte bis aufs Kissen am Wolkenbett, durch die Tür seiner Welt bzw. gerade
 * über die Felsen (nur, wo alles erkundet und offen ist; hier ohne Nebel gemessen), dazu ob der gerade Weg ohne Nebel
 * überhaupt ginge (keine Torplatte, kein Land hinter einem geschlossenen Tor)
 */
function afar(w: World, row: Row) {
  for (const bett of ['eis', 'hoehle'] as const) {
    row[`${bett}-gang`] = (buddyRoute(w, bett)?.path.length ?? 0) - 1;
    row[`${bett}-gerade`] = (buddyRoute(w, bett, true)?.path.length ?? 0) - 1;
    row[`${bett}-frei`] = clear(
      legOf(w, bett, cushionOf(w, bett), cushionOf(w, 'wolken')),
      ['eis', 'hoehle', 'wolken'],
      () => true,
    )
      ? 1
      : 0;
  }
}

const rows: Row[] = [];

function measure(seed: number): Row {
  const w = createWorld(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT);
  const g = w.gates.get('wolken')!;
  const at = wolkenAt(w, g);
  const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
  const mouth = at(0, 1);
  const row: Row = {
    seed,
    lage: g.out.join(','),
    // Steg zu Fuß vom Ende des Gangs bis zur Mündung (seit U4 #48 mit Ecke, wenn die Welt neben dem Gang liegt), dazu
    // der Weg von der Tür; `quer`: so weit liegt die Welt neben dem Gang
    steg: steps(w, end, mouth),
    tuer: steps(w, g.mid, mouth),
    quer: Math.abs((mouth[0] - end[0]) * g.out[1] - (mouth[1] - end[1]) * g.out[0]),
  };
  row.fuss = steps(w, mouth, w.homes.wolken.wake[0]!);
  const r = buddyRoute(w, 'lichtung')!;
  const len = r.path.length - 1;
  const cloud = at(...ARRIVAL);
  // der Flug geht durch den Gang an der Seite der Landung (`gateAt(w, deep, u)`), dann gerade zum Kissen am Wolkenbett
  const perp: Point = [-g.out[1], g.out[0]];
  const deepOf = (s: number): Point => [end[0] + perp[0] * s, end[1] + perp[1] * s];
  const u = [BESIDE, -BESIDE].find((s) => r.path.some((p) => p[0] === deepOf(s)[0] && p[1] === deepOf(s)[1]))!;
  const deep = deepOf(u);
  const upTo = r.path.findIndex((p) => p[0] === deep[0] && p[1] === deep[1]);
  row.ankunft = upTo + man(deep, cloud);
  row['bett-heute'] = len; // gebaut (#47)
  row.zurueck = (buddyRoute(w, 'wolken')?.path.length ?? 1) - 1;
  const door: Point = [g.mid[0] + perp[0] * u, g.mid[1] + perp[1] * u];
  const guest = (b: readonly [number, number]): Point => {
    const p = at(...b);
    return [p[0] + GUEST[0], p[1] + GUEST[1]];
  };
  for (const [name, b] of Object.entries(BEDS)) {
    if (name !== 'heute') row[`bett-${name}`] = upTo + man(deep, guest(b));
    for (const bett of ['eis', 'hoehle'] as const) {
      const f = flightRoute(w, bett);
      const land = plateRow(g, u);
      if (f) row[`${bett}-${name}`] = f.path.length - 1 + man(land, door) + man(door, deep) + man(deep, guest(b));
    }
  }
  row.fest = (feastRoute(w)?.path.length ?? 1) - 1;
  afar(w, row);
  // Höhe und Himmel (U7 #51): Kulisse je 100 begehbare Felder (Fenster wie der Test der Füllung), Türmchen, Wölkchen
  let [walk, kulisse, towers] = [0, 0, 0];
  for (let o = 0; o <= 2 * WOLKEN.shape.ry + WOLKEN.margin; o++)
    for (let v = -WOLKEN_ROOM.rx; v <= WOLKEN_ROOM.rx; v++) {
      const p = at(v, o);
      const c = w.cell(...p);
      if (c.region === 'wolken' && standHeight(w, [], ...p) !== null) walk++;
      if (c.deco && ['cloudclover', 'cloudflower', 'stardust', 'starlantern', 'cloudtower'].includes(c.deco)) kulisse++;
      if (c.deco === 'cloudtower') towers++;
    }
  Object.assign(row, { walk, kulisse: Math.round((kulisse / walk) * 1000) / 10, towers, drift: driftTracks(w).length });
  row.kissen = String(cushionOf(w, 'wolken'));
  return row;
}

describe.runIf(!!OUT)('Messung für den Umbau der Wolkenwelt', () => {
  afterAll(() => {
    const q = (key: string) => {
      const v = rows.map((r) => Number(r[key])).filter((x) => x >= 0);
      if (key.endsWith('-frei')) return [v.filter((x) => x).length, v.length, 0, 0];
      v.sort((a, b) => a - b);
      return [0.5, 0.85, 0.95].map((p) => v[Math.floor(p * (v.length - 1))]).concat(v.at(-1) ?? 0);
    };
    const lines = [`Seeds ${FROM}–${TO} (${rows.length}), Median/85 %/95 %/Höchstwert:`];
    for (const key of [
      'steg',
      'tuer',
      'quer',
      'fuss',
      'ankunft',
      'bett-heute',
      'zurueck',
      'bett-entwurf',
      'fest',
      'eis-entwurf',
      'hoehle-entwurf',
      'eis-gang',
      'hoehle-gang',
      'eis-gerade',
      'hoehle-gerade',
      'eis-frei',
      'hoehle-frei',
      'walk',
      'kulisse',
      'towers',
      'drift',
    ])
      lines.push(`${key}: ${q(key).join(' / ')}`);
    for (const key of ['bett-heute', 'zurueck', 'bett-entwurf', 'fest', 'hoehle-entwurf', 'eis-gang', 'hoehle-gang'])
      for (const pace of PACES) {
        const over = rows.filter((r) => ticks(Number(r[key]), pace) > 300).map((r) => r.seed);
        const worst = Math.max(...rows.map((r) => Number(r[key])));
        const t = ticks(worst, pace);
        lines.push(
          `${key} pace ${pace}: über 30 s ${over.length} ${over.slice(0, 8).join(',')}; längster ${t / 10} s, ${((worst / t) * 10).toFixed(1)} Felder/s`,
        );
      }
    lines.push(`Glitzi heute: pace ${WOLKEN_SPEC.pace}`);
    writeFileSync(`${OUT}.txt`, lines.join('\n') + '\n');
  });

  it.each(seedChunks(seedRange(FROM, TO), 50))('Seeds $label', ({ seeds }) => {
    for (const seed of seeds) {
      const row = measure(seed);
      rows.push(row);
      appendFileSync(OUT!, JSON.stringify(row) + '\n');
    }
  });
});
