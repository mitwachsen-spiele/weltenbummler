# Die Wald-Welt „Der Baumwald“: Plan

Im Repo seit Aufgabe 0 (Tracking #147). **Status: in Arbeit, hinter dem Schalter `WALD_LIVE` (aus).** Die sechste Welt, vor der Wasserwelt, Wunsch meines Sohnes (er sagt „Baum-Wald“). Entwurf mit Skizzen im Hub-Artefakt, Seite „Wald-Welt öffnen: Specht, Riesenbaum und Eichelgondel“ (`waldwelt.html`). Am 11.12.2026 entschieden: Alle Fragen des Entwurfs gelten nach seiner Empfehlung. Wo der Entwurf von den Entscheidungen unten abweicht, gelten die Entscheidungen. Im Code heißt die Gegend `wald`, die Tor-Geschichte „Wald“ (`NAMES.wald`) bleibt wörtlich, in den neuen Texten heißt die Welt „Der Baumwald“, in Vorlesetexten „Wald“, „Riesenbaum“, „Specht“ und „Eichel-Gondel“.

## Kurz gesagt

*Rund um den Riesenbaum.* Hat das Kind jede Lava-Art getroffen und schläft in irgendeinem Bett, segelt nachts ein goldenes Eichenblatt auf die Bettdecke (stumm). Am Morgen steht neben dem Bett, in dem es aufwacht, der kleine grüne **Traktor mit Anhänger**, in jeder Welt, wie der Glutballon. Der alte Specht sitzt auf dem Kabinendach und klopft einmal „tock-tock-tock“, Glitzi setzt sich vorn auf die Bordwand, das Kind steigt in den Anhänger. Der Traktor fährt durch Gang und Tor hinaus (`wayOut`) und über den Weltpfad bis auf die Baumscheibe vor dem Spechtbaum, ohne Umsteigen. Der Specht klopft das Tor dreimal auf (die gebaute Klopf-Animation `KNOCK`), die drei Rindenbahnen gleiten in den Stamm, einmal singt ein Vogel, und der Traktor tuckert hinein bis zum Waldbett im hohlen Baumfuß.

Dahinter: ein runder Waldkessel mit dem Riesenbaum (goldene Krone, Wurzelbogen, Spechtlöcher) in der Mitte, Ringweg, Tannendickicht als Rand, Bach mit Rindenschiffchen und Biberteich im Osten, acht Tierarten, die **Eichelgondel** als Rundfahrt über die Wipfel und um die Riesenkrone, der Traktor als Pendel zwischen Lichtung und Waldbett. Alles ist ab dem ersten Besuch offen.

## Entscheidungen (11.12.2026, alle nach Empfehlung)

- **Reihenfolge (0):** Erst der Wald, dann die Wasserwelt. Der Otter rückt eins nach hinten; er kommt, wenn die Wald-Leiste voll ist (den Otter gibt es nur in der Doku).
- **Boot (1):** Kein Boot zum Mitfahren. Ein kurzer Bach mit **Rindenschiffchen**, die ohne Kind schwimmen; das Kind läuft nebenher. Das Boot bleibt der Wasserwelt.
- **Rundfahrt (2):** Eichelgondel, niedrig über den Wipfeln und um die Riesenkrone herum, als Schleife wie der Ballon auf fester Runde (Seil nur als Bild, keine Hängebrücken), drei Runden mit Zahlensteinen.
- **Weg zum Tor (3):** Der Traktor steht morgens am Bett, in jeder Welt, und fährt ohne Umsteigen bis auf die Baumscheibe. **Sonderfall Wolkenbett (3 b):** Über die Regenbogentreppe kommen keine Räder; Glitzi fliegt das Kind kurz zum Fuß der Treppe auf der Lichtung, dort wartet der Traktor.
- **Auslöser (4):** Jede Lava-Art getroffen (die Lavaschwimmer zählen auch vom Topfboot aus, `Vehicle.pass`), dann Schlaf in irgendeinem Bett. Zur Bettzeit kommt der Specht schlafend und klopft erst am nächsten Spieltag.
- **Tiere (5):** acht Arten zu je vier: Rehkitz, Specht (vier junge), Frischling, Biber, Eichelhäher, **Waldkauz-Küken** (braun, erlaubt trotz Schneeeule), Waschbär, Zapfling (Wesen aus dem Stoff der Welt). Der **alte Specht** ist Bote und zählt nie in der Leiste (wie Tok); er bekommt keinen Namen.
- **Rot (6):** Die kleine rote Kappe des Spechts bleibt die einzige rote Ausnahme. Kein Herbstrot in der Riesenkrone, kein Feuer; Beerenbüsche wie überall.
- **Name (7):** „Der Baumwald“.
- **Größe (8):** 3 400 bis 4 000 begehbare Felder, gemessen mit den Bäumen; kein Feld weiter als 80 Schritte vom Bett (sonst `ry 36`).
- **Lichtung (9):** Der Wald reicht nicht weiter in die Lichtung als heute (Herbstbäume und wehende Blätter Richtung Tor).
- **Traktor selbst fahren (10):** erst später, ab 5 Jahren; jetzt fährt er allein.
- **Glitzis Platz auf dem Traktor (11):** vorn auf der Bordwand des Anhängers, neben dem Kind.

### Feste Regeln für jede Aufgabe

- **Alles ab dem ersten Besuch:** keine gestuften Freigaben; Tiere, Orte, Gondel und Traktor sind sofort nutzbar.
- **Glitzi bleibt fester Begleiter:** Er führt zu allem Neuen (`Sight.by`, `torSight`) und hat in jedem Fahrzeug einen sichtbaren Platz: auf dem Traktor vorn auf der Bordwand, in der Eichelgondel oben auf dem Eichelhut (`perch`), wie auf dem Deckelknauf des Topfboots.
- **Fahrten geschmeidig:** Tempo wie Zug und Schlitten (`pace 0,8`), gemeinsame Glättung (`roundPath`, `RideRoute.ease`, `glide-clock`), keine feste Fahrtdauer (`ticks` fängt nur Ausreißer); je Fahrzeug ein Test, der Bilder abtastet (Glätte).
- **Ruhiger Klang:** wenige sanfte Töne aus der Pentatonik, nichts wiederholt sich im Takt; die vollständige Liste steht im Entwurf (Abschnitt H) und wird mit jeder Aufgabe, die einen Ton bringt, hier fortgeschrieben. „Tock“ gehört nur dem Specht.
- **Keine langen Wege bei Ereignissen:** Das Fahrzeug steht am Bett, niemand läuft über mehrere Welten.
- **Jeder Platz antwortet**, nichts tut weh oder jagt. **Kein Rot und kein Feuer** außer der Spechtkappe.
- **Eigene Grafik** im Stil der Blöcke 8 × 8, feine Modelle für Bäume, Tiere und Fahrzeuge, in 2D und 3D.
- **Spielstände dürfen verloren gehen** (keine Migration); die Figur wacht immer in einem Bett auf.

### Regel für die Freigabe

Alles entsteht hinter `WALD_LIVE` (aus bis Aufgabe 11) und `?entwickler=wald`; mit Aufgabe 12 geht der Schalter an. Das Tor im Spechtbaum geht für das Kind erst auf, wenn die Welt spielbar ist. Solange der Schalter aus ist, ändert sich an der Welt des Kindes nichts (Abdruck-Test `mitwachsen-wald-live.test.ts`). Jede Aufgabe kommt als eigene Änderungsanfrage mit „Teil von #147“ auf einem Zweig `feat/147-wald-<n>`; Gate ist die Pipeline auf GitHub (Entscheidung des Vaters vom 05.12.2026, bestätigt am 11.12.2026), lokal nur die schnellen Prüfungen.

## Aufgaben

| Nr. | Aufgabe | Inhalt | Prüfung |
| --- | --- | --- | --- |
| 0 | Schalter, Messung, Budget | `WALD_LIVE` (aus) in `LIVE_IDS`, `liveOn`/`tryLive`, `?entwickler=wald`, `OPENING.wald`; Verschiebung durch `wald` vor `hoehle` über 900 Seeds gemessen; Planzahlen (gebaut, unten) | Abdruck-Test, Messbericht mit Satz zur Welt des Kindes |
| 1 | Gegend, Grundriss und Bäume | `REGIONS.wald` (Kessel, `room`), Riesenbaum-Hügel, Ringweg, Bach mit Trittsteinen und Damm, Teich, Zuhause in `mitwachsen-homes.ts` (Bett ebenerdig im Baumfuß), Baumgruppen als Hüllen aus `TREE_HULL` | 900 Seeds mit Bäumen: begehbar 3 400–4 000, weitester Weg ≤ 80, Bett ≤ 20 hinter dem Gang, Umweg ≤ 1,5 × Luftlinie, Bach berührt weder Rand noch Mitte, Stufen ≤ 1; Wege zu Wolken- und Lava-Bett (unten, „Offen für Aufgabe 1“) |
| 2 | Rand | Tannendickicht aus instanzierten Quadern, flache Dachplatte, Nebel, Rand-Ton in `mitwachsen-edge.ts` | Rand, Boden und Weg in 2D deutlich verschieden, nichts Fremdes sichtbar |
| 3 | Feine Bäume und Leistung | Riesenbaum als feines Modell mit Hülle, höchstens etwa 110 feine Bäume, Instanzen, Kronen über Figur, Tieren und Gondel durchsichtig | Bildrate in 2D und 3D, Hüllen-Test, Figur und Tier unter jeder Krone sichtbar |
| 4 | Tiere | `src/data/games/mitwachsen-wald.ts`, 8 Arten zu je 4, Lieblingsorte, Töne, Modelle unter `worlds/wald/`; der Eichelhäher füllt den Futtertrog | Dopplung gegen alle Arten-Listen, ein Ton je Treffen (Pentatonik) |
| 5 | Orte | Wurzelbogen, Rindenschiffchen, Laubhaufen, Klanghölzer, Zahlenpfad 1–5, Beerenhecken, Biberteich; `SIGHT_OF`/`PACK_TYPES` | kein stummer Platz |
| 6 | Eichelgondel | `RideId` `'krone'`, Schleife mit Flughöhe (`flightTop` + 2), `slow` an drei Höhepunkten, `perch` für Glitzi, Zahlensteine, Station am Boden | `scripts/measure-ride.ts` (110–140 Felder, mindestens so schnell wie zu Fuß), Glätte, an jedem Höhepunkt in 2D und 3D sichtbar |
| 7 | Traktor | `RideId` `'traktor'`: Pendel Lichtungshalt ↔ Waldbett, Portalstein mit Strohballen, `RIDE_PRELOAD`, Glitzi auf der Bordwand, Specht auf dem Dach, Beerenkorb zum Futtertrog | Glätte wie Zug und Schlitten, keine feste Dauer, Platz im Kreis der Portale gemessen |
| 8 | Wetter, Abend, Gute Nacht | `kindOf` für `wald` (Sonnenflecken, Blätterwind, Herbstregen), goldenes Abendlicht, Gute Nacht am Waldbett („hu-hu“ des Kauzes) | 10 Minuten Stillstand |
| 9 | Öffnung | `OPENING.wald`, `waldWanted`/`spechtWanted`, Nachtblatt, Traktor am Bett (`seatAt`) über `wayOut`, Sonderfall Wolkenbett, „Noch nicht“ an der Baumscheibe (`lacks`), `opens: {key: 'specht', after: 'lava'}`, Ritual mit `KNOCK` bei 3,5 s, `torSight` | aus jedem Bett, Bettzeit (Specht schläft), offene Tore fragen nicht nach Wald-Arten |
| 10 | Texte | Geschichte `wald-offen`, Melodie, alter Klangstein-Text unverändert | Text-Test |
| 11 | Doku | dieser Plan, Spec, `docs/todo.md`, `lavawelt.md` (Otter nach dem Wald), Hub-Einträge „reisewege“ und „rundfahrten“ | – |
| 12 | Freischalten | `WALD_LIVE = true`; Abdrücke bewusst neu, Bahn-Tests erneut | alle Gates, Spieltest |

**Streichliste, wenn das Budget knapp wird:** zuerst der Zahlenpfad (die Lava-Welt hat schon einen), dann der Blätterwind, dann die Klanghölzer. Tiere, Gondel, Traktor und Bach bleiben.

## Aufgabe 0: Schalter, Messung, Budget (#147, 11.12.2026)

### Schalter

- `src/data/games/mitwachsen-live.ts`: `LIVE_IDS` = `wolken`, `lava`, `wald`; `WALD_LIVE` ist aus. `liveOn('wald')` und `tryLive('wald')` wie bei den anderen Welten; `Region.live` nimmt `'wald'`, `roomOf` fragt `liveOn(r.live)`. Eine Gegend `wald` gibt es noch nicht (Aufgabe 1); eine Gegend hinter `WALD_LIVE` hätte ohne Schalter keinen Platz (Test mit Platzhalter).
- Entwickler-Schalter: `?entwickler=wald` schaltet `WALD_LIVE` nur für diese Seite an (`livesIn` in `mitwachsen-dev.ts`) und speichert nichts, auch ohne Paket. Bis Aufgabe 1 ändert das nichts an der Welt (Test).
- Das Tor im Spechtbaum bleibt `opens: 'never'`, auch mit Schalter, bis Aufgabe 9 den alten Specht als Schlüssel bringt (dann ein Getter hinter `liveOn('wald')`, `after: 'lava'`).

### Auslöser (nur die Liste)

- `OPENING` in `mitwachsen-guide.ts` bekommt `wald: ['wald']`: Für den alten Specht zählen Wolken- und Lava-Arten mit, nur die Wald-Welt nicht. Glitzi (`['wolken', 'lava', 'wald']`) und Pünktchen (`['lava', 'wald']`) fragen nie nach Wald-Arten, auch wenn ihre Arten ab Aufgabe 1 in `REGIONS` stehen. `waldWanted`/`spechtWanted` kommen mit Aufgabe 9.

### Gemessen: was eine Gegend `wald` vor `hoehle` verschiebt

Gemessen über die Seeds 1 bis 900 (Messung, nicht im Repo: je Seed die ganze Welt des Kindes mit Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken- und Lava-Welt, einmal wie heute und einmal mit einer Gegend `wald` vor `hoehle`, Platz `room` 38 × 40 mit Abstand 2 wie im Entwurf; verglichen wurden die Betten, die Gleisfelder rund um Höhlentor und Grotte und die Felder der Lichtung):

| Was | rückt | Anmerkung |
| --- | --- | --- |
| Grotte (Höhlenbett) | 145 von 900 Seeds (16,1 %) | im Median um 44 Felder, am weitesten in Seed 861 (256), 339 (242) und 94 (191); zum Vergleich: die Lava-Welt verschob 141, die Wolkenwelt 119 |
| Weg vom Gang zum Höhlenbett | in allen 145 länger | im Median 21 Schritte mehr (37 → 65); über 80 Schritte in 24 statt 8 dieser Seeds, am längsten Seed 339 (34 → 242), 861 (113 → 179), 94 (103 → 182), 571 (89 → 178) |
| Gleis der Höhlenbahn (Ausbau 2) | 142 von 900 Seeds | nur dort, wo die Grotte rückt (in 365, 394 und 695 rückt sie, das Gleis bleibt); im Median 21,5 Gleisfelder mehr, höchstens 204 |
| Felder der Lichtung (± 70 um die Mitte) | 96 von 900 Seeds | 90 durch das Gleis zum Höhlentor oder den Rand der gerückten Grotte; in 6 (424, 566, 677, 812, 821, 829) steht am Ende des Gangs hinter dem Tor im Spechtbaum eine Klippe statt der Landschaft, wie hinter jedem Tor, dessen Welt Platz, aber noch kein Paket hat (das liegt in jedem Seed so, nur meist weiter draußen; das Tor ist zu) |
| Wolkenwelt (Wolkenbett) | 9 von 900 Seeds (16, 82, 123, 176, 333, 510, 533, 741, 829) | Welten, die neben ihren Gang rücken (`aside`), halten Abstand zu allem, was nach ihnen in `REGIONS` kommt; der Weg vom Gang zum Wolkenbett wird dort 104 bis 187 Schritte lang (vorher 34 bis 69) |
| Lava-Welt (Kachelofen-Bett) | 8 von 900 Seeds (140, 155, 341, 588, 590, 666, 761, 877) | ebenso `aside`; der Weg vom Gang zum Bett wird 37 bis 169 Schritte lang (vorher 19 bis 64) |
| Eis-Welt, Lichtungsbett | 0 | |

Varianten: Mit `aside: 5` für den Wald selbst rückt die Grotte in 158 Seeds (Wolken und Lava wie oben), mit `ry 36` (Ausweg aus dem Entwurf) in 144, die Lava-Welt in 7 statt 8. Die Größe des Waldes ändert an der Verschiebung also wenig.

**Die Welt des Kindes:** Eine typische bestehende Welt ist nicht betroffen: In gut vier von fünf Welten (739 von 900 Seeds, auch in den Seeds 1 und 42 der Tests) bleiben Betten, Grotte, Gleis und Lichtung, wie sie sind, nur hinter dem geschlossenen Tor im Spechtbaum steht dann eine Klippe; in jeder sechsten Welt rücken Grotte und Gleis, in 17 von 900 die Wolken- oder die Lava-Welt. Ob Jonas' Welt dazugehört, zeigt ihr Welt-Code im Menü (7 Zeichen, der Seed in Basis 36): Mit ihm lässt sich das vor dem Spieltest genau prüfen.

Die Verschiebung kommt erst mit Aufgabe 1 (Gegend in `REGIONS`) und wirkt für das Kind erst mit dem Freischalten (Aufgabe 12; hinter `WALD_LIVE` fehlt der Platz in der Hüllenrechnung). Dann laufen die Tests der Bahn, der Wege und des Hau-rucks erneut, und die Abdrücke von `mitwachsen-wolken-live.test.ts`, `mitwachsen-lava-live.test.ts` und `mitwachsen-wald-live.test.ts` werden bewusst neu gesetzt. Spielstände dürfen verloren gehen; die Figur wacht immer in einem Bett auf.

**Offen für Aufgabe 1:** Die langen Wege in den 17 Seeds, in denen Wolken- oder Lava-Welt neben ihren Gang rücken (bis 187 Schritte vom Gang zum Bett), widersprechen „kein Feld weiter als 80 Schritte“ und „keine langen Wege“. Aufgabe 1 misst sie mit der echten Gegend erneut und hält sie kurz, etwa indem der Wald selbst neben seinen Gang rückt (`aside`) statt der früheren Welten oder sie ihn nur gerade hinter seinem Gang meiden. Ebenso die Grotte (über 80 Schritte in 24 statt 8 Seeds), wie schon bei der Lava-Welt (Seeds 186, 657, 418).

### Planzahlen (Budget)

Gemessen von der Pipeline auf `main` (a804d22, Job „Build und fertige Seite prüfen“ vom 11.12.2026; KB wie in der Ausgabe der Gates):

| Grenze | gemessen | Grenze | Luft |
| --- | --- | --- | --- |
| Kern (Spielseite, 3D erst bei Bedarf) | 228,9 KB | 249,9 KB | 8,4 % |
| Welt-Paket Lava (zum Vergleich, eine ganze Welt) | 134,3 KB | 134,8 KB | 0,4 % |
| Welt-Paket Fahrzeuge | 12,3 KB | 12,8 KB | 3,9 % |
| Vorab gespeichert ohne Three.js (`PRECACHE_BUDGET`) | 1 054,3 KiB | 1 099,2 KiB | 4,1 % |

Geplant, jeweils erst in der Aufgabe, die es braucht (Regel „Grenzen mit Luft statt Tretmühle“: angehoben wird erst unter 3 % Luft, dann auf gemessen + 10 %, mit dem Grund in der Commit-Nachricht):

- **Welt-Paket Wald** (`welt-wald` samt `welt-wald-3d`): neue Zeile in `scripts/verify-bundles.ts` mit Aufgabe 1, Startgrenze gemessen + 10 %. Erwartet 100–130 KB für die ganze Welt (Lava heute 134,3 KB); Bäume aus `mitwachsen-tree-look.ts` und `mitwachsen-gate-flora.ts` wiederverwenden, keine eigenen Texturen, sonst die Streichliste.
- **Vorab gespeichert:** Das Paket bringt etwa 100–120 KiB eigene Dateien (Lava heute 124,2 KiB samt 3D), am Ende also etwa 1 155–1 175 KiB. Das reißt die Grenze von 1 099,2 KiB sicher: anheben, sobald unter 3 % Luft bleiben (ab etwa 1 066 KiB, voraussichtlich mit Aufgabe 1 oder 2), auf gemessen + 10 %; am Ende erwartet um 1 270–1 300 KiB, in mehreren Schritten.
- **Kern:** dazu kommen `wald` in `REGIONS`/`HOMES`/`LOADERS`/`PackId`, Rand-Antwort, Licht, Auslöser, „Noch nicht“ und die Fahrarten von Traktor und Gondel, geschätzt 3–5 KB über die Aufgaben 1, 6, 7 und 9; bei 8,4 % Luft voraussichtlich ohne Anhebung.
- **Fahrzeuge:** Traktor (Pendel wie Zug, Schlitten, Ballon) und Eichelgondel (Schleife wie der Ballon auf fester Runde) brauchen in der Engine voraussichtlich nichts Neues; mit 3,9 % Luft kann eine kleine Erweiterung die Grenze der Fahrzeuge reißen, das misst Aufgabe 6.

Keine Grenze ändert sich in Aufgabe 0: Der Schalter und die Liste kosten im Kern nur wenige Bytes, das Paket kommt erst mit Aufgabe 1.

### Tests

`mitwachsen-wald-live.test.ts` (Schalter, Tor bleibt zu, Platzhalter-Gegend ohne Platz, `OPENING`, Abdrücke ohne Schalter: Seeds 1, 42, 48, 123 mit Eis-Welt und Grotte, 7 ohne Pakete, 1 mit Lava-Welt, dazu die ganze Welt des Kindes mit ganz gebautem Gleis in den Seeds 7 und 339 (Grotte und Gleis rücken mit dem Wald), 16 (Wolkenwelt rückt) und 588 (Lava-Welt rückt); der Blick hinein ändert bis Aufgabe 1 nichts), `mitwachsen-dev.test.ts` (`?entwickler=wald`), `mitwachsen-lava-live.test.ts` (`LIVE_IDS`).
