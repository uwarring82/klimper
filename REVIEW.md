# Klimper 0.4.0 · Prüfung vom 29. Dezember 2026

Ausgangspunkt ist [0.3.1 bei 97243af](https://github.com/uwarring82/klimper/commit/97243af0115e75cbf318becc4262a644060ba7a8). Die damaligen 27 Tests bestanden auch vor den Änderungen. Die beiden HTML-Dateien ließen sich bereits damals aus den eingecheckten Quellen reproduzieren.

## Was sich geändert hat

| Issue | Ergebnis | Prüfung |
| --- | --- | --- |
| [#1](https://github.com/uwarring82/klimper/issues/1) | Farbstufe und Variante bleiben beim Verschieben an der jeweiligen Textstelle erhalten. | Im Beispielsatz „Der Fuchs tippt leise im Mondlicht.“ blieben in Chromium alle 30 sichtbaren Abdrücke nach vorangestelltem X gleich. Auch ein Blatt im alten Format bestand Bearbeitung und Neuladen. |
| [#2](https://github.com/uwarring82/klimper/issues/2) | Stift und Touch haben getrennte Fenster der letzten acht Anschläge. Erst ab vier Werten wird nach Weglassen der beiden Extremwerte eine Spanne ab 0,04 als Signal verwendet. | Tests für 0,005, 0,5, 1,0, leichtes Rauschen, einzelne Ausreißer, variable Werte und Rückkehr zu konstanten Werten. Die Schwelle ist eine Heuristik. |
| [#3](https://github.com/uwarring82/klimper/issues/3) | Eingabeereignisse werden anhand der Änderung am Blatt ausgewertet. Wiederholte Bestätigungen, mehrteilige Ersetzungen und Einfügen aus der Zwischenablage bleiben stumm. Die Systemtastatur lässt Platz für einen kompakten Ausschnitt der Mechanik. | Synthetische Kompositionsereignisse in Chromium, einschließlich Glocke und Rücklauf. Die Eingabemethode eines echten Android-Geräts ist noch zu prüfen. |
| [#4](https://github.com/uwarring82/klimper/issues/4) | Die feste Justierung trägt bei unabhängigen, gleichverteilten Störungen rechnerisch rund 74 % der horizontalen und 65 % der vertikalen Varianz. Beide Seiten eines Hebels teilen sich die horizontale Justierung. | Varianzvergleich über 47 Tasten und 64 Varianten je Taste. |
| [#5](https://github.com/uwarring82/klimper/issues/5) | Latin Extended, Tastenlegenden, Hervorhebung beider Tastenbelegungen, stabile React-Callbacks, leeres Titelfeld mit Vorschlag, getrennter Anmeldestatus und Hinweise zu Quellen und Lizenzen. | In Chromium gleiche Laufweite von Ł, ž, č, ş und ğ. Drei zusätzliche Speichertests prüfen unter anderem HTTP 401 und 403, Entwurfserhalt sowie verspätete Antworten. |

## Speicherformat

Der Wert `ink` bleibt ein optionaler Eintrag in derselben Textspalte. Alte reine Ziffernfolgen und leere Metadaten werden weiter gelesen. Für alte Blätter wird beim Lesen eine reproduzierbare Variantenfolge verwendet. Bei der nächsten Textänderung übernimmt die neue Spur diese Varianten. Das erste Öffnen in der neuen Version kann gegenüber 0.3.1 wegen der geänderten Gewichtung anders aussehen.

Für einen Text mit N UTF-16-Codeeinheiten enthält die neue Spur N Farbziffern, einen Doppelpunkt und N Zeichen aus dem URL-sicheren Base64-Alphabet. Beide Spuren werden mit denselben Grenzen wie das Textfeld bearbeitet. Der maximal zulässige Wert für 250.000 Textpositionen umfasst 500.001 ASCII-Zeichen. Die zusätzliche Spur benötigt mehr lokalen Speicher. Parallel geöffnete ältere Versionen verstehen die neue Variantenspur nicht. Vor einem Versionswechsel wichtige Texte sichern und alte Tabs schließen.

## Wiederholen

1. Node.js 24 verwenden. Im Projektordner `npm ci`, `npm run check`, `npm test` und `npm run build` ausführen.
2. Mit `git diff --exit-code -- Klimper.html docs/index.html` kontrollieren, dass beide Ausgaben den Quellen entsprechen.
3. Den Projektordner lokal mit `python3 -m http.server 8080 --bind 127.0.0.1` bereitstellen. Unter `http://127.0.0.1:8080/tests/browser.html` läuft die Eingabeprobe in einem 390 Pixel breiten Fenster. Sie zählt ausgelöste Klangereignisse und prüft das Schriftbild. Nur der Ordner `docs` gehört zur öffentlichen Demo.
4. `node scripts/measure-bell.mjs` vergleicht die synthetischen Impulse bei einer Anschlagstärke von 0,56. In diesem Versuch betrug der Spitzenwert der Glocke rund 0,098 gegenüber 0,250 im Mittel der Buchstaben. Der Spitzenpegel liegt damit rund 8,1 dB niedriger. Über das gesamte Ausklingen liegt die Signalenergie der Glocke rund 2,4 dB über der mittleren Energie eines einzelnen Anschlags. Die wahrgenommene Lautstärke bleibt offen. Der Pegel wurde deshalb beibehalten.

## Ausstehende Geräteprüfungen

- Chrome mit Gboard auf Android mit aktivierter Wortergänzung ausprobieren. Bis über den Rand tippen, ein Wort korrigieren, eine vorgeschlagene Ersetzung bestätigen und auf zusätzliche Anschläge achten.
- Mit Stift und Finger jeweils mindestens achtmal abwechselnd sanft und kräftig tippen. Mit einer Maus als Gegenprobe wiederholen.
- Auf einem iPad und iPhone die lokale Datei öffnen, einen Probesatz schreiben und nach Schließen wieder öffnen. Bei einer reinen Dateivorschau keine dauerhafte Ablage voraussetzen.
- Bei schnellem Tippen über Telefonlautsprecher und Kopfhörer die Verständlichkeit der Randglocke beurteilen.

Die Browserproben wurden mit [0.4.0-rc.1](https://github.com/uwarring82/klimper/commit/381cde97ba8ed7dd48bbf782d6a33ed993dc2ec4) durchgeführt. Die Ausgabe 0.4.0 zeigt die Versionsnummer unter „Mehr“ an.
