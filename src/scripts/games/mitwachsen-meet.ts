// Begegnung mit den Tieren einer Welt, gemeinsam für die Welt-Pakete (#235 W5, Wasserwelt) – rein, ohne DOM. Bis W5 bauten
// Lava-, Wald- und Wüstenwelt dieselbe Begegnung je in ihrem Paket (`MEET_SIGHTS` und `meetScore` in
// worlds/*/mitwachsen-*-tiere.ts); die Wasserwelt nimmt sie von hier statt einer vierten Kopie (Pakete importieren einander
// nicht, `world-packs-stay-apart`). Die drei Kopien stellt das Umbau-Issue #286 hierauf um. Was sie tut, ist dasselbe wie
// dort:
// - `meetSights`: Zu jeder Art, die das Kind noch nicht getroffen hat, führt Glitzi (sonst der Funkelfreund), je zum
//   nächsten Tier der Art, wo es gerade frei umherläuft oder wartet (nicht in der Luft, nicht zu Hause; `roams`), ohne
//   ein solches zum Tagesplatz des ersten Tiers. Gefunden, sobald ein Tier der Art getroffen ist; höchstens ein leiser Ruf
//   je Spieltag (`once`); kein Zeichen auf der Karte.
// - `meetScoreOf`: der Ruf einer Art, die noch niemand getroffen hat: ihre eigene Stimme, leise (höchstens 0,05).
// - `FRIEND_SCORE`: der Klang des ersten Treffens (wie `Sfx.friend` zu Fuß) nach der Stimme eines Tiers, das ein Paket
//   selbst zeichnet (die Schwimmer der Wasserwelt).
// Nur Welt-Pakete und Tests importieren es (Architektur-Regel `meet-is-for-packs`), so landet es nie im Kern der Spielseite.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Hinführen“ und „Die Wasserwelt“, Tiere)

import { animalId, speciesOf, type Point, type RegionId, type SpeciesId } from '../../data/games/mitwachsen';
import type { Tone } from '../../data/games/mitwachsen-species';
import type { Sight, Sighted } from './mitwachsen-sight';
import type { Scored } from './sfx';

/** So laut ruft eine Art, die noch niemand getroffen hat, höchstens */
export const MEET_GAIN = 0.05;

/** Kennung der Begegnung einer Art (steht im Spielstand unter `found`, sobald gefunden) */
export const meetIdOf = (region: RegionId, species: SpeciesId) => `${region}:${species}`;

/** Tagesplatz des ersten Tiers einer Art (`spawn`), sonst sein Wohnort in der Welt */
function daySpot(
  world: Parameters<Sight['cells']>[0],
  s: Sighted,
  region: RegionId,
  species: SpeciesId,
): Point | undefined {
  const id = animalId(region, species);
  const p = s.animals.find((a) => a.id === id)?.spawn ?? world.spawns.get(id);
  return p && [p[0], p[1]];
}

/**
 * Begegnung je Art der Gegend `region` (Arten `ids`, Farbe `color` des Zeichens, das nie dasteht): lockt dort, wo ein
 * Tier der Art gerade ist, bis eines getroffen ist. Die Felder sind die Tiere der Art, die frei in der Welt umherlaufen
 * oder warten; das Hinführen nimmt das der Figur nächste (`goalsOf`) und führt weiter, wenn es weiterläuft (`roams`).
 * Ohne ein solches Tier: der Tagesplatz des ersten, sonst der Wohnort der Welt. Die Reihenfolge zählt nach dem festen
 * Tagesplatz (`order`). Höchstens ein leiser Ruf je Spieltag (`once`)
 */
export function meetSights(region: RegionId, ids: readonly SpeciesId[], color: string): Sight[] {
  const mine = `${region}:`;
  return ids.map((species): Sight => ({
    id: meetIdOf(region, species),
    cells: (world, s) => {
      const live = s.animals.filter(
        (a) =>
          a.id.startsWith(mine) &&
          speciesOf(a.id) === species &&
          (a.mode === 'wander' || a.mode === 'wait') &&
          !a.aloft &&
          world.realm(a.x, a.y) === region,
      );
      if (live.length) return live.map((a): Point => [a.x, a.y]);
      const p = daySpot(world, s, region, species);
      return p ? [p] : [];
    },
    roams: true,
    once: true,
    order: (world, s) => daySpot(world, s, region, species),
    done: (s) => s.met.some((id) => id.startsWith(mine) && speciesOf(id) === species),
    call: (_, [x, y]) => ({ type: 'meet', x, y, voice: species }),
    color,
    marks: () => [], // Tiere bekommen kein Zeichen auf der Karte (sie laufen umher)
  }));
}

/**
 * Der Ruf je Art aus den Tönen `tones` (Art → Ton): ihre eigene Stimme, höchstens `MEET_GAIN` laut; eine Art, die es
 * dort nicht gibt, ruft nicht
 */
export const meetScoreOf =
  (tones: Readonly<Record<string, { tone: Tone }>>) =>
  (species: string): Scored[] => {
    const tone = Object.hasOwn(tones, species) ? tones[species]?.tone : undefined;
    if (!tone) return [];
    return tone.notes.map((hz, i): Scored => [
      hz,
      tone.len,
      tone.wave,
      Math.min(MEET_GAIN, tone.gain ?? MEET_GAIN),
      tone.slide ?? 1,
      i * (tone.len + tone.gap),
    ]);
  };

/** Das erste Treffen (wie `Sfx.friend` zu Fuß): C5 E5 G5 C6 hinauf, nach der Stimme des Tiers */
export const FRIEND_SCORE: readonly Scored[] = [523.25, 659.25, 783.99, 1046.5].map((f, i): Scored => [
  f,
  0.16,
  'triangle',
  0.1,
  1,
  0.6 + i * 0.08,
]);
