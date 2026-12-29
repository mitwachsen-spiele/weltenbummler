// Keine Art doppelt (#235 W5, Konzept der Wasserwelt: „Die endgültige Prüfung auf doppelte Arten macht der Bau über alle
// Gegenden im Code, nicht über diese Liste“): Jede Art der Leiste gehört zu genau einer Gegend, jede steht in `SPECIES`,
// und kein Name kommt zweimal vor, auch nicht als Teil eines anderen (Flamingo der Wolkenwelt → Reiher der Wasserwelt;
// „Waldkauz-Küken“ zählt als Waldkauz, „Eisbärkind“ als Eisbär). Die Boten (Glitzi, Pünktchen, der alte Specht, die
// Erdmännchen, Tok) stehen in `SPECIES`, aber in keiner Gegend; auch sie doppeln keine Art. Gilt für alle Welten, auch
// die hinter einem Schalter, der noch aus ist: Die Gegenden stehen in `REGIONS` immer.
import { describe, expect, it } from 'vitest';
import { REGIONS, SPECIES, WILD_SPECIES, type SpeciesId } from './mitwachsen';

/** Kern eines Namens ohne Beiwort: „Waldkauz-Küken“ → „waldkauz“, „Eisbärkind“ → „eisbär“ */
const stem = (name: string) =>
  name
    .toLowerCase()
    .replace(/-(küken|kind|baby)$/, '')
    .replace(/(kind|baby)$/, '');

describe('Keine Art doppelt über alle Gegenden', () => {
  const inRegions = REGIONS.flatMap((r) => r.animals.map((a) => ({ region: r.id, species: a.species })));

  it('jede Art der Leiste gehört zu genau einer Gegend und steht in `SPECIES`', () => {
    const where = new Map<SpeciesId, string[]>();
    for (const { region, species } of inRegions) where.set(species, [...(where.get(species) ?? []), region]);
    const twice = [...where].filter(([, rs]) => rs.length > 1).map(([sp, rs]) => `${sp}: ${rs.join(', ')}`);
    expect(twice).toEqual([]);
    for (const { species } of inRegions) expect(Object.hasOwn(SPECIES, species), species).toBe(true);
    // keine Gegend hat eine Art zweimal
    for (const r of REGIONS) expect(new Set(r.animals.map((a) => a.species)).size, r.id).toBe(r.animals.length);
  });

  it('kein Name doppelt über die Arten aller Gegenden; ein Bote heißt nie wie eine Art einer anderen Gegend', () => {
    const species = [...new Set(inRegions.map((a) => a.species))].map((id) => SPECIES[id]);
    const byStem = new Map<string, string[]>();
    for (const s of species) byStem.set(stem(s.name), [...(byStem.get(stem(s.name)) ?? []), s.id]);
    expect([...byStem].filter(([, ids]) => ids.length > 1)).toEqual([]);
    // ein Name, der in einem anderen steckt („Fuchs“ in „Polarfuchs“), nur, wenn die Welten das bewusst so entschieden
    const names = species.map((s) => ({ id: s.id, n: stem(s.name) }));
    const inside = names.flatMap((a) =>
      names
        .filter((b) => a.id !== b.id && b.n.length > a.n.length && b.n.endsWith(a.n))
        .map((b) => `${a.id} in ${b.id}`),
    );
    expect(inside.sort()).toEqual(KNOWN_FAMILIES);
    // die Boten (in `SPECIES`, in keiner Gegend) heißen nie wie eine Art einer Gegend, außer ihrer eigenen Familie
    // (der alte Specht ist der Bote der Wald-Welt mit ihrem Jungspecht)
    const region = new Map(inRegions.map((a) => [a.species as string, a.region]));
    const heralds = Object.values(SPECIES).filter((s) => !region.has(s.id));
    for (const h of heralds) {
      const same = species
        .filter((s) => stem(s.name) === stem(h.name))
        .map((s) => `${h.id} = ${s.id} (${region.get(s.id)})`);
      expect(same, h.id).toEqual(HERALD_FAMILIES.filter((x) => x.startsWith(`${h.id} =`)));
    }
  });

  it('der Pilzwald (#298 PZ6): Kröte neben Frosch, Marienkäfer und Hirschkäfer neben dem Sternkäfer, je eine eigene Art; Schnirkel, der Bote, ist keine Art', () => {
    const pilze = REGIONS.find((r) => r.id === 'pilze')!;
    const names = pilze.animals.map((a) => SPECIES[a.species].name);
    expect(names).toEqual([
      'Kristallschnecke',
      'Spitzmaus',
      'Marienkäfer',
      'Rotkehlchen',
      'Kröte',
      'Hirschkäfer',
      'Hütchen',
      'Pustling',
    ]);
    const all = Object.values(SPECIES).map((s) => s.name);
    for (const other of ['Frosch', 'Sternkäfer', 'Schildkröte', 'Glühwürmchen']) expect(all).toContain(other);
    expect(names).not.toContain('Glühwürmchen'); // bleibt Art der Grotte
    // der Bote (PZ11) ist ein Wesen (Ton, Gang, Modell), keine Art der Leiste, wie die Otter der Wasserwelt
    expect(
      Object.values(SPECIES)
        .filter((s) => /schnirkel/i.test(s.name))
        .map((s) => s.id),
    ).toEqual(['schnirkel']);
    expect(names).not.toContain('Schnirkel');
  });

  it('die Landschaft hat nur Arten der Lichtung', () => {
    const lichtung = REGIONS.find((r) => r.id === 'lichtung')!;
    for (const id of WILD_SPECIES)
      expect(
        lichtung.animals.some((a) => a.species === id),
        id,
      ).toBe(true);
  });

  it('die Wasserwelt: der Reiher statt des Flamingos der Wolkenwelt; keine ihrer Arten in einer anderen Gegend', () => {
    const wasser = REGIONS.find((r) => r.id === 'wasser')!;
    const wolken = REGIONS.find((r) => r.id === 'wolken')!;
    expect(wolken.animals.some((a) => SPECIES[a.species].name === 'Flamingo')).toBe(true);
    expect(wasser.animals.some((a) => SPECIES[a.species].name === 'Reiher')).toBe(true);
    for (const { species } of wasser.animals)
      for (const r of REGIONS.filter((g) => g.id !== 'wasser'))
        expect(
          r.animals.some((a) => a.species === species),
          `${species} in ${r.id}`,
        ).toBe(false);
  });
});

/**
 * Namen, die in einem anderen stecken und bewusst so bleiben: andere Tiere mit einem Wort gemeinsam, als eigene Art im
 * Konzept ihrer Welt entschieden (Eisbär und Polarfuchs der Eis-Welt, Waschbär der Wald-Welt; die Seekuh der Wasserwelt,
 * #235, entschieden am 23.12.2026, ist keine Kuh; die Kröte des Pilzwalds neben der Schildkröte der Lichtung, #298,
 * entschieden am 27.12.2026 mit der Liste der acht Arten: Eine Schildkröte ist keine Kröte). Eine neue Zeile hier braucht
 * dieselbe Entscheidung
 */
const KNOWN_FAMILIES: string[] = [
  'baer in eisbaer',
  'baer in waschbaer',
  'fuchs in polarfuchs',
  'kroete in schildkroete',
  'kuh in seekuh',
];
/** Boten, die wie eine Art ihrer eigenen Welt heißen (gebaut vor #235 W5) */
const HERALD_FAMILIES: string[] = ['specht = jungspecht (wald)'];
