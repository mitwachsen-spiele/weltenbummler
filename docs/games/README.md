# Mitwachsen: ein Spiel, das mitwächst

Ein Spiel für meinen Sohn, gebaut von mir und gespielt mit uns beiden zusammen. Es wächst mit ihm: Das erste Alter ist drei, mit jedem Geburtstag kommen neue Fähigkeiten dazu. Seine Welt bleibt dabei dieselbe.

## Einleitung (Entwurf, wird später verfeinert)

Grundlage für die Homepage von mitwachsen-spiele.de (Repo `mitwachsen-spiele/website`).

Medienzeit für Kinder ist ein schwieriges Thema. Ganz verbieten möchte ich sie nicht, einfach laufen lassen auch nicht. Ich möchte meinen Sohn behutsam heranführen, so dass er sich damit auseinandersetzt, statt nur zu konsumieren.

Deshalb baue ich das Spiel selbst. Es ist für ein Kind **zusammen mit einem Elternteil** gedacht: Das Kind steuert, der Erwachsene sitzt daneben, erzählt, liest die Geschichten vor und entscheidet, wann Schluss ist. Es gibt keine Werbung, keine Belohnungsschleifen, die zum Weiterspielen drängen, und keinen Zeitdruck. Zum Aufhören gibt es ein Ritual: Die Figur legt sich ins Bett, und die Welt wird dunkel.

Mit jedem Jahr wächst das Spiel mit: mehr Steuerung, mehr Geschichte, mehr eigene Entscheidungen.

## Altersstufen

Jede Welt hat eine Spielstufe, die die Eltern im Menü einstellen (seit #234 P2, 23.12.2026): große Felder „ab 3“, „ab 4“, „ab 5 (später)“, eine Stufe statt eines Geburtsdatums, je Welt, also je Kind. Hochstellen geht nur mit Sperre (3 s halten, rechnen, bestätigen), herunterstellen jederzeit; das Spiel stellt die Stufe nie selbst um. Die Stufe öffnet Orte; die Welt mit allem Erkundeten und allen entdeckten Tieren bleibt. Unter der Stufe schläft die Tür eines Orts, nach dem Hochstellen wacht sie erst über Schlaf auf. Die Medienzeit hängt nie an der Stufe.

| Stufe | Was dazukommt | Stand | Konzept |
| --- | --- | --- | --- |
| ab 3 | laufen, die Lichtung im Nebel erkunden, Tiere entdecken, fahren, schlafen gehen; alle Welten | spielbar | [mitwachsen.md](mitwachsen.md) |
| ab 4 | vorerst nur die Pyramide von innen (#234); später vielleicht längere Wege, erste Rätsel, Blöcke bauen, je als eigener Vorschlag | Stufe wählbar, Pyramide im Bau (`PYRAMIDE_LIVE` aus) | #234, Plan [pyramide-innen.md](pyramide-innen.md), Spec „Spielstufe (#234 P2)“ und „Pyramide innen: Gegend (#234 P3)“ |
| ab 5 | Idee: kleine Aufgaben, Zählen (vorgezogen sind seit dem 26.11.2026 nur die Ziffern 1 bis 4 an Funkels Zahlensteinen, seit #76 nur noch 1 bis 3) | – | – |

## Gemeinsame Regeln

- Für Kind und Elternteil zusammen. Was das Kind sehen soll, kommt ohne Text aus; Texte sind zum Vorlesen.
- Kein Scheitern, kein Fehlerton, keine Hektik. Jede Eingabe hat eine freundliche Wirkung, und schnelles Drücken lohnt nicht.
- Läuft vollständig im Browser auf mitwachsen-spiele.de (GitHub Pages). Spielstände bleiben lokal im Browser, nichts wird verschickt.
- Eigene Voxel-Grafik ([Designsystem](../design-system.md)), nichts aus Minecraft oder Hytale.
- Es gelten die Regeln der Seite aus `CLAUDE.md`: keine externen Ressourcen, `prefers-reduced-motion`, der Text für Eltern ist ohne JavaScript lesbar.
- Das Speicherformat ist versioniert; neue Altersstufen übernehmen bestehende Welten.

## Name

„Mitwachsen“ (vorher Arbeitstitel „threeyear, fouryear, …“). Markenprüfung im November 2026 in [TMview](https://www.tmdn.org/tmview/): keine eingetragene Marke, nur abgelaufene mit Zusatz (etwa „Der mitwachsende Schuh“). Das Spiel ist von larmic.de hierher gezogen und hat eine eigene Domain: mitwachsen-spiele.de.
