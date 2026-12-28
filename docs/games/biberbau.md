# Biberbau

Der Geheimort der Wald-Welt, X6 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“, der letzte der Kette. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Der Biberbau“ (Skizzen 9a und 9b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234), der Garten oben ([garten-oben.md](garten-oben.md), X1), die Eisgrotte ([eisgrotte.md](eisgrotte.md), X3), die Glutküche ([glutkueche.md](glutkueche.md), X4) und das Wolkenschloss ([wolkenschloss.md](wolkenschloss.md), X5).

**Status:** Schritt a gebaut (Pläne mit Prüfungen), nur Daten, hinter dem eigenen Schalter `BIBERBAU_LIVE` (aus): Für Jonas ändert sich nichts. Es folgen b (Tür und Zone 1 mit erster Messung), c (Zonen 2 und 3), d (Zone 4 mit der Geschichte), e (Feinschliff mit zweiter Messung, spätestens dann draußen die Damm-Aufgabe im Wald-Paket) und f (Spieltest, beim Vater).

## Aus der Hub-Seite

- Drinnen Stufe 4, XL, über die Schulter; draußen die Damm-Aufgabe von oben ab Stufe 3 im Wald-Paket, sie ist die Bedingung für die Tür (Frage 11). Warm und dämmrig: Holzbraun, Moosgrün, Bernsteinlicht, das nie ins Gold kippt; die Teichfenster bringen kühles Blau. Gänge aus Holz, 2 Felder breit, ohne Decke.
- Draußen: Stöcke vom Traktor-Anhänger zu den vier Lücken im Damm tragen, jede schließt sich mit „tock“, keine Reihenfolge. Das Wasser steigt sanft, Seerosen gehen auf, kein Weg wird abgeschnitten. Abends sitzt die Biberfamilie auf dem Damm. Ist der Damm zu und Jonas hat geschlafen, ist am Morgen der Eingang der Burg wach.
- Hinein: Die Burg am Teich bekommt an Land einen runden Eingang aus Stöcken, unter 15 Schritte vom Waldbett, wach davor ein goldener Trittstein, darüber der weiße Stern.
- Vier Zonen unter Damm und Burg, dazwischen eine kurze Rampe aus Ästen mit Abblenden: 1 Dammtunnel (Eingang (1), Tunnel (2), langer Gang am Damm (3)), 2 Vorrat und Werkstatt (Vorratskammer mit Moos und Rinde (4), Werkstatt mit Nagebank (5)), 3 Teichfenster-Gang (Aufgang (6), langer Gang mit Fenstern in den Teich (7)), 4 Wohnkessel (Gang (8), der runde Wohnkessel mit dem großen Blätternest (9), der Schlussraum). Skizze 9b: die Zonen auf 0, −0,3, −0,6 und −0,3.
- Nebenräume: Stockkammer (B), Rindenlager (C), Seerosen-Erker (D) mit dem größten Fenster, Spielecke (E) mit Tannenzapfen. Geheimweg (F): eine Hintertür im Wohnkessel, durch eine kurze Röhre zurück zum Eingang.
- Bett drinnen: Gleich hinter dem Eingang liegt ein Blätterbett (A) in einer warmen Nische. Mond-Knopf, Aufwachen und Neustart dort.
- Die Geschichte: Die Biberkinder können nicht einschlafen, weil es durch drei Löcher zieht. Jonas holt Moos aus der Vorratskammer und Stöckchen aus der Werkstatt und stopft die Löcher: eins im Fenstergang, zwei im Wohnkessel. Mit jedem Loch wird es wärmer; beim letzten geht die Lichterkette im Wohnkessel an, die Kinder kuscheln sich ins Nest und schlafen ein. Ein Besuch 5 bis 10 Minuten, der ganze Bau 3 bis 5 Besuche.
- Wesen: die Biberfamilie (zwei Biberkinder im Nest, ein großer Biber in der Werkstatt; sie dösen, kichern im Schlaf, bleiben an ihrem Platz; die einzige Ausnahme von „Tiere der Welten bleiben draußen“, der Bau ist ihr Zuhause), dazu die Moospuschel (kleine Moosbällchen mit Augen, die in der Vorratskammer schlafen und sich umdrehen, wenn Jonas vorbeigeht) und die Teichfische hinter den Fenstern, nur zum Schauen. Glitzi hilft wie überall. Gesammelt wird keins.
- Größe: zusammen etwa 1 800 bis 2 400 begehbare Felder, neun Räume am Hauptweg, vier Nebenräume, etwa 50 bis 80 KB im eigenen Paket; die Damm-Aufgabe 15 bis 25 KB im Wald-Paket.

## Schritt a: Pläne mit Prüfungen

Daten im eigenen Paket des Orts `src/scripts/games/worlds/biberbau/`: Zeichen, Rampen, Funde, Geheimweg und Wesen in `mitwachsen-biberbau.ts`, die vier Text-Pläne in `mitwachsen-biberbau-zonen.ts` (wie beim Wolkenschloss getrennt), Tests in `mitwachsen-biberbau.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts` und `mitwachsen-inside-zonen.ts` und das Werkzeug `src/scripts/games/test-inside-plans.ts`; dort sind neu und neutral die Prüfungen, die bisher jeder Ort selbst schrieb (unten, „Verallgemeinert“).

### Die vier Zonen

Lage im Platz des Biberbaus an der Stelle weit weg (`FAR_SLOTS.biberbau`, 120 × 100), mindestens 3 Felder dazwischen (`BIBERBAU_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenräume |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Dammtunnel (`dammtunnel`) | 27 × 33 | [2, 2] | 304 | 1, 0 | 1 der breite Raum am Eingang, 2 der Tunnel (2 breit, eine Stufe hinab), 3 der lange Gang am Damm (4 breit, 15 lang) | Blätterbett (A, Bett `B`) in der Nische rechts neben dem Eingang, Stockkammer `S` (B) |
| 2 Vorrat und Werkstatt (`vorrat`) | 42 × 32 | [32, 2] | 544 | 1, 0 | 4 die breite Vorratskammer mit drei Moosregalen und dem Moos, ein Gang (2 breit, eine Stufe hinab), 5 die Werkstatt mit der Nagebank, nach Norden schmaler | Rindenlager `C` (C) |
| 3 Teichfenster-Gang (`teichgang`) | 31 × 25 | [2, 38] | 363 | 0, 1 | 6 der Aufgang, eine runde Halle, deren Osthälfte eine Stufe höher liegt, 7 der lange Gang nach Osten mit drei Fenstern links und einem Loch rechts | Seerosen-Erker `D` (D) mit dem größten Fenster |
| 4 Wohnkessel (`wohnkessel`) | 42 × 36 | [36, 38] | 806 | 0, 1 | 8 der Gang in einem Block unter der Mitte (2 breit, eine Stufe hinauf), 9 der runde Wohnkessel mit dem Blätternest frei in der Mitte | Spielecke `E` (E), Hintertür (F) |

Zusammen **2 017 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite für den Biberbau: etwa 1 800 bis 2 400).

Zeichen, begehbar: `.` Boden, `T` Innenseite des runden Eingangs aus Stöcken, `U`, `V`, `W` die Rampen aus Ästen zwischen den Zonen (kurzes Abblenden), `1` bis `9` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), die Funde `S`, `C`, `D`, `E` (die Buchstaben der Skizze, nur die Stockkammer heißt `S`, weil `B` das Bett ist), `m` das Moos zum Mitnehmen (`MOOS`, 2 × 2), `s` die Stöckchen vor der Nagebank (`STOECKCHEN`, 2 × 2), `B` das Blätterbett (fest gebaut wie in der Pyramide). Nicht begehbar: `#` Wand aus Holz und Erde, `R` ein Moosregal in der Wand (`REGAL`), `n` die Nagebank (`NAGEBANK`), `O` ein Fenster in den Teich (`FENSTER`), `L` ein Loch, durch das es zieht (`LOCH`), `N` das Blätternest (`NEST`), `H` die Hintertür und `h` drüben am Eingang das Ende der Röhre (`HINTER`).

Weitere Daten für die späteren Schritte: `LOECHER` (wie viele Löcher in welcher Zone), `HOLEN` (Moos und Stöckchen, beide in der Zone Vorrat und Werkstatt), `HAUPTWEG_STUFEN` (je Zone eine Stufe hinab oder hinauf) und `WESEN` (die Biberfamilie am Nest und an der Nagebank, die Moospuschel auf den Regalen, die Teichfische hinter den Fenstern).

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Eingang oder Rampe zurück) erreichbar (`stepsBack`) |
| Größe | zusammen 2 000 bis 3 000 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), jede Zone mindestens 250, die gemessenen Zahlen je Zone stehen im Test |
| Gänge 2 breit | jedes begehbare Feld liegt in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`); das Bett zählt dabei als fest. Tunnel (2) und Gang (8) genau 2 breit (Skizze 9a), der Fenstergang (7) mindestens 4, die Räume 1, 4, 5, 6, 9 mindestens 6 |
| Langer Gang am Damm | der Gang (3) ist 3 bis 4 breit (gebaut 4) und mindestens dreimal so lang (gebaut 15 Reihen), Reihe für Reihe gemessen, solange er mindestens 3 breit ist; unten beginnt er am Tunnel (2 breit, das Merkfeld 2 in derselben Spalte), oben endet er an der Rampe `U`; breiter nur in den 2 Reihen der Mündung der Stockkammer |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (`PLAN_LIMITS.wayBack`). Gemessen: 30, 30, 29, 30. Darum wird die Werkstatt nach Norden schmaler, und die Rampe in den Wohnkessel kommt in einem Block unter seiner Mitte an |
| Rampen | Höhen bis 1, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), jede Rampe eine einzelne Stufe zwischen zwei ebenen Stücken (`rampProblems`); jedes begehbare Feld und das Bett haben in `levels` ihre Ziffer (`missingLevels`) |
| Erst hinab, dann hinauf | auf dem Hauptweg jeder Zone genau eine Stufe, nur in eine Richtung (`levelMoves`): im Tunnel und zur Werkstatt hinab, im Aufgang und zum Wohnkessel hinauf (`HAUPTWEG_STUFEN`, wie Skizze 9b: 0, −0,3, −0,6, −0,3) |
| Keine Spitzkehre | der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher (`turnsBack`) |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Eingang, Rampen, Bett, die 9) höchstens 6 Felder tief und mit ihrem Fund am Ende; jeder Fund in einer Sackgasse, je Zone einer |
| Höchstens eine Abzweigung je Raum | `branchesPerRoom` für die Räume 1 bis 9: die Stockkammer am Gang am Damm, das Rindenlager an der Vorratskammer, der Seerosen-Erker am Fenstergang, die Spielecke am Wohnkessel |
| Übergänge | Paare `U` Dammtunnel–Vorrat, `V` Vorrat–Teichfenster-Gang, `W` Teichfenster-Gang–Wohnkessel, je 2 breit mit Absatz (`stairProblems`) |
| Hauptweg 1 bis 9 | jeder Raum genau einmal: 1–3 im Dammtunnel, 4–5 in Vorrat und Werkstatt, 6–7 im Teichfenster-Gang, 8–9 im Wohnkessel, in jeder Zone weiter weg vom Übergang zurück |
| Das nächste Ziel vorn | vom Absatz jedes Eingangs sieht man gerade zur Rampe tiefer hinein, im Wohnkessel zur 9 vor dem Nest (`inSight`) |
| Bett | genau ein Blätterbett, im Dammtunnel; `buildInside` mit `bed: 'drinnen'` baut alle vier Zonen in den Platz weit weg (nur Felder des Platzes, ganz, das Bett darin), mit `bed: 'draussen'` wäre es ein Fehler. Ringsum ums Bett Boden (`ringOf`), höchstens 5 Schritte hinter dem Eingang (gemessen 5), der Hauptweg führt nie durch den Ring ums Bett. Die warme Nische: in drei der vier Richtungen steht höchstens 3 Felder vom Bett Wand, in der vierten liegt ihr Mund (2 breit, zum Absatz vor dem Eingang); wäre das Bett kein Ziel, wäre die Nische eine kleine Sackgasse (höchstens 30 Felder, mit dem ganzen Ring ums Bett, ohne Merkfeld eines Raums); als Ziel (`GOALS`) ist sie keine Sackgasse und zählt nicht als Abzweigung des Raums am Eingang |
| Eingang und Raus | der Eingang nur im Dammtunnel, 2 Felder nebeneinander am Rand, dahinter fest, davor der Raum am Eingang (1) höchstens 8 Schritte weit; jede Zone hängt über ihre Rampe zurück am Eingang (`wayBack`), der Weg drinnen kennt Eingang und alle Rampen in beide Richtungen |
| Geheimweg | genau einer: die Hintertür `H` in der geraden Westwand des Wohnkessels, 2 Felder, davor je ein Feld Boden, an beiden Enden Wand, höchstens 30 Schritte von der Ankunft (gemessen 24). Drüben steht Jonas im Raum am Eingang auf Boden vor dem Ende der Röhre `h` in der Südwand gleich neben dem Eingang, den Blick nach Norden, höchstens 10 Schritte zum Eingang (gemessen 7) und 15 zum Bett (gemessen 12). Er spart den Weg zurück durch alle Zonen (Test: über 90 Schritte, gemessen 111). Gleich neben der Reihe davor ein Feld Boden für den Wegweiser mit dem Bett (#255 K3) |
| Fenster | nur im Teichfenster-Gang, jedes nur von einer Seite zu sehen (`inWallProblems`), alle schauen nach Norden in den Teich: drei zu 2 Feldern in der Nordwand des langen Gangs (7), links, wenn Jonas nach Osten geht; das größte (4 Felder) im Seerosen-Erker gleich hinter dem Fund D |
| Löcher | drei (`LOECHER`): eins in der Südwand des Fenstergangs, gegenüber den Fenstern und nah an der 7, zwei in der Wand des Wohnkessels (Norden und Osten); jedes ein Feld in der Wand mit Boden davor |
| Nest | 4 × 4 frei im Wohnkessel (ringsum Boden, `leansOnWall` nein), die 9 gleich davor, vom Absatz der Rampe zu sehen |
| Werkstatt | die Nagebank an der Wand in der Westspitze (kein Weg rundherum, `leansOnWall`), höchstens 10 Felder von der 5, die Stöckchen 2 × 2 gleich davor |
| Vorratskammer | drei Moosregale in der Wand, jedes mit Boden davor; das Moos 2 × 2 unter einem Regal, näher am Eingang der Zone als die Werkstatt |
| Wesen | drei (`WESEN`: die Biberfamilie, die Moospuschel, die Teichfische), jedes mit seinen Plätzen im Plan |

### Verallgemeinert

Garten oben ist das Vorbild für einen Ort; was jeder Ort bisher in seinem Plan-Test selbst schrieb, rechnet jetzt das neutrale Werkzeug `test-inside-plans.ts` für alle (Helfer `checkTools`, über `planTools` wie die anderen):

- `rimProblems(f, closed)`: was am Rand einer Zone nicht geschlossen ist (bisher je Ort eine eigene Schleife über den Rand),
- `missingLevels(f)`: begehbare Felder und das Bett ohne Ziffer in `levels` (seit dem Review von X5a im Wolkenschloss von Hand),
- `levelMoves(f, way)`: die Stufen auf einem Weg (bisher je Ort aus `levelAt` von Hand),
- `ringOf(f, cell)`: die acht Nachbarn eines Felds, etwa der Boden rings ums Bett.

Die älteren Plan-Tests rechnen unverändert und bleiben grün; sie können die Helfer übernehmen, wenn sie ohnehin angefasst werden.

### Wo der Plan offen war, nächstliegend gewählt

- **Die Rampen aus Ästen als Treppen-Paare:** Die Hub-Seite sagt „eine kurze Rampe aus Ästen, ein Abblenden“. Für die Pläne ist das dasselbe wie die Treppen der anderen Orte (2 Felder, Absatz, kurzes Abblenden); wie die Rampe aussieht, kommt mit Schritt b.
- **Erst hinab, dann hinauf:** Skizze 9b legt die Zonen auf 0, −0,3, −0,6 und −0,3. Im Plan geht es darum in jeder Zone genau eine Stufe: im Tunnel unter den Damm und zur Werkstatt hinab, im Aufgang (6) und zum Wohnkessel wieder hinauf. Am tiefsten liegt der Gang mit den Fenstern in den Teich; der Wohnkessel liegt trocken, wie bei echten Bibern.
- **Das Blätterbett in der Nische am Eingang:** „Gleich hinter dem Eingang … in einer warmen Nische“ und die Regel „höchstens 5 Schritte“: rechts neben dem Eingang eine eigene Nische, innen 5 × 5, an drei Seiten Wand, ihr Mund (2 breit) geht nach Westen gleich zum Absatz vor dem Eingang. Das Bett steht in ihrer Mitte, ringsum Boden für das Aufwachen in jeder Drehung (wie die Iglu-Bettkammer der Eisgrotte), 5 Schritte vom Eingang. Damit jedes Feld um das Bett in einem Quadrat 2 × 2 liegt, ist die Nische innen 5 breit, nicht 4; sie reicht dafür eine Reihe tiefer als der Raum am Eingang, bis neben den Eingang.
- **Der lange Gang am Damm von Süd nach Nord:** Die Hub-Seite nennt ihn „langer Gang am Damm“; er ist 4 breit und 15 Reihen lang und führt vom Tunnel geradeaus zur Rampe `U`, links an seinem unteren Ende die Stockkammer. Der Damm läuft hier also von Süd nach Nord, der Gang an ihm entlang. Quer an der Nordseite der Zone ginge es nicht: Der Eingang liegt unten in der Mitte, und vom fernen Ende eines Gangs quer oben wären es über 30 Schritte zurück zum Eingang (Regel „höchstens 30 Schritte“). Dafür ist der Raum am Eingang nur 10 Reihen tief; damit es zusammen über 2 000 begehbare Felder sind, ist die runde Halle des Aufgangs (6) im Teichfenster-Gang an den Enden voll gerundet (ihre fernsten Felder bleiben unter 30 Schritten).
- **Die Wesen bleiben an ihrem Platz, Folgen gibt es hier nicht:** Das Issue sagt für X6 „Jonas darf ihnen folgen“, die Hub-Seite sagt für den Biberbau: Die Biberfamilie döst im Nest und an der Nagebank und bleibt an ihrem Platz, die Moospuschel schlafen auf den Regalen und drehen sich nur um, die Teichfische sind hinter den Fenstern, nur zum Schauen. Nächstliegend an der Hub-Seite: Alle drei bleiben, wo sie sind (`WESEN` kennt nur feste Plätze); Jonas schaut sie an, und sie antworten (kichern im Schlaf, drehen sich um, schwimmen ans Fenster). Soll doch eins folgen, wäre es ein Moospuschel, der in der Vorratskammer neben Jonas herrollt; Platz dafür ist die breite Vorratskammer (4), der Plan bräuchte dafür nichts Neues.
- **Die Röhre des Geheimwegs endet gleich neben dem Eingang:** „zurück zum Eingang“ wörtlich: in der Südwand des ersten Raums, wenige Felder links vom Eingang, 7 Schritte zum Eingang und 12 zum Bett.
- **Der Wohnkessel um einen Block:** Ein runder Raum, in den man vom Rand her hineinkommt, hält in 30 Schritten nur etwa 400 Felder. Die Rampe `W` kommt darum in einem Block unter der Mitte an (wie die Treppen im Speisesaal der Glutküche), der Gang (8) führt aus dem Block gerade auf das Nest zu, und der Kessel liegt rings um den Block. So hat der Schlussraum über 800 Felder.
- **Das Nest frei im Raum:** Skizze 9a zeigt das Nest im Kessel mit Platz drumherum; anders als der Kessel der Glutküche lehnt es nicht an der Wand. Die 9 liegt gleich davor, auf dem geraden Weg vom Gang.
- **Moos unter dem Regal in der Nordwand:** So liegt es in der Vorratskammer auf dem Weg zur Werkstatt, nicht am fernen Westende; die zwei anderen Regale in der Westwand sind die Schlafplätze der Moospuschel.
- **Fenster nach Norden:** Skizze 9a: „links Fenster in den Teich, rechts zieht es durch ein Loch“. Der lange Gang führt nach Osten, also liegen die Fenster in der Nordwand und das Loch in der Südwand; der Seerosen-Erker geht nach Norden ab, tiefer in den Teich.
- **Drei Wesen:** die Biberfamilie und die zwei Wesen, die es nur hier gibt (Moospuschel, Teichfische); das Issue erlaubt 2 bis 4.
