# Orbit Manager 2.0 – Technische Architektur und Vorbereitung

**Status:** Technische Leitentscheidung für die Umsetzung  
**Branch:** `feature/orbit-manager-2.0-foundation`  
**Stand:** 04.12.2026

## 1. Ausgangslage

Der aktuelle Stand ist eine browserbasierte Anwendung mit JavaScript-Dateien und Canvas-/DOM-Rendering. Zentrale Dateien sind:

- `app.js`: Spielzustand, UI-Rendering, Aktionen, Personal, Hangar und Spielfluss.
- `data.js`: Bauteil-, Technologie-, Gebäude-, Missions- und sonstige Spieldaten.
- `physics.js`: technische Kennzahlen, Validierung und physikalische Berechnungen.
- `launch.js`: Start-/Flugsimulation und Darstellung des Flugablaufs.
- `index.html`, `styles.css`: Einstiegspunkt und Oberfläche.
- `README.md`: Start- und Projektinformationen.

Die bisherige Struktur ist für den ersten Prototypen zweckmäßig, aber `app.js` bündelt zu viele Verantwortlichkeiten. Die neue Architektur wird deshalb schrittweise eingeführt. Bestehende Berechnungen werden nicht blind portiert: Jede Formel und Datenstruktur wird mit Tests abgesichert.

## 2. Vorgeschlagener Technologie-Stack

| Technologie | Verantwortung | Begründung |
|---|---|---|
| TypeScript | Spiellogik und Domänenmodelle | Typen für Bauteile, Fahrzeuge, Personal, Missionen und Saves |
| Vite | Entwicklung und Build | Schlanker Browser-Build und einfache GitHub-Pages-Ausgabe |
| Phaser 3 | 2D-Szenen, Kamera, Input und Rendering | Ausgereifte 2D-Engine; keine 3D-Pflicht |
| HTML/CSS | Verwaltungs-UI und zugängliche Panels | Formulare, Tabellen, Dialoge und Menüs bleiben normale Web-UI |
| Vitest | Unit- und Domänentests | Schnelle Tests für Physik, Validierung, Wirtschaft und Migration |
| IndexedDB | Persistenz größerer lokaler Spielstände | Versionierte lokale Speicherung; Export/Import bleibt möglich |

**Wichtige Architekturentscheidung:** Phaser ist die visuelle Laufzeit, nicht die Quelle der Spielregeln. Die Simulation läuft unabhängig von Phaser und darf nicht an Render-FPS gekoppelt sein.

## 3. Zielstruktur

```text
/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── public/
│   ├── assets/
│   │   ├── environments/
│   │   ├── vehicles/
│   │   ├── parts/
│   │   ├── characters/
│   │   ├── effects/
│   │   └── ui/
│   └── data/
├── src/
│   ├── main.ts
│   ├── app/
│   │   ├── GameApp.ts
│   │   ├── SceneRouter.ts
│   │   └── config.ts
│   ├── scenes/
│   │   ├── BaseScene.ts
│   │   ├── EditorScene.ts
│   │   ├── FlightScene.ts
│   │   └── SystemMapScene.ts
│   ├── domain/
│   │   ├── vehicles/
│   │   ├── parts/
│   │   ├── missions/
│   │   ├── personnel/
│   │   ├── production/
│   │   ├── economy/
│   │   └── research/
│   ├── simulation/
│   │   ├── SimulationClock.ts
│   │   ├── rocket/
│   │   ├── orbit/
│   │   └── environment/
│   ├── services/
│   │   ├── SaveService.ts
│   │   ├── AssetCatalog.ts
│   │   └── MigrationService.ts
│   ├── ui/
│   │   ├── shell/
│   │   ├── panels/
│   │   └── components/
│   └── styles/
├── tests/
│   ├── domain/
│   ├── simulation/
│   └── saves/
└── docs/
```

Die Ordner werden erst dann angelegt, wenn die zugehörigen Funktionen beginnen. Keine leeren Platzhaltermodule nur um die Struktur zu füllen.

## 4. Architekturregeln

### 4.1 Domänenmodell statt UI-getriebenem Spielzustand
- Spielregeln liegen in TypeScript-Diensten und Domänenmodellen.
- UI löst Anwendungsaktionen aus und zeigt Ergebnisse.
- Phaser-Szenen visualisieren den Zustand und erfassen räumliche Eingaben.
- Kein HTML-Rendering innerhalb von Physik- oder Domänenmodulen.

### 4.2 Fahrzeugmodell

Ein Fahrzeug besteht aus:
- Fahrzeug-Metadaten (ID, Name, Typ, Bauplanversion).
- Bauteilinstanzen (Bauteil-ID, Position, Rotation, Spiegelung, Parameter).
- Verbindungen zwischen Anschlusspunkten.
- Stufen-/Gruppenzuordnung.
- Abgeleiteten Kennzahlen (Masse, Schub, Treibstoff, Schwerpunkt, Delta-v).
- Missionskonfiguration.

Bauteildefinitionen sind Daten, Fahrzeuginstanzen sind Spielerdaten. Abgeleitete Werte werden neu berechnet und nicht als alleinige Wahrheit gespeichert.

### 4.3 Simulation

- Feste Simulationsschritte (fixed timestep), unabhängig von Renderfrequenz.
- Renderinterpolation zwischen Simulationszuständen.
- Explizite Einheiten: SI-Einheiten intern (m, kg, s, N, Pa).
- Keine versteckten Einheitenumrechnungen in UI-Code.
- Deterministische Tests mit festgelegten Anfangszuständen.
- Numerische Grenzen, Fehlerbehandlung und Stabilitätstests.
- Physikmodell in sinnvollen Ausbaustufen: erst 2D-Translation/Rotation und Raketenflug, dann Orbit und Transfermanöver.

### 4.4 Rendering und Assets
- 2D-Sprites, Atlas/Spritesheets, Vektorassets wo sinnvoll und Partikeleffekte.
- Visueller Stil: detailliert, konsistente Proportionen, Beleuchtung, Materialdarstellung und klare Silhouetten.
- Basis, Editor, Flug und Karte teilen sich Designsystem, aber nutzen jeweils geeignete Kameras und Layouts.
- Gameplay-relevante Bauteil-Silhouetten müssen im Editor lesbar bleiben.
- Asset-Katalog mit Herkunft, Lizenz, Auflösung und Einsatzort.
- Platzhaltergrafik ist erlaubt, muss aber klar als Platzhalter gekennzeichnet sein.

### 4.5 Persistenz und Kompatibilität
- Spielstand erhält `schemaVersion`.
- Migrationen werden schrittweise und testbar implementiert.
- Vor Migration wird ein Backup des alten Spielstands erstellt.
- Export/Import bleibt als portables JSON-Format erhalten.
- IndexedDB ist die lokale Laufzeitpersistenz; kein Konto/Backend für die erste Version nötig.
- Alte Spielstände werden nicht stillschweigend verworfen.

## 5. Migrationsstrategie

1. Legacy-Version und aktuelles Verhalten dokumentieren.
2. Bestehende Kernformeln und Bauteildaten mit Tests absichern.
3. Vite-/TypeScript-Grundlage auf separatem Branch ergänzen.
4. Neue Anwendung neben Legacy-Einstieg aufbauen.
5. Ein vertikales Slice (Basis → Editor → Flug) fertigstellen.
6. Legacy-Funktionen modulweise migrieren und gegen Referenzwerte testen.
7. Erst nach Feature-Parität bzw. expliziter Produktentscheidung alte Pfade entfernen.

Keine Big-Bang-Umschreibung.

## 6. Erste technische Arbeitspakete

### T0 – Baseline
- Repository-Stand und Startanleitung erfassen.
- Browserkonsole und Startpfad prüfen.
- Datenmodell und Save-Key/Schema erfassen.
- Kritische Berechnungen aus `physics.js` katalogisieren.
- Referenz-Bauplan und Referenzmission festlegen.

### T1 – Toolchain
- Vite, TypeScript und Vitest hinzufügen.
- Build und lokaler Dev-Server müssen funktionieren.
- GitHub-Pages-Basispfad konfigurieren.
- Linting/Formatierung später ergänzen, sobald Konventionen feststehen.

### T2 – App-Shell
- Phaser 3 initialisieren.
- Szenenrouter und responsive Canvasfläche.
- HTML/CSS-Menüebene getrennt vom Canvas.
- Erste BaseScene mit Kamera und Platzhalterumgebung.

### T3 – Domain-Kern
- Typen für PartDefinition, PartInstance, Attachment, VehicleBlueprint.
- Fahrzeugvalidierung ohne Phaser-Abhängigkeit.
- Tests für Masse, Schub, Stufen und Verbindungen.

### T4 – Editor-Prototyp
- Raster und Koordinatentransformation.
- Auswahl, Drag-and-drop, Rotation und Snap-to-attachment.
- Symmetrie und Undo/Redo.
- Speichern/Laden eines Bauplans.

## 7. Teststrategie

- Unit-Tests: Formeln, Konvertierungen, Bauteilanschlüsse und Fahrzeugvalidierung.
- Simulationstests: identische Eingaben ergeben reproduzierbare Ergebnisse.
- Save-Tests: Laden, Speichern, Export, Import und Migration alter Saves.
- Integrationstests: Basis → Editor → Bauplan → Startvorbereitung.
- Manuelle Browserchecks: Fenstergrößen, Zoom, Tastatur-/Maussteuerung und Performance.

## 8. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Umfang wächst schneller als die Entwicklung | Vertical Slice priorisieren; Features erst nach Kernloop |
| Physik wird instabil | Feste Zeitschritte, SI-Einheiten, Tests und begrenzte Simulationsschritte |
| Editor wird schwer bedienbar | Klare Werkzeuge, Snap-System, Undo/Redo und Tooltips |
| Grafikassets sind uneinheitlich oder rechtlich unklar | Stilguide und Asset-Lizenzregister |
| Legacy-Saves gehen verloren | Versionierte Migration und Backup vor Konvertierung |
| Engine bindet Logik zu stark | Phaser nur für Präsentation/Input; Domänenlogik engine-unabhängig |
| GitHub-Pages-Pfade brechen | Build früh mit Repository-Unterpfad testen |

## 9. Technische Abnahmekriterien für das Fundament

- Projekt lässt sich reproduzierbar installieren, starten und bauen.
- GitHub-Pages-Build berücksichtigt den Repository-Unterpfad.
- Phaser rendert eine 2D-Szene ohne 3D-Abhängigkeit.
- UI-Overlay und Canvas sind getrennt.
- Domänen- und Simulationscode importieren Phaser nicht.
- Ein einfacher Fahrzeugbauplan lässt sich typisiert serialisieren.
- Tests laufen automatisiert und sind für kritische Berechnungen vorhanden.
- Legacy-Spiel bleibt während der Migration erreichbar.
