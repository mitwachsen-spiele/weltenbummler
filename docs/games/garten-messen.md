# Garten oben: Ansehen und Messen auf Jonas' Tablet

Anleitung für den Vater (#255 X1e, vor dem Spieltest f). Wie bei der Pyramide ([pyramide-messen.md](pyramide-messen.md)): Im Container zeichnet nur Software-WebGL, die Zahlen von dort sagen über das Tablet wenig. Die echte Bildrate kommt vom Tablet.

**Wichtig:** Mit den Entwickler-Schaltern in der Adresse speichert das Spiel nichts. Jonas' Welt bleibt, wie sie ist, und der Garten bleibt für ihn aus (`GARTEN_LIVE`). Danach das Spiel einmal **ohne** Schalter neu öffnen. Das Freischalten wartet auf dich.

Dauer: etwa 20 Minuten, davon 10 bis 15 Minuten Spielen.

## 1. Öffnen

`https://weltenbummler.mitwachsen-spiele.de/?entwickler=hoehle&innen=1&wegweiser=1&messen=1`

Jonas wacht im Höhlenbett auf. Links hinter dem Bett steht die Wurzeltreppe mit der Moosranke, der weiße Stern zeigt: Die Tür ist wach. Toks Seil hängt hell über den Wurzelarm der Ranke herab und liegt vorn rechts vor der Treppe aufgerollt am Boden. Hineinlaufen, und es geht hinauf. Ohne `&messen=1` fehlt nur die Leiste zum Messen; ohne `&wegweiser=1` fehlt der Wegweiser am Korb.

## 2. Spielen lassen und messen

Unten links steht eine kleine dunkle Leiste mit „Messen (15 s)“ und „Ergebnis kopieren“. Je Stelle einmal **„Messen (15 s)“** tippen, während Jonas läuft und dreht:

| Zone | Stelle | Woran du sie erkennst |
| --- | --- | --- |
| 1 Wurzeltunnel | Halle, gleich hinter der Tür | dunkel, Leuchtkristalle an den Wänden |
| 1 Wurzeltunnel | Tunnel bergauf | schmal, drei Stufen hinauf |
| 1 Wurzeltunnel | Tropfquelle | links der Halle, zwei kleine Tropfis |
| 2 Moosstufen | mittlere Stufe | Mint-Moos, niedrige Mauern, Knospis auf Erdhügeln |
| 3 Kristall-Glashaus | Saal | Rauten im Boden, drei Lichtfänger |
| 4 Garten im Lichtschacht | unter dem Schacht | ganz hell, Himmel über den Wänden, die Sonnenblume |

Die Leiste schreibt in 3D zu jeder Messung auch die **Zeichenaufrufe** je Bild dazu (wie viele Stücke das Tablet je Bild zeichnet); sie helfen uns, falls es ruckelt.

Ruckelt es: im Menü der Eltern (Zahnrad) **„Feine Wände drinnen: aus“** und an derselben Stelle noch einmal messen. Dann **„Ergebnis kopieren“** und den Text an #255 schicken (klappt das Kopieren nicht, ein Bildschirmfoto der Leiste).

## 3. Worauf du achtest

- **Hinein und hinaus:** Findet Jonas die Wurzeltreppe am Bett? Findet er den goldenen Raus-Knopf, wenn er hinaus will? Der Mond-Knopf (am Abend) bringt ihn ins Höhlenbett.
- **Heller mit jeder Zone:** Es soll beim Hinaufgehen in gut einer Sekunde weich heller werden. Unter dem Schacht im Garten bleibt der Boden um Jonas hellgrün (der Lichtfleck wird mit jeder Blume größer, nie weiß); kneift er trotzdem die Augen zusammen, sag es.
- **Wurzeltreppen:** Direkt nach jeder Treppe steht die Kamera für zwei, drei Schritte steiler über ihm (dahinter ist Wurzelwerk). Stört ihn das, oder findet er den Weg geradeaus?
- **Die Geschichte:** Holt er Wasser (mit leeren Händen in die Tropfquelle oder den Teich laufen), gießt er eine Knospi (mit voller Kanne in ihren Hügel), dreht er einen Lichtfänger (hineinlaufen)? Freut ihn das Album unten?
- **Korb-Aufzug:** rechts im Garten, neben dem Wegweiser mit dem Bett. Hineintreten, und der Korb sinkt vor die Tür am Höhlenbett. Versteht er, wo er danach ist?
- **Töne:** Alles soll leise sein und nur antworten, nichts piept von selbst. Was ist ihm zu laut oder zu viel?
- **Wohlbefinden:** Augen reiben, Schwindel, mag er nach ein paar Minuten nicht mehr?

## 4. Was wir mit den Zahlen machen

| Messwert | Gut | Was dann |
| --- | --- | --- |
| Bilder je Sekunde über der Schulter | ab etwa 30, gleichmäßig | sonst „Feine Wände drinnen: aus“ als Rückfall, notfalls die Ansicht von oben |
| Bildzeit 95 % | unter etwa 50 ms | sonst ruckelt das Drehen sichtbar |
| Raus-Knopf bis draußen | unter 1000 ms | sonst beheben wir das vor dem Freischalten |

Freigeschaltet wird erst, wenn du nach dem Spieltest „ja“ sagst (Schritt f). Dann wacht die Tür nach einer Nacht Schlaf auf, sobald die Höhlen-Leiste voll ist (von jeder Art der Grotte wohnt ein Tier zu Hause). Solange die Pyramide aus ist, überspringt die Kette sie, und der Garten ist der erste Ort. Ist die Pyramide an, wacht die Tür zum Garten erst, nachdem Jonas die Pyramide einmal betreten hat.
