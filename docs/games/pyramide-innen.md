# Pyramide innen

Tracking #234 „Pyramide innen: über die Schulter, Spielstufe ab 4, Raus-Knopf“. Konzept mit Skizzen: Hub-Seite „Die Pyramide von innen“ (`pyramide-innen.html` im Artefakt „larmic.de und Mitwachsen“). Die Wüste selbst: [wuestenwelt.md](wuestenwelt.md) (#217).

**Status:** **live seit 26.12.2026** (`PYRAMIDE_LIVE` an), hinter der Spielstufe 4. Gebaut sind P0 (Test-Gang), P1 (Entscheidung), P2 (Spielstufe), P3a (diese Bau-Notiz), P3b (die Gegend), P4 (die Etagen-Karten), P5 (die Regeln drinnen), P6 (die Ansicht über die Schulter), P7 (feine Muster drinnen), P8 (die Ansicht von oben mit dem Dunkel der Höhle), P9 (Wesen und Töne), P10 (Bettkammer, Mond-Knopf, Aufwachen, Glitzi als Licht und Wegweiser) und P11 (Geheimgang, Geschichte des Pharaos, Doku, Spec, Werkzeug für die Messung auf dem Gerät, Freischalten). Offen bleibt die Messung auf Jonas' Tablet: Die macht der Vater. Die Tür geht erst mit Stufe 4 auf, die nur die Eltern von Hand stellen; mit Stufe 3 holt das Spiel das Paket der Pyramide nie, und Jonas' Welt bleibt Feld für Feld, wie sie ist. Die Abschnitte P3b bis P11 unten beschreiben den Stand ihrer Zeit („weiter hinter `PYRAMIDE_LIVE` (aus)“).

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
- **Die Eingangshalle** ist der erste Plan; P4 hat sie mit den Tests der Etagen geprüft. Weil die Prüfungen das Bett als fest sehen wie die gebaute Welt, rückte die Wand der Bettkammer um 1 Feld nach links: Zwischen Wand und Bett lag nur 1 Feld. Unten in der Mitte liegt die Tür (2 breit, die Innenseite des Ports, P5), oben die Treppe in den Irrgarten (2 breit), dazu vier Säulen. Gleich rechts neben der Tür liegt die Bettkammer (9 breit): Der Gang hinter der Tür öffnet sich zur Seite in die Kammer, das Bett steht vorn an ihrem Eingang. So gilt „gleich neben der Tür“ der Konzeptseite: aufwachen und nach wenigen Schritten draußen. Ringsum ums Bett ist Boden, so wacht die Figur in jeder Drehung der Wüste auf freiem Feld auf. Von der Tür bis neben das Bett sind es höchstens 7 Schritte (Test). Alle Gänge sind mindestens 2 breit, und alles ist von der Tür aus erreichbar.
- **Irrgarten und Grabkammer** hielten nur ihren Platz, ihre Karten kamen mit P4 (unten).
- **Aussehen bis P6/P7:** schlichte Platzhalter aus den Blöcken des Geländes. Der Boden ist warmer Sand, Wände und Mauerwerk sind Steinblöcke 2 über dem Boden (wie die Wände des Test-Gangs), die Treppe ist heller Weg, dazu ein Holzbett (das Himmelbett kommt mit P10). Kein Rot, kein Gold. Die feinen Wände aus Sandstein kommen mit P6 und P7, das Dunkel drinnen mit P8.
- **Zuhause** (`HOMES.pyramide`): Die Bettkammer hat keine Tiere, Futter oder Wasser. Die Tiere warten an der Tür (P5).
- **Bundle:** neue Zeile „Welt-Paket Pyramide“, gemessen 2,5 KB, Grenze nach der Regel gemessen + 10 % (2,8 KB). Der 3D-Teil kommt mit der eigenen Ansicht (P6). Kern 270,8 von 296,7 KB. Vorab gespeichert 1 407,8 von 1 462,5 KiB, das sind 3,7 % Luft, keine Grenze angehoben.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Kein `Region.minAge`:** Die Stufe steht schon in `STAGE_PLACES` (P2). `Region.inside` verweist auf denselben Ort, ein Test prüft, dass Innenraum, Welt und Tor übereinstimmen.
- **Glitzi-Flüge im Bogen-Guard** (`glitzi-erstflug`, `glitzi-begleiter`) gehen nur von Betten außerhalb einer Gegend in einer Gegend. Ohne ihren Schalter hat die Pyramide kein eigenes Bett, und Tiere kommen nicht hinein (P5).
- **Die Leiste drinnen** ist leer, denn die Gegend hat keine Arten. Was die Leiste drinnen zeigt, klärt P5 mit dem Tür-Ereignis.
- **Größe der Etagen:** Die Konzeptseite nennt etwa 24 × 24, 34 × 30 und 24 × 26. Das sind zusammen 2 220 Felder, weniger als ihre „2 700 bis 3 000 begehbaren Felder“. Gelegt sind die genannten Größen. P4 darf die Etagen in der freien Stelle größer zeichnen, solange sie mit Abstand hineinpassen (`fitProblems`).

## P4: Die Etagen-Karten

Alle drei Etagen sind Text-Pläne von Hand (`worlds/pyramide/mitwachsen-pyramide.ts`), in jeder Welt gleich, damit Eltern den Weg erklären können. Gebaut werden alle drei in die freie Stelle, weiter nur mit `PYRAMIDE_LIVE` oder `?entwickler=sand&innen=1`. Zwischen den Etagen führt noch kein Weg: Die Treppen sind Paare in einer Tabelle (`PYRAMIDE_STAIRS`), das kurze Abblenden kommt mit P5.

**Zeichen:** `#` Wand, `.` Boden, `B` Bett, `T` Tür nach draußen, `S` Treppe Halle–Irrgarten, `G` Treppe Irrgarten–Grabkammer, `P` Platz des Pharaos, `Z` Sarkophag (fest, ein niedriger Steinblock). Am Ende der Sackgassen die Funde (`FINDS`): `K` Krug („tsss“ als Antwort), `M` dösende Mumie, `X` Schatz, `W` Bild, das antwortet. Funde und Pharao sind bis P9/P11 nur ihr Platz und als Boden gezeichnet. Ziele, an denen keine Sackgasse endet (`GOALS`): Tür, Treppen, Bett, Pharao.

**Höhen:** Ein Plan darf eine zweite Schicht `levels` haben, eine Ziffer je Feld (ohne Ziffer 0). Der Boden liegt so viele Stufen höher, eine Wand steht 2 über dem höchsten Boden neben ihr (`wallLevel`). Nur der grüne Flügel des Irrgartens liegt höher, auf Höhe 2.

**Die Eingangshalle** (24 × 24) bleibt, wie P3b sie gelegt hat. Sie besteht alle Tests der Etagen und hat keine Sackgasse.

**Der Irrgarten** (34 × 30): Unten kommt die Treppe aus der Halle in den Ankunftsraum, oben liegt der rosige Raum mit der Treppe zur Grabkammer, dazwischen der Mittelgang. Links der blaue, rechts der grüne Flügel, je ein Raum mit einer Säule als Merkpunkt, oben und unten an die beiden Räume angeschlossen. Das sind zwei Schleifen, man muss nie denselben langen Weg zurück. Der grüne Flügel liegt auf Höhe 2. Zwei breite Rampen führen hinauf, je Schritt eine Stufe. Vier Sackgassen von je 4 Feldern enden mit Krug, Mumie, Schatz (oben im grünen Flügel) und Bild. Es gibt sechs Abzweigungen.

```
##################################
################GG################
############..........############
########..................########
########......##..##......########
########..##..##..##..##..########
##KK####..##..........##..####XX##
##..####..##..........##..####..##
##..####..######..######..####..##
##..####..######..######..####..##
##........######..######........##
##........######..######........##
##........######..######........##
##...##...######..######...##...##
##...##...######..######...##...##
##........######..######........##
##........######..######........##
##........######..######........##
##..############..############..##
##..############..############..##
##..##MM####..........####WW##..##
##..##..####..........####..##..##
##..##..####..........####..##..##
##..##..####..........####..##..##
##..............................##
##..............................##
############..........############
############..........############
################SS################
##################################
```

Höhen des Irrgartens (`levels`):

```
##################################
################00################
############0000000000############
########000000000000000000########
########000000##00##000000########
########00##00##00##00##11########
##00####00##0000000000##22####22##
##00####00##0000000000##22####22##
##00####00######00######22####22##
##00####00######00######22####22##
##00000000######00######22222222##
##00000000######00######22222222##
##00000000######00######22222222##
##000##000######00######222##222##
##000##000######00######222##222##
##00000000######00######22222222##
##00000000######00######22222222##
##00000000######00######22222222##
##00############00############22##
##00############00############22##
##00##00####0000000000####22##22##
##00##00####0000000000####22##22##
##00##00####0000000000####22##22##
##00##00####0000000000####22##22##
##000000000000000000000012222222##
##000000000000000000000012222222##
############0000000000############
############0000000000############
################00################
##################################
```

**Die Grabkammer** (24 × 26): Unten kommt die Treppe aus dem Irrgarten in die Vorkammer. Von dort führen drei Wege in die große Kammer, geradeaus sowie links und rechts herum. In der Kammer stehen vier Säulen und in der Mitte der Sarkophag. Davor ist der Platz des müden Pharaos, von der Treppe aus geradeaus zu sehen. An der Vorkammer liegen zwei Nischen, eine mit einer dösenden Mumie und eine mit einem Schatz. Sonnenscheibe, Spiegel und Lichtschacht kommen mit P9 und P11.

```
########################
########################
##....................##
##....................##
##...##..........##...##
##...##...ZZZZ...##...##
##........ZZZZ........##
##........ZZZZ........##
##...##....PP....##...##
##...##..........##...##
##....................##
##....................##
##..#######..#######..##
##..#######..#######..##
##..#######..#######..##
##..###MM##..##XX###..##
##..###..##..##..###..##
##..###..##..##..###..##
##..###..##..##..###..##
##..###..........###..##
##....................##
##....................##
#######..........#######
#######..........#######
###########GG###########
########################
```

**Was die Tests garantieren** (Plan „Was die Tests garantieren“, Prüfungen neutral in `mitwachsen-inside.ts`, Grenzen in `PLAN_LIMITS`):

| Regel | Prüfung |
| --- | --- |
| Jedes Feld ist zu Fuß erreichbar, von der Tür oder von der Treppe zurück | `reachInFloor` |
| Gänge sind mindestens 2 Felder breit: Jedes begehbare Feld liegt in einem Quadrat 2 × 2 aus begehbaren Feldern | `narrowSpots` |
| Sackgassen sind höchstens 4 Felder lang, und jede endet mit einem Fund | `pockets` |
| Von jedem Feld sind es höchstens 40 Schritte bis zur Tür (Halle) oder zur Treppe zurück (`wayBack`), nicht zur Treppe weiter hinein | `stepsFrom` |
| Rampen gehen bis Höhe 2, zwischen begehbaren Nachbarn liegt höchstens eine Stufe, an jeder höheren Kante steht eine Wand | `levelProblems`, in der gebauten Welt mit `canStep` |
| Treppen-Paare: jedes Zeichen in genau seinen zwei Etagen, gleich breit (2), mit Absatz; jede Etage über Treppen erreichbar, die erste Etage eines Paars näher an der Tür | `stairProblems`, `stairLanding` |

**Seeds:** P4 ändert nur Felder in der freien Stelle, und nur mit dem Schalter. Die Messung der Seed-Verschiebung aus P3b gilt weiter, die Tests „kein Feld außerhalb ändert sich“ (Seeds 1, 2, 28, 140) und die Abdrücke der Welt des Kindes sind grün.

**Gemessen:** Rückweg höchstens 29 Schritte in der Halle, 37 im Irrgarten und 31 in der Grabkammer. Begehbar sind 384 + 412 + 306 = 1 102 Felder.

**Wie eine Sackgasse erkannt wird:** Ein Gang von 2 Feldern Breite ist eine Kette von Quadraten 2 × 2, ein Raum ein Gitter mit Schleifen. Jede Kante dieser Kette, ohne die das Netz zerfällt (eine Brücke), trennt eine Seite ab. Liegt auf ihren eigenen Feldern kein Ziel, ist sie eine Sackgasse. Ihre Tiefe sind die Schritte vom letzten Feld davor bis zum fernsten Feld. Geprüft wird jede, auch die inneren Teile einer längeren. So muss der Fund am Ende liegen und nicht am Eingang. Gänge von 3 Feldern und mehr zählen als Raum. Gegen lange Wege in solchen Räumen hilft die Grenze des Rückwegs.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Größe:** Die Etagen haben die Größen aus der Tabelle der Konzeptseite (24 × 24, 34 × 30, 24 × 26). Mit Gängen von 2 Feldern, Mauern dazwischen und höchstens 40 Schritten zurück sind 1 102 Felder begehbar. Die Konzeptseite schätzt „2 700 bis 3 000“. Diese Zahl passt nicht zu ihren eigenen Grenzen und zum „kleineren Irrgarten“. Größer werden die Etagen erst, wenn ein Besuch auf dem Tablet zu kurz ist.
- **Rückweg „bis zur Treppe“** heißt die Treppe zurück Richtung Tür, nicht die Treppe weiter hinein. Das ist die strengere Lesart.
- **Die Halle bleibt** wie in P3b. Wandbilder und Feuerschalen sind Bild (P6/P9), keine Felder.
- **Farben der Flügel** (blau, grün, rosig) sind Aussehen und kommen mit P6/P7. Die Pläne nennen die Flügel nur in ihren Kommentaren.
- **Geheimgänge** kommen mit P11. Die Regel „nur Richtung Halle“ prüft P11.
- **Vorläufige Ansicht:** Bis zur Pyramiden-Ansicht (P6) zeigt die Ansicht von draußen die Etagen von schräg oben. In Gängen quer zur Kamera verdeckt die Wand davor die Figur manchmal, in 3D wie in der Halle seit P3b. Das behebt die Schulter-Ansicht mit P6, wie in P1 notiert.
- **Bundle:** „Welt-Paket Pyramide“ gemessen 5,8 KB, über der Grenze 2,8 KB. Die Pläne mit ihren Höhen sind Text, die Prüfungen landen nicht im Paket. Die Grenze ist nach der Regel auf gemessen + 10 % gestiegen (6,4 KB). Vorab gespeichert sind 1 411,1 von 1 462,5 KiB.

## P5: Regeln drinnen

Weiter hinter `PYRAMIDE_LIVE` (aus), `SAND_LIVE` (aus) und der Spielstufe 4. Neutral für Pakete, ohne Pyramide in den Typen, auch für den Unterwasser-Teil (#235): `mitwachsen-inside.ts` baut aus der freien Stelle und den Etagen den Weg durch die Tür (`InsideWay`: Tür draußen `gate`, Platz davor `porch`, Tür drinnen `inner`, Ankunft `landing`, Blick hinein und hinaus, je Feld einer Treppe die Ankunft in der anderen Etage), `mitwachsen-inside-rules.ts` hat die Regeln (`INSIDE_RULES`), `mitwachsen-inside-turn.ts` das Drehen. Die Wüste meldet ihre Tür (`InsideSlot.gate`, `porch`) und wann sie wach ist (`InsideSlot.open` = `doorStage(…) === 'wach'`, gesetzt in `worlds/sand/index.ts`), das Paket der Pyramide reicht die Regeln (`WorldRules.inside`), der Kern ruft sie in `step` (Befehl `raus`, `MoveCmd.turn`) und kennt die Wege als `World.insides`. Regeln und Tests: Spec, Abschnitt „Regeln drinnen (#234 P5)“.

- **Drehen:** „vor“, Viertel links, Viertel rechts, umdrehen werden vor den Regeln zu einer Richtung (`insideMove`); eine Drehung ist kein Schritt. Die Zeiten im Bild kommen aus dem Test-Gang, der sie jetzt von dort nimmt. Die Pfeile drinnen und das sanfte Drehen im Bild kommen mit der Pyramiden-Ansicht (P6).
- **Tür hinein:** gegen die wache Tür laufen, warm abblenden (600 ms), drinnen hinter der Tür der Halle stehen. Die Tiere der Kette warten draußen nahe der Tür, nicht im Weg, und reihen sich ein, sobald die Figur wieder draußen ist.
- **Tür hinaus:** auf die Tür drinnen treten (ein Schritt zurück von der Ankunft), draußen vor der Tür stehen, Blick hinaus.
- **Treppen:** auf die Treppe treten, kurz abblenden (300 ms), am Absatz der anderen Etage stehen, Blick von der Treppe weg.
- **Raus-Knopf:** golden, Tür mit Sonnenstrahlen, ohne Schrift, oben rechts unter der Karte. Wirkt beim Berühren, aus jedem Zustand, ohne Rückfrage; das Abblenden (450 ms) läuft im Browser und ist auch bei langsamen Bildern nach unter 1 s vorbei. Escape wie der Knopf, nur ohne offenes Menü.
- **Neustart:** bei Stufe 4 in der Bettkammer, bei Stufe 3 im Zeltbett, bei zu Sandtor auf der Lichtung.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Lage des Raus-Knopfs:** „oben rechts, in der anderen Ecke als das Zahnrad“ (Konzeptseite); oben rechts steht die Karte, darum gleich darunter. Ob die Karte drinnen bleibt, klärt die Pyramiden-Ansicht (P6) und das Dunkel drinnen (P8).
- **Im Schlaf kein Raus-Knopf:** Die Konzeptseite zählt die Zustände auf, aus denen er wirkt (Irrgarten, Drehen, Treppe, Mumie, Glitzi, Bett-Blase, Abblenden); Schlafen gehört nicht dazu, und „das Bett hat seinen eigenen Knopf“. Im Bett der Bettkammer ist der Knopf weg, nach dem Aufwachen wieder da.
- **Abblenden:** Das Bild ist sofort warmer Sand und hellt wieder auf (die Regeln setzen die Figur in einem Befehl um; das Bild davor wird nicht festgehalten). Bei reduzierter Bewegung ein harter Schnitt.
- **Töne:** hinein ein tiefer Glockenton (wie zurück an der Gangmitte), Treppe ein Pling, hinaus der Ton des Aufwachens („raus ins Licht“). Nichts im Takt.
- **Warteplätze an der Tür:** auf Feldern, auf denen Tiere der Wüste wohnen dürfen (nicht Gleis, Halt oder Wiese), mehr als 1 Feld von Tür und Platz davor; reihen sich wie an der Weltgrenze ein.
- **Geholt wird das Paket der Pyramide** weiter nur mit dem Entwickler-Schalter; dass es das Spiel bei Stufe 4 und offenem Sandtor selbst holt, gehört zum Freischalten (P11).
- **Bundle:** „Welt-Paket Pyramide“ gemessen 8,9 KB (mit den Regeln drinnen), über der Grenze 6,4 KB; nach der Regel gemessen + 10 % = 9,8 KB. Der Test-Gang lädt nur das Drehen (27,8 von 28,8 KB), der Kern 273,2 von 296,7 KB, vorab gespeichert ohne Three.js 1 434,4 von 1 568,1 KiB.

## P6: Die Ansicht über die Schulter

Weiter hinter `PYRAMIDE_LIVE` (aus), `SAND_LIVE` (aus) und der Spielstufe 4; für Jonas ändert sich nichts. Ansehen: **`?entwickler=sand&innen=1`** mit 3D. Regeln und Tests: Spec, Abschnitt „Pyramiden-Ansicht (#234 P6)“.

**Aufbau (eine Engine, der kleine Haken im Kern):**

- Die Szene drinnen ist neutral für Pakete (`mitwachsen-inside-3d.ts`, `InsideScene`): eine eigene Szene ohne Himmel, gezeichnet mit dem Zeichner und der Kamera der 3D-Ansicht, mit denselben Modellen (`modelGeometry`) und feinen Mustern (`composeShader`, `skinTexture`) wie draußen. Sie kommt nur im 3D-Teil eines Innenraum-Pakets vor (Architektur-Regel `inside-view-lives-in-packs`), bei der Pyramide `worlds/pyramide/view-3d.ts`, im Build `welt-pyramide-3d.<hash>.js`.
- Der Kern kennt nur den Haken `View3D.inside` (`InsideView3D` in mitwachsen-view-3d.ts): `draw` und `steer`. Die 3D-Ansicht fragt ihn je Bild, solange die Figur in der Gegend ist (`World3D.render`), und gibt ihm Zeichner, Kamera, Welt, Zustand und das Aussehen der Figur. Zeichnet er, endet das Bild dort; sonst zeichnet sie wie bisher von oben. Danach setzt sie ihre eigene Linse wieder ein.
- Pure Teile, aus dem Test-Gang gezogen, auch für #235: die Kamera `mitwachsen-inside-camera.ts`, das Aussehen `mitwachsen-inside-look.ts` (Boden, Wände, Band, Laternen, Lichtflecken, das Gitter einer gebauten Gegend `insideGrid`), das Drehen im Bild und die Pfeile in `mitwachsen-inside-steer.ts` (`ShownTurn`, `steerInside`). Der Test-Gang nutzt sie von dort (`gang-camera.ts`, `gang-look.ts`, `gang-walk.ts` sind nur noch seine Anpassung). Architektur-Regel `inside-is-for-packs` für alle.
- Das Paket bringt nur sein Aussehen: `worlds/pyramide/mitwachsen-pyramide-look.ts` (Farben, Muster, Licht, Abstand der Laternen, Bett und Sarkophag; seit P7 auch Noten je Ort und kleine Dinge).

**Was Jonas sieht** (Spieltest vom 24.12.2026, hier einzeln abgehakt):

- [x] **Kamera an Kurven:** Die Kamera blickt immer in Blickrichtung der Figur, auch an Ecken, in Sackgassen und an Treppenabsätzen. Sie steht genau hinter der Figur und weicht nie zur Seite aus (der Schwenk des Test-Gangs ist weg). Fehlt hinten der Platz, geht sie steiler nach oben, direkt hinter und über die Figur, aber nie steiler als 55° vom Kopf der Figur aus (lieber 40°), damit Rücken und Körper zu sehen bleiben und Jonas erkennt, wohin die Figur schaut (im ersten Entwurf stand die Kamera an Ecken fast senkrecht über ihr, die Figur war nur ein Haarschopf von oben). Stehen dann noch Wände zwischen Auge und Figur, werden genau diese Felder ausgeblendet (höchstens zwei, mit Band und Laterne daran; hinein sofort, wieder herein sanft), wie der Spieltest es erlaubt („durchscheinend oder ausgeblendet“). Kein Raster aus Löchern. Das Auge steckt nie in einer Wand, auch nicht beim Glätten. Getestet an jeder Ecke und jedem Treppenabsatz aller drei Etagen, auch in jedem Zwischenwinkel einer Drehung, überall in alle vier Richtungen, und Bild für Bild (16 ms) beim Gehen und Drehen durch jede Ecke.
- [x] **Die Figur füllt nicht mehr das halbe Bild:** 2,8 Felder hinter ihr und 2,15 über dem Boden (Test-Gang: 2 und 1,75), Blick 62°.
- [x] **Keine Decke:** nach oben ein Übergang ins Dunkle (warmes Dunkelbraun, nie Schwarz). Die Kamera schaut nie gegen eine Platte.
- [x] **Dunkler, mit warmen Lichtinseln:** wenig Grundlicht, ein warmes Licht etwas vor der Figur (dort fliegt mit P10 Glitzi), Laternen an den Wänden (zuerst an der Ankunft und den Treppenabsätzen, dann alle 6 Felder, kein Feld weiter als 9 von einer), jede mit Lichtfleck am Boden, die zwei nächsten leuchten echt auf die Wände. Durch die Tür drinnen fällt warmes Tageslicht. Elternschalter „Höhle dunkel: aus“ macht es heller.
- [x] **Glitzi** größer, leuchtend, mit Flügelschlag vor der Figur: mit P10 (Abschnitt unten).
- [x] **Abwechslung am Boden, Hieroglyphen, Farbe je Kammer:** mit P7 (Abschnitt unten).

**Bedienung drinnen (3D):** hoch = einen Schritt vor, links und rechts = Vierteldrehung (0,55 s), runter = umdrehen (1,05 s), wie im Test-Gang. Das Bild dreht sanft, die Regeln sofort (`MoveCmd.turn`). Gehalten läuft nur „vor“ weiter; gedreht wird nur auf einen neuen Druck und nicht, solange das Bild noch dreht. Die Tasten und die großen Pfeile auf dem Bildschirm gehen beide durch denselben Haken (`World3D.steer` in `apply`). In 2D, bei reduzierter Bewegung und mit „Kamera bewegen: aus“ bleibt es bei der Ansicht von oben mit den Pfeilen wie draußen (Rückfall, Plan „Was Jonas sieht“; das Dunkel von oben kommt mit P8).

**Ecke mitnehmen (#336 R1, Rückmeldung vom 28.12.2026):** Wer ein Feld zu früh links oder rechts dreht (zur Seite Wand, ein Feld voraus geht ein Gang ab), geht erst den einen Schritt und dreht dort; im Bild erst gleiten, dann drehen. Nie an Treppe, Tür, Bett, Geheimwand oder Wesen, nicht in Räumen, nicht zu spät. Dazu ein weicher Lichtkreis unter der Figur bis an beide Wände und Glitzis Licht näher an der Figur. Die Kamera bleibt. Gilt für die Pyramide und alle Geheimorte. Regeln und Tests: Spec, Abschnitt „Ecke mitnehmen drinnen (#336 R1)“.

**Elternschalter „Feine Wände drinnen“** (P1: Rückfall „einfache Wände“, falls die Messung auf dem Tablet niedrig ausfällt): im Menü für Eltern, nur zu sehen, wenn es einen Innenraum gibt (bis P11 also nur mit dem Entwickler-Schalter). Aus: Wände und Boden ohne Muster. Gespeichert wie die anderen Schalter (`larmic.games.walls`), an der Spielfläche `data-walls`.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Reduzierte Bewegung und „Kamera bewegen: aus“:** Die Konzeptseite nennt dafür „von oben“ („Gilt bei ‚Kamera bewegen: aus‘, bei reduzierter Bewegung, auf Geräten ohne 3D und wenn ihr es wählt“). So gebaut; das kurze Überblenden beim Drehen entfällt damit.
- **Wann die Ansicht nicht zeichnet:** im Schlaf (das Bett zeigt die gewohnte Ansicht, Aufwachen und Bettkammer kommen mit P10) und solange der 3D-Teil der Pyramide noch lädt.
- **Pfeile auf dem Bildschirm** behalten ihre Bilder: hoch, links, rechts, runter passen zu vor, links drehen, rechts drehen, umdrehen.
- **Muster** in P6 wie im Test-Gang (Wände große Steinblöcke `eisblock`, Boden ohne Muster); seit P7 Sandstein, Platten und Fries. Stufen der Rampen im Irrgarten sind Blöcke wie die Etagen-Karten (je Schritt eine Stufe), die Treppen helle Platten mit Stufenkanten, der Sarkophag ein Steinblock mit hellem Deckel, das Bett das Holzbett (Himmelbett mit P10).
- **Drinnen nichts von draußen auf der Ebene darüber:** keine Funken, Falter, Herzen, kein Wetter, keine Sterne (sie lagen als bunte Pünktchen flach über Wänden und Boden). Zeichen über den Tieren, Hinweise und Funde bleiben.
- **Die Pfeile drinnen gelten nach dem Zustand,** nicht nach dem zuletzt gezeichneten Bild: Gleich nach „raus“ geht ein Pfeil draußen einen Schritt, gleich nach dem Eintreten dreht „rechts“ schon auf der Stelle.
- **Geteilte Teile:** Die Figur mit schwingenden Beinen, die Drehung zum Blick und der weiche Lichtkreis liegen in `mitwachsen-inside-body-3d.ts`, der Test-Gang nutzt sie von dort (Architektur-Regel `inside-body-is-for-inside-views`).
- **Bundle:** Die Zeile „Welt-Paket Pyramide“ zählt jetzt den 3D-Teil mit (`welt-pyramide-3d`, dazu die gemeinsame Datei mit Kamera, Aussehen und Drehen, die auch der Test-Gang lädt): gemessen 21,9 KB, über der Grenze 9,8 KB, nach der Regel gemessen + 10 % = 24,1 KB. Das Paket selbst wuchs nur um das Nachladen des 3D-Teils (9,9 KB). „Test-Gang Pyramide“ lädt die gemeinsame Datei ganz mit: 29,7 KB über 28,8 KB, nach der Regel 32,7 KB. Die 3D-Ansicht (106,8 von 113,1 KB) und der Kern (275,2 von 296,7 KB) blieben unter ihren Grenzen; ihre ESLint-Grenze (`max-lines` von mitwachsen-3d.ts) stieg nach der Regel auf gemessen + 5 % (914 → 960 Zeilen). Vorab gespeichert ohne Three.js 1 459,1 von 1 568,1 KiB. Nach dem Review (Ausblenden der Wände, flachere Kamera, geteilte Figur): „Welt-Paket Pyramide“ 26,6 KB über 24,1 KB, nach der Regel 29,3 KB; „Test-Gang Pyramide“ 31,9 KB mit weniger als 3 % Luft zu 32,7 KB, nach der Regel 35,2 KB. Vorab gespeichert ohne Three.js 1 464,0 von 1 568,1 KiB.

**Bildrate, gemessen im Container** (24.12.2026; Software-WebGL ohne Grafikkarte, 960 × 600, Pixeldichte 1, je Etage 8 s ab der Ankunft, die Figur läuft über die Tasten selbst: vor, sonst rechts drehen; der Container teilt seine Kerne mit anderen Läufen, die Zahlen schwanken. Die echten Zahlen kommen vom Tablet mit P11, ein niedriger Wert dort heißt „Feine Wände drinnen: aus“):

| Etage | feine Wände: Bilder je s | Bildzeit Median / 95 % | einfache Wände: Bilder je s | Bildzeit Median / 95 % |
| --- | ---: | ---: | ---: | ---: |
| Eingangshalle | 33,5 | 33 / 33 ms | 55,7 | 17 / 33 ms |
| Irrgarten | 21,9 | 50 / 67 ms | 42,5 | 17 / 33 ms |
| Grabkammer | 18,3 | 50 / 67 ms | 39,6 | 17 / 33 ms |

Nach dem Review noch einmal gemessen (24.12.2026, flachere Kamera und ausgeblendete Wände, neben dem Bau eines anderen Agenten, Last um 4): feine Wände 29,6 / 18,3 / 15,5, einfache Wände 45,9 / 31,8 / 28,8 Bilder je Sekunde (Halle, Irrgarten, Grabkammer); die Szene drinnen samt Kamera und Ausblenden kostet je Bild 0,2 bis 0,3 ms Rechenzeit, der Rest ist Zeichnen. Etwas weniger als vorher, zum Teil die Last, zum Teil die tiefere Kamera (sie sieht mehr Wand als von hoch oben). Die echten Zahlen kommen vom Tablet.

Zum Vergleich der Test-Gang im selben Container (P0): Schulter, feine Wände 26,0, einfache 58,6 Bilder je Sekunde. Teuer sind wie dort die feinen Muster; der Boden hat darum keins, das Mauerwerk hinter den Wänden auch nicht (vorher mit Muster am Boden 14,5 bis 29,0).

## P7: Feine Muster drinnen

Weiter hinter `PYRAMIDE_LIVE` (aus) und `SAND_LIVE` (aus); für Jonas ändert sich nichts. Ansehen: **`?entwickler=sand&innen=1`** mit 3D. Regeln und Tests: Spec, Abschnitt „Feine Muster drinnen (#234 P7)“.

**P7 war nur 3D.** Die Ansicht von oben drinnen (2D, reduzierte Bewegung, „Kamera bewegen: aus“) zeichnete noch die schlichten Blöcke wie draußen, ohne Muster, Töne, Noten, Sand und kleine Dinge; das kam mit P8 (Abschnitt unten). In beiden Ansichten gleich ist bisher nur die Kachel-Ausrichtung des Bands (`SKIN_UPRIGHT`), nicht ein sichtbares Bild.

Drei neue feine Muster über den vorhandenen Weg (Skins, eine Engine, kein eigener Atlas), gezeichnet in `src/lib/games/skins-inside.ts`, hinter den zwölf älteren in `SKINS`:

- **Sandstein** (`sandstein`): Ziegel im Läuferverband, je Ziegel ein leiser eigener Ton, helle Lippe unter der Fuge, Schichtlinien, Körnung. Wenig Kontrast (Plan „Ruhige Wände“).
- **Platte** (`platte`, `platte2`, `platte3`): eine Bodenplatte je Feld, leicht ausgetreten, in drei Spielarten: Haarriss oben rechts mit abgeschlagener Ecke unten links, kürzerer Riss unten links mit Ecke oben rechts, ohne Riss mit zwei kleinen Abplatzern. Je Feld fest gewählt (`floorSkinAt`), dazu einer von drei Tönen ihres Orts; so sieht der Boden nicht gestempelt aus (Review). Spielarten statt gedrehter Kacheln, weil Fuge und helle Lippe in allen links und oben liegen müssen, damit die Platten Feld an Feld weiterlaufen.
- **Band** (`band`): ein Fries mit zwei Reihen eigener Bildzeichen: Sonne, Katzenauge, Vogel, Wellen, Skarabäus mit Sonnenkugel, sitzende Katze (keine echten Hieroglyphen). Kachel-Ausrichtung `SKIN_UPRIGHT`: der 3D-Atlas legt es auf den Kopf, weil Flächen dort von unten zählen; so steht es in 3D aufrecht und wird es auch in 2D, sobald P8 es dort zeichnet.

**Spieltest vom 24.12.2026, Punkt 4, einzeln abgehakt:**

- [x] **Verschiedene Platten, Risse:** Platten in drei Spielarten (Riss an verschiedenen Stellen, ohne Riss) und drei Tönen je Ort, beides fest je Feld.
- [x] **Sandverwehungen in den Ecken:** in jeder Ecke drei flache Lagen Sand (zusammen 0,05 hoch).
- [x] **Muster-Bänder:** der Fries mit Bildzeichen an allen Wänden zum Gang, unter den Laternen.
- [x] **Kleine Dinge:** Krug, Korb, Scherben, Häufchen Sand an etwa 8 % der Felder an geraden Wänden, nie an Ankunft, Tür, Treppen oder Bett; ganz an der Wand, neben der Figur (`CLUTTER_AT`: 0,33 bis 0,47 vor der Mitte des Felds, die Figur ist mit den Armen 0,305 breit nach jeder Seite), sodass sie beim Vorbeigehen nicht durch Krüge läuft.
- [x] **Eine eigene Note je Etage und Kammer:** Farbe des Frieses und Töne der Platten: Halle ocker, im Irrgarten Mitte sandfarben, blauer, grüner (der höhere) und rosiger Flügel (Plan P4), Grabkammer tiefblau, leicht violett. Die Farben sind unter dem warmen Licht drinnen gewählt (`#ffdcae` nimmt viel Blau weg: Im ersten Wurf wurden die grau-blauen Bänder oliv wie der grüne Flügel); der Test rechnet das Licht ein und verlangt Abstand zwischen allen sechs.
- [x] **Bodenmosaike in Kammern:** mitten in jedem Raum (alle acht Nachbarn Boden) ein Rautengitter aus Platten in der Farbe des Orts; in Gängen nicht.
- [x] **Hieroglyphen als Wegweiser vor jeder Kammer** („zeigen, was darin wartet“): gesetzt mit P8 (Abschnitt „P8: Die Ansicht von oben“, Wegweiser); P7 baut das Muster.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Fries statt Streifen:** Das Band ist mit Muster 0,5 hoch (genau eine Kachel, zwei Reihen Zeichen) und hängt 0,5 über dem Boden, unter den Laternen (sonst verdeckten sie Zeichen) und tief genug, dass die Kamera über der Schulter es sieht.
- **„Feine Wände drinnen: aus“** (Rückfall „einfache Wände“, P1) nimmt nur die Muster weg, jetzt auch die der Platten; das Band ist dann der Streifen mit Punkten aus P6. Farben, Töne und Noten bleiben, damit Jonas die Orte auch so wiedererkennt.
- **Der Boden hat jetzt ein Muster** (P6 ließ es weg, weil es kostet). Die Platten sind das, was der Spieltest am deutlichsten verlangt („verschiedene Platten, Risse“); Töne und Mosaik allein zeigen keine Risse. **Preis:** Mit feinen Wänden (der Standard nach P1) wird die Ansicht um etwa ein Drittel langsamer (Tabelle unten). Fällt die Messung auf dem Tablet (P11) niedrig aus, schaltet „Feine Wände drinnen: aus“ auch die Platten ab, nimmt dann aber auch Sandstein und Fries mit. Ein eigener Schalter „Muster am Boden“ oder Platten mit Muster nur nah an der Kamera wären der Ausweg dazwischen; nicht gebaut, weil P1 genau einen Rückfall vorsieht und erst das Tablet zeigt, ob er nötig ist.
- **Der Test-Gang** trägt jetzt Sandstein und Platten, damit seine Messung zeigt, was drinnen gezeichnet wird.
- **Kleine Dinge sind nur Bild:** Sie stehen dicht an der Wand und versperren keinen Weg; die Regeln kennen sie nicht.

**Bildrate mit P7, gemessen im Container** (im Review am 24.12.2026, gleiche Messung wie in P6, Software-WebGL, die Zahlen schwanken mit der Last):

| Etage | P6 feine Wände, Boden ohne Muster: Bilder je s | P7 feine Wände, Platten mit Muster: Bilder je s |
| --- | ---: | ---: |
| Eingangshalle | 29,6 | 19,3 |
| Irrgarten | 18,3 | 14,2 |
| Grabkammer | 15,5 | 12,6 |

Die Standard-Ansicht (feine Wände) ist damit um etwa ein Drittel langsamer. Mit „Feine Wände drinnen: aus“ fällt das Muster der Platten weg wie in P6. Die echten Zahlen kommen vom Tablet mit P11; dort entscheidet sich, ob der Boden ein eigenes Muster behält.

## P8: Die Ansicht von oben

Weiter hinter `PYRAMIDE_LIVE` (aus) und `SAND_LIVE` (aus); für Jonas ändert sich nichts. Ansehen: **`?entwickler=sand&innen=1`** ohne 3D (2D) oder mit 3D und reduzierter Bewegung bzw. „Kamera bewegen: aus“. Regeln und Tests: Spec, Abschnitt „Ansicht von oben drinnen (#234 P8)“.

**Das gemeinsame Dunkel aus der Höhle (ohne Kopie):** Der neutrale Kern der Dunkelmaske der Grotte liegt jetzt in `mitwachsen-dark.ts`: Farben als Helligkeit, der Elternschalter, Ein- und Ausblenden, Gleiten nach dem Umlegen, Nacht, Ausschnitt, Reihen und das Zeichnen. Die Grotte nutzt es mit ihren Werten, was nur sie hat (Löcher, Wege, Gang), bleibt bei ihr. Das ist ein reiner Umzug: Ein Abdruck-Test schreibt jeden Aufruf an Bild und Maske über eine Reihe von Bildern in zwei Welten mit, die Prüfsumme ist vor und nach dem Umzug dieselbe (`worlds/hoehle/mitwachsen-mask-abdruck.test.ts`). Das Dunkel ist neutral für Pakete: Farbe, Stärke, Lichtinseln und Zeiten kommen als Werte (`InsideDark`), so kann es auch jeder spätere Geheimort nutzen (Kommentar des Vaters vom 24.12.2026), etwa der Unterwasser-Teil (#235). Architektur-Regel `dark-is-for-packs`.

**Ohne 3D (2D):** Der Kern hat einen kleinen Haken `View2D.inside` (wie `View3D.inside` in P6). Steht die Figur in der Pyramide, zeichnet die 2D-Ansicht nur deren Felder, aus denselben Teilen wie über der Schulter (`mitwachsen-inside-2d.ts`):

- [x] Sandstein an den Wänden, Platten in ihren Spielarten und Tönen, Mosaik in den Räumen
- [x] Fries mit Bildzeichen, aufrecht, in der Farbe des Orts
- [x] Sand in den Ecken, kleine Dinge, Bett, Sarkophag, Treppen, Laternen
- [x] nichts von draußen: kein Himmelblau, keine Falter, kein Wetter, keine Tiere vor der Tür. Der Grund hinter der Pyramide ist ihr warmes Dunkel
- [x] darüber das Dunkel: warmes Dunkelbraun, nie Schwarz (die Farbe hat selbst Helligkeit 0,088), Stärke 0,82, der Boden liegt dann dämmrig bei etwa 0,12 wie in der Grotte. Lichtinseln weich um die Figur (3,2 Felder), an jeder Laterne (2,2) und an der Tür drinnen (3,4, Tageslicht), dazu ein warmer Schein über jeder Insel
- [x] die Nacht nimmt das Dunkel drinnen nicht weg (Review P8): Drinnen liegt keine Nachtschicht darüber, und in 3D ändert die Nacht drinnen nichts. Beim Einschlafen in der Bettkammer bleibt es, wie es ist. Ein Dimmen zur Bettzeit käme später in 2D und 3D gleich

**Wegweiser vor jeder Kammer** (Issue: „Vor jeder Kammer zeigen sie, was darin wartet … gesetzt in P6/P8, in 2D und 3D gleich“; Review P8: nicht erst mit P9, was wo wartet, steht schon in den Plänen aus P4), `worlds/pyramide/mitwachsen-pyramide-wegweiser.ts`:

- [x] am Eingang jeder Kammer an der Wand daneben ein gemaltes Feld im Fries: Rahmen, helles Feld, darin ein eigenes, einfaches Bild. Im Irrgarten an den vier Sackgassen Krug, Schatz, Mumie (döst, Punktaugen) und Bild, in der Vorkammer der Grabkammer Mumie und Schatz an den Nischen, im mittleren Weg hinauf der Sarkophag, in der Halle neben der Bettkammer das Bett
- [x] dasselbe Bild als Platte im Boden davor, Norden oben: Von oben sieht man nur Wände, die nach Süden schauen. So ist jedes Bild in jeder Lage der Wüste von oben zu sehen (2D und 3D)
- [x] Teile wie die kleinen Dinge (`InsideLook3D.things`), darum über der Schulter und von oben dieselben. Kein Rot, kein Gold. Kein kleines Ding steht auf einer Platte
- [x] vom Plan auf die Karte über die Tür (`planToMap`): Tür und Feld davor geben Ursprung und Achsen, in jeder Lage der Wüste (geprüft an Wänden, Böden und Treppen)

**Mit 3D von oben** (reduzierte Bewegung, „Kamera bewegen: aus“; P1: „von oben“ immer als Rückfall): Dieselbe Szene wie über der Schulter zeichnet mit einer Kamera von oben, eine Engine, kein zweiter Zeichner. Die Kamera steht 9,5 Felder über und 4,4 südlich der Figur (etwa 65°). Damit steht im Gang von 2 Feldern kaum eine Wand vor ihr, gezählt an allen Feldern in weniger als 5 % (dort fallen wie über der Schulter höchstens zwei Wände weg). Von Süden sieht man die Figur von hinten, geht sie nach Süden, ihr Gesicht. Flacher geht nicht: Bei etwa 61° stünde schon in 16 % der Felder eine Wand vor ihr. Das Bild dreht nicht mit, die Pfeile gelten wie draußen. Licht und Dunkel kommen von der Szene selbst (Inseln um Laternen und Figur). Bis P7 zeichnete 3D dort die Blöcke von draußen mit blauem Himmel.

Nach dem Review: Das Mauerwerk weiter weg trägt oben den Sandstein wie die Wände am Gang (vorher eine große, glatte, dunkle Fläche, steil von oben gut zu sehen). Das Tageslicht an der Tür ist von oben schwächer (`DOOR_TOP` 0,45) und in der Farbe des Lichts drinnen, vorher lagen vier Flecken übereinander und wurden Weiß. Kamera und Drehen im Bild liegen rein in `InsideEye` (getestet): Von oben läuft die Schulter-Kamera mit ihrem Ziel mit, beim Wechsel zurück springt sie nicht und dreht nicht nach. Ob die Pfeile drehen oder nach der Himmelsrichtung gehen, entscheidet `steerArrow` mit `shoulderOn`.

**Elternschalter:** Der Schalter „Höhle dunkel“ gilt auch drinnen (ein Schalter weniger, Konzeptseite). Gibt es die Pyramide, heißt er „Höhle und Pyramide dunkel: an/aus“, sonst bleibt das Etikett, wie es war. Aus macht es von oben heller (Stärke 0,3, gleitet in 1 s) und über der Schulter wie seit P6.

**Wo der Plan offen war, nächstliegend gewählt:**

- **3D von oben über die Szene drinnen, nicht über die Blöcke von draußen:** Die Konzeptseite sagt „eine Engine, ein zweiter Blickwinkel“. Die Szene hat Muster, Noten, Laternen und Licht schon. Die Blöcke von draußen hätten in 3D wieder blauen Himmel und kein Muster gezeigt. Das gemeinsame Dunkel brauchte es dort nicht, die Szene hat ihr eigenes Licht in Inseln.
- **Etikett statt Umbenennen für alle:** „Höhle und Pyramide“ steht erst im Menü, wenn es die Pyramide gibt (bis P11 nur mit dem Entwickler-Schalter). So bleibt das Menü für Jonas' Eltern bis zum Freischalten, wie es war. Der Schlüssel im Speicher bleibt `larmic.games.cave`, es gibt keine Migration.
- **Kein Nebel des Erkundeten drinnen:** Wie in 3D (Konzeptseite: „Der Nebel des Erkundeten gilt drinnen nicht“) zeigt das Dunkel, was die Figur sieht.
- **Wegweiser auch im Boden:** Das Issue nennt Bänder und Felder an den Wänden. Von oben sieht man aber nur Wände, die nach Süden schauen; in drei von vier Lagen der Wüste wäre ein Wegweiser von oben nur ein Strich. Darum liegt dasselbe Bild zusätzlich als Platte im Boden davor.
- **Elternschalter neutral:** Schlüssel und Lesen der Schalter liegen in `mitwachsen-switch.ts` (Architektur-Regel `switch-is-for-packs`), so hängt die 3D-Ansicht drinnen weder an der 2D-Ansicht noch am Zeichnen des Dunkels.
- **Budget nach der Regel:** „Welt-Paket Pyramide“ gemessen 41,8 KB (mit dem Aussehen im Grundpaket, dem gemeinsamen Dunkel und den Wegweisern), Grenze jetzt gemessen + 10 % = 46,0 KB. „Nachgeladen vom Kern“ 12,4 KB mit unter 3 % Luft zu 12,7 KB, jetzt 13,7 KB. ESLint `max-lines` von mitwachsen-render.ts gemessen 1 017 über 1 000, nach der Regel 1 070. Kern 280,4 von 296,7 KB, vorab gespeichert ohne Three.js 1 496,7 von 1 568,1 KiB.

## P9: Wesen und Töne

Weiter hinter `PYRAMIDE_LIVE` (aus) und `SAND_LIVE` (aus); für Jonas ändert sich nichts, das Paket der Pyramide wird nie geholt. Ansehen: `?entwickler=sand&innen=1`, mit und ohne 3D. Regeln und Tests: Spec, Abschnitt „Wesen und Töne drinnen (#234 P9)“.

**Neutral für Innenräume** (`mitwachsen-inside-wesen.ts`, Architektur-Regel `inside-is-for-packs`, auch für den Unterwasser-Teil #235): Welche Wesen es gibt, wo sie stehen, wie sie aussehen und klingen, bringt das Paket (`Beings`). Die Regeln sind neutral (Konzeptseite: „Jonas bestimmt jede Begegnung. Wesen kommen nie auf ihn zu, folgen nie und stehen nie hinter ihm. Sie antworten, wenn er in sie hineinläuft.“):

- [x] **Antworten nur auf Hineinlaufen, einmal je Annäherung.** Läuft Jonas in ein Wesen, antwortet es, und er bleibt stehen, das Gesicht zu ihm. Drückt er weiter dagegen, bleibt es still, bis er einen Schritt weg war. Ein gehaltener Pfeil klingt so nie im Takt.
- [x] **Nie auf ihn zu, nie dahinter, nie folgen.** Ein Wesen bewegt sich nur auf seiner eigenen kurzen Bahn. Näher als 7 Felder rollt es nie auf Jonas zu, dort nur von ihm weg. Es rollt nie auf seine Rückseite (bis 4 Felder), und solange er höchstens 2 Felder weg ist, wartet es (`CALM`, `mayRoll`). Mumien, Pharao und Krug bewegen sich gar nicht.
- [x] **Von selbst höchstens einmal je Besuch.** Nur was das Paket bestellt (`BeingKind.near`), meldet sich von selbst. Bei der Pyramide ist das nur das Rieseln vor einer Mumie. Ein Besuch endet, wenn Jonas draußen ist.
- [x] **Nie im Takt.** Rollen dauert je Feld 1,2 bis 2 s, fest gestreut je Wesen und Schritt, ohne Uhr und ohne `Math.random`.
- [x] Der Zustand liegt im Spielstand des Pakets (`packs.pyramide.wesen`): wo die Skarabäen stehen, wann jedes zuletzt antwortete, wer still ist, wer sich in diesem Besuch gemeldet hat. Er wird ersetzt, nie verändert. Fehlt er oder ist er kaputt, gilt er als leer. Der Takt des Spiels steht nicht im Spielstand und beginnt nach dem Laden bei 0. Was aus einem früheren Laden stammt, gilt deshalb als vorbei (`freshened`): Die Skarabäen rollen gleich wieder, Bild und Regeln sehen sie auf demselben Feld, und der Sand rieselt beim ersten Besuch wieder (Review P9).
- [x] **Bild und Regeln gleich beim Rollen:** Ein Skarabäus gleitet 1 s (`ROLL_SLIDE`) von seinem alten Feld aufs neue. So lange hält er in den Regeln beide Felder (`cellsHeld`). Läuft Jonas in den Skarabäus, den er noch sieht, antwortet er.
- [x] **Kleiner Haken im Kern:** `InsideRules.tick` (je Takt, solange die Figur wach ist, nur mit dem Paket eines Innenraums) und das Ereignis `innenwesen` (`PackEvent`, Bild und Ton aus dem Paket). Ohne das Paket der Pyramide ruft der Kern nichts davon.

**Die Wesen der Pyramide** (`worlds/pyramide/mitwachsen-pyramide-wesen.ts`, Bild und Ton in `-wesen-look.ts`), in jeder Welt an derselben Stelle der Pläne aus P4:

- [x] **Zwei Mumien** dösen am Ende ihrer Nische (`M`: im Irrgarten und an der Vorkammer der Grabkammer). Sie sind klein, rundlich und aus hellem Leinen mit Binden. Sie haben Strich-Augen, atmen, und kleine „z“ steigen auf. Kommt Jonas in einem Besuch zum ersten Mal bis 5 Schritte vor die Nische, rieselt leise Sand herab, einmal. Läuft er hinein, kichert sie mit Punkt-Augen und wackelt. Eine Binde wickelt sich bis zum Boden ab, und sie setzt sich hin. Nach 8 s döst sie wieder im Stehen.
- [x] **Der müde Kind-Pharao** sitzt auf seinem Platz vor dem Sarkophag (`P`). Er trägt ein gestreiftes Kopftuch in Blau und Sand, nickt ein, und „z“ steigen auf. Läuft Jonas hinein, reckt er die Arme und gähnt. Seine Geschichte mit der erloschenen Sonne kommt mit P11.
- [x] **Der Krug** am Ende der Sackgasse (`K`) wackelt, wenn Jonas hineinläuft. Aus dem Hals pufft etwas Staub bis über den Kopf der Figur (über der Schulter zu sehen), „tsss“. Das ist das einzige Zischen drinnen, und es kommt nur als Antwort.
- [x] **Vier Skarabäen** rollen kleine Sonnenkugeln auf Bahnen von 4 Feldern mitten in den Räumen: in der Halle zwischen den Säulen, im blauen Flügel unter seiner Säule, oben im grünen Flügel und in der Grabkammer über dem Sarkophag. Sie haben einen runden, glänzenden Panzer in Blaugrün, helle Punkt-Augen, sechs kurze Beinchen und keine Zangen. Läuft Jonas hinein, zirpen sie und hüpfen quer zu ihm auf die freie Seite und wieder zurück, die Kugel dreht sich. So ist die Antwort auch über der Schulter zu sehen, wo die Figur direkt vor ihnen steht (Review P9).
- [x] **Nie im Weg:** keins auf oder bis 2 Felder neben Tür, Ankunft, Treppen und Absätzen, keins auf einem Wegweiser oder kleinen Ding, die Bahnen nie an einer Wand. Ohne die Felder aller Wesen samt ihrer Bahnen ist jedes andere Feld erreichbar (Seeds 1, 2, 28, 140).
- [x] **Von weitem zu sehen:** Mumien, Pharao und die Sonnenkugeln glimmen leise (`RideBody.beacon`). Von oben bekommt jedes eine kleine Lichtinsel im Dunkel (1,3 Felder, `InsideDark.beacon`), über der Schulter einen kleinen warmen Schein.
- [x] **2D und 3D gleich:** Jedes Wesen ist ein Körper aus dem Paket (`View2D.bodies`, wie die Orte der Wüste). 2D zeichnet ihn von oben und legt ihn noch einmal halb deckend obenauf wie die Figur (sonst verbirgt die Wand vor einer Nische die Mumie darin), die Szene drinnen über der Schulter und von oben (eine Engine, Form je Schlüssel einmal gebaut). Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still, ohne „z“, und die Töne bleiben. Der Sand liegt dann als kleines Häufchen vor der Nische, statt zu rieseln.
- [x] Kein Rot, kein Gold, keine grüne Haut, keine Zangen, kein schlurfender Gang, nichts aus anderen Spielen. Alles ist eigene, runde Grafik.

### Alle Töne drinnen

Die vollständige Liste, abgeglichen mit dem Code (Test `worlds/pyramide/mitwachsen-pyramide-toene.test.ts`): Jedes Ereignis eines Wesens (jede Art, Antwort und Melden) läuft durch den Ton-Haken der Pyramide (`score`). Klingt es, muss es hier in seiner Zeile mit seinen Noten stehen, ein Gleiten um einen Ganzton oder mehr auch mit seiner Zielnote (weniger ist nur Färbung, etwa beim Kichern), Rauschen mit seiner Mitte. Die gebauten Töne des Kerns stehen nur mit Namen da. Alles ist kurz und leise (höchstens 0,05, nie länger als 1 s), aus der Pentatonik C D E G A. Nichts kehrt von selbst in festem Abstand wieder: Der Test lässt Jonas zehn Minuten an jeder Mumie, im Bett der Bettkammer und an jeder Bahn eines Skarabäus stehen, und von selbst klingt höchstens einmal das Rieseln je Mumie.

| Wann | Ton | Wie oft | Woher |
| --- | --- | --- | --- |
| Tür hinein | tiefer Glockenton G4, Oberton G5 leise (gebaut, `bell`) | je Hineingehen | P5 |
| Treppe | Pling G5 (gebaut, `pling`) | je Treppe | P5 |
| Tür hinaus zu Fuß, Raus-Knopf, Escape | Ton des Aufwachens C5 E5 G5, „raus ins Licht“ (gebaut, `wake`) | je Hinausgehen | P5 |
| Schritt, Rampe hinauf und hinab | Schritt des Kerns (gebaut, `step`) | je Schritt | Kern |
| Gegen eine Wand | Anstoßen des Kerns (gebaut, `bump`) | je Druck | Kern |
| Mumie kichert | E5 D5 C5 (Dreieck, leise) | nur beim Hineinlaufen, einmal je Annäherung | P9 |
| Sand rieselt vor der Mumie | Rauschen um 2,8 kHz (0,9 s, sehr leise) | von selbst, höchstens einmal je Mumie und Besuch | P9 |
| Skarabäus zirpt | A6 G6 (Sinus, kurz) | nur beim Hineinlaufen, einmal je Annäherung | P9 |
| Pharao gähnt | G4 gleitet hinab zu C4, dann leise C3 | nur beim Hineinlaufen, einmal je Annäherung | P9 |
| Krug „tsss“ | Rauschen um 5,2 kHz (0,45 s, sehr leise), das einzige Zischen | nur beim Hineinlaufen, einmal je Annäherung | P9 |
| Mond-Knopf | still, gleich danach das Schlaflied des Kerns G5 E5 D5 C5 G4 (gebaut, `lullaby`) | je Tippen am Abend | P10 |
| Spieluhr am Bett der Bettkammer | E5 G5 A5 G5 E5 D5 C5 (Dreieck, sehr leise, gut 2 s) | einmal je Einschlafen im Himmelbett, nach dem Schlaflied; jede Taste beendet sie | P10 |
| Glitzi zeigt den Weg | Ruf: die Antwort des Wesens, leiser und kürzer (`hush`, wie beim Hinführen draußen); Glitzi trillert beim Losfliegen (gebaut, Ton der Art) | höchstens zweimal je Art und Spieltag, nur solange Jonas läuft, mit dem Elternschalter „Hinweis-Rufe“ | P10 |
| Käferwand gleitet zur Seite | Rauschen um 0,9 kHz (0,8 s, sehr leise) | nur beim Hineinlaufen, einmal je Geheimgang | P11 |
| Durch den offenen Geheimgang | Pling G5 (gebaut, `pling`), kurzes Abblenden wie auf der Treppe | je Hindurchschlüpfen | P11 |
| Skarabäus gibt eine Sonnenkugel | G5 C6 (Sinus, kurz), nach seinem Zirpen | nur beim Hineinlaufen, solange ein Spiegel dunkel ist und Jonas keine Kugel trägt | P11 |
| Spiegel glänzt | E6 (Sinus, sehr kurz) | nur beim Hineinlaufen, einmal je Annäherung (ein gehaltener Pfeil klingt nicht im Takt) | P11 |
| Spiegel wird hell (ein Sonnenstück) | C5 E5 G5 A5 (Dreieck, leise) | einmal je Spiegel, mit der Sonnenkugel | P11 |
| Die Sonne leuchtet wieder | C5 E5 G5 C6, dann E6 (leise), nach dem Gähnen des Pharaos | einmal, mit allen drei Sonnenstücken | P11 |
| Lichtschacht: Glitzi trägt Jonas hinaus | Ton des Aufwachens C5 E5 G5 (gebaut, `wake`), langes warmes Abblenden | je Schritt in den Schacht, wenn die Sonne leuchtet | P11 |
| Morgen-Ruf: Glitzi bringt Jonas vor die Tür, die über Nacht aufwachte | still, das Aufwachen davor klingt schon (C5 E5 G5, gebaut, `wake`), langes warmes Abblenden | einmal je neuer Tür, am Morgen danach | #255 K2 |
| Korb-Aufzug: ein Geheimweg sinkt hinab vor die Tür (Garten oben) | Ton des Aufwachens C5 E5 G5 (gebaut, `wake`), langes warmes Abblenden (1,6 s) | je Schritt in den Korb | #255 X1d |

**Immer stumm:** Dösen, Atmen und „z“ der Mumien und des Pharaos, sein Einnicken und sein Schlaf mit der Sonne, der Strahl, die Lichtkörnchen im Schacht, die Kugel in der Hand, das Rollen der Skarabäen, das Melden von Pharao, Krug und Skarabäus, Laternen, Dunkel, Wegweiser.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Wo die Skarabäen rollen:** Die Konzeptseite sagt „rollen kleine Sonnenkugeln durch die Gänge“ und „Wesen stehen nie im Weg“. In Gängen von 2 Feldern stünde ein rollendes Wesen im Weg, und Jonas käme oft dicht an ihm vorbei. Darum rollen sie auf kurzen Bahnen mitten in den Räumen, einer je Etage und Flügel. Dass Jonas eine Sonnenkugel mitnimmt, gehört zur Geschichte des Pharaos (P11).
- **„Nie auf ihn zu“ mit Abstand:** Ganz streng („nie ein Feld näher“) stünde jeder Skarabäus nach kurzer Zeit am Ende seiner Bahn, das von Jonas weg liegt, und rollte nie mehr. Darum gilt die Regel in der Nähe: Näher als 7 Felder rollt keiner auf ihn zu, dort nur weg, und bis 2 Felder wartet er. Hinter Jonas rollt nie einer.
- **Wer zischt:** Die Konzeptseite nennt „Krug zischt als Antwort“ und „Sackgasse mit Krug, der als Antwort ‚tsss‘ macht“. Darum zischt nur der Krug, und nur, wenn Jonas hineinläuft. Mumien kichern, Skarabäen zirpen, der Pharao gähnt.
- **Die Mumie setzt sich und steht wieder auf:** Die Konzeptseite sagt „kichert, eine Binde wickelt sich ab, und sie setzt sich hin“. Nach 8 s döst sie wieder im Stehen, so ist sie beim nächsten Besuch wieder „schon von weitem zu sehen“. Nichts davon bewegt sie von ihrem Platz.
- **Rauschen als Ton:** Sand und „tsss“ sind kein Ton einer Tonleiter. Ein eingeplanter Ton mit der Welle `RAUSCHEN` spielt weiches, gefiltertes Rauschen um seine Frequenz (`Sfx.score`), wie das Rieseln am Sandberg. So bleibt die Liste prüfbar.
- **Größe:** Kleiner gezeichnet wirkten die Wesen neben Jonas und den Wänden wie Krümel (Bilder P9). Darum wachsen sie mit einem Faktor (`WESEN_SIZE`): Die Mumie ist etwa 1 hoch und bleibt kleiner als Jonas (1,18), der Pharao sitzt, ein Skarabäus mit Kugel ist knapp ein Feld lang.
- **Budget nach der Regel:** „Welt-Paket Pyramide“ gemessen 54,6 KB (mit Regeln, Bild und Tönen der Wesen), über der Grenze 46,0 KB; jetzt gemessen + 10 % = 60,1 KB. Vorab gespeichert ohne Three.js 1 515,1 von 1 568,1 KiB.
- **Glimmen:** Mumien, Pharao und Sonnenkugeln glimmen leise, damit sie im Dunkel von weitem zu sehen sind (Konzeptseite: „schon von weitem zu sehen“, „nichts taucht plötzlich auf“). Das Licht kommt aus Leinen und Sonnenkugel, es ist kein neues Licht im Raum.

## P10: Bettkammer, Mond-Knopf, Aufwachen, Glitzi

Weiter hinter `PYRAMIDE_LIVE` (aus), `SAND_LIVE` (aus) und der Spielstufe 4; für Jonas ändert sich nichts, das Paket der Pyramide wird nie geholt. Ansehen: `?entwickler=sand&innen=1`, mit Glitzi als Begleiter `?entwickler=wolken,sand&innen=1&tor=1`, am Abend dazu `&abend=1`. Regeln und Tests: Spec, Abschnitt „Bettkammer, Mond-Knopf und Glitzi drinnen (#234 P10)“.

**Müde werden und das Bett** (Konzeptseite: „Eine Uhr, ein Bett, kein langer Weg“):

- [x] **Keine eigene Uhr.** Es gilt die gewohnte Medienzeit (`mitwachsen-tired.ts`): Gähnen nach 15 und 20 Minuten, die Bett-Blase nach 25 Minuten und dann alle 3 Minuten.
- [x] **Mond-Knopf in der Bett-Blase:** Drinnen am Abend hat die Blase „ins Bett“ einen goldenen Knopf mit Mond und zwei Sternen, ohne Schrift. Ein Tippen (schon beim Berühren), kurz warm abblenden, und Jonas liegt im Himmelbett; danach das Gute-Nacht-Ritual wie in jedem Bett (Schlaflied, Spieluhr, Türen wachen über Schlaf auf). Vor dem Abend gibt es ihn nicht, draußen und im Schlaf auch nicht. Hinlaufen geht weiter. Raus heißt raus: Der Raus-Knopf führt auch am Abend vor die Tür.
- [x] **Himmelbett des Pharaos:** Rahmen, Laken, Decke, eine hohe bemalte Kopfwand in Sand mit drei blauen Streifen und einer hellen Scheibe (wie das Kopftuch des Pharaos), vier dunkle Pfosten mit Leisten, ein Volant aus Leinen über dem Kopfende und an jedem Pfosten ein gebundener Vorhang. Offen nach oben, so sieht man Jonas von oben darin liegen. In 2D und 3D dieselben Teile. Kein Rot, kein Gold.
- [x] **Im Schlaf** zeichnet die Szene drinnen weiter, von oben über dem Bett (vorher sprang das Bild in die Ansicht von draußen). Glitzi liegt daneben und schläft mit.
- [x] **Aufwachen:** in der Bettkammer, mit Blick hinaus zur Tür. 30 s lang fällt ein warmer Sonnenstrahl durch die Tür herein und vergeht langsam (über der Schulter eine weiche, schräge Fläche mit hellen Flecken am Boden, von oben Lichtinseln), Glitzi ist da. Nach einem Neustart bei Stufe 4 ebenso (seit P5 in der Bettkammer, bei Stufe 3 im Zeltbett).
- [x] **Spieluhr am Bett:** einmal nach dem Schlaflied fünf leise Töne der Pentatonik (Liste „Alle Töne drinnen“).

**Glitzi als Licht und Wegweiser** (Spieltest vom 24.12., Punkt 5, hier einzeln abgehakt):

- [x] **Flügelschlag wie draußen:** dieselben Bilder wie im Flug draußen (`FLAP`, das Paket der Wolkenwelt bringt sie als `flaps` mit, kein Import zwischen Paketen).
- [x] **Etwas größer:** 0,55 statt 0,34 im Test-Gang; draußen am Boden ist er 1. Größer verdeckt er über der Schulter den Gang vor Jonas.
- [x] **Ein eigener warmer Lichtschein**, und das Licht um die Figur kommt von ihm (von oben eine eigene Lichtinsel).
- [x] **Glitzi fliegt vor der Figur im Bild:** 1,6 Felder voraus in Blickrichtung, 1,45 hoch, vor einer Wand dicht vor ihr, nie in der Wand; er dreht mit ihr (über der Schulter; von oben steht er in 2D und 3D gleich an seinem Feld der Regeln, eine Regel für beide).
- [x] **Wegweiser:** „Er fliegt eine Abzweigung voraus und wartet“: Führt er (wie beim Hinführen draußen, höchstens zwei Rufe je Ding und Tag, Elternschalter „Hinweis-Rufe“), fliegt er drinnen bis zur nächsten Biegung, so weit Jonas ihn in gerader Linie sieht (höchstens 3 Felder wie draußen, Review: mit 6 war er von oben aus dem Bild), und wartet dort. Er ist dabei so groß und so hoch wie sonst; von oben steht er in 2D und 3D an seinem Feld der Regeln. Ziele sind die Wesen auf der Etage, auf der Jonas steht, je Art eines: in der Halle der Skarabäus, im Irrgarten Krug, Mumie und Skarabäus, in der Grabkammer Pharao, Mumie und Skarabäus. Gefunden ist eine Art, sobald eins antwortet.
- [x] **Nie das Fahrzeug drinnen:** Am Himmelbett legt er sich nicht mit Sattel hin (keine Fahrten drinnen), er wacht mit Jonas auf und folgt ihm.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Wohin Glitzi führt:** Die Konzeptseite sagt „Jeder Raum hat einen Ort, zu dem Glitzi hinführen kann“, aber nicht, welcher. Gewählt sind die Wesen, denn dort kann Jonas etwas tun (die Regel der Sehenswürdigkeiten), je Art eins, und nur auf der Etage, auf der er steht: Über Treppen führt keine Breitensuche, und Glitzi soll nie durch Mauern zeigen. Zur nächsten Treppe führt er nicht; das kann P11 mit den Sonnenstücken ergänzen.
- **„Eine Abzweigung voraus“:** Gänge sind 2 Felder breit, eine Abzweigung als Feld ist darum unscharf. Gewählt: so weit voraus, wie Jonas ihn in gerader Linie sieht, höchstens 3 Felder wie draußen (zuerst 6; von oben zeigt das Bild in 3D nach Norden nur gut 3 Felder vor der Figur); an jeder Biegung wartet er also.
- **Größe:** „etwas größer“ heißt größer als im Test-Gang (0,34), dort hatte Jonas ihn nicht erkannt; 0,55, nicht so groß wie draußen am Boden (1), sonst verdeckt er über der Schulter den Gang.
- **Blick beim Aufwachen:** zur Tür hinaus (`InsideWay.outward`), damit der Sonnenstrahl und der Weg nach draußen zu sehen sind („Ein Schritt nach draußen“). Draußen bleibt der Blick nach Süden.
- **Der Strahl am Morgen** nach jedem Aufwachen in der Bettkammer, auch nach einem Neustart, 30 s lang; danach ist es drinnen wie immer. Kein Dimmen zur Bettzeit (P8: die Nacht ändert drinnen nichts).
- **Der Knopf erscheint nur in der Blase** (12 s, alle 3 Minuten wieder), wie die Konzeptseite es sagt; dauerhaft sichtbar wäre er ein „Spiel beenden“-Knopf.
- **Budgets nach der Regel:** „Welt-Paket Pyramide“ gemessen 62,4 KB über 60,1 KB, jetzt gemessen + 10 % = 68,6 KB. Vorab gespeichert ohne Three.js 1 524,6 von 1 568,1 KiB (2,8 % Luft), jetzt 1 677,1 KiB. `max-lines` von larmic-mitwachsen.ts gemessen 1 259 über 1 255, jetzt 1 322.
- **Glitzi ohne Sattel drinnen:** Vorher legte er sich am Himmelbett als Fahrzeug aufs Kissen (die Regel jedes Betts draußen) und war dann drinnen nicht zu sehen. Jetzt gilt drinnen kein Kissen (`atBed`), draußen ändert sich nichts.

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
- `mitwachsen-inside.test.ts` (P4): die Prüfungen der Pläne an kleinen Plänen. Dazu gehören Zeichen und Höhe, Gangbreite, Schritte, Sackgassen samt der inneren und dem Fund am Ende, Höhen, Absatz, Treppen-Paare mit jedem Fehler einzeln sowie das Bauen mit Höhen.
- `worlds/pyramide/mitwachsen-pyramide.test.ts`: Plan der Halle (Größe, Ränder, Bett, Tür, Treppe, alles erreichbar, Gänge 2 breit, Bettkammer, Farben), die Etagen-Karten (P4: Größen, Zeichen, Lage, Treppen-Paare, je Etage erreichbar, Gangbreite, Rückweg, Sackgassen mit Fund am Ende, Höhen, Schleifen im Irrgarten, Felder mit Höhe), Lage der drei Etagen, die gebaute Welt in den Seeds 1, 2, 28 und 140. Im gebauten Irrgarten kommt man nach den Regeln des Spiels (`canStep`) überall hin, auch die Rampen hinauf. Die Gegend ist genau die freie Stelle, kein Feld außerhalb ändert sich, sie hat das Licht der Wüste, kein Weg führt zu Fuß hinein. Ohne Schalter, Paket oder Wüste wird nichts gebaut.
- `mitwachsen-pyramide-live.test.ts`: die Gegend (ohne Tor, ohne Platz, ohne Tiere, `gateOfRegion`, Reihenfolge), Neustart mit zu und offen Sandtor, die Abdrücke der Welt des Kindes ohne Schalter wie in `mitwachsen-sand-live.test.ts`, auch mit den Paketen von Wüste und Pyramide.
- `mitwachsen-inside-regeln.test.ts` (P5): Weg durch die Tür in der gebauten Welt, hinein und hinaus mit wartenden Tieren, Stufe 3 und Sturm halten die Tür zu, ohne Schalter nichts, Treppen hin und zurück und geradeaus bis in die Grabkammer, Raus aus allen Etagen und Zuständen, im Schlaf und draußen nichts, Drehen ohne Schritt, Neustart bei Stufe 4 und 3. `mitwachsen-inside.test.ts` (P5): Drehen, Abblenden, Weg durch die Tür an kleinen Plänen. Browser-Tests „Spiel: Raus-Knopf drinnen wirkt aus jeder Etage sofort, auch bei langsamen Bildern“ und „Spiel: Escape drinnen wie der Raus-Knopf, nicht bei offenem Menü, auch bei langsamen Bildern“ (seit P8 getrennt, zusammen lagen sie in der Pipeline bei 27 bis 32 s).
- `mitwachsen-dev.test.ts` (`&innen=1`), `mitwachsen-packs.test.ts` (kein Bedarf holt das Paket), Architektur-Regel `inside-is-for-packs`, Bundle-Zeile.
- P8: `mitwachsen-dark.test.ts` (das gemeinsame Dunkel), `worlds/hoehle/mitwachsen-mask-abdruck.test.ts` (Abdruck der Grotte vor und nach dem Umzug), `worlds/pyramide/mitwachsen-pyramide-oben.test.ts` (Haken, Felder und Muster von oben, einfache Wände, Dunkel und Lichtinseln, nachts gleich stark, Schalter, Etikett, Kamera von oben in 3D, „Kamera bewegen“ drinnen an und aus: Pfeile und Kamera ohne Sprung), `worlds/pyramide/mitwachsen-pyramide-wegweiser.test.ts` (Wegweiser im Plan, auf der Karte in vier Seeds, Teile, Platte im Boden, 2D und 3D gleich); Browser-Test „Spiel: Ansicht von oben drinnen …“ (2D und @3d, mit Raus-Knopf von oben und „Kamera bewegen“ mitten im Raum); Architektur-Regeln `dark-is-for-packs`, `switch-is-for-packs`.
- P9: `mitwachsen-inside-wesen.test.ts` (nie näher, nie dahinter, wartet, wenn Jonas nah ist, nie im Takt, Antwort einmal je Annäherung, Melden einmal je Besuch, Spielstand), `worlds/pyramide/mitwachsen-pyramide-wesen.test.ts` (Lage in vier Seeds, nie im Weg, Antworten, Krug nur als Antwort, Rieseln je Besuch, Skarabäen mit umherlaufendem Jonas, Raus mitten im Kichern, Formen und Farben, Töne), `worlds/pyramide/mitwachsen-pyramide-toene.test.ts` (Liste „Alle Töne drinnen“, zehn Minuten Stillstand).
- P6: `mitwachsen-inside-ansicht.test.ts` (Kamera an kleinen Plänen und an der gebauten Pyramide: an jeder Ecke und jedem Treppenabsatz in Blickrichtung, die Figur frei zu sehen, auch beim Drehen, überall in alle Richtungen; Drehen im Bild, Pfeile drinnen, Gitter, Teile ohne Decke, Laternen), `worlds/pyramide/mitwachsen-pyramide-ansicht.test.ts` (3D-Teil, Farben, Bett und Sarkophag), `gang/gang-camera.test.ts`; Browser-Test „Spiel: Ansicht drinnen über der Schulter, Pfeile drehen und gehen vor“ (@3d); Architektur-Regel `inside-view-lives-in-packs`.

## P11: Geheimgang, die Geschichte des Pharaos, Messung auf dem Gerät

Weiter hinter `PYRAMIDE_LIVE` (aus), `SAND_LIVE` (aus) und der Spielstufe 4; für Jonas ändert sich nichts, das Paket der Pyramide wird nie geholt. **Freigeschaltet wird nicht:** Das wartet auf die Messung auf dem Tablet und das „ja“ des Vaters. Ansehen: `?entwickler=sand&innen=1`, mit Glitzi `?entwickler=wolken,sand&innen=1&tor=1`. Regeln und Tests: Spec, Abschnitt „Geheimgänge und die Geschichte des Pharaos (#234 P11)“.

**Geheimgang** (Konzeptseite: „Eine Wand mit Käferbild gleitet zur Seite, wenn Jonas hineinläuft … Keiner führt tiefer hinein. Nötig ist keiner“; Skizze 5, Punkt 7):

- [x] **Wo:** im Irrgarten, vom blauen Flügel (Zeile 13 und 14, Spalte 9) durch das Mauerwerk in den Mittelgang (Spalte 16), den Jonas von der Treppe aus der Halle kennt. Drüben ist es gut zehn Schritte näher an der Treppe hinab Richtung Halle (Test über `stepsFrom`). Zu Fuß sind beide Seiten auch so verbunden.
- [x] **Käferwand:** eine helle Steinplatte mit einem gemalten blaugrünen Käfer, der eine Sonnenkugel hält, davor eine Platte im Boden mit demselben Käfer (von oben zu sehen, wie die Wegweiser aus P8). Läuft Jonas hinein, gleitet sie in 1,2 s zur Seite (leises Rauschen) und gibt eine warme, dunkle Öffnung frei. Sie bleibt offen (`packs.pyramide.geheim`).
- [x] **Hindurch:** Läuft er danach hinein, schlüpft er mit kurzem Abblenden wie auf einer Treppe hindurch (Pling) und steht im Mittelgang, den Blick hinab zur Treppe. Erst wenn die Wand ganz offen ist, geht es durch; ein gehaltener Pfeil öffnet also erst, dann sieht man das Gleiten.
- [x] **Keiner führt tiefer hinein:** Drüben hängt dasselbe Käferbild, es öffnet sich nie.
- [x] **Die Welt bleibt, wie sie ist:** Das Mauerwerk dazwischen bleibt Mauerwerk. Kein Feld ändert sich, und keine Wegsuche (Glitzi, Wesen) läuft hindurch.

**Die Geschichte des Pharaos** (Konzeptseite „Kurz für dich“):

- [x] **Sonnenkugel:** Läuft Jonas in einen Skarabäus (er zirpt), gibt der ihm eine Sonnenkugel, solange noch ein Spiegel dunkel ist und Jonas keine trägt (G5 C6). Er trägt sie links vor sich, wo in der Grotte die Kristall-Laterne hängt (`State.lamp`, Teile `SUNBALL_PARTS`), in 2D und 3D. Sie bleibt in der Pyramide; draußen und über Nacht ist sie wieder beim Skarabäus.
- [x] **Spiegel:** je Etage einer an der Wand am Ende eines langen Gangs, nah am Skarabäus der Etage (Halle: Westwand, der Strahl macht den Gang vor der Treppe in den Irrgarten hell; Irrgarten: unterer Gang unter dem blauen Flügel bis vor die Rampe; Grabkammer: oben links, der linke Weg hinab in die Vorkammer). Ohne Kugel glänzt er nur (E6). Mit Kugel leuchtet er auf (C5 E5 G5 A5), und ein warmes Lichtband liegt im Gang davor, mit Lichtinseln im Dunkel. Das ist ein Sonnenstück; der Gang bleibt hell.
- [x] **Glitzi zeigt den Weg zum Spiegel**, solange Jonas eine Kugel trägt (Sehenswürdigkeit `innen:spiegel`, nur auf seiner Etage, die Regeln des Hinführens).
- [x] **Die Sonne:** Sind alle drei Spiegel hell und läuft Jonas in den müden Pharao (er gähnt wie in P9), leuchtet die Sonnenscheibe auf seinem Sarkophag wieder (C5 E5 G5 C6 E6). Er lächelt und schläft ein.
- [x] **Lichtschacht:** Neben dem Sarkophag liegt dann ein heller Fleck, darin steigen Lichtkörnchen auf. Tritt Jonas hinein, geht es hinaus vor die Tür: langes, warmes Abblenden (1,4 s), dann steht er im Tageslicht, wie mit dem Raus-Knopf. Die Sonne bleibt an.
- [ ] **Flug mit Glitzi (vereinfacht, offen für den Vater):** Die Konzeptseite will „Glitzi trägt Jonas in einem kurzen, sanften Flug zur Tür, von oben gezeigt“. Gebaut ist nur das lange, warme Abblenden, ohne Flug und ohne dass Glitzi ihn trägt. Ob ein kurzer Moment von oben (Glitzi hebt Jonas im Schacht an, dann Abblenden) dazukommt, entscheidet der Vater.
- [x] **Nichts geht verloren:** Helle Spiegel, die Sonne und offene Geheimgänge stehen im Spielstand des Pakets (`packs.pyramide.sonne`, `packs.pyramide.geheim`). Raus wirkt aus jedem dieser Zustände.

**Messung auf dem Gerät:**

- [x] **Anleitung für den Vater:** [pyramide-messen.md](pyramide-messen.md). Test-Gang wie in P0 und dazu die echte Pyramide mit `?entwickler=sand&innen=1&messen=1`.
- [x] **Leiste „Messen“** (`gang/mitwachsen-gang-messen.ts`, nur mit Entwickler-Schalter und `&messen=1`, nachgeladen, nie vorab gespeichert): misst 15 s an der Stelle, an der Jonas gerade spielt (Bilder je Sekunde, Bildzeit, Verzögerung der Eingabe mit `GangMeter` aus dem Test-Gang), dazu jedes Tippen auf den Raus-Knopf, bis Jonas draußen steht und das warme Abblenden (450 ms) vorbei ist. Ansicht und Wände benennt sie nach den Elternschaltern, wie das Spiel sie liest, auch wenn das Menü nicht offen war. „Ergebnis kopieren“ legt alles als Text in die Zwischenablage.
- [x] **Messung im Container:** `node scripts/measure-inside.ts` (seit #255 X1b für jeden Ort, `ORT=pyramide` oder `ORT=garten`) nach dem Build (Halle, Irrgarten, Grabkammer, je im Stand und im Gehen; `WALLS=einfach`, `CALM=1`, `TWO_D=1`, `STORY=1`). Zahlen siehe unten.
- [ ] **Messung auf Jonas' Tablet:** macht der Vater (Anleitung unten im Abschnitt „P11: Freischalten“).
- [x] **Freischalten** (`PYRAMIDE_LIVE` an, das Paket bei Stufe 4 holen): am 26.12.2026, Abschnitt „P11: Freischalten“.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Ein Geheimgang, nicht mehrere:** Die Skizze des Irrgartens zeigt einen (Punkt 7). In der Grabkammer führen schon drei Wege hinab, ein Geheimgang spart dort kaum einen Schritt. Mehr Geheimgänge brauchen nur eine Zeile in `GEHEIMGAENGE`. Verallgemeinert für alle Geheimorte wird die Geheimwand mit #255 (K1).
- **Hindurchschlüpfen statt eines echten Gangs im Mauerwerk:** Ein Gang, der erst nach dem Öffnen begehbar wird, hätte die Welt im Spiel umbauen müssen. Glitzi und die Wesen hätten dann durch eine geschlossene Wand führen können. Das kurze Abblenden ist dasselbe wie auf der Treppe, die Konzeptseite will Treppen ohnehin als kurzes Abblenden.
- **Ein Spiegel je Etage, und jede Kugel passt in jeden Spiegel:** „Drei Sonnenstücke auf drei Etagen“. Die Kugel geht mit über die Treppe, so verliert Jonas nichts, wenn er die Etage wechselt.
- **Der Strahl als Lichtband am Boden:** Ein Strahl in Brusthöhe quer durch den Gang sähe über der Schulter aus wie eine Schranke. Das Band am Boden mit Lichtinseln zeigt „der Gang ist hell“, ohne im Weg zu sein. Nach dem Review in warmem Sand etwas dunkler (es wirkte über der Schulter grell) und je Reihe ein Körper: Als ein langer Körper lag es in 2D halb durchsichtig über der Figur.
- **Die Sonne auch an der Vorderseite des Sarkophags (Review):** Über der Schulter liegt der Deckel vor dem Pharao über dem Bild, die Scheibe darin war nicht zu sehen. Dieselbe Sonne steht darum noch einmal aufrecht oben an der Vorderseite, über dem Kopf des Pharaos; aus matt, an warm mit Strahlen.
- **Budget nach der Regel:** „Welt-Paket Pyramide“ gemessen 74,2 KB (76 014 Bytes, mit Geheimgang und Geschichte) über der Grenze 68,6 KB; jetzt gemessen + 10 % = 81,7 KB. Neue Zeile „Messung auf dem Gerät“ (Leiste und geteilte Messung) gemessen 4,6 KB, Grenze 5,1 KB.
- **Die Sonnenkugel leuchtet in der Hand:** Über der Schulter lag sie im Schatten der Figur und sah braun aus. Darum zeichnet die Szene drinnen das Licht in der Hand ohne Schatten (`figureModel(…, light)`), ebenso was selbst leuchtet (`RideBody.shine`: helle Spiegel, Lichtband, Sonne, Schacht).
- **Der Flug am Schluss als langes, warmes Abblenden (vereinfacht, oben nicht abgehakt):** Die Konzeptseite will ihn „von oben gezeigt, nie in Ich-Sicht“. Ein eigener Flug über die Etagen wäre eine Fahrt mit eigener Kamera. Das lange Abblenden mit dem Ton „raus ins Licht“ hält es ruhig. Glitzi steht danach wie immer neben Jonas. Offener Punkt für den Vater.
- **Wann die Sonne leuchtet:** wenn Jonas mit allen drei Sonnenstücken in den Pharao läuft. So bestimmt er auch diese Begegnung selbst, wie bei allen Wesen.

### Messung im Container (P11)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`. Die echten Zahlen kommen vom Tablet.

Bilder je Sekunde, je 10 s im Stand und im Gehen; `STORY=1` (alles der Geschichte im Bild: Lichtbänder, Sonne, Schacht) misst gleich wie ohne.

| Ansicht | Wände | Halle Stand / Gehen | Irrgarten Stand / Gehen | Grabkammer Stand / Gehen |
| --- | --- | ---: | ---: | ---: |
| 3D über der Schulter | fein | 16,7 / 10,0 | 5,6 / 7,6 | 9,2 / 10,5 |
| 3D über der Schulter | einfach | 39,0 / 22,7 | 14,8 / 18,4 | 25,2 / 28,2 |
| 3D über der Schulter, Geschichte geschafft | fein | 16,7 / 10,0 | 5,6 / 7,4 | 9,1 / 10,7 |
| 2D von oben | fein | 59,8 / 59,9 (1,1 ms je Bild) | 59,8 / 59,9 (1,2 ms) | 59,9 / 60,0 (1,6 ms) |

Im Container kosten die feinen Wände (mit den Platten am Boden) in 3D etwa die Hälfte bis zwei Drittel der Bildrate, wie in P7; „Feine Wände drinnen: aus“ ist der Rückfall. Software-WebGL auf 2 Kernen sagt über das Tablet wenig: Entschieden wird nach der Messung auf dem Gerät.

## P11: Freischalten (26.12.2026)

**Entschieden am 26.12.2026, der Vater:** „Kannst du die Pyramide schon freischalten?“ Die Messung auf dem Tablet bleibt bei ihm. Das geht, weil die Tür erst mit Stufe 4 aufgeht, die nur die Eltern von Hand stellen (Sperre aus Halten, Rechnen, Bestätigen). Mit Stufe 3 ändert sich für Jonas drinnen nichts. Regeln und Tests: Spec, Abschnitt „Freischalten der Pyramide (#234 P11)“.

- [x] **Schalter an:** `PYRAMIDE_LIVE` in `src/data/games/mitwachsen-live.ts`. Alle anderen Schalter bleiben, wie sie sind: `WASSER_LIVE`, `GARTEN_LIVE` bis `BIBERBAU_LIVE` und `WEGWEISER_LIVE` aus.
- [x] **Das Paket bei Stufe 4 holen:** neuer Auslöser `insideWanted` (mitwachsen-pack.ts, neutral für jeden Ort aus `STAGE_PLACES`): Ort freigeschaltet, Stufe reicht, Tor seiner Welt offen. Für die Pyramide: Stufe 4 und Sandtor offen. Beim Öffnen einer Welt bekommt der Start die Stufe aus dem Spielstand, damit ein Neustart in der Bettkammer auf das Paket wartet. Mit Stufe 3 nie.
- [x] **Einbau im Spiel:** `World.attach` baut jetzt auch ein Paket mit `inside` ein (bisher nur Pakete mit eigener Welt oder etwas zu legen). Ohne das kam die Gegend nach dem Hochstellen erst nach dem Neuladen; im Browser gesehen, Test „kommt das Paket erst im Spiel …“.
- [x] **Stufe 3 bleibt, wie sie war:** kein Paket, kein Bau, dieselben Abdrücke; die Tür schläft (Sonne mit geschlossenen Augen, schläfriges Summen, kein Rot, kein Schloss, kein Wach-Stern), beim Einschlafen wacht keine Tür, kein Morgen-Ruf.
- [x] **Stufe 4:** Das Paket kommt mit offenem Sandtor im nächsten Takt, die Gegend wird in der freien Stelle gebaut. Die Tür wacht erst beim nächsten Einschlafen, wenn alle sechs Feuerschalen brennen, als erste Tür der Kette (#255 K2), mit weißem Wach-Stern. Am Morgen bringt Glitzi Jonas einmal vor die Tür. Danach wacht keine weitere Tür: Die anderen Orte sind aus.
- [x] **Tests mit Absicht geändert:** Die Prüfungen „Schalter aus“ halten den Schalter jetzt mit `withoutInside('pyramide', …)` zurück (neu in mitwachsen-live.ts, nur für Tests, wie `withoutLive`). Neu gesetzt sind die Abdrücke der ganzen Welt **mit** dem Paket der Pyramide (Seeds 7, 861, 367 in `mitwachsen-pyramide-live.test.ts` und `mitwachsen-garten-live.test.ts`); die Abdrücke ohne ihr Paket, also Jonas' Welt mit Stufe 3, bleiben dieselben. Im Menü für Eltern heißt der Schalter seitdem „Dunkle Orte hell“ statt „Höhle dunkel“ (dieselbe Einstellung), „Feine Wände drinnen“ steht immer da, und die Pyramide steht ohne „(noch im Bau)“ (Browser-Tests angepasst).
- [x] **Grenzen:** keine angehoben. Vorab gespeichert ohne Three.js 1 625,6 KiB von 1 677,1 KiB (3,1 % Luft; die Regel hebt erst unter 3 % an). „Welt-Paket Pyramide“ 79,6 KB von 81,7 KB, unverändert durch das Freischalten.

**Wo der Plan offen war, nächstliegend gewählt:**

- **Wann das Paket kommt:** schon mit Stufe 4 und offenem Sandtor, nicht erst mit wacher Tür. So ist es da, bevor die Tür über Schlaf aufwacht, und ein Neustart in der Bettkammer wartet beim Öffnen darauf (`PACK_WAIT_MS`). Mit Stufe 3 kommt es nie, wie es der Plan von P5 sagt („dass es das Spiel bei Stufe 4 und offenem Sandtor selbst holt, gehört zum Freischalten“).
- **Die Wegweiser bleiben aus.** Weder #234 noch #255 sagen, dass sie mit der Pyramide kommen; geheimorte.md sagt ausdrücklich, dass das Anschalten der Pyramide die Lichtung erst ändert, wenn der Vater die Wegweiser dazu anschaltet.

**Für den Vater: messen und Stufe 4 stellen**

1. **Messen auf dem Tablet** nach [pyramide-messen.md](pyramide-messen.md): im Browser `https://weltenbummler.mitwachsen-spiele.de/?entwickler=sand&innen=1&messen=1` öffnen, an jeder Etage „Messen (15 s)“ tippen, dreimal den goldenen Raus-Knopf, „Ergebnis kopieren“ und an #234 schicken. Mit Entwickler-Schaltern speichert das Spiel nichts; danach das Spiel einmal ohne Schalter neu öffnen.
2. **Stufe 4 stellen:** Zahnrad (Menü für Eltern), Abschnitt „Spielstufe für diese Welt“, Feld „ab 4“ tippen. Dann den Knopf „Halten“ 3 Sekunden gedrückt halten, bis der Ring voll ist, die kleine Rechenaufgabe lösen und „Einstellen“ tippen. Die Stufe gilt nur für diese Welt.
3. **Die Tür wacht erst über Schlaf:** Brennen alle sechs Feuerschalen vor der Pyramide, wacht die Tür beim nächsten Einschlafen in irgendeinem Bett auf. Am Morgen bringt Glitzi Jonas vor die Tür; der weiße Stern im Eingang zeigt, dass sie wach ist.
4. **Zurück:** „ab 3“ tippen geht ohne Sperre, die Tür schläft sofort wieder. Was Jonas drinnen geschafft hat, bleibt.

## Nächste Schritte

- **Messung auf Jonas' Tablet** nach [pyramide-messen.md](pyramide-messen.md); zeigt sich dort etwas (Bildrate, Wohlbefinden, Raus-Zeit), meldet es der Vater, und wir bessern nach.
- **Flug mit Glitzi am Schluss:** bisher nur ein langes, warmes Abblenden; ob ein kurzer Moment von oben dazukommt, entscheidet der Vater.

## Die Tür draußen (#217 Aufgabe 11, 24.12.2026)

Die Tür, durch die P5 hinein und hinaus führt, gehört der Wüste (Plan [wuestenwelt.md](wuestenwelt.md), Abschnitt „Aufgabe 11“). Was P5 dort vorfindet:

- **Wann die Tür wach ist:** Stufe 4, `PYRAMIDE_LIVE` und `SAND_LIVE`, über Schlaf (P2) und seit Aufgabe 11 erst, wenn draußen alle sechs Feuerschalen brennen (`StagePlace.ready` = `packs.sand.fackeln` mit den Nummern 0 bis 5, neutral geprüft von `placeReady` in `mitwachsen-stage-door.ts`, auch für #235; andere Einträge zählen nicht, so sagt `placeReady` dasselbe wie `stormGone`). **Einziges Tor für P5 ist `doorStage`** im Wüsten-Paket (`sturm`, `schlaeft` oder `wach`): P5 fragt nur `doorStage(packs, age) === 'wach'`, nie `doorAwake` oder `placeReady` allein und nie die Zahl `n` des Ereignisses `tuer`.
- **Wo:** die zwei Felder der Tür (Fußfelder der Pyramide mit `DOOR_NOTE`) hinter der Türnische; davor die Nische, 2 breit und 2 tief. `InsideSlot.door` ist ihr vorderes Feld: Dort steht das Kind nach „raus“.
- **Was sie heute tut:** Im Sturm erreicht man sie nicht (der Wind schiebt aus der Nische zurück). Schlafend summt sie tief (Aufgabe 5). Wach ist sie hell (Sonne mit offenen Augen, Skarabäus in Aktionsgold, C4 und E4, einmal je Annäherung: Wer dagegen drückt, hört es nur beim ersten Mal, bis er `DOOR_QUIET` Takte nicht mehr gedrückt hat; danach antwortet sie still mit `n` 0); an dieser Stelle (`pyramide` in `SOLID` in `worlds/sand/mitwachsen-sand-orte.ts`) hängt P5 das Tür-Ereignis an. Dafür liest die Regel die Stufe aus dem Zustand (`Ruled.age`).

