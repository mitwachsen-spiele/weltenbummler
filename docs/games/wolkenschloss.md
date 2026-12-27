# Wolkenschloss

Der Geheimort der Wolkenwelt, X5 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Das Wolkenschloss“ (Skizzen 6a und 6b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234), der Garten oben ([garten-oben.md](garten-oben.md), X1), die Eisgrotte ([eisgrotte.md](eisgrotte.md), X3) und die Glutküche ([glutkueche.md](glutkueche.md), X4).

**Status:** Schritt a gebaut (Pläne mit Prüfungen), nur Daten, hinter dem eigenen Schalter `WOLKENSCHLOSS_LIVE` (aus): Für Jonas ändert sich nichts. Es folgen b (Tür und Zone 1 mit erster Messung), c (Zonen 2 und 3), d (Zone 4 mit der Geschichte), e (Feinschliff mit zweiter Messung) und f (Spieltest, beim Vater).

## Aus der Hub-Seite

- Stufe 4, XL, über die Schulter. Der hellste Ort im Spiel: Morgenlicht, unten Dunst statt Abgrund, abends rosa-gold; Wolkenweiß, Himmelblau, Regenbogen in Pastell. Weiche Harfe, Töne steigen mit der Höhe.
- Hinein: Am Rand der Kuschelwolke, wenige Schritte vom Wolkenbett, wohnt ein dickes Aufzug-Wölkchen mit Gesicht. Schlafend schnarcht es ganz leise, wach lächelt es, goldener Rand dort, wo man draufsteigt. Es steigt sanft, dann Abblenden in Weiß-Rosa. Bedingung: Wolken-Leiste voll und einmal auf der Sternwolke gewesen.
- Vier Zonen, jede höher als die vorige: 1 Wolkenwege (das Wölkchen setzt ab (1), zwei goldene Hüpfkanten (2, 3), die Regenbogenbrücke zum Tor (4)), 2 Schlosshof (5), 3 Zwei Türme (Sternenzimmer im rosa Turm (6), Windharfe im lila Turm (7), hinauf über eine breite Wendeltreppe), 4 Glockensaal (8). Nebenräume B bis E, Bett A, Geheimweg F.
- Bett drinnen: Gleich hinter dem Tor liegt das Gästezimmer mit dem Himmelbett (A). Mond-Knopf, Aufwachen und Neustart dort. „So muss er nie über die Hüpfkanten zurück.“
- Die Geschichte: Das Schloss hat sein Wolkenlied vergessen. Die vier Töne sind leuchtende Federn: bei den Pusteln im Hof, im Sternenzimmer, in der Windharfe und auf dem Balkon. Jonas trägt jede Feder zu ihrer Glocke; mit allen vier spielt das Schloss das Wolkenlied, und ein Regenbogen geht hinunter zur Kuschelwolke, er bleibt als Andenken.
- Wesen: die Pusteln auf den Simsen, die Aufzug-Wölkchen mit Gesicht und das Federvögelchen, das von Feder zu Feder hüpft und ein Stück vor Jonas bleibt. Gesammelt wird keins.
- Springen für 3,5 Jahre: nur geradeaus, in Jonas' Blickrichtung, nur von einer goldenen Kante zu ihrem festen Ziel; ein Tippen, ein Bogen von etwa 0,7 s, „puff“, Landung. Die Kamera hebt sich sanft etwa ein Feld und zieht etwa ein Feld zurück, rollt nicht, dreht sich nicht. Jonas kann nie fallen: Der Wulst am Rand hält ihn, ohne Kante passiert nichts, jede Kante hat genau ein Ziel. Zurück mit dem Wendepfeil zur Kante auf der anderen Seite. Wer nicht springen mag, nimmt ein langsames Pendel-Wölkchen. Mit „weniger Bewegung“ wird aus dem Bogen ein kurzes Abblenden.

## Schritt a: Pläne mit Prüfungen

Daten im eigenen Paket des Orts `src/scripts/games/worlds/wolkenschloss/mitwachsen-wolkenschloss.ts` (wie `worlds/garten/`, `worlds/eisgrotte/` und `worlds/glutkueche/`), Tests in `mitwachsen-wolkenschloss.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts` und `mitwachsen-inside-zonen.ts` und das Werkzeug `src/scripts/games/test-inside-plans.ts`; dort ist neu und neutral der Sprung (unten, „Verallgemeinert“).

### Die vier Zonen

Lage im Platz des Wolkenschlosses an der Stelle weit weg (`FAR_SLOTS.wolkenschloss`, 120 × 100), mindestens 3 Felder dazwischen (`WOLKENSCHLOSS_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenräume |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Wolkenwege (`wolkenwege`) | 28 × 31 | [2, 2] | 258 | 0, 1 | 1 die breite Wolke, wo das Wölkchen absetzt, 2 vor der ersten Hüpfkante, 3 vor der zweiten, 4 die Regenbogenbrücke (4 breit, eine Stufe hinauf) | Kissengarten `G` (B), über einen festen Steg |
| 2 Schlosshof (`schlosshof`) | 40 × 36 | [33, 2] | 627 | 0, 1 | 5 der weite Hof, rund und nach oben spitz wie ein Dach | Gästezimmer (A, Bett `B`), Kissenkammer `C` (C) |
| 3 Zwei Türme (`tuerme`) | 33 × 23 | [2, 41] | 270 | 0, 1 | 6 der hohe rosa Turm mit dem Sternenzimmer, der Wandelgang (6 lang, 2 breit, in der Mitte eine Stufe hinauf), 7 der kleinere lila Turm mit der Windharfe | Sternbild-Kammer `D` (D) |
| 4 Glockensaal (`glockensaal`) | 54 × 33 | [38, 41] | 882 | 0, 1 | 8 der Saal mit den vier Glocken, nach oben spitz wie ein Glockenturm | Balkon `E` (E) |

Zusammen **2 037 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite für das Wolkenschloss: 2 000 bis 2 600, „dazu viel Himmel“).

Zeichen, begehbar: `.` Boden, `T` die Stelle, an der das Aufzug-Wölkchen Jonas absetzt (Innenseite der Tür), `U` das Tor am Ende der Regenbogenbrücke, `V` die Wendeltreppe hinauf zu den Türmen, `W` die Treppe hinauf in den Glockensaal (Übergänge mit kurzem Abblenden), `1` bis `8` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), die Funde `G`, `C`, `D`, `E` (die Buchstaben der Skizze, nur der Kissengarten heißt `G`, weil `B` das Bett ist), `k` eine goldene Hüpfkante (`KANTE`), `P` ein Halt eines Pendel-Wölkchens (`PENDEL_HALT`), `f` eine Feder (`FEDER`), `g` ein Kissen unter einer Glocke (`KISSEN`), `m` die Mitte des Sternenzimmers (`STERNMITTE`), `B` das Himmelbett (fest gebaut wie in der Pyramide). Nicht begehbar: `#` Wand (in den Wolkenwegen der weiche Wulst am Rand, im Schloss Mauer), `~` offener Himmel (`HIMMEL`, rings um die Wolkenwege und in den Lücken), `H` die Windharfe in der Wand (`HARFE`), `p` ein Sims mit einer Pustel (`SIMS`), `Q` die Kuschelwand und `q` drüben im Hof der Halt des kleinen Aufzug-Wölkchens (`KUSCHEL`).

Weitere Daten für die späteren Schritte: `HUEPFKANTEN` und `PENDEL` (je Lücke Kante, Ziel und Richtung, Typ `Sprung`), `FEDERN` (wie viele Federn in welcher Zone liegen) und `WESEN` (die Pusteln auf den Simsen, die Aufzug-Wölkchen an der Tür und am Geheimweg, das Federvögelchen bei den Federn).

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Tür oder Treppe zurück) erreichbar, in den Wolkenwegen über die Hüpfkanten und ebenso nur über die Pendel-Wölkchen (`stepsBack` mit `links`) |
| Größe | zusammen 2 000 bis 3 000 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), jede Zone mindestens 250, die gemessenen Zahlen je Zone stehen im Test |
| Gänge 2 breit | jedes begehbare Feld liegt in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`); das Bett zählt dabei als fest |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (`PLAN_LIMITS.wayBack`), ein Sprung oder eine Fahrt mit dem Pendel-Wölkchen zählt wie ein Schritt. Gemessen: 24, 30, 30, 30 (in den Wolkenwegen nur über die Pendel-Wölkchen 29). Darum sind Hof und Glockensaal nach oben spitz und die Türme nicht größer |
| Rampen | Höhen bis 1, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), jede Rampe eine einzelne Stufe zwischen zwei ebenen Stücken (`rampProblems`); jedes begehbare Feld und das Bett haben in `levels` ihre Ziffer, unter dem Bett die Höhe des Bodens ringsum |
| Jede Zone höher | auf dem Hauptweg jeder Zone geht es nur hinauf, genau eine Stufe: die Regenbogenbrücke, vom Tor in den Hof, im Wandelgang, von der Treppe in den Saal |
| Keine Spitzkehre | der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher (`turnsBack`) |
| Gänge und Räume | die Regenbogenbrücke (4) 4 breit; der Wandelgang zwischen den Türmen ein Stück am Stück, mindestens 6 lang und 2 breit (Skizze 6b); die Räume 1, 5, 6, 7, 8 mindestens 6 breit |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Tür, Übergänge, Bett, Hüpfkanten, Pendel-Halte, Kissen) höchstens 6 Felder tief und mit ihrem Fund am Ende; jeder Fund in einer Sackgasse; der Kissengarten an den Wolkenwegen zu Fuß über den Steg, ohne Sprung |
| Höchstens eine Abzweigung je Raum | `branchesPerRoom` für die Räume 1 bis 8: der Kissengarten an der 3, die Kissenkammer am Hof, die Sternbild-Kammer am rosa Turm, der Balkon am Saal |
| Übergänge | Paare `U` Wolkenwege–Hof, `V` Hof–Türme, `W` Türme–Glockensaal, je 2 breit mit Absatz (`stairProblems`) |
| Hauptweg 1 bis 8 | jeder Raum genau einmal: 1–4 in den Wolkenwegen, 5 im Hof, 6–7 in den Türmen, 8 im Glockensaal, in jeder Zone weiter weg vom Übergang zurück |
| Das nächste Ziel vorn | vom Absatz jedes Eingangs sieht man gerade zum Übergang tiefer hinein, in den Wolkenwegen über die Lücken hinweg zum Tor (Himmel verdeckt nichts), im Glockensaal zu jedem der vier Kissen (`inSight`) |
| Hüpfkanten | genau zwei, beide auf dem Hauptweg (der kürzeste Weg von der Tür zum Tor springt genau zweimal, zu Fuß kommt niemand über eine Lücke); jede 2 Felder Gold, geradeaus in eine der vier Richtungen über genau 2 Felder Himmel zu ihrem Ziel, das selbst die Kante zurück ist; davor und dahinter Boden in derselben Richtung (Anlauf und Weg zurück), quer zur Richtung kein Himmel; jedes Feld `k` gehört zu genau einem Sprung. Die Merkfelder 2 und 3 liegen gleich vor ihrer Kante |
| Pendel-Wölkchen | je Hüpfkante eins gleich daneben, über dieselbe Lücke, mit denselben Regeln für seine Halte `P` |
| Wulst | nur Hüpfkanten und Pendel-Halte grenzen an den Himmel; jedes andere Feld hat ringsum Wulst oder Boden, so kann niemand fallen. Himmel gibt es nur in den Wolkenwegen |
| Bett | genau ein Himmelbett, im Gästezimmer des Hofs; `buildInside` mit `bed: 'drinnen'` baut alle vier Zonen in den Platz weit weg (nur Felder des Platzes, ganz, das Bett darin), mit `bed: 'draussen'` wäre es ein Fehler. Ringsum ums Bett Boden, höchstens 5 Schritte hinter dem Tor (gemessen 5), der Hauptweg führt nie durch den Ring ums Bett, und das Bett liegt hinter den Hüpfkanten |
| Tür und Raus | die Tür nur in den Wolkenwegen, 2 Felder nebeneinander am Rand, dahinter fest (dort wartet das Aufzug-Wölkchen), davor die breite Wolke (1) höchstens 8 Schritte weit; jede Zone hängt über ihren Übergang zurück an der Tür (`wayBack`), der Weg drinnen kennt Tür und alle Übergänge in beide Richtungen |
| Geheimweg | genau einer: die Kuschelwand `Q` in der geraden Westwand des Glockensaals, 2 Felder, davor je ein Feld Boden, dahinter nichts Begehbares, höchstens 30 Schritte von der Ankunft. Drüben steht Jonas in der Torhalle des Hofs auf Boden vor dem Halt des kleinen Aufzug-Wölkchens `q`, den Blick nach Norden in den Hof, höchstens 15 Schritte zum Tor und zum Bett. Er spart den Weg zurück durch die Türme (Test: über 60 Schritte, gemessen 73). Gleich neben der Reihe davor ein Feld Boden für den Wegweiser mit dem Bett (#255 K3) |
| Glocken | vier Kissen 2 × 2 frei im Saal, ringsum Boden, jedes von der Treppe aus zu sehen |
| Federn | vier, so viele wie Glocken: eine bei den Pusteln im Hof, eine im Sternenzimmer (höchstens 4 Schritte von seiner Mitte), eine in der Windharfe (höchstens 3 Schritte vom Boden vor der Harfe), eine auf dem Balkon (in seiner Sackgasse) |
| Sternenzimmer, Windharfe, Simse | die Mitte des Sternenzimmers 2 × 2 mitten im rosa Turm, auf dem Hauptweg; die Windharfe 2 Felder in der Wand des lila Turms (`inWallProblems`); fünf Simse in der Wand des Hofs, jeder mit Boden davor |
| Wesen | drei (`WESEN`: die Pusteln, die Aufzug-Wölkchen, das Federvögelchen), jedes mit seinen Plätzen im Plan |

### Verallgemeinert

Der Sprung ist neu. Statt eigener Wegsuche für die Wolkenwege rechnet das neutrale Werkzeug `test-inside-plans.ts` jetzt wahlweise mit Sprüngen: `PlanSetup.links` nennt je Zone Paare von Feldern [Kante, Ziel], die in beide Richtungen wie ein Schritt zählen. Damit rechnen `stepsVia` (neu, der Rückweg `stepsBack`) und `shortestWay` (der Hauptweg). Ohne `links` ist `stepsVia` genau `stepsFrom`, und `shortestWay` nimmt dieselben Nachbarn in derselben Reihe: Garten oben, Eisgrotte und Glutküche rechnen unverändert. Der Typ `Sprung` (Kante, Ziel, Richtung in Lagen des Texts wie `GeheimPlan`) liegt bis zum Bau des Sprungs (Schritt b) im Paket; braucht ihn ein zweiter Ort, kommt er ins Neutrale.

### Wo der Plan offen war, nächstliegend gewählt

- **Das Bett im Hof, nicht in Zone 1:** Das Issue sagt „Bettkammer gleich hinter der Tür“, die Hub-Seite genauer „Gleich hinter dem Tor liegt das Gästezimmer mit dem Himmelbett (A). … So muss er nie über die Hüpfkanten zurück“, und Skizze 6b zeichnet A im Schlosshof. Das Bett liegt darum im Gästezimmer gleich hinter dem Tor `U`, höchstens 5 Schritte, nicht neben dem Wölkchen in den Wolkenwegen. Raus geht trotzdem mit einem Tippen von überall.
- **Acht Räume am Hauptweg:** Die Hub-Seite nennt für das Wolkenschloss acht (1 bis 8), nicht neun wie die anderen Orte; die Merkfelder 2 und 3 sind die Plätze vor den Hüpfkanten.
- **Pendel-Wölkchen schon im Plan:** Die Hub-Seite verlangt sie („Wer nicht springen mag“). Sie brauchen ihren eigenen Platz an der Lücke, darum stehen ihre Halte schon jetzt im Plan, links neben der Hüpfkante, getrennt durch ein Stück Wulst. Gebaut werden sie mit Schritt b.
- **Lücken 2 Felder:** Ein Sprung von etwa 0,7 s über 3 Felder (Kante, zwei Felder Himmel, Ziel) ist ruhig und gut zu sehen; beide Lücken gleich, damit kein Sprung schwerer ist.
- **Hof und Saal spitz nach oben:** Höchstens 30 Schritte zum Übergang zurück und trotzdem über 2 000 Felder geht nur, wenn die großen Räume gleich hinter ihrem Eingang breit sind und nach hinten schmaler werden. Im Hof sieht das aus wie ein Dach, im Saal wie ein Glockenturm.
- **Türme ungleich:** Rosa Turm, Wandelgang und lila Turm liegen in einer Reihe, damit man von der Wendeltreppe geradeaus zur Treppe in den Saal sieht. Mit einem echten Wandelgang (6 lang, 2 breit, wie Skizze 6b) bleibt für zwei Türme in 30 Schritten wenig Platz: Der rosa Turm liegt nah an der Wendeltreppe und darf darum hoch und groß sein (13 × 18), der lila Turm am fernen Ende ist kleiner (9 × 8). So bleibt die Zone über 250 Felder.
- **Kuschelwand im Westen, Balkon im Osten:** Skizze 6b zeichnet beide an derselben Seite; der Balkon gehört an die Seite, wo der Saal breit genug ist, damit er höchstens 30 Schritte von der Treppe liegt.
- **Drei Wesen:** Die Hub-Seite nennt drei (Pusteln, Aufzug-Wölkchen, Federvögelchen); das Issue erlaubt 2 bis 4.
