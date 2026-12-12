# Technische Entscheidungen

## 1. Kein React/TypeScript, kein Build – vorerst
**Entscheidung:** Reines JavaScript mit ES-Modulen, direkt vom Browser geladen.
**Gründe:**
- Du lädst Dateien hoch, GitHub Pages liefert sie aus (`main` + `/(root)`). Kein Build-Server, keine GitHub-Action, kein Basispfad-Problem für `/GymPT/` (alle Pfade sind relativ).
- Eine GitHub-Action läge im versteckten Ordner `.github/workflows`, der sich per Weboberfläche nur umständlich hochladen lässt – für den Einstieg eine unnötige Fehlerquelle.
- Keine Abhängigkeiten: nichts, was veralten, Geld kosten oder Sicherheitslücken einschleppen kann. Diagramme sind eigenes SVG (offline lauffähig).
**Zukunft:** Die gesamte Rechen- und Datenlogik (`dates`, `nutrition`, `workout`, `insights`, `migrate`, `storage`) enthält keine Oberfläche und ist getestet. Ein späterer Umstieg auf React + TypeScript + Vite betrifft nur `js/ui/*` und `app.js`. Dann wird aus dem Build-Ordner (`dist`) per GitHub-Action veröffentlicht.

## 2. Datenmodell (Schema 3)
Ein JSON-Dokument mit `schemaVersion`: Einstellungen/Ziele, eigene Übungen/Lebensmittel/Rezepte, Pläne, **Workouts** (eigenständige Einheiten mit Datum, Dauer, Notiz, Übungen, Sätzen), **Mahlzeiten je ISO-Tag**, Körpermessungen, laufendes Workout. Eingebaute Stammdaten stehen im Code (`data.js`), nur Eigenes wird gespeichert. Das Modell ist bewusst tabellenähnlich, damit es später 1:1 in PostgreSQL-Tabellen (Supabase) übertragbar ist (Nutzer-ID je Zeile + Row Level Security).

## 3. Datensicherheit
- `sanitize()` bereinigt **jede** geladene/importierte Datenquelle: ungültige Datumswerte, Zahlen außerhalb des Bereichs und unbekannte Felder werden verworfen.
- `saveState()` legt vor jedem Schreiben den vorherigen Stand als Backup ab und meldet Fehler (z. B. voller Speicher) sichtbar.
- Beschädigte Daten: Rohdaten werden unter `gympt-v3-corrupt-<zeit>` aufbewahrt, danach wird das Backup geladen und eine Warnung gezeigt.
- Import: nur nach Prüfung und Bestätigung, vorher automatische Sicherung in `gympt-pre-import`.
- Alle Texte werden per `esc()` ausgegeben (Schutz vor Schadcode in importierten Daten).
- Export nutzt das iOS-Teilen-Menü (Web Share API), mit Download als Rückfall.

## 4. Berechnungen
- Nährwerte: Werte pro 100 g × Menge ÷ 100. Rezepte: Summe der Zutaten ÷ Portionen – nie unabhängig eingegebene Werte.
- Kalorien aus Makros (nur wenn nichts eingegeben wurde): 4/4/9 kcal pro g, immer als Schätzung (~) markiert.
- 1RM nach Epley, nur bis 12 Wiederholungen. In der Anzeige strikt getrennt: **Gemessen** (Höchstgewicht, bester Satz) und **Geschätzt** (1RM).
- Die eingebauten Lebensmittelwerte sind gerundete Richtwerte (alle als Schätzung markiert); eigene Werte kann jeder eintragen.

## 5. PWA / Service Worker
- **Netzwerk zuerst** (4 s Zeitlimit, `cache: 'reload'` umgeht den 10-Minuten-HTTP-Cache von GitHub Pages), bei Fehler der Cache. Es werden nur erfolgreiche Antworten gespeichert.
- Der Cache-Name enthält die Version; alte Caches werden beim Aktivieren gelöscht. Neue Version → Hinweisleiste „Jetzt aktualisieren“.
- Vorab-Cache einzeln geladen, damit eine fehlende Datei nicht die ganze Installation verhindert. Ein Test prüft, dass **jede** App-Datei in der Liste steht.
- Bei einer neuen Version: `VERSION` in `sw.js` **und** `version` in `package.json` erhöhen (ein Test prüft, dass beide übereinstimmen).

## 6. Intelligente Funktionen (vorbereitet)
`insights.js` erzeugt Hinweise nur aus echten gespeicherten Daten (Trainingspause, Volumenänderung, fehlendes Protein, Ballaststoffe, Stagnation). Keine externe KI, keine API-Schlüssel im Frontend. Eine KI-Anbindung wäre später nur über einen eigenen Server/eine Edge-Function möglich (nach gesonderter Abstimmung).

## 7. Mehrsprachigkeit
Nav-, Muskel-, Mahlzeiten- und Nährwertbezeichnungen stehen in `i18n.js`. Viele übrige Texte stehen noch direkt in den Oberflächen-Dateien (siehe offene Punkte).
