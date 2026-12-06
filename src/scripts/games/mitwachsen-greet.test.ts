// Kleine Tricks beim ersten Treffen (Lava-Welt, #96 Aufgabe 3, seit #137 Aufgabe 5 mit den Feuerwesen): jede Art an Land
// ihr Trick, kurz, weich, nie auf das Kind zu, bei reduzierter Bewegung keiner
import { describe, expect, it } from 'vitest';
import { SPECIES } from '../../data/games/mitwachsen';
import { LAVA_SPECIES, type LavaSpeciesId } from '../../data/games/mitwachsen-lava';
import { DIRS, type Dir } from '../../lib/games/front';
import { BOW, GREET_MS, greetPose, type GreetPose } from './mitwachsen-greet';

/** Die Arten mit Trick: alle an Land (die Lavaschwimmer zeichnet ihr Paket) */
const IDS = (Object.keys(LAVA_SPECIES) as LavaSpeciesId[]).filter((id) => LAVA_SPECIES[id].greet);
const TIMES = Array.from({ length: 181 }, (_, i) => (i * GREET_MS) / 180).filter((t) => t < GREET_MS);
const poses = (id: LavaSpeciesId, dir: Dir = 'e') =>
  TIMES.map((t) => greetPose(LAVA_SPECIES[id].greet, t, dir, false)!);
const still = (p: GreetPose) =>
  Math.max(Math.abs(p.dx), Math.abs(p.dy), Math.abs(p.dz), Math.abs(p.hop), Math.abs(p.puff - 1));

describe('Tricks beim ersten Treffen', () => {
  it('jede Art der Lava-Welt hat ihren Trick wie im Entwurf, die anderen Welten keinen', () => {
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
    for (const sp of Object.values(SPECIES)) if (!(sp.id in LAVA_SPECIES)) expect(sp.greet, sp.id).toBeUndefined();
  });

  it('kurz und weich: beginnt und endet in der Ruhehaltung, springt nie, danach nichts mehr', () => {
    for (const id of IDS) {
      const ps = poses(id);
      expect(still(ps[0]!), id).toBeLessThan(0.02);
      expect(still(greetPose(LAVA_SPECIES[id].greet, GREET_MS - 1, 'e', false)!), id).toBeLessThan(0.02);
      for (let i = 1; i < ps.length; i++) {
        const [a, b] = [ps[i - 1]!, ps[i]!];
        const jump = Math.max(...(['dx', 'dy', 'dz', 'hop', 'puff'] as const).map((k) => Math.abs(a[k] - b[k])));
        expect(jump, `${id} bei ${TIMES[i]} ms`).toBeLessThan(0.06); // je 10 ms
      }
      expect(greetPose(LAVA_SPECIES[id].greet, GREET_MS, 'e', false)).toBeNull();
      expect(greetPose(LAVA_SPECIES[id].greet, -1, 'e', false)).toBeNull();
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

  it('bei reduzierter Bewegung und ohne Trick keiner', () => {
    for (const id of IDS) expect(greetPose(LAVA_SPECIES[id].greet, 500, 'e', true)).toBeNull();
    expect(greetPose(undefined, 500, 'e', false)).toBeNull();
  });
});
