// Kleine Tricks beim ersten Treffen (Lava-Welt, #96 Aufgabe 3, seit #125 Aufgabe 5 mit den Lava-Wesen): jede Art ihr
// Trick, kurz, weich, nie auf das Kind zu, bei reduzierter Bewegung keiner
import { describe, expect, it } from 'vitest';
import { SPECIES } from '../../data/games/mitwachsen';
import { LAVA_SPECIES, type LavaSpeciesId } from '../../data/games/mitwachsen-lava';
import { dressedOf } from '../../data/games/mitwachsen-species';
import { LAVA_DRESSED, LAVA_FINE_MODELS } from '../../data/games/worlds/lava/mitwachsen-lava-models';
import { DIRS, type Dir } from '../../lib/games/front';
import { BOW, GREET_MS, greetPose, type GreetPose } from './mitwachsen-greet';

const IDS = Object.keys(LAVA_SPECIES) as LavaSpeciesId[];
const TIMES = Array.from({ length: 181 }, (_, i) => (i * GREET_MS) / 180).filter((t) => t < GREET_MS);
const poses = (id: LavaSpeciesId, dir: Dir = 'e') =>
  TIMES.map((t) => greetPose(LAVA_SPECIES[id].greet, t, dir, false)!);
const still = (p: GreetPose) =>
  Math.max(Math.abs(p.dx), Math.abs(p.dy), Math.abs(p.dz), Math.abs(p.hop), Math.abs(p.puff - 1));

describe('Tricks beim ersten Treffen', () => {
  it('jede Art der Lava-Welt hat ihren Trick wie im Entwurf, die anderen Welten keinen', () => {
    expect(Object.fromEntries(IDS.map((id) => [id, LAVA_SPECIES[id].greet]))).toEqual({
      wasserschwein: 'shake',
      badeaeffchen: 'clap',
      guerteltier: 'unroll',
      glutschnecke: 'glow',
      glutklecks: 'plopp',
      dampfpuffchen: 'drift',
      bernsteinkaefer: 'wings',
      bimsschaefchen: 'fluff',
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

  it('kein Trick kommt der Figur näher als eine Handbreit; das Wasserschwein schüttelt sich quer', () => {
    expect(BOW).toBeLessThan(0.5); // die Figur steht ein Feld weit weg: nie berührt
    for (const dir of Object.keys(DIRS) as Dir[]) {
      const [fx, fy] = DIRS[dir];
      for (const id of IDS) expect(Math.max(...poses(id, dir).map((p) => p.dx * fx + p.dy * fy)), id).toBeLessThan(BOW);
      const shake = poses('wasserschwein', dir);
      expect(Math.max(...shake.map((p) => Math.abs(p.dx * fx + p.dy * fy)))).toBeLessThan(1e-9); // nur quer
      expect(Math.max(...shake.map((p) => Math.abs(p.dy * fx - p.dx * fy)))).toBeGreaterThan(0.03);
    }
  });

  it('der Glutklecks duckt sich und hüpft hoch, das Dampfpuffchen steigt und sinkt sanft, der Käfer klappt die Flügel auf', () => {
    const klecks = poses('glutklecks');
    expect(Math.min(...klecks.map((p) => p.puff))).toBeLessThan(0.85); // flach wie ein Tropfen
    expect(Math.max(...klecks.map((p) => p.hop))).toBeGreaterThan(0.25); // plopp: hoch
    const puff = poses('dampfpuffchen');
    const top = puff.reduce((i, p, k) => (p.dz > puff[i]!.dz ? k : i), 0);
    expect(puff[top]!.dz).toBeGreaterThan(0.25);
    for (let i = top + 1; i < puff.length; i++) expect(puff[i - 1]!.dz - puff[i]!.dz).toBeLessThan(0.015); // je 10 ms: nie im Sturzflug
    expect(Math.max(...puff.map((p) => p.puff))).toBeGreaterThan(1.1); // wird ein wenig größer
    const wings = poses('bernsteinkaefer');
    expect(Math.max(...wings.map((p) => p.puff))).toBeGreaterThan(1.05); // Flügel auf
    expect(Math.max(...wings.map((p) => p.dz))).toBeGreaterThan(0.1); // hebt kurz ab
    expect(Math.min(...poses('guerteltier').map((p) => p.puff))).toBeLessThan(0.75); // Steinkugel
    const twice = (id: LavaSpeciesId, at: number) => {
      const hops = poses(id).map((p) => p.hop);
      return hops.filter((h, i) => i > 0 && h > at && h > hops[i - 1]! && h >= (hops[i + 1] ?? 0));
    };
    expect(twice('badeaeffchen', 0.09)).toHaveLength(2); // klatscht zweimal
    expect(twice('bimsschaefchen', 0.12)).toHaveLength(2); // hüpft zweimal, ganz leicht
  });

  it('bei reduzierter Bewegung und ohne Trick keiner', () => {
    for (const id of IDS) expect(greetPose(LAVA_SPECIES[id].greet, 500, 'e', true)).toBeNull();
    expect(greetPose(undefined, 500, 'e', false)).toBeNull();
  });
});

describe('Die Orange auf dem Kopf', () => {
  it('nur das zweite Wasserschwein trägt sie, fein wie seine Art, in Orange, nie Rot', () => {
    const sp = { dressed: LAVA_DRESSED.wasserschwein };
    expect(dressedOf('lava:wasserschwein:2', sp)).toBe(LAVA_DRESSED.wasserschwein.parts);
    for (const id of ['lava:wasserschwein', 'lava:wasserschwein:3', 'lava:wasserschwein:4'])
      expect(dressedOf(id, sp), id).toBeUndefined();
    expect(dressedOf('lava:wasserschwein:2', {})).toBeUndefined();
    const parts = LAVA_DRESSED.wasserschwein.parts;
    expect(parts.slice(0, LAVA_FINE_MODELS.wasserschwein.length)).toEqual(LAVA_FINE_MODELS.wasserschwein);
    const extra = parts.slice(LAVA_FINE_MODELS.wasserschwein.length);
    expect(extra.length).toBeGreaterThanOrEqual(3);
    const head = Math.max(...LAVA_FINE_MODELS.wasserschwein.map((p) => p[2] + p[5]));
    for (const p of extra) {
      expect(p[2], 'auf dem Kopf').toBeGreaterThanOrEqual(0.42);
      expect(p[2]).toBeLessThan(head + 0.2);
      const [r, g] = [parseInt(p[6].slice(1, 3), 16), parseInt(p[6].slice(3, 5), 16)];
      expect(r > 150 && g < 90, p[6]).toBe(false);
    }
  });
});
