# Bericht: behobene Fehler und Schwachstellen (Vorversion → 3.0)

| # | Problem in der Vorversion | Lösung in 3.0 |
|---|---|---|
| 1 | Beschädigte Daten wurden beim nächsten Speichern durch Leerdaten ersetzt | Rohdaten werden gesichert, Backup wird geladen, Warnung erscheint |
| 2 | Bei Speicherfehler zeigte die App Daten, die nicht gespeichert waren | Fehler wird gemeldet (Hinweis + sofortige Sicherung empfohlen) |
| 3 | Datumswerte als `toLocaleDateString`-Text (z. B. `1.12.2026`) | ISO-8601 (`2026-12-01`), Altformat wird bei der Übernahme umgewandelt |
| 4 | Keine Schema-Version | `schemaVersion` + Migrationsfunktion |
| 5 | Nur Export, kein Import; Download-Export in der iPhone-App unzuverlässig | Export über Teilen-Menü, Import mit Prüfung, Vorschau, Bestätigung, Auto-Backup |
| 6 | Leere Eingabefelder zählten als 0 | Eingaben werden streng geprüft, Hinweise statt `alert()` |
| 7 | „77 kg – letzter Eintrag“ ohne Eintrag | Nur echte Messwerte werden angezeigt |
| 8 | `render()` legte Daten an | Anzeige verändert keine Daten mehr |
| 9 | Rezept-kcal passten nicht zu den Makros (430/570/620/310 angegeben vs. 418/532/593/308 berechnet) | Rezeptwerte entstehen aus Zutaten; Test prüft das |
| 10 | Rezept-kcal gingen beim Eintragen verloren | Einträge speichern kcal und alle Makros |
| 11 | Ziele fest im Code/HTML | Änderbar im Profil, überall verwendet |
| 12 | Rekorde nur nach Gewicht | Gemessene Rekorde (Gewicht/Wdh., bester Satz) und geschätztes 1RM getrennt |
| 13 | Keine echten Trainingseinheiten, fester Wochenplan | Workouts mit Datum/Dauer/Notiz; Pläne frei editierbar, „nächstes Training“ aus Verlauf |
| 14 | Kopfzeile unter dem iPhone-Statusbalken | Safe-Area-Abstände oben/unten/seitlich |
| 15 | Apple-Touch-Icon 192 px | 180-px-Icon + maskierbares Icon |
| 16 | Tab-Symbole als Emoji, kein Profil-Tab | Einheitliche SVG-Icons, 6 Tabs inkl. Profil, `aria-current` |
| 17 | Service Worker cachte Fehlerseiten, hing ohne Zeitlimit, ignorierte HTTP-Cache, Version manuell | Nur `ok`-Antworten, 4 s Limit, `cache: 'reload'`, versionierter Cache, Update-Hinweis |
| 18 | `addAll` brach bei einer fehlenden Datei komplett ab | Dateien einzeln vorab geladen |
| 19 | Fehlende `esc()`-Ausgabe bei Zahlen | Alle Ausgaben escaped, Importdaten bereinigt |
| 20 | Nichts bearbeit- oder löschbar | Bearbeiten/Löschen für Einträge, Trainings, Messungen, Pläne, Übungen, Lebensmittel, Rezepte |
| 21 | Keine Diagramme, Körpermaße, eigene Übungen/Pläne/Lebensmittel | Alle ergänzt |
| 22 | Keine Tests | 22 automatische Tests + Oberflächen-Rauchtest |
| 23 | Alles in einer HTML-Datei | 20 Module in `js/`, getrennte CSS-Datei |

Neu entdeckt und beim Testen behoben: Beim Migrieren wurden ungültige Werte (z. B. negatives Gewicht, 0 Wiederholungen) zunächst auf die Bereichsgrenze „geklemmt“ statt verworfen – jetzt werden sie verworfen.
