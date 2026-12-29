# Die Wüstenwelt „Sandwelt“: Plan

Im Repo seit Aufgabe 0 (Tracking #217). **Status: für Jonas freigeschaltet, live seit 25.12.2026 (`SAND_LIVE` an, Aufgabe 14; vom Vater am 24.12.2026 nach den Pflichtpunkten aus dem Review entschieden). Aufgaben 0 bis 14 gebaut (0, 1, 2, 2b, 3, 4, 5, 6, 7, 8, 9, 9b, 10, 11, 11b, 11c, 11d, 11e, 12, 13, 14: Schalter, Raum und Messung; gemeinsame Module; Grundriss; Rand Sandberge, nachgebessert „heller und runder“; Zuhause in der Oase; die acht Tierarten; Orte, die antworten; Dünenrutsche; die Fahrart „Schleife mit Halten“; Dattelbahn; Sandsegler, Aussehen nachgebessert; Öffnen mit Erdmännchen, Sandsegler und Wasser für das Kamel; Pyramide außen mit Feuerschalen, Sturmglocke und schlafender Tür; Buddelstellen mit Funden fürs Album; Pyramidenplatte und prächtiger Eingang mit den drei Pharaonenkatzen; Feinschliff; sanfter Sandwind, Abendrot, Sternenhimmel und Gute Nacht im Zelt; Doku mit allen Tönen; Messung und Freischalten). Offen sind die Bildrate auf Jonas' Gerät und der Spieltest mit ihm (unten, „Aufgabe 14“). Nach dem Freischalten nachgeholt: Review D (Echsen im Sand, durchscheinende Dächer der Dattelbahn, kräftiges Segel, Aussteigen neben dem Segler; unten).** Die siebte Welt, vor der Wasserwelt. Entwurf mit Voxel-Skizzen im Hub-Artefakt „larmic.de und Mitwachsen“, Seite „Wüstenwelt öffnen: Oase, Sandberge und Pyramide“ (`wuestenwelt.html`). Am 20.12.2026 entschieden: Alle offenen Fragen gelten nach Empfehlung. Was im Inneren der Pyramide passiert (Stufe 2), wird später geklärt und gehört nicht in #217. Im Code heißt die Gegend `sand`, im Spiel „Sandwelt“, wie Tor und Tor-Geschichte schon heißen.

## Kurz gesagt

Eine kleine Oase mit dem Zeltbett liegt im Süden, ringsum stehen hohe, runde Sandberge, und gegenüber vom Eingang ragt im Norden eine große Pyramide auf, eingehüllt in eine drehende Sturmglocke. Hat das Kind jede Wald-Art getroffen und schläft in irgendeinem Bett, liegt nachts eine Sandrose auf der Bettdecke. Am Morgen graben drei Erdmännchen neben genau diesem Bett den **Sandsegler** aus; er bringt das Kind ohne Umsteigen bis kurz vor den Sandsteinbogen, wo das Kamel aus der Tor-Geschichte an einer trockenen Mulde wartet. Das Kind gießt mit der Kanne Wasser hinein, der Bogen geht auf, und das Kamel folgt zur Oase. Brennen die sechs Feuerschalen an der Pyramide (Glitzi pustet sie an), zieht der Sturm für immer ab, und eine schlafende Tür mit atmendem Skarabäus liegt frei. Hinter ihr liegt später eine eigene, noch größere Welt (Stufe 2, durch einen Port).

## Entscheidungen (20.12.2026, alle nach Empfehlung, aus #217)

- **Reihenfolge:** Die Wüste kommt vor dem Wasser. Der Otter kommt gleich nach der Wüste. Das Innere der Pyramide wartet, bis es geklärt ist.
- **Name im Spiel:** „Sandwelt“, so wie Tor und Tor-Geschichte schon heißen. Im Code bleibt es `sand`.
- **Auslöser:** jede Wald-Art **getroffen**, dann Schlaf in irgendeinem Bett, nie direkt beim letzten Tier. Nachtzeichen ist eine **Sandrose** auf der Bettdecke.
- **Bote:** eine **Erdmännchen-Familie aus drei Tieren**. Am Morgen graben sie neben genau diesem Bett den Sandsegler aus und pfeifen nur, wenn das Kind sie sieht. Läuft es vorher zum Tor, zeigt die Torplatte den Umriss der ersten fehlenden Wald-Art. Kein Zähler, kein Rot.
- **Fahrzeug:** **Sandsegler**, ein Holzwagen mit Ballonrädern und gestreiftem Segel. Glitzi sitzt fest und sichtbar im Ausguck-Korb am Mast. Er pendelt zwischen Lichtung und Oase und fährt ohne Umsteigen bis kurz vor den Sandsteinbogen. Sonderfall Wolkenbett: Glitzi fliegt das Kind zum Fuß der Regenbogentreppe, dort wartet der Segler (wie beim Traktor).
- **Ritual am Tor:** Das Kamel aus der Tor-Geschichte wartet an einer trockenen Mulde. Das Kind gießt mit der Kanne Wasser hinein, der Bogen geht auf, und das Kamel folgt zur Oase.
- **Zuhause:** eine kleine Oase mit Zeltbett, Brunnen, Trögen, Datteln und Kaktusfeigen, höchstens 20 Schritte hinter dem Gang, wo die Wüste gerade und nah hinter ihrem Gang liegt; daneben und in den 13 Seeds `LONG_STRAIGHT` ist der längere Weg angenommen (Entscheidungen zu Aufgabe 0 und 2, unten).
- **Rand:** **hohe, runde Sandberge** statt Sturmwand, im Norden bis 6 Blöcke, im Süden 3 bis 4. Von den Gipfeln weht höchstens eine kleine Sandfahne. Beim Dagegenlaufen rieselt Sand. Sandsturm als Wetter gibt es nicht.
- **Tiere:** 8 Arten zu je 4: Kamel, Fennek, Springmaus, Strauß, Sandflughuhn, Oryx, Klippschliefer, Chamäleon, je mit Lieblingsort. Der Fennek bleibt, obwohl er der dritte Fuchs ist.
- **Dünenrutsche** mit Palmblatt-Schale, ohne Mittellinie. Rundfahrt **Dattelbahn mit drei Halten** (Oase, Rutsche, Pyramiden-Vorplatz), dafür eine neue Fahrart „Schleife mit Halten“. Man steigt an jedem Halt ein und per Tippen aus.
- **Pyramide Stufe 1** (gehört zur Wüste): groß, das Wahrzeichen der Welt, etwa 24 × 24 Felder und 11 bis 12 Blöcke hoch. Sie steht gegenüber dem Tor im Norden, halb in den Sandbergen, und ist von der Oase aus zu sehen. Eingehüllt in eine drehende **Sturmglocke**, die klar als Sturm zu erkennen ist. **Sechs Feuerschalen mit echtem Feuer**, zwei große an der Tür und vier kleinere am Weg. Das Kind geht hin, Glitzi pustet sie an, sie brennen für immer. Danach zieht der Sturm einmal für immer ab, und eine schlafende Tür mit atmendem Skarabäus liegt frei. Betreten kann man die Pyramide noch nicht.
- **Feuer** wie in der Lava-Welt: nur in Schalen, diese Felder sind nicht begehbar, nichts tut weh, kein Rauch, still bei reduzierter Bewegung.
- **Gold** steht nur für Aktion (Trittplatten, Tür). Schmuck ist Vanille, Hellgelb oder Bernstein.
- **Alles ab dem ersten Besuch.** Fahrten geschmeidig wie Zug, Schlitten und Traktor, ohne feste Dauer, mit Bogen-Guard. Der Klang ist ruhig, nichts wiederholt sich im Takt.
- **Wüstenregen** mit Kakteenblüte erst nach dem Freischalten, als seltene Zugabe (eigenes Issue später).
- **Inneres der Pyramide (Stufe 2, später):** eine eigene Welt hinter einem Port an der Pyramidentür, an einer freien Stelle im Raum der Sand-Gegend, wie die Portal-Plattformen (ein harter Schnitt, in beide Richtungen). Ausblick: drei Etagen als eigene Karten (Eingangshalle, Irrgarten, Grabkammer), zusammen etwa 2 700 bis 3 000 begehbare Felder. Eigenes Tracking-Issue, eigener Schalter. Aufgabe 0 hält nur den Platz frei. Das Tracking-Issue ist #234 „Pyramide innen“ (entschieden am 23.12.2026: zuerst über die Schulter, eine Engine, Spielstufe ab 4). Als Erstes gibt es dort einen Test-Gang zum Messen auf Jonas' Tablet, `?entwickler=pyramide` (P0, Spec: Abschnitt „Test-Gang der Pyramide (#234 P0)“); er berührt die Wüste nicht. Seit P3 (24.12.2026, Plan [pyramide-innen.md](pyramide-innen.md)) ist das Innere eine eigene Gegend `pyramide` in dieser freien Stelle (`Region.within`): Die Wüste meldet die Stelle (`Kessel.inside`), gebaut wird nur mit `PYRAMIDE_LIVE` und dem Paket der Pyramide. Ohne beide bleibt die Stelle Feld für Feld, wie sie ist, und das Wüsten-Paket enthält keine Etagen.

### Entscheidungen zu Aufgabe 0 (Vater, 20.12.2026, Kommentar in #217)

1. **Die Wüste wird nicht kleiner.** Wie beim Wald gilt „Bett höchstens 20 Schritte hinter dem Gang“ nur, wo die Wüste gerade hinter ihrem Gang liegt; daneben ist der längere Weg angenommen, der Sandsegler fährt das Kind (Aufgaben 9 und 10). Aufgabe 2 misst den Weg vom Gang zum Zeltbett und prüft die Regel nur für die Lage gerade hinter dem Gang.
2. **Die Grotte darf in den Seeds 367 und 640 so weit rücken** (Weg vom Gang zum Höhlenbett dort über 650 Schritte).
3. **Die freie Stelle für das Innere der Pyramide bleibt**, Platz in voller Größe 51 × 95.

### Entscheidung zu Aufgabe 2 (Vater, 21.12.2026: „so lassen“)

4. **Die 13 Seeds gerade hinter dem Gang mit mehr als 20 Schritten bleiben so** (`LONG_STRAIGHT` in `worlds/sand/mitwachsen-sand-weg.test.ts`, 23 bis 81 Schritte): Die Regel „Bett höchstens 20 Schritte hinter dem Gang“ gilt nur, wo die Wüste gerade und nah hinter ihrem Gang liegt; daneben und in diesen 13 Seeds ist der längere Weg angenommen, der Sandsegler fährt das Kind (Aufgaben 9 und 10).

### Feste Regeln für jede Aufgabe

- Für das Kind ändert sich nichts, solange `SAND_LIVE` aus ist (Abdruck-Test `mitwachsen-sand-live.test.ts`). Freigeschaltet wird zuletzt (Aufgabe 14, seit 25.12.2026 an).
- Ruhiger Klang, eigene Grafik (Blöcke 8 × 8, Dinge fein), 2D und 3D, keine Abgrenzungsfehler zu Minecraft (glatte Stufenpyramide ohne Türme, Streifen und Terrakotta).
- Spielstände dürfen verloren gehen; Welten, die das Kind kennt, sollen nicht ohne Grund springen.
- Je Aufgabe ein Branch `feat/217-sand-<n>` und ein PR „Teil von #217“; Gate ist die Pipeline auf GitHub, lokal nur die schnellen Prüfungen. Höchstens zwei Bau-Agenten gleichzeitig: 4 und 6 sowie 5 und 7 dürfen paarweise parallel laufen, der Rest nacheinander.

## Aufgaben

| Nr. | Aufgabe | Inhalt | Prüfung |
| --- | --- | --- | --- |
| 0 | Schalter, Raum und Messung (**gebaut**, unten) | `SAND_LIVE` (aus), `?entwickler=sand`; Gegend `sand` in `REGION_IDS` vor `hoehle`; `room` nach Norden größer für die Pyramide, dazu eine freie Stelle für das spätere Innere; Seed-Verschiebung über 900 Seeds; Paketzeile; Bildraten-Probe von Sandfahnen und Sturmglocke | Abdruck-Test `mitwachsen-sand-live.test.ts`, Messbericht, Bildrate |
| 1 | Gemeinsame Module (**gebaut**, unten) | `seatAt`, `BEDS` und Wolkenbett-Sonderfall aus dem Wald-Paket nach `mitwachsen-bay.ts` / `way-out.ts`; geerbte offene Punkte der Fahrten (`docs/todo.md`) | Wald-Tests unverändert grün, `npm run arch` |
| 2 | Grundriss `sandPlan` (**gebaut**, unten) | Oase, Ringweg, Dünen und Orte; Pyramiden-Fußfelder nicht begehbar, Türnische frei; Lage in den Seeds ohne Platz (140, 320, 628) | weitester Weg ≤ 80, Weg vom Gang zum Zeltbett gemessen über 900 Seeds (Regel ≤ 20 nur, wo die Wüste gerade hinter dem Gang liegt, Entscheidung zu Aufgabe 0), Oase bis Pyramide 40 bis 50; **Pflicht:** der Test „Fälle ohne Platz“ in `mitwachsen-sand-live.test.ts` wird von `it.fails` zu `it` (keine frühere Welt im Land der Wüste); die freie Stelle für das Innere bleibt auch mit dem Paket der Wüste frei (Test) |
| 2b | Rand Sandberge (**gebaut**, nachgebessert „heller und runder“, unten) | `EdgeKind 'duene'`, Rand-Antwort Sandrinnsal | Regel `WALLED`, Figur vorn nie verdeckt, Kontrast 3:1, Bildrate |
| 3 | Zuhause (**gebaut**, unten) | Zeltbett, Tröge, Brunnen, Datteln, Kaktusfeigen | Pflege-Tests wie im Wald |
| 4 | Tiere (**gebaut**, unten) | 8 Arten zu je 4 (`SAND_BEINGS`, `SpeciesId`), Lieblingsorte, ein Ton je Treffen | Dopplung, Töne |
| 5 | Orte, die antworten (**gebaut**, unten) | mit Rufen der Sehenswürdigkeiten | kein stummer Platz |
| 6 | Dünenrutsche (**gebaut**, unten) | Palmblatt-Schale | Bogen-Guard |
| 7 | Neue Fahrart „Schleife mit Halten“ (**gebaut**, unten) | Spec und Browser-Test | |
| 8 | Dattelbahn (**gebaut**, unten) | Bankwagen, drei Halte, Aussteigen | `measure-ride`, Bogen-Guard, Glitzi-Platz |
| 9 | Sandsegler (**gebaut**, unten) | Pendel Lichtung ↔ Oase, Portalstein, Glitzi im Ausguck-Korb | Wegsuche von jedem Bett (mit den geerbten Seeds 3714646503, 233, 37, 48), Bogen-Guard |
| 9b | Sandsegler: Aussehen (**gebaut**, unten) | ein geschlossenes Segeltuch, Glitzi im Korb hoch oben am Mast | Segel zur Kamera quer im Bild, Bildrate vorher/nachher |
| 10 | Öffnen (**gebaut**, unten) | `GATES.sand` mit Schlüssel `erdmaennchen` nach `wald`, `sandWanted` auch in `mitwachsen-pack.ts`; Boten-Spielstand, `OPENING` in allen Einträgen (seit Aufgabe 0 da); Sandrose, Erdmännchen, Kamel am Bogen, Ritual mit Kanne; Geschichte `sand-offen`; Sonderfälle Wolken- und Höhlenbett; Platzhalter-Träger Hase durch die Erdmännchen ersetzen | Browser-Test je Bett-Art; am Wolkenbett misst der Test (oder der Guard) Glitzis Übergang vom Aufstieg in den Flug von `footRoute` |
| 11 | Pyramide außen (Stufe 1) (**gebaut**, unten) | großes Modell als Wahrzeichen, an der Nordseite durchscheinend über der Figur (2D und 3D); Sturmglocke als ein Objekt (ersetzt die Probe aus Aufgabe 0); Feuer-Bausteine aus dem Lava-Paket in den Kern, ohne die Lava-Welt zu verändern; 6 Feuerschalen, „Glitzi pustet“, Abzug des Sturms, schlafende Tür | Spielstand-Test |
| 11b | Buddelstellen (**gebaut**, unten; Wunsch von Jonas, entschieden am 24.12.2026) | 5–7 feste Stellen mit weichem, gewelltem Sand, Figur buddelt mit den Händen, ein Fund je Stelle ins Album, der Wind weht das Loch zu, am nächsten Spieltag wieder; ein sanfter Ton je Fund; Glitzi zeigt die Stellen | Spielstand-Test, Plan-Tests (Erreichbarkeit, Abstand), Abdruck ohne Schalter |
| 11c | Pyramidenplatte und Eingang (**gebaut**, unten; Wunsch des Vaters, entschieden am 24.12.2026) | goldene Platte mitten auf dem Vorplatz, die Kamera dreht in 3D zum Eingang (Drehung der Torplatten), in 2D die Postkarte; breite Treppe, Vorhalle mit zwei Säulen, geflügelte Sonnenscheibe, Bildstreifen mit eigenen Hieroglyphen, Gold nur an der Tür; Bastet, Sekhmet und Mafdet als freundliche Statuen, drehen die Köpfe her und blinzeln, glühen mit allen Feuerschalen, eine gähnt | Bilder aus allen Lagen, Drehung je Lage, Spielstand-Test, Bildrate, Abdruck ohne Schalter |
| 11d | Feinschliff des Aussehens (**gebaut**, unten; Wunsch des Vaters nach den Bildern von 11b und 11c, 24.12.2026) | geflügelte Sonnenscheibe rund mit weit gespreizten Flügeln, Sekhmet größer mit Löwengesicht und Mähne, Katzen heller auf dunklerem Sockel, Feuerschalen als Schalen mit echten Flammen, Buddelstellen rund und größer | Bilder 2D und 3D, Bildrate vorher und nachher |
| 11e | Sonnenscheibe und Flammen nachziehen (**gebaut**, unten; Wunsch des Vaters nach den Bildern von 11d, 24.12.2026) | Flügel lang, in drei Reihen und deutlich heller als der Sturz, Scheibe größer; Flammen als echte Zungen (Tropfen, Spitze flackert) aus dem Kern | Bilder 2D und 3D aus allen vier Lagen, Bildrate vorher und nachher, Tests Flügel/Flamme |
| 12 | Wetter „sanfter Sandwind“ (stumm), Abend, Sternenhimmel, Gute Nacht (**gebaut**, unten) | eigene Wetterreihe `sand` im Kern (Sonne, stummer Sandwind, kein Schutzsuchen), Körner und Schleier nie über Figur, Wegen oder Eingang; Abendrot, leuchtendes Zelt; mehr Sterne und eine Sternschnuppe; Windhauch zur guten Nacht, der Fennek rollt sich ein | 10 Minuten Stille, Wetter-Test ohne Schutzsuchen, Bildrate vorher und nachher, Bilder 2D und 3D |
| 13 | Doku und Spec (**gebaut**, unten) | echtes Feuer in Fackelschalen der Wüste, Rand Sandberge, Gold nur als Aktion; Töne-Liste, Töne-Test; Reihenfolge Wüste, Otter, Pyramide innen in `docs/games/` und `docs/todo.md`; dieser Plan | Töne-Test, 10 Minuten Stille |
| 14 | Messung und Freischalten (**gebaut**, unten; live seit 25.12.2026) | Precache-Grenze nach der Regel anheben, `SAND_LIVE = true` | Jonas kann spielen |

## Aufgabe 0: Schalter, Raum und Messung (#217, 20.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` ist aus, das Sandtor geht nie auf, und die Welt des Kindes ist Feld für Feld dieselbe wie auf `main` (Abdruck-Test).

### Schalter und Gegend

- `src/data/games/mitwachsen-live.ts`: `LIVE_IDS` = `wolken`, `lava`, `wald`, `sand`; `SAND_LIVE` ist aus (bis Aufgabe 14). `liveOn('sand')`, `tryLive('sand')` wie bei den anderen Welten.
- Entwickler-Schalter `?entwickler=sand`: schaltet `SAND_LIVE` nur für diese Seite an (`livesIn`), holt das Paket der Wüste (`LOADERS.sand`, `worlds/sand/`) und speichert nichts. Bis Aufgabe 2 hat die Wüste keine Welt und kein Zeltbett: Die Figur wacht im Bett der Lichtung auf, hinter dem Sandtor liegt ihr Platz (am Ende des Gangs eine Klippe), das Sandtor bleibt zu.
- Gegend `sand` in `REGION_IDS`/`REGIONS` vor `hoehle` (`SAND_REGION` in `src/data/games/mitwachsen-sand.ts`): Name „Sandwelt“, noch ohne Tiere (die acht Arten kommen mit Aufgabe 4), `live: 'sand'`, `aside` 6, `asideFrom` 4 und `yields` wie der Wald. Platzhalter für das Zuhause (`HOMES.sand`, Tröge bei (−4, 3) und (4, 3)), Verteilung der Tiere (`SCATTER`, `SPREAD`) und Funken (`SPARKS.sand`); Aufgabe 3 baut das Zuhause.
- `OPENING`: Glitzi, Pünktchen und der alte Specht fragen nie nach Arten der Wüste (`['wolken', 'lava', 'wald', 'sand']`, `['lava', 'wald', 'sand']`, `['wald', 'sand']`); für die Erdmännchen zählt jede Welt außer der Wüste (`OPENING.sand` = `['sand']`).
- **Zwei Welten, die ausweichen:** Die Wüste weicht wie der Wald aus (`Region.yields`): Frühere Welten rücken ihretwegen nicht. Neu (`roomOf` in `mitwachsen-world.ts`): Eine Welt, die selbst ausweicht, meidet auch eine frühere, die ausweicht (die Wüste meidet den Wald); und für ihre Suche liegt die Grotte so, wie sie mit dem Wald, aber ohne die Wüste liegt. Ohne Schalter ändert das nichts (Abdruck-Test, Wald-Tests unverändert grün).

### Raum (`SAND_ROOM`, `src/data/games/worlds/sand/mitwachsen-sand.ts`)

Lagen [quer, nach Norden] relativ zur Mitte des Raums, das Tor im Süden:

- **Fläche:** Ellipse 32 × 40 (Halbachsen, zwischen Lava 29 × 36 und Wald 35 × 36) um (0, −50); Sandberge ringsum im Norden 6, im Süden 4, an den Seiten 5 Felder.
- **Pyramide:** 24 × 24 Felder an der Mittellinie im Norden, 13 Reihen vorn frei auf der Fläche, 11 in den Sandbergen; die Sandberge laufen hinter ihr herum. Damit wächst die Welt um **12 Reihen nach Norden** (Test).
- **Freie Stelle für das Innere:** ein Rechteck 72 × 55 = 3 960 Felder nördlich hinter Pyramide und Sandbergen, mindestens 4 Felder von beiden entfernt (Test). So viel wie die drei Karten des Ausblicks samt Wänden (Eingangshalle 30 × 30, Irrgarten 44 × 44, Grabkammer 30 × 36, zusammen 3 916 Felder); ihre genaue Form klärt Stufe 2 (etwa Halle 34 × 26 und Grabkammer 36 × 26 nebeneinander, darüber der Irrgarten 72 × 27). Hinein kommt man später nur durch den Port an der Pyramidentür; bis dahin liegt dort nichts, und keine andere Welt bekommt den Platz (Test mit Schalter in den Seeds 1, 2, 28 und 367: die Stelle liegt ganz im Land der Wüste, kein Feld einer anderen Welt dort, und mit allen Paketen des Kindes ist jedes Feld dort dasselbe wie ganz ohne Pakete).
- **Platz:** Die Ellipse um alles (`Region.room`) hat die Halbachsen **51 × 95** mit Abstand 2. Ohne die freie Stelle wären es 40 × 55, die Wüste ohne Pyramide brauchte 38 × 46: Die Ellipse wächst stärker als die 12 Reihen der Welt, weil sie oben schmal wird. Gewählt ist die volle Größe mit dem Inneren (Entwurf, Teil E: „Damit Stufe 2 keine Seeds verschiebt“), Preis unten. Breiter wird die Wüste selbst nicht.

### Gemessen: was die Wüste mit Schalter verschiebt

Seeds 1 bis 900 (Messung, nicht im Repo), je Seed die ganze Welt des Kindes mit Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava- und Wald-Welt, einmal ohne und einmal mit `?entwickler=sand`. Verglichen: alle Betten, die Gleisfelder rund um Höhlentor und Grotte, die Felder der Lichtung (± 70 um die Mitte), dazu ob ein Feld einer anderen Welt im Land der Wüste liegt.

| Was | rückt | Anmerkung |
| --- | --- | --- |
| Lichtung, Eis-, Wolken-, Lava- und Wald-Welt (Betten) | 0 von 900 | Die Wüste weicht aus (`yields`), auch dem Wald |
| Grotte (Höhlenbett) | 11 von 900 (1,2 %): 28, 96, 255, 367, 383, 537, 558, 596, 640, 702, 718 | im Median um 80 Felder; am weitesten 367 (618), 640 (616) und 96 (294). Dort findet die Wüste neben ihrem Gang keinen Platz fern der Grotte (`Aside.clear` fehlt) |
| Weg vom Gang zum Höhlenbett | in den 11 länger | 28: 42 → 56, 96: 124 → 198, 255: 36 → 54, **367: 90 → 658**, 383: 44 → 61, 537: 45 → 65, 558: 50 → 51, 596: 87 → 163, **640: 88 → 668**, 702: 37 → 51, 718: 36 → 54 Schritte |
| Gleis der Höhlenbahn (Ausbau 2) | 10 von 900 | dieselben Seeds außer 367 |
| Felder der Lichtung (± 70) | 17 von 900 | 10 durch Gleis und Grotte, in 7 (125, 408, 647, 704, 770, 843, 874) nur die Klippe am Ende des Gangs hinter dem Sandtor, wie hinter jedem Tor, dessen Welt Platz, aber noch kein Paket hat (das Tor ist zu) |
| **Fälle ohne Platz** | 3 von 900: 140, 320, 628 | Die Wüste findet weder gerade hinter noch neben ihrem Gang einen freien Platz und liegt gerade dahinter weit draußen; ihr Weg dorthin (Verlängerung des Gangs) führt durch das Land der Eis-Welt (140: 84 Felder, 320: 1 165 Felder), in 628 berührt der Abstand ringsum 2 Felder der Eis-Welt und 3 des Tannendickichts. Eingeschaltet änderte das dort eine Welt, die das Kind kennt; festgehalten als `it.fails` in `mitwachsen-sand-live.test.ts` („Fälle ohne Platz“), Aufgabe 2 macht daraus einen grünen Test |

**Lage der Wüste:** gerade hinter dem Gang in 270, daneben in 630 von 900 Seeds (der Wald: 392 und 508). Der Steg vom Ende des Gangs bis zur Mündung ist im Median 34,5 Reihen lang (der Wald 16), länger als 20 in 600 Seeds (Wald 403), länger als 40 in 365 (Wald 124), höchstens 162. Das ist der Preis der großen Wüste, die als sechste Welt hinter den anderen ihren Platz sucht; für das Kind zählt vor allem die Fahrt mit dem Sandsegler (Aufgaben 9 und 10). Beim Wald hat der Vater dasselbe angenommen („So lassen“, docs/games/waldwelt.md, „Bett hinter dem Gang“).

**Entschieden vom Vater (20.12.2026):** Damit bricht die Regel „Zuhause höchstens 20 Schritte hinter dem Gang“ in mindestens 600 von 900 Seeds (ohne die freie Stelle für das Innere in 547), schon bevor der Weg in der Wüste bis zum Zeltbett dazukommt. Wie beim Wald bleibt es so: Die Wüste wird nicht kleiner, die freie Stelle bleibt, die Regel gilt nur, wo die Wüste gerade hinter dem Gang liegt, daneben fährt der Sandsegler das Kind ans Zeltbett. Den echten Weg vom Gang zum Zeltbett misst und prüft Aufgabe 2.

**Vergleich ohne die freie Stelle für das Innere** (`room` 40 × 55): Die Grotte rückt in denselben 11 Seeds, alle anderen Welten bleiben; ohne Platz nur 140 und 320; Steg im Median 28 Reihen, länger als 20 in 547 Seeds. Die freie Stelle kostet also keine Verschiebung, nur gut 6 Reihen Steg im Median und Seed 628.

**Die Welt des Kindes:** Ein Seed von Jonas' Welt steht nirgends im Repo und in den Notizen (nur der Hinweis, ihren Welt-Code im Menü zu prüfen, 7 Zeichen, der Seed in Basis 36). **Eine typische bestehende Welt ist nicht betroffen:** In 882 von 900 Welten (auch in den Seeds 1, 7, 16, 42, 339, 588 und 861 der Tests) bleibt mit der Wüste alles, wie es ist, in 7 weiteren steht nur hinter dem geschlossenen Sandtor eine Klippe; in 11 von 900 rückt die Grotte samt Gleis. Ob Jonas' Welt dazugehört, zeigt ihr Welt-Code: vor dem Freischalten (Aufgabe 14) prüfen.

**Gelöst in Aufgabe 2 (unten, „Lage in den Seeds ohne Platz“):** In den 3 Seeds ohne Platz (140, 320, 628) die Lage der Wüste so suchen, dass auch ihr gerader Weg fern der früheren Welten bleibt (heute prüft `straightCentre` nur den Rand der Hülle, nicht die Verlängerung des Gangs), und die Wege vom Gang zum Zeltbett messen (Steg plus Weg in der Wüste). In 367 und 640 liegt die Grotte mit der Wüste über 650 Schritte hinter ihrem Gang: vom Vater am 20.12.2026 angenommen (die Grotte rückt dort, die Wüste sucht nicht weiter).

### Paketzeile

- **Welt-Paket Sand** (`welt-sand` samt `welt-sand-3d`): neue Zeile in `scripts/verify-bundles.ts`, gemessen 2,1 KB (2 124 Bytes: Einstieg, leere Zeichenteile und die Bildraten-Probe), Startgrenze nach gemessen + 10 % 2,3 KB. Das Paket holt das Spiel für das Kind nie (`needsPack` fragt nur Tore mit Schlüssel oder offenem Tor, das Sandtor hat keinen); vorab gespeichert wird es wie jedes Welt-Paket.
- **Gemessen auf diesem Stand** (Build im Container, 20.12.2026): Kern 258,0 KB von 276,5 KB; vorab gespeichert ohne Three.js 1 269,6 KiB von 1 355,3 KiB (6,3 % Luft). Keine andere Grenze geändert.
- **Planzahlen:** Die ganze Wüste wird etwa 140 bis 170 KB groß (Entwurf; Wald heute 113,1 KiB im Vorab-Speicher). Das reißt die Grenze des Vorab-Speichers: anheben, sobald unter 3 % Luft bleiben (ab etwa 1 315 KiB, voraussichtlich mit Aufgabe 4 oder 5), auf gemessen + 10 %, mit dem Grund in der Commit-Nachricht; am Ende erwartet um 1 420 bis 1 450 KiB, mit der Pyramide innen (Stufe 2, 60 bis 100 KB) eher 1 500. Der Kern wächst um Daten und Modelle der Arten (Aufgabe 4) und die Fahrart „Schleife mit Halten“ (Aufgabe 7), geschätzt 4 bis 6 KB, bei 6,7 % Luft voraussichtlich ohne Anhebung.

### Bildraten-Probe: Sandfahnen und Sturmglocke

Gemessen vor dem Bau, damit Aufgabe 2b und 11 wissen, was sie sich leisten können. Seit Aufgabe 2b gab es nur noch die Probe der Sturmglocke (`&probe=sturm`), seit Aufgabe 11 keine mehr (die echte Glocke, unten „Aufgabe 11“); die Sandfahnen sind echt (unten, „Aufgabe 2b“). Die Probe (`worlds/sand/mitwachsen-sand-probe.ts`) zeichnet Platzhalter in der geplanten Größe als Körper rund um die Figur, wie später die echten Teile (`View2D.bodies`, wie Rauch und Flamme des Kochtopfbergs, je Stufe ein Modell im Speicher): die **Sturmglocke** als ein Objekt aus 48 schrägen Sandbändern in drei Tönen, 12 Körnchen und einer Haube aus 4 Quadern (64 Teile, Entwurf: 40 bis 60), 34 Felder Durchmesser, 14 Blöcke hoch, ihre Mitte 6 Felder vor der Figur, 12 Stufen der Drehung; die **Sandfahnen** als 8 Abschnitte zu je 8 verschobenen Bändern auf einem Ring 9 Felder um die Figur (Entwurf: 6 bis 10 je sichtbarem Abschnitt), 8 Stufen, nie alle im Gleichschritt. Nur mit `?entwickler=sand&probe=sturm|fahnen|beide`; ohne `probe` zeichnet das Paket nichts, für das Kind gibt es sie nie. Bei reduzierter Bewegung steht alles still.

Messung: `node scripts/measure-sand.ts` (2D: `TWO_D=1`) nach dem Build, 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, im Stand am Bett der Lichtung, je Lauf 12 s, zwei Läufe:

| Ansicht | ohne | Sturmglocke | Sandfahnen | beide |
| --- | --- | --- | --- | --- |
| 3D, Bilder je s (Median ms) | 26,2–26,3 (33,4) | 23,5–23,7 (50) | 25,6 (33,4) | 23,3 (50) |
| 3D, `render` im Mittel | 0,58–0,60 ms | 0,63 ms | 0,62 ms | 0,63–0,65 ms |
| 2D, Bilder je s (95 % unter) | 59,3–59,5 (16,8 ms) | 57,5–58,3 (16,8 ms) | 57,5–57,6 (16,8 ms) | 56,4–57,0 (33,3 ms) |

Ergebnis: Die Sandfahnen kosten kaum etwas (3D 0,6 Bilder je s, 2D 2 Bilder je s). Die Sturmglocke kostet in 3D gut 10 % (26,3 → 23,6 Bilder je s, der Median springt im Raster der Software-WebGL von 33 auf 50 ms); `render` selbst bleibt unter 0,7 ms, die Zeit geht also in die GPU (Füllrate: die breite Haube und ihr großer Schatten über dem halben Bild, wie beim Laub des Riesenbaums). In 2D bleibt alles bei fast 60 Bildern je s. Folgen für Aufgabe 11: die Haube flacher und ohne echten Schatten (gemalt wie die Dinge in der Luft, #210 J2), die Bänder als Instanzen; dann neu messen, auch auf Jonas' Gerät. In 2D zeichnet die Ansicht einen Körper in der Reihe seines Ankers: Eine Glocke von 34 Feldern braucht dort den Haken `View2D.wide` oder `landmarks` (wie das Blätterdach des Riesenbaums), sonst fehlt sie, sobald ihre Mitte außerhalb des Bilds liegt.

### Tests

`mitwachsen-sand-live.test.ts` (Schalter, Gegend vor der Grotte ohne Platz ohne Schalter, Sandtor bleibt zu, `OPENING`; Abdrücke ohne Schalter: Seeds 1, 42, 48, 123 mit Eis-Welt und Grotte, 7 ohne Pakete, 1 mit Lava-Welt, die ganze Welt des Kindes samt Wald in 7, 861, 28, 96, 320, 367 und 640, auf origin/main gemessen; mit Blick hinein in den Seeds 1, 2, 28 und 367: frühere Welten liegen wie ohne die Wüste, kein Feld einer anderen Welt in ihrem Land, gesucht im ganzen Raum samt Steg im Raster ihres Gangs; die freie Stelle für das Innere ganz im Land und Feld für Feld wie ohne Pakete; als `it.fails` die Fälle ohne Platz 140, 320 und 628, bis Aufgabe 2 sie löst), `src/data/games/worlds/sand/mitwachsen-sand.test.ts` (Raum: Wüste, Pyramide 24 × 24, 12 Reihen nach Norden, freie Stelle im Raum und fern der Wüste), `worlds/sand/mitwachsen-sand-probe.test.ts` (Probe nur mit Schalter, Größe, Stufen, still bei reduzierter Bewegung), `mitwachsen-dev.test.ts` (`?entwickler=sand`), dazu die Listen in `mitwachsen.test.ts`, `mitwachsen-packs.test.ts`, `mitwachsen-wolken-steg.test.ts`, `mitwachsen-wald-live.test.ts` und `mitwachsen-lava-live.test.ts`.

## Aufgabe 1: Gemeinsame Module (#217, 20.12.2026)

Für das Kind ändert sich nichts: reiner Umbau, ohne Schalter und mit Schalter. Was der Traktor der Wald-Welt für die Fahrt der Öffnung von jedem Bett brauchte und der Sandsegler genauso braucht, liegt jetzt außerhalb der Welt-Pakete; Pakete importieren einander nicht (`world-packs-stay-apart`), darum geteilt statt kopiert.

### Was wohin zog

- **`src/scripts/games/mitwachsen-bedside.ts`** (Plätze neben einem Bett, lag schon außerhalb und kannte Glitzis Kissen): `BED_ORDER` (die Betten, an denen ein Fahrzeug der Öffnung wartet, in der Reihenfolge des Traktors, jede spätere Welt hinten), `bedsBefore(own)` (die Betten aller Welten vor `own`: der Traktor `bedsBefore('wald')`, dieselben fünf wie vorher; der Sandsegler `bedsBefore('sand')`, dazu das Waldbett), `SEAT`, `SEAT_REACH`, `FOOT_BACK`, `padOk` (Platz 3 × 3) und `seatBeside(world, bett, beds, roadOf)`: der Platz neben dem Bett, mit dem Weg des Fahrzeugs als `Pad` (`ok`, `h`; beim Traktor sein `torRoad`), am Wolkenbett `footSeat`.
- **`src/scripts/games/mitwachsen-foot.ts`** (neu, Sonderfall Wolkenbett): `FLOWN` (`'wolken'`: von dort fährt kein Rad), `footOf` (Fuß der Treppe, das Ende von `wayOut`), `wheelsOut` (der Weg am Boden aus der Welt des Betts hinaus, am Wolkenbett leer), `waitsAtFoot` (wartet ein Fahrzeug der Öffnung am Fuß der Treppe? Heute `spechtWaits`; die Erdmännchen kommen mit Aufgabe 10 dazu) und `landsAtFoot` (setzt Glitzi das Kind gerade dort ab, dann grüßt der Bote: Klopfen des Spechts, später das Pfeifen der Erdmännchen).
- **`mitwachsen-way-out.ts`** bleibt unverändert: Es liegt in einem Teil, den auch die Lava-Welt lädt, und der Sonderfall braucht den Spielstand des Spechts (`mitwachsen-specht-save.ts`), den die Lava-Welt nicht braucht. Darum eine eigene kleine Datei statt `way-out.ts`.
- **Wald-Paket** (`worlds/wald/mitwachsen-traktor-tor.ts`, `mitwachsen-specht.ts`): `seatAt`, `footSeat` und `BEDS` rufen die gemeinsamen Teile, `SEAT`, `SEAT_REACH`, `FOOT_BACK` und `footOf` werden weitergereicht; dieselben Namen wie vorher, darum bleiben alle Wald-Tests unverändert. `torRoad` (wo der Traktor fährt) bleibt im Paket, denn es kennt sein Tor im Spechtbaum.
- **Wolkenwelt** (`worlds/wolken/mitwachsen-flight.ts`): Glitzi fliegt vom Wolkenbett zum Fuß der Treppe, wenn `waitsAtFoot` gilt (vorher `spechtWaits` direkt).
- **Lava-Welt** unverändert: Der Glutballon behält seine eigene Liste der Betten und seinen Platz neben dem Bett (`worlds/lava/mitwachsen-puenktchen.ts`, Grenze ihres Pakets, siehe Kopf von `mitwachsen-bedside.ts`).
- **Architektur:** Die Regel `bay-is-for-packs` in `.dependency-cruiser.cjs` gilt jetzt auch für `mitwachsen-bedside.ts` und `mitwachsen-foot.ts`: nur Pakete und Tests importieren sie, nie der Kern.

### Gemessen

Plätze am Bett, Platz am Fuß der Treppe, Fahrt der Öffnung von jedem der fünf Betten (Feld für Feld) und Glitzis Flug zum Fuß der Treppe, vorher (origin/main) und nachher: Seeds 1–60 und die sieben `TRAKTOR_SEEDS`, 402 Zeilen, **gleich** (Messung im Container, nicht im Repo). Seed-Verschiebung: keine (es ändert sich keine Welt). Bildrate: nicht berührt (kein Bild geändert).

### Geerbte offene Punkte der Fahrten (`docs/todo.md`, aus #210 J1 und #199 I1)

Entschieden für die Wüste, wie die Regeln es schon sagen (nächst am Plan; die alten Fahrten kennt Jonas, sie bleiben Folgeaufgaben in #210 bzw. #199, nicht in #217):

- **Gleichmäßig bremsen:** Die neuen Fahrten der Wüste (Dattelbahn, Aufgabe 8; Sandsegler, Aufgabe 9) bremsen von Anfang an gleichmäßig in den Halt wie der Zug (`RideRoute.even`, `arriveRamp`), ohne das Kriechen am Ende; ihre Tests prüfen die Einfahrt. Die anderen Fahrten bleiben, wie sie sind.
- **Browser-Test je Fahrt:** Jede neue Fahrt der Wüste bekommt einen Browser-Test wie der des Zugs (Aufgabe 7 für die Fahrart „Schleife mit Halten“, 8 Dattelbahn, 9 Sandsegler, 10 die Fahrt der Öffnung je Bett-Art); für die alten Fahrten bleibt es offen.
- **Glitzis Übergang vom Aufstieg in den Flug:** Im Sandsegler sitzt Glitzi fest im Ausguck-Korb, aber die Fahrt der Öffnung vom Wolkenbett nutzt den bestehenden Flug zum Fuß der Treppe (`footRoute`), und der beginnt mit demselben senkrechten Aufstieg. Der offene Punkt trifft also auch die Wüste. Gebaut wird er hier nicht neu (der Flug bleibt in dieser Aufgabe unverändert, der Punkt bleibt offen in #210), geprüft wird er in Aufgabe 10: Der Browser-Test am Wolkenbett (oder der Guard) misst den Übergang vom Aufstieg in den Flug von `footRoute`; ruckt er, wird er dort vor dem Freischalten behoben.
- **Seed 3714646503 ohne Fahrt der Öffnung vom Höhlenbett** (Traktor: Teich neben der Platte des Höhlentors, über fremde Torplatten fährt er nie): Der Sandsegler sucht seinen Weg selbst (Aufgabe 9), dieser Seed kommt in seinen Test „Wegsuche von jedem Bett“.
- **Seed 233: Fahrt der Öffnung vom Grottenbett 73,2 s** (aus #175 D7, enger Gang am Bett): Der Sandsegler sucht seinen Weg ab jedem Bett genauso, dieser Seed kommt in seinen Test „Wegsuche von jedem Bett“ (Aufgabe 9) mit der Länge der Fahrt.
- **Seeds 37 und 48: Kurven enger als 1 Feld** (aus Aufgabe 7 der Wald-Welt, Traktor; in 48 dicht vor dem Tor): Diese Seeds kommen in den Test „Wegsuche von jedem Bett“ und in den Bogen-Guard des Sandseglers (Aufgabe 9).

Die alten Punkte des Traktors bleiben offen im Abschnitt der Wald-Welt in `docs/todo.md`.

### Tests

`mitwachsen-bedside.test.ts` (Betten je Welt: der Traktor an denselben fünf wie vorher, der Sandsegler auch am Waldbett; der Platz mit einem Weg, der nichts vom Traktor weiß, in Seeds 7 und 42: in der Gegend des Betts, Platz 3 × 3, nie am Kissen, Aufwachplatz oder Bett, kein freies Feld näher an „rechts daneben“; der Weg entscheidet; am Wolkenbett am Fuß der Treppe, ohne Wolkentor nirgends), `mitwachsen-foot.test.ts` (Fuß der Treppe, Weg am Boden hinaus, `waitsAtFoot` wie `spechtWaits` in jedem Fall, `landsAtFoot` nur am Wolkenbett, nah und nach Glitzis Aussteigen). Die Wald-Tests (`mitwachsen-specht*.test.ts`, `mitwachsen-tor-dauer.test.ts`, `worlds/wald/mitwachsen-traktor-seeds.test.ts`, der Bogen-Guard) und die Tests der Wolkenwelt sind unverändert.

## Aufgabe 2: Grundriss (#217, 21.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe, auch mit dem Paket der Wüste (`mitwachsen-sand-live.test.ts`). Zu sehen mit `?entwickler=sand`: Die Figur wacht im Zeltbett der Oase auf, die Wüste ist in 2D und 3D schlichter Boden mit Platzhaltern (Sandberge, Pyramide, Feuerschalen, Sandsteinfelsen als einfache Quader in Ocker, Sandstein und Stein; nichts Rotes, nichts Goldenes). Das Aussehen kommt mit den späteren Aufgaben (Rand 2b, Zuhause 3, Orte 5, Rutsche 6, Bahn 8, Pyramide 11).

### Grundriss (`sandPlan`, unabhängig vom Seed)

Alle Lagen [quer, nach Norden] relativ zur Mitte des Raums (`SAND` in `src/data/games/worlds/sand/mitwachsen-sand.ts`), das Tor im Süden, die Mitte der Fläche bei (0, −50).

- **Fläche:** Ellipse 32 × 40 (aus Aufgabe 0), die beiden hinteren Ecken abgeschnitten (|quer| + Norden ab der Mitte ≤ 45, wie beim Wald: sonst lägen die Ecken neben der Pyramide über 80 Schritte vom Zeltbett). Schmale Spitzen zwischen Pyramide und Ecke werden Sandberg (keine Sackgasse). Ringsum die **Sandberge** (`sandberg`, fest, Gegend `border`): bis Aufgabe 2b ein Platzhalter aus zwei Stufen dunklerem Sand.
- **Oase:** das **Zeltbett** bei (−3, −83), so nah an der Mündung, wie der Kreis des Zuhauses (Halbmesser 6,5) auf der Fläche bleibt; links davon das **Wasserloch** (Halbmesser 2,6 um (−13, −80), 21 Felder, eine Stufe tiefer, nie begehbar, ringsum Sand: Es teilt die Welt nicht). Bis Aufgabe 3 stehen am Bett nur Wiese aus Sand, Futtertrog und Wassertrog (`HOMES.sand`); Zelt, Brunnen, Palmen, Datteln und Kaktusfeigen baut Aufgabe 3.
- **Sandspur** von der Mündung rechts an der Oase vorbei an den **Ringweg** (Ellipse 19 × 20 um (0, −56), drei Felder breit, Boden `path`). Im Norden endet der Ring am Pyramiden-Vorplatz.
- **Dünen** eine Stufe höher, begehbar: die **große Düne** östlich des Rings (Dünenkamm, Lieblingsort des Straußes, trägt die Rutsche), vier kleine Dünen und der lange flache Kamm der **singenden Düne** im Nordwesten. Stufen höchstens eins.
- **Orte** (`SAND.places`, Kreise; das erste Tier jeder Art wohnt später dort, Aufgabe 4): Oase und Wasserloch (Kamel, Sandflughuhn), Spurenfeld in der Mitte des Rings (Fennek), Kakteengarten im Westen (Springmaus), Dünenkamm (Strauß), singende Düne (Oryx), Sandsteinfelsen im Nordosten (Klippschliefer; fünf Felder fest, `sandfels`), Klangkrüge (Chamäleon) und Sandburg-Platz im Ring, Erdmännchenbau bei der Oase.
- **Pyramiden-Vorplatz:** Pflaster (Boden `stone`) vor der Pyramide, 18 × 16 Felder; die Plätze der **sechs Feuerschalen** (`feuerschale`, fest, Platzhalter bis Aufgabe 11): zwei große gleich links und rechts vor der Tür, vier kleinere links und rechts am Weg. Der Weg zur Tür (zwei Felder breit) bleibt frei.
- **Pyramide:** 24 × 24 Felder an der Mittellinie im Norden (aus Aufgabe 0), alle Fußfelder fest (`pyramide`, bis Aufgabe 11 eine niedrige Stufe aus Sandstein), nur die **Türnische** (2 × 2 in der Mitte der Südseite, Pflaster) ist frei: Dort liegt später die schlafende Tür und in Stufe 2 der Port ins Innere.
- **Freie Plätze** (`keep`, eben): Kreis des Zuhauses, die **drei Halte der Dattelbahn** (je 3 × 3: Oase (9, −82), Rutsche (21, −72; seit Aufgabe 8 (22, −72)), Vorplatz (−4, −36)), die Linie der **Dünenrutsche** vom Startbrett oben auf der großen Düne bis ins Kissen im Sand, der Weg zur Tür, der Platz des Klangsteins des Sandtors (Aufgabe 10) an der Sandspur.
- **Die freie Stelle für das Innere** bleibt leer: kein Feld des Grundrisses näher als 4 Felder (Test), und mit allen Paketen samt dem der Wüste ist dort jedes Feld wie ohne Pakete.

### Gemessen (Grundriss)

| Prüfung (Entwurf) | gemessen |
| --- | --- |
| begehbar 3 400–3 800 Felder | 3 545 (Dünen und Pflaster mitgezählt, ohne Wasserloch, Pyramide, Feuerschalen und Felsen) |
| kein Feld weiter als 80 Schritte vom Zeltbett | 80 (ganz rechts hinten beim Sandsteinfelsen, (29, −34)); ohne die abgeschnittenen Ecken wären es über 80 |
| Oase bis Pyramide 40 bis 50 | vom Zeltbett zum ersten Feld des Vorplatzes 45, zum Halt auf dem Vorplatz 49 (Entwurf: „Der Pyramiden-Vorplatz liegt bei etwa 45 Schritten“); bis in die Türnische 62 |
| Bett hinter der Mündung | 8 Schritte von der ersten Reihe der Fläche |
| Umweg ≤ 1,5 × Luftlinie | ja |
| Stufen ≤ 1, keine Sackgasse, alles erreichbar | ja |

### Lage in den Seeds ohne Platz (140, 320, 628)

Was in Aufgabe 0 auffiel: `straightCentre` prüft nur den Rand der Hülle, nicht die Verlängerung des Gangs. In 140 und 320 führt der gerade Weg zwischen Eis-Welt und Grotte hindurch (in 320 durch die Eis-Welt), in 628 berührt der Abstand die Eis-Welt; dazwischen ist nur ein Spalt von 8 bis 11 Feldern frei, schmaler als ein Steg samt Abstand (11 Felder).

Gebaut (`Region.wayClear`, nur die Wüste; `asideOf` in `mitwachsen-behind.ts`): Das Land der Wüste samt Steg und Abstand bleibt fern der früheren Welten. Berührt schon die Lage gerade hinter dem Gang samt Verlängerung des Gangs eine frühere Welt, sucht sie neben dem Gang weiter (bis 400 Felder Steg, 60 quer), und ihr Steg darf **schmal** sein (`Aside.narrow`): Je Lage (kürzester Steg zuerst) prüft sie den Steg mit 2 Feldern Abstand, passt er so nicht, nur Boden und Wulst fern der anderen; dann gehört auch nur das zu ihrem Land. (Erst alle Lagen mit Abstand und dann alle schmalen zu prüfen, kostete in diesen Seeds je 40 s.) Damit die weite Suche schnell bleibt, prüft `turnOf` das Stück geradeaus nur einmal (dasselbe Ergebnis wie vorher, für jede Welt; Abdruck-Tests unverändert). Für alle anderen Welten ändert sich nichts.

Ergebnis: 140 (Steg 720 Felder, also 144 Reihen, Weg ins Bett 152 Schritte), 320 (162 Reihen, 172 Schritte) und 628 (146 Reihen, 152 Schritte) liegen neben dem Gang mit schmalem Steg, kein Feld einer früheren Welt in ihrem Land; der Test „Fälle ohne Platz“ in `mitwachsen-sand-live.test.ts` ist ein gewöhnliches `it`. Schmal ist der Steg in 22 von 900 Seeds (12, 47, 64, 125, 140, 158, 166, 194, 320, 444, 531, 553, 565, 578, 584, 628, 649, 686, 716, 746, 826, 880): auch dort, wo in Aufgabe 0 die Verlängerung des Gangs nur den Abstand einer früheren Welt streifte. Für das Kind ist das gleich: Der Steg ist so breit wie jeder Steg (Boden 5 Felder, daneben Sandberge).

### Weg vom Gang zum Zeltbett (Seeds 1–900)

Gezählt zu Fuß vom Ende des Gangs bis neben das Bett, in der ganzen Welt des Kindes mit Schalter (Messung im Container, nicht im Repo; im Test mit `kesselBuild`).

| Lage | Seeds | Schritte vom Ende des Gangs ins Zeltbett |
| --- | --- | --- |
| gerade hinter dem Gang, Platz höchstens 5 Reihen draußen | 254 | 17 bis 20, im Median 18 (Regel ≤ 20 gehalten) |
| gerade hinter dem Gang, weiter draußen (daneben kein Platz) | 13 | 23 bis 81 (741: 23, 255: 43, 558: 44, 449: 46, 28: 57, 383: 60, 702: 63, 537: 64, 718: 64, 665: 65, 220: 76, 162: 78, 730: 81): Regel ≤ 20 hier nicht gehalten, **vom Vater angenommen** (21.12.2026, „so lassen“) |
| neben dem Gang | 633 | 14 bis 172, im Median 52 (Viertel 38,5 und 63); höchstens 20 nur in 14, über 80 in 44 |
| alle | 900 | im Median 41; höchstens 20 in 268, über 80 in 45 |

Der Weg ist überall die Sandspur bis zur Mündung plus 4 bis 10 Schritte in der Wüste (rechts neben dem Gang 4, links 10: Das Bett liegt links der Mündung). Die Sandspur ist im Median 34,5 Reihen lang, länger als 20 in 600 Seeds, höchstens 162 (wie in Aufgabe 0). Seed 1 liegt gerade dahinter mit 20 Schritten, 42 mit 18, 861 mit 17; 7 neben dem Gang mit 55, 16 mit 35, 339 mit 67, 588 mit 37.

Entschieden vom Vater (zu Aufgabe 0): Die 20 Schritte gelten nur gerade hinter dem Gang; daneben fährt der Sandsegler (Aufgaben 9 und 10). Der Test (`worlds/sand/mitwachsen-sand-weg.test.ts`, tief über alle 900 Seeds) prüft: gerade hinter dem Gang höchstens 20 Schritte, außer in den 13 Seeds oben, die er als gemessene Liste führt (`LONG_STRAIGHT`, Seed → Schritte; jeder neue Fall und jede Abweichung lässt ihn fehlschlagen); neben dem Gang die Sandspur bis zur Mündung plus höchstens 10. Dazu prüft er in jedem Seed, dass das Land der Wüste keine frühere Welt berührt: `asideOf` meldet den einzigen Fall, in dem das geschehen kann (gerader Weg belegt, keine Lage daneben: `Aside.touches`); gemessen 0 von 900.

**Die 13 Seeds gerade hinter dem Gang mit mehr als 20 Schritten:** Dort fand die Wüste neben dem Gang keinen Platz, ihr Platz gerade dahinter beginnt 6 bis 66 Reihen draußen. Weiter suchen hilft nicht (gemessen): Mit einer Suche bis 400 Felder Steg fanden 7 der 13 (28, 255, 383, 537, 558, 702, 718) auch dann keine Lage daneben und brauchten je 50 bis 86 s; die übrigen 6 (162, 220, 449, 665, 730, 741) rückten nur um 1 Feld quer, die Sandspur bliebe so lang wie gerade dahinter. Das hielte die Regel nur auf dem Papier. **Entschieden vom Vater (21.12.2026): „so lassen“.** Der längere Weg ist dort angenommen wie neben dem Gang; der Test führt die 13 Seeds weiter als gemessene Liste (jeder neue Fall und jede Abweichung lässt ihn fehlschlagen).

### Seed-Verschiebung (Seeds 1–900, neu gemessen)

Je Seed die ganze Welt des Kindes (Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava- und Wald-Welt, dazu das Paket der Wüste), einmal ohne und einmal mit Schalter; verglichen wie in Aufgabe 0 (Betten, Gleis um Höhlentor und Grotte, die Felder ± 70 um die Mitte der Lichtung), dazu jedes Feld im Land der Wüste und jedes Feld der gebauten Wüste gegen die Welten ohne Schalter.

| Was | rückt | Anmerkung |
| --- | --- | --- |
| Lichtung, Eis-, Wolken-, Lava- und Wald-Welt (Betten) | 0 von 900 | wie in Aufgabe 0 |
| Grotte (Höhlenbett) | 11 von 900: 28, 96, 255, 367, 383, 537, 558, 596, 640, 702, 718 | dieselben Seeds wie in Aufgabe 0, im Median um 80 Felder, am weitesten 367 (618), 640 (616), 96 (294); vom Vater angenommen für 367 und 640 |
| Gleis der Höhlenbahn (Ausbau 2) | 10 von 900 | dieselben außer 367 |
| Felder der Lichtung (± 70) | 36 von 900 | 10 durch Gleis und Grotte; in 26 nur die Felder der Wüste selbst (Sandspur und Sandberge hinter dem Sandtor, wie vorher dort die Klippe), kein Feld einer anderen Welt |
| Feld einer früheren Welt im Land der Wüste oder unter der gebauten Wüste | 0 von 900 | im Repo geprüft über alle 900 Seeds (`Aside.touches` im Weg-Test); auch in 140, 320 und 628; nur dort, wo die Grotte rückt, liegt die Wüste auf ihrem alten Platz (die Grotte ist dann woanders) |

**Die Seed-Verschiebung ist dieselbe wie in Aufgabe 0** (keine frühere Welt rückt, die Grotte in denselben 11 Seeds): Der Grundriss liegt ganz im Platz, den Aufgabe 0 reserviert hat, und die neue Lage in den Fällen ohne Platz ändert nur die Wüste selbst. Neben dem Gang liegt die Wüste jetzt in 633 Seeds (Aufgabe 0: 630; dazu 140, 320 und 628). In den typischen Welten (1, 7, 16, 42, 339, 588, 861) ändert sich außer der Wüste nichts.

### Bildrate

Gemessen mit `node scripts/measure-sand.ts` (unverändert; seit Aufgabe 2 wacht die Figur mit `?entwickler=sand` im Zeltbett der Oase auf, gemessen wird also in der Wüste statt am Bett der Lichtung), 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, zwei Läufe. Seit Aufgabe 0 kam Playwright 1.66.1 (Chromium 161): nicht ganz vergleichbar.

| Ansicht | ohne | Sturmglocke | Sandfahnen | beide |
| --- | --- | --- | --- | --- |
| 3D, Bilder je s (Median ms) | 36,8–36,9 (33,3) | 32,3–32,5 (33,3) | 35,5–35,6 (33,3) | 31,4–31,6 (33,3) |
| 3D, `render` im Mittel | 0,36–0,37 ms | 0,40–0,41 ms | 0,38–0,40 ms | 0,43–0,44 ms |
| 2D, Bilder je s (95 % unter) | 59,8 (16,7 ms) | 59,9 (16,8 ms) | 59,9 (16,7 ms) | 59,8–59,9 (16,8 ms) |

Ergebnis: Der Grundriss kostet nichts Sichtbares. Am Zeltbett 36,8 Bilder je s in 3D (Aufgabe 0 am Bett der Lichtung 26,3; die Wüste hat noch kaum Dinge), in 2D fast 60. Die Sturmglocke kostet in 3D weiter gut 10 % (Folgen für Aufgabe 11 wie in Aufgabe 0).

### Paketzeile

- **Welt-Paket Sand:** gemessen 9,7 KB (9 966 Bytes; vorher 2,1 KB), über der Startgrenze 2,3 KB, darum nach der Regel gemessen + 10 % = 10,8 KB (`scripts/verify-bundles.ts`).
- **Kern** 259,0 KB von 276,5 KB (6,3 % Luft), **vorab gespeichert** ohne Three.js 1 277,6 KiB von 1 355,3 KiB (5,7 % Luft): nicht angehoben.
- **ESLint:** `src/data/games/mitwachsen.ts` hatte mit `Region.wayClear` 651 Zeilen, über der Grenze 650; nach der Regel angehoben auf gemessen + 5 % = 684 (`eslint.config.js`).

### Tests

`worlds/sand/mitwachsen-sand-plan.test.ts` (Grundriss einmal, schnell: Platz, Größe, Wege, Oase bis Pyramide, Umweg, Stufen, Wasserloch, Pyramide mit Türnische, Vorplatz mit sechs Feuerschalen, Zuhause, Ring und Sandspur, Dünen und Rutsche, Halte, Orte, freie Stelle), `worlds/sand/mitwachsen-sand.test.ts` (gebaute Welt, Seeds 1–20 im tiefen Lauf und 140, 320, 628: Grundriss steht so, Wasser, Pyramide und Feuerschalen nie begehbar, Türnische frei, alles erreichbar, Zuhause, Sandspur mit Sandbergen, Wohnplätze; Paket, Entwickler-Schalter, Platzhalter in 2D und 3D gleich, Farben der Karte), `worlds/sand/mitwachsen-sand-weg.test.ts` (Weg vom Gang zum Zeltbett samt den 13 gemessenen Ausnahmen und kein Land einer früheren Welt, `Aside.touches`; tief über alle Seeds 1–900), `mitwachsen-sand-live.test.ts` (Abdrücke auch mit dem Paket der Wüste; mit Schalter samt Paket: frühere Welten liegen wie ohne sie, freie Stelle wie ohne Pakete; die Fälle ohne Platz grün), `mitwachsen-dev.test.ts` (`?entwickler=sand` weckt im Zeltbett), Browser-Test „Spiel: Welt sand wird gezeichnet, ohne Fehler“ (2D und 3D: Zeltbett, Sandberge, Pyramide, Feuerschalen, Felsen; gegen Wasserloch, Pyramide und den Platz einer Feuerschale bleibt die Figur stehen; gespeichert wird nichts).

### Offen

- **„Oase bis Pyramide 40 bis 50“** ist gemessen vom Zeltbett bis zum Vorplatz (45) und zu seinem Halt (49), wie der Entwurf sagt („Der Pyramiden-Vorplatz liegt bei etwa 45 Schritten“). Bis in die Türnische sind es 62: Die Pyramide steht mit 13 Reihen auf der Fläche hinter dem Vorplatz. So entschieden (nächst am Entwurf), der Vater kann es anders wollen.
- **Schmaler Steg** in 22 von 900 Seeds (oben): ohne die 2 Felder Abstand um die Sandspur. Das Kind sieht denselben Weg; nur liegen dort Sandberge der Spur dichter an einer Nachbarwelt (nie auf ihr).
- **Lange Wege neben dem Gang** (bis 172 Schritte, über 80 in 45 Seeds): angenommen vom Vater; der Sandsegler fährt (Aufgaben 9 und 10). Ob die Fahrt in den längsten Seeds (320: 172, 12: 165) zu lang wird, misst Aufgabe 9.
- **13 Seeds gerade hinter dem Gang mit mehr als 20 Schritten ins Zeltbett** (741: 23, 255: 43, 558: 44, 449: 46, 28: 57, 383: 60, 702: 63, 537: 64, 718: 64, 665: 65, 220: 76, 162: 78, 730: 81): Die Regel „Bett höchstens 20 Schritte hinter dem Gang, wo die Wüste gerade dahinter liegt“ ist dort gebrochen; die Wüste fand daneben keinen Platz (oben). Im Test als gemessene Ausnahmen geführt, dem Vater vorgelegt (#217): so lassen (der Sandsegler fährt auch hier) oder anders lösen.
- **Orte und Halte** sind ein erster Platz im Grundriss; Aufgaben 4 bis 8 dürfen sie verschieben, solange die Tests des Grundrisses grün bleiben (die Wüste ist noch nicht freigeschaltet).
- Aus Aufgabe 0 weiter offen: Welt-Code von Jonas' Welt prüfen (gehört sie zu den 11 Seeds, in denen die Grotte rückt?), Bildrate auf Jonas' Gerät.

## Aufgabe 2b: Rand Sandberge (#217, 21.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-sand-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=sand`: Ringsum steht statt des Platzhalters ein Wall aus hohen, runden Dünen (Entwurf „Der Rand neu“, Variante 1).

### Gebaut

- **Felder bleiben, wie der Grundriss sie legt** (`sandberg`, fest, Gegend `border`, Höhe des Bodens): begehbar ändert sich nichts. Die Höhe im Bild steht beim Bau in `Cell.note` (Zehntel eines Blocks über dem Boden; `bergHeights` in `worlds/sand/mitwachsen-sand-berg.ts`, Maße `SAND.berg`), so zeichnen 2D und 3D dieselben Dünen.
- **Höhe:** Die innerste Reihe liegt mindestens 2 über jedem begehbaren Nachbarn der Wüste (Regel „Kante statt Treppe“, `needAt`; neben einer Düne der Wüste also 3). Dann steigen sie in einem runden Bogen über 3 Reihen zum Kamm (`crestAt`): im Süden 3,6, im Norden hinter der Pyramide 6, dazwischen glatt; die Kämme sind geschwungen (bis 16 % niedriger, Sättel). Nach außen fällt der Wall wieder ab wie eine Düne (die äußerste Reihe 0,75 des Kamms). Zwei Nachbarn liegen höchstens 0,75 auseinander (schräg 1,05): runde Formen, keine Stufen und keine Wand. Die Pyramide steht halb in den Sandbergen: Hinter ihr und an ihren hinteren Seiten liegen Sandberge, dahinter bis 6 hoch.
- **Vorn zur Kamera** (die Kamera schaut in der Wüste immer aus Süden): Liegt ein Sandberg bis 6 Reihen vor einem Feld der Wüste, auf dem man steht (in seiner Spalte nach Norden), steigt er nur so steil wie die Sichtlinie in 2D (2 + 1,1 je Reihe), so hoch wie die anderen Ränder vorn, und seine Quader sind durchscheinend wie Laub (`see`): in 2D über `View2D.crowns` (Deckkraft 0,4, wo er die Figur oder ein Tier deckt, die Figur obenauf mit 0,6), in 3D der Durchblick des Shaders auf die Figur. Hinten bleibt der Wall fest.
- **Bild** (`duneBoxes` in `worlds/sand/mitwachsen-sand-berg-look.ts`, je Welt und Feld einmal gerechnet; so seit der Nachbesserung „heller und runder“, unten): ein glatter Hang aus hellem, warmem Sand mit dunklerem Fuß; Einzelheiten im Abschnitt „Nachbesserung“.
- **Sandfahnen** (`plumeBodies`): kleine Fahnen aus 6 schmalen Bändern (`SAND_COLORS.fahne`), durchscheinend wie ein Schleier, knapp 2 Felder lang und bis 1,5 Blöcke über ihrem Sandberg. Sie stehen auf jedem Gipfel tief im Wall ab 4 Blöcken, der höher ist als alles in 3 Feldern (zu sehen an den Seitenwänden, im Süden und im Hochformat), und auf Buckeln vorn am Wall (`plumeFront`: höchstens 3 Reihen hinter einem Feld der Wüste, kein Gipfel in 3 Feldern): Die sieht man im Querformat vor den Sandbergen im Norden, die Gipfel dahinter liegen dort über dem Bildrand. Als Körper (`View2D.bodies`, auch in 3D) nur bis 14 Felder um die Figur, je Stufe ein Modell im Speicher (8 Stufen, Instanzen), jede Fahne in ihrer eigenen Stufe (nie im Gleichschritt); bei reduzierter Bewegung und „Kamera bewegen: aus“ steht sie still. Die Probe der Sandfahnen aus Aufgabe 0 ist entfernt (`&probe=sturm` bleibt bis Aufgabe 11). Seit der Nachbesserung sichtbarer, unten.
- **Antwort beim Dagegenlaufen:** Rand-Art `duene` (`edgeOf` in `mitwachsen-edge.ts`). Statt des Rand-Tons ein leises „schhh“ (`rieseln` in `sfx.ts`: Rauschen durch einen weichen Bandpass, 0,5 bis 0,7 s, langsam ein- und ausgeblendet, höchstens 0,035 laut, je Mal etwas anders hoch und lang) und ein Sandrinnsal (`sandTrickle` in `mitwachsen-glyphs.ts`): 4 Körnchen in Vanille und hellem Bernstein rieseln langsam und gleichmäßig in einer schmalen Spur von der Flanke (knapp über dem gezeichneten Hang, höchstens 1,9 Blöcke hoch, an der Seite zur Figur hin) vor ihre Füße und verblassen; bei reduzierter Bewegung liegen sie still an der Flanke. Höchstens alle 1,5 s, nie ein Fehlerton, nichts im Takt.
- **Kein Weg hinaus, nichts Fremdes sichtbar:** `sand` steht in `WALLED` (`mitwachsen-fog.ts`); vom Zeltbett aus erreicht die Figur nur die Wüste und ihren Gang bis zum geschlossenen Sandtor.
- **Karte:** Sandberge in `SAND_MAP.berg` (seit der Nachbesserung im dunklen Ton des Saums, `SAND_COLORS.bergFuss`, #7a4d27: klein wäre der helle Hang vom Sand kaum zu unterscheiden).
- **Auch in 3D vor Tieren und Fahrzeugen durchscheinend:** `crowns` steht in beiden Ansichten (wie in der Wald-Welt), so lässt der Durchblick des Shaders die Dünen vorn auch vor Tieren und dem späteren Sandsegler durch, nicht nur vor der Figur.

### Gemessen

| Prüfung | gemessen |
| --- | --- |
| Kontrast zum begehbaren Sand (Stand 2b, bis zur Nachbesserung; relative Luminanz wie WCAG, gegen jeden der drei Töne des Sandblocks `PAL_SAND`: #e3cf95, dunkel #d4bd7d, hell #efdeaa), oben und Seiten | mindestens 3,08 (Kamm #8c5c33 gegen den dunklen Ton) bis 5,25, gerechnet ohne die Aufhellung, mit der 2D die Oberseiten zeichnet (neu gemessen unten) |
| Kontrast zum Weg (Stand 2b; Sandspur und Ringweg, jeder Ton von `PAL_PATH`: #c9a46e, dunkel #b48d58, hell #d8b783) am dunklen Fuß `bergPfad` | mindestens 3,17 (oben #5f3d20 gegen den dunklen Ton), Seite #56371c 3,52 |
| Sandberge am Weg (Seeds 1, 2, 7, 140) | jedes Feld am Weg mit dunklem Fuß, 3 : 1 gegen jeden Ton des Bodens daneben (Test) |
| Sandberge je Welt (Seeds 1–20) | 1 535 bis 1 839, davon 256 bis 552 innerste Reihe, 254 bis 425 vorn durchscheinend |
| Quader je Feld | Stand 2b 2,5 bis 2,8 (Wald: 2,9); seit der Nachbesserung unten |
| Höhe | Süden 3 bis 4, Norden hinter der Pyramide bis 6 (Test in den Seeds 1, 2, 7, 140) |
| Sandfahnen je Welt (Seeds 1–20) | 15 bis 21: 13 bis 16 Gipfel tief im Wall, 1 bis 5 Buckel vorn (im Querformat zu sehen, Test in 1, 2, 7, 140) |

**Seed-Verschiebung: keine.** Seeds 1–100, die ganze Welt des Kindes (Eis-Welt, Grotte, Fahrzeuge, Wolken-, Lava- und Wald-Welt) mit dem Paket und dem Schalter der Wüste, vorher (origin/main) und nachher verglichen: jedes Feld (ohne `note`) samt Gegend im Land der Wüste ± 8 und auf der Lichtung ± 70 und alle Betten gleich (Messung im Container, nicht im Repo). Ohne Schalter derselbe Abdruck (Abdruck-Test unverändert).

**Bildrate** mit `node scripts/measure-sand.ts` (neu: `SPOT=rand` stellt die Figur vor die Sandberge im Norden neben der Pyramide; `PROBES=` misst ohne die Probe der Sturmglocke), 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, zwei Läufe, vorher (origin/main, Platzhalter) und nachher im selben Lauf:

| Ansicht und Ort | vorher | nachher |
| --- | --- | --- |
| 3D am Zeltbett, Bilder je s (`render`) | 36,0–36,4 (0,41–0,43 ms) | 36,4–36,7 (0,48–0,51 ms) |
| 3D vor den Sandbergen im Norden | 24,5–24,6 (0,54–0,56 ms) | 22,8 (0,55–0,56 ms) |
| 2D am Zeltbett | 59,9 | 59,8–59,9 |
| 2D vor den Sandbergen im Norden | 59,8–59,9 | 59,8 |

In 2D hängt der Abstand der Bilder an 60 je s fest und zeigt keine Kosten. Darum misst `measure-sand.ts` seit dem Review auch die Zeit je Bild in `Renderer.draw` (umwickelt im Browser, wie `render` in 3D). Zweiter Lauf nach dem Review (Farben, Fahnen halb durchsichtig, `crowns` in 3D), vorher = Stand von main mit dem Platzhalter, gleiche Bedingungen:

| Ansicht und Ort | vorher | nachher |
| --- | --- | --- |
| 2D am Zeltbett, ms je Bild in `draw` (Höchstes) | 1,45 (3,2–3,4) | 1,45–1,47 (3,3) |
| 2D vor den Sandbergen im Norden | 1,05–1,09 (2,2–3,0) | 0,96 (2,5–3,6) |
| 3D am Zeltbett, Bilder je s (`render`) | 35,3–35,8 (0,48–0,52 ms) | 36,2–36,4 (0,52 ms) |
| 3D vor den Sandbergen im Norden | 24,3–24,4 (0,59–0,60 ms) | 22,7–22,9 (0,55–0,56 ms) |

Die Dünen kosten in 2D nichts Messbares: am Rand im Mittel sogar etwas weniger (sie decken den Boden dahinter, die Ansicht zeichnet ihn nicht), das Höchste je Bild bleibt unter 4 ms.

Im ersten Stand (vier volle Säulen je Feld, mit Schattenwurf) waren es vor den Sandbergen nur 16,3 Bilder je s (3D, Füllrate in der Software-WebGL: übereinander liegende Seiten der Säulen und die Schattenkarte). Eine Säule je Feld mit Platten (20,2), der Abfall nach außen (20,5) und kein echter Schattenwurf (22,8) holten das zurück; es bleiben gut 7 % weniger als mit dem flachen Platzhalter.

**Paketzeile:** Welt-Paket Sand 14,0 KB (14 322 Bytes; vorher 9,7 KB), über der Grenze 10,8 KB, nach der Regel gemessen + 10 % = 15,4 KB (`scripts/verify-bundles.ts`). Kern 260,3 von 276,5 KB, vorab gespeichert ohne Three.js 1 283,5 von 1 355,3 KiB (5,3 % Luft): nicht angehoben. Nach dem Review (dunkler Fuß am Weg, Buckel mit Fahne, halb durchsichtig): 14,8 KB von 15,4 KB, Grenze nicht angehoben.

### Selbst entschieden (nächst am Entwurf)

1. **Kontrast 3 : 1 heißt dunkles Bernstein** (überholt durch die Nachbesserung: hell, 3 : 1 am Fuß). Gegen den hellen Sand geht 3 : 1 nur mit dunkleren Tönen; die Sandberge sind darum dunkles Bernstein statt Sandgelb (Entwurf: „Sandgelb und Ocker“), gemessen gegen jeden der drei Töne des Sandblocks. Der Weg ist dunkler als der Sand: Wo ein Sandberg an ihn grenzt, ist er ganz im dunklen Fuß (`bergPfad`, Schokobraun), so hat auch der Weg 3 : 1 gegen jeden seiner Töne. Eine eigene hellere Farbe für die Wege (wie `WALD_RING`) hätte den Weg vom Sand kaum noch abgehoben; darum der dunkle Fuß.
2. **Durchscheinend statt nur niedrig.** Mit der Regel „innerste Reihe zwei hoch“ verdeckt jeder Rand direkt vor der Figur in 2D fast ihren Kopf (auch Hecke und Dickicht). Darum sind die Sandberge vor einem Feld, auf dem man steht, niedrig wie die anderen Ränder und durchscheinend wie Laub; hinten bleiben sie fest.
3. **Säulen statt glatter Flächen** (überholt durch die Nachbesserung: glatter Hang). Rund heißt hier: Säulen von einem halben Feld in kleinen Höhenschritten ohne helle Kanten (wie die Skizze im Entwurf, `edge: false`), keine schrägen Flächen.
4. **Sandfahnen auch vorn am Wall.** Die Gipfel tief im Wall liegen im Querformat über dem Bildrand. Dazu kommen darum Buckel vorn am Wall (höchstens 3 Reihen hinter dem begehbaren Sand), dort steht die Fahne im Bild vor den Sandbergen im Norden. Halb durchsichtig wie im Entwurf („halb durchsichtige, sanft ziehende Bahnen“).

### Offen

- Bildrate in 3D vor den Sandbergen: vor dem Freischalten auf Jonas' Gerät messen (wie die Sturmglocke). Seit der Nachbesserung im Container über dem Wert von 2b (unten).

### Nachbesserung „heller und runder“ (#217, 21.12.2026, vom Vater freigegeben)

Auf den Bildern von 2b sahen die Sandberge in 3D wie dunkelbraune, eckige Terrassen aus und in 2D wie braune Blockstapel, nicht wie hohe, runde Sandberge; das dunkle Bernstein war nur für den Kontrast 3 : 1 gewählt, und die Sandfahnen sah man im Querformat kaum. Der Vater hatte schon einmal bemängelt, dass der Sandsturm-Rand nicht zu erkennen war: Es geht um Erkennbarkeit. Alles andere aus 2b bleibt (Höhen in `Cell.note`, `WALLED`, durchscheinend vor der Figur, Sandrinnsal, Süden 3 bis 4 und Norden bis 6); die Welt ändert sich nicht, nur ihr Bild.

- **Glatter Hang** (`duneSurface`): je Feld ein Raster aus 3 × 3 Punkten (halbe Felder). Jeder Punkt ist das Mittel der Sandberge, die ihn berühren (die Mitte nur das Feld, eine Kante die zwei Felder an ihr, eine Ecke die vier), nie unter der Regel am Rand eines von ihnen (`needOf`). So geht der Hang ohne Stufe von Feld zu Feld; darauf vier geneigte Viertel als glatte Stücke (`Ribbon`, wie die Feinteile auf dem Bogen, 2D `ribbon`, 3D `Geo.ribbon`), keine Platten, keine Terrassen. Darunter eine Säule knapp unter dem tiefsten Punkt; ihre Seiten und die der Viertel reichen dort bis auf sie, wo kein Sandberg daneben liegt (sonst ohne Höhe). In 3D steht die Säule nur am Rand des Walls (innen sieht man sie nie, und sie kostete Füllrate), in 2D unter jedem Feld (2D zeichnet die Reihen nur bis zum Bildrand: der Hang davor fehlt dort, die Säule deckt den Boden ihres Felds). Sonst sind 2D und 3D dieselben Quader (`DuneView`).
- **Helle, warme Sandtöne** (`SAND_COLORS.bergHang`, 6 Töne von #c99a5e bis #e8c691; Seiten `berg` #d2a368): je Viertel nach seiner Neigung zur Sonne (links oben vorn, wie `DAY_LIGHT.sun` in 3D; die Schattenseite dunkler) und etwas nach der Höhe (`hangTone`; nach dem Review weiter gespreizt, Neigung × 2,3 statt 1,8, Höhe 0,14 statt 0,1 je Block, damit die Rundung auch in 2D zu sehen ist). Etwas tiefer und wärmer als der begehbare Sand, kein Braun (Test: Luminanz über 0,3, nicht heller als #e3cf95, mehr Rot gegen Blau). In 3D schattiert das Licht die Flächen zusätzlich nach ihrer Neigung.
- **Kammlinie** (`ridgeOf`, `ridgePath`, `SAND_COLORS.kamm` #eed3a2, nur wenig heller als der hellste Ton des Hangs, Kontrast unter 1,15): auf Kämmen ab 2,5 Blöcken, die nach vorn und hinten um mindestens 0,2 abfallen, quer im Bild (so zeichnet sie den Umriss, den die Kamera aus Süden sieht; eine Linie längs nach Norden stünde im Bild wie ein Pfahl), nur wo der Kamm weiterläuft (ein Nachbar links oder rechts, auch schräg, trägt auch eine), 0,1 Felder breit, nie am Fuß. Seit dem Review flach auf dem Hang (0,01 über ihm, 0,025 dick; vorher 0,05 darüber und 0,04 dick: im Bild schwebende helle Stöcke) und durchgehend: Sie läuft von der Kante links durch die Mitte zur Kante rechts; läuft der Kamm schräg weiter, endet sie in der Ecke, die das Feld mit dem Nachbarn teilt (`ridgeLink`: beide wählen einander, zuerst die gleiche Reihe). Dort treffen sich die Stücke in einem gemeinsamen Punkt gleicher Höhe (`hangAt`, Test); in Seeds 1–20 hängen 90 bis 95 % der Kammlinien an einer anderen.
- **3 : 1 am Fuß statt dunkler Berge** (`atFoot`, `SAND_COLORS.bergFuss`): Grenzt ein Sandberg (ringsum, auch schräg) an ein Feld, auf dem man steht, liegt unten an seinen Seiten ein dunkles Band (#a26b37, `HANG_MASS.band` 0,35 Blöcke hoch, ein eigener Quader unter der Säule) und oben an jeder Kante zu diesem Feld ein schmaler dunkler Saum (#7a4d27, 0,22 Felder breit, knapp über dem Hang; an einer Ecke, die nur schräg angrenzt, ein kleines Quadrat). Die Seiten dazwischen sind Sand im Schatten (`bergHang[0]` #c99a5e), kein dunkler Sockel mehr (nach dem Review: vorher war die ganze Seite #a26b37, im Querformat ein braunes Fünftel des Bilds). Am Weg noch dunkler (`bergPfad`: #56371c, oben #4e3118). Der Test misst, was 2D zeichnet (Oberseite eines glatten Stücks mit 5 % Weiß, Seiten eines Quaders mit mindestens 14 %, eines glatten Stücks 18 % Schwarz, den Boden mit 5 % Weiß, `frontBlock`), und was 3D zeichnet: `litColor` (`src/lib/games/light.ts`) rechnet mit dem Tageslicht der Szene (`DAY_LIGHT`, dieselben Zahlen stellt mitwachsen-3d.ts ein: Sonne, Himmelslicht, Lambert), das Band nach Süden, Westen (zur Sonne, die hellste Seite), Osten und Norden, oben und unten an der Seite (`vertexShade`), den Saum oben, gegen den beleuchteten Sand bzw. Weg; die Rechnung trifft die im Bild gemessene Farbe (#a26b37 nach Süden: gerechnet #674823, gemessen #664621). Gegen jeden der drei Töne. Der helle Hang allein und die Seiten aus Sand hätten 3 : 1 nicht (auch das prüft der Test).
- **Sandfahnen sichtbarer**: auch auf niedrigeren, näheren Buckeln vorn am Wall (ab 2,4 statt 3 Blöcken, höher als jeder andere Buckel 2 statt 4 Felder quer), ein Schleier mit Deckkraft 0,6 (`RideBody.veil`, `VEIL`, 2D und 3D gleich, wirft in 3D keinen Schatten) statt 0,35; still bei reduzierter Bewegung und „Kamera bewegen: aus“ wie bisher. Nach dem Review statt gestufter Bretter drei weiche Schweife je Fahne (`plumeParts`, je ein glattes Stück `Ribbon`, 0,04 dick): vorn bis 0,44 Felder breit und zur Spitze spitz zulaufend, 1,1 bis 1,5 Felder lang, flach steigend (0,7 Blöcke), zur Kamera geneigt (so sieht man die Fläche, nicht nur die Kante), unten Ocker #d39f5e, darüber heller Sand #ecd09c, einander überlappend. Eine sanfte Welle läuft an ihnen entlang, 16 Stufen zu 200 ms (eine Runde 3,2 s), jede Ecke rückt je Stufe höchstens 0,1 Felder (kein Sprung). Ein Buckel vorn am Wall hat Vorrang vor einem Gipfel tief im Wall in 3 Feldern (`plumeAt`, vorher umgekehrt): Dessen Fahne lag im Querformat am oberen Bildrand. So steht vor den Sandbergen im Norden, wo die Bildrate gemessen wird (Seed 1), eine Fahne im Bild (Test); im Bild zwei, die dritte liegt unter dem Namensschild.
- **Karte:** Sandberge im Ton des Saums (#7a4d27).

**Gemessen** (Seeds 1–20, sofern nicht anders gesagt):

| Prüfung | gemessen |
| --- | --- |
| Kontrast am Fuß, wie 2D zeichnet (Test, gegen jeden Ton des Bodens mit 5 % Weiß; das Kleinste) | Band #a26b37 mit 14 % Schwarz 3,20, Saum #7a4d27 mit 5 % Weiß 3,54; am Weg Band #56371c 4,31, Saum oben #4e3118 3,59; der dunkelste Ton des Hangs hätte nur 1,35 |
| Kontrast am Fuß, wie 3D zeichnet (Test, `litColor`, gegen jeden Ton des Bodens oben im Licht; das Kleinste) | Band 4,15 (Westseite zur Sonne #6e4d26), Saum 3,74; am Weg Band 4,75, Saum 3,77 |
| Kontrast im Bild (nach dem Review, Pixel, Seed 1, vor den Sandbergen im Norden, gegen den Sand davor) | 3D: Band #664621 5,45, Saum #7a4f28 4,51, Seite darüber #80673c 3,42 (Schattenseite im Licht der Szene); 2D: Band #80552b 4,1, Saum #815732 4,0, Seite darüber #9b7748 2,6 (vorher die ganze Seite dunkel: 2D 3,66, 3D 5,0) |
| Hang | stetig von Feld zu Feld (Test), zwei Punkte ein halbes Feld auseinander höchstens 0,55 Blöcke (neben einer Düne der Wüste bis 1,05, Regel am Rand) |
| Quader je Feld (2D) | 4,7 bis 4,9: Säule, vier Viertel, dazu Saum und Kammlinie, am Fuß das Band; in 3D ohne die Säulen innen (Säulen nur auf 498 bis 782 von 1 535 bis 1 827 Feldern) |
| Felder am Fuß / mit Kammlinie | 256 bis 540 / 180 bis 262 je Welt |
| Sandfahnen je Welt | 15 bis 24: 2 bis 11 Buckel vorn, der Rest Gipfel tief im Wall (vorher 15 bis 24, 2 bis 9 vorn) |

**Seed-Verschiebung: keine.** Erzeugung und Höhen der Welt sind unberührt (nur das Bild der Sandberge, die Fahnen und die Karte); ohne Schalter derselbe Abdruck (`mitwachsen-sand-live.test.ts` unverändert grün).

**Bildrate** mit `node scripts/measure-sand.ts`, 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, zwei Läufe, vorher (origin/main, Stand 2b) und nachher im selben Lauf:

| Ansicht und Ort | vorher | nachher |
| --- | --- | --- |
| 3D vor den Sandbergen im Norden, Bilder je s (`render`) | 23,4 (0,41–0,43 ms) | 28,9–29,0 (0,40–0,41 ms) |
| 3D am Zeltbett | 37,9–38,0 (0,35–0,38 ms) | 38,1–38,2 (0,36–0,38 ms) |
| 2D vor den Sandbergen, ms je Bild in `draw` (Höchstes) | 0,95 (3,7–4,1) | 1,06–1,08 (2,9–3,4) |
| 2D am Zeltbett | 1,57–1,58 (4,6–4,7) | 1,56–1,57 (4,2–4,6) |

Ein erster Stand mit Säule unter jedem Feld auch in 3D und Seiten an jedem Viertel kam vor den Sandbergen nur auf 21,7 Bilder je s; ohne die Säulen innen und ohne Seiten innen 28,9. 2D bleibt bei 60 Bildern je s.

Nach dem Review (Band am Fuß, durchgehende Kammlinie, Schweife), gleiche Messung: 3D vor den Sandbergen im Norden vorher (Stand 2b) 23,5–23,6, nachher 28,2 Bilder je s (`render` 0,39–0,40 ms); 2D dort 0,94–0,97 → 1,05–1,07 ms je Bild, 60 Bilder je s.

**Paketzeile:** Welt-Paket Sand 17,1 KB (17 525 Bytes, vorher 14,8 KB), über der Grenze 15,4 KB, nach der Regel gemessen + 10 % = 18,8 KB (`scripts/verify-bundles.ts`). Vorab gespeichert ohne Three.js 1 286,8 von 1 355,3 KiB (5,1 % Luft): nicht angehoben.

**Selbst entschieden (nächst am Auftrag):**

1. **Der Kontrast misst den Rand, nicht den ganzen Berg.** 3 : 1 gegen den hellen Sand geht nur mit dunklen Tönen; darum trägt ihn ein schmaler dunkler Rand am Fuß (Band unten an den Seiten, Saum oben an der Kante zum begehbaren Feld), Hang und Seiten sind Sand. Der Test bleibt (zwischen begehbarem Sand bzw. Weg und Sandberg) und misst, was 2D und 3D zeichnen. Die Seite über dem Band bleibt in 3D eine Schattenseite (das Licht der Szene macht jede senkrechte Fläche nach Süden etwa ein Drittel dunkler); sie ist die zwei Blöcke hohe Kante, die die Regel am Rand verlangt.
2. **Glatte Viertel statt Viertelstufen.** Feinere Stufen hätten Terrassen nur kleiner gemacht; die glatten Stücke gibt es schon (Feinteile auf dem Bogen), sie liegen genau auf einem stetigen Hang und kosten weniger Flächen als Säulen mit Platten.
3. **Kammlinie nur quer im Bild.** Linien längs nach Norden standen im Bild wie Pfähle; die Kämme an den Seitenwänden zeigt die Schattierung.
4. **Schweife als glatte Stücke statt höherer Bänder** (Review: „Bänder höher als dick“). Höhere Quader blieben im Bild Bretter mit heller Oberseite und dunkler Vorderseite; ein spitz zulaufendes, geneigtes glattes Stück liest sich als Sandschleier. Der Test prüft statt „höher als dick“: vorn breit, zur Spitze spitz, steigend, überlappend, kleine Schritte.
5. **Ton nach Neigung für 2D und 3D gleich gespreizt**, nicht nur in 2D: 2D und 3D zeichnen dieselben Quader (Test); in 3D bleibt der Hang überwiegend hell (höchstens ein Viertel der Flächen im dunkelsten Ton, Test).

**Offen:** Mit Jonas ansehen, ob er die Sandberge auf den ersten Blick als Rand erkennt und die Fahnen sieht; Bildrate auf seinem Gerät messen (oben).

### Zweite Nachbesserung „Sockel abschwächen“ (#217, 22.12.2026, vom Vater beauftragt: „schwäche die sockel“)

Auf den Bildern nach der ersten Nachbesserung lag am Fuß der Sandberge im Norden ein dunkelbraunes Band, zwei Blöcke hoch (Band unten und die Seite im Schatten darüber): In 3D und 2D las es sich wie ein Sockel oder eine Mauer unter den hellen Sandbergen. Die Seite war die zwei Blöcke hohe Kante der Regel am Rand; das Licht der Szene macht jede senkrechte Fläche nach Süden dunkel (3D: #80673c, 3,4 : 1 gegen den Sand), 2D zeichnet Seiten mit Schwarz.

- **Der Fuß läuft wie eine Düne aus** (`frontGround`, `groundOf`, `vertexAt`; nach dem Review über mehrere Felder, siehe unten): Liegt ein Feld, auf dem man steht, direkt vor einem Sandberg (südlich, zur Kamera), liegen die Punkte des Hangs, die es berühren, auf seinem Boden, dahinter steigt der Hang flach an. Dort steht keine Säule und kein Band, der Hang selbst kommt bis auf den Sand herunter. Die Felder und ihre Höhen bleiben (`Cell.note`, Regel am Rand für die Felder, `WALLED`, durchscheinend vorn, Fahnen); nur das Bild ändert sich.
- **Daneben und dahinter bleibt die Kante** mit dem Saum oben: Einen Fuß nach Norden (der Wall im Süden) sieht die Kamera nicht, einen nach Osten und Westen nur streifend. Ausgelaufen nach Osten wäre er eine große Schräge im Schatten der Sonne von links (gemessen bis 3,8 : 1 dunkler als der Sand); darum läuft der Hang nur direkt vor einem Feld aus, nicht über Eck an einem Fuß nach der Seite.
- **Heller Sand bis zum Fuß** (erst `HANG_MASS.toeTone`, nach dem Review `quarterTone`, siehe unten): Steil und im Licht der Szene wäre der ausgelaufene Fuß wieder ein dunkles Band.
- **Nur ein dünner Saum** (`HANG_MASS.lip` 0,08 Felder statt 0,22; das Band `HANG_MASS.band` ist weg): Er trägt den Kontrast 3 : 1 allein, an jeder Kante zu einem Feld, auf dem man steht, auf dem Hang (am Fuß zur Kamera auf der Schräge, so liegt er als dunkle Linie genau dort, wo der Hang den Sand trifft). Der Rand bleibt klar zu erkennen.
- **Weicher Schatten auf dem begehbaren Sand: nicht gebaut.** In 2D zeichnet die Ansicht den Boden der Reihe vor dem Sandberg nach ihm; ein Schatten dort läge unter dem Boden. Der Saum am Fuß ist die Schattenlinie.
- **Stufen am Bildrand in 2D: nicht gelöst.** Die Stufen links und unten in den 2D-Bildern sind der Rand des Erkundeten: Die Ansicht zeichnet nur erkundete Felder, der hohe Wall ist dort abgeschnitten, man sieht die Vorderseiten seiner Säulen. Versucht: Vorderseiten der vorderen Viertel in 2D bis auf die Säule (die Oberkante folgt dann dem Hang); im Bild kein Unterschied, darum wieder entfernt. Weicher ginge es nur, wenn der Dunst am Rand des Erkundeten auch über hohen Dingen läge (Kern, `mitwachsen-render.ts`); das gehört nicht in diese Nachbesserung (offen).

**Gemessen** (Seeds 1, 2, 7, 140; Bilder `?entwickler=sand`, Seed 1, 960 × 540 und 540 × 960, 2D und 3D, im PR):

| Prüfung | vorher | nachher |
| --- | --- | --- |
| Dunkles am Fuß im Bild (3D, vor den Sandbergen im Norden, Pixel einer Spalte) | 73 px: Saum #7a4f28 4,3, Seite #80673c 3,2 bis 3,5, Band #654520 5,0 bis 5,5 | 9 px Saum #6a4422 5,2; Fuß darüber #cbb281 1,25, dahinter #c1aa7a 1,38 |
| dasselbe in 2D | 77 px: Saum #805732 3,8, Seite #a07b4a 2,0 bis 2,9, Band #80552b 3,5 bis 4,6 | 10 px Saum #805631 3,9 (am Rand 3,2); Fuß 1,03 bis 1,08 |
| Saum, wie 3D ihn beleuchtet (Test, auf der Schräge, gegen jeden Ton des Sands) | 3,74 (flach) | mindestens 3,80 |
| Fuß zur Kamera in 3D (Test, `litColor` je Fläche, die nach vorn zeigt) | Seite 2,4 : 1 | höchstens 1,72 : 1, mindestens 99,7 % unter 1,6 : 1 |
| Felder, deren Hang bis auf den Boden ausläuft | – | über 50 je Welt (Test) |

**Seed-Verschiebung: keine.** Erzeugung, Felder und Höhen sind unberührt, nur das Bild; ohne Schalter derselbe Abdruck (`mitwachsen-sand-live.test.ts` unverändert grün).

**Bildrate** (`measure-sand.ts`, `SPOT=rand`, 2 CPUs, Seed 1, zwei Läufe, vorher = main nach #224): 3D vor den Sandbergen im Norden 27,2–27,4 → 28,9–29,1 Bilder je s (über 28); 2D dort 1,08 → 1,03–1,04 ms je Bild, 60 Bilder je s.

**Paketzeile:** Welt-Paket Sand 19,1 KB (19 598 Bytes), über der Grenze 18,8 KB, nach der Regel gemessen + 10 % = 21,1 KB (`scripts/verify-bundles.ts`).

**Selbst entschieden (nächst am Auftrag):**

1. **Auslaufen nur zur Kamera** (siehe oben): sonst eine große dunkle Schräge nach Osten.
2. **Die Regel „zwei über jedem begehbaren Nachbarn“ gilt weiter für die Felder** (`Cell.note`, `needAt`) und im Bild daneben und dahinter; vor einem Feld läuft der Hang bis auf den Boden aus (seit dem Review über mehrere Felder, siehe unten). „Kante statt Treppe“ heißt hier: keine Stufe, auf die man steigen möchte; eine steile Düne mit Saum ist keine Treppe, und beim Dagegenlaufen rieselt Sand wie bisher. Das Sandrinnsal beginnt seit dem Review knapp über dem gezeichneten Hang (siehe unten), nie mehr in der Luft vor der Düne.
3. **Kontrast:** Der dünne Saum hat 3 : 1 (Test: mindestens 3,80 in 3D; im Bild 5,2 in 3D und 3,9 in 2D); die Grenze des Tests bleibt bei 3.

**Offen:** mit Jonas ansehen, ob der Rand so auf den ersten Blick erkennbar bleibt; Stufen am Rand des Erkundeten in 2D (oben).

#### Nach dem Review (22.12.2026)

Auf den Bildern nach der ersten Fassung war das dunkle Band weg, aber im Hochformat stand unter dem hellen Hang noch eine gleichmäßige, grau-beige Fläche mit scharfer Oberkante (#c1aa7a, gut 110 px hoch): Der Fuß stieg in einem halben Feld um die Hälfte der Höhe, von der Kamera aus fast senkrecht, und war dunkler als der Hang darüber (1,38 gegen 1,08 : 1 zum Sand), wieder ein Sockel, nur heller. An den Stufen, wo der Wall vor- oder zurückspringt, standen neben der Figur dunkle olivfarbene Seiten (2,5 bis 3,0 : 1). Geändert:

- **Der Fuß läuft über mehrere Felder aus** (`vertexAt`): `d` halbe Felder von einem Punkt auf dem Boden liegt der Hang höchstens `d` × `HANG_MASS.toeRise` (0,5 Blöcke) über ihm, spätestens nach `HANG_MASS.toeReach` (10 halben Feldern) wieder auf der vollen Höhe (bei hohen Bergen steigt er dann etwas steiler). Quer zählt ein halbes Feld nur halb: Zur Seite läuft er doppelt so flach aus, denn eine Schräge nach Osten liegt im Schatten der Sonne von links. Eine senkrechte Seite nach Osten hätte in 3D 6 : 1 gegen den Sand, kein Ton macht sie hell (das Himmelslicht von unten ist grün).
- **An den Ecken läuft er mit aus** (`groundOf`): Punkte, die ein Feld berühren, auf dem man steht, und höchstens `HANG_MASS.corner` (4 halbe Felder) von einem Fuß zur Kamera liegen, liegen auch auf dem Boden. So bleibt im Umkreis eines Felds um jeden Fuß keine Seite stehen, die die Kamera sähe. An einer Stufe im Sand liegt der Fuß auf dem tieferen Boden (unter dem höheren, statt dort eine Seite zu zeigen).
- **Ton nach dem Licht in 3D** (`quarterTone`, statt einer festen Untergrenze): nach Neigung und nach der Höhe des Hangs ohne den Fuß, und am Fuß so hell, dass 3D ihn mindestens so hell zeichnet wie das Viertel darüber (`litColor`), höchstens der hellste Ton. In 2D ist der Fuß damit so hell wie der Hang darüber oder heller.
- **Das Sandrinnsal beginnt am Hang** (`View2D.edgeTop`, `trickleTop`; Kern: `edgeParticles` nimmt den Startpunkt): ein Viertel Feld am Hang hinauf, 0,1 Blöcke über dem gezeichneten Hang, höchstens 1,9 über dem Boden.
- **Selbst entschieden (nächst am Review):** Ein dünner Wall (ein Feld dick) oder ein schmaler Sporn, den der Fuß von mehreren Seiten erreicht, bleibt niedriger als zwei Blöcke (mindestens einen, Test). Versucht und verworfen: den Umriss des Walls hochhalten; das gab an seinen Enden wieder steile Kanten neben dem Fuß. Wo der Wall mindestens drei Felder dick und breit ist, erreicht er die Regel höchstens vier Felder hinter dem Fuß. Die Zellen, ihre Höhen und `WALLED` bleiben.
- **Kontrast zum Hang darüber:** Der Review wünschte höchstens etwa 1,15 : 1. Am Fuß und im Feld dahinter gilt das in über 95 % der Flächen (gemessen höchstens 1,18 : 1, an Ecken, die schräg nach Osten zeigen). Weiter oben, wo der ausgelaufene Fuß als Rampe gegen den flachen Hang dahinter stößt, tragen beide schon den hellsten Ton; dort bis 1,26 : 1. Flacher ginge nur, wenn der Fuß die Sandberge weiter abtrüge. Grenze im Test 1,3 (`RAMP`).
- **Der Saum** bleibt 3 : 1 (Test mindestens 3,80 in 3D, wie gezeichnet).

**Gemessen** (Seeds 1, 2, 7, 140; Bilder `?entwickler=sand`, Seed 1, 960 × 540 und 540 × 960, 2D und 3D, im PR):

| Prüfung | erste Fassung | nach dem Review |
| --- | --- | --- |
| Fläche unter dem Hang im Hochformat, 3D, Norden | #c1aa7a, gut 110 px, scharfe Oberkante | keine: der Hang geht in hellem Sand bis zum Saum |
| Seiten an den Stufen neben der Figur, 3D | #7f7252, #8c7d59 (2,5 bis 3,0 : 1) | keine (Test: keine Seite zu einem begehbaren Feld im Umkreis eines Felds um einen Fuß) |
| Flächen nach vorn um den Fuß, 3D (Test, `litColor`) | Fuß höchstens 1,72 : 1 | höchstens 1,82 : 1 (Seed 7), über 98 % unter 1,6 : 1 |
| Fuß gegen das Viertel darüber, 3D | 1,38 gegen 1,08 (dunkler) | über 95 % höchstens 1,15, am Fuß höchstens 1,18 |

**Bildrate** (`measure-sand.ts`, `SPOT=rand`, 2 CPUs, Seed 1, zwei Läufe, main nach #224 gegen den Zweig): 3D vor den Sandbergen im Norden 27,3–27,6 → 28,8–29,3 Bilder je s (über 28); 2D 1,05–1,06 → 1,07–1,08 ms je Bild, 60 Bilder je s. Nach dem Einordnen hinter Aufgabe 3 (Oase) dort 3D 29,0–29,3 Bilder je s (drei Läufe; ein einzelner Lauf direkt nach dem Bau 27,7), 2D 1,13–1,15 ms je Bild, 60 Bilder je s.

**Paketzeile:** Welt-Paket Sand 21,6 KB (22 152 Bytes), über der Grenze 21,1 KB, nach der Regel gemessen + 10 % = 23,8 KB. Nach dem Einordnen hinter Aufgabe 3 (Oase) 28,8 KB (29 506 Bytes), über der Grenze 28,1 KB, darum gemessen + 10 % = 31,7 KB; vorab gespeichert ohne Three.js 1 302,1 von 1 355,3 KiB (3,9 % Luft), nicht angehoben.

**Seed-Verschiebung: keine** (nur das Bild).

### Tests

`worlds/sand/mitwachsen-sand-berg.test.ts` (Seeds 1, 2, 7, 140: Regel am Rand im Bild; Süden 3 bis 4, Norden bis 6; Nachbarn ohne Stufe; glatter Hang: stetig von Feld zu Feld, Viertel genau auf ihm, Säule knapp darunter (3D nur am Rand), Kammlinien flach und durchgehend (Stücke treffen sich), Farbe nach Neigung und Höhe; Pyramide halb in den Sandbergen; die Figur vorn nie verdeckt: vor jedem Feld niedrig wie die anderen Ränder, was im Bild über der Figur liegt, ist `see`, durchscheinend nur vorn; `crowns`, 2D und 3D dieselben Quader; helle, warme Töne des Hangs; Kontrast am Fuß gegen jeden Ton von Sand und Weg aus `PAL_SAND` und `PAL_PATH` (nicht abgeschrieben), so wie 2D und 3D zeichnen (`litColor`), in der gebauten Welt nur der dünne Saum dunkel (kein Band), 3 : 1 gegen den Boden daneben, alle Seiten Sand, Saum an jeder Kante zu einem begehbaren Feld, noch dunkler genau am Weg; der Fuß: vorn auf dem Boden davor (nie darüber), in der Mitte mindestens ein halber Anstieg, keine Säule, ausgelaufen nur nah an einem Punkt auf dem Boden, die Regel höchstens vier Felder dahinter erreicht (wo der Wall dick genug ist), je halbes Feld nicht steiler als der Anstieg; in 3D um den Fuß jede Fläche nach vorn höchstens `TOE_MAX` (2 : 1), fast überall unter `TOE_MOST` (1,6 : 1), keine Seite, so hell wie das Viertel darüber (`ABOVE`, `RAMP`); das Sandrinnsal beginnt knapp über dem gezeichneten Hang; keine Rottöne, Gold nach Farbabstand zu `ACTION_GOLD` und `GOLD`, Karte; kein Weg hinaus und nichts Fremdes aufgedeckt (`WALLED`); Antwort `duene`, im Spiel höchstens alle 1,5 s, Sandrinnsal; Sandfahnen: wenige auf hohen Gipfeln und Buckeln vorn, die Buckel im Querformat im Bild, auch vor den Sandbergen im Norden (Seed 1), klein, weiche Schweife in kleinen Schritten, ein Schleier (`veil`), nur nah, wenige Modelle, still bei reduzierter Bewegung; `crowns` in 2D und 3D), `mitwachsen-fine-chunk-3d.test.ts` (Gelände aus Säulen ohne Schattenwurf), `src/lib/games/light.test.ts` (Tageslicht der 3D-Ansicht, `litColor` trifft die gemessene Farbe), `mitwachsen-ride-view.test.ts` (Deckkraft `sheer`/`veil`), `mitwachsen-fog.test.ts` (`WALLED`), `worlds/sand/mitwachsen-sand-probe.test.ts` (nur noch die Sturmglocke), `worlds/sand/mitwachsen-sand.test.ts` (Dinge der Wüste in 2D und 3D gleich, Karte).

## Aufgabe 3: Zuhause (#217, 22.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-sand-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=sand`: Die Figur wacht im Zeltbett der Oase auf, ringsum das Zuhause wie im Wald (Entwurf B „Ankunft: die kleine Oase“, C „Futter und Wasser“).

### Gebaut

- **Zelt** (`zelt`, Bild `zeltBoxes` in `worlds/sand/mitwachsen-sand-oase-look.ts`): ringsum offen, alle Bahnen hochgebunden. Ein gestreiftes Giebeldach in Creme und Apricot (`SAND_COLORS.zeltCreme`, `zeltApricot`; Apricot statt Orange, weil Orange nah am Gold läge) über dem Unterstand (7 × 3 Felder hinter dem Bett, `HOMES.sand.shelter`, dort stehen die Tiere bei Regen) und über das ganze Zeltbett bis eine Viertelreihe vor sein Fußende (das Bett steht im Zelt, nicht davor im Sand; die Felder des Unterstands bleiben die hinter dem Bett); in vier Stufen zum First, vorn ein Volant, an den Seiten und hinten die hochgebundenen Bahnen als Rolle mit Band in Vanille, vier Stangen aus Palmholz an den Ecken (die vorderen in der Reihe des Betts links und rechts daneben), auf dem First ein Knauf in Vanille. Das Dach ist `see`: durchscheinend, solange die Figur zu Hause ist (`openRoof`, wie Riesenpilz und Säulendach). Fest ist nur die Zeltstange hinten in der Mitte (`shelterStem`) mit einem Stapel dicker Kissen; eine Rückwand gibt es nicht (siehe „Selbst entschieden“).
- **Zeltbett:** niedrig (`SAND_BED`, neue Form `low` des Betts im Kern: flaches Kopfteil ohne hohe Pfosten, breiter Rahmen, dieselbe Liegefläche), Rahmen aus hellem Palmholz, Decke in Apricot. Schlafen wie in jedem Bett: hineinlaufen, Gute Nacht, morgens neben dem Bett aufwachen (die eigene Gute Nacht der Oase bringt Aufgabe 12).
- **Futtertrog aus Palmholz** (`oasentrog`, links vom Bett wie bei Lava und Wald) und **Wasserbecken aus Ton** (`oasenbecken`, rechts): Sie zeigen, ob sie voll sind (wie Krippe und Schale der Lava-Welt, `SHOWS_FULL`), bis die Tiere sie nach 30 s geleert haben (`REGROW`). Im Trog liegt, was hineinkam: Datteln oder Kaktusfeigen (`packs.sand.trog`, `fedOf`, nur fürs Bild).
- **Schöpfrad-Brunnen** (`brunnen`) am Ostufer des Wasserlochs: Becken aus hellem Sandstein mit Wasser, zwei Pfosten mit Achse, ein Ausguss. Mit leerer Hand hineinlaufen füllt die Kanne (`SPRINGS`, Ereignis `fill`); in der Wüste trägt die Figur das Wasser in einer **Kanne aus hellem Ton** (`CLAY_JUG_PARTS`). Das Rad ist ein Körper (`wheelBodies`): ein Kranz, acht Speichen, acht Schöpfkästen mit Wasser; beim Schöpfen dreht es sich in 4 s gemächlich eine Runde (je Stufe ein Modell, 12 Stufen je Kasten), sonst steht es still, bei reduzierter Bewegung immer. Den Takt des Schöpfens merkt `packs.sand.rad` (ein Eintrag, `wheelOf`), nicht `picked`: Der Brunnen ist nie leer, ein `regrow` danach ließe 3D sein Stück umsonst neu bauen.
- **Vier Dattelpalmen** (`dattelpalme`) rund ums Wasserloch: Stamm in Ringen, Wedel im Kreuz und schräg (`see`, in 3D ohne Schattenwurf: `Fine.noShadow`, sonst läge die Figur beim Pflücken unter einem dunklen Fleck, während die Krone darüber durchscheint), darunter drei große Büschel Datteln in Braun und Bernstein an langen Stielen, so tief und weit vorn, dass man sie auch in 3D schräg von oben unter den Wedeln sieht. Hineinlaufen legt Datteln in den Korb (Ereignis `pick` mit `fruit: 'datteln'`, derselbe Pflück-Ton, die Figur hüpft, Funken in Dattelbraun, Bernstein und Rosa-Orange, `OASE_SPARKS`); gepflückt hängt nur ein kleiner grüner Fruchtstand.
- **Drei runde Kakteen mit Kaktusfeigen** (`kaktusfeige`) südlich und westlich des Wasserlochs: runde Glieder ohne Stacheln in Salbeigrün, zwei Blüten in Vanille, obenauf vier glatte Feigen in Rosa-Orange (`OASE_FRUIT.feige`), das zweite Futter in denselben Korb (`fruit: 'feigen'`).
- **Nachwachsen wie die Äpfel:** Datteln und Feigen wachsen langsam nach, eine Stelle nach der anderen, je 4 Minuten Spielzeit am Tag (`FRUIT_REGROW` = `APPLE_REGROW`); nachts wartet die Schlange, der Stand übersteht das Neuladen (`packs.sand.fruechte`). Dafür ist die Schlange der Äpfel ein allgemeines Stück im Kern geworden (`slowQueue` in `mitwachsen-apfel-zeit.ts`); die Äpfel laufen genau wie vorher (Tests unverändert). Das Ereignis des Nachwachsens trägt kein `apple`: 3D baut das Stück neu, die Palme trägt wieder Datteln.
- **Der Korb trägt eine Sorte** (wie bisher): Datteln, Feigen, Beeren, Äpfel und Pilze machen einander Platz (`fruit` und `apples` im Zustand, nicht gespeichert). Im Korb liegen Datteln (`DATE_BASKET_PARTS`) oder Feigen (`FIG_BASKET_PARTS`).
- **Lage:** Trog, Becken, Zelt und Bett im Raster der Karte ans Bett gelegt (`HOMES.sand`), Brunnen, Palmen und Kakteen im Grundriss (`SAND.oasis`, Arten `well`, `palm`, `cactus` in `sandPlan`): alle im Ort Oase außerhalb des Kreises des Zuhauses (6,5 Felder), so treffen sie in keiner Lage der Wüste Bett, Tröge oder Zelt. Karte: Zelt in Apricot, Palmen und Kakteen in Grün, Brunnen in Sandstein, Tröge wie die Tröge der Lichtung (`SAND_MAP`).

### Töne dieser Aufgabe

Keine neuen Töne. Pflücken, Schöpfen (das Plätschern des Entwurfs ist der Schöpf-Ton `sfx.fill`), Füttern und Gießen klingen wie überall, je einmal beim Hineinlaufen; das Rad dreht sich stumm, das Nachwachsen ist stumm, nichts klingt von selbst.

### Gemessen

**Seed-Verschiebung: keine.** Seeds 1–100, die ganze Welt des Kindes (Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava- und Wald-Welt) mit dem Paket und dem Schalter der Wüste, vorher (origin/main) und nachher: jedes Feld außerhalb der Wüste im Fenster ± 130 um die Mitte der Lichtung, die Zahl der Felder der Wüste und alle Betten gleich; innen ändern sich nur die Dinge der Oase (Messung im Container, nicht im Repo). Ohne Schalter derselbe Abdruck. Die Wege bleiben, wie sie waren: Das Zelt ist offen (eine Rückwand verlängerte in Seeds, in denen die Mündung hinter dem Bett liegt, den Weg ins Bett um 1 bis 2 Schritte, gemessen in 383, 537, 558, 287 und 12); Weg-Test und Grundriss-Tests unverändert grün.

**Bildrate** mit `node scripts/measure-sand.ts` am Zeltbett, 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, zwei Läufe, vorher (origin/main) und nachher:

| Ansicht | vorher | nachher |
| --- | --- | --- |
| 3D am Zeltbett, Bilder je s (`render`) | 34,1–34,7 (0,52–0,55 ms) | 28,8–29,1 (0,50–0,51 ms) |
| 2D am Zeltbett, ms je Bild in `draw` | 1,33–1,34 | 1,67–1,68 (60 Bilder je s) |

In 3D kostet allein das Dach des Zelts (ohne Dach 33,9–34,6 Bilder je s, gemessen): eine große Fläche mit Durchblick (`see`) und Schattenwurf, wie das Säulendach der Lava-Welt. Ein erster Stand mit übereinander liegenden Stufen kam auf 22,9–23,5; jetzt zeichnet jede Stufe nur den Streifen, den die nächste nicht deckt (die Bahnen selbst kosten nichts Messbares: ohne Streifen 29,3–29,4). 2D bleibt bei 60 Bildern je s.

**Paketzeile:** Welt-Paket Sand 25,6 KB (26 182 Bytes, vorher 18,5 KB), über der Grenze 18,8 KB, nach der Regel gemessen + 10 % = 28,1 KB (`scripts/verify-bundles.ts`). Vorab gespeichert ohne Three.js 1 298,4 von 1 355,3 KiB (4,2 % Luft): nicht angehoben.

### Nach der Prüfung nachgebessert

- **Halte eben**: Der Halt auf der Lichtung in Seed 1 stand auf Höhe 2 mit Feldern der Höhe 3 südlich davor, die die untere Hälfte des Wagens verdeckten. Jetzt sind alle neun Felder jedes Halts auf der Höhe des Sitzes (`padFree`), sonst nimmt er den nächsten Platz. Geprüft über Seeds 1–30 (im tiefen Lauf 1–100) und die großen Seeds des Traktors (`mitwachsen-segler-traktor.test.ts`); in allen 100 Welten bleibt eine Strecke.
- **Ein Glöckchen je Fahrt**: Das „Huii“ klingt ohne Glöckchen, das Glöckchen C5 nur beim Ankommen (Entwurf „Glöckchen C5 einmal je Fahrt“).
- **Segel von vorn und hinten**: Längs gestellt war es in 2D nach Norden und Süden nur ein Strich. Jetzt steht es schräg aus (aus Quadern je Bahn gestuft, lückenlos), so liegen die Bahnen auch von vorn nebeneinander; in Kurven schwingt es weiter aus oder zurück statt nur zu blähen.
- **Glitzi zu sehen**: Der Korb sitzt links am Mast über dem Kopf der Figur (auf der anderen Seite als das Segel), Glitzi halb so groß statt 0,38: von vorn, hinten und der Seite zu sehen; der Browser-Test prüft je Bild, dass sie im Korb sitzt.
- **Halt des Traktors**: Der Segler rechnet alle Plätze nach, die der Traktor versucht, mit dessen Weg auf der Lichtung, und meidet sie alle; in jeder geprüften Welt ist der echte Halt des Traktors einer davon (in 204429183 nicht der erste, #199).
- **Segel ohne Sprung**: Im Geraden 0 und symmetrisch, beim An- und Abfahren sanft (vorher sprang es am Halt um eine Stufe, und nach rechts reichte es weiter als nach links).
- **Noch nicht**: die gemeinsame Wegsuche der Bodenfahrzeuge (`mitwachsen-ride-ground.ts` für Traktor und Segler, statt der Kopie in mitwachsen-segler-weg.ts); sie berührt den Traktor, den Jonas kennt, und kommt als eigener Schritt (unter Offen). **Seit #235 W10a** liegen Weg und Fahrt der Öffnung des Seglers dort (`mitwachsen-ride-ground.ts`, `mitwachsen-ride-tor.ts`), der Traktor noch nicht.

### Selbst entschieden (nächst am Auftrag)

1. **Offenes Zelt ohne Rückwand.** Das Zuhause liegt im Raster der Karte (das Zelt immer hinter dem Bett, die Kamera schaut aus Süden); liegt die Mündung der Wüste hinter dem Bett, stand eine Rückwand aus sieben Feldern im Weg (1 bis 2 Schritte mehr). Der Entwurf sagt „mit hochgebundenen Seiten“: Darum sind alle Bahnen hochgebunden, fest ist nur die Zeltstange hinten in der Mitte.
2. **Kaktusfeigen an der Oase,** nicht im Kakteengarten: Der Auftrag (#217: „Zuhause: … Datteln und Kaktusfeigen“) legt beides ans Zeltbett; der Kakteengarten im Westen bekommt seine Antwort mit Aufgabe 5 (gießen, eine Blüte geht auf).
3. **Datteln und Feigen in einer Schlange,** eine Frucht nach der anderen, je 4 Minuten wie die Äpfel; sieben Stellen sind nach etwa einer halben Stunde Spielzeit wieder voll.
4. **Apricot statt Orange** für das Zelt und die Decke (Abstand zum Gold mindestens ΔE 15, Test), Datteln in Braun und Bernstein, Feigen Rosa-Orange, Blüten Vanille; kein Rot, kein Gold.
5. **Hinführen kommt mit Aufgabe 5:** Brunnen, Palmen und Kakteen rufen noch nicht als Sehenswürdigkeit (im Entwurf: Brunnen „Plätschern“, Kakteengarten E5, Liste der Orte); wie im Wald, wo die Beerenhecken ihre Rufe mit den Orten bekamen. Sie liegen 7 bis 14 Felder vom Bett, im Bild vom Bett aus zu sehen.

### Offen

- Bildrate in 3D am Zeltbett (29 statt 34 Bilder je s im Container) auf Jonas' Gerät messen, mit Sandbergen und Sturmglocke.
- Hinführen zu Brunnen, Palmen und Kakteen (Aufgabe 5); die eigene Gute Nacht im Zelt (Aufgabe 12: Zelt leuchtet von innen, „Gute Nacht, kleine Oase.“); Vorlieben der Arten für Datteln oder Feigen (Entwurf C) mit den Tieren (Aufgabe 4).
- Mit Jonas ansehen, ob er Datteln und Feigen an Palme und Kaktus erkennt.

### Tests

`worlds/sand/mitwachsen-sand-oase.test.ts` (Grundriss: Brunnen am Wasser, vier Palmen, drei Kakteen, alle im Ort Oase außerhalb des Kreises des Zuhauses, je ein Feld daneben zum Stehen; gebaut in Seeds 1–20 im tiefen Lauf und 140: Zeltstange fest, Unterstand offen, Trog, Becken, Brunnen, Palmen, Kakteen, alles vom Bett erreichbar; Pflege: Datteln und Feigen in den Korb, der Korb trägt eine Sorte, Trog mit Datteln oder Feigen und leer nach `REGROW`, Kanne am Brunnen, Becken voll; Nachwachsen eine nach der anderen, nachts nichts, Neuladen, 3D baut neu, Äpfel getrennt; kaputter Spielstand; Schlafen im Zeltbett; Bild: 2D und 3D dieselben Quader, kein Rot, kein Gold, Dach `see` und gestreift, Palme und Kaktus voll und gepflückt, Rad dreht sich eine Runde und steht bei reduzierter Bewegung still, niedriges Zeltbett, Korb, Kanne, Funken), `worlds/sand/mitwachsen-sand.test.ts` (Zuhause mit Trog, Becken und Zelt; Farben der Karte), `worlds/sand/mitwachsen-sand-plan.test.ts` (Wasserloch ringsum Sand, am Ostufer der Brunnen), `mitwachsen-apfel-zeit.test.ts` und `worlds/wald/mitwachsen-wald-aepfel.test.ts` (Äpfel unverändert), `mitwachsen-sand-live.test.ts` (unverändert).

## Aufgabe 4: Tiere (#217, 22.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-sand-live.test.ts`, Abdrücke unverändert). Zu sehen mit `?entwickler=sand`: In der Wüste wohnen 32 Tiere, je vier von acht Arten (Entwurf Teil C, „Tiere: 8 Arten zu je 4“), alle ab dem ersten Besuch. Gebaut nach dem Muster der Wald-Welt (Aufgabe 4 in docs/games/waldwelt.md).

### Die acht Arten

- **Kern** (`SAND_SPECIES` und `SAND_BEINGS` in `src/data/games/mitwachsen-sand.ts`, in `SpeciesId` und `SPECIES`; `SAND_REGION.animals`, `herd` 4): Name, Ton, Gangart und Trick beim ersten Treffen, ohne Modell. `SAND_BEINGS` sind bis Aufgabe 10 genau die acht Arten; die Erdmännchen-Familie, der Bote, kommt dort dazu und zählt nie in der Leiste.
- **Dopplung:** gegen alle Arten-Listen geprüft, die gebauten Welten samt Boten und die geplanten (Wasserwelt, Pilzwald, Erdmännchen), auch im Namen. Die Grenzfälle des Entwurfs bleiben, wie entschieden: der Fennek als dritter Fuchs, das Chamäleon neben der Eidechse; Wüstenigel und Gecko gibt es nicht.
- **Modelle** (`src/data/games/worlds/sand/mitwachsen-sand-models.ts`, vom Paket eingetragen; Farben nach den Voxel-Skizzen des Entwurfs): Kamel sandbraun mit zwei runden Höckern, langen Beinen und langen Wimpern (das Kamel aus der Tor-Geschichte), Fennek cremeweiß mit riesigen, breiten Ohren (innen Pfirsich; seit dem Review sandgelb), Springmaus sandgelb mit großen Hinterfüßen und langem Schwanz mit dunklem Puschel (seit dem Review aufrecht), Strauß als dunkle Federkugel mit weißem Schwanz auf langen Beinen, der Hals vor der Kugel, Sandflughuhn rund mit buntem Kopf, dunklem Brustband, hellen Tupfen und spitzem Schwanz, Oryx weiß mit braunem Band, braunen Socken, Gesichtsstreifen und kurzen, oben abgerundeten Hörnchen (seit dem Review zwei lange Spießhörner), Klippschliefer als rundes braunes Pelzknäuel mit kleinen Ohren, Chamäleon mit hohem Rücken, kleinem Helm, Kugelaugen und Ringelschwanz. Fein mit Fell (Federn wie Fell), das Chamäleon mit glatter Haut (`lack`); nichts leuchtet; kein Rot, kein Gold (ΔE ≥ 15 von jedem Gold, Test). Kein Modell ragt über das Fragezeichen und das Herz (`labelHeight`, Test).
- **Größe** (`scale`): Kamel 1,6 (das größte), Strauß 1,5, Oryx 1,45; die kleinen größer gezeichnet, damit man sie im Bild erkennt (Springmaus 1,5, Chamäleon 1,35, Fennek und Klippschliefer 1,3, Sandflughuhn 1,25). Seit dem Review der Wüste 1,5-mal so groß (Abschnitt „Review A“ unten).
- **Das Chamäleon wechselt langsam die Farbe** (Entwurf: „die Antwort ist die Farbe“): zehn Farbtöne hin und zurück (Salbeigrün, Blattgrün, Graugrün, Gelbgrün, Sandgelb, helles Apricot), ein Schritt alle 2 s (`TINT_TICKS` 20 Takte), je Tier versetzt, nie schnell, nie bunt blinkend. Dafür neu im Kern: `Species.tints`, `WorldPack.tints` (eingetragen mit `addModels`) und `tintOf` in `mitwachsen-roost.ts`; 2D zeichnet das Modell des Farbtons, 3D baut je Farbton ein Modell (`animalModel` in `mitwachsen-3d.ts`). Bei reduzierter Bewegung wechselt die Farbe weiter (kein Bewegen).
- **Tricks beim ersten Treffen** (Entwurf Teil C, Spalte „Treffen“, `greetPose` in `mitwachsen-greet.ts`, keine Funken): das Kamel senkt den Kopf zum Trinken, hebt ihn und klimpert mit den Wimpern (`drink`), der Fennek lauscht und hopst zweimal nach (`perk`), die Springmaus macht drei Hopser zum Mitzählen (`hops`), der Strauß plustert sich auf und tippelt einmal im Kreis (`fluff`), das Sandflughuhn tunkt die Brust zweimal ein und schüttelt sich (`soak`), der Oryx senkt grüßend den Kopf (`bow`), der Klippschliefer legt sich bäuchlings flach und rollt sich zur Seite (`bask`), das Chamäleon wiegt sich langsam (`sway`). Nie auf das Kind zu.
- **Gangarten:** Kamel und Klippschliefer watscheln, Fennek und Strauß trippeln (`huschen`), die Springmaus springt (`huepfen`), das Sandflughuhn flattert, das Chamäleon robbt, der Oryx geht in kleinen Schritten (ohne Gangart).

### Lieblingsorte

`SAND.animals` in `src/data/games/worlds/sand/mitwachsen-sand.ts`, je Art ein Ort aus dem Grundriss (Aufgabe 2) und ein Platz darin; das erste Tier jeder Art wohnt dort (`spawnsOf` in `worlds/sand/mitwachsen-sand-tiere.ts`, nächster Wohnplatz), die anderen drei verteilt der Seed über die ganze Wüste (`findSpawns`, Salz der Wüste). Kamel am Nordufer des Wasserlochs (dort liegt es nach dem Ritual), Sandflughuhn am Westufer, Fennek auf dem Spurenfeld, Springmaus im Kakteengarten, Strauß am großen Dünenkamm, Oryx an der singenden Düne, Klippschliefer gleich neben dem Sandsteinfelsen (`near: 'sandfels'`), Chamäleon bei den Klangkrügen (die Krüge selbst kommen mit Aufgabe 5). Wohnplätze sind erreichbar, nicht Wiese, nichts darauf, nicht auf der Sandspur und nicht an einem Halt der Dattelbahn.

### Treffen, Leiste, Begegnung

Getroffen wird nach der gebauten Regel: Hineinlaufen, das Tier singt einmal mit seinem Ton, zählt als getroffen (`met`), folgt stumm und zieht auf der Wiese am Zeltbett ein. Die Leiste zeigt in der Wüste ihre acht Arten, getroffen genügt zum Abhaken; damit kann die Öffnung (Aufgabe 10) später zählen. Glitzi (sonst der Funkelfreund) führt zu jeder Art, bis ein Tier von ihr getroffen ist (`MEET_SIGHTS`, je zum nächsten Tier der Art, wo es gerade ist), mit einem leisen Ruf in der Stimme der Art höchstens einmal je Spieltag (`meetScore`, `View2D.score` in `view-2d.ts`). Kein Gold, kein Zeichen auf der Karte.

### Futter und Wasser

Wie im Wald freuen sich alle Tiere zu Hause, wenn Futter in den Trog oder Wasser ins Becken kommt (Hüpfer, Herz; Futter- und Gieß-Ton wie überall). Neu nach dem Entwurf (Teil C, „Futter und Wasser“, in Aufgabe 3 offen geblieben): Mit Datteln im Trog schnappen Kamel, Strauß, Springmaus und Klippschliefer danach (`DATE_EATERS`), mit Kaktusfeigen Sandflughuhn, Chamäleon, Fennek und Oryx (`FIG_EATERS`); kommt Wasser ins Becken, trinken Kamel und Sandflughuhn (`DRINKERS`). Das ist der kurze Schnapp-Hüpfer der Fischfresser (`snaps` in `mitwachsen-gait.ts`, mit der Frucht aus dem Ereignis `feed`), stumm.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Kamel beim Treffen | tiefes Brummen G3 (Dreieck, 0,34 s) | beim Hineinlaufen (gebaute Regel), Folgen und Wohnen stumm |
| Fennek | leises Fiepen E5 (Sinus, 0,1 s, leise) | ebenso |
| Springmaus | „pip“ C5 (Sinus, 0,06 s) | ebenso |
| Strauß | tiefes „Umm“ A3 (Sinus, 0,26 s) | ebenso |
| Sandflughuhn | Gurren D4 (Dreieck, 0,18 s) | ebenso |
| Oryx | weiches „Mmh“ G3 (Sinus, 0,22 s) | ebenso |
| Klippschliefer | weiches Quieken A4 (Sinus, 0,1 s) | ebenso |
| Chamäleon | ganz leises „plopp“ E4 (Sinus, 0,08 s, das leiseste) | ebenso |
| Begegnung einer ungetroffenen Art | dieselbe Stimme, Lautstärke höchstens 0,05 | höchstens einmal je Spieltag, wenn das Kind in Hörweite kommt (`Sight.once`) |

Alle aus der Pentatonik, ohne Gleiten, höchstens 0,4 s, je höher desto leiser; nichts wiederholt sich im Takt. Schnappen nach Datteln, Feigen und Wasser, der Farbwechsel des Chamäleons, Wohnen und Folgen sind stumm. Keine weiteren neuen Töne.

### Gemessen

**Seed-Verschiebung: keine.** Seeds 1–100, die ganze Welt des Kindes (Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava- und Wald-Welt) mit dem Paket und dem Schalter der Wüste, vorher (origin/main) und nachher: jedes Feld im Fenster ± 130 um die Mitte der Lichtung (außerhalb und innerhalb der Wüste), alle Betten und alle Wohnorte von Tieren außerhalb der Wüste gleich; neu sind nur die Wohnorte der 32 Tiere der Wüste (Messung im Container, nicht im Repo). Ohne Schalter derselbe Abdruck (Test).

**Bildrate** mit `node scripts/measure-sand.ts`, 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, zwei Läufe, vorher (origin/main) und nachher. Neu: `SPOT=tiere`, die Figur am Sandsteinfelsen (Lieblingsort des Klippschliefers) und alle 32 Tiere der Wüste dicht um sie herum (der schlimmste Fall; vorher steht dort nur der Fels):

| Ansicht | Ort | vorher | nachher |
| --- | --- | --- | --- |
| 3D, Bilder je s (`render`) | Zeltbett (Oase) | 30,2 (0,43–0,46 ms) | 29,9 (0,46–0,47 ms) |
| 2D, Bilder je s (ms je Bild in `draw`) | Zeltbett (Oase) | 59,8–59,9 (1,61–1,62) | 59,8–59,9 (1,55–1,57) |
| 3D, Bilder je s (`render`) | voller Lieblingsort, 32 Tiere | 43,4–43,5 (0,37 ms) | 32,8–33,0 (0,51 ms) |
| 2D, Bilder je s (ms je Bild in `draw`) | voller Lieblingsort, 32 Tiere | 59,9 (1,08–1,09) | 59,8–59,9 (1,12–1,14) |

An der Oase kostet die Aufgabe nichts Messbares. Mit allen 32 Tieren auf einmal im Bild fällt 3D von 43 auf 33 Bilder je s (so viel wie am Zeltbett): Jedes Tier ist ein feines Modell mit Schatten; `render` selbst bleibt bei 0,5 ms, die Zeit geht in die GPU. Im Spiel stehen selten mehr als eine Handvoll Tiere zugleich im Bild. 2D bleibt bei 60.

**Paketzeile:** Welt-Paket Sand 38,4 KB (39 287 Bytes, vorher 28,8 KB), über der Grenze 31,7 KB, nach der Regel gemessen + 10 % = 42,2 KB (`scripts/verify-bundles.ts`). Kern 265,9 KB von 276,5 KB (3,8 % Luft), vorab gespeichert ohne Three.js 1 314,3 von 1 355,3 KiB (3,0 % Luft): beide nicht angehoben; die nächste Aufgabe hebt den Vorab-Speicher voraussichtlich an (Planzahlen oben).

**Bilder:** jede Art in 2D und 3D an ihrem Lieblingsort und von nah auf ebenem Sand (seitlich und von vorn), dazu das Chamäleon in fünf Farbtönen, im PR (Bilder-Branch `bilder/217-sand-4`). Nach dem ersten Ansehen nachgebessert: die kleinen Arten größer, der Fennek mit breiten Ohren, der Strauß mit langen Beinen und Hals vor der Kugel, das Sandflughuhn dunkler und als Vogel geformt, der Klippschliefer rund, das Chamäleon mit hohem Rücken und deutlichem Ringelschwanz (vorher sah es von der Seite einem Krokodil ähnlich).

### Selbst entschieden (nächst am Auftrag)

1. **Das Chamäleon klingt beim Treffen ganz leise** („plopp“ E4, Lautstärke 0,05, das leiseste der acht). Der Entwurf sagt „Stumm, die Antwort ist die Farbe“, der Auftrag in #217 „ein Ton je Treffen“; nach der gebauten Regel singt jedes Tier beim Treffen einmal, sonst hörte das Kind nicht, dass es das Chamäleon gefunden hat. Seine Antwort ist trotzdem die Farbe: Es wechselt langsam durch zehn Töne.
2. **Kamel und Oryx beide G3** wie im Entwurf: Das Kamel brummt lang im Dreieck, der Oryx kurz und weich im Sinus (jeder Ruf anders, Test).
3. **Farbwechsel immer, nicht nur auf dem Krug:** Der Entwurf („wechselt die Farbe passend zum Krug, den Jonas antippt“) gehört zu den Klangkrügen (Aufgabe 5); bis dahin wechselt das Chamäleon von selbst langsam die Farbe.
4. **Vorlieben für Datteln und Feigen als Schnapp-Hüpfer** wie bei den Fischfressern der Eis-Welt, stumm: kein eigener Ton, kein Futter, das nur manche Tiere satt macht.
5. **Größer gezeichnet** als in echt: Springmaus, Chamäleon, Fennek, Klippschliefer und Sandflughuhn, damit man sie bei der Größe des Spiels erkennt.

### Offen

- Mit Jonas ansehen, ob er jede Art erkennt (besonders Sandflughuhn und Klippschliefer) und ob ihm das Chamäleon mit seinen Farben gefällt.
- Bildrate in 3D mit vielen Tieren auf einmal auf Jonas' Gerät messen.
- Klangkrüge mit dem Chamäleon auf dem Krug (Aufgabe 5), Kamel am Bogen und am Wasserloch nach dem Ritual (Aufgabe 10), Fennek rollt sich zur guten Nacht vor dem Zelt ein (Aufgabe 12).
- Bekannte Punkte zum Aussehen aus Aufgabe 3, nicht Teil dieser Aufgabe: das Bett scheint in 3D vor dem Zelt zu stehen, stufige Kanten in 2D.

### Tests

`worlds/sand/mitwachsen-sand-tiere.test.ts` (Namen und Reihenfolge, Dopplung, Töne, Gangarten, Modelle fein mit Zusatzteilen in der Hülle, Farben ohne Rot und Gold, Aussehen je Art, Fragezeichen über dem Kopf, Farbtöne des Chamäleons; Lieblingsorte in ihren Orten, Seeds 1–20 im tiefen Lauf und 140: alle 32 Tiere auf eigenen erreichbaren Feldern, die ersten an ihrem Ort, Klippschliefer am Felsen, Kamel und Flughuhn am Wasser; jedes Tier lässt sich treffen, singt einmal und folgt stumm; frei umher nie ins Wasser und nie aus der Wüste; ohne Paket und ohne Schalter keine Wohnorte; Spielstand; Leiste; Begegnung; Glitzi führt hin; Ruf; Futter und Wasser), `mitwachsen-greet.test.ts` (Tricks der Wüste, keine Funken), `mitwachsen-gait.test.ts` (Datteln, Feigen, Trinken), `mitwachsen-sand-live.test.ts` (Gegend mit ihren acht Arten, Abdrücke unverändert), `mitwachsen-dev.test.ts` (Glitzi, Pünktchen und der alte Specht zählen die Wüsten-Arten nicht), Browser-Test „Spiel: die acht Tierarten der Wüste, zu sehen, treffen und folgen, ohne Fehler“ (2D und 3D).

## Aufgabe 5: Orte, die antworten (#217, 22.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-sand-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=sand`. Entwurf Teil C „Orte, die antworten“ („Kein Ort bleibt stumm. Jeder antwortet auf das, was Jonas tut.“) und „Alle Töne der Wüste“, gebaut nach dem Muster der Wald-Welt (Aufgabe 5 in docs/games/waldwelt.md); dazu das Hinführen zu Brunnen, Palmen und Kakteen, das Aufgabe 3 hierher verschoben hat.

### Die Orte

Regeln in `worlds/sand/mitwachsen-sand-orte.ts` (`orteBump` beim Hineinlaufen und Antippen; das Antippen läuft hin und hinein; `ORTE_RULES` als `rules.herald`: der Erdmännchenbau, wenn die Figur nah kommt, und was die Handgriffe finden), Bild in `mitwachsen-sand-orte-look.ts` (was still steht, Quader) und `mitwachsen-sand-orte-bild.ts` (was sich bewegt, Körper in 2D und 3D dieselben; Töne). Lagen in `SAND.orte` (src/data/games/worlds/sand/mitwachsen-sand.ts), im Grundriss `sandPlan` als eigene Arten (`jug`, `castle`, `garden`, `burrow`), die Halte als `PlanCell.halt`, Kamm, Gipfel und Tür als `note`. Ein Ereignis für alle Orte (`sandort` mit `ort`, `SandOrt` in mitwachsen-pack-types.ts), gefunden je Ort (`SANDORT_SIGHT` in mitwachsen-sight.ts). Solange ein Ort antwortet, antwortet er nicht noch einmal; gespeichert wird nur die Sandburg. Alles vom ersten Besuch an.

| Ort | Lage | Was das Kind tut | Antwort | Ton |
| --- | --- | --- | --- | --- |
| **Klangkrüge** (`klangkrug`, fest, `note` 0 … 4) | fünf in einer Reihe mit Lücken, drei Felder nördlich vom Platz des Chamäleons | hineinlaufen, antippen | Sand hüpft aus dem Krug; das Chamäleon, das höchstens 6 Felder weit ist, nimmt 6 s lang die Farbe des Krugs an (`holdTint` in mitwachsen-roost.ts, danach wieder langsam reihum) | C4 D4 E4 G4 A4, der tiefste Krug ist der größte |
| **Singende Düne** (Kamm, `note` 1) | der lange Kamm im Nordwesten | darauf laufen | Sandkörner tanzen in einer Welle den Kamm entlang | tief C3 mit G3, höchstens einmal je 30 s (dazu 0 bis 10 s Streuung), sonst still |
| **Kakteengarten** (`gartenkaktus`, fest) | vier runde Kakteen über Eck um den Platz der Springmaus | mit voller Kanne hineinlaufen | die Kanne ist leer, eine rosa Blüte geht oben auf und bleibt bis zum Abend (`bloomOf`, nicht gespeichert) | E5 |
| | | ohne Wasser | die Knospe nickt | still |
| **Sandsteinfelsen** (`sandfels`, seit Aufgabe 2) | fünf Felder im Nordosten | antippen | Sand rieselt vom Felsen | Echo der letzten Note (Krug oder Düne; sonst G4), leiser und 0,2 s später |
| **Sandburg** (`sandburg`, fest) | Sandburg-Platz im Ring | antippen | das Förmchen klopft, die Burg wächst um einen Turm (höchstens drei, der dritte mit Palmblatt-Fähnchen, `packs.sand.burg`); voll wackelt das Fähnchen | Klopfen (G3 kurz), voll leiser |
| **Erdmännchenbau** (`erdbau`, fest) | bei der Oase | näher als 2 Felder kommen oder antippen | drei Erdmännchen ploppen nacheinander aus den Löchern, schauen und tauchen ab | Pfiff G4 nach C5, höchstens zweimal je Tag, 30 s auseinander, sonst still |
| **Dünen** | große Düne und vier kleine | hinaufsteigen | ein wenig Sand stiebt um die Füße | still |
| **Gipfel der großen Düne** (`note` 2) | innen auf der großen Düne | hinaufsteigen | eine Glitzerspur in Vanille, Rosa und Himmelblau zieht zur Pyramide | still |
| **Feuerschalen** (`feuerschale`, Platzhalter) | Pyramiden-Vorplatz | dagegenlaufen | ein wenig Sand pustet aus der leeren Schale (angezündet wird mit Aufgabe 11) | still |
| **Schlafende Tür** (Pyramide mit `note` 1) | gleich hinter der Türnische | antippen | Sand rieselt in großen dunklen Körnern aus der Fuge über dem Kopf der Figur, an der ganzen Front, die meisten an den Seiten neben ihr | tief C3, höchstens zweimal je Tag, danach still |
| **Halte der Dattelbahn** (`dattelhalt`, begehbar, Platzhalter bis Aufgabe 8) | Oase, Rutsche, Vorplatz | darauf treten | vier Datteln springen in hohen Bögen vom Schild und landen links und rechts neben der Figur | still |
| **Schöpfrad-Brunnen** (seit Aufgabe 3) | Wasserloch | mit voller Kanne hineinlaufen | das Rad dreht sich eine Runde, Tropfen fallen (leer: schöpfen wie gebaut) | Plätschern |
| **Wasserloch** | Oase | mit voller Kanne ans Wasser | Tropfen springen | still |
| **Dattelpalmen, Kakteen der Oase** (seit Aufgabe 3) | Oase | gepflückt hineinlaufen | ein paar Wedel bzw. Blüten fallen (voll: pflücken wie gebaut) | still |
| **Futtertrog, Wasserbecken** (`oasentrog`, `oasenbecken`, seit Aufgabe 3) | am Zeltbett | mit leeren Händen hineinlaufen | im Trog hüpfen ein paar Dattelkrümel, im Becken springen Tropfen ringsum auf (mit Futter bzw. voller Kanne: füllen wie gebaut) | still |
| **Spurenfeld** (`SAND.places.spurenfeld`, Wohnort des Fenneks) | Mitte des Rings | darüber laufen | hinter der Figur und jedem Tier bleiben Fußspuren im Sand, die langsam verwehen (Stiefel, Hufe von Kamel und Oryx, Tatzen, Hoppelspur, Krallen; `worlds/sand/mitwachsen-sand-spuren.ts`, generisch `mitwachsen-footprints.ts` wie die Eis-Welt); überall auf dem Sand der Wüste ebenso, nicht auf Weg, Pflaster und Wasser; bei reduzierter Bewegung verschwinden sie in Stufen | still |

- **Glitzi führt hin** (`ORTE_SIGHTS`, im Paket eingetragen): zum Brunnen, zur Dattelpalme und zum Kaktus der Oase, die dem Bett am nächsten sind (Hinführen aus Aufgabe 3, wie zu den Beerenhecken des Walds), zum tiefsten Klangkrug, zur singenden Düne, zum Sandsteinfelsen, zur Sandburg und in den Kakteengarten, je bis zum ersten Ereignis (`SANDORT_SIGHT`: Schöpfen oder Rad am Brunnen, Datteln, Feigen, Krug, Düne, Echo, Burg, Blüte oder Knospe). Der Ruf ist der eigene Klang (Entwurf „Sehenswürdigkeiten rufen“: Brunnen Plätschern, Düne C3, Krüge C4, Felsen Echo, Sandburg Klopfen, Kakteengarten E5); Palme und Kaktus rufen still, den Ton spielt das Pflücken (`fundStep`-Muster: `ORTE_RULES` meldet `schoepfen`, `datteln`, `feigen`, nur in der Wüste). Nicht hingeführt wird zum Erdmännchenbau (dort wohnt der Bote, Aufgabe 10), zu Dünen und Gipfel (die Rutsche lockt mit Aufgabe 6), zu Feuerschalen und Tür (Aufgabe 11) und zu den Halten (Aufgabe 8).
- **Kein Rot, kein Gold.** Die Krüge tragen die Farbtöne des Chamäleons (Salbeigrün, Blattgrün, Gelbgrün, Sandgelb, helles Apricot), Schmuck in Vanille. Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Ort), die Töne bleiben.
- **Kulisse** (antwortet nicht selbst, mit Grund im Test „jedes Ding der Wüste antwortet selbst oder steht mit Grund in der Kulisse“): Sandberge (Rand-Antwort Sandrinnsal), die Pyramide außer der Tür (Wahrzeichen, Aufgabe 11), Zeltstange und Bett. Jeder Ort des Grundrisses (`SAND.places`) antwortet (Test „jeder Ort des Grundrisses antwortet“, das Spurenfeld mit Spuren).

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Klangkrüge | C4 D4 E4 G4 A4 (Sinus 0,32 s, leise die Oktave darüber) | je Antippen |
| Singende Düne | C3 mit G3 (Sinus 0,9 s, höchstens 0,06) | zu Fuß auf dem Kamm höchstens einmal je 30 s, mit Streuung (aus der Bahn: Aufgabe 8) |
| Blüte im Kakteengarten | E5 (Sinus 0,18 s) | je Gießen |
| Echo am Sandsteinfelsen | die letzte Note leise (0,025), 0,2 s später | je Antippen |
| Sandburg | Klopfen G3 (Dreieck 0,07 s), voll leiser | je Antippen |
| Erdmännchenbau | Pfiff G4 nach C5 (Sinus 0,22 s) | höchstens zweimal je Tag, mindestens 30 s auseinander |
| Schlafende Tür | C3 (Sinus 0,8 s) | höchstens zweimal je Tag |
| Brunnen mit voller Kanne | Plätschern: C6 nach A5, A5 nach G5 (Sinus, ganz leise) | je Hineinlaufen |
| Dünen, Gipfel, Feuerschalen, Halte, Wasserloch, Palme, Kaktus, Trog, Becken, Spuren, Knospe, Köpfe ohne Pfiff, Tür ab dem dritten Mal | still | – |

Alle aus der C-Pentatonik, höchstens einer je Antwort (alle Teile beginnen in den ersten 0,25 s), höchstens 0,9 s, Lautstärke höchstens 0,06; nur auf Hineinlaufen oder Antippen, nichts von selbst: 10 Minuten Stillstand am Zeltbett und am Erdmännchenbau ergeben kein Ereignis der Orte (Test).

### Gemessen

**Seed-Verschiebung: keine.** Seeds 1–100, die ganze Welt des Kindes (Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava- und Wald-Welt) mit dem Paket und dem Schalter der Wüste, vorher (origin/main) und nachher: jedes Feld außerhalb der Wüste im Fenster ± 130 um die Mitte der Lichtung, die Zahl der Felder der Wüste, alle Betten und alle Wohnorte von Tieren außerhalb der Wüste gleich; innen ändern sich nur die neuen Orte (Messung im Container, nicht im Repo). Ohne Schalter derselbe Abdruck (Test). In der Wüste wohnen drei der vier Tiere jeder Art weiter, wo der Seed sie hinlegt; wo jetzt ein Ort steht, rücken sie auf den nächsten freien Platz.

**Bildrate** mit `node scripts/measure-sand.ts`, 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, zwei Läufe, vorher (origin/main) und nachher. Neu: `SPOT=kruege`, die Figur neben dem mittleren Klangkrug, das Chamäleon auf der anderen Seite, alle 1,3 s tippt sie den Krug an (Sand hüpft, das Chamäleon wechselt die Farbe; vorher dasselbe ohne Krüge am Platz des Chamäleons). Der volle Lieblingsort (`SPOT=tiere`, 32 Tiere) bleibt der schlimmste Fall:

| Ansicht | Ort | vorher | nachher |
| --- | --- | --- | --- |
| 3D, Bilder je s (`render`) | Zeltbett (Oase) | 28,9–29,0 (0,59 ms) | 29,1 (0,56 ms) |
| 2D, Bilder je s (ms je Bild in `draw`) | Zeltbett (Oase) | 59,8–59,9 (1,59–1,82) | 59,8–59,9 (1,46–1,47) |
| 3D, Bilder je s (`render`) | Klangkrüge, Antippen alle 1,3 s | 50,2–50,4 (0,50–0,52 ms) | 48,5–48,8 (0,46–0,47 ms) |
| 2D, Bilder je s (ms je Bild in `draw`) | Klangkrüge, Antippen alle 1,3 s | 59,8–59,9 (1,05–1,08) | 59,8–59,9 (1,04–1,06) |
| 3D, Bilder je s (`render`) | voller Lieblingsort, 32 Tiere | 31,6–31,7 (0,65–0,66 ms) | 31,4–31,5 (0,64–0,65 ms) |
| 2D, Bilder je s (ms je Bild in `draw`) | voller Lieblingsort, 32 Tiere | 59,9 (1,07–1,09) | 59,9 (1,09–1,11) |

Die Orte kosten nichts Messbares; an den Krügen 3D gut 1,5 Bilder je s für die Körner, die Krüge und das Chamäleon im Bild. Ein erster Lauf am vollen Lieblingsort streute stark (vorher 30,5–31,5, nachher 26,2–29,2, die Zeit in `render` 0,65–0,72 gegen 0,85–0,89 ms); wiederholt in umgekehrter Reihenfolge waren beide gleich (Tabelle). 2D bleibt bei 60.

**Nach dem Review (Fußspuren, Tröge, Halt und Tür deutlicher)**, nur nachher gemessen wie oben: Zeltbett 3D 29,1–29,4 (0,55–0,58 ms), 2D 59,9 (1,47–1,50 ms); voller Lieblingsort, 32 Tiere, die alle Spuren in den Sand treten: 3D 31,0–31,3 (0,64–0,69 ms), 2D 59,9 (1,18–1,22 ms statt 1,09–1,11). Die Spuren kosten in 2D gut 0,1 ms je Bild am vollen Lieblingsort, sonst nichts Messbares.

**Paketzeile:** Welt-Paket Sand 53,9 KB (55 190 Bytes, vorher 38,4 KB), über der Grenze 42,2 KB, nach der Regel gemessen + 10 % = 59,3 KB (`scripts/verify-bundles.ts`). Kern 266,1 KB von 276,5 KB (3,8 % Luft, nicht angehoben). Vorab gespeichert ohne Three.js 1 329,5 KiB von 1 355,3 KiB (1,9 % Luft): nach der Regel angehoben auf gemessen + 10 % = 1 462,5 KiB (`PRECACHE_BUDGET` in `scripts/verify-pwa.ts`). Nach dem Review mit den Fußspuren (dazu die mit der Eis-Welt geteilten Stücke `mitwachsen-footprints`, `mitwachsen-footprints-3d`, `mitwachsen-tracks`) 60,3 KB (61 712 Bytes), über der Grenze, nach der Regel gemessen + 10 % = 66,3 KB; vorab gespeichert ohne Three.js 1 331,1 KiB von 1 462,5 KiB.

**Bilder:** jeder Ort mitten in seiner Antwort, in 2D und 3D von nah (Figur daneben), im Bilder-Branch `bilder/217-sand-5`. Nach dem ersten Ansehen nachgebessert: die Figur steht seitlich (vorn verdeckte sie den Ort), Sandkörner dunkler und größer (auf dem Sand kaum zu sehen), Krüge größer und mit Henkel, Türme der Sandburg höher mit Zinnen, die Erdmännchen schauen mit dem Oberkörper aus dem Loch (vorher nur ein Höcker), die Glitzerspur bunter, der Sand der Tür rieselt an ihrer Front. Nach dem Review (`orte-4` bis `orte-6`): die Datteln am Halt springen vom Schild neben die Figur (vorher verdeckte sie sie), an der Tür rieseln größere dunkle Körner an der ganzen Front über dem Kopf der Figur, die Figur steht seitlich am Felsen; neu: Wasserloch mit voller Kanne, gepflückter Kaktus, Knospe ohne Wasser, Futtertrog und Wasserbecken mit leeren Händen, Fußspuren auf dem Spurenfeld und der Funkelfreund, der zum Brunnen führt.

### Selbst entschieden (nächst am Auftrag)

1. **Glitzerspur statt Glitzi auf dem Gipfel.** Der Entwurf sagt „Glitzi landet und zeigt zur Pyramide“. Glitzi fliegt als Begleiter im Paket der Wolkenwelt; sie vom Paket der Wüste aus landen zu lassen, griffe in ihren Flug ein. Darum zieht vom Gipfel still eine Glitzerspur in ihren Farben zur Pyramide (ohne Ton wie im Entwurf).
2. **Halte der Dattelbahn als Bohle mit Schild** (Platzhalter bis Aufgabe 8, begehbar, ihr Platz bleibt `keep`): darauf treten lässt still Datteln hüpfen. Die Glocke G4 des Entwurfs gehört zur Bahn und kommt mit ihr.
3. **Die Sandburg wird gespeichert** (`packs.sand.burg`, wie das Steinmännchen der Lava-Welt), alles andere nicht: Wer gebaut hat, findet seine Burg wieder; voll antwortet sie mit dem Fähnchen.
4. **Die Blüte bleibt bis zum Abend** (`late`) oder bis zum nächsten Tag (`dayStart`), nicht gespeichert; nach dem Neuladen ist sie wieder Knospe.
5. **Die singende Düne tanzt auch still:** Zwischen zwei Summtönen antwortet der Kamm mit den tanzenden Körnern ohne Ton, damit er nie stumm bleibt; der Ton kommt höchstens alle 30 s mit Streuung (kein Takt).
6. **Die Tür antwortet schon jetzt** (Entwurf Teil D, „Die schlafende Tür“), weil die Türnische seit Aufgabe 2 erreichbar ist; das Modell der Tür mit dem Skarabäus kommt mit Aufgabe 11.
7. **Erdmännchen schon jetzt im Bau:** Die drei Köpfe sind nur Bild (keine Tiere, kein Treffen); die Familie als Bote kommt mit Aufgabe 10.
8. **Ein Ereignis für alle Orte** (`sandort`) statt je Ort einer Art wie im Wald: so wächst der Kern nur um eine Zeile in `PACK_TYPES` und `PACK_ONLY_TYPES`; gefunden wird je Ort über `SANDORT_SIGHT`.
9. **Tröge antworten auch mit leeren Händen** (anders als im Wald, wo Trog und Becken Kulisse sind): Der Auftrag nennt die Tröge unter den Orten, die nach Antwort aussehen. Mit leeren Händen hüpfen still Dattelkrümel im Trog bzw. springen Tropfen im Becken; füllen bleibt der Handgriff des Kerns.
10. **Fußspuren überall auf dem Sand**, nicht nur auf dem Spurenfeld (Entwurf Teil C: „Spurenfeld: läuft, Spuren bleiben und verwehen langsam“): Sand nimmt überall Abdrücke, so wirkt das Spurenfeld nicht wie eine Insel. Die Logik der Eis-Welt (Läufer, 2D-Zeichnung, 3D-Mesh) liegt dafür generisch in `mitwachsen-footprints.ts` und `mitwachsen-footprints-3d.ts` (nur Pakete importieren sie); die Eis-Welt nutzt sie mit denselben Werten wie vorher (ihre Tests unverändert grün). Still, wie im Schnee.

### Offen

- Mit Jonas ansehen, ob er die Krüge als Krüge erkennt (Quader von schräg oben wirken leicht wie gestufte Töpfe) und ob das Chamäleon mit der Farbe des Krugs auffällt.
- Die Glocke der Halte (Aufgabe 8), die Rutsche auf der großen Düne (Aufgabe 6), Feuerschalen und Tür mit Skarabäus (Aufgabe 11), die Erdmännchen als Bote (Aufgabe 10).

### Tests

`worlds/sand/mitwachsen-sand-orte.test.ts` (Grundriss: jeder Ort an seinem Platz, fest oder begehbar, Lieblingsorte frei, Kamm, Gipfel und Tür mit ihrer Note; Seeds 1–20 im tiefen Lauf und 140: jeder Ort da und vom Zeltbett erreichbar; **kein stummer Platz**: jeder feste Ort antwortet beim Hineinlaufen oder Antippen, ohne Anstoßen, auf begehbare läuft die Figur hinein; jedes Ding der Wüste antwortet oder steht mit Grund in der Kulisse; jeder Ort des Grundrisses (`SAND.places`) antwortet, das Spurenfeld mit Fußspuren; Fußspuren im Sand in warmem Schatten, kein Gold, nicht auf Weg und Wasser; einmal je Mal; Krüge mit Ton und Farbe des Chamäleons; singende Düne höchstens alle 30 s, nie im festen Abstand; Kakteengarten; Echo; Sandburg gespeichert, kaputter Spielstand; Erdmännchenbau mit Pfiffen je Tag; Tür; gefunden aus den Handgriffen; Hinführen und Rufe; Töne in der Pentatonik und in dieser Liste; 10 Minuten Stille; Bild: Dinge im Feld, kein Rot, kein Gold, Körper still bei reduzierter Bewegung), angepasst: `mitwachsen-sight.test.ts` (das Paket der Wüste in der Liste, `SANDORT_SIGHT`), `worlds/sand/mitwachsen-sand.test.ts` (Farben der Karte), `worlds/sand/mitwachsen-sand-berg.test.ts` (Sandfahnen unter den Körpern des Pakets), `worlds/wald/mitwachsen-wald-toene.test.ts` (das neue Ereignis). Browser-Test „Spiel: Orte der Wüste antworten, Krug, Sandburg, Kakteengarten, Düne und Erdmännchen, ohne Fehler“ (2D und 3D, `e2e/smoke.spec.ts`).

## Aufgabe 6: Dünenrutsche (#217, 22.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-sand-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=sand,fahrt` (die Fahr-Engine lädt sonst nach, sobald die Figur nah am Startplatz steht). Entwurf Teil C „Rutsche: die Dünenrutsche“ (Skizze 6: „Geriffelter Sand, keine Mittellinie, nur bergab“; Aufstieg über eine Treppe aus Sandsteinplatten auf der Rückseite, oben eine runde Palmblatt-Schale, zwei weite Bögen), gebaut nach dem Muster der Baumrutsche der Wald-Welt (#168 Aufgabe C4, seit #175 D5 auf dem Bogen-Modul) und der Obsidianrutsche der Lava-Welt.

### Gebaut

- **Die große Düne ist ein runder Hügel** (`SAND.hill`, `hillAt` in `worlds/sand/mitwachsen-sand.ts`): je Ring ihrer Ellipse eine Stufe höher, der Gipfel drei Stufen über dem Sand (Stufen höchstens eins, rundum begehbar; bis Aufgabe 5 war sie überall eine Stufe hoch, darauf ließe sich nicht rutschen). Auf der Rückseite führt eine **Treppe aus Sandsteinplatten** (`duenenstufe`, sechs begehbare Felder, je zwei flache Platten) gerade hinauf bis an den Startplatz.
- **Die Bahn** (`SAND.slide`: vom Gipfel `[25, −57]` über `[25, −60]` und `[23, −66]` bis `[23, −69]`; `slideLaid` in `worlds/sand/mitwachsen-sand-rutsche-place.ts`): die Felder unter dem gemeinsamen Bogen (`bendStair`, die ersten zwei Felder fest und gerade), eine S-Form aus zwei weiten Bögen, engster Halbmesser 4,0 Felder (Regel `ROUND` 3), 12,2 Felder lang, 15 Felder, in jeder Lage des Tors dieselbe Form. Der **Startplatz** (`duenenrutsche` mit `note` 0) bleibt begehbar wie der Gipfel: darauf liegt auf einer Sandsteinplatte die Schale. Die **Rinne** (`duenenrutsche` mit `note` 1 …, fest) ist in die Düne gegraben: Jedes Feld liegt so hoch, dass der Boden der Rinne mindestens `BED` über ihm liegt (`fieldHeight`), unten läuft sie auf einem flachen Sandrücken über dem Sand aus. Am Fuß das **Sandkissen** (`duenenkissen`, begehbar), zwei bis vier Felder vor dem Halt der Dattelbahn an der Rutsche.
- **Fahren** (`worlds/sand/mitwachsen-sand-rutsche.ts`, `RIDES` `'duenenrutsche'`, nur bergab: `slide`, `perch`; `rules.more`): Ein Schritt vom Gipfel in die Schale oder Antippen (bis 4 Felder) setzt das Kind hinein, ein gehaltener Pfeil stupst nur an; in den ersten 2 s (seit dem Review der Wüste: in der ersten Sekunde) steigt ein Pfeil zurück wieder aus. Höhe nur im Bild (`slideZAt`): oben auf der Platte, unten auf dem Kissen, dazwischen geschwungen wie eine Düne (`profileAt`, am steilsten 20°). Gemeinsame Glättung wie die Baumrutsche: die Rinne samt Höhe als Weg (`RideRoute.seen`), sanft an- und auslaufen (`EASE` 3,5, seit dem Review 2), `pace` 0,5, keine feste Dauer. Unten steigt die Figur gerade weiter neben dem Kissen aus (`footSeats`), die Schale liegt wieder oben. Unten antwortet die Rutsche still (`Vehicle.foot`): gegen die Rinne ein Hüpfer und ein Herz, auf dem Kissen stiebt Sand. Glitzi lockt bis zur ersten Fahrt zur Schale (`haltSight`), landet dabei nie auf dem Startplatz (dort deckte er die Schale zu, `fits` in `worlds/wolken/mitwachsen-drache.ts`; Tiere meiden ihn ohnehin, er ist der Halt) und sitzt unterwegs vorn rechts in der Schale neben der hochgebogenen Spitze (`SCHALE_SPARE`; seit dem Review vorn auf dem Rand rechts der Spitze, größer, der Kopf wie eine Galionsfigur über die Spitze hinaus): vor dem Kind und ein Stück neben ihm, so sieht man ihn von vorn, von der Seite und von hinten.
- **Bild** (`worlds/sand/mitwachsen-sand-rutsche-look.ts`, Modell `src/data/games/worlds/sand/mitwachsen-sand-rutsche-model.ts`), in 2D und 3D dieselben Quader je Feld: die Rinne als feines Modell genau längs des Bogens (glatte Bänder, `bandSheets`, jede Ecke auf der Höhe, die auch die Fahrt liest): ein Boden aus hellem, glattem Sand, zwei weiche Sandwälle, quer darüber kurze, flache Riffeln in weiten, ungleichen Abständen, kaum dunkler als der Boden und als kleine Welle geknickt (**keine Mittellinie**, keine Sprossen); darunter ein Sandrücken: Sand unter Boden und Wällen bis knapp unter den tiefsten Punkt des Bodens je Feld, außen beiderseits eine Flanke aus Sand, die von den Wällen schräg bis auf das Feld abfällt (je Feld nur über dem eigenen Feld, wie die Rinne); der Startplatz als Sandsteinplatte, das Kissen als flacher Haufen hellen Sands. Die **Palmblatt-Schale**: ein großes Palmblatt zur Schale gebogen (Boden mit hellen Rippen, niedriger Rand, vorn die Spitze hochgebogen, hinten der Stiel aus Palmholz), bis zur ersten Fahrt mit goldenem Rand (Aktion, wie die Matte der Baumrutsche). Sie gleitet nach der glatten Uhr (`ridePos`) genau auf dem Bogen, mit stufenlosem Kurs; die 2D-Kamera folgt ihr ohne Sprung an den Stufen der Düne (`rise`). Hinter ihr **rieselt Sand**: fünf Körner in ihrer Spur, leicht zur Seite versetzt, sie hüpfen sacht (nur während sie gleitet, nicht bei reduzierter Bewegung und „Kamera bewegen: aus“). Bei reduzierter Bewegung springt die Schale in festen Bildern alle 2 Felder. Auf der Karte Rinne und Startplatz im Ton der Sandwälle, die Treppe in Sandstein. Kein Rot, kein Aktionsgold außer am Rand der Schale.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Losrutschen | ein weicher, gleitender Ton G5 hinab zu C5 (Sinus, 0,03, 1,1 s), wie Sand, der abwärts rauscht | einmal je Fahrt |
| Einsteigen, Aussteigen, Anstoßen, Kissen, unterwegs | still (Hüpfer, Herz, stiebender Sand) | – |

Das Signal in `RIDES` (G5 D5 C5) ist eigen und gleicht keinem Ruf eines Tiers; gespielt wird davon nur das Gleiten. Der Entwurf nannte „Sandrauschen abfallend, unten ein weicher Plumps“; der Auftrag will einen sanften Ton, darum bleibt das Ankommen still (Sand stiebt).

### Gemessen

**Seed-Verschiebung: keine außerhalb der Wüste.** Im Repo geprüft (`worlds/sand/mitwachsen-dattelbahn-seeds.test.ts`): dieselbe Welt des Kindes mit Schalter und allen Paketen samt Wüste mit und ohne Bohlengleis, Seeds 1 und 140 (im tiefen Lauf dazu 320 und 628); außerhalb der Wüste jedes Feld im Fenster ± 130, alle Betten und alle Wohnorte draußen gleich. Dazu einmal gemessen: Seeds 1–100, die ganze Welt des Kindes (Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava- und Wald-Welt) mit dem Paket und dem Schalter der Wüste, vorher (origin/main) und nachher: jedes Feld außerhalb der Wüste im Fenster ± 130, die Zahl der Felder der Wüste, alle Betten und alle Wohnorte von Tieren außerhalb der Wüste gleich (Messung im Container, nicht im Repo). Ohne Schalter derselbe Abdruck (Test). In der Wüste wohnen 460 der 3 200 Tiere (Seeds 1–100, 32 je Welt) an einem anderen Platz: Rinne und Treppe nehmen Wohnplätze weg, die übrigen Plätze rücken in der Liste, aus der der Seed zieht. Die Wüste kennt das Kind noch nicht.

**Fahrt** (Seed 1; die Bahn ist in jeder Welt gleich): 4,5 s hinab (45 Takte; Baumrutsche 3,9 s für 10 Felder, Obsidianrutsche 5,6 s), schnellstens 5,1 Felder je s längs der Rinne samt Höhe (Baumrutsche 5,0, Seilzug 5,1), je Bild von 50 ms höchstens 0,06 Drehung (Guard 0,12), 3 Blöcke hinab (von 4,1 auf 1,12), am steilsten 20°.

**Im echten Spiel Bild für Bild** (Seed 1, gebaute Seite, Chromium im Container, echte Uhr, je `requestAnimationFrame` die Lage der Schale): 2D 270 Bilder in 4,48 s, 3D 250 Bilder in 4,48 s; nie bergauf, Kurs je Bild höchstens 0,023 bzw. 0,025; still steht sie nur in den ersten 8 Bildern beim Anfahren (Tempo fast null). Das Tempo von Bild zu Bild schwankt mitten in der Fahrt im Mittel um 17 bis 19 % (Zeitpunkte der Bilder im Container); die Obsidianrutsche im selben Aufbau 18 bis 20 %, also wie bei den anderen Rutschen. Im Browser-Test je 0,2 s abgetastet (`sampleRide`) ohne Sprung, in 3D stufenlos.

**Bildrate** mit `node scripts/measure-sand.ts`, neu `SPOT=rutsche` (die Figur oben auf dem Gipfel, sie rutscht immer wieder hinab; vor Aufgabe 6 steht sie dort auf dem Gipfel ohne Rutsche; mit `STILL=1` nur im Stand vor der Schale), 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, zwei Läufe:

| Ansicht | vorher (Gipfel, ohne Rutsche) | nachher, im Stand vor der Schale | nachher, beim Rutschen |
| --- | --- | --- | --- |
| 3D, Bilder je s (`render`) | 39,1–39,3 (0,43–0,46 ms) | 34,5 (0,47–0,49 ms) | 33,0–33,2 (0,57–0,61 ms) |
| 3D, Abstand der Bilder p50/p95 | 33,3 / 33,4 ms | 33,3 / 33,4 ms | 33,3 / 33,4 ms; nur die Bilder beim Gleiten (197): p95 33,4, längstes 33,5–50 ms |
| 2D, Bilder je s (ms je Bild in `draw`) | 59,9 (1,17–1,20) | – | 59,8 (1,44–1,45); beim Gleiten p95 16,7–16,8 ms |

Nach dem Review (Flanken und Sand unter der Rinne, Riffeln, Glitzis Platz; zwei Läufe je Ansicht): 3D beim Rutschen 32,1–32,3 Bilder je s (0,55–0,61 ms in `render`), p50/p95 33,3/33,4 ms, beim Gleiten p95 33,4 ms, längstes 50 ms; 2D 59,8–59,9 Bilder je s (1,48–1,49 ms je Bild in `draw`, vorher 1,44), beim Gleiten p95 16,7–16,8 ms.

In 3D liegen p50 und p95 vorher wie nachher bei 33,3/33,4 ms (Software-WebGL zeichnet jede Bewegung mit 30 Bildern je s); vorher kamen im Stand manche Bilder schneller, weil sich nichts bewegt (nachher lockt Glitzi zur Schale). Beim ersten Einsteigen eines Laufs gibt es einmal ein Bild von 133 ms, während das Kind sitzt (die Schale mit Kind wird gebaut), beim zweiten nicht; beim Gleiten nie über 50 ms. 2D bleibt bei 60 Bildern je s, die Rutsche kostet dort gut 0,25 ms je Bild.

**Paketzeile:** Welt-Paket Sand 92,5 KB (94 763 Bytes, vorher 60,3 KB), über der Grenze 66,3 KB: Die Rutsche bringt das gemeinsame Bogen-Modul mit (bend, curve, bend-stair, bend-pose, band-fine, ribbon), wie die Regenbogenrutsche das Paket der Wolken. Nach der Regel gemessen + 10 % = 101,8 KB (`scripts/verify-bundles.ts`). Vorab gespeichert ohne Three.js 1 340,4 KiB von 1 462,5 KiB, nicht angehoben.

**Bilder:** Startplatz mit Schale, sechs Bilder der Fahrt und unten, in 2D und 3D, Seeds 1 (die Rutsche geht nach rechts) und 140 (zur Kamera), im Bilder-Branch `bilder/217-sand-6`. Nach dem ersten Ansehen nachgebessert: die Treppe aus Platten statt grauem Pflaster (Pflaster sah aus wie Stein), die Riffeln heller, schmaler und in ungleichen Abständen (gleichmäßig dunkel sahen sie aus wie die Sprossen einer Leiter), Glitzi größer und höher auf dem Rand der Schale (tiefer saß er im Blatt verborgen). Nach dem Review (zweite Runde, neue Bilder im selben Branch): Glitzi saß rechts neben dem Kind in dessen Schatten (zur Kamera hin verdeckt, von der Seite ein kleiner Fleck), jetzt vorn rechts an der Spitze; die Rinne sah unten noch aus wie ein Brett auf Blöcken mit Sprossen, jetzt Riffeln kaum sichtbar und Flanken aus Sand; vor der ersten Fahrt stand Glitzi auf dem Startplatz und deckte die goldene Schale zu, jetzt landet er daneben.

### Selbst entschieden (nächst am Auftrag)

1. **Die große Düne wird ein Hügel mit drei Stufen.** Eine Stufe hoch (Grundriss aus Aufgabe 2) gäbe nur einen Block Gefälle; der Entwurf zeigt eine Treppe hinauf und zwei weite Bögen hinab. Die Form der Wüste (Felder, Raum, Lage) bleibt; nur die Höhen der großen Düne ändern sich.
2. **Die Rinne ist gegraben, nicht aufgeständert:** Statt Pfosten wie an der Baumrutsche liegt unter der Rinne Sand; ihre Felder sind fest (man läuft nicht hinein, man stupst sie an), der Startplatz und das Kissen sind begehbar. Die Rinne zeichnet jedes Feld nur über sich selbst (an der Kante genau geschnitten), so schwebt nichts über einer höheren Stufe.
3. **Glitzi sitzt mit** (`perch`, wie bei Baum- und Obsidianrutsche) statt nebenher zu fliegen (Entwurf: „Glitzi fliegt nebenher“): Der Auftrag lässt beides zu; so bleibt er sicher im Bild und nutzt den Platz `spare`, den die Fahr-Engine für Rutschen kennt.
4. **Kein Aussteigen per Antippen unterwegs:** Rutschen halten nur an ihren Halten (Muster seit #168 C5, nur Rundfahrten halten); unterwegs angetippt gleitet die Schale weiter bis ins Kissen.
5. **Ein Ton statt Rauschen und Plumps** (siehe Töne).
6. **Antippen von unten** steigt ein wie bei der Obsidianrutsche, wenn die Figur höchstens 4 Felder vom Startplatz steht (auch vom Fuß des Gipfels): Das Kind sitzt dann oben in der Schale.

### Offen

- Mit Jonas ansehen, ob er die Treppe auf der Rückseite findet (Glitzi führt zur Schale) und ob ihm 4,5 s schnell genug sind.
- Der Hügel der großen Düne ist aus ganzen Stufen (wie alle Dünen innen); runder wird er mit den offenen Punkten zu Hang und Kanten.
- Das einmalige Bild von 133 ms beim ersten Einsteigen in 3D auf dem Gerät ansehen. Nach dem Review nachgemessen (`SPOT=rutsche`, zwei Läufe: wieder 133,4 ms) und untersucht: Es ist **nicht** der Bau des Modells mit Kind. Das Modell braucht 1 bis 2 ms; vorab gebaut und ein Bild lang winzig gezeichnet (Versuch `RideBody.warm` nah am Startplatz) kam beim Einsteigen kein Modell, keine Geometrie und kein Shader neu dazu, und das lange Bild blieb gleich, darum ist der Versuch nicht im Code. Ohne Schatten, ohne Schattenflecken, ohne Herz und Funken, ohne Ton und ohne Sitz im 3D-Bild bleibt es ebenso. Laut Trace steht der Hauptfaden 133 ms in `ReadPixels`, während der GPU-Prozess das Bild fertig rechnet (`ContextVk::finishInternal`, Software-WebGL im Container); JavaScript braucht in dem Bild nur wenige ms. Beim zweiten Einsteigen gibt es das Bild nicht. Auf einem Gerät mit echter GPU messen.

### Tests

`worlds/sand/mitwachsen-sand-rutsche.test.ts` (neu: Eintrag, Signal, im Paket, Glitzi lockt bis zur ersten Fahrt; Farben, Gold nur am Rand der Schale; Lage in allen vier Lagen des Tors und 140: Felder unter dem Bogen, Startplatz auf dem Gipfel, oben die Treppe, Kissen im Sand nah am Halt; **begehbar ringsum**: vom Zeltbett jedes Feld außer der Rinne, Gipfel, Kissen und Plätze zum Aussteigen, Stufen höchstens eins; Bogen: Halbmesser mindestens 3, zwei Bögen, gerader Anfang; Form: oben auf der Platte, unten auf dem Kissen, nie bergauf, höchstens 30°, gegraben; fahren: vom Gipfel hinab auch bei Druck, ganz vom Zeltbett über die Treppe, in den ersten 2 s zurück, Antippen, kein Aussteigen unterwegs, unten still; Glitzi in der Schale; **Bild für Bild** alle 25 ms ohne Sprung und Ruck, Kurs, auf dem Bogen, rieselnder Sand nur beim Gleiten, reduziert in festen Bildern; Schale oben, unterwegs, golden bis zur ersten Fahrt; 2D gleich 3D je Feld, jedes Stück in seinem Feld, Rinne lückenlos auf der Kurve, keine Mittellinie; Töne), nach dem Review dazu: Glitzi landet nie auf dem Startplatz, Tiere meiden ihn, unter der Rinne Sand und Flanken (kein Brett auf Blöcken); `mitwachsen-ride-pillion.test.ts` (Glitzi in der Schale von vorn, von der Seite und von hinten zu sehen, über dem Rand); angepasst: `mitwachsen-bogen-guard.test.ts` (die Dünenrutsche als Fahrt mit sichtbarer Spur; der Schalter der Wüste ist dort an), `worlds/sand/mitwachsen-sand-plan.test.ts` (Hügel, Treppe, Linie der Rutsche frei), `worlds/sand/mitwachsen-sand.test.ts` (Felder der Rutsche, Farben der Karte), `worlds/sand/mitwachsen-sand-orte.test.ts` (Rutsche, Kissen und Treppe in der Kulisse), `mitwachsen-sight.test.ts` (die Wüste mit Fahrzeug), Listen der Fahrzeuge in `mitwachsen-ride.test.ts`, `mitwachsen-funkel.test.ts`, `mitwachsen-ballon.test.ts`, `mitwachsen-traktor.test.ts`. Browser-Test „Spiel: Dünenrutsche gleitet in der Palmblatt-Schale hinab, ohne Fehler“ (2D und 3D, `e2e/smoke.spec.ts`).

## Aufgabe 7: Schleife mit Halten (#217, 22.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-sand-live.test.ts` unverändert grün), und in keiner Welt ist etwas Neues zu sehen. Gebaut ist die neue Fahrart der Fahr-Engine (Konzept W7), die die Dattelbahn mit Aufgabe 8 nutzt: eine Rundfahrt mit mehreren Halten. Regeln und Tests im Abschnitt „Schleife mit Halten“ der Spec (docs/specs/mitwachsen.md).

### Gebaut

- **Allgemein in der Fahr-Engine** (`worlds/fahrt/mitwachsen-ride-halts.ts`, Haken in `mitwachsen-ride.ts` und `mitwachsen-ride-off.ts`): Eine Rundfahrt (`RideRoute.loop`) bekommt weitere Halte als Fortschritte auf ihrer Runde (`RideRoute.halts`, je mindestens 8 Felder auseinander). Sie steht an dem Halt, an dem sie zuletzt hielt (`Rider.stand`, nicht gespeichert), und kommt leer zu dem, vor dem das Kind steht (bis 4 Felder vom Halt, immer vorwärts). Einsteigen an jedem Halt; unterwegs hält sie an jedem anderen sanft, steht dort 3 s (Antippen oder ein Pfeil weg vom Fahrzeug steigt dort aus) und fährt sanft wieder an; am Halt des Einsteigens endet die Fahrt wie bei jeder Rundfahrt, auch wenn sie dazu über das Ende der Runde fährt. Antippen unterwegs wie bei jeder Rundfahrt (sanft zum nächsten Platz), nur bis zum nächsten Halt; leer fährt sie dann zum nächsten Halt und bleibt dort.
- **Gleich geschmeidig wie die anderen Fahrten:** dasselbe Tempo wie bisher (aus `pace` und der Länge der ganzen Runde, keine feste Dauer), dieselbe Glättung (`holdRamp`, `stepAt`, glatte Uhr), an jedem Halt so sanft wie beim Aussteigen per Antippen (`haltEase`). Über das Ende der Runde rücken die Stände fürs Bild mit (`wrapOver`).
- **Probe** (`worlds/fahrt/mitwachsen-ride-probe.ts`): `?entwickler=eis&halte=raupe` gibt der Schneeraupe zwei weitere Halte bei einem und zwei Dritteln ihrer Runde, nur für die Fahr-Engine; so prüfen Browser-Test und Messung die neue Fahrart in 2D und 3D, bis die Dattelbahn kommt. Das Bild der Schneeraupe zeichnet sie am Halt, an dem sie steht (`standOf`); ohne Probe ist das immer ihr einer Halt.

### Töne dieser Aufgabe

Keine neuen. Die Halte unterwegs geben die Ereignisse `halt` und `onward` ohne Ton; die Dattelbahn (Aufgabe 8) darf am Halt höchstens einen sanften Ton sagen, nie im gleichen Abstand bei jedem Halt. Einsteigen, Aussteigen und Antippen klingen wie bei jeder Rundfahrt.

### Gemessen

**Seed-Verschiebung: keine.** Die Erzeugung der Welten ist unberührt (nur Fahr-Engine, Vorladen an jedem Halt, das Bild der Schneeraupe an ihrem Halt); ohne Schalter derselbe Abdruck (`mitwachsen-sand-live.test.ts` und `mitwachsen-wald-live.test.ts` unverändert grün), die Tests aller Rundfahrten unverändert grün (im Pre-Commit-Hook 185 Testdateien, die von den geänderten Dateien abhängen).

**Bildrate einer bestehenden Rundfahrt** mit `node scripts/measure-ride.ts` (2 CPUs, `taskset -c 0,1`, 960 × 540, Software-WebGL im Container, je ein Lauf im Stand und zwei Runden), vorher (origin/main) und nachher im selben Lauf:

| Fahrt, Ansicht | vorher: Bilder je s, p50 / p95 | nachher |
| --- | --- | --- |
| Eichelgondel, 3D (`KRONE=1`) | 16,9 und 16,7; 66,6 / 83,2–83,3 ms; `render` 1,25–1,31 ms | 16,7 und 16,8; 66,6 / 83,2–83,3 ms; `render` 1,23–1,32 ms |
| Schneeraupe, 3D (`RAUPE=1`) | 34,7 und 35,0; 33,3 / 33,4 ms; `render` 0,99–1,01 ms | 35,1 und 34,6; 33,3 / 33,4 ms; `render` 0,96–1,03 ms |
| Schneeraupe, 2D (`RAUPE=1 TWO_D=1`) | 59,9 | 60,0 |

Gleich innerhalb der Streuung. (`KRONE=1 TWO_D=1` bricht im Skript vorher wie nachher ab: Es fragt in 2D nach den Zahlen der 3D-Ansicht.)

**Im echten Spiel Bild für Bild** (gebaute Seite, Chromium im Container, echte Uhr ohne Test-Uhr, je `requestAnimationFrame` die Lage der Raupe; `?entwickler=eis&halte=raupe`, Seed 3, am ersten Halt eingestiegen bis an den Halt bei zwei Dritteln, also mit Halt, Stehen und Anfahren am Halt bei einem Drittel), zum Vergleich dieselbe Runde ohne Halte:

| | 2D mit Halten | 2D ohne | 3D mit Halten | 3D ohne |
| --- | --- | --- | --- | --- |
| Bilder je s (Median) | 59,9 | 59,9 | 30 | 30 |
| längstes Bild | 16,8 ms | 16,8 ms | 133 ms | 150 ms |
| zurück | nie | nie | nie | nie |
| Stillstand außer am Halt | 0 | 0 | 0 | 0 |
| größte Änderung des Wegs je Bild | 0,041–0,053 Felder (mitten in der Fahrt, nicht am Halt) | 0,042 | nur nach dem langen Bild | ebenso |
| langsamer als halb so schnell vor dem Halt / nach dem Halt | 1,8–1,9 s / 2,2 s | – | 1,3–1,4 s / 1,65 s | – |
| am Halt gestanden | 3,0 s | – | 3,0 s | – |

Das lange Bild in 3D kommt in beiden Läufen am Anfang der Fahrt (wie in Aufgabe 6: `ReadPixels` der Software-WebGL), nicht am Halt. Die Änderung des Wegs je Bild schwankt im echten Takt (`setInterval`) mit und ohne Halte gleich; im Bild mit Test-Uhr (Browser-Test, 60 Bilder je s, späte Takte) bleibt sie unter 0,022 (`MAX_JERK`).

**Paketzeile:** Welt-Paket Fahrzeuge 23,9 KB (24 518 Bytes samt ride-kit und ride-save, vorher 19,9 KB) über der Grenze 20,4 KB; nach der Regel gemessen + 10 % = 26,4 KB (`scripts/verify-bundles.ts`). Ein erster Stand brachte über die Probe das Bogen-Modul mit (33,1 KB); die Probe braucht den Bogen nicht und lädt ihn nicht mehr. Vorab gespeichert ohne Three.js 1 345,4 KiB von 1 462,5 KiB (vorher 1 341,2), nicht angehoben. ESLint: `mitwachsen-ride.ts` 475 Zeilen Code über der Grenze 465, nach der Regel gemessen + 5 % = 500.

**Bilder:** am Halt bei einem Drittel (die Raupe steht, das Kind sitzt) und nach dem Aussteigen am Halt bei zwei Dritteln (die Raupe bleibt dort), je 2D und 3D, im Bilder-Branch `bilder/217-sand-7`.

### Selbst entschieden (nächst am Auftrag)

1. **Wo sie steht und wie sie kommt:** Sie bleibt an dem Halt, an dem das Kind ausstieg, und kommt leer herbei, wenn das Kind an einem anderen Halt steht (wie die Trage-Wölkchen, nur auf der Runde und immer vorwärts). So kann das Kind an jedem Halt einsteigen, und kein Fahrzeug springt.
2. **3 s am Halt** (`HALT_HOLD` 30 Takte): kurz und ruhig, lang genug zum Antippen; 2 s (die Zeit nach dem Einsteigen) wären für das Kind knapp.
3. **Aussteigen per Antippen überall:** Das Muster der Rundfahrten (#168 C5) hat es, darum gilt es auch hier; am Halt steigt Antippen sofort aus (sie steht ja schon), unterwegs hält sie sanft am nächsten Platz bis zum nächsten Halt, sonst an diesem Halt.
4. **Nach dem Aussteigen unterwegs** fährt sie leer zum nächsten Halt und bleibt dort (bisher fuhr eine Rundfahrt zurück an ihren einen Halt).
5. **Eine Runde, keine Rundenwahl:** Vorbei am Halt des Einsteigens fährt sie nie; dort endet die Fahrt wie heute. `Vehicle.laps` (Zahlensteine an Funkel) gilt für eine Schleife mit Halten nicht.
6. **Kein Ton am Halt** in der Engine (ruhig, kein Piepen in festen Abständen); der Ton gehört dem Fahrzeug.
7. **Probe an der Schneeraupe** statt eines Fahrzeugs nur für den Test: Sie ist eine Rundfahrt am Boden mit Bild in 2D und 3D und vom ersten Besuch an da; die Probe gilt nur mit Entwickler-Schalter.

### Offen

- Die Dattelbahn selbst (Aufgabe 8): Bankwagen, Gleis, die drei Halte Oase, Rutsche, Vorplatz aus `sandPlan` (`SAND.stops`), Glitzis Platz, ihr Bild am Halt (`standOf`), Eintrag in `JOURNEYS` des Bogen-Guards mit ihren Halten, `measure-ride`.
- Mit Jonas ansehen, ob 3 s am Halt reichen und ob er versteht, dass die Bahn zu seinem Halt kommt.

### Tests

`worlds/fahrt/mitwachsen-ride-halts.test.ts` (neu, an einer Runde aus dem Test mit drei Halten: Form und `loopOk`, Tiere meiden die Halte, wo sie steht; einsteigen an jedem Halt, an jedem anderen 3 s stehen, nie zurück, genau einmal herum, am selben Halt aussteigen; sanft in jeden Halt und wieder an; ein Halt allein wie bisher; aussteigen am Halt per Antippen und Pfeil, unterwegs per Antippen, ohne Platz am nächsten Halt; leer herbei, auch über das Ende der Runde; Probe), `mitwachsen-ride-halts.test.ts` (neu, im Bild an der echten Runde der Schneeraupe mit den Halten der Probe, ab jedem Halt: nie zurück, kein Ruck, kein Stillstand außer an den Halten, Drehung, Sprung und Einfahrt nach den Grenzen des Bogen-Guards); angepasst: `mitwachsen-wald-toene.test.ts` (die neuen Ereignisse). Browser-Test „Spiel: Schleife mit Halten (Probe an der Schneeraupe): …“ (2D und 3D, `e2e/smoke.spec.ts`; `smoothFrames` in `e2e/helpers.ts` kennt dazu `stay` und hört nach so vielen Halten auf).

## Aufgabe 8: Dattelbahn (#217, 22.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-sand-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=sand` (die Fahr-Engine lädt nach, sobald die Figur nah an einem Halt steht). Entwurf Teil B „Rundfahrt: die Dattelbahn“ (Skizze 7), gebaut als erste Schleife mit Halten (Fahrart aus Aufgabe 7) nach dem Muster der Eichelgondel (Runde aus festen Wegpunkten im Grundriss, Messung mit `scripts/measure-ride.ts`) und Funkels (Lok mit zwei geschlossenen Bankwagen auf einem Gleis).

### Gebaut

- **Die Runde** (`SAND.bahn` in `src/data/games/worlds/sand/mitwachsen-sand.ts`; `bahnLaid`, `placeBahn` in `worlds/sand/mitwachsen-dattelbahn-place.ts`): ein niedriges Bohlengleis durch acht feste Wegpunkte, jede Ecke ein Bogen mit Halbmesser 5 (Regel `ROUND` 3), gemeinsames Bogen-Modul (`roundPath`, `cellsAlong`), geschlossen ohne Knick am Halt der Oase, ohne Kreuzung, in jeder Lage des Tors dieselbe Form: **172 Felder** (155,6 Felder Bogen). Von der Oase nach Osten, an der Dünenrutsche zwischen Ringweg und großer Düne nach Norden, am Sandsteinfelsen vorbei auf den Pyramiden-Vorplatz und über ihn nach Westen (Blick auf die Pyramidenspitze), über den Kamm der singenden Düne (zehn Felder auf ihm), am Kakteengarten vorbei nach Süden und nördlich der Palmen durch den Palmenhain, über Ringweg und Sandspur zurück zur Oase. Das Gleis liegt nur auf begehbarem Boden ohne Ding und nie im Zuhause; seine Felder bekommen die Strecke (`Cell.ride` `'dattelbahn'`) und bleiben Sand, Weg, Düne oder Pflaster: **Man geht darüber wie über einen Weg**, nichts wird abgeschnitten. Tiere wohnen nicht auf dem Gleis.
- **Drei Halte** (`SAND.stops` mit der Bohle und dem Schild aus Aufgabe 5, `SAND.bahn.seats`): Oase (der erste), Dünenrutsche, Vorplatz, je ein Sitz auf einem geraden Stück gleich neben der Bohle. Der Halt an der Rutsche liegt ein Feld weiter östlich (22, −72), so läuft das Gleis zwischen Ringweg und großer Düne hindurch und nicht den Ringweg entlang. Auf die Bohle treten lässt weiter Datteln hüpfen.
- **Fahren** (`worlds/sand/mitwachsen-dattelbahn.ts`, `RIDES` `'dattelbahn'`: `loop`, `always`, `perch`, `pace` 0,8, `ticks` 20 bis 600; `rules.more`): eine Schleife mit Halten (`RideRoute.halts`): an jedem Halt einsteigen (an einem anderen als dem, an dem sie steht, kommt sie leer herbei), an jedem anderen 3 s stehen, am Halt des Einsteigens wieder ankommen; aussteigen am Halt per Antippen oder Pfeil und unterwegs per Antippen. Tempo aus der Länge (`seen` aus `paceOf`, die Lok ein Feld vor dem Sitz, sanft über 5 Felder), keine feste Dauer. **Aussteigen auf die Bohle** an jedem Halt: neu in der Fahr-Engine `Vehicle.exitAt` (wo die Figur an einem weiteren Halt am liebsten aussteigt; vorher nahm die Engine dort das nächste freie Feld). Glitzi lockt bis zur ersten Fahrt zum Halt, an dem sie steht (`haltSight`), und sitzt unterwegs oben auf dem Sonnendach der Lok.
- **Leer am Halt angekommen** (Fahr-Engine, `coast` in `worlds/fahrt/mitwachsen-ride-off.ts`): Eine Schleife mit Halten, die leer an einem Halt ankommt (herbeigeholt oder nach dem Aussteigen unterwegs), meldet `halt` an seinem Sitz, ohne Ton in der Engine.
- **Bild** (`worlds/sand/mitwachsen-dattelbahn-look.ts`, Modell `src/data/games/worlds/sand/mitwachsen-dattelbahn-model.ts`, 2D und 3D dieselben Körper und dasselbe Gleis): eine kleine Lok in Türkis (wie das Wasser der Oase, hebt sich vom Sand ab) mit rundem Kessel vorn (gestuft rund, zwei Cremeringe, dunkle Front, Lampe in Vanille, schlanker Schornstein mit Cremekappe), hinten das Führerhaus mit Fenstern und darauf das gestreifte Sonnendach (Creme und Apricot wie das Zelt), auf dem Glitzi sitzt; dahinter zwei **Bankwagen, ringsum geschlossen**: eine Wand in Türkis mit Cremeleiste rundherum, darin eine Bank mit Lehne aus Palmholz, Pfosten an den Ecken und das gestreifte Sonnendach (über dem Kind offen, so sieht man Kopf und Schultern); keine offene Lore. Bis zur ersten Fahrt ein goldener Tritt am ersten Bankwagen (Aktion). Am Halt, an dem sie steht (`standOf`), oder unterwegs genau auf dem Bogen (`ridePos`, stufenloser Kurs in 3D, jeder Wagen in seiner Richtung), bei reduzierter Bewegung in festen Bildern alle 12 Felder und am Halt genau dort. **Bohlengleis**: drei Bohlen aus Palmholz je Feld quer, dicht an dicht (Fuge auf dem Geraden 0,02 Feld, im Bogen außen gut doppelt so breit, innen stoßen sie aneinander), darauf zwei niedrige dunklere Holzleisten, die sich stärker von den Bohlen abheben als die Fugen (2,64 : 1 gegen höchstens 2,09 : 1), als glatte Stücke genau auf dem Bogen (`railSheets` wie das Gleis von Funkel, `bahnRails`); flach wie Funkels Schwellen (unter `TINY`, in 3D ohne eigenen Schattenwurf), ohne Maserung. Kein Rot, Gold nur am Tritt.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Losfahren, Anstoßen | ihr Signal G4 → C5 → E5 (Dreieck, leise) | je Fahrt bzw. Anstoß (gedrosselt wie jede Rundfahrt) |
| Einsteigen, Ankommen am Halt des Einsteigens, Aussteigen | sanfte Töne aus ihrem Signal | je Fahrt |
| leer am Halt angekommen, an dem das Kind wartet | **Glocke** G4 (Sinus, 0,05, klingt 0,9 s aus) | nur wenn das Kind sie herbeiholt; nie am Halt unterwegs, nie bei jedem Halt, nie im Takt der Runden |
| Halt unterwegs, Weiterfahren, leer an einem anderen Halt | still | – |
| über den Kamm der singenden Düne | die Düne summt (C3 mit G3, ihr Ton aus Aufgabe 5) | aus der Bahn höchstens einmal je Spieltag und nie innerhalb von 30 s nach dem letzten Summen; die Körner tanzen jedes Mal still |

Der Entwurf nennt „Glocke G4 einmal je Halt, an dem Jonas aussteigen kann“; der Auftrag will höchstens einen sanften Ton und nie in festem Abstand, darum läutet sie nur, wenn sie zum wartenden Kind kommt (Selbst entschieden, unten).

### Gemessen

**Seed-Verschiebung: keine außerhalb der Wüste.** Im Repo geprüft (`worlds/sand/mitwachsen-dattelbahn-seeds.test.ts`): dieselbe Welt des Kindes mit Schalter und allen Paketen samt Wüste mit und ohne Bohlengleis, Seeds 1 und 140 (im tiefen Lauf dazu 320 und 628); außerhalb der Wüste jedes Feld im Fenster ± 130, alle Betten und alle Wohnorte draußen gleich. Dazu einmal gemessen: Seeds 1–100, die ganze Welt des Kindes (Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava- und Wald-Welt) mit dem Paket und dem Schalter der Wüste, vorher (origin/main) und nachher: jedes Feld außerhalb der Wüste im Fenster ± 130, die Zahl der Felder der Wüste, alle Betten und alle Wohnorte von Tieren außerhalb der Wüste gleich (Messung im Container, nicht im Repo). Ohne Schalter derselbe Abdruck (Test). Das Gleis ändert in der Wüste nur `Cell.ride` auf seinen Feldern; darum wohnen dort 684 der 3 200 Tiere (Seeds 1–100, 32 je Welt) an einem anderen Platz (auf dem Gleis wohnt niemand, die übrigen Plätze rücken in der Liste, aus der der Seed zieht). Die Wüste kennt das Kind noch nicht.

**Bildrate** mit `node scripts/measure-sand.ts` am Zeltbett (Seed 1; die Bahn steht in Sichtweite am Halt der Oase, das Gleis läuft durchs Bild) und `RIDE=dattelbahn node scripts/measure-ride.ts` (neu, `scripts/measure-board.ts`: auf der Bohle der Oase eingestiegen, eine Runde samt beiden Halten), 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, vorher (origin/main) und nachher, je zwei Läufe:

| Ansicht | vorher, Zeltbett | nachher, Zeltbett | nachher, im Stand am Halt | nachher, eine Runde |
| --- | --- | --- | --- | --- |
| 3D, Bilder je s (`render` im Mittel) | 29,8–29,9 (0,51–0,55 ms) | 28,3 (0,54–0,55 ms) | 32,7 (0,53 ms) | 32,8–33,4 (0,94–0,97 ms) |
| 3D, Abstand der Bilder p50 / p95, längstes | 33,3 / 33,4 ms, 50,1 ms | 33,3 / 50 ms, 50,1 ms | 33,3 / 33,4 ms, 33,5 ms | 33,3 / 50 ms, 133 ms |
| 2D, Bilder je s (ms je Bild in `draw`) | 59,8 (1,5) | 59,9 (1,7) | – | – |

Neu gemessen nach der Durchsicht (22.12.2026, vorher und nachher im selben Lauf). Das Bohlengleis kostet in 3D am Zeltbett jetzt gut 5 % der Bilder (28,3 statt 29,8–29,9), vorher gut 9 % (im selben Lauf 27,2–27,3). Gefunden mit Versuchen (je zwei Läufe, nicht im Code): ohne Gleis 29,4–29,7; mit Schattenwurf und Maserung 27,2; nur die Leisten 28,1; nur die Bohlen 28,5; beide ohne Schattenwurf 27,8, dazu ohne Maserung 28,3; **eine** Bohle je Feld statt drei 28,4; Bohlen und Leisten im Netz des Bodens 27,5. Die Zahl der Stücke ist es also nicht (eine Bohle je Feld kostet so viel wie drei), sondern dass entlang der Runde überhaupt ein weiteres Netz in Software-WebGL gezeichnet wird; Schattenwurf und Maserung kosteten je etwa ein halbes Bild je s und sind weg. Den Rest bekäme nur ein Umbau der 3D-Ansicht weg (Bohlen in die Kacheln des Bodens malen), offen unten. Die Bilder hängen am Takt von 33,3 ms (p50 unverändert), der Rest sind einzelne Bilder mit 50 ms. Beim Fahren baut die 3D-Ansicht unterwegs Stücke der Karte (60 je Runde, höchstens 68–72 ms je Stück): daher die langen Bilder bis 133 ms. In 2D bleibt es bei 60 Bildern je s.

**Im echten Spiel Bild für Bild** (gebaute Seite, Chromium im Container, echte Uhr ohne Test-Uhr, je `requestAnimationFrame` die Lage des Wagens mit dem Kind; Seed 1, eine Runde ab der Oase über beide Halte), zum Vergleich die Schneeraupe mit den Halten der Probe aus Aufgabe 7 im selben Aufbau:

| | 2D | 3D | Schneeraupe, 2D |
| --- | --- | --- | --- |
| Dauer der Runde | 38,8 s (samt 2 s nach dem Einsteigen, zweimal 3 s am Halt und 1 s bis zum Aussteigen) | 39,2 s | – |
| längstes Bild | 16,8 ms | 150 ms am Anfang, unterwegs 67–83 ms (Stücke der Karte) | – |
| zurück | nie | nie | nie |
| Stillstand außer an den Halten | 0 | 0 | 0 |
| Änderung des Wegs je Bild, p90 / größte | 0,043 / 0,113 Felder | größer nur gleich nach einem langen Bild | 0,047 / 0,121 Felder |
| an jedem Halt gestanden | 3,0 s, 3,0 s | 3,0 s, 3,0 s | – |
| langsamer als halb so schnell vor dem Halt / danach | 1,3–1,5 s / 1,5 s | 1,2–1,8 s / 1,35–2,05 s | – |

Die Änderung des Wegs je Bild schwankt im echten Takt (`setInterval`) wie bei der Schneeraupe; im Bild mit Test-Uhr (Kern-Test und Browser-Test, 60 Bilder je s, späte Takte) bleibt sie unter 0,022 (`MAX_JERK`).

**Paketzeile:** Welt-Paket Sand 104,3 KB (106 832 Bytes, vorher 92,5 KB), über der Grenze 101,8 KB; nach der Regel gemessen + 10 % = 114,8 KB (`scripts/verify-bundles.ts`). Welt-Paket Fahrzeuge 24,0 KB von 26,4 KB (`exitAt`, Ereignis `halt` der leeren Fahrt), vorab gespeichert ohne Three.js 1 353,3 KiB von 1 462,5 KiB: nicht angehoben.

**Bilder:** an jedem Halt (Oase mit goldenem Tritt, Rutsche, Vorplatz), unterwegs (gerade und im Bogen) und nah mit Glitzi auf dem Dach, in 2D und 3D, im Bilder-Branch `bilder/217-sand-8`. Nach dem ersten Ansehen nachgebessert: Das Sonnendach der Lok lag über der ganzen Lok, von oben sahen Lok und Wagen gleich aus (drei gestreifte Dächer); jetzt liegt es nur über dem Führerhaus, davor ist der runde Kessel mit Schornstein frei, und zwischen den Wagen bleibt eine Lücke (die Dächer stehen längs nicht mehr über).

### Selbst entschieden (nächst am Auftrag)

1. **Länge 172 Felder statt 120 bis 140:** Gezählt sind die Felder, über die die Bahn fährt (`cellsAlong`: je Feld ein Schritt in x oder y wie zu Fuß). Eine geschlossene Runde aus solchen Schritten geht ihre Breite zweimal und ihre Höhe zweimal ab, in jeder Form, auch schräg: mindestens 2 × (Breite + Höhe) Felder. Sie muss vom Sitz an der Rutsche (quer 21) bis auf den Kamm der singenden Düne (mindestens 3 Felder auf ihm: auf der Reihe des Vorplatzes ab quer −19 nach Westen, also bis −21; weiter nördlich ab −17, dann aber bis Reihe −33) und vom Sitz der Oase (Reihe −81) bis zum Sitz auf dem Vorplatz (−37): mindestens 2 × (42 + 44) = 172 Felder. Die Runde ist also in Feldern so kurz, wie es mit den entschiedenen Halten und dem Kamm geht. Nur die drei Halte allein brauchten 2 × (25 + 44) = 138. In der Länge des Bogens (155,6 Felder) ließe sich ein Schrägstück durch den Palmenhain sparen (gemessen: von (−21, −50) schräg nach (−10, −73) 148,5 Felder Bogen, aber weiter 172 Felder); das kürzte die Runde um gut 1 s und ist nicht gebaut (offen unten). Eine Runde dauert knapp 39 s samt zwei Halten von je 3 s (die Schneeraupe ohne Halte 29 bis 52 s). (Vorher stand hier „≈ 144 Felder“ mit 44 Reihen und 25 Spalten: falsch gerechnet, 2 × (25 + 44) sind 138, und die Höhepunkte fehlten.)
2. **Halt an der Rutsche ein Feld nach Osten** (21 → 22): sonst führe das Gleis zwischen Ringweg und großer Düne über den Ringweg.
3. **Die Glocke nur beim Herbeiholen** (Töne, oben).
4. **Aussteigen auf die Bohle an jedem Halt** (`Vehicle.exitAt`, neu in der Fahr-Engine, wirkt nur, wo ein Fahrzeug es angibt): Die Bohle ist der Bahnsteig; so steht das Kind nach dem Aussteigen an jedem Halt gleich.
5. **Bankwagen mit Wand und Pfosten:** ringsum geschlossen bis über die Bank (wie Funkel), darüber offen zwischen den Pfosten unter dem Sonnendach, damit man das Kind auf der Bank sieht; keine offene Lore (kein Kasten ohne Dach).
6. **Türkis statt Dattelbraun:** Braun verschwände auf dem Sand; Türkis wie das Wasser der Oase, Dächer in den Farben des Zelts.

### Offen

- **Bildrate in 3D am Zeltbett** gut 5 % unter vorher (28,3 statt 29,8, Software-WebGL im Container): Ganz zurück bekäme es nur ein Umbau der 3D-Ansicht (Bohlen in die Kacheln des Bodens malen statt eines eigenen Netzes); auf Jonas' Gerät mit echter Grafik messen.
- **Schrägstück durch den Palmenhain** (Selbst entschieden 1): spart gut 7 Felder Bogen, keine Felder; nicht gebaut.
- Mit Jonas ansehen, ob ihm die Runde (knapp 39 s mit den Halten) und die 3 s am Halt passen und ob er die Glocke als „sie kommt zu mir“ versteht.
- Bekannte Punkte zum Aussehen der Wüste (Bett vor dem Zelt in 3D, gestufte Kanten in 2D, blasse Hänge, Modelle von Sandflughuhn und Oryx, Krüge, Rutschendüne, Knicke der Rinne in 2D) bleiben, wie sie sind.

### Tests

`worlds/sand/mitwachsen-dattelbahn-seeds.test.ts` (neu: mit und ohne Bohlengleis außerhalb der Wüste Feld für Feld gleich, Betten und Wohnorte draußen auch), `worlds/sand/mitwachsen-dattelbahn.test.ts` (neu: Eintrag, Signal, im Paket, Glitzi lockt bis zur ersten Fahrt; Grundriss: geschlossene Runde von 172 Feldern, Halbmesser mindestens 3, ohne Knick und Kreuzung, nur über begehbaren Boden ohne Ding, nie ins Zuhause, drei Halte der Reihe nach je auf einem geraden Stück neben ihrer Bohle, Höhepunkte; in jeder Welt der Stichprobe und 140, 320, 628: Gleis auf jedem Feld, drei Halte, **nichts abgeschnitten** (vom Zeltbett zu Fuß jedes Feld samt Gleis, Bohlen, Mündung, Rutsche und Türnische); singende Düne aus der Bahn einmal je Spieltag; Bild: Lok und zwei Wagen am Halt und an einem anderen Halt, goldener Tritt bis zur ersten Fahrt, reduziert, Modell ohne Rot, geschlossene Wand, Bohlengleis auf jedem Feld in 2D und 3D; Töne), `mitwachsen-dattelbahn.test.ts` (neu, im Kern: an jedem Halt einsteigen mit der echten Fahr-Engine, leer herbei mit Glocke, an jedem anderen 3 s, auf die Bohle aussteigen; am Halt unterwegs aussteigen und wieder einsteigen; Glocke nie an einem anderen Halt; **Bild für Bild** ab jedem Halt über die anderen hinweg nach den Grenzen des Bogen-Guards; Glitzi auf dem Sonnendach auch am Halt); angepasst: `mitwachsen-bogen-guard.test.ts` (die Dattelbahn mit Spur und je Halt unterwegs), Listen der Fahrzeuge in `mitwachsen-ride.test.ts`, `mitwachsen-funkel.test.ts`, `mitwachsen-ballon.test.ts`, `mitwachsen-traktor.test.ts`, `mitwachsen-sand-rutsche.test.ts`. Browser-Test „Spiel: Dattelbahn fährt von der Oase zum Vorplatz und zurück, hält sanft an jedem Halt, aussteigen am Halt, ohne Fehler“ (2D und 3D, `e2e/smoke.spec.ts`). Messung `RIDE=dattelbahn node scripts/measure-ride.ts` (`scripts/measure-board.ts`).

## Aufgabe 9: Sandsegler (#217, 23.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-sand-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=sand&tor=1` (neu: das Sandtor ist offen, die Fahr-Engine kommt mit). Entwurf „Das Fahrzeug: der Sandsegler (entschieden)“, gebaut nach dem Muster des Traktors der Wald-Welt (Aufgabe 7 dort: Pendel `rules.vehicle`, Wegsuche über die Felder, gemeinsames Bogen-Modul); die Pakete importieren einander nicht, darum hat die Wüste ihre eigene Wegsuche nach derselben Regel.

### Gebaut

- **Halte** (`worlds/sand/mitwachsen-segler.ts`): **in der Oase** (`home`, `haltSpots`) im Kreis der Portale ums Zeltbett (8,5 bis 11,5 Felder, `HALT_RING`, wie der Traktor; `HOMES.sand.portalRing` hielt den Platz frei), ein Platz 3 × 3 in der Wüste, der Sitz nicht auf der Sandspur, kein Feld neben Gleis oder Halt der Dattelbahn; von den sechs Plätzen mit dem kürzesten Weg vom Gang der mit den weitesten Kurven (mindestens `WIDE_BEND` 3, sonst der weiteste). **Auf der Lichtung** (`out`, `seglerStop`) am Portalstein der Wüste nach der Regel der Stellplätze (Stein, Fahrzeug und Pfad in einer Linie, wie Glutballon und Traktor), weg vom Basaltkreis des Glutballons, von Strecke, Halt und Warteplätzen des Schlittens und **vom Halt des Traktors**: Den rechnet der Segler nach derselben Regel nach (`traktorTries`: alle Plätze, die der Traktor der Reihe nach versucht, mit dessen Weg auf der Lichtung, `lichtungRoad`; je Platz 7 × 7 samt der Linie zu dessen Tor). Welcher davon sein Halt wird (der erste, von dem seine Strecke geht, #199), weiß nur sein Paket, darum meidet der Segler alle; der Traktor weiß nichts vom Segler und rückt darum nie. **Beide Halte ganz eben**: alle neun Felder auf der Höhe des Sitzes, sonst der nächste Platz (ein Feld eine Stufe höher verdeckte die Räder). An beiden Halten ein flacher Halteplatz aus hellen Sandsteinplatten.
- **Strecke** (`worlds/sand/mitwachsen-segler-weg.ts`): auf dem Boden über befahrbare Felder (Lichtung, Gang, Wüste; keine Torplatte, kein Portal, keine Wiese, kein Gleis, keine Rinne, kein fremder Halt, nichts darauf außer flacher Zierde, kein Klangstein), lieber auf Wegen und in der Mitte zwischen Hindernissen; gerade durch den Sandsteinbogen neben der Torplatte vorbei (`lanesOf`, quer 2 wie alle Fahrzeuge), an jedem Halt drei Felder gerade an und ab; zur Not über Schilf (`reedRoad`, nur Seed 56 von 100: Schilf und ein Teich zu beiden Seiten der Platte). Geglättet und gerundet mit `bendLine` wie der Traktor (ein Körper, keine Deichsel).
- **Fahren** (`RIDES` `'segler'`: Pendel mit `out` `'bereit'`, `always`, `perch`, `pace` 0,8, `ticks` 20 bis 600, Wimpel `'pyramide'`): vom ersten Besuch an an beiden Halten, sobald das Sandtor offen ist; Tempo wie Schlitten und Zug längs des Bogens (`seen`, `paced`), keine feste Dauer; sanft an, **gleichmäßig in den Halt** wie der Zug (`RideRoute.even`, geerbter Punkt aus Aufgabe 1); in engen Kurven langsamer, hin wie zurück (`both`, `settleBoth`), weich über 8 Felder (`SOFT_WIDTH`, sonst änderte sich das Tempo vor einer engen Kurve im Gang je Bild zu stark: Seed 2026, 0,093 statt höchstens 0,08). Gelenkt wird nie. Mit ihm ist die Wüste fest mit der Lichtung verbunden (`links` bei offenem Sandtor; ab Aufgabe 10 erst nach der Fahrt der Öffnung). Nach der ersten Fahrt gemerkt (`gefahren`), Glitzi lockt bis dahin zum Halt (`haltSight`).
- **Bild** (`worlds/sand/mitwachsen-segler-look.ts`, Modell `src/data/games/worlds/sand/mitwachsen-segler-model.ts`, in 2D und 3D dieselben Körper): ein flacher Holzwagen aus Palmholz-Bohlen mit niedrigen Bordleisten auf **drei dicken, runden Ballonrädern** (zwei hinten, eins vorn, rund gestuft); vorn der Mast (2,5 Blöcke) mit dem **Ausguck-Korb** aus Weide links am Mast über dem Kopf der Figur, darin Glitzi (`SEGLER_SPARE`, halb so groß), darunter das **Glöckchen** aus Bronze, über der Spitze an einem dünnen Stab der **Wimpel mit Pyramide**; hinter dem Mast das **große dreieckige Segel** aus acht Bahnen, **orange und cremeweiß gestreift**, über dem Baum so hoch, dass die Figur darunter sitzt; Baum und Segel stehen **schräg nach rechts aus** (25°, `SHEET`, der Wind schiebt von hinten), so sieht man die Bahnen auch von vorn und hinten. Das Segel **schwingt in Kurven** nach außen (im Geraden und am Halt 0, `billowAt`, drei Stufen je Seite zu 7°, symmetrisch; beim An- und Abfahren über 8 Felder sanft ein und aus, `rampAt`, je Bild höchstens eine Stufe), hat einen festen Bauch nach vorn außen, **hängt abends schlaff** (ab `RideAt.evening` 0,5, dann hängt eine kleine Laterne am Mast) und **flattert bei der Ankunft einmal** (drei Schläge in 1 s, `flutterAt`). In der Oase angekommen **zeigt Glitzi im Korb mit dem ganzen Körper zur Pyramide** (die nächste von vier Richtungen, neu `Spare.turn` in mitwachsen-ride-view.ts, `pointTurn`). Unterwegs stufenlos gedreht und in 3D leicht in die Kurve geneigt, am Halt in Richtung der nächsten Fahrt, nach dem Ankommen dreht er sich in 1,2 s auf der Stelle dorthin; bei reduzierter Bewegung in Sprüngen von 4 Feldern. **Gold** nur am Rand des Tritts hinten bis zur ersten Fahrt (wie die Dattelbahn: nur dort kann das Kind einsteigen); kein Rot.
- **Weg der Fahrt der Öffnung von jedem Bett** (`worlds/sand/mitwachsen-segler-tor.ts`, für Aufgabe 10; Wann die Fahrt gilt, Erdmännchen, Sandrose, Kamel und Spielstand baut Aufgabe 10): `seglerTor(world, bett, halt)` von seinem Platz neben jedem Bett vor der Wüste (`BEDS` = `bedsBefore('sand')`: Lichtung, Schnee-, Grotten-, Kachelofen-, Wolkenbett ab dem Fuß der Treppe und Waldbett; `seatAt`, `footSeat` aus mitwachsen-bedside.ts) aus der Welt des Betts durch ihr Tor (`wheelsOut`), quer über die Lichtung auf seine Spur neben der Torplatte des Sandtors; **zwei Reihen vor der Platte hält er** (`holdOf`, `HOLD_ROW`; wo Felsen dort stehen, eine Reihe näher, `HOLD_NEAR`, Seed 87), nie über eine Torplatte; danach durch den Bogen und die Sandspur bis an seinen Halt in der Oase, zuletzt gerade hinein. Nur hin (`oneway`), gleichmäßig bremsend, eng nur so langsam wie nötig (`settleSlow`). Im Bogen-Guard als Fahrt `segler-tor` mit Halt unterwegs.
- **Entwickler-Schalter** `?entwickler=sand&tor=1` (`devGates`, `heraldPacks` in mitwachsen-dev.ts); Messung `RIDE=segler node scripts/measure-ride.ts`, am Zeltbett mit `DEV='sand&tor=1' node scripts/measure-sand.ts`.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Anfahren | Wind-„Huii“ E4 → A4 (Sinus, 0,7 s, leise, darunter eine Oktave tiefer), ohne Glöckchen | Anfang jeder Fahrt, nie im Takt |
| Ankommen | das Glöckchen C5 einmal (0,6 s, 0,03): das einzige Glöckchen der Fahrt (Entwurf „Glöckchen C5 einmal je Fahrt“) | Ende jeder Fahrt |
| Einsteigen, Aussteigen | still, ein Herz | einmal |
| Anstoßen, vor einem Tier warten, dagegenlaufen | ein leiser Windhauch A4 | gedrosselt wie bei allen Fahrzeugen |
| Gute Nacht (im Lichtungsbett, Segler in Sichtweite) | das Glöckchen C5 ganz leise (0,015) | einmal |
| unterwegs, Flattern, Glitzi zeigt | stumm | – |

### Gemessen

**Seed-Verschiebung: keine.** Der Segler legt nichts in die Felder (keine Strecke im Feld wie das Bohlengleis), die Welt ist mit und ohne ihn Feld für Feld dieselbe; ohne Schalter derselbe Abdruck (Test). Seine Halte auf der Lichtung nimmt er nur dort, wo kein anderes Fahrzeug steht oder fährt, ohne dass ein anderes rückt: Seeds 1–30, alle 18 anderen Fahrzeuge (540 Strecken samt Halten und Warteplätzen) mit dem Paket der Wüste genau wie ohne es (Messung im Container; im Repo Seeds 1, 42, 140, Test „nichts außerhalb der Wüste rückt“).

**Pendel** über Seeds 1–100 (Messung im Container, nicht im Repo): in allen 100 Welten eine Strecke (Seed 56 über Schilf). Länge 94 / 140 / 254 Felder (min / Median / max), längs des Bogens 84 / 115 / 231, Dauer 13,4 / 19,7 / 35,7 s; Halt in der Oase 8,5 / 9,4 / 10,3 Felder vom Zeltbett. Engster Halbmesser 0,9 / 3,2 / 4,9 Felder: unter 3 in 33 Welten, unter 2 in 5, unter 1 in 2 (Felsen oder Dünen dicht vor dem Gang); dort fährt er so langsam, wie der Bogen verlangt. Rechenzeit je Welt einmal 0,24 / 0,33 / 1,5 s (Node im Container).

**Fahrt der Öffnung, Wegsuche von jedem Bett** über Seeds 1–100: alle 600 Wege da (auch die geerbten Seeds 3714646503 vom Höhlenbett, 233, 37, 48). Länge in Feldern (min / Median / max) und Dauer ohne Halt: Lichtung 103 / 154 / 267 (14,5 / 20,3 / 51,2 s), Schneebett 164 / 268 / 353 (20,6 / 34,1 / 62,2 s), Grottenbett 196 / 285 / 532 (26,3 / 36,1 / 68,5 s), Kachelofen-Bett 152 / 260 / 394 (23,5 / 36,9 / 62,5 s), Wolkenbett ab dem Fuß der Treppe 98 / 205 / 330 (12,9 / 25,3 / 40,9 s), Waldbett 133 / 268 / 428 (16,4 / 33,9 / 52,2 s). Seed 233 aus der Grotte: 162 Felder (der Traktor brauchte dort 73,2 s). Engster Halbmesser im Median 2,4, unter 1 Feld in 86 der 600 Wege (aus engen Gängen und Buchten der Betten, wie beim Traktor); Einfahrt in den Halt vor dem Sandtor höchstens 74 Bilder langsamer als halbes Tempo (Grenze des Bogen-Guards 84).

**Bildrate** mit `measure-sand.ts` am Zeltbett (Seed 1, vorher origin/main ohne Segler, nachher mit offenem Sandtor und dem Segler in der Oase) und `RIDE=segler measure-ride.ts` (Oase → Lichtung), 2 CPUs, 960 × 540, Software-WebGL im Container, je zwei Läufe:

| Ansicht | vorher, Zeltbett | nachher, Zeltbett | nachher, im Stand am Halt | nachher, Fahrt Oase → Lichtung | Dattelbahn im selben Lauf |
| --- | --- | --- | --- | --- | --- |
| 3D, Bilder je s (`render` im Mittel) | 28,4–28,5 (0,47–0,48 ms) | 28,4 (0,51 ms) | 26,2 (0,51 ms) | 26,6–26,8 (1,0 ms) | 33,7–33,8 |
| 3D, p50 / p95, längstes Bild | 33,3 / 50 ms, 66,6 ms | 33,3 / 50 ms, 50,1 ms | 33,4 / 50,1 ms, 50,1 ms | 33,4 / 50 ms, 133–167 ms | – |
| 2D, Bilder je s | 59,8–59,9 | 59,9 | 59,9 | 59,9 | 59,9–60 |

Am Zeltbett kostet der Segler nichts. Sein Halt in Seed 1 liegt am Rand vor den Sandbergen, dort zeichnet Software-WebGL mehr (26,2 im Stand, auch ohne Fahrt); beim Fahren baut die 3D-Ansicht unterwegs 45 Stücke der Karte (höchstens 5 ms je Stück), daher die einzelnen langen Bilder.

**Im echten Spiel Bild für Bild** (gebaute Seite, echte Uhr ohne Test-Uhr, je `requestAnimationFrame` die Lage des Wagens; Seed 1, Oase → Lichtung und zurück):

| | 2D | 3D |
| --- | --- | --- |
| unterwegs | 15,5–15,7 s | 15,7–15,8 s |
| längstes Bild | 16,8 ms | 150 ms am Anfang, danach höchstens 50 ms |
| Reisetempo | 7,3–7,4 Felder je s | 8,2 Felder je s |
| Stillstand | nur die ersten 8 Bilder nach dem Anfahren (bis zum ersten Takt), danach keiner | 6 Bilder am Anfang, danach keiner |
| Änderung des Wegs je Bild, p90 / größte | 0,048 / 0,107–0,119 Felder (wie Dattelbahn und Schneeraupe im echten Takt) | 0,09 / 0,15–0,18 (lange Bilder) |
| langsamer als halb so schnell vor dem Halt | 0,17 s | 0,05–0,12 s |

Mit Test-Uhr (Browser-Test, 60 Bilder je s, späte Takte) bleibt die Änderung je Bild unter 0,022 (`MAX_JERK`).

**Paketzeile:** Welt-Paket Sand 132,3 KB (135 520 Bytes, vorher 104,3 KB: eigene Wegsuche, Halte, Modell mit Segel und Weg der Fahrt der Öffnung), über der Grenze 114,8 KB; nach der Regel gemessen + 10 % = 145,6 KB (nach den Ausweichwegen für Seed 56 und 87 gemessen 132,7 KB, nach der Prüfung 133,6 KB). Welt-Paket Fahrzeuge 24,0 von 26,4 KB, vorab gespeichert ohne Three.js 1 369,1 von 1 462,5 KiB: nicht angehoben.

**Bilder:** an beiden Halten (mit goldenem Tritt), unterwegs auf der Lichtung und in der Wüste (zwischen Oase und Durchgang, Sandberge im Bild), bei der Ankunft und nah mit Glitzi im Korb, in 2D und 3D, im Bilder-Branch `bilder/217-sand-9`. Nach dem ersten Ansehen nachgebessert: Das Segel war klein wie eine Fahne (Mast 2 Blöcke, sechs Bahnen) und zerfiel gebläht in Latten mit Lücken; jetzt ist es groß (Mast 2,5, acht Bahnen über die ganze Länge des Wagens hinaus), jede Bahn reicht bis zu ihren Nachbarn, so bleibt es ein Tuch. Der Wimpel saß im Segel, jetzt über der Spitze; Korb und Glitzi sind größer, der goldene Rand am Tritt sichtbar.

### Selbst entschieden (nächst am Auftrag)

1. **Halt in der Oase im Kreis der Portale** (8,5 bis 11,5 Felder vom Zeltbett) wie der Traktor am Waldbett, nicht gleich neben dem Zelt: Dort liegen Wiese, Tröge, Zelt und Sandspur; der Platz im Kreis stand seit Aufgabe 3 für den Segler frei (`portalRing`). Gewählt wird der nächste am Gang mit weiten Kurven; in Seed 1 liegt er nah an der Mündung vor den Sandbergen.
2. **Halt vor dem Sandtor auf der Spur neben der Platte**, zwei Reihen vor ihr: Die Fahrt der Öffnung fährt nie über eine Torplatte, und durch den Bogen geht es danach nur neben ihr vorbei; so fährt er nach dem Ritual gerade weiter.
3. **Glitzi zeigt in Vierteldrehungen** (die nächste von vier Richtungen zur Pyramide): Die Teile sind Quader, schräg gedreht gingen sie nicht. Sie zeigt in der Sekunde nach der Ankunft, solange das Kind noch sitzt (danach steigt sie mit aus).
4. **Kein Gold am Wagen**, nur der Rand des Tritts bis zur ersten Fahrt (wie bei der Dattelbahn, Entwurf: „Gold nur, wo Jonas etwas tun kann“); das Glöckchen ist Bronze.
5. **Einsteigen still** (nur ein Herz), damit es bei einer Fahrt beim Anfahren und beim Ankommen je einmal klingt.
6. **Seed 56 über Schilf, Seed 87 Halt eine Reihe näher**: die Ausweichwege, die auch der Traktor hat; sonst fehlte dort der Segler bzw. die Fahrt der Öffnung.

### Offen

- Der Halt in der Oase liegt im Kreis der Portale, gut 9 Felder vom Zelt; mit dem Vater ansehen, ob er näher ans Zelt soll (dann wäre der Plan der Oase zu ändern).
- Enge Kurven: In 2 von 100 Welten bleibt das Pendel enger als 1 Feld, in 33 enger als 3 (Felsen vor dem Gang); die Fahrt der Öffnung ist in 86 von 600 Wegen enger als 1 Feld (aus engen Buchten der Betten). Er fährt dort langsam, der Guard ist grün; mit Jonas ansehen.
- Bildrate in 3D am Halt vor den Sandbergen (26,2 im Stand) auf Jonas' Gerät messen.
- **Gemeinsame Wegsuche der Bodenfahrzeuge** (aus der Prüfung): `worlds/sand/mitwachsen-segler-weg.ts` ist eine Kopie von `worlds/wald/mitwachsen-traktor-weg.ts` mit anderem Tor und anderen Gegenden (rund 250 Zeilen, ein großer Teil der +28 KB des Welt-Pakets). Gehört in ein gemeinsames `mitwachsen-ride-ground.ts` nur für Pakete (wie `mitwachsen-ride-sled.ts`), nach Tor und Gegenden parametriert, samt der Regel für den Halt am Portalstein; danach das Paket neu messen. Eigener Schritt, weil er den Traktor berührt. **Seit #235 W10a** ist der Teil des Seglers gemeinsam: Weg (`mitwachsen-ride-ground.ts`, `groundOf`) und Fahrt der Öffnung von jedem Bett (`mitwachsen-ride-tor.ts`, `torOf`) liegen allgemein gefasst im Modul für Pakete, der Segler legt sie in `worlds/sand/mitwachsen-segler-weg.ts` und `-tor.ts` nur noch an (verschoben, nicht kopiert; Segler-Tests unverändert grün, Abdrücke der Wüste unverändert); offen bleibt der Traktor und die Regel für den Halt am Portalstein (`findStops` in mitwachsen-segler.ts).
- Aufgabe 10 baut darauf: wann die Fahrt der Öffnung gilt (`seglerTor`, `holdOf`), Erdmännchen, Sandrose, Kamel, Kanne; dort wird auch Glitzis Übergang vom Aufstieg in den Flug am Wolkenbett gemessen (geerbter Punkt aus Aufgabe 1).
- Bekannte Punkte zum Aussehen der Wüste (Bett vor dem Zelt in 3D, gestufte Kanten in 2D, blasse Hänge, Sandflughuhn und Oryx, Krüge, Rutschendüne, Knicke der Rinne in 2D, Dattelbahn von oben) bleiben, wie sie sind.

### Tests

`mitwachsen-segler-traktor-1.test.ts` bis `-3` (neu nach der Prüfung, Seeds reihum in drei Dateien, im Kern: der echte Halt des Traktors ist einer der Plätze, die der Segler meidet, und beide Halte des Seglers sind eben, über Seeds 1–30, im tiefen Lauf 1–100, und die großen Seeds des Traktors), `worlds/sand/mitwachsen-segler.test.ts` (neu: Eintrag, Farben ohne Rot und Gold, `links`; Halte und Strecke über Stichprobe, 140, 320, 628 und 56, im tiefen Lauf Seeds 1–20: im Kreis der Portale, nicht auf der Sandspur, nicht neben der Dattelbahn, am Portalstein, Schritt für Schritt befahrbar, über keine Torplatte, durch den Sandsteinbogen, Platz neben allen Plattformen und allen anderen Fahrzeugen samt Traktor, weite Bögen, gleichmäßig bremsend; nichts außerhalb der Wüste rückt; fahren hin und zurück mit der echten Fahr-Engine, nie gelenkt, Vorladen; **Bild für Bild** hin und zurück samt Wenden: höchstens 0,45 Felder und 0,1 Kurs je Bild, kein Ruck, Reisetempo 6,6 bis 9 Felder je s, sanft an, gleichmäßig in den Halt; Bild: Halteplätze, goldener Tritt bis zur ersten Fahrt, großes gestreiftes Segel, Glitzi im Korb, Blähen in Kurven, abends schlaff mit Laterne, Flattern bei der Ankunft, Glitzi zeigt zur Pyramide, gedreht im Korb; Töne), `worlds/sand/mitwachsen-segler-tor.test.ts` (neu: **Wegsuche von jedem Bett** über Stichprobe und die geerbten Seeds 3714646503, 233, 37, 48 sowie 56 und 87, im tiefen Lauf Seeds 1–20; Seed 233 mit Länge und Dauer). `mitwachsen-bogen-guard.test.ts`: der Segler als Fahrt (Sandtor offen) und neu die Fahrt `segler-tor` von jedem Bett mit Halt vor dem Sandtor, dazu die Seeds 37, 48, 233, 3714646503, 56 und 87 für den Segler. `mitwachsen-dev.test.ts` (`&tor=1`), `mitwachsen-abbau.test.ts` (`links`), Listen der Fahrzeuge in `mitwachsen-ride.test.ts`, `mitwachsen-funkel.test.ts`, `mitwachsen-ballon.test.ts`, `mitwachsen-traktor.test.ts`, `mitwachsen-dattelbahn.test.ts`, `mitwachsen-sand-rutsche.test.ts`. Browser-Test „Spiel: Sandsegler fährt von der Oase auf die Lichtung und zurück, geschmeidig, gleichmäßig in den Halt, ohne Fehler“ (2D und 3D, `e2e/smoke.spec.ts`; nach der Prüfung mit Glitzi als Begleiter: sie sitzt in jedem Bild der Fahrt im Korb, das Segel schwingt je Bild höchstens um eine Stufe).

## Aufgabe 9b: Sandsegler, Aussehen (#217, 23.12.2026)

Nachbesserung aus den Bildern von #232 (nur das Bild; Strecke, Halte, Tempo, Töne, Blähen in Kurven, Flattern, schlaff am Abend und Glitzis Drehung zur Pyramide bleiben). Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, der Abdruck ist derselbe (`mitwachsen-sand-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=sand&tor=1`.

### Gebaut

- **Ein geschlossenes Segeltuch** statt acht senkrechter Bahnen nebeneinander (im Bild ein Zaun aus Latten mit Lücken): sieben waagerechte Streifen übereinander, abwechselnd Orange und Cremeweiß, jeder ein glattes, gebogenes Band (`Ribbon`, wie die Feinteile auf dem Bogen, in 2D und 3D dieselben Körper) vom Mast nach hinten. Jeder Streifen liegt genau auf dem darunter (keine Fuge), alle Streifen haben ihre Punkte an denselben Stellen längs des Baums (`GRID`), so liegen sie Punkt auf Punkt (keine Kante im Tuch). Unten am Baum so lang wie er, oben am Kopf schmal (22 %), das hintere Ende in kleinen Stufen schräg: ein großes, spitzes Trapez. Der Baum reicht weit hinter den Wagen (1,28 Felder vom Mast), das Segel steht vom Baum (1,15) bis an den Korb (2,3). Nach vorn außen gewölbt (`BELLY` 0,24, in Kurven je Stufe 0,03 mehr); der Baum folgt dem Fuß des Tuchs Punkt für Punkt (Bauch, Flattern, Falten), so sitzt der unterste Streifen auf ihm ohne Spalt (nach dem Review: ein gerader Baum ließ unter dem Bauch eine Sichel frei, durch die man Gras sah). Abends schlaff wie bisher, niedriger, mit wenig Bauch und senkrechten Falten durchs ganze Tuch; bei der Ankunft flattert es einmal (eine Welle längs des Baums, für alle Streifen gleich).
- **Glitzi hoch oben im Ausguck-Korb**: Der Korb sitzt jetzt rund (acht Ecken, Weide mit hellerem Flechtring und dunklem Rand, darunter eine Schale) oben auf der Spitze des Masts über dem Kopf des Segels (`BASKET_Z` 2,36), Glitzi mitten darin (`SEGLER_SPARE`, halb so groß), der Schwanz hängt hinten über den Rand; von jeder Seite über Figur und Tuch hinweg zu sehen, in der Oase zeigt sie wie bisher zur Pyramide (`Spare.turn`). Der Wimpel mit Pyramide steht an einem dünnen Stab hinten am Korb.
- **Zur Kamera ausgestellt** (`sheetsOf`, `sheetFor` in mitwachsen-segler-look.ts): Mit dem festen Ausstellen nach rechts (25°) sah die Kamera (aus Süden; 2D immer, 3D in der Wüste immer) das Segel oft nur als Strich von der Kante, in 3D auch am Halt auf der Lichtung von Seed 1. Jetzt stellt der Wagen Baum und Segel zu der Seite aus, auf der das Tuch quer im Bild steht (Ost–West), höchstens `SHEET_MAX` 8 Stufen zu 7°. Die Seite wechselt erst, wenn die andere deutlich besser ist (Hysterese), und dann weich über `GYBE` 10 Felder wie eine Halse; je Bild (50 ms) höchstens eine Stufe. Am Halt steht es wie am Anfang der nächsten Fahrt, beim Wenden nach der Ankunft schwingt es mit, je halben Takt eine Stufe (auch hier je Bild höchstens eine; die größte Spanne von 16 Stufen ist nach 8 der 12 Takte des Wendens durch). Das Blähen in Kurven (`billowAt`) kommt wie bisher dazu. Der Schlüssel des Modells bekommt das Ausstellen nach dem Flattern (`ride:segler:<Blähen>:<Flattern>:<Ausstellen>:<Schalter>`; Blähen vorn und Gold als letztes Zeichen bleiben, wie der Browser-Test sie liest).
- Bleibt: drei Ballonräder, Glöckchen, Wimpel mit Pyramide, Gold nur am Tritt bis zur ersten Fahrt, Laterne am Abend, kein Rot.

### Gemessen

**Seed-Verschiebung: keine.** Nur das Bild ändert sich, die Welt ist Feld für Feld dieselbe; ohne Schalter derselbe Abdruck (Test unverändert grün).

**Segel als Strich** (Anteil der Bilder einer Fahrt, in denen der Baum weniger als halb quer im Bild steht, |cos| < 0,5; Seeds 1–10, 140, 320, hin und zurück): vorher (fest 25° nach rechts) 0 bis 81 %, im Median etwa 30 %; nachher 0 % in Seeds 1–10, 4 bis 7 % in 140 und 320 (dort wechselt es beim Fahren auf die Kamera zu die Seite). Am Halt steht es in jedem gemessenen Seed mindestens 0,8 quer (Test in Seeds 1, 6, 9, 140, 320).

**Bildrate** mit `RIDE=segler node scripts/measure-ride.ts` (Oase → Lichtung, Seed 1), 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, je zwei Läufe, vorher (Stand von main, #232) und nachher im selben Lauf:

| Ansicht | vorher | nachher |
| --- | --- | --- |
| 3D, Bilder je s (`render` im Mittel, längstes) | 27,0–27,2 (0,93–0,96 ms, 7,0–7,1 ms) | 27,0 (0,95–0,96 ms, 7,5–7,6 ms) |
| 3D im Stand am Halt | 26,5 (0,44 ms) | 26,5 (0,42 ms) |
| 2D, Bilder je s | 59,9 | 59,9 |

Das Modell ist kaum schwerer (Segel und Baum rund 125 Vierecke statt 96 aus 16 Quadern; je Aussehen ein Modell wie bisher, mit dem Ausstellen höchstens 17 Stufen mehr).

**Paketzeile:** Welt-Paket Sand 135,3 KB von 145,6 KB (vorher 133,6 KB), Grenze nicht angehoben.

**Bilder:** an beiden Halten (mit goldenem Tritt), unterwegs auf der Lichtung und in der Wüste (zwischen Oase und Durchgang, Sandberge im Bild), in einer Kurve (gebläht), abends (schlaff), nah mit Glitzi im Korb und bei der Ankunft, in 2D und 3D, in Spielhöhe und nah, im Bilder-Branch `bilder/217-sand-9b`.

### Selbst entschieden (nächst am Auftrag)

1. **Waagerechte Streifen** (der Auftrag ließ waagerecht oder schräg zu): Jeder Streifen ist ein durchgehendes Band vom Mast bis an sein Ende, so gibt es keine senkrechte Fuge; das hintere Ende ist in sieben kleinen Stufen schräg (glatte Bänder haben senkrechte Enden).
2. **Ausstellen zur Kamera statt fest nach rechts**: Ohne das wäre das größere Segel in 3D in bis zu vier Fünfteln einer Fahrt nur ein Strich (auch am Halt der Lichtung in Seed 1). Der Wind „dreht“ dafür nicht sichtbar; Baum und Segel schwingen nur langsam auf die Seite, auf der man sie sieht. Die Kamera dreht sich in 3D nicht mit (sonst stimmte die Wahl dort nicht).
3. **Korb auf der Spitze des Masts**, mitten über dem Mast, nicht seitlich: So verdeckt das Segel ihn von keiner Seite.

### Offen

- Beim Fahren genau auf die Kamera zu oder von ihr weg wechselt das Segel die Seite und steht dabei kurz längs (in 140 und 320 bis 7 % der Fahrt). Mit Jonas ansehen.
- Bildrate auf Jonas' Gerät (aus Aufgabe 9 weiter offen).

### Tests

`worlds/sand/mitwachsen-segler.test.ts`: neu „das Segel ist ein geschlossenes Tuch“ (sieben Streifen im Wechsel Orange und Creme, lückenlos übereinander, jeder ein dünnes Band vom Mast ohne Lücke längs, unten breit und weit hinter den Wagen, oben schmal, gewölbt, bis an den Korb, der Fuß auf der Linie des Baums (höchstens 0,05 Felder daneben); auch gebläht, flatternd und schlaff) und „Seed …: das Segel steht zur Kamera quer im Bild“ (Seeds 1, 6, 9, 140, 320, hin und zurück, Bild für Bild: am Halt quer, unterwegs höchstens 10 % als Strich, je Bild höchstens eine Stufe, auch beim Wenden am Halt); angepasst: Glitzi hoch oben im Korb über dem Mast (über dem Kopf des Segels, über 2 Blöcken, über der Figur), der Korb ringsum aus Weide; die Streifen des Segels statt der Bahnen. Die Tests der Fahrt (Halte, Strecke, Bild für Bild, Töne) und der Browser-Test sind unverändert.

## Aufgabe 10: Öffnen (#217, 23.12.2026)

Für das Kind ändert sich nichts: `SAND_LIVE` bleibt aus, ohne Schalter hat das Sandtor keinen Schlüssel, und der Abdruck der Welt des Kindes ist derselbe (`mitwachsen-sand-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=sand&erdmaennchen=1&bett=lichtung|eis|hoehle|lava|wolken|wald` (`&abend=1`: die Erdmännchen kamen schlafend). Gebaut nach dem Muster des alten Spechts der Wald-Welt (Aufgabe 9 dort: Bote im Paket, Spielstand im Kern, Fahrt der Öffnung mit Halt vor dem Tor, Ritual in `State.heave`), Entwurf „Wie kommen wir hin? Das Öffnen“, „Sonderfälle“, „Fahrt und Ritual am Tor“, „Heimweg und Pendel“.

### Gebaut

- **Schlüssel** (`src/data/games/mitwachsen.ts`): `GATES.sand.opens` ist ein Getter hinter `liveOn('sand')`, an `{ key: 'erdmaennchen', after: 'wald' }`, aus wie bisher `'never'`. Die Erdmännchen stehen als Wesen in `SAND_BEINGS` (Name „Erdmännchen“, Pfiff G4 → C5), sind keine Art der Leiste und tragen jetzt die Steine abgebauter Plattformen der Wüste (`CARRIER.sand`, vorher Platzhalter Hase).
- **Auslöser** (`sandWanted` in mitwachsen-pack.ts, `TRIGGERS.sand` in mitwachsen-packs.ts; `erdWanted` im Paket): jede Art aller erreichten Gegenden getroffen, die Wald-Welt eingeschlossen („getroffen genügt“, `OPENING.sand`), das Sandtor zu, der Schlüssel im Spiel; dann holt das Spiel das Paket der Wüste schon vor dem Tor. Beim letzten Tier passiert nichts. Erst beim nächsten Einschlafen in irgendeinem Bett vor der Wüste (Lichtung, Schnee-, Grotten-, Kachelofen-, Wolken- und Waldbett) werden sie fällig.
- **Spielstand im Kern** (`src/scripts/games/mitwachsen-erdmaennchen-save.ts`, wie `mitwachsen-specht-save.ts`): `packs.sand.erdmaennchen` (`stage` `faellig`/`offen`, `schlaeft`, `kamel` `kommt`/`liegt`) und `packs.sand.bett`, kein neues Format, Früchte und Burg bleiben; `erdWaits` (wartet der Segler wach?) fragt auch `waitsAtFoot` in mitwachsen-foot.ts, so fliegt Glitzi das Kind vom Wolkenbett zum Fuß der Treppe; `dawnSand` am nächsten echten Spieltag.
- **Nacht** (`worlds/sand/mitwachsen-erdmaennchen-look.ts`): eine kleine Sandrose auf der Bettdecke, sandfarben, in der Mitte ein sanft schimmernder heller Glanz (`halo`, sonst sähe man sie nachts nicht), sie senkt sich in 2 s, stumm.
- **Morgen** (`MORNING`, Takte ab dem Aufwachen, am Wolkenbett ab Glitzis Landung): gleich neben genau diesem Bett (`seatAt`, seit dem Review eine eigene Wahl: höchstens 3 Felder vom Bett, ganz auf seiner Höhe, vor ihm zur Kamera hin, auch auf der Wiese; in allen geprüften Seeds an jedem Bett 3 Felder davor) ein runder Sandhügel, aus dem Mast und Segel ragen (der Segler steckt `BURY` tief im Sand); die drei Erdmännchen (groß, mittel, klein, `ERD_SIZES`) ploppen nacheinander heraus, machen Männchen, schauen nach links und rechts, pfeifen einmal sanft (nur wo das Kind sie sieht), buddeln mit Sandwölkchen, der Hügel sinkt, der Segler kommt hervor, sie hüpfen auf die Bordwand (im Modell des Seglers, `SeglerLook.erd`). Gut 6 s; bei reduzierter Bewegung steht er gleich frei. Steigt das Kind früher ein (es läuft in unter 2 s hin), ist der Morgen vorbei: Der Segler steht frei, Hügel und Erdmännchen am Platz sind weg, sie sitzen zur Seite gerückt im Segler. Der Pfiff kommt nur zu einem Takt, nie noch einmal auf einen Pfeil. Am Bett kein Halteplatz. Glitzi führt mit Vorrang zum Segler am Bett (`torSight`).
- **Abend**: Wird es Abend, bevor das Kind einsteigt, oder schläft es zur „ins Bett“-Zeit ein, rollen sie sich im Segler zusammen, er schläft (Anstoßen schnarcht), sie pfeifen erst am nächsten Spieltag.
- **Fahrt** (`worlds/sand/mitwachsen-segler-fahrt.ts`, das Fahrzeug für die Fahr-Engine zog aus mitwachsen-segler.ts hierher, weil es den Weg `seglerTor` aus Aufgabe 9 braucht und der mitwachsen-segler.ts braucht): Beim Einsteigen rücken die Erdmännchen zur Seite (hinten auf die Bordwand), Glitzi sitzt im Ausguck-Korb, was das Kind trägt (Korb, Pilze, Äpfel, Eimer, Netz, Früchte), liegt jetzt im Segler (`handsFree`). Er hält zwei Reihen vor der Torplatte, nie auf ihr.
- **Ritual** (`worlds/sand/mitwachsen-sand-ritual.ts`, in Anteilen statt fester Zeit): Schräg vorn links neben dem linken Pfeiler steht das Kamel aus der Tor-Geschichte und schaut in die trockene Mulde (nicht davor: so bleibt ihr goldener Rand frei zu sehen); die drei Erdmännchen springen ab und ploppen nacheinander aus drei Sandlöchern (`POPS`, C4, E4, G4; jedes Loch auf dem nächsten freien Feld nahe dem Weg vom Halt zum Kamel, nie auf einem Ding, der Torplatte oder der Strecke), das letzte zeigt auf die Mulde. Ab `POUR_FROM` (2,6 s) hält das Kind die gefüllte Kanne (Ton mit goldenem Rand und Henkel): Sie schwebt vom Segler bis gut ein Feld vor die Mulde, jeder Guss ein kurzer Bogen; die Mulde hat einen goldenen Rand: jeder Pfeil und jedes Antippen ein Guss, ein Bogen aus Tropfen in die Mulde; ohne Zutun kommt der nächste nach `POUR_ALONE` (2,5 s) von selbst, drei Güsse, ein Fehlschlag ist nicht möglich, jede andere Taste lässt die Figur hüpfen. Dann läuft die gebaute Öffnung (`sandAjar` am Haken `View2D.ajar`, 3,5 s: Fäden, Düne, Platten, die Mulde füllt sich, Tonglöckchen), das Tor ist offen, das Kamel trinkt, einmal spielt die Melodie der Tor-Geschichte „schaukelnd wie ein Kamel“ (`SAND_MELODY`), die Erdmännchen hüpfen zurück in den Segler; nach 3 s fährt er weiter. Nicht gespeichert: Wer mitten darin neu lädt, findet das Tor zu, der Segler wartet wieder am Bett. Wer nach dem Öffnen, aber vor der Ankunft in der Oase neu lädt, findet die Wüste `offen`, das Kamel liegt still am Wasserloch, der Segler steht an seinem Halt in der Oase.
- **Hinein und Kamel**: Der Segler fährt durch den Bogen bis an seinen Halt in der Oase; das Kamel trottet hinter ihm her (`TRAIL` Felder), nach dem Aussteigen zum Wasserloch (`KAMEL_TROT`, 4 s), legt sich (`KAMEL_LIES`) und brummt einmal G3; es liegt dort bis zum nächsten Spieltag (`kamel`). Danach ist die Wüste `offen` und verbunden, der Segler pendelt.
- **„Noch nicht“** am Sandtor (`lacks`): die erste nicht getroffene Art, sonst der Umriss eines Erdmännchens; kein Zähler, kein Rot.
- **Geschichte** `sand-offen` („Am offenen Sandsteinbogen“, Melodie wie die erste Fassung, Text in `mitwachsen-story-texts.ts` und docs/games/mitwachsen.md): am offenen Sandtor und am Klangstein an der Ankunft in der Wüste.
- **Klangstein an der Ankunft** (`SAND.gateStone`) **liegt jetzt links der Sandspur** gleich hinter der Mündung (`[-2, -88]`, vorher rechts `[6, -87]`): Mit der Geschichte `sand-offen` steht er zum ersten Mal in der Welt (bis Aufgabe 9 war sein Platz nur frei gehalten), und am alten Platz engte er die Mündung so ein, dass der Sandsegler in keinem Seed mehr eine Strecke fand. Links liegt er neben keiner Strecke (gemessen unten).
- **Entwickler-Schalter** `?entwickler=sand&erdmaennchen=1&bett=…` (`DEV_ERD`, `withErdmaennchen` in mitwachsen-dev.ts): wie der alte Specht, dazu das Tor im Spechtbaum offen und jede Art der Wald-Welt getroffen; Messung `SPOT=morgen` und `SPOT=tor` in `scripts/measure-sand.ts`.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Erdmännchen am Morgen | ein sanfter Pfiff G4 → C5 (Sinus, 0,34 s, 0,035) | einmal je Morgen der Öffnung, nur wo das Kind sie sieht |
| Erdmännchen ploppen am Tor | C4, E4, G4 (Dreieck, 0,14 s, 0,05) | je eins einmal |
| Gießen | ein leises Plätschern D5 → A4, dann ein Tropfen C5 (0,025 / 0,015) | je Guss, drei |
| Tor offen | die Melodie der Tor-Geschichte (`SAND_MELODY`, leise), ein Herz | einmal |
| Kamel legt sich ans Wasserloch | ein tiefes Brummen G3 (Dreieck, 0,5 s, 0,08) | einmal, nur in der Wüste |
| Sandrose, Einrollen, Halt vor dem Tor, Buddeln, Hügel | stumm | – |

### Gemessen

**Seed-Verschiebung außerhalb der Wüste: keine.** Mit Schalter, alle Pakete, Seeds 1–40: Felder der Lichtung (± 70 ums Lichtungsbett), alle Betten und alle Klangsteine außer dem der Wüste mit dem Schlüssel genau wie ohne ihn (Messung im Container, nicht im Repo). Ohne Schalter derselbe Abdruck (Test). **In der Wüste** steht jetzt der Klangstein an der Ankunft: Seeds 1–100, Halte und Länge des Pendels und die Fahrt der Öffnung von allen sechs Betten mit dem Stein an seinem neuen Platz genau wie ohne Stein (am alten Platz fand der Segler in keinem der 18 geprüften Seeds eine Strecke, eine Reihe näher an der Spur in 15 von 18 nicht).

**Glitzis Übergang vom Aufstieg in den Flug** (geerbter Punkt aus Aufgabe 1, Browser-Test am Wolkenbett, Seed 7, Test-Uhr, je Bild 50 ms): größte Änderung der Geschwindigkeit je Bild 0,049 Felder dort, wo der Aufstieg in den Flug übergeht (sonst unter 0,011, p95), auf 60 Bilder je s umgerechnet 0,005 (Grenze des Bogen-Guards 0,022). Kein Ruck; der Test prüft unter 0,06. Das Aufsitzen davor ist ein Hüpfer der Figur (0,07), kein Teil des Flugs.

**Bildrate** mit `scripts/measure-sand.ts` (Seed 1, 2 CPUs `taskset -c 0,1`, 960 × 540, Software-WebGL im Container, je zwei Läufe zu 12 s):

| Ansicht | Morgen am Lichtungsbett: ohne Bewegung (`STILL=1`, Erdmännchen schlafen) | Morgen: Hügel, Ploppen, Buddeln | am Halt vor dem Sandtor ohne Segler und Ritual (`STILL=1`) | Ritual (Segler hält, Kamel, Erdmännchen, Güsse) |
| --- | --- | --- | --- | --- |
| 3D, Bilder je s (`render` im Mittel, längstes Bild) | 25,3–25,4 (0,62–0,66 ms, 50–67 ms) | 25,4 (0,63–0,64 ms, 100 ms) | 28,9–29,1 (0,46 ms, 50 ms) | 23,9–24,0 (0,77–0,78 ms, 50–67 ms) |
| 2D, Bilder je s (Zeichnen im Mittel) | 59,0–59,1 (9,4 ms) | 59,2–59,6 (9,6–9,7 ms) | 59,9 (1,6 ms) | 59,8–59,9 (2,2–2,7 ms) |

Der Morgen kostet nichts (ein Bild von 100 ms, als der Segler aus dem Sand kommt). Im Ritual steht der Segler mit seinem großen Segel im Bild, dazu Kamel, Erdmännchen und Kanne: 24 statt 29 Bilder je s am selben Feld ohne Segler; die Fahrt des Seglers allein maß in Aufgabe 9 26,6–27,0. `render` bleibt unter 0,8 ms, die Zeit geht wie bei der Sturmglocke in die Füllrate der Software-WebGL. Auf Jonas' Gerät messen (Aufgabe 14).

**Im echten Spiel Bild für Bild** (gebaute Seite, echte Uhr ohne Test-Uhr, je `requestAnimationFrame` die Lage des Seglers; Seed 7, vom Lichtungsbett bis in die Oase samt Ritual, das von selbst gießt; Messung im Container, nicht im Repo):

| | 2D | 3D |
| --- | --- | --- |
| Fahrt samt Ritual | 43,7 s, 2 621 Bilder | 44,0 s, 1 708 Bilder |
| längstes Bild | 33 ms | 150 ms (Software-WebGL, wie in Aufgabe 9) |
| Halt vor dem Tor | 989 Bilder still (das Ritual), davor kein Stillstand | 623 Bilder still |
| in den Halt (Tempo der letzten 13 Bilder, Felder je s) | 2,0 → 1,6 → 1,1 → 0,6 → 0,2 → 0: gleichmäßig | ebenso, im Raster langer und kurzer Bilder |
| aus dem Halt (die ersten 13 Bilder) | 0 → 0,4 → 0,8 → 1,3 → 1,5: weich an | ebenso |
| Änderung des Wegs je Bild, p90 / größte | 0,015 / 0,063 Felder (wie das Pendel in Aufgabe 9) | 0,024 / 0,55 (nach einem Bild von 150 ms) |

Kein Welt-Paket wurde mitten in der Fahrt eingebaut. Die Fahrt der Öffnung ist der Weg `seglerTor` aus Aufgabe 9 (im Bogen-Guard als `segler-tor`); neu sind nur der Halt vor dem Tor und das Wiederanfahren (`Vehicle.hold`, Fahr-Engine unverändert).

**Paketzeile:** Welt-Paket Sand 156,7 KB (160 428 Bytes, vorher 135,3 KB: Erdmännchen, Ritual, Kamel, Modelle), über der Grenze 145,6 KB; nach der Regel gemessen + 10 % = 172,4 KB. Nach dem Review 158,7 KB (eigene Wahl des Platzes am Bett, freie Sandlöcher, Kanne an der Mulde), unter der Grenze. Der Sonderfall Wolkenbett (mitwachsen-foot.ts) fragt jetzt auch den Spielstand der Erdmännchen; die Pakete, die ihn mitbringen, wuchsen darum ein wenig: Welt-Paket Wald 151,4 KB über der Grenze 150,9 KB, nach der Regel auf 166,5 KB; Welt-Paket Wolken 113,8 von 116,6 KB (2,4 % Luft, unter 3 %), nach der Regel auf 125,2 KB. Welt-Paket Fahrzeuge 24,0 von 26,4 KB, vorab gespeichert ohne Three.js 1 391,3 von 1 462,5 KiB (4,9 % Luft): nicht angehoben.

**Bilder:** Nach dem Review neu aufgenommen (der Morgen 3 Felder vor dem Bett mitten im Bild, das Kamel neben der goldenen Mulde, die Kanne gießt dicht an ihr, die Sandlöcher auf freien Feldern). Nacht mit Sandrose, Erdmännchen ploppen, buddeln, Segler bereit, Kamel an der Mulde, Gießen, Bogen offen, Kamel am Wasserloch, in 2D und 3D, in Spielhöhe und nah, im Bilder-Branch `bilder/217-sand-10`. Nach dem ersten Ansehen nachgebessert: Kamel, Kanne, Löcher und Erdmännchen waren zu klein (das Kamel ohne die Größe seiner Art 1,6, die Erdmännchen kleiner als eine Springmaus), die Sandrose nachts nicht zu sehen (jetzt größer, mit sanftem Glanz), der Hügel eckig (jetzt aus gekreuzten Quadern rund).

### Selbst entschieden (nächst am Entwurf)

1. **Das Kind gießt im Sitzen**: Es nimmt die Kanne vom Segler, steigt aber nicht aus; die Kanne schwebt vom Segler bis gut ein Feld vor die Mulde und gießt dort, jeder Guss ein kurzer Bogen aus Tropfen (die Fahrt der Öffnung hat keinen Ausstieg unterwegs, wie der Traktor am Spechtbaum; nach dem Review: vorher blieb sie über dem Segler, und das Wasser flog 4 bis 5 Felder quer über die Front des Tors).
2. **Drei Schritte = drei Güsse**, je ein Pfeil oder ein Antippen; ohne Zutun kommt jeder nach 2,5 s von selbst (wie Tok beim Hau-ruck), so bleibt das Ritual nie stehen.
3. **Das Kamel ist ein eigenes Bild**, kein Tier der Herde: Es steht am Tor, trottet hinterher und liegt bis zum nächsten Spieltag am Wasserloch; das Wasserloch war schon der Lieblingsort der Kamele (Aufgabe 4), mehr braucht es nicht.
4. **Die Erdmännchen hüpfen nach dem Öffnen zurück in den Segler** und sind nach der Ankunft wieder im Erdmännchenbau (dort antworten sie seit Aufgabe 5), ohne Weg dorthin im Bild.
5. **Was das Kind trägt, ist danach weg** (es liegt „im Segler“): Tragen wird ohnehin nicht gespeichert, ein neuer Korb ist an jedem Busch.
6. **Keine Drehung der Kamera im Ritual**: Im Fahrzeug dreht sie nie (wie am Spechtbaum); das Tor ist von Süden zu sehen, wie es auf der Lichtung steht.
7. **`OPENING.sand` bleibt `['sand']`**: Die Gegend `pyramide` gibt es noch nicht (Stufe 2, eigenes Issue); kommt sie, gehört sie dazu.
8. **Klangstein an der Ankunft links der Sandspur** (oben): nächst am geplanten Platz, ohne dass eine Strecke rückt.
9. **Der Segler wartet am Morgen auf der Wiese am Bett** (Review): Die Wiese reicht an jedem Bett 6 Felder weit, mit der Regel des Traktors (keine Wiese) stand er darum immer 6 bis 7 Felder entfernt, in Seed 7 an einer Stufe neben einer Plattform, am Rand des Bilds. Jetzt steht er höchstens 3 Felder vor dem Bett auf seiner Höhe (in allen Seeds der Prüfung genau 3 Felder davor); nur einen Morgen lang, danach fährt er. Der Traktor der Wald-Welt behält seine Regel (`seatBeside` unverändert). Die Fahrt aus der Grotte in Seed 233 wurde dadurch 158 statt 162 Felder lang. Weil die Fahrt nun woanders beginnt, fand die Suche in Seed 16 vom Kachelofen-Bett zwei gleich lange Wege (223 Felder) zu den beiden Spuren neben der Torplatte und nahm den zur kurzen Spur, auf der er aus dem Bogen davor 132 Bilder langsam an den Halt kam (Bogen-Guard, Grenze 84): Bei gleicher Länge nimmt `seglerTor` jetzt die Spur mit dem längeren geraden Stück vor dem Halt.
10. **Einsteigen beendet den Morgen** (Review): Steigt das Kind ein, bevor die Erdmännchen fertig sind, steht der Segler gleich frei und sie sitzen zur Seite gerückt darin (statt das Einsteigen bis zum Ende des Morgens zu sperren: Ein Kind, das hinläuft, soll fahren dürfen).

### Offen

- Bildrate im Ritual in 3D (24 Bilder je s im Container) auf Jonas' Gerät messen.
- Mit dem Vater ansehen: Größe der Erdmännchen, ob die Kanne in der Hand der Figur statt über dem Segler sein soll, Dauer des Morgens (gut 6 s). (Review C: Erdmännchen größer, die Kanne in den Händen der Figur neben dem Segler.)

### Tests

`mitwachsen-erdmaennchen.test.ts` (neu, im Kern: Schlüssel und Auslöser, Spielstand, Hände frei; Nacht und Morgen an jedem der sechs Betten samt Sandrose, Hügel, Ploppen, Buddeln, einem Pfiff, Segler im Sand und frei, Glitzi führt hin; neues Bett, „ins Bett“-Zeit und Abend, vor der Wald-Welt nie, Wolkenbett mit Glitzis Flug zum Fuß der Treppe; von jedem Bett die ganze Fahrt mit Halt vor dem Tor, drei Erdmännchen, drei Güssen ohne Taste, goldener Mulde, Öffnung, einer Melodie, dem Kamel hinterher und am Wasserloch mit einem Brummen; Pfeile gießen schneller; neu laden mitten im Ritual und nach dem Öffnen; zu Fuß nie offen und „Noch nicht“; Töne aus der Pentatonik, leise), `mitwachsen-dev.test.ts` (`&erdmaennchen=1`), `mitwachsen-sand-live.test.ts` (der Schlüssel nur mit Schalter), `mitwachsen-stories.test.ts` und `mitwachsen.test.ts` (`sand-offen`), `worlds/sand/mitwachsen-sand-tiere.test.ts` (die Erdmännchen in `SAND_BEINGS` und im Paket), `worlds/wald/mitwachsen-wald-toene.test.ts` (neue Wörter der Boten). Browser-Test „Spiel: Öffnung der Wüste vom Bett lichtung | wolken | hoehle …“ (2D und 3D, `e2e/smoke.spec.ts`: Morgen mit Hügel und Erdmännchen, Segler auf der Bordwand, Fahrt, Ritual mit einem Guss per Pfeil, offen, Oase, Kamel am Wasserloch; am Wolkenbett Glitzis Übergang vom Aufstieg in den Flug). Bogen-Guard unverändert (`segler-tor` deckt die Fahrt der Öffnung samt Fahrt hinein schon ab).

## Aufgabe 11: Pyramide außen, Stufe 1 (#217, 24.12.2026)

Weiter hinter `SAND_LIVE` (aus): Für das Kind ändert sich nichts, der Abdruck seiner Welt ist derselbe (`mitwachsen-sand-live.test.ts`, die Lava-Welt in `mitwachsen-lava-live.test.ts`). Zu sehen mit `?entwickler=sand`: vom Zeltbett nach Norden zum Pyramiden-Vorplatz laufen. Entwurf: Teil D „Die Pyramide, Stufe 1“.

### Gebaut

- **Die Pyramide** (`worlds/sand/mitwachsen-sand-pyramide-look.ts`, Maße und Farben `PYRAMIDE`, `PYRAMIDE_COLORS` in `src/data/games/worlds/sand/mitwachsen-sand-pyramide.ts`): eine glatte Stufenpyramide auf den 24 × 24 Fußfeldern aus Aufgabe 2, sechs Stufen zu je 2 Feldern und 1,8 Blöcken, oben der Deckstein in Vanille (zusammen 11,8 Blöcke, das Höchste im Spiel). Warmer Sandstein, je Stufe etwas heller, die Seiten dunkler als die Oberseiten, ohne Kanten je Feld, ohne Türme, Streifen, Muster oder Terrakotta; kein Rot, kein Gold. In 2D eine Säule je Feld, je Reihe als großes Ding (`View2D.wide`), so ragt sie auch von unter dem Bild hinein; in 3D in wenigen großen Platten je Stück und Stufe (`pyramidBoxes3d`). Wo sie die Figur, ein Tier oder ein Fahrzeug verdeckt, wird sie durchscheinend (Laub-Art `see`, in 2D wie die Dünen, in 3D durch den Durchblick des Shaders). Weil das Sandtor je nach Seed in jeder Richtung des Felsrings steht, liegt die Pyramide auch vorn zur Kamera; dann steht die Figur an der Tür „hinter“ ihr und sieht man sie durch sie hindurch. Sie kommt als Ganzes aus dem Nebel (`View2D.landmarks`).
- **Die schlafende Tür** in der Rückwand der Türnische: ein Steinflügel aus zwei Hälften mit Fuge unter einem Sturz, darauf eine Sonne mit geschlossenen Augen und Strahlen in Vanille, darunter ein runder Skarabäus ohne Zangen, der langsam atmet (dunkler, mittlerer, heller Bernstein; bei reduzierter Bewegung gleichmäßig). Antwort wie seit Aufgabe 5 (tiefes Summen C3 höchstens zweimal am Tag, Sand rieselt). Wach (#234 P2) mit offenen Augen, der Skarabäus in Aktionsgold, Antwort hell C4 und E4.
- **Sechs Feuerschalen** (Regeln `worlds/sand/mitwachsen-sand-fackeln.ts`, Bild und Ton `mitwachsen-sand-feuer-look.ts`): Säule aus hellem Sandstein (an der Tür 1,5, am Weg 1 Block), runde Bronzeschale mit dunkler Glut. Kalt liegt am Boden ringsum ein goldener Rand mit vier Sonnenstrahlen in Vanille (Aktion, wie die Trittplatten). Läuft das Kind dagegen oder tippt sie an, fliegt Glitzis Funke in einem Bogen hinein (aus Glitzi, wenn sie nah fliegt, sonst von oben), die Flamme springt mit „wuff“ auf, je Schale ein Ton höher. Gespeichert sofort in `packs.sand.fackeln`. Gegen eine brennende Schale bleibt das Kind stehen, und Glitzi hält kurz die Hände warm (ein weiches Glimmen, still). Echtes Feuer wie in der Lava-Welt, aus den Bausteinen des Kerns (unten), gelber als die Glut (`SAND_FIRE`): drei Zungen, die sich wiegen, ab und zu ein Funke, nie im Takt; nur in den Schalen, ihre Felder sind fest, nichts tut weh, kein Rauch; bei reduzierter Bewegung still. Glitzi führt zur nächsten kalten Schale (`FACKEL_SIGHT`, eine Sehenswürdigkeit für alle sechs, gefunden mit der sechsten).
- **Feuer-Bausteine im Kern** (`src/scripts/games/mitwachsen-fire.ts`): Flammenzunge, Funke, Glutfunke, Wiegen und `stillFire`, die Farben als Tokens je Welt (`FireColors`), nur für Pakete (Architektur-Regel `fire-is-for-packs`). Das Lava-Paket baut sein Feuer daraus mit denselben Zahlen (`worlds/lava/mitwachsen-lava-feuer-look.ts`); ein Abdruck des Feuers von vor dem Umzug hält fest, dass es Teil für Teil gleich bleibt (`mitwachsen-lava-feuer-kern.test.ts`).
- **Die Sturmglocke** (`mitwachsen-sand-sturm-look.ts`, ein Objekt, ersetzt die Probe aus Aufgabe 0): 34 Felder Durchmesser, 13 Blöcke hoch, Mitte 5 Felder hinter der Mitte der Pyramide, ihr Rand gleich hinter den Türschalen. 30 schräge Bänder (je aus acht dünnen Strichen am Kreis entlang, die ansteigen, mit Lücken und einem losen Fetzen am Ende) in Ocker und hellem Sand kreisen, immer als Schleier; dazu 10 Körnchen als Windstriche rundum und vor dem Vorplatz in Kopfhöhe des Kindes 17 Windlinien (langer Strich, kurzer, Punkt) und 3 kleine Sandteufelchen, oben eine Haube aus runden Staubwolken als Schleier mit einem Loch, durch das der Deckstein blinkt, und ihr tieferer Saum am Rand der Glocke. Ohne echten Schatten, auch über dem Nebel. 2D zeichnet die hintere Hälfte vor der Pyramide und die vordere danach; steht die Figur im Bild dahinter, wird sie durchscheinend und die Haube fehlt. Mit jeder Flamme dreht sie langsamer (stetig, ohne Sprung), die Haube wird heller. Solange sie da ist, schiebt der Wind aus der Türnische zurück (die Figur bleibt stehen, ein leises Rauschen einmal je Annäherung: wer gedrückt hält, hört es nur beim ersten Mal, wieder erst nach 1,5 s ohne Drücken). Der Deckstein blinkt ab und zu auf, nie im Takt.
- **Der Abzug** (einmal im Spiel, 10 s): Alle Flammen züngeln einmal hoch, die Drehung wird langsamer bis zum Stillstand, die Bänder sinken zu Sand, die Haube löst sich in helle Wölkchen auf, ein Glitzern zieht einmal um den Deckstein, dann einmal der Akkord. Danach liegen zehn kleine Sandhaufen am Fuß, die Tür liegt frei.
- **Spielstand** `packs.sand.fackeln`: die Nummern der brennenden Schalen (0 und 1 an der Tür, 2 bis 5 am Weg; im Bau als `Cell.note` der Schale), sortiert, ohne doppelte, Kaputtes fällt weg, andere Einträge von `packs.sand` bleiben; kein neues Format. „Sturm fort“ folgt aus den sechs Schalen (`stormGone`) und wird nicht eigens gespeichert. Alte Stände ohne Eintrag: alle kalt.
- **Anschluss an die Pyramide von innen** (#234): Die Tür wacht erst auf, wenn draußen alle sechs Schalen brennen (`StagePlace.ready` in `src/data/games/mitwachsen-stage.ts`, neutral geprüft von `placeReady` in `mitwachsen-stage-door.ts`). `doorStage` (Sturm, schlafend, wach) ist das einzige Tor für P5: Es sagt, wann das Tür-Ereignis gilt; die wache Tür antwortet schon hell, das Hineingehen hängt P5 dort an. `InsideSlot.door` bleibt das vordere Feld der Türnische, dort steht das Kind nach „raus“.

### Töne dieser Aufgabe

| Ereignis | Ton |
| --- | --- |
| Glitzi pustet eine Schale an | „wuff“ (ein kurzer, tiefer Schub nach oben, A2), dann je Schale C4, D4, E4, G4, A4, C5 |
| Glitzi ruft zur nächsten kalten Schale | nur ein leises „wuff“ |
| Wind in der Türnische | ein leises Rauschen hinab (G2), einmal je Annäherung (erst nach 1,5 s ohne Drücken wieder) |
| der Sturm zieht ab | ein langes, leiser werdendes Rauschen hinab (G3), nach gut 7 s einmal C4, E4, G4, C5 |
| die wache Tür | C4, dann E4, einmal je Annäherung (`DOOR_QUIET`: erst nach 1,5 s ohne Drücken wieder) |
| brennende Schalen, warme Hände, Sturmglocke, Haufen, Glanz des Decksteins | still |

### Gemessen

Bildrate mit `node scripts/measure-sand.ts` (neu `SPOT=pyramide`: Vorplatz fünf Felder vor der Tür, Blick zur Tür; `FACKELN=n` zündet vorher n Schalen an), 2 CPUs, 960 × 540, Software-WebGL im Container, fester Seed des Messskripts, je Lauf 12 s, zwei Läufe; vorher = origin/main an derselben Stelle (die Pyramide als niedrige Stufe, mit und ohne Probe der Sturmglocke):

| Ansicht | vorher ohne | vorher mit Probe | Sturm, 0 Schalen | Sturm, 3 Schalen | Sturm fort |
| --- | --- | --- | --- | --- | --- |
| 3D, Bilder je s | 31,8–32,3 | 28,1–28,2 | 28,6–28,7 | 28,4 | 29,9–30,0 |
| 3D, `render` im Mittel | 0,64–0,79 ms | 0,69–0,73 ms | 0,68–0,71 ms | 0,71–0,72 ms | 0,68–0,73 ms |
| 2D, Bilder je s (`draw` im Mittel) | 59,8–59,9 (1,04–1,07 ms) | 59,8–59,9 (1,02–1,05 ms) | 59,8–59,9 (1,30–1,32 ms) | 59,9 (1,37 ms) | 59,8–59,9 (1,41–1,45 ms) |

Die echte Sturmglocke kostet so viel wie die Probe. Die Pyramide selbst kostete zuerst die Hälfte der Bildrate in 3D (17 Bilder je s): eine Säule je Feld mit Schattenwurf. Ohne Schattenwurf und in großen Platten je Stück und Stufe kostet sie noch etwa 2 Bilder je s. Auf Jonas' Gerät nachmessen (Aufgabe 14).

- **Keine Seed-Verschiebung:** Die Aufgabe ändert keine Lage. Neu im Bau ist nur die Nummer jeder Feuerschale (`Cell.note`) in der Wüste; Ringweg, Halte, Strecken und Wohnorte bleiben.
- **Paket:** Welt-Paket Sand 173,4 KB, über der Grenze 172,4 KB, darum nach der Regel gemessen + 10 % = 190,7 KB. Vorab gespeichert ohne Three.js 1 425,5 KiB von 1 462,5 KiB (2,5 % Luft), darum nach der Regel auf gemessen + 10 % = 1 568,1 KiB.

### Selbst entschieden (nächst am Entwurf)

1. **Die Türnische sperrt der Wind, nicht ein neuer Grundriss.** Der Entwurf lässt den Grundriss beim Abzug einmal neu bauen („nach dem Maulwurf-Muster“). Die Türnische ist seit Aufgabe 2 begehbar; jetzt schiebt der Wind im Sturm aus ihr zurück (Regel beim Hineinlaufen), die Felder bleiben dieselben. So rückt beim Abzug nichts, und kein Neubau der Welt ist nötig.
2. **Glitzis Funke statt Glitzis Flug.** Glitzi fliegt im Paket der Wolkenwelt; die Wüste lässt darum, wie bei der Glitzerspur vom Gipfel (Aufgabe 5), einen Funken in Glitzis Farben aus ihr (oder von oben) in die Schale fliegen, und beim Abzug zieht ein Glitzern einmal um den Deckstein.
3. **Der goldene Rand liegt am Boden** rund um die Säule (mit vier Sonnenstrahlen), nicht auf der Schale: Auf der Schale verdeckte er die Bronze, am Boden liest er sich wie die Trittplatten.
4. **Kein dauerndes Rauschen der Glocke.** Der Entwurf nennt ein leises, an- und abschwellendes Rauschen in der Nähe. Ein Ton, der ohne Zutun wiederkehrt, verstieße leicht gegen „nichts im Takt“; die Glocke ist darum stumm, es rauscht nur, wenn der Wind zurückschiebt.
5. **Haube als Ring mit Loch und als Schleier**, durch das Loch blinkt der Deckstein; liegt die Pyramide zur Kamera, fehlt sie, sonst läge sie als Schleier über dem halben Bild.
6. **Die Tür bleibt 2 Felder breit** (Grundriss aus Aufgabe 2), nicht 3 wie im Entwurf: Sonst rückten Vorplatz und Schalen.

### Offen

- Bildrate in 3D vor der Pyramide auf Jonas' Gerät messen (Aufgabe 14).
- Mit dem Vater ansehen: Größe der Sonne auf der Tür, Farben der Bänder, ob die Glocke deutlich genug als Sturm zu erkennen ist (in 2D sieht man von ihr meist nur den unteren Teil, die Kamera ist nah).

### Nachbesserung nach dem Review (24.12.2026)

- **Sturm erkennbar** (Review: „Bänder lesen sich wie Bretter oder Bänke“): Die Bänder sind keine deckenden Platten mehr, sondern dünne Striche (0,13 hoch, 0,08 dick) mit Lücken und einem losen, helleren Fetzen am Ende, in Ocker und Sand statt Holzbraun und Rost, immer durchscheinend (Schleier `veil`, ganz durchscheinend, wenn die Figur dahinter steht). Die Körnchen fliegen jetzt mit den Bändern statt gegen sie. Am Vorplatz, wo das Kind steht, ziehen Windlinien (langer Strich, kurzer, Punkt) und drei kleine Sandteufelchen (Punkte auf einer Spirale, die sich dreht und steigt) in Kopfhöhe durch, in Ocker, das sich vom grauen Pflaster abhebt: So liest man Wind auch in 3D, wo die Kamera fast von oben schaut. Zusammen bleiben es 60 Bänder und Teilchen (Entwurf: 40 bis 60).
- **Saum der Haube**: ein Ring aus Staubwolken am Rand der Glocke, gut 4 Blöcke unter ihrem Dach. In 2D liegt er sichtbar über den oberen Stufen. In 3D schaut die Kamera fast senkrecht hinab und sieht vom Vorplatz aus an der Tür nur gut 3 Blöcke hoch (auch weiter weg auf dem Weg liegt die Pyramide über dem Bildrand): Eine Haube so tief hinge vor der Tür und wäre keine Haube mehr. In 3D tragen deshalb die unteren Bänder, die Windlinien und die Sandteufelchen den Sturm, die Haube bleibt ein Bild für 2D (abgelehnt aus dem Review, mit Grund).
- **Kein Ton im Takt**: Das Rauschen in der Türnische klingt einmal je Annäherung (wer den Pfeil hält, hört es nur beim ersten Mal, wieder erst nach 1,5 s ohne Drücken), ebenso C4 E4 der wachen Tür (`DOOR_QUIET`); vorher klang es beim Halten alle 1,5 s bzw. 2,4 s.
- **Eine Wahrheit für die Tür**: `StageReady` trägt die verlangten Einträge (`ids`, die Pyramide: 0 … 5), `placeReady` zählt nur diese; so sagt es dasselbe wie `stormGone`. Einziges Tor für P5 bleibt `doorStage`.
- **Gemessen danach** (wie oben): 3D im Sturm 28,8 Bilder je s, Sturm fort 29,8–29,9, 2D 59,8–59,9.

### Tests

`worlds/sand/mitwachsen-sand-pyramide.test.ts` (neu: Lage in den Seeds 1, 2, 3, 7, 140, 320, also in jeder Richtung des Sandtors; Stufen, Höhe, Nachbarn höchstens eine Stufe auseinander; 2D je Reihe eine Säule je Feld, 3D wenige Platten mit derselben Höhe je Feld; durchscheinend, glatt, ohne Schatten, kein Rot, kein Gold; Tür mit zwei Hälften; Nebel; Anzünden mit Ton je Schale, die sechste weckt den Abzug; warme Hände; Töne; goldener Rand nur kalt; Glitzis Funke vor der Flamme; Hinführen; Schalen im eigenen Feld; Glocke aus 60 Bändern und Teilchen (dünne Striche im Schleier, Windlinien am Vorplatz, Saum der Haube), ohne Schatten, langsamer mit jeder Flamme, still bei reduzierter Bewegung; Wind in der Türnische (einmal je Annäherung, auch die wache Tür); Abzug und Haufen; `placeReady` gleich `stormGone`; schlafende und wache Tür; Spielstand speichern und laden, alte und kaputte Stände, für immer), `worlds/lava/mitwachsen-lava-feuer-kern.test.ts` (neu: Feuer der Lava-Welt Teil für Teil wie vor dem Umzug), `mitwachsen-stage.test.ts` (die Tür wacht erst mit allen sechs Schalen auf), `worlds/sand/mitwachsen-sand-orte.test.ts` (die Tür antwortet, sobald der Sturm fort ist; die Schale zündet). Die Probe aus Aufgabe 0 und ihr Test sind entfernt.

Im Browser (seit dem Review): `e2e/smoke.spec.ts` „Spiel: Pyramide außen, sechs Feuerschalen anzünden, der Sturm zieht einmal ab, nach dem Neuladen frei …“ in 2D und 3D mit Seed 3 (die Pyramide liegt zur Kamera): sechs Schalen durch Hineinlaufen (Flamme im Bild, `packs.sand.fackeln` 0 … 5), `sturm` genau einmal, nach dem Abzug keine Glocke, zehn Haufen; gespeichert über den echten Weg des Spiels und neu geladen: sofort fort, Türnische begehbar, kein Rauschen, die Figur in der Nische zu sehen (in 3D verdeckte die Pyramide sie ohne das Durchscheinen).

## Aufgabe 11b: Buddelstellen (#217, 24.12.2026)

Wunsch von Jonas, vom Vater am 24.12.2026 entschieden. Weiter hinter `SAND_LIVE` (aus): Für das Kind ändert sich nichts, der Abdruck seiner Welt ist derselbe (`mitwachsen-sand-live.test.ts`). Zu sehen mit `?entwickler=sand`: Die Stellen liegen offen in der Wüste, Glitzi führt hin.

### Gebaut

- **Sechs feste Stellen** (`SAND.buddel` in `src/data/games/worlds/sand/mitwachsen-sand.ts`, im Grundriss Art `soft`, im Bau `buddelstelle` mit ihrer Nummer in `Cell.note`, begehbar): zwei innen im Ring (westlich vom Spurenfeld, südöstlich davon), eine zwischen Kakteengarten und singender Düne, zwei links und rechts vor dem Pyramiden-Vorplatz, eine östlich der Oase. Je ein Feld freier Sand: nicht auf Weg, Düne, Pflaster, Gleis oder Rutsche, nicht im Wasser, nicht an der Pyramide, nicht in der freien Stelle für ihr Inneres, in keinem Lieblingsort, mindestens 8 Felder auseinander. Kein freies Graben, die Welt bleibt, wie sie ist.
- **Erkennbar:** ein Fleck aus hellem, weichem Sand mit vier Wellen (heller Kamm, schmaler Schatten). Heute schon gebuddelt: glatter Fleck ohne Wellen.
- **Buddeln** (Regeln `worlds/sand/mitwachsen-sand-buddel.ts`): Läuft die Figur auf die Stelle (Pfeil oder Antippen, das Antippen läuft hin und hinein), kniet sie und schaufelt abwechselnd mit beiden Händen (`digFigure` in `src/data/games/mitwachsen-dig-figure.ts`, vom Kern gezeichnet über `View2D.digging`), Sand fliegt in Bögen, vor ihr wächst ein Loch mit einem Wall aus Aushub. 1,4 s (`BUDDEL.dig`), so lange bleibt sie stehen (`hold`, ohne Hüpfer).
- **Ein Fund je Stelle** (`FUNDE` in `src/data/games/worlds/sand/mitwachsen-sand-buddel.ts`): Sandrose (dieselbe wie die der Nacht), bunte Scherbe, Skarabäus, kleine Quelle, Schneckenstein, Glasperle. Er steigt aus dem Loch, schwebt mit einem Glitzern vor ihm (zur Kamera hin, in 2D sonst hinter der Figur) und sinkt kleiner werdend zurück; der Skarabäus hüpft heraus und krabbelt davon, bis er sich eingräbt; aus der Quelle sprudeln Tropfen, und das Loch steht voll Wasser, bis es zuweht. Nichts Gruseliges, kein Rot, kein Gold.
- **Album:** Die Funde stehen in der Leiste unten nach den Arten der Wüste als eigene Gruppe kleinerer Plätze (`View2D.finds`, `FIND_SIZE` in mitwachsen-album.ts), noch nicht gefunden als Umriss mit Fragezeichen wie die Tiere. Auf dem schmalen Handy (320 px: acht Arten, Zeichen der Gegend und sechs Funde wären 456 px breit) stehen die Funde als eigene Reihe mittig über den Arten (`albumLayout`), die Reihe der Arten bleibt wie ohne Funde.
- **Zuwehen:** Der Wind weht das Loch in 90 s (`BUDDEL.fill`) langsam zu, ab und zu gleitet ein Korn hinein; danach glatter Sand bis zum nächsten Spieltag (`State.day`, nach dem Schlafen). Am selben Tag stiebt auf der Stelle nur still ein wenig Sand (`zu`), am nächsten kann man wieder buddeln, und der Fund kommt wieder heraus.
- **Spielstand** (kein neues Format): `packs.sand.buddel` = `{ tag, heute }` (welche Stellen am Spieltag `tag` gebuddelt sind) und `packs.sand.funde` (Nummern der Funde, sortiert, für immer). Gespeichert sofort beim Beginn des Buddelns. Kaputtes fällt weg, andere Einträge von `packs.sand` bleiben; alte Stände ohne Eintrag: nichts gefunden.
- **Glitzi zeigt die Stellen** (`BUDDEL_SIGHT`): zur nächsten Stelle, deren Fund noch fehlt und die heute frei ist, bis alle sechs im Album sind; der Ruf ist der Ton des Funds, leiser.
- **Fahrzeuge:** Der Sandsegler fährt über eine Buddelstelle wie über flache Zierde (`SOFT` in mitwachsen-segler-weg.ts), so rückt keine Strecke; keine Strecke liegt an einer Stelle (Test).

### Töne dieser Aufgabe

| Wann | Ton |
| --- | --- |
| Sandrose | E5, dann G5 (Sinus, 0,36 s und 0,5 s, die zweite 0,14 s später, höchstens 0,045) |
| bunte Scherbe | G5, C6 |
| Skarabäus | C5, D5 |
| kleine Quelle | A5, G5 |
| Schneckenstein | D5, A5 |
| Glasperle | A5, C6 |
| Buddeln, Zuwehen, heute schon gebuddelt | still |

Ein Ton je Fund, aus der C-Pentatonik, nur nach Buddeln, nichts von selbst (10 Minuten Stillstand: kein Ereignis, Test).

### Gemessen

- **Keine Seed-Verschiebung außerhalb der Wüste:** Die Aufgabe ändert nur Felder im Grundriss der Wüste. In der Wüste wohnen auf den sechs Feldern keine Tiere mehr (Wohnplätze `spots` ohne Dinge); wo der Seed eines der drei verteilten Tiere einer Art dorthin legte, rückt es auf einen anderen freien Platz. Strecken von Segler, Dattelbahn und Rutsche unverändert (Segler: Stellen zählen wie flache Zierde).
- **Paket:** Welt-Paket Sand 183,3 KB von 190,7 KB (vorher 173,4 KB), Kern 272,4 KB von 296,7 KB, vorab gespeichert ohne Three.js 1 436,8 KiB von 1 568,1 KiB: keine Grenze angehoben.
- **Bilder:** jede Stufe (Wellen, Buddeln, Fund, Skarabäus, Quelle, Loch, Zuwehen, glatt, Album) in 2D und 3D von nah, im Bilder-Branch `bilder/217-sand-11b`. Nach dem ersten Ansehen nachgebessert: Der Wall des Lochs ist ein Ring (in 3D deckte der volle Wall das Loch zu), die Wellen kräftiger, der Fund schwebt vor das Loch und ist größer (in 2D stand er hinter dem Kopf der Figur). Nach dem Review: Der Fund schwebt zusätzlich seitlich weg von der Figur, darunter liegt ein weicher Schatten auf dem Sand, das Glitzern ist größer; die Sandrose als Fund (über dem Loch und im Album) hat dunklere Seiten und keinen Schimmer der Nacht, sonst war sie Creme auf Creme. Bilder mitten im Zeigen in 2D, 2D bei 320 px und 3D.

### Selbst entschieden (nächst am Auftrag)

1. **Sechs Stellen** (Auftrag: 5 bis 7), je eine für jeden der sechs Funde, so hat jede Stelle ihren eigenen.
2. **Buddeln beim Draufgehen:** „Figur drauf, Antippen oder Pfeil“ heißt hier: Wer per Pfeil auf die Stelle läuft oder sie antippt, buddelt; ein zweiter Druck ist nicht nötig (kein Warten, nichts zu verstehen).
3. **Der Fund geht ins Album, nicht in die Hand:** Er zeigt sich über dem Loch und sinkt zurück; getragen wird nichts (Tragen wird nicht gespeichert, und die Hände bleiben frei für Korb und Kanne).
4. **Am nächsten Spieltag derselbe Fund** an derselben Stelle (fest, wiedererkennbar), mit seinem Ton; das Album zählt ihn nur einmal.
5. **Die kniende Figur zeichnet der Kern** (eine Haltung wie das Hände-Wärmen an der Lava), das Paket sagt nur, wann (`View2D.digging`); was sie trägt, kommt beim Knien mit tiefer.
6. **Funde als eigene Gruppe in der Leiste** (kleiner als die Arten), nur in der Wüste; so passt die Leiste auf dem Tablet.

### Offen

- Mit Jonas ansehen: Erkennt er die Stellen als Buddelstellen, sind die Funde groß genug, passt die Leiste auf sein Gerät.
- Bildrate an einer Stelle beim Buddeln auf Jonas' Gerät (Aufgabe 14); im Container nicht eigens gemessen (höchstens elf kleine Körper zusätzlich).

### Tests

`worlds/sand/mitwachsen-sand-buddel.test.ts` (Grundriss: 5 bis 7 Stellen auf freiem Sand, nicht auf Weg, Düne, Pflaster, im Wasser, an der Pyramide, in der freien Stelle oder einem Lieblingsort, mindestens `buddelGap` auseinander, ringsum begehbar, fern von Gleis, Rutsche und Halten; gebaut in den Seeds der Stichprobe, 140 und 320: da, vom Zeltbett erreichbar, keine Strecke daran; Buddeln, Halten, ein Fund je Loch, `zu` am selben Tag, am nächsten wieder; Spielstand speichern und laden, alte und kaputte Stände; Hinführen; Töne; 10 Minuten Stille; Bild: Wellen, Loch, Fund, Skarabäus, Quelle, Zuwehen, still bei reduzierter Bewegung, kein Rot, kein Gold, 2D und 3D dieselben Körper; Leiste; kniende Figur), angepasst `worlds/sand/mitwachsen-sand-orte.test.ts` (die Buddelstelle antwortet). Im Browser `e2e/smoke.spec.ts` „Spiel: Buddelstelle der Wüste, buddeln, Fund ins Album, nach dem Neuladen heute schon gebuddelt …“ in 2D und 3D.

## Aufgabe 11c: Pyramidenplatte und Eingang (#217, 24.12.2026)

Wunsch des Vaters, entschieden am 24.12.2026: Im Spieltest lag die Pyramide im Bild unten, und den Eingang sah man nicht (das Sandtor im Süden: Die Tür der Pyramide schaut dann weg von der Kamera). Weiter hinter `SAND_LIVE` (aus): Für das Kind ändert sich nichts, der Abdruck seiner Welt ist derselbe (`mitwachsen-sand-live.test.ts`). Zu sehen mit `?entwickler=sand`.

### Gebaut

- **Goldene Platte** mitten auf dem Vorplatz zwischen den vier Feuerschalen am Weg, zwei Felder breit auf dem Weg zur Tür, neun Reihen vor ihr (`SAND.entrance.plate`, `pyramidenplatte`, begehbar), oval mit Rand, eingelegt eine Sonne in Bernstein. Gold heißt Aktion: Darauf dreht die Kamera.
- **Drehung zum Eingang:** dieselbe Drehung wie an den Torplatten (`mitwachsen-turn-pace.ts`, `mitwachsen-turn.ts`, `mitwachsen-turn-3d.ts`), verallgemeinert auf „Blickplatten“: Ein Welt-Paket meldet eine Front mit Platte (`View2D.fronts`, `Front` in `mitwachsen-front.ts`), die Drehung sucht erst ein Tor, dann eine Front (`PlateTurn.aim`), die Lage folgt aus `out` (bei der Pyramide gleich der des Sandtors), am Ziel rückt die Kamera wie die Front es sagt (`turnView(zustand, reach)`: Neigung 40°, 20,5 Felder, Blickpunkt 3,2 Felder zur Tür, Blickhöhe 3,0; der Eingang ist höher und weiter weg als ein Tor). Bedingung, Vorspiel und Ritual bleiben den Toren vorbehalten, `TURN_REST` und alle Werte der Tore sind unverändert (ihre Tests laufen weiter, `turnView` ohne `reach` wie bisher). Nachgeladen wird die Drehung auch, wenn die Figur einer Front nah kommt.
- **Postkarte der Front:** in 2D, bei reduzierter Bewegung und mit „Kamera bewegen: aus“ nach einer Sekunde auf der Platte, anders als an den Toren auch, wenn die Tür nach Süden schaut (`frontCard`): In 2D sieht man den neun Reihen entfernten, 5,6 Blöcke hohen Eingang sonst nicht ganz. 3D rendert die Kamera der Postkarte vor der Front (`Front.card`), 2D zeichnet das Paket den Eingang von vorn (`View2D.frontCard`, `mitwachsen-sand-eingang-karte.ts`, dieselben Quader in einer Lage mit der Tür nach Süden, fein wie im Spiel).
- **Prächtiger Eingang** (`mitwachsen-sand-eingang-look.ts`, Maße und Farben in `src/data/games/worlds/sand/mitwachsen-sand-eingang.ts`): breite Treppe aus drei flachen Stufen (vier Felder breit, zwischen den beiden großen Feuerschalen) hinauf auf den Absatz in der Türnische; Vorhalle mit zwei Säulen (Schaft über Kreuz, zwei Bänder in tiefem Bernstein, Kapitell im Stein der Säule) und Sturz mit dunkleren Seiten, vorn daran die große geflügelte Sonnenscheibe (Scheibe in Bernstein, drei Lagen Federn in blasser Vanille und tiefem Bernstein, die Enden hochgebogen); dahinter die Fassade (zwölf Felder breit, 4,4 Blöcke hoch, mit Gesims) mit zwei senkrechten Bildstreifen und zwei Friesen aus eigenen, einfachen Hieroglyphen (5 × 5 Steinchen: Sonne, Auge, Katze, Wasser, Skarabäus; Palme, Kamel, Fennek, Vogel, Strauß; Chamäleon) in Dunkelbraun, Türkis und Bernstein; die Tür im Grund der Nische hoch (2,35 Blöcke) mit goldenem Rahmen, Gold nur dort und auf der Platte. Kein Schmuck sieht aus wie das Aktionsgold (nach dem Review: Flügel, Kapitelle, Halsband und glühende Augen waren so hellgelb wie Platte und Rahmen; jetzt tiefer Bernstein, Creme und Orange, geprüft nach Farbton, Helligkeit und Buntheit). Sonne und atmender Skarabäus bleiben auf der Tür, die Tür, ihre Felder und ihr Ereignis bleiben dieselben (der Port ins Innere, #234, kommt an genau diese Tür).
- **Drei Pharaonenkatzen** (`mitwachsen-sand-katzen-look.ts`): Statuen aus cremigem Kalkstein in Tiergestalt, freundlich, mit runden Gesichtern (Köpfe aus Lagen, oben, unten und vorn eingerückt, breite Backen, eine Schnauze aus zwei runden Backen) und verschlafenen Augen, ohne Waffen. Bastet sitzt groß und aufrecht mittig auf dem Sturz (spitze Ohren aus schmaler werdenden Stufen, Halsband in Creme, Stein und Ohrring in Bernstein), Sekhmet liegt als Löwin lang und flach der Länge nach über ihrem Sockel links der Treppe, die Vorderpfoten zur Treppe gestreckt, den Kopf mit rundem Mähnenkranz in Ocker und runder Sonnenscheibe dem Kind zugewandt (wie die liegenden Löwen alter Tempel), Mafdet sitzt schlank und gefleckt mit langen Beinen und den dunklen Tränenlinien der Gepardenkatze rechts davon. Links und rechts gelten so, wie das Kind von der Platte aus schaut, in jeder Lage der Wüste (der Eingang hat seinen eigenen Rahmen, die Abbildung des Grundriss spiegelt in zwei Lagen).
- **Die Katzen schauen her:** Steht das Kind auf der Platte, drehen sie in 1,4 s die Köpfe zu ihm (Augen und Schnauze rücken, der Blick senkt sich), wachen auf und blinzeln eins nach dem anderen, danach selten und nie im Takt. Brennen alle sechs Feuerschalen, glühen ihre Augen warm, und Bastet gähnt einmal je Besuch. Bei reduzierter Bewegung und mit „Kamera bewegen: aus“ steht alles still (die Augen sind auf der Platte gleich offen). Die Köpfe sind Körper (`RideBody.fixed`: Sie machen ihren Stein nicht durchsichtig), Bastet ist es als ganze Statue; Sockel und die Leiber von Sekhmet und Mafdet sind feste Quader. In 2D scheinen die Körper mit, wo ein großes Ding in ihrer Reihe oder davor dort durchscheint, wo sie stehen oder sitzen (`fixedAlpha` in `mitwachsen-render.ts`): Liegt die Pyramide im Bild unten, stand Bastets Rücken sonst ganz über dem durchscheinenden Sturz.
- **Grundriss:** Stufen und Absatz sind begehbares Pflaster (`pyramidentreppe`, je Stufe 0,06, der Absatz 0,18 Blöcke hoch wie die nahen Wurzeln der Wald-Welt: Es verschwinden nur die Sohlen; die Höhen der Felder bleiben), die beiden Sockel feste Felder auf dem Vorplatz (`katzensockel`); die Felder der Pyramide in ihren zwei vorderen Reihen (zwölf breit) und der Tür baut der Eingang. In 2D je Reihe mit der Pyramide, in 3D je Feld (ganze Quader, so wenige wie möglich); mit der Pyramide aus dem Nebel. Durchscheinend (`see`) ist nur, was in dieser Lage zwischen Kamera und Figur stehen kann (`seeing`: Kamera im Süden, gedreht vor dem Eingang und dazwischen, Strahl von jedem begehbaren Feld); liegt die Tür zur Kamera, bleiben Fassade neben der Nische, Tür, Bildstreifen und Stufen fest.

### Töne dieser Aufgabe

Keine. Die Antwort der Platte ist das Bild (Drehung, Postkarte, Katzen); die Tür antwortet wie seit Aufgabe 5.

### Gemessen

- **Bildrate** (`node scripts/measure-sand.ts` nach dem Build, Seed 1, 2 CPUs, Software-WebGL): vor der Tür (`SPOT=pyramide`, alle Schalen an) in 3D vorher 30,4 Bilder je s (`render` 0,63 ms), nachher 24,2 (0,69 ms); auf der Platte mit gedrehter Kamera (`SPOT=platte`, neu) 23,2 (0,67 ms); am Zeltbett unverändert 28,7. In 2D 59,9 vor der Tür und auf der Platte. Die Zeit geht in die Füllrate der Software-WebGL (das Bild lag vorher knapp unter 33 ms und springt nun auf 50 ms), nicht in `render`; ganz ohne Eingang 32,1. Gegengemessen: Köpfe, Durchblick und Schattenwurf kosten nichts Messbares; die Zahl der Quader schon (ganze Quader in 3D statt Stücken je Reihe, zusammengefasste Steinchen der Hieroglyphen und schlichtere Säulen brachten 22,3 → 24,2). Auf Jonas' Gerät nachmessen (Aufgabe 14).
- **Bildrate nach dem Review** (24.12.2026, am selben Tag gegen den Stand davor gemessen, beide Builds nacheinander): Durchblick nur, wo ein Teil zwischen Kamera und Figur stehen kann (`seeing`), keine eigene dunkle Lage mehr hinter den Flügeln. Vor der Tür vorher 23,0 und 23,1, nachher 22,5 und 23,7; auf der Platte vorher 21,8, nachher 22,5 und 22,0. Das bringt nichts Messbares. Aufgeschlüsselt (eine Probe, je Teil weggelassen; ganz ohne Eingang 31,6): ohne Fassade 25,7, ohne Treppe und Absatz 24,6, ohne Tür 24,3, ohne Bildstreifen 24,2, ohne Statuen und Köpfe 25,4, ohne Säulen, Sturz und Bildstreifen 25,1, ohne Tür, Fassade, Treppe und Absatz 26,9. Kein Teil allein trägt die Kosten: Die Bilder liegen knapp über 33 ms, jedes Teil kostet ein wenig. In 2D auf der Platte unverändert 59,9 (Zeichnen 1,56 → 1,62 ms). **Offene Wahl für den Vater:** so lassen und auf Jonas' Gerät messen (Aufgabe 14), oder den Eingang schlichter bauen (etwa ohne Bildstreifen und Statuen: im Container gut 25 statt 23 Bilder je s, aber weniger prächtig).
- **Paket:** Welt-Paket Sand 199,2 KB, über der Grenze 190,7 KB: nach der Regel auf gemessen + 10 % = 219,1 KB angehoben. Kern 275,7 KB von 296,7 KB, 3D-Ansicht samt Drehung 106,7 KB von 113,1 KB, Nachgeladenes vom Kern (Postkarte) 11,8 KB von 12,7 KB, vorab gespeichert ohne Three.js 1 462,3 KiB von 1 568,1 KiB.
- **Bilder** (im Bilder-Branch `bilder/217-sand-11c`, Ordner `217-sand-11c`, nach dem Review neu aufgenommen): `01-3d-sued-vor-der-drehung` (Seed 3, die Pyramide im Bild unten wie im Spieltest), `02-3d-sued-gedreht`, `03-3d-nord-gedreht`, `04-3d-west-gedreht`, `05-3d-ost-gedreht` (von der Platte, Seeds 3, 6, 1, 2), `06-3d-nah-treppe` und `07-3d-nah-treppe-west` (die Katzen von nah), `08-3d-glut` (alle Schalen an: die Augen glühen), `09-3d-gaehnen` (Bastet gähnt), `10-3d-reduziert-postkarte` (reduzierte Bewegung: die Postkarte der 3D-Kamera), `11-3d-vom-weg-nord` (drei Felder vor der Platte auf dem Weg von der Oase: ohne Drehung nur der Fuß der Treppe im Bild, darum die Platte), `12-2d-sued-ohne-karte` (Seed 3 im Sturm), `13-2d-sued-ohne-karte-feuer` (Seed 3, alle Schalen an: Bastet scheint mit dem Stein unter ihr durch), `14-2d-west-ohne-karte`, `15-2d-ost-ohne-karte`, `16-2d-sued-postkarte`, `17-2d-nord-postkarte`, `18-2d-west-postkarte`, `19-2d-ost-postkarte`, `20-2d-nah-treppe`, `21-2d-vom-weg-sued`. Nach dem ersten Ansehen nachgebessert: Statuen in wärmerem Kalkstein (sie wirkten grau), Sekhmet und Mafdet größer, größere Augen, die Kamera einen Schritt weiter weg; nach dem Review: runde Köpfe, Sekhmet lang und liegend, Farben weg vom Gold, Bastet in 2D mit dem Stein darunter durchscheinend.

### Selbst entschieden (nächst am Auftrag)

1. **Stufen ohne neue Höhen:** Die Treppe ist begehbares Pflaster mit drei flachen Stufen (je 0,06 Blöcke) und einem Absatz in der Nische (0,18, so hoch wie die nahen Wurzeln der Wald-Welt); die Felder behalten die Höhe des Sands (es verschwinden nur die Sohlen; mit 0,1 je Stufe sank die Figur vor der Tür 0,3 Blöcke ein). Eine Treppe mit ganzen Blöcken hätte die Tür über die erste Stufe der Pyramide gehoben und die Wege und Tests der Tür verändert.
2. **Die Platte neun Reihen vor der Tür**, mitten zwischen den vier Feuerschalen am Weg („mitten auf dem Vorplatz“); dafür rückt die Kamera am Ziel weiter heran und neigt sich flacher als an den Toren.
3. **Postkarte auch im Norden:** An Toren im Norden kommt nie eine Postkarte; vor der Pyramide schon, weil 2D den hohen Eingang von der Platte aus nicht ganz zeigt.
4. **Die Statuen auf eigenen Sockeln** (je zwei Felder, vorn auf dem Vorplatz fest) und nicht am Rand der Stufen: So stehen sie neben den großen Feuerschalen, und deren Flammen verdecken sie nicht.
5. **Rechts und links wie das Kind sieht:** Der Eingang hat einen eigenen Rahmen, damit Sekhmet in jeder Lage links steht.
6. **Kein Ton auf der Platte** (ruhig spielen); die Platte ist keine Sehenswürdigkeit (sie gehört zur Pyramide, zu der Glitzi über die Feuerschalen ohnehin führt).
7. **Im Hochformat** passt die zwölf Felder breite Fassade nicht ganz in die Breite: Tor, Bastet, Treppe und beide Statuen sind im Bild, die äußeren Bildstreifen können am Rand fehlen.

### Offen

- Mit Jonas ansehen: Liest er die Katzen als Katzen und freundlich, gefällt ihm das Drehen und Gähnen.
- Bildrate vor der Pyramide auf Jonas' Gerät (Aufgabe 14); im Container 23 statt 30 Bilder je s, offene Wahl oben unter „Gemessen“.
- Hieroglyphen und kleine Statuen der Katzen drinnen (#234 P6 bis P8) aus denselben Zeichen (`GLYPHS`) bauen.

### Tests

`worlds/sand/mitwachsen-sand-eingang.test.ts` (Grundriss; je Lage W, O, S, N: Sekhmet links, Mafdet rechts, 2D und 3D zeichnen jedes Stück, nichts steht, wo die Figur geht, Gold nur an Tür und Platte (auch nichts im Ton des Golds), die Tür aus zwei Hälften mit Fuge im goldenen Rahmen, Durchblick nur, wo ein Teil zwischen Kamera und Figur stehen kann, die Front, die Drehung bis ans Ziel samt Bildausschnitt in drei Seitenverhältnissen und zurück; Postkarte in 2D; die Katzen: verschlafen, drehen her, blinzeln nie im Takt, glühen und gähnen erst mit allen Schalen, still bei reduzierter Bewegung; Spielstand), `mitwachsen-front.test.ts` (Blickplatte, Postkarte auch im Norden, Ziel der Drehung, Tore unverändert), angepasst `mitwachsen-sand-pyramide.test.ts` (die Prüfung der Tür steht seit dem Review je Lage in `mitwachsen-sand-eingang.test.ts`), `mitwachsen-sand-plan.test.ts`, `mitwachsen-sand.test.ts`, `mitwachsen-sand-orte.test.ts`; Browser-Test `e2e/smoke.spec.ts` „Spiel: Pyramidenplatte, die Kamera dreht zum Eingang (3D), Postkarte (2D), die Katzen schauen her, ohne Fehler“.

## Aufgabe 11d: Feinschliff des Aussehens (#217, 24.12.2026)

Wunsch des Vaters nach dem Ansehen der Bilder von 11b und 11c: nur das Aussehen, keine neuen Dinge, kein anderes Verhalten. Weiter hinter `SAND_LIVE` (aus): Für das Kind ändert sich nichts, der Abdruck seiner Welt ist derselbe (`mitwachsen-sand-live.test.ts`). Zu sehen mit `?entwickler=sand`.

### Gebaut

- **Geflügelte Sonnenscheibe** (`wingedSun` in `mitwachsen-sand-eingang-look.ts`, Maße `EINGANG.sun`): vorher las man ein goldenes Viereck mit Streifen. Jetzt eine runde Scheibe (fünf Quader über Kreuz, `roundQuads` in `mitwachsen-sand-rund.ts`: der Umriss ist rund) in Bernstein in einem ebenso runden, dunkleren Ring (`sunRim`), oben links ein heller Glanz (`sunGlint`), etwas vor dem Sturz. Zu jeder Seite ein weit gespreizter Flügel bis `EINGANG.sun.wing` 1,7, deutlich vor dem Ende des Sturzes (halbe Breite 2,15): Der dunkle Fries rahmt seinen Umriss. Jede der sechs Federn ist eine Spalte (oben Deckfedern in Creme, darunter ein Band in hellem Bernstein, darunter die Schwungfeder in tiefem Bernstein mit schmalen Fugen); nach außen steigt jede Spalte 0,035 Blöcke höher, die Bänder werden schmaler und die Schwungfedern kürzer: Der Flügel schwingt nach oben aus und läuft spitz aus. Damit sie Platz hat und von der Platte aus zu lesen ist, ist der Sturz höher (0,95 statt 0,7 Blöcke; Bastet sitzt entsprechend höher) und seine Seiten dunkler (`frieze`). Kein Ton des Aktionsgolds (Test wie bisher nach Farbton, Helligkeit und Buntheit).
- **Sekhmet** (`sekhmet`, `headLocal`, `jewels` in `mitwachsen-sand-katzen-look.ts`): so lang wie ihr Sockel, Leib und Hinterteil höher, die Brust aufgerichtet wie bei einer Sphinx; darauf ein größerer Kopf (`KATZEN.sekhmet.head` 1,65, der Leib bleibt 1,15) mit rundem Mähnenkranz in Ocker vorn zwischen Gesicht und Backen (so rahmt er das Gesicht), außen ein weicher Saum in tieferem Ocker (`maneSoft`, deutlich dunkler als der Kalkstein), unten die Halskrause, runde Ohren oben auf der Mähne und die kleine Sonnenscheibe im dunkleren Ring obenauf. Ihr Kopf reicht so hoch wie der von Mafdet. Er sitzt über der Mitte ihres Sockels (Brust darunter), so steht er von der Platte aus in jeder Lage frei neben der Feuerschale an der Tür; in keinem Blick ragt ein Teil in die Spalte dieser Schale.
- **Kontrast der Katzen:** Statuen in hellerem, cremigem Kalkstein (`stone`), Sockel in dunklerem Sandstein (`plinth`, `plinthTop`): Die drei heben sich von Fassade und Treppe ab. Unter jedem Auge ein dunkler Strich wie Kajal, außen etwas länger; die verschlafenen Augen sind halb offen, Bernstein mit Pupille unter einem schweren Lid, so sieht man sie auch in Ruhe. Weiter freundlich, nichts Gruseliges.
- **Feuerschalen** (`bowlBoxes`, `flameParts` in `mitwachsen-sand-feuer-look.ts`): vorher lasen sich die Flammen als gestapelte Kegel. Die Schale weitet sich jetzt nach oben (Kapitell auf der Säule, schmaler Fuß, Bauch, breiter Rand mit heller Lippe `PYRAMIDE_COLORS.lip`), darin die Glut. Die Flamme sind sieben schmale Zungen aus dem Kern (`FIRE.tongue` in `mitwachsen-fire.ts`: unten tiefes Orange bis über die halbe Höhe, darüber Honig, oben die kleine helle Spitze, nach oben schmaler) verschieden hoch auf einem Bett aus Glut, in der Mitte die höchsten; nur die drei höchsten Spitzen leuchten weich (`HALOS`), sonst läse sich das Feuer wie Gold. Sie wiegen sich zu ihrer Zeit und werden dabei ein wenig höher oder tiefer, nie im Takt (wie bisher alle 360 ms eine Stufe). Kalt liegt nur die dunkle Glut in der Schale und der goldene Rand am Boden: ruhig. Die Postkarte zeichnet dieselben Quader und dieselbe Flamme (`cardBowls` in `mitwachsen-sand-eingang-karte.ts` aus `bowlBoxes` und `flameParts`), nicht mehr eine eigene Kopie. Funken und Glitzis Puste bleiben die Bausteine des Kerns (die Lava-Welt unverändert).
- **Buddelstellen** (`mitwachsen-sand-buddel-look.ts`, Größe `BUDDEL_LOOK`): der Fleck aus weichem Sand ist rund (fünf Quader über Kreuz) und größer als ein Feld (Halbmesser 0,62 Felder) mit weichem Saum (`saum`), die Wellen folgen dem Kreis. Das Loch ist eine runde Mulde (bis 0,3 Felder) auf einem flachen Hügel aus Aushub, rundum acht Häufchen geworfenen Sands in eigener, etwas dunklerer Farbe (`haufen`), verschieden hoch; beim Zuwehen wird es weich flacher und kleiner (Häufchen und Hügel sinken mit). Der Fleck reicht ein Stück in die acht Nachbarfelder; ein Test über die Seeds (im tiefen Lauf 1 bis 20) prüft, dass sie alle freier, ebener Sand wie die Stelle sind (kein Weg, Pflaster, Gleis, Wasser, keine Zierde, Höhe ±0,05).

### Gemessen

- **Bildrate** (`node scripts/measure-sand.ts` nach dem Build, Seed 1, 2 CPUs, Software-WebGL, alle Schalen an, am selben Tag vor und nach der Aufgabe gemessen): auf der Platte mit gedrehter Kamera (`SPOT=platte`) in 3D vorher 22,7 und 22,6 Bilder je s (`render` 0,79 und 0,77 ms), nachher 22,2 und 22,0 (0,75 und 0,94 ms); vor der Tür (`SPOT=pyramide`) vorher 23,6 und 23,4, nachher 23,3 und 23,3. In 2D auf der Platte vorher 59,9 (Zeichnen 1,68 ms), nachher 59,8 (1,73 ms). Ein halbes Bild je s weniger in 3D (mehr Quader an Sonnenscheibe, Flammen und Schalen), auf Jonas' Gerät nachmessen (Aufgabe 14).
- **Nach dem Review** (selbe Messung, Seed 1, 2 CPUs, alle Schalen an; vorher die Zahlen „nachher“ oben): Platte in 3D 22,0 und 21,9 Bilder je s (`render` 0,78 und 0,82 ms), vor der Tür 23,1 und 23,0, 2D auf der Platte 59,9 (Zeichnen 1,87 ms): im Rauschen gleich. Welt-Paket Sand 202,2 KB (kleiner: die Postkarte baut keine eigenen Schalen mehr).
- **Paket:** Welt-Paket Sand 202,8 KB von 219,1 KB, 3D-Ansicht samt Drehung 107,4 KB von 113,1 KB, Nachgeladenes vom Kern 12,3 KB von 12,7 KB, vorab gespeichert ohne Three.js 1 485,4 KiB von 1 568,1 KiB: keine Grenze angehoben.
- **Bilder** (im Bilder-Branch `bilder/217-sand-11d`, Ordner `217-sand-11d`, je vorher und nachher): von der Platte in allen vier Lagen in 3D (Seeds 3, 6, 1, 2: Süd, Nord, West, Ost), die Postkarte in 2D, von der Oase, Feuerschalen kalt und brennend, die Buddelstelle in 2D und 3D (Wellen, Loch, Zuwehen). Nach dem ersten Ansehen nachgebessert: Die Flammen waren als Tropfen noch Kegel (jetzt Finger), die Flügel lasen sich als Streifen auf einem zu niedrigen Sturz (jetzt höher, mit dunkleren Seiten und drei Bändern), der Rahmen um die Augen wirkte wie eine Brille (jetzt ein Strich darunter), der Fleck der Buddelstelle war sternförmig (jetzt fünf Quader über Kreuz). Nach dem Review neu (`13-…` bis `22-…`): von der Platte in allen vier Lagen in 3D, in 2D von der Platte nach Westen und Osten (Seeds 1 und 2) samt Postkarte, die Katzen in 2D, die Oase in 2D und 3D. Von der Oase sieht man Pyramide und Eingang nicht: Sie liegen über 50 Felder vom Zeltbett entfernt, weit hinter dem Nebel; das Bild zeigt Zelt und Bahn.

### Selbst entschieden (nächst am Auftrag)

1. **Höherer Sturz** statt einer größeren Scheibe allein: Von der Platte schaut die Kamera schräg von oben, auf 0,7 Blöcken Höhe lasen sich Flügel nur als Streifen. Bastet sitzt dadurch 0,25 Blöcke höher, die Drehung und ihr Bildausschnitt sind unverändert (Test „ganz zu sehen“).
2. **Flammen aus den Zungen des Kerns** (nach dem Review): Zuerst baute die Wüste eigene Finger, die sich wie gelbe Stäbe lasen und die Bausteine aus Aufgabe 11 doppelten. Jetzt ist jeder Finger eine `FIRE.tongue` in den Farben der Wüste; die Lava-Welt bleibt Teil für Teil gleich.
3. **Sekhmets Kopf größer als ihr Leib** (eigene Größe `head`): Länger kann sie auf ihrem Sockel nicht liegen, ohne über begehbare Felder zu ragen; so bekommt sie die Wirkung von Mafdet über Kopf, Mähne und aufgerichtete Brust.
4. **Kajal-Strich statt Rahmen um die Augen:** Ein ganzer dunkler Rahmen sah aus wie eine Brille.
5. **Ein Helfer für Rundes** (`roundQuads`, nach dem Review): Sonnenscheibe, Köpfe der Katzen und Buddelstellen bauten je eine eigene Kopie; jetzt ein Modul, jede Stelle legt die halben Maße in ihre eigenen Quader.

### Offen

- Mit Jonas ansehen: Liest er Sonnenscheibe, Löwin und Flammen so, wie sie gemeint sind.

### Tests

`worlds/sand/mitwachsen-sand-eingang.test.ts` „Feinschliff (#217 Aufgabe 11d)“ (Sonnenscheibe rund aus fünf Quadern, Flügel weit, aber deutlich vor dem Ende des Sturzes, Deckfedern nach außen höher und schmaler, Schwungfedern kürzer mit steigender Unterkante, alles auf dem Sturz; Katzen heller als die Fassade, Sockel dunkler, Augen in Bernstein mit dunklem Strich, auch verschlafen zu sehen; Sekhmets Kopf größer als Mafdets, Mähne mit Saum, Sonnenscheibe obenauf, so hoch wie Mafdet; ihr Kopf in keinem Blick in der Spalte der Türschale, Mähne vorn zwischen Gesicht und Backen, Saum dunkler als der Kalkstein), „Postkarte: die Feuerschalen an der Tür wie im Spiel“ (gleich viele Quader, Bronzeringe und Flammenspitzen), `mitwachsen-sand-pyramide.test.ts` „wie eine Schale mit echtem Feuer“ (Schale weitet sich nach oben, Lippe; der Teil zur Flamme ist seit 11e ersetzt: eine große Zunge und vier kleinere aus `FireKit.flame`, siehe Aufgabe 11e), `mitwachsen-sand-buddel.test.ts` „der Fleck ist rund und größer als ein Feld …“ (rund: Ecken frei, Seiten bedeckt; Loch rund mit Häufchen, innen dunkel, beim Zuwehen flacher) und „der runde Fleck … liegt auf freiem, ebenem Sand“ (alle acht Nachbarn je Seed). Alle bisherigen Tests unverändert grün.

## Aufgabe 11e: Sonnenscheibe und Flammen nachziehen (#217, 24.12.2026)

Wunsch des Vaters nach den Bildern von 11d („Sonnenscheibe und Flammen nachziehen“): nur das Aussehen, kein anderes Verhalten. Weiter hinter `SAND_LIVE` (aus): Für das Kind ändert sich nichts. Zu sehen mit `?entwickler=sand`.

### Gebaut

- **Geflügelte Sonnenscheibe** (`wingedSun` in `mitwachsen-sand-eingang-look.ts`, Maße `EINGANG.sun`, Farben `EINGANG_COLORS.wing`): Die Flügel sah man kaum, die Schwungfedern in tiefem Bernstein verschwanden vor dem dunklen Fries. Jetzt laufen sie lang fast über den ganzen Sturz (bis 1,82, das Ende des Sturzes bei 2,15 rahmt den Umriss), acht Federn je Seite in drei Reihen ohne Fuge: Deckfedern in Creme, darunter Vanille, darunter die langen Schwungfedern in hellem Bernstein mit schmalen Fugen; alle drei deutlich heller als der Fries. Innen reicht der Flügel über zwei Drittel der Höhe des Sturzes, nach außen steigt jede Feder eine Stufe, zur Spitze steiler, die Reihen werden schmaler und die Schwungfedern kürzer. Die Scheibe ist größer (Halbmesser 0,45 statt 0,4), der Ring knapp darum bleibt auf dem Sturz. Kein Gold im Schmuck.
- **Der goldene Strich unter der Scheibe** ist der Pfosten des goldenen Türrahmens (Aktion), den man von der Platte aus schräg hinter dem Sturz sieht (sein oberer Balken liegt hinter dem Sturz); er bleibt, Gold nur für Aktionen.
- **Flammen der Feuerschalen** (`flameParts` in `mitwachsen-sand-feuer-look.ts` aus der neuen Zunge `FireKit.flame` in `mitwachsen-fire.ts`, Lagen `FLAME_LAYERS`): vorher lasen sie sich als gestapelte gelbe Stäbe. Jetzt eine große Zunge in der Mitte und vier kleinere rundum, jede wie ein Tropfen: unten etwas schmaler, knapp über dem Fuß am breitesten (die unteren drei Lagen über Kreuz, rund statt eckig), dann spitz; unten tiefes Orange, darüber Glut und Honig, oben die helle Spitze und ein kleines, loses Züngeln. Die kleinen neigen sich nach außen. Das Wiegen (wie bisher alle 360 ms eine Stufe, langsam, nie ein Blitzen) neigt die Lagen mit der Höhe immer mehr, die oberen drei springen ein wenig im Zickzack und das Züngeln hebt und senkt sich: Die Spitze flackert, der Fuß steht still. Nur Spitze und Züngeln der großen Zunge leuchten weich (`HALOS` 2). Bei reduzierter Bewegung steht die Flamme still (wie bisher `stillFire`), kalte Schalen sind unverändert.
- **Nach dem Review (24.12.2026):** Auf den Bildern hing über jeder brennenden Schale noch ein loses, blasses Stäbchen (das Züngeln schwebte mit einem Spalt über der Spitze, schmal und ganz hell), und von der Platte las man die Zungen in 3D als gestufte Türmchen. Jetzt hängt das Züngeln an der Spitze (Unterkante je Wiegen bei 0,9, 0,93 und 0,88 der Höhe, unter der Oberkante der Spitze), sitzt auf ihrer Mitte, ist nicht breiter als sie (`LICK`: 0,08 · Breite + 0,03; die Spitze dafür 0,18 statt 0,12 breit) und hat Seiten in Honig, nur oben die helle Spitze. Der Zickzack der oberen Lagen ist auf 0,03 der Breite begrenzt (`ZIG`, vorher 0,07), so bleibt jede Lage auf der darunter. Die beiden Honig-Lagen sind zu einer höheren zusammengelegt, die vierte Lage (0,48) liegt wie die unteren über Kreuz (rund): sechs Lagen statt sieben, weniger Stufen von schräg oben. Die vier kleinen Zungen haben kein Züngeln und sind niedriger (0,55 bis 0,7 statt 0,66 bis 0,88 der Flamme), die große überragt sie deutlich.
- **Gemeinsamer Feuer-Code:** `FireKit.flame` liegt im Kern bei den Bausteinen aus Aufgabe 11, für jede Welt nutzbar. Die Lava-Welt behält ihre Zunge `tongue` Teil für Teil (Abdruck `worlds/lava/mitwachsen-lava-feuer-kern.test.ts` unverändert): Ihr Feuer sitzt auf Kronen, Bergen und Fontänen mit eigenen Maßen; ob sie die neue Zunge auch bekommt, entscheidet ein eigener Blick auf ihre Bilder.

### Gemessen

- **Bildrate** (`node scripts/measure-sand.ts` nach dem Build, Seed 1, 2 CPUs, Software-WebGL, alle Schalen an, am selben Tag vor und nach der Aufgabe): auf der Platte in 3D (`SPOT=platte`) vorher 22,4 Bilder je s (`render` 0,71 ms), nachher 22,0 (0,72 ms); vor der Tür (`SPOT=pyramide`) vorher 23,2 (0,82 ms), nachher 22,9 (0,72 ms); 2D auf der Platte vorher und nachher 59,9 (Zeichnen 1,72 und 1,75 ms): im Rauschen gleich.
- **Paket:** Welt-Paket Sand 206,9 KB von 219,1 KB, Nachgeladenes vom Kern 12,4 KB von 13,7 KB: keine Grenze angehoben.
- **Bilder** (im Bilder-Branch `bilder/217-sand-11e`, Ordner `217-sand-11e`, je vorher und nachher): der Sturz von der Platte in allen vier Lagen in 3D (Seeds 3, 6, 1, 2), das Tor in 2D (Seed 6), Feuerschalen brennend zu zwei Zeiten und kalt in 2D und 3D.

### Selbst entschieden (nächst am Auftrag)

1. **Goldener Strich bleibt:** Er ist der Türrahmen (Aktionsgold), kein Schmuck; der Auftrag sagt „entfernen, außer er ist das Zeichen der Tür“.
2. **Neue Zunge neben der alten** statt die Zunge der Lava-Welt zu ändern: Deren Bild bleibt Teil für Teil gleich (Abdruck), die Wüste nutzt die neue.
3. **Flügel heller statt dunkler als der Sturz:** Creme, Vanille und heller Bernstein vor dem dunklen Fries; dunkler als der Fries ginge nur mit fast schwarzem Braun.

### Tests

`worlds/sand/mitwachsen-sand-eingang.test.ts` „Feinschliff (#217 Aufgabe 11d)“ (dazu: Flügel bis über 0,8 der halben Breite des Sturzes, Scheibe größer als 0,4, jede Reihe deutlich heller als der Fries, drei Reihen zu je acht Federn je Seite, innen über 0,6 der Höhe des Sturzes); `worlds/sand/mitwachsen-sand-pyramide.test.ts` „wie eine Schale mit echtem Feuer“ (fünf Zungen, die große in der Mitte mit Züngeln und deutlich höher als die vier kleinen ohne, jede knapp über dem Fuß am breitesten und dann Lage für Lage schmaler bis zur Spitze, unten Orange, oben Gelb, nur zwei Leuchten), „die Flammenzunge aus dem Kern flackert nur oben“ (Fuß fest, Züngeln wandert und hebt sich mit dem Wiegen, Neigung nach außen, je Art einmal gebaut, ohne Züngeln ein Teil weniger) und „das Züngeln hängt an der Spitze“ (für die Breiten an Tür und Weg, jedes Wiegen und jede Neigung: Unterkante nicht über der Oberkante der Spitze, in x innerhalb der Spitze, Seiten Honig, oben die Spitze).

## Aufgabe 12: Wetter, Abend, Sternenhimmel, Gute Nacht (#217, 24.12.2026)

Gebaut auf Zweig `feat/217-sand-12-13`. Alles hinter `SAND_LIVE` (aus); für das Kind ändert sich nichts, der Abdruck seiner Welt ist derselbe (`mitwachsen-sand-live.test.ts`). Zu sehen mit `?entwickler=sand` (`&abend=1` für die Bettzeit). Die Wetterreihe steht im Kern (`mitwachsen-weather.ts`), wo und wann im Paket in `worlds/sand/mitwachsen-sand-wetter.ts`, Bild und Ton in `mitwachsen-sand-wetter-look.ts`, gleich in 2D und 3D (Körper am Haken `View2D.bodies`). Wie beim Wald (#147 Aufgabe 8) keine Kopie: dieselbe Wetter-Maschine, dieselbe gute Nacht (`View2D.goodNight`, `bedtime`), dasselbe Einrollen im Schlaf (`curls`, `curledOf`) und derselbe Abendschein (`View2D.dusk`); neu im Kern sind nur zwei Haken, die jede Welt nutzen kann (`View2D.duskLow`, `View2D.stars`).

### Wetter

Eigene Reihe `sand` (Salz 73), je Abschnitt von 5 Minuten, weich über 20 s überblendet, jeder Tag beginnt mit Sonne:

| Wetter | Anteil | Bild | Ton |
| --- | --- | --- | --- |
| **Sonne** (`sun`, der Normalzustand) | 75 % | das helle, warme Licht der Wüste (gebaut, `MOOD_LIGHT.sand`) | stumm |
| **Sanfter Sandwind** (`sandwind`) | 25 % | bis zu 28 kleine Sandkörner (je ein rundliches Klümpchen aus drei winzigen Würfeln in Ocker, oben wie an der Seite, gegen den Wind kleiner werdend; kein Schweif) hüpfen in drei flachen Bögen (höchstens 0,2 Blöcke hoch) gut zweieinhalb Felder mit dem Wind nach rechts und sinken wieder ein; dazwischen ziehen bis zu 8 dünne, flache Sandschleier am Boden entlang (durchscheinend); bis 7 Felder um die Figur. Die Palmwedel wiegen sich etwas mehr (`windAt`), die Spuren im Sand verwehen schneller | stumm |

Kein Regen, keine Wolken, kein Sandsturm (den Sturm gibt es nur als Glocke um die Pyramide, Aufgabe 11), kein Hitzeflimmern; die Tiere suchen keinen Schutz (vorher galt in der Wüste die Reihe der Lichtung samt Regen unter dem Zeltdach). **Der Wind verdeckt nichts:** Körner und Schleier gibt es nur über freiem Sand (`openSand`: Boden aus Sand, kein Ding, nicht fest, nicht unter dem Zelt), also nie auf Wegen, auf dem Pflaster des Vorplatzes, auf Platte, Treppe und Eingang der Pyramide, auf Gleis oder Halten, und nie auf dem Feld der Figur oder gleich daneben (`nearFigure`); sie sind winzig (höchstens 0,08 breit und hoch) und flach am Boden. Abends legt er sich, nachts weht er nicht. Bei reduzierter Bewegung und „Kamera bewegen: aus“ keine Körner und Schleier.

**Buddelstellen:** Der Wind weht ein Loch weiter in 90 s zu (Aufgabe 11b, in jedem Wetter gleich); der Auftrag nennt fürs Wetter kein schnelleres Zuwehen, darum bleibt die Regel, wie sie ist.

### Abend

Ab 20 Minuten wird es Abend (der Abend des Kerns). In der Wüste:

- **Abendrot in Orange und Rosa** (`View2D.dusk` = (255, 132, 70) oben, neu `View2D.duskLow` = (236, 120, 150) unten): Der Schein des Abends verläuft von Orange zu Rosa statt in Gold; überall sonst unverändert.
- **Das Zelt leuchtet von innen:** eine Laterne aus Palmholz unter dem First zwischen Zeltstange und Bett, warm mit großem Halo (`lanternAt`, `tentLight`), und darunter ein weicher warmer Lichtschein flach auf dem Zeltboden (`SCHEIN`: vier flache, durchscheinende Flecken in warmer Vanille `#ffd7a0`, jeder mit Halo, zusammen größer als ein Feld; nach hinten zur Zeltstange, nicht übers Bett, die schlafende Figur bleibt gut zu sehen), sobald es abendlich genug ist (`RideAt.lit`) und die ganze Nacht, auch nach der guten Nacht; still, ohne Flackern, auch bei reduzierter Bewegung gleich. Kein Aktionsgold. In 3D sieht man am Abend vor allem den Schein durch das durchscheinende Dach.
- Gebaut und bleibt: Der Sandsegler hängt das Segel schlaff (Aufgabe 9), die Feuerschalen brennen, sobald sie angepustet sind (Aufgabe 11), die Blüte im Kakteengarten hält bis zum Abend (Aufgabe 5).

### Nacht: Sternenhimmel

- **Viel mehr Sterne als anderswo:** 130 statt 46 (`View2D.stars`, `starsOf` in `mitwachsen-night-sky.ts`). Die ersten 46 stehen wie in jeder Welt, die übrigen sind kleiner und liegen dazwischen (aus dem Hash, kein Raster). Alle anderen Welten zeichnen ihren Himmel Stern für Stern wie vorher.
- **Einmal je Nacht eine stumme Sternschnuppe** (`SHOOTING`, `shootingAt`): 7,5 s nach dem Einschlafen (wenn die gute Nacht verklungen ist), 1,4 s lang von links oben schräg nach rechts, mit Schweif aus Pixeln, weich ein und aus. Bei reduzierter Bewegung keine (und kein Funkeln, wie überall).
- Gezeichnet vom Kern auf der Ebene über der Welt (`drawNightSky`), gleich in 2D und 3D.

### Gute Nacht im Zeltbett

Ein Bild, ein Geräusch, ein Satz (Entwurf „Gute Nacht, kleine Oase“):

- **Bild:** das Zelt, das von innen leuchtet (oben), und der Fennek, der sich einrollt: Schläft die Figur in der Wüste, liegt jeder Fennek, der ihr nicht folgt, rund im Sand (`FENNEK_CURLED`: Körper flach, der buschige Schwanz um die Vorderseite gelegt, der Kopf darauf, die Ohren flach nach hinten, die Augen zu), eingetragen wie das Einrollen der Lava-Welt (`WorldPack.curls`). Wer zu Hause wohnt, liegt so vor dem Zelt.
- **Geräusch:** nach dem Schlaflied einmal ein leiser Windhauch in den Palmwedeln: G4 gleitet weich hinab zu E4, darunter ganz leise G3 (Sinus, `HAUCH`, `sandNight`), unter der Kennung des Sandseglers am Halt der Oase (`GoodNight.id`). Am Lichtungsbett sagt weiter der Segler in Sichtweite gute Nacht (Aufgabe 9). Danach klingt nichts mehr.
- **Satz** (zum Vorlesen, `SAND_LINES` in `src/data/games/worlds/sand/mitwachsen-sand-saetze.ts`, noch ohne Aufnahme, nicht im Spiel geladen): „Gute Nacht, kleine Oase.“

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Gute Nacht im Zeltbett | ein Windhauch: G4 gleitet zu E4, darunter G3 (Sinus, 0,022 und 0,01) | einmal |
| Sonne, Sandwind, Abendrot, Licht im Zelt, Sternenhimmel, Sternschnuppe, der eingerollte Fennek | stumm | – |

### Gemessen

- **Zehn Minuten Stillstand im Zeltbett** (Seed 1, durch einen ganzen Abschnitt mit Sandwind): kein Ruf, nichts klingt von selbst, kein Takt; hin und her höchstens zwei Rufe je Ding, kein Takt, und Glitzi führt (`mitwachsen-ruhe.test.ts`).
- **Anteile** über Seeds 1–30, je 4 Tage zu 20 Abschnitten: Sonne über 65 %, Sandwind über 18 % (Test).
- **Bildrate** (`node scripts/measure-sand.ts` nach dem Build, Seed 1, 2 CPUs, Software-WebGL; neu `WIND=1` stellt den Tag in einen Sandwind, `NIGHT=1` legt die Figur ins Zeltbett): am Zeltbett in 3D vorher 27,9 Bilder je s (`render` 0,57 ms), nachher ohne Wind 27,1 (0,62 ms), im Sandwind 26,8 (0,65 ms), nachts 27,7 (0,54 ms); vor den Sandbergen (`SPOT=rand`) vorher 26,8, nachher im Sandwind 27,0; in 2D im Sandwind 59,9 (Zeichnen 2,15 ms; vorher 59,8, 2,0 ms). Im Rauschen gleich.
- **Paket:** Welt-Paket Sand 205,9 KB von 219,1 KB (vorher 202,2), Kern der Spielseite 280,8 KB von 296,7 KB (vorher 279,7), vorab gespeichert ohne Three.js 1 497,5 KiB von 1 568,1 KiB (vorher 1 492,7; nach dem Rebase auf #254, Pyramide P8, 1 506,3): keine Grenze angehoben.
- **Bilder** (im Bilder-Branch `bilder/217-sand-12`, Seed 1, 2D und 3D): Sandwind an der Oase, auf der Pyramidenplatte (frei), Abend mit Abendrot, Nacht mit Sternen, leuchtendem Zelt und eingerolltem Fennek, die Sternschnuppe. Nach dem ersten Ansehen nachgebessert: Die Körner waren als Punkte kaum zu sehen und lasen sich nicht als Wind; jetzt mit kurzem Schweif gegen den Wind, die Schleier etwas deckender (`veil`). Nach dem Review: Korn mit hellem Schaft und dunkler Spitze las man als Streichholz (neben den Feuerschalen heikel); jetzt ein rundliches Klümpchen aus drei Würfeln in einer Farbe, ohne Schweif. Die kleine Laterne allein sah man nachts kaum; jetzt größer, mit warmem Schein auf dem Zeltboden.

### Selbst entschieden (nächst am Entwurf)

1. **Das Zelt leuchtet die ganze Nacht.** Im Wald geht das Licht im Baumhaus nach dem „hu-hu“ aus; der Entwurf nennt als Bild der guten Nacht aber „das Zelt, das von innen leuchtet“. Darum bleibt die Laterne an, bis die Figur aufwacht.
2. **Der Fennek rollt sich im Schlaf ein, wo er ist** (wie die Tiere der Lava-Welt), nicht eigens vor das Zelt gestellt: Wer in der Oase wohnt, liegt vor dem Zelt; ein wilder Fennek am Spurenfeld rollt sich dort ein. Kein neues Laufen zur Bettzeit.
3. **Der Windhauch läuft unter der Kennung des Seglers** wie das „hu-hu“ unter der des Traktors: Die gute Nacht des Kerns kennt nur Fahrzeuge. Ein Licht macht er dabei nicht aus (nachts brennt am Segler ohnehin keine Laterne).
4. **Kein Morgen mit Tau auf den Kakteenblüten, keine langen Dünenschatten, kein Kamel als Umriss.** Der Entwurf nennt sie unter „Stimmung“; der Auftrag dieser Aufgabe ist Wetter, Abend, Sternenhimmel und Gute Nacht. Die Dünen werfen bewusst keinen Schatten (Aufgabe 2b, Füllrate), das Abendrot färbt sie.
5. **Sternschnuppe 7,5 s nach dem Einschlafen**, nicht „je Abend“ im Wachen: Den Himmel mit Sternen sieht man nur nachts; so fällt sie, wenn die gute Nacht verklungen ist, und stört sie nicht.

### Offen

- Mit Jonas ansehen: Sieht er den Sandwind (hüpfende Sandklümpchen), findet er das leuchtende Zelt gemütlich, sieht er die Sternschnuppe.
- Bildrate im Sandwind auf Jonas' Gerät (Aufgabe 14).
- Wüstenregen mit Kakteenblüte: erst nach dem Freischalten, eigenes Issue (Entscheidung vom 20.12.2026).
- Den Satz „Gute Nacht, kleine Oase.“ einsprechen (`SAND_VOICES`).

### Tests

`worlds/sand/mitwachsen-sand-wetter.test.ts` (neu): Wetterreihe (Sonne und Sandwind, etwa 75 / 25 %, jeder Tag mit Sonne, die anderen Gegenden ohne Sandwind, weich, nie Regen oder Wolken, nie Schutz, die Palmwedel wiegen sich mehr); Bild über die Seeds der Stichprobe (Körner und Schleier nur über freiem Sand, nie auf Weg, Pflaster oder Ding, nie bei der Figur, klein und flach, höchstens 28 und 8; auf der Pyramidenplatte bleiben Platte, Treppe, Vorplatz und Eingang frei, auf dem Ringweg der Weg; reduziert, mit „Kamera bewegen: aus“, nachts und ohne Wind keine; außerhalb der Wüste nichts; Körner hüpfen weich nach rechts; kein Rot, kein Aktionsgold); Abend und Nacht (Abendrot oben Orange, unten Rosa; Laterne im Zelt am Abend und die ganze Nacht mit Halo, über dem Bett, darunter der warme Schein flach am Boden, still; Körner als Klümpchen in einer Farbe, nicht länger als zwei Körner; 130 Sterne, die 46 von überall unverändert; die Sternschnuppe einmal, nach der guten Nacht, weich); `mitwachsen-night-sky.test.ts` (neu nach dem Review: `drawNightSky` mit einem mitschreibenden Kontext, ohne klareren Himmel genau 46 Sterne und der Mond, ohne `shooting` keine Sternschnuppe, mit ihr mitten in ihrer Zeit 15 Pixel, bei reduzierter Bewegung keine und kein Funkeln); Gute Nacht (ein Windhauch, Pentatonik samt Ziel des Gleitens, leise, unter der Kennung des Seglers; wach, in einem anderen Bett oder draußen keiner; der Fennek eingerollt im Schlaf, flach, Augen zu). `src/data/games/worlds/sand/mitwachsen-sand-saetze.test.ts` (der Satz wortgleich hier). `mitwachsen-ruhe.test.ts` „Zeltbett der Wüste“ (zehn Minuten Stillstand und hin und her). Browser-Test „Spiel: Wetter, Abend und Nacht in der Wüste, ohne Fehler“ (2D und 3D: Körner und Schleier im Sandwind, keine in der Sonne, am Abend das Licht im Zelt, im Zeltbett Nacht mit Licht, reduziert keine Körner). Der Abdruck ohne Schalter (`mitwachsen-sand-live.test.ts`) und die Wetter-Tests von Wald, Lava und Wolken unverändert grün.

## Aufgabe 13: Doku und Spec (#217, 24.12.2026)

Zweig `feat/217-sand-12-13`, nach Aufgabe 12. Nur Doku und ein Test, der sie mit dem Code abgleicht; am Spiel ändert sich nichts (Abdruck ohne Schalter grün). Angeglichen: dieser Plan (Stand, Tabelle der Aufgaben, die Wüste auf einen Blick, die vollständige Liste der Töne, die Reihenfolge, offene Punkte vor dem Freischalten), der Spec-Abschnitt „Die Wüstenwelt“ (Aufgaben 12 und 13 neu, Feinschliff 11d, veraltete Zeilen aus Aufgabe 0 und 2b nachgezogen, jede Zeile mit ihrem Test), die Regeln für Feuer, Rand und Gold in `docs/specs/mitwachsen.md` um die Wüste ergänzt, die Reihenfolge Wüste, Otter, Pyramide innen in `docs/games/mitwachsen.md`, `docs/games/waldwelt.md`, `docs/games/pyramide-innen.md` und `docs/todo.md`.

### Die Wüste auf einen Blick (was in den Aufgaben 0–12 gebaut ist)

| Bereich | Was das Kind erlebt | Aufgabe |
| --- | --- | --- |
| Öffnung | Hat es jede Art aller erreichten Welten getroffen (Wald eingeschlossen) und schläft in irgendeinem Bett, liegt nachts eine Sandrose auf der Decke. Morgens graben drei Erdmännchen neben genau diesem Bett den Sandsegler aus und pfeifen einmal (am Wolkenbett fliegt Glitzi es erst zum Fuß der Regenbogentreppe). Es steigt ein, Glitzi sitzt im Ausguck-Korb, der Segler fährt ohne Umsteigen bis vor den Sandsteinbogen; dort wartet das Kamel an der trockenen Mulde, das Kind gießt dreimal Wasser hinein, der Bogen geht auf, das Kamel folgt zur Oase und legt sich ans Wasserloch. Vorher zeigt „Noch nicht“ an der Torplatte die fehlende Art | 10 |
| Grundriss | Wüste 32 × 40 hinter dem Sandtor mit Oase, Ringweg, Dünen und Orten; im Norden die Pyramide 24 × 24, halb in den Sandbergen, davor der Vorplatz; dahinter die freie Stelle für das Innere (#234) | 0, 2 |
| Rand | Hohe, runde Sandberge (im Norden bis 6 Blöcke, im Süden 3 bis 4), vorn zur Kamera niedrig und durchscheinend, kleine Sandfahnen auf Gipfeln; dagegenlaufen: ein weiches „schhh“ und ein Sandrinnsal | 2b |
| Zuhause | Offenes Zelt mit gestreiftem Dach, niedriges Zeltbett, Futtertrog, Wasserbecken, Schöpfrad-Brunnen, Dattelpalmen und Kakteen mit Kaktusfeigen; Datteln und Feigen wachsen langsam nach | 3 |
| Tiere | acht Arten zu je vier (Kamel, Fennek, Springmaus, Strauß, Sandflughuhn, Oryx, Klippschliefer, Chamäleon), je ein Ruf beim ersten Treffen, Lieblingsorte, das Chamäleon wechselt langsam die Farbe | 4 |
| Orte | Klangkrüge, singende Düne, Kakteengarten, Echo am Sandsteinfelsen, Sandburg, Erdmännchenbau, Spurenfeld, Klangstein an der Ankunft; jeder Ort antwortet, Glitzi führt hin | 5, 10 |
| Fahrten | Dünenrutsche mit Palmblatt-Schale; Dattelbahn als Schleife mit drei Halten (Oase, Rutsche, Vorplatz), aussteigen per Tippen; Sandsegler im Pendel zwischen Oase und Lichtung | 6, 7, 8, 9 |
| Pyramide außen | Das Wahrzeichen, durchscheinend über der Figur; die Sturmglocke dreht sich, bis Glitzi alle sechs Feuerschalen angepustet hat, dann zieht der Sturm für immer ab, und die schlafende Tür mit dem atmenden Skarabäus liegt frei | 11 |
| Buddelstellen | Sechs runde Stellen mit weichem Sand; die Figur buddelt mit den Händen, ein Fund je Stelle kommt ins Album, der Wind weht das Loch zu, am nächsten Spieltag wieder | 11b |
| Eingang | Goldene Platte auf dem Vorplatz: die Kamera dreht in 3D zum Eingang (2D: Postkarte); Treppe, Vorhalle mit Säulen, geflügelte Sonnenscheibe, Bildstreifen; Bastet, Sekhmet und Mafdet drehen die Köpfe her, glühen mit allen Feuerschalen, eine gähnt | 11c, 11d |
| Wetter und Abend | Meist Sonne, ab und zu ein stummer, sanfter Sandwind; Abendrot in Orange und Rosa, das Zelt leuchtet von innen; nachts viel mehr Sterne und eine Sternschnuppe; zur guten Nacht ein Windhauch in den Palmwedeln, der Fennek rollt sich ein | 12 |

**Ausprobieren** (alles nur für diese Seite, gespeichert wird nichts): `?entwickler=sand` (die Figur wacht im Zeltbett auf), `&tor=1` (das Sandtor ist offen, der Sandsegler pendelt), `&erdmaennchen=1` (die Erdmännchen sind fällig, Aufwachen im Lichtungsbett), dazu `&bett=eis|hoehle|lava|wolken|wald` (ein anderes Bett) und `&abend=1` (Bettzeit).

### Alle Töne der Wüste

Die vollständige Liste, abgeglichen mit dem Code (Test `worlds/sand/mitwachsen-sand-toene.test.ts`): Jedes Ereignis, das es gibt (alle Arten von `PackEvent` samt jedem Ort `SandOrt`, `RideEvent` und `HeraldEvent`, der Typprüfer verlangt sie vollständig), läuft durch die Ton-Haken des Bilds der Wüste (`score`, `rideFx`, `heraldFx`); klingt es, muss es hier in seiner Zeile mit seinen Noten stehen (bei Gleiten der Anfang). Die gute Nacht prüft der Test über ihre Noten, die gebauten Töne des Kerns stehen nur mit Namen da. Alle aus der C-Pentatonik, kurz und leise; nichts kehrt von selbst in festem Abstand wieder (`mitwachsen-ruhe.test.ts`: zehn Minuten Stillstand im Zeltbett, auch im Sandwind, ergeben keinen Ruf). Der Wind ist stumm; ein Rauschen gibt es nur am Rand der Sandberge („schhh“, `rieseln`), wenn man in die Türnische drückt und wenn der Sturm abzieht.

| Wann | Ton | Wie oft | Aufgabe |
| --- | --- | --- | --- |
| Kamel beim ersten Treffen | tiefes Brummen G3 (Dreieck, 0,34 s) | einmal je Tier; Folgen und Wohnen stumm | 4 |
| Fennek beim ersten Treffen | leises Fiepen E5 (Sinus, 0,1 s) | ebenso | 4 |
| Springmaus beim ersten Treffen | „pip“ C5 (Sinus, 0,06 s) | ebenso | 4 |
| Strauß beim ersten Treffen | tiefes „Umm“ A3 (Sinus, 0,26 s) | ebenso | 4 |
| Sandflughuhn beim ersten Treffen | Gurren D4 (Dreieck, 0,18 s) | ebenso | 4 |
| Oryx beim ersten Treffen | weiches „Mmh“ G3 (Sinus, 0,22 s) | ebenso | 4 |
| Klippschliefer beim ersten Treffen | weiches Quieken A4 (Sinus, 0,1 s) | ebenso | 4 |
| Chamäleon beim ersten Treffen | ganz leises „plopp“ E4 (Sinus, 0,08 s) | ebenso | 4 |
| Klang des ersten Treffens | nach der Stimme (gebaut, `Sfx.friend`) | einmal je Tier | 4 |
| Begegnung einer ungetroffenen Art | die Stimme der Art, Lautstärke höchstens 0,05 | höchstens einmal je Spieltag in Hörweite (`Sight.once`) | 4 |
| Pflücken, Schöpfen, Füttern, Gießen | die Handgriffe des Kerns (gebaut) | je Handgriff | 3 |
| Brunnen mit voller Kanne | Plätschern: C6 nach A5, A5 nach G5 (Sinus, ganz leise) | je Hineinlaufen | 5 |
| Klangkrüge | C4 D4 E4 G4 A4 (Sinus 0,32 s), leise die Oktave darüber C5 D5 E5 G5 A5 | je Antippen | 5 |
| Singende Düne | C3 mit G3 (Sinus 0,9 s, höchstens 0,06) | zu Fuß auf dem Kamm höchstens einmal je 30 s, mit Streuung; aus der Dattelbahn höchstens einmal je Spieltag | 5, 8 |
| Blüte im Kakteengarten | E5 (Sinus 0,18 s) | je Gießen | 5 |
| Echo am Sandsteinfelsen | die letzte Note leise 0,2 s später: C4 D4 E4 G4 A4 nach den Krügen, G3 nach der Düne, sonst G4 | je Antippen | 5 |
| Sandburg | Klopfen G3 (Dreieck 0,07 s, gleitet leicht hinab), mit vollen Türmen leiser | je Antippen | 5 |
| Erdmännchenbau | Pfiff G4 nach C5 (Sinus 0,22 s) | höchstens zweimal je Tag, mindestens 30 s auseinander | 5 |
| Schlafende Tür | C3 (Sinus 0,8 s) | höchstens zweimal je Tag | 5 |
| Klangstein an der Ankunft und vor dem offenen Tor | Melodie der Sand-Geschichte D4 E4 G4 E4 D4 C4 D4 E4 (Dreieck, gebaut, dieselbe wie am geschlossenen Tor) | je Hineinlaufen, noch einmal hält an | 10 |
| Dünenrutsche: Losrutschen | ein weicher, gleitender Ton G5 hinab zu C5 (Sinus, 0,03, 1,1 s) | einmal je Fahrt; Einsteigen, Ankommen, Aussteigen und Anstoßen still | 6 |
| Dattelbahn: Losfahren, Anstoßen | ihr Signal G4 C5 E5 (Dreieck, leise) | je Fahrt bzw. Anstoß, gedrosselt wie jede Rundfahrt | 8 |
| Dattelbahn: vor einem Tier auf dem Gleis | ihr Signal G4 C5 E5 zweimal | gedrosselt wie jede Rundfahrt | 8 |
| Dattelbahn: Einsteigen | C5, E5 (Sinus) | einmal | 8 |
| Dattelbahn: Ankommen | E5, C5, G4 abwärts (Dreieck) | Ende der Fahrt | 8 |
| Dattelbahn: gleich wieder aussteigen | kurzes C5, gleitet hinab | einmal | 8 |
| Dattelbahn: Winken (Pfeil während der Fahrt) | kurzes E5 (Sinus, leise); darf sie bimmeln, ihr Signal G4 C5 E5 leiser | je Druck, das Bimmeln gedrosselt wie bei allen Fahrzeugen | 8 |
| Dattelbahn: Aussteigen | E5, C6 (Dreieck) und ein Herz | einmal | 8 |
| Dattelbahn: Glocke am Halt | G4 (Sinus, 0,05, klingt 0,9 s aus) | nur leer am Halt, an dem das Kind wartet; nie am Halt unterwegs, nie im Takt der Runden | 8 |
| Dattelbahn: schläft, solange ihr Paket lädt | Schnarchen G4 (ganz leise) und „Zzz“ | nur nah am Halt und nur, bis das Paket da ist (Regel der Fahr-Engine für alle Fahrzeuge) | 8 |
| Sandsegler: Anfahren | Wind-„Huii“ E4 → A4, darunter E3 (Sinus, 0,7 s, leise) | Anfang jeder Fahrt, nie im Takt | 9 |
| Sandsegler: Ankommen | das Glöckchen C5 (0,6 s, 0,03), das einzige der Fahrt | Ende jeder Fahrt | 9 |
| Sandsegler: Anstoßen, vor einem Tier warten, dagegenlaufen, gleich wieder aussteigen | ein leiser Windhauch A4 | gedrosselt wie bei allen Fahrzeugen | 9 |
| Sandsegler: Gute Nacht im Lichtungsbett (in Sichtweite) | das Glöckchen C5 ganz leise (0,015) | einmal | 9 |
| Morgen: die Erdmännchen | ein sanfter Pfiff G4 → C5 (Sinus, 0,34 s) | einmal je Morgen der Öffnung, nur wo das Kind sie sieht | 10 |
| Ritual: Erdmännchen ploppen | C4, E4, G4 (Dreieck, 0,14 s) | je eins einmal | 10 |
| Ritual: Gießen | ein leises Plätschern D5 → A4, dann ein Tropfen C5 | je Guss, drei | 10 |
| Ritual: offen | die Melodie der Sand-Geschichte D4 E4 G4 E4 D4 C4 D4 E4 (Dreieck, leise) und ein Herz | einmal | 10 |
| Kamel legt sich ans Wasserloch | ein tiefes Brummen G3 (Dreieck, 0,5 s) | einmal, nur in der Wüste | 10 |
| Ritual: Halt vor dem Sandtor, Torplatte | Klang der Torplatte (gebaut, `plateTones`) | wie jede Torplatte | 10 |
| „Noch nicht“ am Sandtor | „hm-hm?“ in der Tonart der Torplatte (gebaut, `notYet`) | je Versuch, nie ein Fehlerton | 10 |
| Feuerschale: Glitzi pustet sie an | „wuff“ A2 (ein kurzer, tiefer Schub nach oben), dann je Schale höher: C4, D4, E4, G4, A4, C5 | einmal je Schale | 11 |
| Feuerschale: Glitzi ruft zur nächsten kalten Schale | nur ein leises „wuff“ A2 | nach den Regeln des Hinführens | 11 |
| Wind in der Türnische | ein leises Rauschen hinab G2 | einmal je Annäherung (erst nach 1,5 s ohne Drücken wieder) | 11 |
| Der Sturm zieht ab | ein langes, leiser werdendes Rauschen hinab G3, nach gut 7 s einmal C4, E4, G4, C5 | einmal im Spiel | 11 |
| Die wache Tür | C4, dann E4 | einmal je Annäherung | 11 |
| Funde der Buddelstellen | Sandrose E5 G5, bunte Scherbe G5 C6, Skarabäus C5 D5, kleine Quelle A5 G5, Schneckenstein D5 A5, Glasperle A5 C6 (Sinus, höchstens 0,045) | ein Ton je Fund, nur nach dem Buddeln | 11b |
| Rand: Sandberge | ein weiches „schhh“ (Rauschen, gebaut, `rieseln`) | höchstens alle 1,5 s | 2b |
| Gute Nacht im Zeltbett | ein Windhauch in den Palmwedeln: G4 gleitet zu E4, darunter G3 (Sinus, ganz leise) | einmal, danach alles still | 12 |
| Hinführen (Glitzi oder der Funkelfreund) | der Ruf des Ziels, leiser: Tiere ihre Stimme, Orte ihr Ton, Feuerschalen das „wuff“, Klangstein die ersten drei Töne, Halte der Anstoß-Ton | gebaute Regel: höchstens zweimal je Ding und Spieltag, mindestens 30 s auseinander, nur wenn das Kind läuft | 4, 5, 6, 8, 9, 11, 11b |
| Immer stumm | Sonne, Sandwind, Abendrot, Licht im Zelt, Sternenhimmel, Sternschnuppe, der eingerollte Fennek, Sandfahnen, Sandberge ohne Berührung, Sturmglocke, Haufen nach dem Sturm, brennende Feuerschalen, warme Hände, Glanz des Decksteins, atmender Skarabäus, Pyramidenplatte und Drehung, Pharaonenkatzen (drehen, blinzeln, glühen, gähnen), verwehende Spuren, Chamäleon und sein Farbwechsel, das Rad des Brunnens, Datteln und Feigen wachsen nach, Dünen, Gipfel, Halte, Wasserloch, Palmen, Kakteen, Tröge, Garten ohne Wasser, Buddeln und Zuwehen, Sandrose auf der Decke, Sandhügel und Buddeln der Erdmännchen, Einrollen im Segler, Kamel am Bogen, Einsteigen und Aussteigen von Rutsche und Segler, unterwegs, Winken aus dem Segler, Echsen im Sand (eingraben, Sandkörner, auftauchen; Review D), Windrippeln, Tonpfanne und Kies, Schirmakazien, umgefallene Säule, Säulenkakteen, Wüstengras (wiegt sich), Steppenläufer (rollt, hüpft), Sandrose im Sand (funkelt beim Finden; #336 R2) | – | alle |

### Review A: Leiste am Handy, kleine Tiere, Dünenrutsche (Pflichtpunkte vor dem Freischalten, 25.12.2026)

Aus dem Review nach Aufgabe 10 (Hub-Seite „Wüste im Review“, Vorschläge 2, 5 und 6), vom Vater am 24.12.2026 entschieden: „erst nachziehen, dann freischalten“. Auf origin/main war keiner der drei Punkte gelöst (11b hatte nur die Funde in eine eigene Reihe gesetzt, die Arten blieben eine Reihe). `SAND_LIVE` bleibt aus; Kamel, Strauß und alle anderen Welten bleiben, wie sie sind, bis auf die Leiste auf dem schmalen Handy.

- **Leiste am Handy (Fehler im Kern, alle Welten):** Die zwölf Arten der Lichtung waren bei 360 und 390 px breiter als das Bild (mit Zeichen und Gast links und rechts abgeschnitten); auf dem Handy ist der Zoom 0,5, ein Platz also immer 26 px. Jetzt bricht die Leiste in zwei (höchstens vier) Reihen fast gleicher Länge um, wenn sie mit 26 px nicht in eine Reihe passt (`albumLayout`); die unterste steht, wo die eine Reihe stand. Kleinere Plätze wurden verworfen (26 px ist schon die Grenze, darunter erkennt ein Dreijähriger die Tiere nicht; 11b hat sie aus demselben Grund behalten). Die Plätze sind nur Anzeige, nichts darauf ist anzutippen; die Tippflächen der Spielseite (Steuerkreuz, Menü) ändern sich nicht. Wo eine Reihe passt (Tablet, Rechner, Handy quer), steht sie Pixel für Pixel wie bisher (Test), auch mit einer Gegend ohne eigene Tiere (die Pyramide): Deren leere Gruppe bringt wie bisher ihre Lücke mit. Das ist die einzige Änderung, die das Kind in den freigeschalteten Welten sieht; Abdrücke der Welt ändern sich nicht (die Leiste ist Bild, kein Spielstand).
- **Kleine Tiere 1,5-mal so groß, Merkmale übertrieben:** Fennek 1,3 → 1,95 (sandgelb statt cremeweiß, Ohren unten 0,22 lang und weiter nach außen), Springmaus 1,5 → 2 (steht aufrecht auf langen Hinterfüßen mit Sprungbeinen an den Seiten, der lange Schwanz mit Puschel liegt hinter ihr; aufrecht ist sie damit im Bild etwa 1,8-mal so hoch wie vorher), Sandflughuhn 1,25 → 1,85 (großer runder Kopf mit Scheitel, kräftiger Schnabel, die hellen Tupfen auf den Flügeln bleiben), Klippschliefer 1,3 → 1,95 (rundes Gesicht mit Scheitel, runde Ohren seitlich, große Augen), Chamäleon 1,35 → 2 (große Kugelaugen, Ringelschwanz groß eingerollt). Oryx 1,45 → 1,8 (so groß, wie es unter 1,4 Feldern Höhe geht: Er war schon vorher mit 1,09 Feldern fast so hoch wie das Kamel, 1,5-mal so groß wären 1,6 Felder, höher als Kamel und Figur; so ist er gut 1,25-mal so groß, ob das reicht, entscheidet der Vater am Bild), dazu zwei lange, gerade Spießhörner, je vier Stufen schräg nach hinten hinauf, oben stumpf (Kopf etwas tiefer, damit sie unter dem Fragezeichen bleiben). Keine Art höher als 1,4 Felder (Kamel 1,2, Figur gut 1). Lieblingsorte, Begegnung und Treffen bleiben (die Tiere stehen weiter je auf einem Feld; Tests der Tiere, Begegnungen und Tricks grün). Die Farbe des Chamäleons (Review: „kräftiger Farbwechsel“) blieb, wie sie ist: nicht Teil dieses Auftrags, Rosa stößt an die Regel „kein Rot“.
- **Dünenrutsche kürzer anfahren, spürbarer Schwung:** Bisher 2 s im Sitzen (`DEPART` aller Fahrzeuge) und 4,3 bis 4,5 s hinab mit `EASE` 3,5: im Browser erst nach 6,45 s unten, nach 2,8 s erst 0,75 Felder weit. Jetzt geht es nach 1 s los (neu `RideRoute.depart`, nur die Dünenrutsche setzt es, `DEPART_SLIDE` 10 Takte; so lange steigt ein Pfeil zurück aus) und sie läuft über 2 statt 3,5 Felder an und aus, mit derselben Glättung wie alle Rutschen (`ramp`, Tempo `pace` 0,5 wie die Baumrutsche): 3,7 s hinab, im Browser (echte Uhr, Seed 1) unten nach 4,65 s, nach 2 s schon 1,8 Felder, nach 2,8 s 6,3 Felder. Geprüft wie bisher: Bogen-Guard, Bild für Bild alle 25 ms ohne Sprung und Ruck (je 50 ms höchstens 0,08 Felder Tempowechsel), Glitzi sitzt mit. Glitzi sitzt jetzt vorn auf dem Rand, rechts der Spitze, und ist größer (`SCHALE_SPARE`: f 0,22 → 0,32, r 0,26 → 0,24, z Rand + 0,1 → + 0,07, Größe 0,4 → 0,48; größer als in Zug und Ballon): Sein Kopf schaut wie eine Galionsfigur über die Spitze hinaus (der Test lässt dafür vorn 0,2 statt 0,1 über die Spitze zu). Einen Platz hatte er seit Aufgabe 6, neben dem Kind im Schatten; im Bild des Reviews war er nicht dabei (er war dort kein Begleiter). Mitten auf den vorderen Rand geht nicht: Von hinten verdeckte ihn das Kind (Test „in der Schale sieht man ihn von vorn, von hinten und von beiden Seiten“).

**Bildrate** (`node scripts/measure-sand.ts`, 2 CPUs, Software-WebGL im Container, je 12 s, vorher = origin/main 796c420):

| Ort | vorher | nachher |
| --- | --- | --- |
| 3D am Zeltbett | 28,7 | 28,6 |
| 3D alle 32 Tiere dicht um die Figur (`SPOT=tiere`, der schlimmste Fall) | 29,8 / 30,1 / 30,0 | 27,7 / 27,7 / 27,8 |
| 2D alle 32 Tiere | 59,8 | 59,8 |
| 3D beim Rutschen (`SPOT=rutsche`) | 30,8 | 30,4 |
| 2D beim Rutschen | 59,9 | 59,8 |

Mit allen 32 Tieren dicht beisammen kostet die größere Fläche der Tiere in Software-WebGL gut 2 Bilder je s (Zeit in `render` gleich, 0,53 bis 0,58 ms: Es sind die Pixel, nicht die Modelle); am Zeltbett und beim Rutschen kein Unterschied. Auf Jonas' Tablet mit echter Grafik prüft Aufgabe 14.

**Bilder** (Seed 1, 2D und 3D, vorher und nachher, im Bilder-Branch `bilder/217-review-a`): die Leiste je Welt bei 360 und 390 px, die acht Arten in Spielhöhe von vorn und von der Seite, jede kleine Art an ihrem Lieblingsort (2D und 3D, Rechner und Handy), die Rutsche 0,8 / 1,8 / 2,8 / 3,8 s nach dem Einsteigen.

### Review B: weiche Dünen, heller Pfad, runder Felsen (Pflichtpunkt vor dem Freischalten, 25.12.2026)

Aus dem Review nach Aufgabe 10 (Hub-Seite „Wüste im Review“, Vorschlag 3: „Weiche Dünen im Inneren wie am Rand; Rutschendüne als runder Hügel mit Rinne; Spur als heller Pfad; Felsen ohne Kisten“, Pflicht), vom Vater am 24.12.2026 entschieden: „erst nachziehen, dann freischalten“. Auf origin/main war keiner der vier Teile gelöst (11, 11b, 11c, 11d, 12 und Review A haben Dünen, Wege und Felsen nicht angefasst; Bilder vorher). `SAND_LIVE` bleibt aus; ohne Schalter ist die Welt des Kindes dieselbe (`mitwachsen-sand-live.test.ts` grün), alle anderen Welten bleiben, wie sie sind.

- **Weiche Dünen statt Terrassen, in der Bauart des Rands** (keine Kopie): Die Dünen bleiben im Grundriss begehbar, je Stufe ein Block (`h` zählt fürs Gehen und für die Höhe der Wesen). Nur ihr Bild ist neu: Beim Bau bekommt jede Düne `Cell.swell` = Boden der Wüste und jedes Feld freier Sand daneben `swell` in seiner Höhe (`swellUp`, `worlds/sand/mitwachsen-sand-duene.ts`). Neu im Kern dafür: Felder mit `swell` zeichnen 2D und 3D ihre Säule nur bis zu dieser Höhe (`mitwachsen-render.ts`, `mitwachsen-3d.ts`), darüber legt das Paket am neuen Haken `View2D.swell`/`View3D.swell` den Hang. Der Hang (`swellSurface`, `mitwachsen-sand-duene-hang.ts`) nutzt das Raster des Rands (`touching`, `heightIn` aus `mitwachsen-sand-hang.ts`): 3 × 3 Punkte je Feld, jeder das Mittel der Felder auf dem Hang, die er berührt. So liegt die Mitte jedes Felds genau auf seiner Höhe (dort steht die Figur; von Mitte zu Mitte gleitet sie längs des Hangs), dazwischen ist er glatt. Gezeichnet mit demselben Baustein wie die Sandberge (`quarterBox`, aus `quarterBoxes` gelöst; die Sandberge zeichnen Quader für Quader wie vorher, Tests grün): vier geneigte Viertel je Feld ohne Seiten, oben ein Ton nach der Neigung zur Sonne (`hangTone`) aus `SAND_COLORS.duene`, eben genau der Sand, auf dem man steht; in 3D halb so weit vom ebenen Ton (`TONE_3D`), dort schattiert schon das Licht (voll lagen harte, dunkle Dreiecke auf den Dünen). Am Fuß nur die Viertel, die steigen. Kein Schattenwurf (`DUENE`).
- **Dünen mit Grat:** Die kleinen Dünen tragen innen (`SAND.duneCrest` 0,5 ihrer Ellipse), die singende Düne längs ihrer Linie (`SAND.ridge.crest` 0,5 Felder) einen Grat eine Stufe höher (`crestAt`; die Dünen des Grundrisses dafür in `mitwachsen-sand-duenen-plan.ts`). Eine Stufe hoch und flach wirkten sie trotz weichem Hang wie Kissen. Stufen höchstens eins, alles begehbar, alle Orte, Tiere und Fahrten wie vorher (Tests grün).
- **Die Rutschendüne ist ein runder Hügel mit gegrabener Rinne:** Der Hügel (Ringe `SAND.hill.tiers`) ist jetzt ein glatter Hang; an der Rinne liegen die Punkte des Hangs auf ihrem Boden längs des Bogens (`slideZ`), so ist sie eingegraben statt auf Stufen gelegt. Die Platten der Treppe sind seit der Durchsicht des Reviews waagrechte Stufen aus dunklem Sandstein (`DUENEN_COLORS.stair`, oben mindestens 3 : 1 gegen jeden Ton der Düne), je knapp über dem höchsten Punkt des Hangs unter ihnen und unten bis in den Hang (`stairPlate`): Als geneigte Trittsteine sanken sie in 3D fast ganz in den Hang und waren in 2D blasse graue Splitter, die Treppe las sich nicht mehr als Weg hinauf.
- **Nichts wird zugedeckt:** Punkte an Weg, Gleis, Treppe, Rinne, Dingen und Wasser liegen höchstens auf deren Boden, nie unter dem Fuß der Säulen. Das Gleis der Dattelbahn lief über die singende Düne auf einem Damm aus Blöcken: Jetzt liegt es quer durch eine Düne eben im Sand (Durchstich, `placeBahn`), gleich daneben ist die Düne höchstens eine Stufe hoch (`BANK`); Gleis und Bahn liegen am Hang auf seinem Fuß. Auf dem Hang bleiben keine Fußspuren (ein flacher Abdruck läge halb im Hang).
- **Die Figur nie verdeckt:** Ein Hang ist durchscheinend (`see`), wo er vor einem Feld liegt, auf dem man `s` Reihen nördlich mindestens `s` Blöcke tiefer steht (bis `SEE_ROWS` 3); flacher sieht die Kamera darüber hinweg. Erst schien jeder Hang vor einem tieferen Feld durch und kostete in 3D am Gipfel 4,7 Bilder je s.
- **Spur als heller Pfad:** Sandspur (auch der Steg vom Gang) und Ringweg sind `Cell.trail` wie die Rundwege von Wald und Lava, in den Farben `SAND_TRAIL` (Kern, `trailOf`): festgetretener Creme-Sand, heller als der lockere Sand, ein zusammenhängender Pfad statt der erdigen Flecken (in 2D ohne Fuge zwischen seinen Feldern, `trailTop`: zuerst lag er dort in Kacheln wie die Basaltplatten der Lava-Welt); auf gut jedem dritten Feld der ovale Abdruck eines Kamel-Hufs (`mitwachsen-sand-pfad.ts`), in 2D, 3D und auf der Karte gleich. Der dunkle Saum der Sandberge am Weg (`bergPfad`) bleibt, gegen den hellen Pfad erst recht 3 : 1.
- **Felsen ohne Kisten:** Der Sandsteinfelsen ist rund und geschichtet: je Feld zwei oder drei runde Schichten (`roundQuads`), jede schmaler und leicht versetzt, im Wechsel dunkler Sandstein und helles Band (`rock`, `rockBand`), wo er dicht ist drei; zu einem Nachbarn reicht eine Schicht bis an die Kante, so ist er ein Stück, außen rund (`ROCK`, `mitwachsen-sand-look.ts`).

**Durchsicht des Reviews** (25.12.2026, vor dem PR): In 2D lag der Hang einer Düne am Rand des Erkundeten ohne Nebel über dem Nebelring (der Kern verschleierte nur die Säule bis zum Fuß, die Viertel kamen später): Jetzt bekommen sie denselben Schleier wie der Boden an dieser Stelle (`veilBoxes`, `hazeAt`, `hazeFill` in `mitwachsen-haze.ts`). Die Ausnahme für die Böschung im Test des Grundrisses gilt nur noch gleich neben dem Gleis (auch schräg); ein neuer Test über die Seeds der Bau-Tests prüft die gebaute Welt nach dem Gleis: zwischen Nachbarn im freien Sand und am Gleis höchstens eine Stufe, jedes erhöhte begehbare Feld vom Aufwachplatz erreichbar. Die Platten der Treppe sind waagrechte Stufen aus dunklem Sandstein, der helle Pfad liegt in 2D ohne Fugen, die Bildrate auf dem Gipfel ist fast zurück (unten).

**Bildrate** (`node scripts/measure-sand.ts`, `STILL=1`, 2 CPUs, Software-WebGL im Container, je 12 s, vorher = origin/main 3f921e6; „erster Stand“ = der erste Commit von Review B, „nach der Durchsicht“ = mit den Punkten aus der Durchsicht des Reviews, vorher und nachher je in derselben Sitzung gemessen):

| Ort | vorher | erster Stand | nach der Durchsicht (vorher dazu) |
| --- | --- | --- | --- |
| 3D am Zeltbett (`SPOT=bett`) | 27,3 | 28,2 / 28,2 | 28,3 (28,5) |
| 3D auf dem Gipfel der großen Düne (`SPOT=rutsche`, rundum Hang) | 30,8 / 32,4 | 28,3 / 28,1 | 30,6 / 30,6 (31,7 / 32,3) |
| 3D alle 32 Tiere am Felsen (`SPOT=tiere`) | 26,2 / 27,7 | 26,7 / 26,7 | 27,2 (27,3) |
| 2D am Zeltbett | 59,9 | 59,8 | 59,9 |
| 2D auf dem Gipfel | 59,9 | 59,9 | 59,9 |
| 2D alle 32 Tiere am Felsen | 59,8 | 59,9 | 59,8 |

Die Zeit in `render` bleibt gleich (0,4 bis 0,7 ms); in Software-WebGL zählt die gezeichnete Fläche. Im ersten Stand kostete der Hang auf dem Gipfel gut 3 Bilder je s (mit Schattenwurf und durchscheinendem Hang überall waren es 4,7, darum `DUENE` und `SEE_ROWS`). Nach der Durchsicht noch gut 1: 3D baut zu einem Stück ohne Dicke keine Seiten mehr (`Geo.ribbon`; vorher je Viertel vier leere Seitenflächen), legt Viertel einer Spalte mit demselben Ton und ein ganzes Feld in einem Ton als ein Stück (`merged`, gut ein Drittel weniger Stücke) und lässt unter einer Düne, die der Hang dicht deckt, die Oberseite der Säule weg (`covered` in `World3D.buildChunk`; man sah sie nie, sie kostete Füllrate). Auf Jonas' Tablet mit echter Grafik prüft Aufgabe 14.

**Bilder** (Seed 1, Spielhöhe 1024 × 768, 2D und 3D, vorher und nachher nebeneinander, im Bilder-Branch `bilder/217-review-b`): singende Düne, Kamm mit Gleis, kleine Düne, große Düne von unten, oben an der Rutsche, Treppe, hinter der großen Düne, Sandsteinfelsen, heller Pfad an der Oase.

### Review C: Gieß-Ritual im Bild, Erdmännchen-Morgen und Sandrose (Pflichtpunkte vor dem Freischalten, 25.12.2026)

Aus dem Review nach Aufgabe 10 (Hub-Seite „Wüste im Review“, Vorschläge 1 und 4), vom Vater am 24.12.2026 entschieden: „erst nachziehen, dann freischalten“. Auf origin/main war keiner der beiden Punkte gelöst (11, 11b, 11c, 12, #252 und Review A berühren Ritual, Morgen und Sandrose nicht). `SAND_LIVE` bleibt aus; die Welt des Kindes bleibt unverändert (`mitwachsen-sand-live.test.ts` grün), alles Neue liegt im Paket der Wüste.

- **Gieß-Ritual im Bild (Pflichtpunkt 1).** Ursache war der Ort, nicht die Kamera: Mulde und Kamel lagen 3,3 und 4,6 Felder seitlich am linken Pfeiler, das Kind sitzt zwei Reihen vor der Platte im Segler, und im Fahrzeug folgt die Kamera nur. Wie im Review empfohlen, ist darum der Ort gerückt und die Kamera-Regel für alle Fahrten gleich geblieben: Mulde und Kamel liegen jetzt gleich neben dem Halt (`besideHold` in `worlds/sand/mitwachsen-erdmaennchen-platz.ts`): die trockene Mulde zwei Felder vom Halt, am liebsten seitlich eine Reihe dahinter, sonst auf seiner Höhe oder eine Reihe davor (`MULDE_AT`; nach dem Review des Branches: Die Kamera folgt dem Kind, das auf der Reihe des Halts steht, und auf dem Handy quer steht die Tierleiste über dem Steuerkreuz gleich unter der Bildmitte, auf der Reihe des Kinds lag die Mulde in 3D an ihrem Rand), am liebsten auf der Höhe des Halts; das Kamel gleich hinter ihr oder außen daneben, nie davor, immer auf ihrer Höhe (es trinkt aus ihr). Gemessen über die Stichprobe (Sandtor in allen vier Lagen, jede Bett-Art): Mulde 2 Felder vom Halt, Kamel höchstens 3, beide in 2D auf Tablet und Handy, quer und hoch, im Bild.
- **Das Kind bleibt nicht im Segler sitzen.** Kurz bevor es gießen kann (`STEP` = 4 Takte vor `POUR_FROM`), hüpft es mit der Kanne auf seinen Platz zwischen Segler und Mulde; solange es draußen ist, trägt seine Figur den Sitz (`ride:segler:kind`, die Kamera folgt ihr wie sonst dem Sitz, ein Pfeil lässt sie hüpfen), der Segler zeigt sich leer. Offen hüpft es in 4 Takten zurück, die Fahrt geht weiter wie bisher. Bei reduzierter Bewegung springt es.
- **Große gelbe Kanne, die Mulde füllt sich, das Kamel trinkt.** Die Kanne ist leuchtend gelb mit goldenem Rand und Bügel (Aktion), langer Tülle und Brause, im Bild gut 0,7 Felder lang (vorher etwa 15 px); bei jedem Guss kippt sie, ein Bogen aus Tropfen fällt in die Mulde. Die Mulde ist eine runde Grube mit Wall aus dunklerem Sand und rissigem Boden; Guss für Guss steigt blaues Wasser in drei Stufen, voll glänzt es (`muldeParts`). Offen trinkt das Kamel mit gesenktem Kopf (`KAMEL_TRINKT`, ein neues Modell aus derselben Grundform), sanft nippend; sein Kopf liegt dabei über dem Wasser: Sein Feld (gleich hinter der Mulde oder außen daneben, nie schräg) bleibt für die Prüfungen, gezeichnet steht es `CAMEL_REACH` = 0,55 Felder von der Mitte der Mulde (`camelSpot`), der Kopf bleibt so weit vorn wie im Stehen und senkt sich bis knapp über das Wasser (vorher stand es auf der Mitte seines Felds, ein ganzes Feld weit, und trank mit dem Kopf neben die Mulde). Der goldene Rand liegt außen um die Mulde, solange gegossen werden kann. **Eine Mulde:** Die Mulde im linken Pfeiler des Tors bleibt trocken und Zierde (vorher füllte sie sich mit der Öffnung, ohne dass jemand hineingoss; zwei Mulden, von denen sich beide füllen, verwirrten).
- **Erdmännchen-Morgen (Pflichtpunkt 4).** Der Hügel ist größer (`MOUND_SCALE` 1,8 statt 1,35), der Segler steckt tiefer darin (`BURY` 1,7 statt 0,9): Erst schaut nur die Mastspitze mit Ausguck-Korb und Wimpel heraus. In 2D zeichnet die Ansicht Körper einer Reihe nacheinander, und der Hügel kommt nach dem Segler; damit er die Spitze nicht zudeckt, kommt sie als eigener Körper noch einmal nach ihm (`seglerTip` in mitwachsen-segler-look.ts, nur solange er ganz im Sand steckt; in 3D liegt sie genau auf der des Seglers, Antippen trifft den Segler). Die drei Erdmännchen sind gut 1,4-mal so groß (`ERD_SIZES` 2,05 / 1,72 / 1,42 statt 1,45 / 1,22 / 1; das große reicht der Figur über die Schulter), ploppen links, rechts und vorn am Hügel heraus (von der Seite liest man sie aufrecht) und buddeln jetzt aufrecht, nach vorn gebeugt, mit Sandfontänen: je Erdmännchen vier Körner im Bogen nach hinten und hoch, reihum versetzt, nie alle zugleich, stumm. Größer sind sie auch an den Sandlöchern und auf der Bordwand des Seglers.
- **Sandrose.** Nachts liegt eine große rosa Sandrose auf der Decke (`SANDROSE_NACHT`, 0,6 Felder breit statt 0,38): drei Kränze aufrechter Blättchen, die Knospe hell rosa, nur ihr kleiner Glanz oben schimmert (`halo`; im ersten Wurf leuchtete die ganze Knospe, ihr Schein lag nachts über allen Kränzen, und man sah ein rosa Licht statt einer Rose). Rosa, nie rot (Test). Der Fund der Buddelstelle bleibt die kleine sandfarbene Rose (11b, unverändert).

**Selbst entschieden (nächst am Auftrag):**

1. **Rücken statt Kamera lenken**, wie im Review empfohlen: wirkt in 2D und 3D, auf Tablet und Handy gleich, ohne Sonderregel für die Kamera (frühere Entscheidung 6 bleibt: Im Fahrzeug dreht sie nie).
2. **Das Kind steigt zum Gießen aus** (frühere Entscheidung 1 „gießt im Sitzen“ ersetzt; der Vater hatte gefragt, ob die Kanne in die Hand der Figur soll): Es bleibt auf der Fahrt der Öffnung, steigt nicht wirklich aus (kein Ausstieg unterwegs, kein neuer Spielstand), nur seine Figur steht neben dem Segler, solange gegossen wird.
3. **Glitzi bleibt am Morgen beim Kind**: „Erst nur die Mastspitze mit Glitzi“ hieße, Glitzi aus dem Paket der Wolkenwelt in den Korb eines vergrabenen Seglers zu setzen (Pakete importieren einander nicht); die Mastspitze zeigt den Korb mit dem Wimpel, Glitzi fliegt daneben im Bild und setzt sich wie bisher beim Einsteigen in den Korb.
4. **Größere Erdmännchen überall** (Morgen, Sandlöcher, Bordwand), nicht nur am Morgen: Sonst schrumpften sie beim Hüpfen auf die Bordwand.

**Bildrate** (`node scripts/measure-sand.ts`, 2 CPUs `taskset -c 0,1`, Software-WebGL im Container, je zwei Läufe zu 12 s, vorher = origin/main f903b76):

| Ort | vorher | nachher |
| --- | --- | --- |
| 3D Morgen am Lichtungsbett (`SPOT=morgen`: Hügel, Ploppen, Buddeln, jetzt mit Fontänen) | 24,8 / 24,6 | 24,6 / 24,7 |
| 3D Ritual (`SPOT=tor`: Halt, Erdmännchen, drei Güsse, Öffnung; jetzt mit Kind, Kanne, Mulde) | 24,0 / 24,0 | 24,3 / 24,4 |
| 2D Morgen | 59,2 / 59,3 | 59,2 / 59,4 |
| 2D Ritual | 59,9 / 59,9 | 59,8 / 59,9 |

Nach den Befunden des Reviews (Kamel an der Mulde, Sandrose ohne großen Schein, Mulde im Pfeiler trocken) gleich gemessen: 3D Ritual 25,2 / 25,2, 3D Morgen 25,2 / 25,1, 2D Ritual 59,8 / 59,9, 2D Morgen 59,7 / 59,4. Im Rauschen gleich; `render` bleibt unter 0,85 ms (die Zeit geht wie bisher in die Füllrate der Software-WebGL). Auf Jonas' Tablet misst Aufgabe 14.

**Laufzeit des Browser-Tests der Öffnung** („Öffnung der Wüste vom Bett …“, `drawEvery` wie bisher, die neue Prüfung „im Bildausschnitt“ zeichnet je Bildgröße zwei Bilder):

| | vorher (origin/main) | nachher |
| --- | --- | --- |
| 2D, Bett lichtung / wolken / hoehle | 4,1 / 4,7 / 4,3 s | 4,3 / 4,9 / 4,5 s |
| 3D, Bett lichtung / wolken / hoehle | 7,0 / 8,1 / 7,5 s | 7,3 / 8,3 / 7,8 s |

Gemessen im Container (`CI=1`, ein Worker, ohne Wiederholung, aus einer Kopie in /tmp); je Test 0,2 bis 0,4 s mehr. Auf dem Runner, vorher (Pipeline von main f903b76, Blob-Berichte der Browser-Tests): 2D 10,2 / 12,0 / 10,9 s, 3D 14,6 / 18,2 / 16,5 s (lichtung / wolken / hoehle). Nachher liest die Pipeline des Pull Requests (Blob-Berichte `blob-report-3d-*` und `blob-report-game-*`); `drawEvery` blieb, wie es war (20 im Ritual), keine Frist angehoben.

**Bilder** (Seeds 7, 1, 2 und 12: das Sandtor in allen vier Lagen; Tablet 1024 × 768 und Handy 390 × 844 in Spielhöhe, 2D und 3D, vorher und nachher, im Bilder-Branch `bilder/217-review-c`): Nacht mit Sandrose, Morgen (Mastspitze, Männchen, Buddeln mit Fontänen, Segler bereit), Ritual (Erdmännchen ploppen, Kind mit Kanne, Gießen, Mulde voll, Kamel trinkt, zurück im Segler).

**Tests:** `worlds/sand/mitwachsen-segler-tor.test.ts` („Seed …: von jedem Bett Platz und Fahrt …“: Mulde, Kamel und Platz des Kinds neben dem Halt, frei, auf ihrer Höhe, nicht auf der Strecke, im Bild in 2D bei 1024 × 768, 768 × 1024, 390 × 844 und 844 × 390; „im Bild: … in allen vier Lagen“; das Kamel gleich neben der Mulde, schräg nur zur Not, `ASKEW`), `mitwachsen-erdmaennchen.test.ts` (Seeds 7, 1, 2: der Kopf des trinkenden Kamels höchstens 0,3 Felder von der Mitte der Mulde), `mitwachsen-gate-sand.test.ts` (die Mulde im Pfeiler bleibt trocken), (Review nach Aufgabe 10: Kind steigt aus und trägt den Sitz, Mulde füllt sich 0 → 3, Kamel trinkt, Kanne groß und gelb, Mastspitze, große aufrechte Erdmännchen mit Fontänen, große rosa Sandrose), Browser-Test „Öffnung der Wüste vom Bett …“ (2D und 3D, je Bett: Kamel und Mulde im Bildausschnitt bei den vier Bildgrößen, über der Tierleiste, wie die Seite sie gezeichnet hat (`Album.drawn`; vorher ein fester Rand von 110 px, auf dem Handy hoch steht sie zweireihig rund 270 px über dem Rand), und neben dem Steuerkreuz; die Figur `ride:segler:kind` und der goldene Rand `sand:mulde:rand` im Ritual). Das Bild der Seite (Zoom und Projektion) kommt für Seite, Zeichnen und Test aus einer Quelle (`zoomFor`, `frameProjection` in `lib/games/front.ts`).

### Reihenfolge: Wüste, Otter, Pyramide innen

Entschieden am 20.12.2026: Die Wüste kommt vor der Wasserwelt, sie ist die siebte Welt; der Otter (Wasserwelt) kommt gleich danach als achte. Das Innere der Pyramide (#234, Plan [pyramide-innen.md](pyramide-innen.md)) ist eine eigene Gegend in der Wüste hinter der Tür und wartet hinter seinem eigenen Schalter `PYRAMIDE_LIVE`; es ist keine eigene Welt in der Reihe und kommt nach dem Freischalten der Wüste, unabhängig vom Otter. Einen Auslöser für den Otter gibt es im Code noch nicht, auch keinen Schalter `WASSER_LIVE`; die Wasserwelt plant ihn selbst. `OPENING.sand` ist so gebaut, dass die Erdmännchen nie nach Arten der Wüste fragen; der Otter bekäme später eine eigene Liste, in der die Wüste mitzählt.

### Offen vor dem Freischalten (Aufgabe 14; was davon bleibt, steht unten bei Aufgabe 14)

Gesammelt aus den Aufgaben oben; Einzelheiten dort. Aufgabe 14 entscheidet der Vater.

- **Bildrate in 3D auf Jonas' Gerät** (blockierend): am Zeltbett (im Container gut 27 Bilder je s), vor den Sandbergen, mit vielen Tieren, im Ritual und am Morgen der Öffnung (Review C), vor der Pyramide und auf der Platte (22 bis 23), im Sandwind.
- **Welt des Kindes:** Mit dem Freischalten rückt in 11 von 900 Seeds die Grotte (Gleis in 10), keine andere Welt (Aufgabe 0). Den Welt-Code von Jonas' Welt vorher prüfen; dann die Abdrücke von `mitwachsen-sand-live.test.ts` bewusst neu setzen und die Tests der Bahn, der Wege und des Hau-rucks erneut laufen lassen.
- **Budget:** Welt-Paket Sand 205,9 KB von 219,1 KB, vorab gespeichert ohne Three.js 1 506,3 KiB von 1 568,1 KiB (Stand mit #254); mit dem Freischalten nach der Regel nachmessen (Aufgabe 14).
- **Mit Jonas ansehen** (Spieltest): ob er die Sandberge als Rand erkennt und die Sandfahnen sieht (2b), Datteln und Feigen (3), jede Art (4), die Krüge (5), die Treppe zur Rutsche (6), die Glocke der Bahn (8), Segel und enge Kurven des Seglers (9, 9b), Größe der Erdmännchen und die Kanne (10), die Glocke als Sturm (11), die Buddelstellen und Funde (11b), Katzen, Sonnenscheibe und Flammen (11c, 11d), Sandwind, leuchtendes Zelt und Sternschnuppe (12).
- **Dem Vater vorlegen:** „Oase bis Pyramide“ 45 bis zum Vorplatz, 62 bis in die Türnische, und der schmale Steg in 22 Seeds (2); der Halt des Seglers gut 9 Felder vom Zelt (9); die gemeinsame Wegsuche der Bodenfahrzeuge (9, Kopie von der des Traktors).
- **Nicht gebaut, später:** Wüstenregen mit Kakteenblüte (eigenes Issue nach dem Freischalten), das Innere der Pyramide (#234), den Satz der guten Nacht und die Texte einsprechen.
- **Hub-Artefakt:** Die Einträge „reisewege“ und „rundfahrten“ (Sandsegler, Dattelbahn und Dünenrutsche; Wüste als siebte Welt, Otter als achte) gleicht die Hauptsitzung im Artefakt „larmic.de und Mitwachsen“ an; sie liegen nicht im Repo.

### Tests

`worlds/sand/mitwachsen-sand-toene.test.ts` (neu): Jede Zeile der Liste oben hat vier Zellen; die acht Arten mit Namen und Ruf; Orte, Pyramide, Fahrzeuge, Öffnung, Klangstein und gute Nacht nennen ihre Noten; „Immer stumm“ nennt Sandwind, Sterne, Abendrot, Licht im Zelt, Sandfahnen, Sturmglocke und Feuer; jedes Ereignis, das klingt (`score` über alle `PackEvent` und `SandOrt`, `rideFx` über Dünenrutsche, Dattelbahn und Segler, `heraldFx` über Erdmännchen und Kamel), steht mit seinen Noten in seiner Zeile, und genau diese klingen. `mitwachsen-ruhe.test.ts` „Zeltbett der Wüste“ (zehn Minuten Stille, Aufgabe 12). Der Spec-Abschnitt „Die Wüstenwelt“ nennt je Zeile ihren Test; die genannten Dateien und Namen gibt es (beim Schreiben geprüft).

## Aufgabe 14: Messung und Freischalten (#217, 25.12.2026)

Vom Vater am 24.12.2026 entschieden: Freigeschaltet wird nach den Pflichtpunkten aus dem Review (Review A, B und C, oben). **`SAND_LIVE` ist an, live seit dem 25.12.2026.** Für das Kind heißt das: Hat es nach der Wald-Welt jede Art vor der Wüste getroffen (wie Jonas), holt das Spiel das Paket der Wüste schon vor dem Sandtor (`sandWanted`), und beim nächsten Einschlafen in irgendeinem Bett kommen die Erdmännchen; morgens buddeln sie neben genau diesem Bett den Sandsegler aus, er fährt das Kind bis vor den Sandsteinbogen, dort gießt es Wasser für das Kamel, und das Tor geht auf (Aufgabe 10).

### Was sich mit dem Schalter ändert

- **Welt des Kindes, bewusst neu gesetzt:** Hinter dem Sandtor liegen jetzt Gang und Platz der Wüste (ohne Paket eine Klippe, mit Paket ihre Welt). Die Abdrücke in `mitwachsen-sand-live.test.ts`, `mitwachsen-wald-live.test.ts`, `mitwachsen-lava-live.test.ts`, `mitwachsen-wolken-live.test.ts`, `mitwachsen-pyramide-live.test.ts` und `mitwachsen-stage.test.ts` sind neu gesetzt (je Zeile „vorher …“). Die Abdrücke von vorher prüft `mitwachsen-sand-live.test.ts` weiter mit `withoutLive('sand', …)`: Zurückgehalten ist die Wüste wieder ganz weg, Feld für Feld.
- **Lage der Welten:** wie gemessen in Aufgabe 0 und 2 (Seeds 1 bis 900): Lichtung, Eis-, Wolken-, Lava- und Wald-Welt bleiben; die Grotte rückt in 11 Seeds (28, 96, 255, 367, 383, 537, 558, 596, 640, 702, 718), vom Vater angenommen. Nachgemessen im tiefen Lauf der Lage-, Grotten- und Gleis-Tests mit Schalter:
  - **Seed 702: Grotte auf dem Wald, behoben.** Der Wald richtet sich nach der Grotte, wie sie ohne die Wüste liegt (`takenAfter`), und die Grotte übersprang ihn (`yieldsClear`). Rückt die Grotte aber wegen der Wüste, lag sie dort mit 391 Feldern auf dem Wald (`mitwachsen-welten-lage.test.ts`). Jetzt meidet die Grotte das Land einer Welt, die ausweicht, auch dann, wenn eine spätere Welt, die ausweicht, nicht fern von ihr liegt (`laterClear` in `mitwachsen-world.ts`, nur in der echten Lage gefragt, ohne Kreis). Ohne die Wüste ändert das nichts (Abdrücke mit `withoutLive` gleich), mit ihr nur Seed 702 unter den gemessenen.
  - **Seed 640: Gleis nur bis zum Prellbock.** Die Grotte liegt dort über 600 Felder gerade hinter ihrem Gang (wie 367, das ohnehin kein Gleis hat); das Gleis reicht nicht hinein, Bau 2 beginnt dort nie (`canBuild2`), die Bahn fährt bis zum Prellbock. Festgehalten als `FAR_GROTTE` in `worlds/bahn/mitwachsen-line-seeds-*.test.ts` (nur kürzer werden). **Dem Vater vorlegen.**
  - **Seed 96:** Weg vom Felsring bis an die Klippen 162 Felder (vorher 92), dazu in `FAR_OUT` von `worlds/hoehle/mitwachsen-grotte.test.ts`; 596 (131, vorher 55) liegt außerhalb der Seeds dieses Tests.
  - `mitwachsen-wald-lage.test.ts` misst, was der Wald verschiebt, und hält dafür die Wüste zurück (Seed 28 rückt sonst wegen der Wüste).
- **Alte Spielstände:** keine Migration, kein neues Format. Geprüft ohne Blick hinein mit einem Spielstand von vor dem Freischalten (Jonas' Stand): fällig beim Einschlafen, gespeichert in der Nacht, morgens der Segler am Bett, Ritual, Tor offen, gespeichert und neu geladen weiter offen (`mitwachsen-erdmaennchen.test.ts`, „Freigeschaltet: …“), im Browser bis zum wartenden Segler (Browser-Test „Spiel: Wüste für das Kind …“). Bilder vom Morgen in 2D und 3D aus diesem Spielstand: Sandrose in der Nacht, Hügel und drei buddelnde Erdmännchen neben dem Bett, dann der Segler mit ihnen auf der Bordwand.
- **Tests, die den Schalter aus prüften,** prüfen jetzt die neue Bedeutung (Schlüssel des Sandtors, nie aufgehende Tore jetzt nur Wasser und Pilze, Durchgänge und Welten samt Sandtor); Vergleiche ohne die Wüste mit `withoutLive('sand', …)`.

### Gemessen (Build vom 25.12.2026, mit allem aus Review A bis C)

- **Vorab gespeichert ohne Three.js 1 557,5 KiB von 1 677,1 KiB:** 7,1 % Luft, mehr als 3 %, darum nach der Regel **nicht angehoben** (die Grenze kam am 25.12.2026 mit #234 P10 auf gemessen + 10 %). 79 Dateien, mit Three.js 2 092,5 KiB.
- **Welt-Paket Sand 216,6 KB von 219,1 KB:** 1,1 % Luft, darum nach der Regel auf gemessen + 10 % = **238,3 KB** angehoben (`scripts/verify-bundles.ts`).
- Übrige Grenzen unverändert: Kern 287,1 KB von 296,7 KB, 3D-Ansicht 107,6 KB von 113,1 KB, Welt-Paket Pyramide 75,6 KB von 81,7 KB, Nachgeladenes vom Kern 12,4 KB von 13,7 KB.

### Offen nach dem Freischalten

- **Bildrate in 3D auf Jonas' Gerät** (am Zeltbett, vor den Sandbergen, mit vielen Tieren, im Ritual und am Morgen der Öffnung, vor der Pyramide und auf der Platte, im Sandwind); im Container gut 22 bis 27 Bilder je s.
- **Welt-Code von Jonas' Welt:** gehört sie zu den Seeds, in denen die Grotte rückt? Ein Seed steht nirgends; in einer typischen Welt ändert sich außer der Wüste nichts.
- **Dem Vater vorlegen:** Seed 640 (Gleis nur bis zum Prellbock, oben) und die Punkte aus „Offen vor dem Freischalten“, die noch stehen (Weg „Oase bis Pyramide“, Halt des Seglers, gemeinsame Wegsuche).
- **Mit Jonas ansehen:** die Liste oben („Offen vor dem Freischalten“).

### Tests

`mitwachsen-sand-live.test.ts` (Schalter an, neue Abdrücke, die alten mit `withoutLive`), `mitwachsen-erdmaennchen.test.ts` („Freigeschaltet: das Sandtor geht für das Kind auf, über Schlaf, und bleibt gespeichert“), Browser-Test „Spiel: Wüste für das Kind – nach der Wald-Welt kommen die Erdmännchen beim Einschlafen, gespeichert, ohne Fehler“, `mitwachsen-welten-lage.test.ts` (Seed 702 im tiefen Lauf), `worlds/bahn/mitwachsen-line-seeds-*.test.ts` (`FAR_GROTTE`), `worlds/hoehle/mitwachsen-grotte.test.ts` (`FAR_OUT` mit 96).

## Review D: Echsen, Fußspuren, Fahrzeuge (#217, 25.12.2026)

Aus dem Review nach Aufgabe 10 (Hub-Seite „Wüste im Review“) die Vorschläge 8 („Kleine Dinge zwischen den Orten: Fußspuren, die verwehen; Echse, die sich eingräbt“, still oder sehr leise, nie im Takt; Steppenläufer und Sandrosen später) und 9 („Fahrzeuge: Dächer der Dattelbahn durchscheinend, Segel kräftig orange-creme, Figur am Halt neben dem Wagen“), vom Vater „nach dem Feinschliff nachholen“. Gebaut auf Aufgabe 14: Für Jonas ist es sichtbar, sobald es gemergt ist; alles ist ruhig und stumm, nichts wird gespeichert.

**Vorher geprüft:** Fußspuren, die verwehen, gab es schon seit Aufgabe 5 auf jedem Sandfeld der Wüste (`worlds/sand/mitwachsen-sand-spuren.ts`; nicht auf Weg, Pfad und dem Hang der Dünen). Im Browser in 2D und 3D nachgesehen (Bilder `spuren-*` im Bilder-Branch): Stiefelabdrücke hinter der Figur, nach 30 s verweht. Daran ist nichts geändert. Die Echse, die Dächer, das Segel und der Platz beim Aussteigen waren auf origin/main und in 11 bis 14 nicht gelöst.

- **Echsen im freien Sand** (`worlds/sand/mitwachsen-sand-echse.ts`, Bild `mitwachsen-sand-echse-look.ts`, Modell `src/data/games/worlds/sand/mitwachsen-echse-model.ts`): vier Sandskinks je Wüste, je einer mitten in einer weiten Sandfläche zwischen den Orten (ringsum zwei Felder nur freier Sand, mindestens 8 vom Zeltbett, 10 voneinander). Orangebraun mit drei dunklen Querbändern, heller Bauch, gespreizte Beinchen, Kugelaugen, langer geschwungener Schwanz, gut ein Feld lang (kleiner sähe man ihn nicht, siehe Review A). Er liegt in der Sonne und hebt ab und zu den Kopf (unregelmäßig). Kommt die Figur 2,5 Felder nah, gräbt er sich zappelnd ein (0,7 s, vier Sandkörner stieben nach hinten), ein runder Sandbuckel bleibt. Ist sie weiter als 4,5 Felder weg, taucht er nach 6 bis 14 s (je Echse und Mal verschieden) langsam wieder auf (0,9 s). Abends und nachts bleibt er im Sand. Stumm, keine Sehenswürdigkeit, keine Art der Leiste.
- **Dattelbahn:** Fährt das Kind mit, ist das gestreifte Sonnendach seines Bankwagens durchscheinend wie das Zeltdach (eigener Körper mit `sheer`), jetzt ganz geschlossen statt in der Mitte offen. Man sieht das Kind auch in 3D von schräg oben ganz. Lok und zweiter Bankwagen behalten ihr festes, gestreiftes Dach (nach dem Code-Review: dort sitzt niemand, und die Streifen sind das Aussehen der Bahn). Am Halt ohne Kind bleiben die Dächer fest.
- **Sandsegler, Segel:** kräftiges Orange #f78a2a und #fa9038 und warmes Creme #ffe9b8 (vorher #e07b39 und #f4ead2). Nach dem Code-Review röter als zuerst (#ff9520 und #ff9f33: das hellere lag nur ΔE 9,5 neben `GOLD.top` und sah neben den goldenen Buchstaben und dem goldenen Tritt aus wie Gold); jetzt mindestens ΔE 15 von jedem Gold, geprüft im Test. Gemessen im Bild (3D, Seed 1, am Halt in der Oase): das Orange im Schatten #ab6712 statt #935323 (Braun), das Creme #d1c8a5 statt #c8c4b0 (Grau). Die Farbe in `RIDES` (Ruf, Hinführen) bleibt #e07b39.
- **Sandsegler, Aussteigen:** An beiden Halten steht die Figur nach der Fahrt seitlich neben dem Wagen, in der Karte östlich oder westlich und gegenüber dem Segel (`besideOf`, `boomSide`). Vorher nahm die Engine das erste freie Feld (meist östlich): In der Oase von Seed 1 passte das, auf der Lichtung stand die Figur unter dem Tuch.

**Selbst entschieden (nächst am Review und an den Regeln):**

1. **Sandskink statt einer weiteren Art der Leiste:** Die Echse ist Bild, kein Tier zum Treffen (das Chamäleon ist schon die Echse der Leiste). So fragt kein „Noch nicht“ nach ihr, und sie braucht keinen Ruf.
2. **Stumm statt sehr leise:** Das Eingraben ist schon gut zu sehen; ein Ton je Annäherung käme beim Hin- und Herlaufen oft. So bleibt die Liste der Töne der Wüste gleich.
3. **Die Echse merkt sich nur das Bild:** Was sie tut, hängt an der Zeit der Bilder (`RideAt.now`) und an der Figur, nicht am Spielstand. Nach dem Neuladen liegt sie wieder in der Sonne.
4. **„Neben dem Wagen“ heißt im Bild neben ihm:** Die Kamera schaut aus Süden, darum steigt die Figur östlich oder westlich aus, nicht quer zur Fahrtrichtung. Wo der Wagen längs Ost–West steht, ist das vor oder hinter ihm, im Bild aber daneben. Die Seite gegenüber dem Segel geht vor, sonst stünde sie unter dem Tuch.
5. **Ausstellen des Segels in eigener Datei** (`mitwachsen-segler-segel.ts`): Die Regeln brauchen es für den Platz beim Aussteigen, das Bild für das Segel. Beide rechnen so mit denselben Zahlen, und es gibt keinen Kreis zwischen Regeln und Bild.

**Bildrate** (`node scripts/measure-sand.ts`, 2 CPUs `taskset -c 0,1`, Software-WebGL im Container, Seed 1, je zwei Läufe zu 12 s; vorher = feat/217-sand-14 d276cf1; neu `SPOT=echse`: die Figur mitten im größten freien Sand zwischen den Orten, wo seit Review D Echsen liegen; `RIDE=dattelbahn` mit `scripts/measure-ride.ts`):

| Ort | vorher (Bilder je s, `render`/`draw` ms) | nachher |
| --- | --- | --- |
| 3D freier Sand (`SPOT=echse`) | 50,2 / 50,0 (0,34) | 50,7 / 50,6 (0,33–0,34) |
| 2D freier Sand | 59,9 / 59,9 (1,24–1,30) | 59,8 / 59,9 (1,28) |
| 3D Zeltbett (`SPOT=bett`) | 29,1 / 29,1 (0,46–0,47) | 29,3 / 29,3 (0,41–0,42) |
| 2D Zeltbett | 59,8 / 59,9 (1,88–1,90) | 59,9 / 59,8 (1,93) |
| 3D Dattelbahn, eine Runde mit Halten (`RIDE=dattelbahn`, jetzt mit durchscheinenden Dächern) | 34,1 / 34,1 (0,78) | 34,0 / 33,8 (0,79–0,81) |

Im Rauschen gleich: Die Echsen sind wenige kleine Körper, nur bis 16 Felder um die Figur gezeichnet; die Dächer kosten in `render` gut 0,01 ms. Auf Jonas' Tablet misst der Spieltest (Aufgabe 14).

**Bilder** (Tablet 1024 × 768 und Handy 390 × 844 in Spielhöhe, 2D und 3D, vorher und nachher, Seed 1, im Bilder-Branch `bilder/217-review-d`): Dattelbahn unterwegs, Sandsegler am Halt in der Oase und auf der Lichtung nach dem Aussteigen und unterwegs, Fußspuren im freien Sand und 30 s später, Echse in der Sonne, beim Eingraben, eingegraben und wieder da.

**Tests:** `worlds/sand/mitwachsen-sand-echse.test.ts` (neu: Lage in allen vier Lagen der Wüste, eingraben und auftauchen, nie im Takt, Bild, reduzierte Bewegung, Farben, stumm), `worlds/sand/mitwachsen-dattelbahn.test.ts` („während der Fahrt des Kinds: das Sonnendach über der Figur durchscheinend …“), `worlds/sand/mitwachsen-segler.test.ts` („Seed …: an beiden Halten steigt die Figur seitlich neben dem Wagen aus, gegenüber dem Segel …“; Farben), `worlds/sand/mitwachsen-sand-toene.test.ts` (die Echsen unter „Immer stumm“). Spec: Abschnitt „Die Wüstenwelt (Review D: Echsen, Fußspuren, Fahrzeuge)“.

## #336 R2: Boden und Gruppen (Rückmeldung vom 28.12.2026)

Aus der Rückmeldung vom 28.12.2026 (Hub-Seite „Rückmeldung 28.12.“): „Die Wüste wirkt eintönig.“ Gut drei Viertel der Wüste waren gleicher, flacher Sand. Der Vater entschied am 29.12.2026: Vorschlag A (Boden lebendiger) und B (feste Gruppen) zusammen, zwei bis drei Schirmakazien, Steppenläufer und Sandrose gleich mitbauen. Für das Kind sichtbar (`SAND_LIVE` an). Nichts davon wird gespeichert, alles ist stumm, nichts ruft und Glitzi führt nicht hin.

- **Boden lebendiger** (`worlds/sand/mitwachsen-sand-boden.ts`, Lage `SAND.boden`): Windrippeln in sieben weichen Flecken (Ellipsen mit ausgefranstem Rand, je Feld zwei leicht gewellte Kämme, die über die Felder durchlaufen), eine helle Tonpfanne mit Rissen zwischen Oase und Dünenkamm (Schollen wie Puzzleteile: Voronoi über die Felder hinweg, keine Kacheln) und Kies am Fuß der Sandberge (Flecken aus einem weichen Rauschen). Alles flach und begehbar. Der Boden bleibt Sand, darum bleiben Fußspuren, Echsen und Wohnplätze, wie sie waren. In 2D flache Quader am neuen Haken `View2D.floor`, in 3D flache Zeichen ohne Dicke `Ground.marks` unter den Fußspuren (`mitwachsen-marks-3d.ts`).
- **Feste Gruppen** (`SAND.gruppen`, Bild `mitwachsen-sand-gruppen-look.ts`): drei Schirmakazien (flache Krone in Olivgrün, über der Figur durchscheinend, ohne Schatten; Wegzeichen von Weitem), die umgefallene Sandsteinsäule mit eigener Hieroglyphe (ein Erdmännchen unter der Sonne, Umbra und Türkis), drei schlanke Säulenkakteen ohne Stacheln, zweimal Gras und Steine (drei Büschel Wüstengras in Ocker, das sich wiegt, wenn die Figur hineinläuft, und zwei runde Steine). Je eine Gruppe in jeder großen leeren Fläche, an festen Stellen, gleich in jeder Welt.
- **Gäste:** Unter jeder Akazie wohnt ein weiteres Tier ihrer Art (ein Oryx, zwei Strauße), neben der Säule ein weiterer Klippschliefer (`guestSpawns`). Das Feld ist ihr Ruheplatz (`World.rests`): Beim Verteilen bleiben sie nah daran, und in etwa zwei von fünf Abschnitten zu zwei Minuten (fest aus Seed, Tag und Tier, nie im Takt) gehen sie hin und ruhen dort (`restSpot`), sonst laufen sie umher.
- **Steppenläufer** (`mitwachsen-sand-kleines.ts`, Bild `mitwachsen-sand-kleines-look.ts`): Nur im sanften Sandwind rollt ab und zu ein runder Busch langsam mit dem Wind über den Sand, nah an der Figur, und wird am Ende kleiner. Wann, steht je Runde fest, nie im Takt (Anfang und Länge streuen, ein Drittel der Runden bleibt leer); jede Runde endet in ihrem Abschnitt, so schrumpft er immer aus und verschwindet nie mitten auf der Bahn. Läuft die Figur hinein, hüpft er sanft weiter; hüpft er dabei über das Ende der freien Bahn, bleibt er dort liegen und schrumpft aus.
- **Sandrose:** An zwei von drei Spieltagen liegt eine kleine rosa Sandrose offen im freien Sand, jeden Tag woanders. Steht die Figur auf ihr, funkelt sie einmal: sechs Funken in Himmelblau und Rosa steigen vor der Figur auf (kein Gold; vor der Figur, weil sie in 2D sonst auf der Rose steht und alles verdeckt).

**Selbst entschieden (nächst am Issue und an den Regeln):**

1. **„Kontrast ≥ 3 : 1“ zum Pfad geht nicht, darum „der Pfad bleibt der hellste Boden, mit Abstand“:** Schon heute hat der helle Pfad gegen den Sand nur gut 1,2 : 1 (`SAND_TRAIL.top` gegen `PAL_SAND`); 3 : 1 ginge nur mit einem dunkleren Pfad. Gemessen gegen den Pfad: Kamm der Rippeln 1,06 : 1, ihr Schatten 1,40, Tonpfanne oben 1,23 (nach dem Review dunkler, vorher 1,13), Seite 1,36, Risse 2,09, Kies 1,50 bis 3,12. Der Test verlangt mindestens 1,05 : 1 für jeden Ton und 1,2 : 1 für die große Tonpfanne (so weit wie der Sand, damit sie nicht als Pfad oder Platz gelesen wird), und jeder Ton bleibt heller als die Fußspur.
2. **Keine neuen Kacheln im Atlas:** Der Atlas hat genau 24 Kacheln; eine neue verschöbe alle Koordinaten und den Abdruck „Gelände bleibt Block“. Darum flache Zeichen obenauf, wie der Kamel-Huf auf dem Pfad. Die Tonpfanne nimmt die glatte Kachel `fur` in ihrer Farbe.
3. **„Ruht manchmal darunter“:** Oryx, Strauße und Klippschliefer sind echte Tiere der Leiste (treffen, folgen wie sonst). Jedes hat seinen Ruheplatz unter der Akazie bzw. an der Säule; in seinen Ruheabschnitten geht es auf kürzestem Weg hin und bleibt dort stehen, bis der Abschnitt endet (oder die Figur es trifft). Ein eigenes Liegemodell bekommen sie nicht. Der Klippschliefer sitzt neben der Säule, nicht auf ihr: Die Säule ist fest, und Tiere stehen nur auf Feldern, die man betreten kann; ein Tier auf einem festen Ding bräuchte eine eigene Höhenregel nur für ihn.
4. **Steppenläufer und Sandrose sind nur Bild:** nichts gespeichert, kein Fund im Album, keine Sehenswürdigkeit. So bleibt die Wüste ruhig, und das Kind entdeckt sie selbst.
5. **Am Zeltbett bleibt der Sand glatt** (`BED_FREE` 16, das Gras wird erst ab 12 Feldern gezeichnet): Die erste Messung zeigte am Bett in 3D 26,6–28,0 statt 29,1 Bilder je s (Kies am Fuß der Sandberge neben der Oase und das Gras im Bild); danach wieder gleich.
6. **Hohes mindestens 25 Felder vom Zeltbett** (die Säulenkakteen liegen bei Seed 1 rund 28 Felder entfernt, außerhalb des Bilds am Bett).

**Bildrate** (`node scripts/measure-sand.ts`, 2 CPUs `taskset -c 0,1`, Software-WebGL im Container, Seed 1, je zwei Läufe zu 12 s; vorher = origin/main bb0bd294):

| Ort | vorher (Bilder je s, `render`/`draw` ms) | nachher |
| --- | --- | --- |
| 3D freier Sand (`SPOT=echse`, in einem Fleck Windrippeln) | 49,8 / 49,9 (0,34–0,35) | 48,8 / 48,7 (0,33–0,35) |
| 2D freier Sand | 59,8 / 59,9 (1,29–1,31) | 59,9 / 59,9 (1,45–1,47) |
| 3D freier Sand im Sandwind (`WIND=1`, mit Steppenläufer) | 49,4 / 49,1 (0,37) | 47,0 / 46,8 (0,41–0,45) |
| 3D Zeltbett (`SPOT=bett`) | 29,1 / 29,2 (0,41) | 28,9 / 28,7 (0,42–0,45) |
| 2D Zeltbett | 59,9 / 59,9 (1,94–1,97) | 59,8 / 59,9 (1,92) |

Am Bett gleich, im freien Sand gut 1 Bild je s weniger in 3D (mehr Vierecke im Gelände), im Sandwind gut 2. In 2D bleiben 60 Bilder je s. Auf Jonas' Tablet zeigt es der nächste Spieltest.

**Paket:** Das Welt-Paket der Wüste wiegt jetzt 245,4 KB, über der Grenze von 238,3 KB. Nach der Regel in scripts/verify-bundles.ts steht die Grenze jetzt bei gemessen + 10 % (269,9 KB).

**Bilder** (Tablet 1024 × 768 und Handy 390 × 844 in Spielhöhe, 2D und 3D, vorher und nachher, Seed 1, im Bilder-Branch `bilder/336-r2`): sechs leere Stellen (Nordwest, Nordost, Ost, Mitte, Süd, Südwest), die Säule, die Tonpfanne, Akazien mit Gästen, Steppenläufer im Sandwind, Sandrose und ihr Funkeln.

**Tests:** `worlds/sand/mitwachsen-sand-gruppen.test.ts` (neu: Lage der Gruppen in allen vier Lagen der Wüste, Abstand zu Weg, Gleis, Buddelstellen und Bett, erreichbar, Gäste, Krone, 2D gleich 3D, Gras; Boden nur auf freiem, ebenem Sand, flach, fest je Feld, Pfad am hellsten; Steppenläufer nie im Takt, Bahn, ohne Wind keiner; Sandrose; kein Gold), `worlds/sand/mitwachsen-sand-orte.test.ts` (Gruppen in der Kulisse mit Grund), `worlds/sand/mitwachsen-sand-toene.test.ts` (unter „Immer stumm“). Abdrücke der Welten mit Wüste neu, mit Grund „#336 R2“ und dem alten Wert. Spec: Abschnitt „Die Wüstenwelt (#336 R2: Boden und Gruppen)“.
