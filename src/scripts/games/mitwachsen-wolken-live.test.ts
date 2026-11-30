// Freischaltung der Wolkenwelt (`WOLKEN_LIVE` an seit Lieferung 4, src/data/games/mitwachsen-live.ts): Damit ändert sich
// die Welt des Kindes bewusst. Hinter dem Wolkentor liegt jetzt ihr Platz (ohne Paket eine Klippe), die Grotte rückt in
// manchen Seeds (sie kommt nach der Wolkenwelt, gemessen über Seeds 1 bis 900: 119 von 900 Grotten liegen anders, Seed 221
// nur um zwei Ecken, Plan docs/games/wolkenwelt.md, Lieferung 4). Ein Fingerabdruck je Seed hält ab jetzt fest, was die
// Welt baut (Felder der Lichtung, der Gänge, des Gletschertals, der Grotte und der Wolkenwelt, Wohnorte, Klangsteine,
// Portale, Wegsteine, Betten); bis Lieferung 3 hielt er die Welt ohne den Schalter fest (Seed 1: 6f3e3080, 42: cfbff2a5,
// 7: 6fa7ca53). Ändert er sich, dann nur mit Absicht und Begründung.
// Plan: docs/games/wolkenwelt.md (Teil F, Schritt 4; Tests „Welt“)
import { describe, expect, it } from 'vitest';
import { REGION_IDS } from '../../data/games/mitwachsen';
import { initialState } from './mitwachsen-state';
import { standHeight, type World } from './mitwachsen-world';
import { PACKS, WOLKEN_PACK, bareOf, worldOf } from './test-worlds';

/** FNV-1a über einen Text, als Hex */
function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** So weit reicht der Blick des Fingerabdrucks in jede Richtung (Felder): Lichtung, Felsring, Gänge und Welten dahinter */
const REACH = 320;

/** Fingerabdruck einer Welt: alle Felder im Quadrat `REACH` um die Mitte, dazu Wohnorte, Steine, Portale und Betten */
function printOf(world: World): string {
  const rows: string[] = [];
  for (let y = -REACH; y <= REACH; y++) {
    let row = '';
    for (let x = -REACH; x <= REACH; x++) row += JSON.stringify(world.cell(x, y));
    rows.push(fnv(row));
  }
  const homes = (['lichtung', 'eis', 'hoehle', 'wolken'] as const).map((r) => JSON.stringify(world.homes[r]));
  const extra = [
    [...world.spawns].sort(),
    [...world.stones].sort(),
    [...world.portals].sort(),
    [...world.waystones].sort(),
    world.worlds,
    homes,
  ].map((x) => JSON.stringify(x));
  return fnv([...rows, ...extra].join('|'));
}

describe('mit WOLKEN_LIVE (Freischaltung, Lieferung 4): die Welt des Kindes, bewusst neu gesetzt', () => {
  it.each([
    [1, '926f2695'],
    [42, '20ee5a17'],
  ])('Seed %i mit Eis-Welt und Grotte', (seed, print) => {
    expect(printOf(worldOf(seed))).toBe(print);
  });

  // Seit Umbau U4 (#48) rückt die Wolkenwelt in diesen Seeds neben ihren Gang (vorher bis 184 Felder Steg, Seed 48;
  // in Seed 123 liegt das Höhlentor gleich daneben): ohne ihr Paket bleibt die Welt gleich, die Grotte rückt nicht
  // (Abdrücke vor U4 auf 41b17cd gemessen, ebenso gleich für 5, 6, 16, 39, 87, 147, 193, 273, 350, 625)
  it.each([
    [48, 'd57d6421'],
    [123, 'd230b8f8'],
  ])('Seed %i mit Eis-Welt und Grotte, Wolkenwelt neben dem Gang: wie vor U4', (seed, print) => {
    expect(printOf(worldOf(seed))).toBe(print);
  });

  // mit der Wolkenwelt bewusst neu gesetzt mit #76 (nur noch Zahlensteine 1 bis 3: Das Feld von Stein 4 am Blasenring
  // wird frei, die Füllung rückt); vorher b67b72a7 mit #71 (Papierdrache am Pfahl auf der Blütenwolke, er nimmt der
  // flachen Füllung ein Feld); vorher 73138385 mit #27 (Glitzerblase: Blasenring und Zahlensteine am Rand der Bettwolke, der
  // Weg dorthin hält Türmchen und Lieblingsorte fern, die Laterne dort und die Füllung rücken); vorher be091313 mit U7 #51
  // (Höhe und Himmel: Wolkentürmchen, dafür weniger flache Füllung, Lieblingsorte der ersten Tiere); davor b2284fa8 mit U6 #50 (Plätze: Laternen an D und neben dem Portal am Tor; Seed 1 liegt
  // in Lage Süd, Ausbuchtung und Gieß-Wölkchen bleiben dort); 905dc578 mit U5 #49, Layout V2 und flache Füllung; 9b358805 mit #26,
  // Spielorte; 00b25e84 mit #35, 9fcebffc mit #34, 81b3f46f mit Lieferung 5, davor 41e9c811); ohne ihr Paket bleibt die Welt
  // des Kindes gleich (oben)
  it.each([[1, 'a0748c0b']])('Seed %i mit Eis-Welt, Grotte und Wolkenwelt', (seed, print) => {
    expect(printOf(worldOf(seed, [...PACKS, WOLKEN_PACK]))).toBe(print);
  });

  it.each([[7, 'ab27a77d']])('Seed %i ohne Pakete', (seed, print) => {
    expect(printOf(bareOf(seed))).toBe(print);
  });
});

describe('alte Spielstände nach der Freischaltung (keine Migration, kein neues Format)', () => {
  it.each([4, 7, 20])(
    'Seed %i (die Grotte liegt jetzt anders): Wo die Figur auch gespeichert war, sie wacht in einem Bett auf und kann aufstehen',
    (seed) => {
      const w = worldOf(seed, [...PACKS, WOLKEN_PACK]);
      const g = w.gates.get('hoehle')!;
      const old = [20, 40, 60, 80].map((t): [number, number] => [g.mid[0] + g.out[0] * t, g.mid[1] + g.out[1] * t]);
      const sky = w.homes.wolken.bed.map((v) => v + 9) as [number, number];
      const bad: string[] = [];
      for (const position of [...old, sky, [0, 300] as [number, number]]) {
        const s = initialState(w, { openGates: ['eis', 'hoehle', 'wolken'], position });
        const { x, y } = s.player;
        const beds = REGION_IDS.map((r) => w.homes[r].bed.join());
        // im Bett (das Bett selbst ist fest), mit einem Feld daneben zum Aufstehen
        const wake = w.homes[w.realm(x, y)].wake.some(([a, b]) => standHeight(w, s.openGates, a, b) !== null);
        if (!beds.includes(`${x},${y}`) || !s.sleeping || !wake) bad.push(position.join());
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});
