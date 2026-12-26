// Der Wach-Stern an der wachen Tür der Pyramide (#255 K1, neutral in mitwachsen-inside-stern.ts, an jeder wachen Tür
// eines Geheimorts gleich): nur wach, still bei reduzierter Bewegung, die zwei Töne der Tür sind die gemeinsamen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Baukasten für alle (#255 K1)“)
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryInside, tryLive, withoutInside } from '../../../../data/games/mitwachsen-live';
import { WACH_TOENE } from '../../mitwachsen-inside-stern';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { SAND_PACK } from '../../test-worlds';
import { fackelScore } from './mitwachsen-sand-feuer-look';
import { DOOR_AWAKE } from './mitwachsen-sand-orte';
import { doorBodies } from './mitwachsen-sand-pyramide-look';

const FIRES = { sand: { fackeln: [0, 1, 2, 3, 4, 5] } };
const AT = { now: 0, frac: 0, reduced: false, lit: true };

beforeEach(() => tryLive('sand'));
afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

let built: World | undefined;
const world = () => (built ??= createWorld(1, [SAND_PACK]));
/** Stufe 4, Sandtor offen, alle Schalen brennen; `wach`: die Tür ist über Schlaf aufgewacht */
const state = (wach: boolean): State => ({
  ...initialState(world(), { openGates: ['sand'] }, 1, 4),
  packs: { ...FIRES, ...(wach && { innen: { wach: ['pyramide'] } }) },
});

describe('Wach-Stern an der Tür der Pyramide (#255 K1)', () => {
  it('nur an der wachen Tür: ohne Schalter `PYRAMIDE_LIVE` nie, schlafend nie, mit Stufe 3 nie', () => {
    // seit #234 P11 ist der Schalter an: zum Vergleich hält `withoutInside` ihn zurück
    expect(withoutInside('pyramide', () => doorBodies(state(true), world(), AT).map((b) => b.id))).toEqual([
      'sand:tuer',
    ]);
    // Stufe 3 (Jonas): auch mit „wach“ im Spielstand schläft die Tür, kein Stern
    expect(doorBodies({ ...state(true), age: 3 }, world(), AT).map((b) => b.id)).toEqual(['sand:tuer']);
    expect(doorBodies(state(true), world(), AT).map((b) => b.id)).toEqual(['sand:tuer', 'sand:stern']); // echter Schalter
    tryInside('pyramide');
    expect(doorBodies(state(false), world(), AT).map((b) => b.id)).toEqual(['sand:tuer']);
    const awake = doorBodies(state(true), world(), AT);
    expect(awake.map((b) => b.id)).toEqual(['sand:tuer', 'sand:stern']);
    const [door, star] = [awake[0]!, awake[1]!];
    expect(star.z).toBeGreaterThan(door.z + 1); // hoch im Eingang, vor der Vorhalle
    expect(Math.hypot(star.x - door.x, star.y - door.y)).toBeGreaterThan(2); // vor Sturz und Säulen
    expect(star.foot).toBe(0); // schwebt: kein Fleck am Boden
  });

  it('funkelt langsam; bei reduzierter Bewegung und „Kamera bewegen: aus“ steht er still', () => {
    tryInside('pyramide');
    const key = (now: number, more = {}) => doorBodies(state(true), world(), { ...AT, now, ...more })[1]!.key;
    expect(new Set([0, 1300, 2500, 3700].map((now) => key(now))).size).toBe(3);
    expect(new Set([0, 1300, 2500, 3700].map((now) => key(now, { reduced: true }))).size).toBe(1);
    expect(new Set([0, 1300, 2500, 3700].map((now) => key(now, { calm: true }))).size).toBe(1);
  });

  it('die zwei Töne der wachen Tür sind die gemeinsamen aller Türen (C4, dann E4), schlafend keine', () => {
    expect(fackelScore({ type: 'sandort', ort: 'tuer', x: 0, y: 0, n: DOOR_AWAKE })).toEqual([...WACH_TOENE]);
    expect(WACH_TOENE.map((t) => t[0])).toEqual([261.63, 329.63]);
    expect(fackelScore({ type: 'sandort', ort: 'tuer', x: 0, y: 0, n: 1 })).toBeUndefined();
  });
});
