# Garten oben

Der Geheimort der Grotte, X1 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Der Garten oben“. Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbild ist die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234).

**Status:** Schritt a gebaut (Pläne mit Prüfungen). Nur Daten und Tests: keine Gegend, keine Tür in der Grotte, kein Paket in der Welt, nichts zu sehen. Der Schalter `GARTEN_LIVE` bleibt aus. Es folgen b (Tür und Zone 1 mit erster Messung), c (Zonen 2 und 3), d (Zone 4 mit der Geschichte), e (Feinschliff mit zweiter Messung), f (Spieltest).

## Aus der Hub-Seite

- Die hellste Stelle der dunkelsten Welt, Stufe 4, XL, über die Schulter, oben offen. Mit jeder Zone wird die Dunkelheit der Grotte dünner.
- Hinein: Ist die Höhlen-Leiste voll und Jonas hat geschlafen, hängt morgens eine Moosranke mit Blüte bis ans Höhlenbett, daneben eine Wurzeltreppe hinauf.
- Vier Zonen, zwischen ihnen eine Wurzeltreppe mit kurzem Abblenden. Hauptweg 1 bis 9, Nebenräume A bis C, Geheimweg D.
- Kein Bett drinnen: Das Höhlenbett unten an der Wurzeltreppe ist das Bett. Mond-Knopf und Korb-Aufzug bringen Jonas dorthin, Neustart dort.
- Wesen: die Knospis auf den Moosstufen, die Tropfis am Teich, die große Sonnenblume.

## Schritt a: Pläne mit Prüfungen

Daten in `src/scripts/games/worlds/garten/mitwachsen-garten.ts` (das eigene Paket des Orts, wie `worlds/pyramide/`), Tests in `mitwachsen-garten.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts`; neu und für jeden Ort nutzbar sind (in `mitwachsen-inside-zonen.ts`) `rampProblems` (jede Rampe eine Stufe hoch), `planArea` (begehbare Felder) und `inSight` (Sicht von Feld zu Feld im Plan).

### Die vier Zonen

Lage im Platz des Gartens an der Stelle weit weg (`FAR_SLOTS.garten`, 120 × 100), je 3 Felder Mauerwerk dazwischen (`GARTEN_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenraum |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Wurzeltunnel (`wurzeltunnel`) | 36 × 30 | [2, 2] | 356 | 0 bis 3 | 1 Halle an der Wurzeltreppe, 2 Tunnel bergauf mit Versatz, 3 Kristallgang; 2 und 3 ein Gang von 3 Feldern | Tropfquelle `Q` (A) |
| 2 Moosstufen (`moosstufen`) | 44 × 28 | [41, 2] | 534 | 0, 1, 2 | 4, 5, 6: drei Stufen, jede schmaler als die darunter, an den Kanten niedrige Mauern | Pilzecke `P` (B) |
| 3 Kristall-Glashaus (`glashaus`) | 40 × 23 | [2, 35] | 371 | 0, 1 | 7 Aufgang, 8 Saal mit drei Lichtfängern | Tropfi-Teich `C` (C) |
| 4 Garten im Lichtschacht (`garten`) | 39 × 37 | [45, 35] | 907 | 0 | 9 der runde Garten mit der Sonnenblume | – (Korb-Aufzug D) |

Zusammen **2 168 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite für den Garten: 1 800 bis 2 400).

Zeichen: `#` Wand, `.` Boden, `T` Tür (die Wurzeltreppe hinab ans Höhlenbett), `U`, `V`, `W` Wurzeltreppen zwischen den Zonen, `1` bis `9` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), `Q`, `P`, `C` Funde der Nebenräume (eigene Zeichen, weil `B` das Bett ist), `K` Toks Korb-Aufzug; fest: `m` niedrige Mauer an den Kanten der Moosstufen (`LOW_WALL`: so niedrig, dass man über sie sieht; die Gestalt baut sie ab Schritt b nicht als volle Wand), `h` Erdhügel mit Knospi, `L` Lichtfänger, `O` Sonnenblume (2 × 2), `~` Teich.

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Tür oder Wurzeltreppe hinab) zu Fuß erreichbar (`reachInFloor`, `stepsFrom`) |
| Größe | zusammen 2 000 bis 3 000 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), die gemessenen Zahlen je Zone stehen im Test |
| Gänge 2 breit | jedes begehbare Feld liegt in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`) |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (Hub-Seite; `PLAN_LIMITS.wayBack`, die Pyramide hat 40). Gemessen: 28, 30, 29, 30. Darum kommt die Wurzeltreppe im Garten in einem Wurzelstumpf etwas unter der Mitte an, nicht am Rand |
| Rampen | Höhen bis 3, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), und jede Rampe ist eine einzelne Stufe zwischen zwei ebenen Stücken (`rampProblems`: kein Feld hat einen tieferen und einen höheren Nachbarn). Die Moosstufen wechseln nur in den beiden Öffnungen der Mauer (je 4 Felder) |
| Niedrige Mauern | jede Kante zwischen zwei Moosstufen ist eine Öffnung oder eine niedrige Mauer `m`, nie eine volle Wand `#` (Hub-Seite: „mit niedriger Mauer an jeder Kante“, die Kamera sieht das helle Ende); `m` gibt es nur dort |
| Gänge und Räume | im Wurzeltunnel sind Tunnel (2) und Kristallgang (3) ein Gang von 3 Feldern Breite, mindestens zweimal um ein Feld versetzt; auf dem kürzesten Weg von 1 zur Treppe hinauf mindestens 12 Felder am Stück, an denen er 2 bis 3 Felder breit ist |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Tür, Wurzeltreppen, Korb) ist höchstens 6 Felder tief und hat ihren Fund am Ende; jeder Fund liegt in einer Sackgasse; Zonen 1 bis 3 je genau einer, der Garten keiner |
| Wurzeltreppen | Paare `U` Tunnel–Moosstufen, `V` Moosstufen–Glashaus, `W` Glashaus–Garten, je 2 breit mit Absatz, Zone für Zone hinauf (`stairProblems`) |
| Hauptweg 1 bis 9 | jeder Raum genau einmal, 1–3 im Tunnel, 4–6 auf den Moosstufen, 7–8 im Glashaus, 9 im Garten, in jeder Zone weiter weg vom Übergang zurück |
| Das nächste Ziel vorn | vom Absatz jedes Eingangs sieht man gerade zur Treppe hinauf, im Garten zur Sonnenblume (`inSight`) |
| Bett | kein Bett in den Plänen; `buildInside` mit `bed: 'draussen'` baut alle vier Zonen in den Platz weit weg (nur Felder des Platzes, ganz), mit `bed: 'drinnen'` wäre es ein Fehler |
| Tür und Raus | die Tür nur im Wurzeltunnel, 2 Felder nebeneinander am Rand, dahinter Wand, davor die Halle (1) höchstens 8 Schritte weit; jede Zone hängt über ihre Wurzeltreppe zurück an der Tür (`wayBack`), der Weg drinnen kennt Tür und alle Treppen |
| Geheimweg | genau einer: Toks Korb-Aufzug `K` im Garten (Schlussraum mit der 9), zwei Felder in einer Nische am Rand, nur von vorn zu betreten, nie nötig (ohne ihn alles erreichbar), höchstens 30 Schritte von der Ankunft. Er sinkt ans Höhlenbett draußen an der Tür (`GARTEN_KORB.to`) und spart über 80 Schritte zu Fuß durch alle Zonen. Gleich neben der Reihe vor ihm ein Feld Boden für den Wegweiser mit dem Bett (#255 K3) |
| Plätze der Wesen | auf jeder Moosstufe mindestens zwei Erdhügel mit Knospis, drei Lichtfänger im Saal, der Teich der Tropfis gleich am Fund C, die Sonnenblume hinten im Garten, nördlich der Ankunft; jedes feste Stück hat Boden daneben |

### Wo der Plan offen war, nächstliegend gewählt

- **30 Schritte statt 40:** Die Hub-Seite verlangt für alle Orte nach der Pyramide „höchstens 30 Schritte zum Übergang zurück“. Die Pläne halten das; dafür sind die Zonen breit statt tief, und die Stufen werden nach oben schmaler.
- **Korb-Aufzug statt Geheimwand:** Der Geheimweg des Gartens führt nicht durch eine Wand wie die Käferwand der Pyramide (`GeheimPlan`), sondern aus dem Garten hinaus ans Höhlenbett, so steht es auf der Hub-Seite. Im Plan ist er darum eine Nische mit zwei Feldern `K` wie eine Treppe; das Sinken (Abblenden ans Bett wie der Mond-Knopf) kommt mit Schritt d, der Wegweiser daneben mit Schritt e.
- **Nebenräume nach Zonen:** Die Hub-Seite (Skizze 8b) legt die Tropfquelle in Zone 1, die Pilzecke in Zone 2 und den Tropfi-Teich in Zone 3; so stehen sie im Plan.
- **Höhen:** Der Tunnel steigt in drei Stufen bis Höhe 3, die Moosstufen liegen auf 0, 1 und 2, das Glashaus auf 0 und 1, der Garten ist eben. Jede Zone ist eine eigene Karte, die Höhen gelten je Zone.
- **Raum-Nummern im Plan:** `1` bis `9` stehen als Merkfeld im Plan, damit die Tests den Hauptweg prüfen können; gebaut werden sie als Boden.
