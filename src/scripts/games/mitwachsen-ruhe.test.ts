// Ruhig spielen (#122, nach dem Spieltest am 05.12.2026: „und zudem piept immer irgendwas in regelmäßigen abständen.
// das spiel sollte etwas ruhiger sein“): zehn Minuten an jedem Bett, mit dem ganzen Spiel (`step` samt Welt-Paketen,
// umherlaufenden Tieren, Glitzi). Gezählt werden die Töne des Hinführens, die man hört: Rufe der Sehenswürdigkeiten
// und das Zwitschern des Funkelfreunds (nicht, wenn ein Begleiter statt seiner führt). Regeln je Fall:
// mitwachsen-sight.test.ts; Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Hinführen“, Tonregeln)
import { describe, expect, it } from 'vitest';
import type { Dir } from '../../lib/games/front';
import { CALLS, type SightEvent } from './mitwachsen-sight';
import { friendScore } from './mitwachsen-sight-look';
import { initialState, step, type Cmd, type State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, HOEHLE_PACK, LAVA_PACK, WOLKEN_PACK, worldOf } from './test-worlds';

/** Zehn Minuten in Takten (10 je Sekunde) */
const MINUTES_10 = 6000;
type Rules = Parameters<typeof step>[5];
type Bed = { name: string; world: World; state: State; rules: Rules };

/** Die Betten aller Welten, wie in der Simulation des Reviews (Lava-Welt beim ersten Besuch, geöffnet) */
function beds(): Bed[] {
  const plain = worldOf(1);
  const base = [EIS_PACK, HOEHLE_PACK, FAHRT_PACK] as Rules;
  const wolken = worldOf(1, [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK]);
  const lava = worldOf(1, [EIS_PACK, LAVA_PACK]);
  const opened = { lava: { punkt: { stage: 'offen' }, bett: 'lichtung', platten: 7 } };
  return [
    { name: 'Lichtung', world: plain, state: initialState(plain, {}), rules: base },
    {
      name: 'Eis',
      world: plain,
      state: initialState(plain, { openGates: ['eis'], position: [...plain.homes.eis.bed] }),
      rules: base,
    },
    {
      name: 'Grotte',
      world: plain,
      state: initialState(plain, { openGates: ['eis', 'hoehle'], position: [...plain.homes.hoehle.bed] }),
      rules: base,
    },
    {
      name: 'Wolken',
      world: wolken,
      state: initialState(wolken, {
        openGates: ['eis', 'hoehle', 'wolken', 'lava'],
        position: [...wolken.homes.wolken.bed],
      }),
      rules: [EIS_PACK, HOEHLE_PACK, FAHRT_PACK, WOLKEN_PACK] as Rules,
    },
    {
      name: 'Lava',
      world: lava,
      state: initialState(lava, {
        openGates: ['eis', 'hoehle', 'wolken', 'lava'],
        packs: opened,
        position: [...lava.homes.lava.bed],
      }),
      rules: [EIS_PACK, FAHRT_PACK, LAVA_PACK] as Rules,
    },
  ];
}

const TICK: Cmd = { type: 'tick' };
const BACK: Record<Dir, Dir> = { n: 's', s: 'n', e: 'w', w: 'e' };

/**
 * Zehn Minuten am Bett: aufwachen (ein Druck), dann `pace` Takte je Gang zwischen zwei Feldern neben dem Bett hin und
 * her (0: stehen bleiben). Liefert je hörbarem Ton des Hinführens seinen Takt, Art und Ding
 */
function tenMinutes(bed: Bed, pace: number) {
  let s = step(bed.state, bed.world, { type: 'move', dir: 's' }, undefined, undefined, bed.rules).state;
  const go = (dir: Dir) => (s = step(s, bed.world, { type: 'move', dir }, undefined, undefined, bed.rules).state);
  // zwei Schritte vom Bett weg in eine Richtung, in der die Figur wach bleibt und weiterkommt (nie zurück ins Bett)
  let dir: Dir = 's';
  if (pace) {
    const from = s;
    dir =
      (['s', 'e', 'w', 'n'] as const).find((d) => {
        s = from;
        go(d);
        go(d);
        const moved = Math.abs(s.player.x - from.player.x) + Math.abs(s.player.y - from.player.y);
        return !s.sleeping && moved === 2;
      }) ?? 's';
  }
  const start = s.tick;
  const heard: { at: number; what: SightEvent['what']; id: string }[] = [];
  let n = 0;
  for (let i = 0; i < MINUTES_10; i++) {
    if (pace && i % pace === 0) go(n++ % 2 ? dir : BACK[dir]);
    const r = step(s, bed.world, TICK, undefined, undefined, bed.rules);
    s = r.state;
    for (const e of r.events)
      if (e.type === 'sight' && sounds(e)) heard.push({ at: s.tick - start, what: e.what, id: e.id });
  }
  return { heard, awake: !s.sleeping };
}

/**
 * Hört man das Ereignis von selbst? Rufe und das Erscheinen des Freunds (nicht, wenn ein Begleiter statt seiner führt);
 * sein Fortfliegen ist still, sein Freuen antwortet auf das, was das Kind selbst tat
 */
const sounds = (e: SightEvent) =>
  !e.by && (e.what === 'call' || (e.what !== 'found' && friendScore(e.what).length > 0));

/** Takte, an denen drei Abstände hintereinander gleich sind (±3 Takte): ein Takt, den man hört */
function beats(at: readonly number[]): number[] {
  const gaps = at.slice(1).map((t, i) => t - at[i]!);
  return gaps.flatMap((g, i) =>
    i >= 2 && Math.abs(g - gaps[i - 1]!) <= 3 && Math.abs(g - gaps[i - 2]!) <= 3 ? [at[i + 1]!] : [],
  );
}

/** Rufe je Ding */
const callsBy = (heard: readonly { what: string; id: string }[]) =>
  heard
    .filter((h) => h.what === 'call')
    .reduce<Record<string, number>>((m, h) => ((m[h.id] = (m[h.id] ?? 0) + 1), m), {});

describe('Ruhig spielen (#122): zehn Minuten an jedem Bett', () => {
  it.each(beds().map((b) => [b.name, b] as const))(
    '%s: 10 Minuten Stillstand am Bett: höchstens 2 Rufe je Ding und kein regelmäßiger Takt',
    (_, bed) => {
      const { heard } = tenMinutes(bed, 0);
      for (const n of Object.values(callsBy(heard))) expect(n).toBeLessThanOrEqual(CALLS);
      // wer steht, hört nichts vom Hinführen: Gerufen wird nur, solange das Kind läuft (die ersten 20 s nach dem
      // Aufwachen lockt ohnehin nichts)
      expect(heard).toEqual([]);
    },
  );

  it.each(beds().map((b) => [b.name, b] as const))(
    '%s: 10 Minuten hin und her am Bett: höchstens 2 Rufe je Ding, kein regelmäßiger Takt, und doch wird geführt',
    (_, bed) => {
      const { heard, awake } = tenMinutes(bed, 20);
      expect(awake).toBe(true);
      const calls = callsBy(heard);
      for (const n of Object.values(calls)) expect(n).toBeLessThanOrEqual(CALLS);
      expect(beats(heard.filter((h) => h.what === 'call').map((h) => h.at))).toEqual([]);
      expect(beats(heard.map((h) => h.at))).toEqual([]);
      // höchstens ein Zeitpunkt mit Tönen des Hinführens je halbe Minute im Schnitt (Ruf und Erscheinen zugleich: einer)
      expect(new Set(heard.map((h) => h.at)).size).toBeLessThanOrEqual(MINUTES_10 / 300);
      // und doch wird geführt: Der Freund erscheint, und es ruft
      expect(heard.some((h) => h.what === 'friend')).toBe(true);
      expect(Object.keys(calls).length).toBeGreaterThan(0);
    },
  );

  it('ein Takt wird erkannt: vier Töne in gleichem Abstand', () => {
    expect(beats([0, 70, 140, 210])).toEqual([210]);
    expect(beats([0, 70, 140, 260, 300])).toEqual([]);
  });
});
