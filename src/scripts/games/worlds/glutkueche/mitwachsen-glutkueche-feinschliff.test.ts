// Glutküche, Schritt e „Feinschliff mit zweiter Messung“ (#255 X4e, Plan docs/games/glutkueche.md): jede Zone in ihrem
// warmen Licht (Hintergrund und Dunst vom warmen Braun zum Honig, neutral `lift`, `open`, `light.bounce`, je Zone über
// das neutrale `zoneLift`), der Dunst weiter weg (neutral `InsideLook3D.fog`); Pünktchen an der Klappe prüft
// worlds/lava/mitwachsen-glutkueche-punkt.test.ts. Nur mit `tryInside('glutkueche')`; ohne Schalter prüft
// mitwachsen-glutkueche-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { INSIDE_FOG } from '../../mitwachsen-inside-3d';
import { liftedGround, liftedSky } from '../../mitwachsen-inside-look';
import { placeMap } from '../../mitwachsen-inside-zonen';
import { createWorld, type World } from '../../mitwachsen-world';
import { GLUTKUECHE_PACK, LAVA_PACK } from '../../test-worlds';
import { GLUTKUECHE_PLACE, GLUTKUECHE_PLANS, WALK } from './mitwachsen-glutkueche';
import { GLUTKUECHE_LIFT, GLUTKUECHE_OPEN, glutkuecheLift } from './mitwachsen-glutkueche-licht';
import { GLUTKUECHE_LOOK } from './mitwachsen-glutkueche-look';

beforeEach(() => tryInside('glutkueche'));
afterEach(() => tryInside('glutkueche', false));

let cached: World | undefined;
const world = () => (cached ??= createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK]));
/** Helligkeit 0 … 255 einer Farbe als Zahl (Mittel der drei Kanäle) */
const light = (n: number) => (((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255)) / 3;
const hex = (s: string) => parseInt(s.slice(1), 16);
/** Rot, Grün, Blau einer Farbe als Zahl */
const rgb = (n: number) => [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;

describe('Glutküche: jede Zone in ihrem warmen Licht (#255 X4e)', () => {
  it('jedes begehbare Feld einer Zone hat die Helligkeit seiner Zone; außerhalb 0', () => {
    const w = world();
    const at = placeMap(w, 'glutkueche', GLUTKUECHE_PLACE)!;
    let n = 0;
    for (const plan of GLUTKUECHE_PLANS) {
      const want = GLUTKUECHE_LIFT[plan.id as keyof typeof GLUTKUECHE_LIFT];
      plan.rows.forEach((row, r) =>
        [...row].forEach((ch, c) => {
          if (!WALK.has(ch)) return;
          n++;
          expect(glutkuecheLift(w, ...at(plan.id, c, r)), `${plan.id} ${c},${r}`).toBe(want);
        }),
      );
    }
    expect(n).toBeGreaterThan(2000);
    expect(glutkuecheLift(w, 0, 0)).toBe(0);
    expect(GLUTKUECHE_LOOK.lift?.(w, 0, 0)).toBe(0);
  });

  it('die Küchenhalle am hellsten, der warme Gang am gedämpftesten; jede Zone warm, keine dunkel', () => {
    const L = GLUTKUECHE_LIFT;
    expect(L.kuechenhalle).toBeGreaterThan(L.speisesaal);
    expect(L.speisesaal).toBeGreaterThan(L.backstube);
    expect(L.backstube).toBeGreaterThan(L.warmgang);
    const skies = Object.values(L).map((l) => liftedSky(GLUTKUECHE_LOOK.dark, GLUTKUECHE_LOOK.open, l));
    expect(new Set(skies).size).toBe(4);
    for (const s of skies) {
      const [r, g, b] = rgb(s);
      // warm: Rot vor Grün vor Blau (Honig und Terrakotta, kein Grau, kein Lila)
      expect(r).toBeGreaterThan(g);
      expect(g).toBeGreaterThan(b);
      // heller als das dunkle Braun bis Schritt d (über den Wänden stand fast Schwarz)
      expect(light(s), s.toString(16)).toBeGreaterThan(light(hex(GLUTKUECHE_LOOK.dark)) + 40);
    }
    expect(GLUTKUECHE_LOOK.open).toBe(GLUTKUECHE_OPEN);
  });

  it('von oben (2D) ändert sich nichts: kein Dunkel, dieselbe Farbe neben den Wänden', () => {
    expect(GLUTKUECHE_LOOK.top).toBeUndefined();
    expect(GLUTKUECHE_LOOK.dark).toBe('#3a241c');
  });

  it('der Dunst beginnt weiter weg als sonst (ohne Angabe bleibt er für jeden Ort bei 5 bis 13)', () => {
    const fog = GLUTKUECHE_LOOK.fog!;
    expect(INSIDE_FOG).toEqual({ from: 5, far: 13 });
    expect(fog.from).toBeGreaterThan(INSIDE_FOG.from);
    expect(fog.far).toBeGreaterThan(INSIDE_FOG.far);
  });

  it('in hellen Zonen kommt warmes Licht vom Boden zurück', () => {
    const l = GLUTKUECHE_LOOK.light;
    expect(light(liftedGround(l, GLUTKUECHE_LIFT.kuechenhalle))).toBeGreaterThan(light(hex(l.ground)) + 40);
  });
});
