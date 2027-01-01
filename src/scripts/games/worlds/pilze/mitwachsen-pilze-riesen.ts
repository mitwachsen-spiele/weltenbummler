// Riesenpilze und kleine Pilze auf der Fläche des Pilzwalds (#298 PZ4 „Pilze und Füllung“, Plan docs/games/pilzwelt.md;
// Konzept „Pilzwelt öffnen“, Teil B: „Keine Bäume: Die Pilze sind die Bäume“, „Riesenpilze rot, blau, orange, viele
// kleine Pilze“; Teil I „Risiken“: „Farben je Zone gruppieren, rot an der Hüpfwiese, blau am Teich, orange am Tanzkreis“,
// „Mitte und Wege frei“). Wo sie stehen, hängt nicht vom Seed ab: Sie gehören zum Grundriss (`pilzPlan`), gerechnet auf
// den Feldern des Grundrisses [quer, nach Norden]. Riesenpilze in der Dichte der Pilz-Probe aus PZ0 (ein Stiel auf etwa
// 36 Feldern) auf einem Raster mit kleinem Versatz, nur wo ringsum freies Moos liegt (`PILZE.riesen`); ihre Hutfarbe
// nach Gegend wie der Pilzwall (`hutAt`), drei Größen. Kleine Pilze sparsam auf freiem Moos, dichter am Fuß der
// Riesenpilze und vor dem Pilzwall (`PILZE.klein`). Rein und deterministisch; Teil des Welt-Pakets des Pilzwalds.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, PZ4)

import { PILZE, type HutFarbe } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { hash } from '../../../../lib/games/rng';
import { hutAt } from './mitwachsen-pilzwall';

/** Was die Rechnung von einem Feld des Grundrisses braucht (`PlanCell` in mitwachsen-pilze.ts) */
export type FillCell = {
  u: number;
  v: number;
  kind: string;
  zone?: string;
  place?: string;
  keep?: true;
  bahn?: true;
};

/** Ein Riesenpilz im Grundriss: Lage seines Stiels, Größe (Index in `PILZE.riesen.sizes`), Hutfarbe */
export type Riese = { u: number; v: number; size: number; hut: HutFarbe };
/** Kleine Pilze auf einem Feld des Grundrisses: wie viele (1 … 3) und welche Hutfarbe */
export type Klein = { u: number; v: number; count: number; hut: HutFarbe };

/** Salz der festen Zufallswerte (eigenes, damit der Pilzwall seine Werte behält) */
const SALT = 2984;
const key = (u: number, v: number) => `${u},${v}`;
const EIGHT = [-1, 0, 1].flatMap((dv) => [-1, 0, 1].map((du) => [du, dv] as const)).filter(([du, dv]) => du || dv);

/**
 * Ist ringsum um (u, v) bis `free` Felder (auch schräg) freies Moos des Grundrisses, ohne Platz und ohne Zuhause? Die
 * Runde der Schneckenbahn (`bahn`, #352 F5) darf näher liegen, solange ihre Mittellinie mindestens `PILZE.riesen.bahn`
 * Felder vom Stiel bleibt (`gap`: Abstand der Mitte des Felds von ihr): Der Hut ragt hoch über ihr (`base` ab 1,9, höher
 * als Schnirkel mit Kind und Glitzi), Schnirkel und die Blätter fahren unter ihm am Stiel vorbei, ohne ihn zu streifen
 */
function roomy(plan: ReadonlyMap<string, FillCell>, u: number, v: number, gap: BahnGap): boolean {
  const { free } = PILZE.riesen;
  let bahn = false;
  for (let dv = -free; dv <= free; dv++)
    for (let du = -free; du <= free; du++) {
      const c = plan.get(key(u + du, v + dv));
      if (!c || c.kind !== 'floor' || c.place || c.keep) return false;
      if (c.bahn) bahn = true;
    }
  return !bahn || gap(u, v) >= PILZE.riesen.bahn;
}

/** Abstand (Felder) der Mitte des Felds (u, v) des Grundrisses von der Mittellinie der Schneckenbahn (#352 F5) */
export type BahnGap = (u: number, v: number) => number;

/**
 * Die Riesenpilze im Grundriss `plan` (Moos, Wege, Plätze schon gelegt): je Block von `PILZE.riesen.every` × `every`
 * Feldern höchstens einer, auf dem ersten Feld des Blocks in fester Reihenfolge (gewürfelt je Feld), das frei genug ist:
 * ringsum freies Moos (`roomy`), mehr als `bed` Felder vom Pilzbett, mehr als `PILZE.weltenpilz.frei` von der Mitte des
 * Weltenpilzes (#352 F3: kein Hut verdeckt seine Rampe) und mindestens `apart` Felder (auch schräg) von jedem anderen
 * Stiel. Größe je Stelle fest, Hutfarbe nach Gegend wie der Pilzwall
 */
export function riesenOf(plan: ReadonlyMap<string, FillCell>, gap: BahnGap = () => Infinity): Riese[] {
  const { every, apart, sizes, bed } = PILZE.riesen;
  const { centre, shape, rim } = PILZE;
  const out: Riese[] = [];
  const u0 = centre[0] - shape.rx - rim.side,
    u1 = centre[0] + shape.rx + rim.side;
  const v0 = centre[1] - shape.ry - rim.south,
    v1 = centre[1] + shape.ry + rim.north;
  for (let gv = v0; gv <= v1; gv += every)
    for (let gu = u0; gu <= u1; gu += every) {
      const block: [number, number][] = [];
      for (let v = gv; v < gv + every; v++) for (let u = gu; u < gu + every; u++) block.push([u, v]);
      block.sort((a, b) => hash(SALT, ...a, 1) - hash(SALT, ...b, 1));
      const spot = block.find(
        ([u, v]) =>
          Math.hypot(u - PILZE.bed[0], v - PILZE.bed[1]) > bed &&
          Math.hypot(u - PILZE.stem.at[0], v - PILZE.stem.at[1]) > PILZE.weltenpilz.frei &&
          roomy(plan, u, v, gap) &&
          out.every((r) => Math.max(Math.abs(r.u - u), Math.abs(r.v - v)) >= apart),
      );
      if (!spot) continue;
      const [u, v] = spot;
      out.push({ u, v, size: hash(SALT, u, v, 3) % sizes.length, hut: hutAt([u, v], u, v) });
    }
  return out;
}

/**
 * Die kleinen Pilze im Grundriss `plan` mit den Riesenpilzen `riesen`: auf Moos ohne Platz und Zuhause, nicht auf dem
 * Vorplatz (`bare`, im Bild am Pilzbett), nie neben einem Erdbeerbusch oder auf einem Stiel; ein Anteil `share` der
 * Felder, am Fuß eines Riesenpilzes (bis `near` Felder um den Stiel) `giant` in seiner Hutfarbe, vor dem Pilzwall `wall`
 */
export function kleinOf(plan: ReadonlyMap<string, FillCell>, riesen: readonly Riese[]): Klein[] {
  const { share, giant, wall, near, bare } = PILZE.klein;
  const stems = new Map(riesen.map((r) => [key(r.u, r.v), r]));
  const out: Klein[] = [];
  for (const c of plan.values()) {
    if (c.kind !== 'floor' || c.place || c.keep || c.bahn || c.zone === bare || stems.has(key(c.u, c.v))) continue;
    const around = EIGHT.map(([du, dv]) => plan.get(key(c.u + du, c.v + dv)));
    if (around.some((n) => n?.kind === 'beere')) continue;
    const foot = riesen.find((r) => Math.max(Math.abs(r.u - c.u), Math.abs(r.v - c.v)) <= near);
    const p = foot ? giant : around.some((n) => n?.kind === 'rim') ? wall : share;
    if ((hash(SALT, c.u, c.v, 11) % 1000) / 1000 >= p) continue;
    out.push({
      u: c.u,
      v: c.v,
      count: 1 + (hash(SALT, c.u, c.v, 12) % 3),
      hut: foot?.hut ?? hutAt([c.u, c.v], c.u, c.v),
    });
  }
  return out;
}
