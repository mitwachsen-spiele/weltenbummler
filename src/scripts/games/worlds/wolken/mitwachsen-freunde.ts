// „Neue Freunde sind da“ (Lieferung 5 des Plans docs/games/wolkenwelt.md, Teil C) – rein, ohne DOM: Mit dem zweiten
// Teil der Welt kommen vier Arten dazu (Pfau, Regenbogenfalter, Wolkenkätzchen, Sternkäfer). Eine schon volle
// Wolken-Leiste wird dadurch wieder unvollständig; das ist gewollt und wird freundlich angekündigt, ohne Text: Eine
// Sehenswürdigkeit am Brückenkopf von Brücke D (auf der Hüpfwolke, dort geht es zum Regenbogenberg) ruft leise mit den
// Stimmen der vier Neuen, und Glitzi (sonst der Funkelfreund) fliegt einmal dorthin voraus. Gefunden, sobald eines der
// neuen Tiere getroffen ist; danach ist dort Ruhe. Kein Gold. Bild und Ton: `friendsScore`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Neue Freunde)

import { speciesOf, type Point } from '../../../../data/games/mitwachsen';
import { RAINBOW_SOFT, WOLKEN_NEW, WOLKEN_SPECIES } from '../../../../data/games/mitwachsen-wolken';
import { WOLKEN, type Bridge } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Sight } from '../../mitwachsen-sight';
import type { Scored } from '../../sfx';
import type { World } from '../../mitwachsen-world';
import { wolkenField } from './mitwachsen-ferry';
import { bridgeHead } from './mitwachsen-wolken';

/** Kennung der Sehenswürdigkeit (steht im Spielstand unter `found`, sobald gefunden) */
export const FRIENDS = 'wolken:freunde';

const heads = new WeakMap<World, Point[]>();

/** Brücke D (Hüpfwolke → Regenbogenberg), der Weg zu den neuen Freunden */
const D = (WOLKEN.bridges as readonly Bridge[]).find((b) => b.from === 'huepf' && b.to === 'berg')!;

/** „Neue Freunde sind da“: lockt am Brückenkopf von D, bis eines der vier neuen Tiere getroffen ist */
export const FRIENDS_SIGHT: Sight = {
  id: FRIENDS,
  cells(world) {
    let at = heads.get(world);
    if (!at) {
      const field = wolkenField(world);
      heads.set(world, (at = field ? [field(...bridgeHead(D))] : []));
    }
    return at;
  },
  done: (s) => s.met.some((id) => (WOLKEN_NEW as readonly string[]).includes(speciesOf(id) ?? '')),
  call: (_, [x, y]) => ({ type: 'friends', x, y }),
  color: RAINBOW_SOFT[3],
};

/** Der Ruf: die Stimmen der vier neuen Arten nacheinander, leise (je ihr erster Ton) */
export function friendsScore(): Scored[] {
  return WOLKEN_NEW.map((id, i): Scored => {
    const t = WOLKEN_SPECIES[id].tone;
    return [t.notes[0]!, Math.min(0.2, t.len), t.wave, 0.05, t.slide ?? 1, i * 0.22];
  });
}
