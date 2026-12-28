# Biberbau

Der Geheimort der Wald-Welt, X6 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“, der letzte der Kette. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Der Biberbau“ (Skizzen 9a und 9b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234), der Garten oben ([garten-oben.md](garten-oben.md), X1), die Eisgrotte ([eisgrotte.md](eisgrotte.md), X3), die Glutküche ([glutkueche.md](glutkueche.md), X4) und das Wolkenschloss ([wolkenschloss.md](wolkenschloss.md), X5).

**Status:** Schritt a gebaut (Pläne mit Prüfungen), Schritt b gebaut (Gegend, runder Eingang an der Biberburg mit goldenem Trittstein, Zone 1 Dammtunnel mit Aussehen, Regeln und den Moospuscheln in der warmen Nische, erste Messung), Schritt c gebaut (Vorrat und Werkstatt, Teichfenster-Gang, mit Moospuscheln auf den Regalen, dem großen Biber an der Nagebank und den Teichfischen hinter den Fenstern), Schritt d gebaut (der Wohnkessel mit Blätternest, Spielecke und Lichterkette, die Geschichte mit Moos, Stöckchen und den drei Löchern, die Biberkinder, die Hintertür mit dem Wegweiser, draußen die kleine Lichterkette über dem Eingang als Andenken), Schritt e gebaut (Feinschliff mit zweiter Messung: draußen die Damm-Aufgabe am Biberteich im Wald-Paket als Bedingung der Tür, Licht je Zone, die Lichterkette als ein Körper, Liste aller Töne; Anleitung fürs Tablet [biberbau-messen.md](biberbau-messen.md)), alles hinter dem eigenen Schalter `BIBERBAU_LIVE` (aus): Für Jonas ändert sich nichts. Ansehen mit `?entwickler=wald&innen=1`. Es folgt f (Spieltest, beim Vater).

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

## Schritt b: Tür und Zone 1 mit erster Messung

Spec: Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“. Alles hinter `BIBERBAU_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich, auch mit dem Paket des Biberbaus in der Liste (`mitwachsen-biberbau-live.test.ts`).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Gegend | `biberbau` in `REGIONS` (nach dem Wolkenschloss, vor Wasserwelt und Grotte): in der Wald-Welt (`within`), an der Stelle weit weg (`far`), ohne Tor, Platz und Tiere; das Bett steht drinnen (das Blätterbett in der warmen Nische, eigener Eintrag in `HOMES`) | src/data/games/mitwachsen.ts, mitwachsen-homes.ts |
| Tür an der Burg | der runde Eingang auf zwei Feldern Wiese östlich vor der Biberburg am Teich (`EINGANG`, im Grundriss [29, −14] und [30, −14], in jedem Seed gleich), Blick hinaus nach Süden, davor zwei Felder Wiese (`porch`). Gelegt ganz zuletzt im Bau der Wald-Welt (`eingangDoors` in `buildWald`), gemeldet als `Kessel.doors.biberbau`; dann ändern sich draußen genau diese zwei Felder, und auf Tür und Feldern davor liegt kein kleines Ding (Test je Seed). Wach nach der Tür-Kette (Stufe 4, über Schlaf) | worlds/wald/mitwachsen-biberbau-tuer.ts |
| Bild der Tür | eine flache Kuppel aus Stöcken, an die Burg gelehnt: fünf Lagen, nach oben schmaler, abwechselnd quer und längs, obenauf ein Büschel Moos; vorn das runde Loch. Schlafend dunkel, davor ein Gitter aus Zweigen. Wach: warmes Bernsteinlicht im Loch (kein Gold), davor auf dem Boden der goldene Trittstein (dort geht es hinein), darüber der weiße Wach-Stern wie an jeder wachen Tür. 2D und 3D dieselben Körper; der Trittstein ist ein eigener Körper auf der Reihe davor, sonst malte 2D den Boden davor über ihn | worlds/wald/mitwachsen-biberbau-tuer-look.ts |
| Zone 1 | der Dammtunnel aus dem Plan in seinem Platz weit weg (`buildBiberbau`, nur die fertigen Zonen `BIBERBAU_BUILT`), mit dem Blätterbett (`bed: 'drinnen'`); die Rampe `U` hinab zu Vorrat und Werkstatt ist bis Schritt c zu (fest, in der Gegend). Felder: Boden aus Erde (Gelände `ochre`: auf der Karte erdbraun), Wände aus Holz und Erde 2 darüber; das Ende der Röhre `h` ist Wand | worlds/biberbau/mitwachsen-biberbau-bau.ts |
| Aussehen | Wände aus Holz (Muster `holz`) mit einem Band aus Moos am Fuß, Boden aus Erde mit Laub (Muster `blatt`) mit Tönen je Feld; ein sanftes Dunkel von oben (halb so dicht wie in einer dunklen Höhle), Bernsteinlicht der Laternen alle 6 Felder. Note je Raum (`BIBERBAU_NOTES`, `ortOf`): Raum am Eingang Erdbraun, Nische wärmer und rötlich, Tunnel dunkler, Gang am Damm kühler, Stockkammer heller. Dinge: der Eingang von innen (ein Ring aus Stöcken, dahinter grünes Tageslicht), die Rampe hinab zu (ein Gitter aus Ästen, gegen das man sanft stößt), das Blätterbett (ein flaches Nest aus Laub in drei Tönen, am Kopfende Moos), der Rindendeckel am Ende der Röhre (dort kommt in Schritt d der Geheimweg an), der Stockhaufen in der Stockkammer, an den Wänden Wurzeln, Moospolster und Zweigbündel. Kein Gold | worlds/biberbau/mitwachsen-biberbau-look.ts |
| Erstes Wesen | die Moospuschel: drei kleine Moosbällchen mit Augen schlafen in der warmen Nische an den Wänden (Plan 15/27, 19/27, 19/28; nicht in den zwei Reihen vor der Südwand, die 2D zudeckt), nicht alle gleich groß, sie atmen sacht (nur im Bild, still bei reduzierter Bewegung). Kommt Jonas auf 3 Schritte nah, dreht sich jedes einmal je Besuch zu ihm um und schaut kurz (4 s, stumm), danach liegt es wieder wie vorher. Läuft Jonas in eins, öffnet es die Augen, blinzelt und plustert sich kurz auf (breiter und flacher), dazu ein leises „mpf“. Sie bleiben an ihrem Platz (keine Bahn), der Ring ums Bett und der Weg zu jedem Feld bleiben frei; gesammelt wird nie | worlds/biberbau/mitwachsen-biberbau-wesen.ts, -wesen-look.ts |
| Raus, Mond-Knopf | neutral wie in der Glutküche: Raus aus jedem Feld vor den Eingang am Ufer; der Mond-Knopf bringt Jonas am Abend ins Blätterbett, dort schläft und wacht er | mitwachsen-inside-rules.ts |
| Blick hinein | `?entwickler=wald&innen=1`: Wald-Welt und Biberbau kommen, Jonas wacht im Blätterbett auf, der Eingang ist wach (Stufe 4 nur im Arbeitsspeicher), gespeichert wird nichts. Mit `&messen=1` die Leiste zum Messen auf dem Tablet | mitwachsen-dev.ts (unverändert, gilt für jeden Ort) |

Nichts Neues im Neutralen drinnen: Rampen als Treppen in Schritten, Felder und Räume vom Plan, Wesen vom Plan mit `near` kamen mit den Orten davor und reichen.

### Alle Töne im Biberbau (Schritt b)

| Ton | Wann | Noten |
| --- | --- | --- |
| Moospuschel „mpf“ | nur als Antwort, wenn Jonas in ein Moospuschel läuft, einmal je Annäherung | D4, dann A3, Sinus, sehr leise (0,016 und 0,010), zusammen unter 0,25 s |

Das Umdrehen beim Vorbeigehen ist still. Der Eingang hat in Schritt b keinen eigenen Ton: Wach geht es beim Hineinlaufen gleich hinein (das Abblenden mit dem Ton der Tür, neutral), schlafend stößt Jonas sanft an.

### Erste Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, gemessen auf dem Stand dieses Schritts (28.12.2026), `taskset -c 0,1`, `ORT=biberbau node scripts/measure-inside.ts` (die allgemeine Messung der Orte, neu die Stellen des Biberbaus). Die echten Zahlen kommen vom Tablet. Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Raum am Eingang Stand / Gehen | Mund der Nische Stand / Gehen | Tunnel (2) Stand / Gehen | Gang am Damm Stand / Gehen |
| --- | --- | ---: | ---: | ---: | ---: |
| 3D über der Schulter | fein | 9,4 / 9,7 | 7,4 / 9,0 | 12,4 / 9,8 | 12,1 / 12,5 |
| 3D über der Schulter | einfach | 34,6 / 22,5 | 19,6 / 25,3 | 20,1 / 27,1 | 31,0 / 27,9 |
| 2D von oben | fein | 60,1 / 60,2 (1,6 ms je Bild) | 60,0 / 59,9 (1,6 ms) | 60,0 / 60,2 (1,8 ms) | 59,9 / 59,9 (1,5 ms) |

Zeichenaufrufe in 3D: im Mittel 18 bis 48 je Bild, höchstens 79 (im Gehen, wenn die Wände neu geschnitten werden). Zum Vergleich die Glutküche in Schritt b im selben Aufbau: fein 15,5 / 13,5 am Eingang, 9,3 / 10,8 im schmalen Gang. Der Dammtunnel liegt im Gang am Damm und im Tunnel gleichauf, am Eingang und vor der Nische etwas darunter: Dort fallen der breite Raum, die drei Wände der Nische und das sanfte Dunkel von oben mit seinen Lichtinseln zusammen ins Bild (46 Zeichenaufrufe im Stand). In 2D bleibt jede Stelle bei vollen 60 Bildern. Die feinen Wände kosten in 3D im Container wie überall gut die Hälfte bis zwei Drittel der Bildrate; „Feine Wände drinnen: aus“ ist der Rückfall. Auf dem Tablet misst der Vater mit `?entwickler=wald&innen=1&messen=1` (Anleitung wie [glutkueche-messen.md](glutkueche-messen.md), die Stellen: Raum am Eingang, Mund der Nische, Tunnel (2), Gang am Damm).

### Wo der Plan offen war, nächstliegend gewählt

- **Der Eingang an der Burg, nicht unter 15 Schritte vom Waldbett:** Die Hub-Seite will den runden Eingang „an Land, unter 15 Schritte vom Waldbett“. Die Biberburg steht im Teich, und der Teich liegt in jedem Seed gut 30 Schritte vom Bett im hohlen Baumfuß; beides zugleich geht nicht. Nächstliegend am Bild der Hub-Seite (die Burg bekommt den Eingang): Der Eingang liegt an der Burg, auf der Wiese gleich östlich davor. Den Weg nimmt Jonas wie bei jeder Tür nicht allein: Am Morgen nach dem Aufwachen bringt ihn der Morgen-Ruf mit Glitzi (#255 K2) nah an den wachen Eingang.
- **Ein Feld neben dem Biber:** Der Biber der Leiste wohnt in jedem Seed auf dem Feld gleich vor der Burg. Der Eingang liegt darum ein Feld weiter östlich; so ändert sich an Tieren und kleinen Dingen der Wald-Welt nichts (Test: gleiche Plätze der Tiere mit und ohne Tür).
- **Eingang und Trittstein stehen, sobald der Schalter an ist; der Eingang schläft dann:** wie Ofenklappe und Aufzug-Wölkchen; die Felder einer Welt hängen nicht am Spielstand. Die Bedingung „Damm zu“ kommt mit der Damm-Aufgabe draußen (spätestens Schritt e); bis dahin wacht der Eingang nach der Tür-Kette (K2).
- **Das erste Wesen sind die Moospuschel in der Nische:** Die Hub-Seite setzt im Dammtunnel kein Wesen; die Moospuschel schlafen in der Vorratskammer, die Biberfamilie wohnt in Werkstatt und Wohnkessel. Am nächsten liegen die Moospuschel an Jonas’ Blätterbett (wie die Fünkchen an Oma Glimms Ofenbett in der Glutküche); auf ihre Regale in der Vorratskammer kommen weitere mit Zone 2.
- **Umdrehen und Antworten:** „Sie drehen sich um, wenn Jonas vorbeigeht“ (Hub-Seite) ist das stumme Umdrehen auf 3 Schritte, einmal je Besuch, damit es beim Hin- und Hergehen nicht im Takt wiederkommt; das leise „mpf“ kommt nur, wenn Jonas in eins hineinläuft, wie bei den Wesen der anderen Orte.
- **Boden `ochre` statt `moss`:** `moss` ist auf der Karte das Lila des Leuchtmooses der Höhle, `path` hielte die kleinen Dinge von den Wänden fern; `ochre` ist auf der Karte ein warmes Erdbraun, das Bild drinnen malt das Paket.
- **Die Rampe hinab ist bis Schritt c zu:** ein Gitter aus Ästen, gegen das man sanft stößt, statt ins Leere zu führen.
- **Holen nur im Blick hinein:** Wie die Pakete der anderen Orte holt das Spiel das Paket des Biberbaus nie von selbst; das Holen bei wachem Eingang kommt mit dem Freischalten.

## Schritt c: Zonen 2 und 3

Spec: Abschnitt „Biberbau: Zonen 2 und 3 (#255 X6c)“. Alles hinter `BIBERBAU_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | Vorrat und Werkstatt und der Teichfenster-Gang kommen dazu (`BIBERBAU_BUILT`), die Rampen `U` hinab zu Vorrat und Werkstatt und `V` noch tiefer zum Teichfenster-Gang sind offen (je 2 Felder in beiden Zonen, kurzes Abblenden). Die Rampe `W` hinauf zum Wohnkessel ist zu, bis Schritt d ihn baut (das Gitter aus Ästen wie bisher an `U`). Die Nagebank liegt fest auf der Höhe der Werkstatt, Moos und Stöckchen sind Boden | worlds/biberbau/mitwachsen-biberbau-bau.ts |
| Räume | eine Note je Raum: die Vorratskammer (4) moosig, der Gang hinab dunkler, die Werkstatt (5) hell von Nagespänen, das Rindenlager rötlich wie Rinde; der Aufgang (6) erdig und dämmrig, der lange Gang (7) kühl, leicht bläulich vom Licht der Fenster, der Seerosen-Erker am kühlsten | worlds/biberbau/mitwachsen-biberbau-look.ts (`BIBERBAU_NOTES`, `ortOf`) |
| Dinge | offene Rampen mit zwei Ästen quer und Pfosten aus Stöcken mit Moos; drei Moosregale (ein Brett mit Moospolster, zwei Stützen, ein Büschel hängt herab); das Moos zum Mitnehmen als flache, weiche Hügel; die Stöckchen kreuz und quer, hell an den genagten Enden; die Nagebank als breiter Klotz aus Holz, obenauf ein halb genagter Stock und Späne, Späne auch daneben auf dem Boden; im Rindenlager Rinde an der Rückwand und ein Stapel davor; die Fenster in den Teich mit Rahmen aus Stöcken, kühlem Blau (unten tiefer, oben heller), Seerosenstielen von oben, Seerosenblättern von unten und im größten Fenster, dem des Seerosen-Erkers, dem Rindenschiffchen von unten; das Loch rund und dunkel in der Südwand, ein Kranz aus Erde und Wurzeln, davor hereingewehte Blätter. Moos, Stöckchen und Loch sind bis zur Geschichte (Schritt d) nur zum Anschauen, nichts davon ist golden | worlds/biberbau/mitwachsen-biberbau-dinge.ts, Farben und Helfer in -teile.ts |
| Moospuschel auf den Regalen | drei weitere, je eins auf einem Moosregal (oben auf dem Polster, dicht an der Wand); ihr Feld ist der Boden davor, dort läuft Jonas hinein. Sie antworten und drehen sich um wie die in der Nische | worlds/biberbau/mitwachsen-biberbau-wesen.ts, -wesen-look.ts |
| Der große Biber | sitzt aufrecht neben seiner Nagebank, der flache Schwanz hinter ihm, die Augen zu; er döst und atmet langsam. Läuft Jonas hinein, kichert er im Schlaf: Die Schultern hüpfen dreimal ungleich hoch, er lächelt, die Augen bleiben zu, dazu ein leises „hihi“. Dann döst er weiter, an seinem Platz | worlds/biberbau/mitwachsen-biberbau-tiere-look.ts |
| Teichfische | je Fenster einer, dicht hinter dem Glas; er zieht langsam hin und her, so weit sein Fenster reicht, jeder mit eigener Zeit. Tritt Jonas vor das Fenster (die Felder davor, über die er geht, `steppedOn`), kommt der Fisch zu ihm ans Glas, schlägt mit der Schwanzflosse, öffnet das Maul, eine Blase steigt auf, dazu ein leises „blubb“, einmal, bis Jonas wieder vom Fenster weg war. Hinter dem großen Fenster im Seerosen-Erker schwimmt ein größerer, rötlicher | ebenda |

### Messung (Container)

Wie in Schritt b: Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=biberbau SPOTS=vorrat,werkstatt,fenster node scripts/measure-inside.ts` (28.12.2026). Die Stellen: in der Vorratskammer (Blick nach Norden auf Moos, Regal und den Gang hinab), in der Werkstatt (Blick nach Westen auf den großen Biber an der Nagebank) und im langen Gang (Blick nach Osten die Fenster entlang). Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Vorratskammer Stand / Gehen | Werkstatt Stand / Gehen | Fenstergang Stand / Gehen |
| --- | --- | ---: | ---: | ---: |
| 3D über der Schulter | fein | 12,5 / 9,9 | 8,9 / 8,6 | 9,4 / 10,3 |
| 3D über der Schulter | einfach | 38,0 / 22,7 | 24,3 / 21,5 | 26,4 / 27,3 |
| 2D von oben | fein | 59,9 / 60,0 (1,2 ms je Bild) | 59,9 / 59,8 (1,4 ms) | 59,8 / 59,9 (1,3 ms) |

Zeichenaufrufe in 3D: in der Vorratskammer 32 im Stand, im Fenstergang 52, in der Werkstatt 115 (die sechs Felder der Nagebank, Späne, Stöckchen, Wesen und Dinge an den Wänden zugleich im Bild), höchstens 116 im Gehen. Damit liegen Vorrat und Fenstergang wie der Dammtunnel in Schritt b (fein 9,4 bis 12,5); die Werkstatt liegt fein mit 8,6 bis 8,9 knapp darunter, wie der Speisesaal der Glutküche in ihrem Schritt c (9,0 / 9,8). In 2D bleibt jede Stelle bei vollen 60 Bildern. „Feine Wände drinnen: aus“ bleibt der Rückfall (gut doppelt so schnell). Auf dem Tablet misst der Vater mit `?entwickler=wald&innen=1&messen=1`; der Feinschliff (Schritt e) schaut, ob die Werkstatt weniger Teile braucht.

### Alle Töne im Biberbau (seit Schritt c)

| Ton | Wann | Noten |
| --- | --- | --- |
| Moospuschel „mpf“ | nur als Antwort, wenn Jonas in ein Moospuschel läuft, einmal je Annäherung | D4, dann A3, Sinus, sehr leise (0,016 und 0,010), zusammen unter 0,25 s |
| Großer Biber „hihi“ | nur als Antwort, wenn Jonas in den Biber läuft, einmal je Annäherung | E5, nach 0,13 s G5, Sinus, sehr leise (0,012 und 0,008) |
| Teichfisch „blubb“ | nur als Antwort, wenn Jonas vor ein Fenster tritt, einmal, bis er wieder weg war | A4 gleitet hinauf zur D5, nach 0,12 s D5, Sinus, leise (0,016 und 0,009) |

Alle aus der C-Pentatonik, auch das Ende jedes Gleitens (Test). Das Umdrehen der Moospuschel und das Schwimmen der Fische sind stumm.

### Wo der Plan offen war, nächstliegend gewählt

- **Das dritte Moosregal eine Reihe höher:** Im Plan aus Schritt a lag es in der Westwand bei Spalte 1, Zeile 25. Ein Moospuschel davor säße in den zwei Reihen vor der Südwand der Vorratskammer, und die deckt 2D zu (wie in der Nische, #255 X6b Review). Das Regal liegt jetzt gleich unter dem zweiten (Zeile 23); die Plan-Tests aus Schritt a bleiben grün. Weiter nach Norden geht es nicht, dort ist vor der Westwand kein Boden.
- **Die Moospuschel sitzen oben auf den Regalen, ihr Feld ist der Boden davor:** Die Regale stecken in der Wand; wie der Silberfisch der Eisgrotte steht ein Wesen, das in der Wand wohnt, im Bild dort und in den Regeln auf dem Feld davor (dort läuft Jonas hinein).
- **Der Biber sitzt neben der Bank, nicht davor:** Vor der Bank liegen die Stöckchen, die Jonas in Schritt d holt; der Biber sitzt darum auf dem freien Feld gleich nördlich daneben, den Blick in die Werkstatt.
- **Teichfische antworten, wenn Jonas vor ihr Fenster tritt:** „nur zum Schauen“ (Hub-Seite) heißt: Jonas stößt nicht gegen sie, der Gang vor den Fenstern bleibt frei. Wie die Fische unter dem Eis der Eisgrotte halten sie kein Feld (`steppedOn`); vor das Fenster treten ist das Anschauen, darauf kommt der Fisch ans Glas.
- **Der große Fisch im Erker rötlich:** Das größte Fenster bekommt den größten Fisch, damit der Fund D etwas zu sehen hat; rötlich-braun wie ein Rotfeder, nicht golden (Gold nur für Aktionen).
- **Folgen gibt es weiterhin nicht:** wie in Schritt a entschieden; die Hub-Seite lässt Biber, Moospuschel und Fische an ihrem Platz.
- **Das Loch in 2D:** Es liegt nach dem Plan in der Südwand des langen Gangs (rechts, wenn Jonas nach Osten geht, Skizze 9a). In 3D über der Schulter sieht man es; von oben deckt die Südwand die Wand und die zwei Reihen davor zu, also auch die hereingewehten Blätter. Bis zur Geschichte ist es nur zum Anschauen; wie es Jonas in 2D findet, wenn er es stopfen soll, kommt mit Schritt d.
- **Die Fische vor dem Glas:** Wie der Silberfisch der Eisgrotte schwimmt ein Fisch dicht vor dem gemalten Wasser, der Rahmen aus Stöcken liegt näher am Gang als er; so wirkt er wie dahinter, in 2D und 3D gleich.

## Schritt d: Zone 4 mit der Geschichte

Spec: Abschnitt „Biberbau: Zone 4 und die Geschichte (#255 X6d)“. Alles hinter `BIBERBAU_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich.

Die Geschichte (Hub-Seite): „Die Biberkinder können nicht einschlafen, weil es durch drei Löcher zieht. Jonas holt Moos aus der Vorratskammer und Stöckchen aus der Werkstatt und stopft die Löcher: eins im Fenstergang, zwei im Wohnkessel. Mit jedem Loch wird es wärmer. Beim letzten geht die Lichterkette im Wohnkessel an, die Kinder kuscheln sich ins Nest und schlafen ein.“

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | Der Wohnkessel kommt dazu (`BIBERBAU_BUILT` hat alle vier Zonen), die Rampe `W` hinauf ist offen (12 Rampenfelder). Das Blätternest liegt fest auf der Höhe des Kessels (wie die Nagebank), die Spielecke `E` ist begehbar | worlds/biberbau/mitwachsen-biberbau-bau.ts |
| Räume | der Gang (8) im Block mitten im Kessel, der runde Wohnkessel (9) mit dem Nest, die Spielecke im Osten; je eine warme Note | worlds/biberbau/mitwachsen-biberbau-look.ts (`BIBERBAU_NOTES`, `ortOf`) |
| Dinge | das Blätternest als flacher Kranz aus Laub (Rand 0,42 hoch); in der Spielecke Tannenzapfen; die Lichterkette an der Außenwand des Kessels: eine dünne Schnur mit Lämpchen (jede zweite Stelle, 44 Lämpchen), dunkel, bis die Geschichte erzählt ist. Sie hängt nicht vor einem Loch oder der Hintertür. Kein Gold | worlds/biberbau/mitwachsen-biberbau-wohnkessel.ts |
| Holen und tragen | Auf das Moos der Vorratskammer treten: ein Büschel Moos in der Hand; auf die Stöckchen vor der Nagebank: ein Bündel Stöckchen. Hat Jonas schon das andere, trägt er beides zusammen (ein Bündel Stöckchen mit Moos). In der linken Hand neben der Figur, 2D und 3D dieselben Teile; es bleibt drinnen (raus oder über Nacht ist es weg) | worlds/biberbau/mitwachsen-biberbau-geschichte.ts, -hand.ts |
| Stopfen | Mit etwas in der Hand in ein Loch laufen: hinein kommt, was ihm fehlt (Stöckchen quer davor, Moos als Pfropfen); mit beidem in einem Schritt „zu“, mit einem allein halb. Was das Loch schon hat, bleibt in der Hand. Keine Reihenfolge, nichts ist falsch; mit leeren Händen oder an einem Loch, das zu ist, stößt Jonas sanft an wie an jede Wand | ebenda |
| Der Zug | Aus jedem offenen Loch wehen Blätter herein (fünf, halb gestopft zwei, `ZUG_BLAETTER`), langsam über gut zwei Felder weit in den Raum; so findet man auch das Loch in der Südwand des Fenstergangs, das in 2D unter der Wand liegt. Von oben in 2D liegt dazu auf der Kante der Wand über jedem offenen Loch ein dunkler runder Fleck mit einem Blatt. Still (`prefers-reduced-motion`) ein festes Bild | worlds/biberbau/mitwachsen-biberbau-geschichte-look.ts |
| Wärmer | mit jedem Loch, das zu ist, ziehen die Biberkinder ihre Blätterdecke höher (ein großes grünes Blatt um den Körper, hebt sich vom Herbstlaub des Nests ab), die Augen werden schwer | worlds/biberbau/mitwachsen-biberbau-tiere-look.ts (`kindPose`) |
| Das Ende | Das dritte Loch zu: die Lichterkette geht in 4 s Licht für Licht an (warme Farben `BIBERBAU_LICHTER`, kein Gold; in 3D mit einem warmen runden Schein auf der Wand, von oben in 2D oben auf der Kante der Wand), die Biberkinder kuscheln sich tiefer ins Nest, rücken zusammen, wenden sich einander zu und schlafen ein (beide antworten einmal; die Augen zu sieht man in 3D von der Seite, in 2D schauen sie dafür nach vorn). Der Dunst im Biberbau beginnt erst nach 8 Feldern (`BIBERBAU_FOG`, wie Glutküche und Eisgrotte), so sieht man die Kette rings um den Kessel | ebenda |
| Biberkinder | zwei im Nest, je auf einer Hälfte (die acht Felder einer Hälfte sind ihre). Läuft Jonas ins Nest, kichert das Kind dieser Hälfte, einmal je Annäherung; wach mit offenen Augen nach vorn, schlafend mit geschlossenen | worlds/biberbau/mitwachsen-biberbau-wesen.ts, -tiere-look.ts |
| Geheimweg | die Hintertür in der Westwand des Kessels (`HINTERTUER`, neutrale Geheimwand über zwei Zonen wie die Durchreiche der Glutküche): hineinlaufen, die runde Tür aus Rinde schwingt auf, dahinter die warme Röhre aus Holz und Erde, Ring für Ring heller, und am Ende groß das Tageslicht mit Schein (einladend, kein dunkles Loch); danach hindurch mit kurzem Abblenden in den Raum am Eingang, nah an Eingang und Blätterbett. Daneben der Wegweiser mit dem Bett (hinter `WEGWEISER_LIVE`) | worlds/biberbau/mitwachsen-biberbau-geschichte.ts, -geschichte-look.ts |
| Andenken | genau eins, kein neues Tier: draußen hängt über dem runden Eingang an der Biberburg eine kleine Lichterkette aus sieben warmen Lämpchen in den kräftigen Farben von drinnen (Bernstein und Pfirsich, `ANDENKEN_FARBEN`; das warme Weiß sähe draußen im Tageslicht weiß aus); schlafend wie wach, für immer (`markKeepsake`) | worlds/wald/mitwachsen-biberbau-tuer-look.ts |

### Messung (Container)

Wie in Schritt c: Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=biberbau SPOTS=kessel STORY=1 node scripts/measure-inside.ts` (28.12.2026). Die Stelle: im Wohnkessel vor dem Nest (Plan des Wohnkessels 19, 15, Blick nach Norden auf Nest, Biberkinder und die Kette an der Wand dahinter), mit erzählter Geschichte (alle Löcher zu, die Lichterkette leuchtet). Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Wohnkessel Stand / Gehen |
| --- | --- | ---: |
| 3D über der Schulter | fein | 11,6 / 8,4 |
| 3D über der Schulter | einfach | 35,2 / 18,6 |
| 2D von oben | fein | 57,7 / 57,0 (2,0 ms je Bild) |

Nach dem Review (28.12.2026, gleicher Aufbau): die Kette mit jeder zweiten Stelle (44 statt 29 Lämpchen, je mit Schein auf der Wand) und der Dunst erst ab 8 Feldern (`BIBERBAU_FOG`):

| Ansicht | Wände | Wohnkessel Stand / Gehen |
| --- | --- | ---: |
| 3D über der Schulter | fein | 13,6 / 9,8 |
| 3D über der Schulter | einfach | 45,2 / 23,4 |
| 2D von oben | fein | 59,8 / 60,0 (1,5 ms je Bild) |

Zeichenaufrufe in 3D: 22 im Stand, höchstens 115 im Gehen. Nicht schlechter als vorher (der Unterschied liegt im Rauschen des Containers); die Lämpchen und der weitere Blick kosten kaum etwas.

Zeichenaufrufe in 3D: 22 im Stand, höchstens 117 im Gehen (die Lämpchen der Kette sind je ein Körper). Damit liegt der Kessel im Stand wie Vorrat und Fenstergang, im Gehen fein mit 8,4 knapp unter der Werkstatt (8,6); der Feinschliff (Schritt e) schaut, ob die Kette weniger Körper braucht (etwa die Lämpchen als ein Körper je Wand). In 2D bleibt es bei fast vollen 60 Bildern. Bundle: Welt-Paket Biberbau 95,0 KB (nach dem Review 96,2 KB), über der Grenze von 85,8 KB, nach der Regel gemessen + 10 % auf 104,5 KB; Welt-Paket Wald 157,9 von 166,5 KB.

### Alle Töne im Biberbau (seit Schritt d)

| Ton | Wann | Noten |
| --- | --- | --- |
| Moospuschel „mpf“, Großer Biber „hihi“, Teichfisch „blubb“ | wie seit Schritt c | |
| Biberkind „hihi“ | nur als Antwort, wenn Jonas ins Nest läuft, und einmal beim Einschlafen | G5, nach 0,11 s A5, Sinus, sehr leise (0,009 und 0,006) |
| Nehmen | Moos oder Stöckchen in die Hand | weich, kurz, C-Pentatonik (`GESCHICHTE_TOENE.nehmen`) |
| Stopfen, Zu | ein Loch halb oder ganz gestopft | dumpf und weich, „zu“ mit einem zweiten Ton (`stopfen`, `zu`) |
| Lichter | einmal, wenn die Lichterkette angeht | wenige sanfte Töne nacheinander (`lichter`) |
| Hintertür | die Tür schwingt auf | leise, tief (`hintertuer`) |

Alle nur als Antwort, leise (höchstens 0,02), kurz, aus der C-Pentatonik, keiner über C6 (Test). Zehn Minuten im Kessel ohne etwas zu tun bleibt es still; nichts piept im Takt.

### Wo der Plan offen war, nächstliegend gewählt

- **Ein Loch braucht beides:** Die Geschichte nennt Moos und Stöckchen; ein Loch ist zu, wenn Stöckchen davor und Moos darin stecken. Mit beidem in der Hand geht es in einem Schritt; wer nur eins bringt, hat das Loch halb zu (es zieht weniger) und holt das andere. Was übrig ist, bleibt in der Hand, damit nichts verloren geht.
- **Beides auf einmal tragen:** „Jonas trägt immer eins“ heißt im Spiel ein Ding in der Hand; das Bündel Stöckchen mit Moos ist dieses eine Ding. Moos und Stöckchen liegen in derselben Zone am Weg, wer weitergeht, hat beides; so bleibt es bei drei Gängen zu den Löchern (keine langen Wege).
- **Wärmer zeigt sich an den Kindern und am Zug:** keine Anzeige, keine Zahl. Die Decke der Biberkinder rückt höher, die Augen werden schwer, und am gestopften Loch weht nichts mehr herein.
- **Die Biberkinder halten das Nest:** Das Nest ist fest (wie die Nagebank); die Kinder gehören zu seinen Feldern, so antwortet das Kind, in dessen Hälfte Jonas läuft. Folgen gibt es weiterhin nicht (Schritt a).
- **Der Zug weht weit genug:** Das Loch im Fenstergang liegt in der Südwand, in 2D deckt die Wand es und zwei Reihen davor zu. Die Blätter wehen gut zwei Felder weit herein, so sieht man in 2D, wo es zieht.
- **Das Andenken ist eine kleine Lichterkette über dem Eingang:** die kräftigen der warmen Farben der Kette drinnen (`BIBERBAU_LICHTER` in den Daten, beide Pakete lesen sie dort); kein neues Tier, ein Andenken.
- **Die Damm-Aufgabe (Schritt e) bekommt keine Lichterkette:** Die Hub-Seite lässt abends die Biberfamilie auf dem Damm sitzen, „die Lichterkette geht an“. Damit draußen genau ein bleibendes Zeichen steht, ist das die Kette über dem Eingang, und erst wenn die Geschichte drinnen erzählt ist. Auf dem Damm sitzt abends nur die Biberfamilie, ohne eigene Lichter; die Szene geht vorbei, das Andenken bleibt.


## Schritt e: Feinschliff mit zweiter Messung

Spec: Abschnitt „Biberbau: Feinschliff und Damm-Aufgabe (#255 X6e)“. Hub-Seite, Schritt e: Feinschliff mit zweiter Messung, Vorab-Speicher nach der Regel; dazu spätestens jetzt draußen die Damm-Aufgabe im Wald-Paket (Stufe 3), die Bedingung der Tür. Alles hinter `BIBERBAU_LIVE` (aus); die Welt des Kindes bleibt gleich (`mitwachsen-biberbau-live.test.ts` unverändert grün, auch die Abdrücke mit dem Wald-Paket). Tests: `worlds/wald/mitwachsen-damm.test.ts`, `worlds/biberbau/mitwachsen-biberbau-feinschliff.test.ts`, `worlds/biberbau/mitwachsen-biberbau-toene.test.ts`, `mitwachsen-tuer-kette.test.ts`.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Die Damm-Aufgabe | Auf dem Biberdamm (drei Felder quer über den Bach) klaffen vier Lücken, eine am ersten Feld, zwei in der Mitte, eine am letzten: dunkel, Wasser schäumt hindurch. Gleich am Ufer hinter einem Ende des Damms liegt ein Haufen Stöcke. Darauf treten: ein Bündel mit so vielen Stöcken, wie Lücken offen sind, in der Hand (`State.thing`, bleibt im Wald, über Nacht weg). Mit dem Bündel über den Damm: jede offene Lücke des Felds schließt sich mit „tock“ (zwei frische Stöcke rutschen längs hinein, Schlamm darüber), keine Reihenfolge, nichts ist falsch; mit leeren Händen läuft Jonas über den Damm wie immer. Gespeichert in `packs.wald.damm` (die geschlossenen Lücken 0 bis 3). Nichts ändert ein Feld, kein Weg wird abgeschnitten | worlds/wald/mitwachsen-damm.ts (Regeln über `rules.inside`), -damm-look.ts (Bild und Töne) |
| Das Wasser steigt, Seerosen gehen auf | Mit jeder Lücke steigt das Wasser hinter dem Damm sanft (ein flacher Wasserspiegel über dem Bach, durchscheinend, je Lücke höher, `WASSER`), und auf dem Teich öffnen sich zwei von acht Seerosen (rosa Blüten auf ihren Blättern). Nur Bild, kein Feld | ebenda |
| Abends die Biberfamilie | Ist der Damm zu, sitzen am Abend (`ABEND`) drei Biber auf dem Damm, der große in der Mitte, und schauen auf den Teich (das Modell des Bibers aus der Wald-Welt, kleiner und größer) | ebenda |
| Tür-Kette | Der Eingang an der Biberburg wacht erst, wenn alle vier Lücken zu sind (`StagePlace.ready` `{ pack: 'wald', key: 'damm', ids: [0, 1, 2, 3] }`, wie die Feuerschalen der Pyramide), dann über Schlaf; am Morgen bringt Glitzi Jonas vor den Eingang. Ein wacher Eingang schläft nicht wieder ein. Text und Satz im Elternmenü nennen den Damm | src/data/games/mitwachsen-stage.ts |
| Hinführen | Der Haufen und, mit Stöcken in der Hand, die offenen Lücken sind ein Ziel für Glitzi (`DAMM_SIGHT`), nur mit dem Schalter | worlds/wald/mitwachsen-damm.ts |
| Licht je Zone | Bis Schritt d stand über allen vier Zonen dasselbe fast schwarze Braun. Jetzt hat jede Zone ihr Licht (neutral `lift`, `open`, `openAt`, `light.bounce` über `zoneLift` und `zoneOpen`): dämmrig zwischen 0,42 und 0,58, Hintergrund und Dunst gleiten zu warmem Bernstein-Braun, im Teichfenster-Gang zu kühlem Teichblau, im Wohnkessel am hellsten. Kein Gold. Von oben (2D) ändert sich nichts | worlds/biberbau/mitwachsen-biberbau-licht.ts, -look.ts |
| Die Lichterkette ein Körper | Über der Schulter waren die 44 Lämpchen 44 Körper und damit 44 Zeichenaufrufe. Jetzt setzt neu neutral `joinBodies` sie zu einem zusammen (mitwachsen-body-join.ts); von oben in 2D bleibt jedes Lämpchen ein Körper (dort zählt die Reihe) | worlds/biberbau/mitwachsen-biberbau-geschichte-look.ts |
| Töne | eine Liste für den ganzen Biberbau (unten), gegen den Code geprüft wie in Garten, Eisgrotte, Glutküche und Wolkenschloss; die Töne des Damms dazu in docs/games/waldwelt.md | worlds/biberbau/mitwachsen-biberbau-toene.test.ts, worlds/wald/mitwachsen-damm.test.ts |
| Ansehen und Messen | Anleitung für den Vater: [biberbau-messen.md](biberbau-messen.md) | – |

### Zweite Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=biberbau STORY=1 node scripts/measure-inside.ts` an allen acht Stellen in einem Lauf, am 28.12.2026 mit dem Feinschliff (dazu `WALLS=einfach` und `TWO_D=1`). Bilder je Sekunde, je 10 s im Stand und im Gehen; „erste Messung“ ist die Zahl aus dem Schritt der Stelle (b, c, d nach dem Review):

| Stelle | erste Messung, 3D fein | jetzt, 3D fein | erste Messung, 3D einfach | jetzt, 3D einfach | jetzt, 2D (ms je Bild) | Zeichenaufrufe jetzt (höchstens) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Raum am Eingang | 9,4 / 9,7 (b) | 12,6 / 9,9 | 34,6 / 22,5 | 38,9 / 23,4 | 59,9 / 60,0 (1,3 und 1,4) | 36–38 (112) |
| Mund der Nische | 7,4 / 9,0 (b) | 6,4 / 8,8 | 19,6 / 25,3 | 17,7 / 27,2 | 59,9 / 59,9 (1,3 und 1,3) | 64–109 (110) |
| Tunnel (2) | 12,4 / 9,8 (b) | 7,2 / 7,9 | 20,1 / 27,1 | 19,0 / 21,5 | 59,9 / 59,9 (1,5 und 1,3) | 78–87 (99) |
| Gang am Damm | 12,1 / 12,5 (b) | 8,2 / 7,7 | 31,0 / 27,9 | 22,0 / 20,0 | 60,0 / 59,9 (1,3 und 1,2) | 85–97 (97) |
| Vorratskammer | 12,5 / 9,9 (c) | 7,1 / 6,9 | 38,0 / 22,7 | 19,3 / 17,6 | 59,8 / 59,8 (1,3 und 1,4) | 86–99 (105) |
| Werkstatt | 8,9 / 8,6 (c) | 9,0 / 8,1 | 24,3 / 21,5 | 24,4 / 20,5 | 60,0 / 59,9 (1,4 und 1,3) | 100–114 (115) |
| Fenstergang | 9,4 / 10,3 (c) | 7,0 / 6,8 | 26,4 / 27,3 | 19,5 / 17,8 | 59,9 / 59,9 (1,4 und 1,4) | 99–103 (103) |
| Wohnkessel erzählt (`STORY=1`) | 13,6 / 9,8 (d) | 9,2 / 8,6 | 45,2 / 23,4 | 29,7 / 26,0 | 59,8 / 59,9 (1,5 und 1,5) | 30–43 (115) |

Gegenprobe ohne das Licht je Zone (`lift` und `openAt` für einen Lauf aus, gleich danach mit, gleiche Stellen, Seed und Kerne): Raum am Eingang 12,6 / 10,0 gegen 12,5 / 10,0, Vorratskammer 7,1 / 6,8 gegen 7,1 / 6,9, Wohnkessel 9,3 / 8,7 gegen 9,3 / 8,7, mit denselben Zeichenaufrufen. Das Licht je Zone kostet also nichts Messbares.

Was die Zahlen sagen: In 2D bleibt jede Stelle bei vollen 60 Bildern (gut 1 ms je Bild). In 3D sind mehrere Stellen langsamer als in ihrer ersten Messung, aber nicht durch diesen Schritt: Die Zeichenaufrufe sind dort gestiegen (Vorratskammer 32 auf 99, Fenstergang 52 auf 103), weil seit Schritt d alle vier Zonen im Platz liegen und der Dunst erst nach 8 Feldern beginnt (`BIBERBAU_FOG`, Schritt d nach dem Review): Über die niedrigen Wände fallen Stücke der Nachbarzonen ins Bild, wie in Eisgrotte, Glutküche und Wolkenschloss in ihrem Schritt e. Die Lichterkette als ein Körper spart im Wohnkessel im Gehen Aufrufe nur, wenn viele Lämpchen zugleich im Bild sind; im Stand blickt die Stelle auf das Nest. Mit „Feine Wände drinnen: aus“ liegt jede Stelle bei 17 bis 39 Bildern. Nichts an der Ansicht wird hier auf Verdacht geändert: Ob das Tablet mit feinen Wänden reicht, zeigt erst die Messung dort ([biberbau-messen.md](biberbau-messen.md)); reicht es nicht, ist der nächste Schritt, nur die Zone der Figur zu zeichnen (neutral, für alle Orte), danach den Dunst im Biberbau wieder näher.

### Vorab-Speicher und Bundle

- **Vorab-Speicher:** ohne Three.js 1 940,6 KiB von 2 057,9 KiB Budget (5,7 % Luft, nach dem Rebase auf den Grundriss des Pilzwalds), die Grenze bleibt (`PRECACHE_BUDGET` wird erst unter 3 % Luft angehoben).
- **Bundle-Gate:** „Welt-Paket Wald“ 165,1 KB von 166,5 KB (0,8 % Luft, die Damm-Aufgabe mit Regeln, Bild und Tönen gut 7 KB; die Hub-Seite rechnete mit 15 bis 25 KB), nach der Regel gemessen + 10 % auf 181,6 KB. „Welt-Paket Biberbau“ 96,8 KB von 104,5 KB, Grenze bleibt.

### Alle Töne im Biberbau

Die vollständige Liste, abgeglichen mit dem Code (Test `worlds/biberbau/mitwachsen-biberbau-toene.test.ts`, die Damm-Zeilen in `worlds/wald/mitwachsen-damm.test.ts`): Jede Antwort jedes Wesens und jedes Ereignis der Geschichte läuft durch den Ton-Haken des Biberbaus; klingt es, steht es hier mit jeder Note, ein Gleiten ab einem Ganzton mit seiner Zielnote. Alles aus der C-Pentatonik (Rauschen hat keine Note), höchstens 0,04 laut, keiner über C6, jede Antwort nach höchstens 1,6 s vorbei, nur als Antwort. Melden ist still. Zehn Minuten im Kessel ohne etwas zu tun bleibt es still; nichts piept im Takt.

| Ton | Wann | Noten |
| --- | --- | --- |
| Moospuschel „mpf“ | nur als Antwort, wenn Jonas in ein Moospuschel läuft, einmal je Annäherung | D4, dann A3, Sinus, sehr leise (0,016 und 0,010) |
| Großer Biber „hihi“ | nur als Antwort, wenn Jonas in den Biber läuft, einmal je Annäherung | E5, nach 0,13 s G5, Sinus, sehr leise (0,012 und 0,008) |
| Teichfisch „blubb“ | nur als Antwort, wenn Jonas vor ein Fenster tritt, einmal, bis er wieder weg war | A4 gleitet hinauf zur D5, nach 0,12 s D5, Sinus, leise (0,016 und 0,009) |
| Biberkind „hihi“ | nur als Antwort, wenn Jonas ins Nest läuft, und einmal beim Einschlafen | G5, nach 0,11 s A5, Sinus, sehr leise (0,009 und 0,006) |
| Nehmen | Moos oder Stöckchen in die Hand | D4, dann G4, weich (0,012 und 0,009) |
| Stopfen | etwas kommt ins Loch, es ist halb zu | ein hölzernes „tock“ G3, dann C4 (0,012 und 0,010) |
| Loch zu | das Loch ist ganz zu | „tock“ G3, dann ein warmes E4 und G4 (0,012 und 0,010) |
| Lichterkette | einmal, wenn die Kette angeht | ein weiches Rauschen, dann C5 E5 G5 A5 C6 nacheinander, leiser werdend (0,018 bis 0,010) |
| Hintertür | die runde Tür schwingt auf | ein hölzernes D3, dann A3 (0,012 und 0,010) |
| Damm: Stöcke nehmen | draußen, auf den Haufen treten | E5 rutscht zur D5, D5 zur C5, dann C5, ganz kurz und sehr leise (höchstens 0,012) |
| Damm: Lücke zu | draußen, eine Lücke schließt sich, „tock“ | je Lücke einen Ton höher: C4, D4, E4, G4 (Dreieck, 0,04), leise die Oktave darüber C5, D5, E5, G5 |
| Damm: zu | draußen, die vierte Lücke | „tock“ G4 mit G5, danach C5 (0,02) |
| Schritte | jeder Schritt auf Erde und Holz | der Tapp drinnen (gebaut, `step`) |
| Tür hinein | Jonas läuft in den wachen runden Eingang | tiefer Glockenton G4, Oberton G5 leise (gebaut, `bell`), wie jede Tür |
| Eingang schläft | Jonas läuft gegen den schlafenden Eingang | sanft anstoßen wie an allem Festen (gebaut, `bump`), kein eigener Ton |
| Treppe | über eine Rampe aus Ästen in die nächste Zone, kurzes Abblenden | Pling der Treppe (gebaut) |
| Hindurch | durch die offene Hintertür in den Raum am Eingang | Pling der Treppe (gebaut), kurzes Abblenden |
| Tür hinaus zu Fuß, Raus-Knopf | hinaus vor den runden Eingang | Ton des Aufwachens C5 E5 G5 (gebaut, `wake`) |
| Mond-Knopf | am Abend ins Blätterbett | gebaut wie in der Pyramide |
| Morgen-Ruf | Glitzi bringt Jonas am Morgen vor den frisch erwachten Eingang | gebaut (#255 K2), still abgeblendet |

### Wo der Plan offen war, nächstliegend gewählt

- **Der Haufen am Damm statt am Traktor-Anhänger:** Die Hub-Seite sagt „Stöcke vom Traktor-Anhänger zu den vier Lücken“. Der Halt des Traktors liegt je Seed etwa 30 Schritte vom Damm; viermal hin und her wäre ein langer Weg (Regel: keine langen Wege). Gewählt: ein Haufen Stöcke gleich am Ufer hinter einem Ende des Damms (ein Schritt bis zum Damm), und ein Bündel trägt die Stöcke für alle offenen Lücken. So ist es ein Gang über den Damm.
- **Die Aufgabe kommt mit dem Schalter des Biberbaus:** Sie ist die Bedingung der Tür (Hub-Seite, Frage 11). Ohne `BIBERBAU_LIVE` gibt es draußen nichts davon: kein Haufen, keine Lücken, kein Ton, kein Hinführen. Freigeschaltet wird beides zusammen (Schritt f).
- **„Tock“ teilt der Damm mit dem Specht:** Beides ist Holz; die Töne des Damms steigen je Lücke, der Specht klopft in einer Folge. Beide stehen in der Liste der Wald-Welt.
- **Keine Lichterkette auf dem Damm:** wie in Schritt d entschieden; abends sitzt nur die Biberfamilie dort, das bleibende Zeichen ist die kleine Kette über dem Eingang.
- **Die Lücken liegen im Damm, nicht davor:** Die Felder des Damms bleiben, wie sie sind (begehbar, gleiche Höhe); die Lücken sind nur Bild. So kann nichts den Weg abschneiden, und die Welt des Kindes bleibt Feld für Feld gleich.
