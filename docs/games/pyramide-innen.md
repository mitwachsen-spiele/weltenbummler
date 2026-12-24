# Pyramide innen

Tracking #234 „Pyramide innen: über die Schulter, Spielstufe ab 4, Raus-Knopf“. Konzept mit Skizzen: Hub-Seite „Die Pyramide von innen“ (`pyramide-innen.html` im Artefakt „larmic.de und Mitwachsen“). Die Wüste selbst: [wuestenwelt.md](wuestenwelt.md) (#217).

**Status:** im Bau hinter `PYRAMIDE_LIVE` (aus bis P11) und der Spielstufe 4. Gebaut sind P0 (Test-Gang), P1 (Entscheidung), P2 (Spielstufe), P3a (diese Bau-Notiz) und P3b (die Gegend). Für Jonas ändert sich nichts: `SAND_LIVE` und `PYRAMIDE_LIVE` bleiben aus, seine Welt bleibt Feld für Feld, wie sie ist.

## Entschieden

- 23.12.2026, der Vater: „alles wie empfohlen“, danach „bau bitte die pyramide so wie geplant“.
- **P1:** über die Schulter als Standard, die Ich-Sicht später nur als Elternschalter, „von oben“ immer als Rückfall. Vierteldrehungen, kein freies Umschauen, Gänge 2 Felder breit, Decke an, feine Wände an. Im Eltern-Feld bleibt der Schalter „einfache Wände“, falls die Messung auf dem Tablet niedrig ausfällt. Eine Engine, feine Wände über den vorhandenen Weg der feinen Muster, das Gelände draußen bleibt aus 8 × 8-Blöcken.
- **Kommentar vom 23.12.2026 (mit der Wasserwelt, #235):** Der Kern des Innen-Systems wird ein neutrales Modul nur für Pakete, `mitwachsen-inside.ts`, nach dem Muster von `bay-is-for-packs`. In seinen Typen kommt keine Pyramide vor. Nur Wände, Wesen und Karten bleiben im Paket der Pyramide. Wird die Pyramide eine eigene Gegend, wird es der Unterwasser-Teil der Wasserwelt auch.

## P3a: Bau-Notiz „eigene Gegend oder Zuhause im Zuhause“

Die Frage aus dem Plan: Wird das Innere eine **eigene Gegend `pyramide`** in der freien Stelle der Wüste, oder ein **„Zuhause im Zuhause“** innerhalb der Gegend `sand`? Heute liegt jede Gegend hinter einem Tor, eine Gegend in einer anderen ist neu.

| | A: eigene Gegend `pyramide` (gewählt) | B: Zuhause im Zuhause in `sand` |
| --- | --- | --- |
| **Neustart drinnen** | Die Bettkammer ist das Zuhause der Gegend. Die Regel „Start im Bett der Gegend“ (Spec, Regel 1) ergibt das Aufwachen in der Bettkammer von selbst. Ist das Sandtor zu, gilt die Lichtung (`startRealm` fragt das Tor der äußeren Gegend). | Die Wüste hätte zwei Betten. Jede Regel, die je Gegend ein Bett kennt (Aufwachen, Gute Nacht, Fahrzeuge am Bett, Glitzis Kissen), bräuchte einen Sonderfall. |
| **Paket** | Eigenes Paket `worlds/pyramide/` (`welt-pyramide`, wie im Plan: „zwei neue Zeilen welt-pyramide und welt-pyramide-3d“). Das Wüsten-Paket bleibt, wie es ist (Plan: „keine Etagen-Karten im Wüsten-Paket“). | Die Etagen-Karten, Wesen und Ansicht lägen im Wüsten-Paket. Es wüchse um 60 bis 100 KB, auch für Kinder auf Stufe 3. |
| **Spielstufe** | `Region.inside` nennt den Schalter, `STAGE_PLACES` die Stufe. Der Ort ist eine Gegend, wie der Plan es schreibt („`Region.minAge` mit `pyramide: 4`“). | Die Stufe gälte für einen Teil einer Gegend. Das wäre ein neues Konzept neben den Gegenden. |
| **Unterwasser-Teil (#235)** | Dasselbe Muster: eine Gegend in der Wasserwelt, gebaut mit demselben neutralen Modul. | Dasselbe Muster, mit denselben Sonderfällen in der Wasserwelt. |
| **Seeds** | Die Gegend hat kein Tor und keinen Platz (`room`). Die Hüllenrechnung kennt sie nicht, sie verschiebt keine Welt (gemessen unten). | Ebenfalls keine Verschiebung. |
| **Preis** | Eine Gegend mehr in `REGION_IDS`. TypeScript verlangt ihren Eintrag in jeder Tabelle je Gegend (Zuhause, Verteilen, Funken). Neu ist, dass eine Gegend kein Tor hat: `gateOfRegion` gibt das Tor der äußeren Gegend. | Kein neuer Eintrag, dafür Sonderfälle in vielen Regeln. |

**Entscheidung (24.12.2026, nach der Empfehlung der Konzeptseite):** **A, eine eigene Gegend `pyramide`.** Die Konzeptseite rechnet damit, dass „die Bettkammer das Zuhause der Gegend `pyramide`“ ist, sie nennt `pyramide: 4` als Ort der Stufe und zwei eigene Paketzeilen. Der Kommentar vom 23.12.2026 legt fest, dass der Unterwasser-Teil (#235) demselben Muster folgt.

**Wie die Gegend in der Gegend liegt:**

- `Region.within: 'sand'` heißt: Die Gegend liegt in der freien Stelle im Raum der Wüste. Sie hat kein eigenes Tor (`behind`), keinen eigenen Platz (`room`) und rückt nie (`aside`). Sie steht in `REGIONS` hinter der Wüste und vor der Grotte, damit die Gegend mit `bend` die letzte mit eigenem Platz bleibt.
- `Region.inside: 'pyramide'` ist ihr Schalter (`insideOn`, `PYRAMIDE_LIVE`). Ohne ihn baut die Welt die Gegend nicht.
- Die Wüste meldet ihre freie Stelle mit `Kessel.inside` (`InsideSlot`). Das ist das Rechteck `SAND.inner` (72 × 55) in den Lagen des Raums, die Abbildung auf Felder, gedreht wie ihr Gang, und das Feld der Tür in der Türnische. In den Typen kommt kein bestimmter Ort vor.
- Der Kern baut nach allen Welten hinter Toren jede Gegend in einer Gegend (`buildBehind` in mitwachsen-world.ts). Dafür müssen ihr Schalter an sein, ihr Paket da sein und die äußere Welt gebaut sein. Das Paket baut sie über seinen Haken `WorldPack.inside` und ändert kein Feld außerhalb der Stelle.
- Licht drinnen: das der äußeren Welt (`climate`, `gateOfRegion`). Die Dunkelheit drinnen kommt mit P8.
- Hinein und hinaus geht es nur durch die Tür (P5). Zu Fuß führt kein Weg aus der Wüste in die Pyramide.
- Das neutrale Modul `mitwachsen-inside.ts` hat zuerst nur, was P3b braucht: Etagen als Text-Pläne (`InsideFloor`), ihre Lage in der Stelle (`fitProblems`), das Bauen (`buildInside`) und die Erreichbarkeit einer Etage (`reachInFloor`, für P4). Architektur-Regel `inside-is-for-packs`: Nur Welt-Pakete und Tests importieren es. Tür-Ereignis, Schulter-Ansicht, Vierteldrehungen, Raus-Knopf, Neustart und Stufen-Sperre ziehen mit P5 und P6 dazu. Die Türen der Spielstufe (`mitwachsen-stage-door.ts`, P2) bleiben bis dahin im Kern.

## P3b: Die Gegend gebaut

Weiter hinter `PYRAMIDE_LIVE` (aus). Zu sehen ist sie mit `?entwickler=sand&innen=1`: Der Schalter holt die Pakete der Wüste und der Pyramide, schaltet beide Schalter nur für diese Seite an, und die Figur wacht in der Bettkammer auf. Gespeichert wird nichts. `?entwickler=pyramide` bleibt der Test-Gang (P0).

- **Lage der Etagen** (`PYRAMIDE_FLOORS` in worlds/pyramide/mitwachsen-pyramide.ts): als L in der freien Stelle, wie die Konzeptseite es verlangt („die Etagen werden kleiner und als L gelegt“). Unten links liegt die Eingangshalle 24 × 24, rechts daneben der Irrgarten 34 × 30, über der Halle die Grabkammer 24 × 26. Dazwischen liegen 3 Felder Mauerwerk, quer 5 und 6 Felder zum Rand, nach Norden je 1. Die ganze Stelle ist Mauerwerk, die Etagen liegen darin. So sieht man neben einer Etage Mauerwerk und nicht die Landschaft hinter der Stelle.
- **Die Eingangshalle** ist der erste Plan; P4 zeichnet sie mit den Tests der Etagen neu. Unten in der Mitte liegt die Tür (2 breit, die Innenseite des Ports, P5), oben die Treppe in den Irrgarten (2 breit), dazu vier Säulen. Gleich rechts neben der Tür liegt die Bettkammer (8 breit): Der Gang hinter der Tür öffnet sich zur Seite in die Kammer, das Bett steht vorn an ihrem Eingang. So gilt „gleich neben der Tür“ der Konzeptseite: aufwachen und nach wenigen Schritten draußen. Ringsum ums Bett ist Boden, so wacht die Figur in jeder Drehung der Wüste auf freiem Feld auf. Von der Tür bis neben das Bett sind es höchstens 7 Schritte (Test). Alle Gänge sind mindestens 2 breit, und alles ist von der Tür aus erreichbar.
- **Irrgarten und Grabkammer** halten nur ihren Platz, ihre Karten kommen mit P4.
- **Aussehen bis P6/P7:** schlichte Platzhalter aus den Blöcken des Geländes. Der Boden ist warmer Sand, Wände und Mauerwerk sind Steinblöcke 2 über dem Boden (wie die Wände des Test-Gangs), die Treppe ist heller Weg, dazu ein Holzbett (das Himmelbett kommt mit P10). Kein Rot, kein Gold. Die feinen Wände aus Sandstein kommen mit P6 und P7, das Dunkel drinnen mit P8.
- **Zuhause** (`HOMES.pyramide`): Die Bettkammer hat keine Tiere, Futter oder Wasser. Die Tiere warten an der Tür (P5).
- **Bundle:** neue Zeile „Welt-Paket Pyramide“, gemessen 2,5 KB, Grenze nach der Regel gemessen + 10 % (2,8 KB). Der 3D-Teil kommt mit der eigenen Ansicht (P6). Kern 270,8 von 296,7 KB. Vorab gespeichert 1 407,8 von 1 462,5 KiB, das sind 3,7 % Luft, keine Grenze angehoben.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Kein `Region.minAge`:** Die Stufe steht schon in `STAGE_PLACES` (P2). `Region.inside` verweist auf denselben Ort, ein Test prüft, dass Innenraum, Welt und Tor übereinstimmen.
- **Glitzi-Flüge im Bogen-Guard** (`glitzi-erstflug`, `glitzi-begleiter`) gehen nur von Betten außerhalb einer Gegend in einer Gegend. Ohne ihren Schalter hat die Pyramide kein eigenes Bett, und Tiere kommen nicht hinein (P5).
- **Die Leiste drinnen** ist leer, denn die Gegend hat keine Arten. Was die Leiste drinnen zeigt, klärt P5 mit dem Tür-Ereignis.
- **Größe der Etagen:** Die Konzeptseite nennt etwa 24 × 24, 34 × 30 und 24 × 26. Das sind zusammen 2 220 Felder, weniger als ihre „2 700 bis 3 000 begehbaren Felder“. Gelegt sind die genannten Größen. P4 darf die Etagen in der freien Stelle größer zeichnen, solange sie mit Abstand hineinpassen (`fitProblems`).

## Messung: Seed-Verschiebung

Seeds 1 bis 900, vorher (origin/main, a44ed55) und nachher (dieser Zweig), im Container. Die Messung liegt nicht im Repo.

Gemessen wurden die Lagen der Tore samt Land, die Betten aller Welten, die Wohnorte, Portale, Klangsteine und Welten und jedes Feld im Umkreis von 60 um die Mitte der Lichtung und um jedes Bett. Drei Fälle:

1. **Die ganze Welt des Kindes** (Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava- und Wald-Welt), wie sie für Jonas läuft, dazu das Paket der Pyramide in der Liste.
2. **Dasselbe mit dem Blick in die Wüste** (`SAND_LIVE` an, Paket der Wüste).
3. **Mit der Pyramide** (beide Schalter an, beide Pakete), verglichen mit Fall 2 auf demselben Zweig, ohne die Felder der Gegend `pyramide`.

| Fall | verschoben (von 900) |
| --- | ---: |
| 1. Welt des Kindes, vorher gegen nachher | 0 |
| 2. mit dem Blick in die Wüste, vorher gegen nachher | 0 |
| 3. mit der Pyramide gegen ohne, außerhalb ihrer Felder | 0 |

**Seed-Verschiebung: keine.** In allen 900 Seeds liegen Tore, Betten, Wohnorte, Portale und Klangsteine wie vorher, und jedes gemessene Feld ist gleich. Das gilt für die Welt des Kindes, für die Wüste und mit der gebauten Pyramide außerhalb ihrer Felder. Die Pyramide wird in allen 900 Seeds gebaut, auch in denen mit schmalem Steg (140, 320, 628). Ihre Bettkammer liegt immer 103 Felder (Luftlinie) vom Zeltbett, denn die freie Stelle liegt fest im Raum der Wüste. Zu Fuß ist sie nicht zu erreichen, nur durch die Tür (P5). Das war zu erwarten, denn die Gegend hat weder Tor noch Platz, und ihre Felder liegen in der Stelle, die die Wüste seit Aufgabe 0 freihält.

**Jonas' Welt:** Ihr Seed steht nirgends im Repo, siehe wuestenwelt.md. Weil sich in keinem der 900 Seeds etwas verschiebt, gilt das auch für seine Welt, welcher Seed es auch ist.

## Tests

- `mitwachsen-inside.test.ts`: Größe, Felder in Lagen der Stelle, Lage und Abstand, Erreichbarkeit, Bauen nur in der Stelle mit genau einem Bett.
- `worlds/pyramide/mitwachsen-pyramide.test.ts`: Plan der Halle (Größe, Ränder, Bett, Tür, Treppe, alles erreichbar, Gänge 2 breit, Bettkammer, Farben), Lage der drei Etagen, die gebaute Welt in den Seeds 1, 2, 28 und 140. Die Gegend ist genau die freie Stelle, kein Feld außerhalb ändert sich, sie hat das Licht der Wüste, kein Weg führt zu Fuß hinein. Ohne Schalter, Paket oder Wüste wird nichts gebaut.
- `mitwachsen-pyramide-live.test.ts`: die Gegend (ohne Tor, ohne Platz, ohne Tiere, `gateOfRegion`, Reihenfolge), Neustart mit zu und offen Sandtor, die Abdrücke der Welt des Kindes ohne Schalter wie in `mitwachsen-sand-live.test.ts`, auch mit den Paketen von Wüste und Pyramide.
- `mitwachsen-dev.test.ts` (`&innen=1`), `mitwachsen-packs.test.ts` (kein Bedarf holt das Paket), Architektur-Regel `inside-is-for-packs`, Bundle-Zeile.

## Nächste Schritte

- **P4:** Etagen-Karten als Text-Pläne mit Tests: alles erreichbar, Sackgassen höchstens 4, Rückweg höchstens 40, Treppen-Paare, Gangbreite. Das baut auf `reachInFloor` und `PYRAMIDE_FLOORS` auf.
- **P5:** Tür-Ereignis hinein und hinaus (`InsideSlot.door`), Raus-Knopf, Neustart in der Bettkammer, Tiere warten an der Tür. Dafür muss #217 Aufgabe 11 vorher fertig sein.
