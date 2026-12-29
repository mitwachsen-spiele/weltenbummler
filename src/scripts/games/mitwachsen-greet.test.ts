// Kleine Tricks beim ersten Treffen (Lava-Welt, #96 Aufgabe 3, seit #137 Aufgabe 5 mit den Feuerwesen; Wald-Welt seit
// #147 Aufgabe 4, Wüste seit #217 Aufgabe 4, Wasserwelt seit #235 W5, Pilzwald seit #298 PZ6): jede Art an Land ihr
// Trick, kurz, weich, nie auf das Kind zu, bei reduzierter Bewegung keiner
import { describe, expect, it } from 'vitest';
import { SPECIES } from '../../data/games/mitwachsen';
import { LAVA_SPECIES, type LavaSpeciesId } from '../../data/games/mitwachsen-lava';
import { WALD_SPECIES, type WaldSpeciesId } from '../../data/games/mitwachsen-wald';
import { SAND_SPECIES, type SandSpeciesId } from '../../data/games/mitwachsen-sand';
import { WASSER_SPECIES, type WasserSpeciesId } from '../../data/games/mitwachsen-wasser';
import { PILZE_SPECIES, type PilzeSpeciesId } from '../../data/games/mitwachsen-pilze';
import { DIRS, type Dir } from '../../lib/games/front';
import { BOW, FIERY, GREET_MS, PUFFY, greetPose, type GreetPose } from './mitwachsen-greet';

/**
 * Die Arten mit Trick: alle an Land (die Schwimmer der Lava- und der Wasserwelt zeichnet ihr Paket), dazu alle acht der
 * Wald-Welt und der Wüste
 */
type Id = LavaSpeciesId | WaldSpeciesId | SandSpeciesId | WasserSpeciesId | PilzeSpeciesId;
const WITH = { ...LAVA_SPECIES, ...WALD_SPECIES, ...SAND_SPECIES, ...WASSER_SPECIES, ...PILZE_SPECIES };
const IDS = (Object.keys(WITH) as Id[]).filter((id) => WITH[id].greet);
const TIMES = Array.from({ length: 181 }, (_, i) => (i * GREET_MS) / 180).filter((t) => t < GREET_MS);
const poses = (id: Id, dir: Dir = 'e') => TIMES.map((t) => greetPose(WITH[id].greet, t, dir, false)!);
const still = (p: GreetPose) =>
  Math.max(Math.abs(p.dx), Math.abs(p.dy), Math.abs(p.dz), Math.abs(p.hop), Math.abs(p.puff - 1));

describe('Tricks beim ersten Treffen', () => {
  it('jede Art an Land der Lava-, Wald-, Wüsten-, Wasserwelt und des Pilzwalds hat ihren Trick wie im Entwurf, die anderen Welten keinen', () => {
    const all = Object.keys(LAVA_SPECIES) as LavaSpeciesId[];
    expect(Object.fromEntries(all.map((id) => [id, LAVA_SPECIES[id].greet]))).toEqual({
      phoenix: 'wings',
      feuersalamander: 'stretch',
      lavawal: undefined,
      glutseepferdchen: undefined,
      flaemmchen: 'blaze',
      glutqualle: 'drift',
      glutraupe: 'unroll',
      glutdino: 'sit',
    });
    const wald = Object.keys(WALD_SPECIES) as WaldSpeciesId[];
    expect(Object.fromEntries(wald.map((id) => [id, WALD_SPECIES[id].greet]))).toEqual({
      rehkitz: 'leap',
      jungspecht: 'knock',
      frischling: 'root',
      biber: 'slap',
      eichelhaeher: 'flash',
      waldkauz: 'blink',
      waschbaer: 'wash',
      zapfling: 'roll',
    });
    const sand = Object.keys(SAND_SPECIES) as SandSpeciesId[];
    expect(Object.fromEntries(sand.map((id) => [id, SAND_SPECIES[id].greet]))).toEqual({
      kamel: 'drink',
      fennek: 'perk',
      springmaus: 'hops',
      strauss: 'fluff',
      sandflughuhn: 'soak',
      oryx: 'bow',
      klippschliefer: 'bask',
      chamaeleon: 'sway',
    });
    const wasser = Object.keys(WASSER_SPECIES) as WasserSpeciesId[];
    expect(Object.fromEntries(wasser.map((id) => [id, WASSER_SPECIES[id].greet]))).toEqual({
      reiher: 'stilt',
      pelikan: 'pouch',
      krabbe: 'sidle',
      seestern: 'twirl',
      zwergflusspferd: 'bubble',
      moewe: 'loop',
      seekuh: undefined,
      delfin: undefined,
    });
    const pilze = Object.keys(PILZE_SPECIES) as PilzeSpeciesId[];
    expect(Object.fromEntries(pilze.map((id) => [id, PILZE_SPECIES[id].greet]))).toEqual({
      kristallschnecke: 'feel',
      spitzmaus: 'sniff',
      marienkaefer: 'buzz',
      rotkehlchen: 'tilt',
      kroete: 'cheeks',
      hirschkaefer: 'antlers',
      huetchen: 'doff',
      pustling: 'pust',
    });
    for (const sp of Object.values(SPECIES)) if (!(sp.id in WITH)) expect(sp.greet, sp.id).toBeUndefined();
  });

  it('kurz und weich: beginnt und endet in der Ruhehaltung, springt nie, danach nichts mehr', () => {
    for (const id of IDS) {
      const ps = poses(id);
      expect(still(ps[0]!), id).toBeLessThan(0.02);
      expect(still(greetPose(WITH[id].greet, GREET_MS - 1, 'e', false)!), id).toBeLessThan(0.02);
      for (let i = 1; i < ps.length; i++) {
        const [a, b] = [ps[i - 1]!, ps[i]!];
        const jump = Math.max(...(['dx', 'dy', 'dz', 'hop', 'puff'] as const).map((k) => Math.abs(a[k] - b[k])));
        expect(jump, `${id} bei ${TIMES[i]} ms`).toBeLessThan(0.06); // je 10 ms
      }
      expect(greetPose(WITH[id].greet, GREET_MS, 'e', false)).toBeNull();
      expect(greetPose(WITH[id].greet, -1, 'e', false)).toBeNull();
    }
  });

  it('jeder Trick ist zu sehen und bleibt klein: nie mehr als ein Drittel Feld, Größe zwischen 0,7 und 1,2', () => {
    for (const id of IDS) {
      const ps = poses(id);
      expect(Math.max(...ps.map(still)), id).toBeGreaterThan(0.04);
      for (const p of ps) {
        expect(Math.hypot(p.dx, p.dy), id).toBeLessThanOrEqual(BOW + 1e-9);
        expect(p.puff, id).toBeGreaterThanOrEqual(0.7);
        expect(p.puff, id).toBeLessThanOrEqual(1.2);
        expect(p.dz + p.hop, id).toBeLessThanOrEqual(0.4);
        expect(p.dz, id).toBeGreaterThanOrEqual(-0.1);
      }
    }
  });

  it('kein Trick kommt der Figur näher als eine Handbreit', () => {
    expect(BOW).toBeLessThan(0.5); // die Figur steht ein Feld weit weg: nie berührt
    for (const dir of Object.keys(DIRS) as Dir[]) {
      const [fx, fy] = DIRS[dir];
      for (const id of IDS) expect(Math.max(...poses(id, dir).map((p) => p.dx * fx + p.dy * fy)), id).toBeLessThan(BOW);
    }
  });

  it('der Phönix breitet die Flügel aus und hebt ab, das Flämmchen duckt sich und lodert hoch, die Qualle sinkt sanft', () => {
    const wings = poses('phoenix');
    expect(Math.max(...wings.map((p) => p.puff))).toBeGreaterThan(1.08); // Flügel auf
    expect(Math.max(...wings.map((p) => p.dz))).toBeGreaterThan(0.15); // hebt kurz ab
    const blaze = poses('flaemmchen');
    const low = blaze.findIndex((p) => p.puff < 0.85); // flach geduckt …
    const big = blaze.findIndex((p) => p.puff > 1.15); // … dann groß wie ein Lagerfeuer
    expect(low).toBeGreaterThanOrEqual(0);
    expect(big).toBeGreaterThan(low);
    expect(Math.max(...blaze.map((p) => p.hop))).toBeGreaterThan(0.25); // springt hoch
    const qualle = poses('glutqualle');
    const top = qualle.reduce((i, p, k) => (p.dz > qualle[i]!.dz ? k : i), 0);
    expect(qualle[top]!.dz).toBeGreaterThan(0.25);
    for (let i = top + 1; i < qualle.length; i++) expect(qualle[i - 1]!.dz - qualle[i]!.dz).toBeLessThan(0.015); // nie im Sturzflug
    expect(Math.min(...qualle.map((p) => p.puff))).toBeLessThan(0.95); // zieht den Schirm zusammen
    expect(Math.min(...poses('glutraupe').map((p) => p.puff))).toBeLessThan(0.8); // glühender Ring
    expect(Math.max(...poses('feuersalamander').map((p) => p.puff))).toBeGreaterThan(1.05); // streckt sich
    const sit = poses('glutdino');
    expect(Math.min(...sit.map((p) => p.dz))).toBeLessThan(-0.03); // setzt sich auf den Po
    expect(Math.max(...sit.map((p) => p.dz))).toBeLessThanOrEqual(0); // er steigt nicht
  });

  it('Wald-Welt: das Rehkitz springt hoch und duckt sich, der Specht nickt einmal, der Zapfling kugelt sich und rollt', () => {
    const leap = poses('rehkitz');
    const top = leap.reduce((i, p, k) => (p.hop > leap[i]!.hop ? k : i), 0);
    expect(leap[top]!.hop).toBeGreaterThan(0.25); // mit allen vier Beinen hoch …
    expect(Math.min(...leap.slice(top).map((p) => p.dz))).toBeLessThan(-0.04); // … dann ins Farn geduckt
    const knock = poses('jungspecht', 'e');
    expect(Math.max(...knock.map((p) => p.dx))).toBeGreaterThan(0.06); // ein Nicken nach vorn …
    // … genau einmal: ein Bogen, kein Hämmern im Takt
    const forward = knock.map((p) => p.dx > 0.01);
    expect(forward.filter((f, i) => f && !forward[i - 1]).length).toBe(1);
    const roll = poses('zapfling');
    expect(Math.min(...roll.map((p) => p.puff))).toBeLessThan(0.8); // eingekugelt
    expect(Math.max(...roll.map((p) => Math.hypot(p.dx, p.dy)))).toBeGreaterThan(0.15); // rollt ein Stück
    expect(Math.min(...poses('frischling').map((p) => p.dz))).toBeLessThan(-0.05); // aus dem Laub gewühlt
    expect(Math.max(...poses('eichelhaeher').map((p) => p.puff))).toBeGreaterThan(1.08); // zeigt das Flügelfeld
    const blink = poses('waldkauz');
    expect(Math.max(...blink.map((p) => Math.abs(p.dx) + Math.abs(p.dy) + Math.abs(p.hop)))).toBe(0); // bleibt sitzen
    expect(Math.max(...blink.map((p) => p.puff))).toBeGreaterThan(1.04); // öffnet langsam die Augen
    // Funken stieben nur bei Feuerwesen, nie im Wald (kein Feuer außer der Spechtkappe)
    for (const id of Object.keys(WALD_SPECIES) as WaldSpeciesId[])
      expect(FIERY.has(WALD_SPECIES[id].greet!), id).toBe(false);
    expect([...FIERY].sort()).toEqual(['blaze', 'sit', 'unroll', 'wings']);
  });

  it('Wüste: das Kamel trinkt und hebt den Kopf, die Springmaus hopst dreimal, der Strauß plustert sich und tippelt im Kreis', () => {
    const drink = poses('kamel');
    const low = drink.reduce((i, p, k) => (p.dz < drink[i]!.dz ? k : i), 0);
    expect(drink[low]!.dz).toBeLessThan(-0.04); // senkt den Kopf zum Wasser …
    expect(Math.max(...drink.slice(low).map((p) => p.hop))).toBeGreaterThan(0.02); // … hebt ihn und klimpert
    // drei Hopser zum Mitzählen: drei Bögen, dazwischen am Boden
    const up = poses('springmaus').map((p) => p.hop > 0.02);
    expect(up.filter((u, i) => u && !up[i - 1]).length).toBe(3);
    expect(Math.max(...poses('springmaus').map((p) => p.hop))).toBeGreaterThan(0.15);
    // der Fennek lauscht (größer) und hopst zweimal nach
    const perk = poses('fennek');
    expect(Math.max(...perk.map((p) => p.puff))).toBeGreaterThan(1.05);
    const hop = perk.map((p) => p.hop > 0.02);
    expect(hop.filter((u, i) => u && !hop[i - 1]).length).toBe(2);
    const fluff = poses('strauss', 'e');
    expect(Math.max(...fluff.map((p) => p.puff))).toBeGreaterThan(1.1); // plustert sich auf
    expect(Math.max(...fluff.map((p) => p.dy))).toBeGreaterThan(0.05); // tippelt im Kreis: nach beiden Seiten …
    expect(Math.min(...fluff.map((p) => p.dy))).toBeLessThan(-0.05);
    expect(Math.max(...fluff.map((p) => p.dx))).toBeLessThanOrEqual(1e-9); // … nie auf das Kind zu
    expect(Math.min(...poses('sandflughuhn').map((p) => p.dz))).toBeLessThan(-0.04); // tunkt die Brust ein
    const bow = poses('oryx', 'e');
    expect(Math.min(...bow.map((p) => p.dz))).toBeLessThan(-0.05); // senkt grüßend den Kopf
    expect(Math.max(...bow.map((p) => p.hop))).toBe(0); // ruhig, ohne Hüpfer
    const bask = poses('klippschliefer');
    expect(Math.min(...bask.map((p) => p.dz))).toBeLessThan(-0.05); // bäuchlings flach …
    expect(Math.max(...bask.map((p) => Math.hypot(p.dx, p.dy)))).toBeGreaterThan(0.12); // … und rollt zur Seite
    const sway = poses('chamaeleon', 'e');
    expect(Math.max(...sway.map((p) => p.dx))).toBeLessThanOrEqual(1e-9); // wiegt sich, nie auf das Kind zu
    expect(Math.min(...sway.map((p) => p.dx))).toBeLessThan(-0.03);
    // keine Funken in der Wüste (Feuer gibt es dort nur in den Schalen an der Pyramide)
    for (const id of Object.keys(SAND_SPECIES) as SandSpeciesId[])
      expect(FIERY.has(SAND_SPECIES[id].greet!), id).toBe(false);
  });

  it('Wasserwelt: der Reiher wechselt das Bein, die Krabbe läuft seitwärts, die Möwe fliegt eine Schleife neben sich', () => {
    const stilt = poses('reiher', 'e');
    expect(Math.max(...stilt.map((p) => p.dy))).toBeGreaterThan(0.03); // neigt sich zu beiden Seiten …
    expect(Math.min(...stilt.map((p) => p.dy))).toBeLessThan(-0.03);
    expect(Math.max(...stilt.map((p) => p.dz))).toBeGreaterThan(0.03); // … und hebt sich beim Wechseln
    const sidle = poses('krabbe', 'e');
    expect(Math.max(...sidle.map((p) => Math.abs(p.dy)))).toBeGreaterThan(0.15); // seitwärts …
    expect(Math.max(...sidle.map((p) => Math.abs(p.dx)))).toBeLessThan(1e-9); // … nie vor oder zurück
    const loop = poses('moewe', 'e');
    expect(Math.max(...loop.map((p) => p.dz))).toBeGreaterThan(0.2); // hebt ab …
    expect(Math.max(...loop.map((p) => p.dx))).toBeLessThanOrEqual(1e-9); // … nie auf das Kind zu
    expect(Math.max(...poses('pelikan').map((p) => p.puff))).toBeGreaterThan(1.05); // die Tasche geht auf
    expect(Math.min(...poses('zwergflusspferd').map((p) => p.dz))).toBeLessThan(-0.03); // taucht ab und blubbert
    for (const id of Object.keys(WASSER_SPECIES) as WasserSpeciesId[])
      if (WASSER_SPECIES[id].greet) expect(FIERY.has(WASSER_SPECIES[id].greet), id).toBe(false);
  });

  it('Pilzwald: die Kröte bläst die Backen auf, der Hirschkäfer hebt das Geweih zurück, das Hütchen verbeugt sich, der Pustling pustet', () => {
    expect(Math.max(...poses('kroete').map((p) => p.puff))).toBeGreaterThan(1.08); // die Backen gehen auf
    const antlers = poses('hirschkaefer', 'e');
    expect(Math.min(...antlers.map((p) => p.dx))).toBeLessThan(-0.03); // lehnt sich zurück …
    expect(Math.max(...antlers.map((p) => p.dx))).toBeLessThanOrEqual(1e-9); // … nie auf das Kind zu
    const doff = poses('huetchen', 'e');
    expect(Math.max(...doff.map((p) => p.dx))).toBeGreaterThan(0.04); // eine Verbeugung, höchstens eine Handbreit
    expect(Math.min(...doff.map((p) => p.dz))).toBeLessThan(-0.02);
    expect(Math.max(...poses('rotkehlchen', 'e').map((p) => Math.abs(p.dy)))).toBeGreaterThan(0.04); // Kopf schief
    const feel = poses('kristallschnecke');
    expect(Math.min(...feel.map((p) => p.puff))).toBeLessThan(0.95); // Fühler ein …
    expect(Math.max(...feel.map((p) => p.puff))).toBeGreaterThan(1.03); // … und wieder aus
    expect(Math.max(...poses('marienkaefer').map((p) => p.dz))).toBeGreaterThan(0.08); // hebt kurz ab
    expect(Math.max(...poses('spitzmaus').map((p) => p.dz))).toBeGreaterThan(0.03); // reckt sich zum Schnuppern
    const pust = poses('pustling');
    expect(Math.min(...pust.map((p) => p.puff))).toBeLessThan(0.98); // pustet …
    expect(Math.max(...pust.map((p) => p.hop))).toBeGreaterThan(0.03); // … und kichert mit kleinen Hüpfern
    expect([...PUFFY]).toEqual(['pust']); // nur er pustet ein Wölkchen
    for (const id of Object.keys(PILZE_SPECIES) as PilzeSpeciesId[])
      expect(FIERY.has(PILZE_SPECIES[id].greet!), id).toBe(false);
  });

  it('bei reduzierter Bewegung und ohne Trick keiner', () => {
    for (const id of IDS) expect(greetPose(WITH[id].greet, 500, 'e', true)).toBeNull();
    expect(greetPose(undefined, 500, 'e', false)).toBeNull();
  });
});
