# Orbit Manager

Ein vollständiges Browserspiel rund um ein Raketen- und Spaceshuttle-Startcenter:
Aufträge annehmen, Raketen in der Montagehalle bauen, von der Rampe starten,
Forschungspunkte in den Tech-Baum stecken und mit gelandeten Orbitern eine
wiederverwendbare Shuttle-Flotte aufbauen.

Reines HTML5/CSS/JavaScript — **kein Build, kein npm, keine Abhängigkeiten**.
Alle Bauteile, Icons und Effekte werden prozedural auf Canvas gezeichnet.

---

## Im Browser spielen (GitHub Pages)

Das Spiel ist eine statische Seite und läuft direkt auf GitHub Pages:

1. Repository öffnen → **Settings** → **Pages**
2. Unter *Build and deployment* → Source: **Deploy from a branch**
3. Branch: **`main`**, Ordner: **`/ (root)`** → **Save**
4. Nach etwa einer Minute ist das Spiel erreichbar unter:

   **https://nicolasb-wq.github.io/Orbit-Manager/**

> Tipp: Die Seite funktioniert auch auf dem Handy, die Montagehalle ist dort aber
> deutlich enger. Am schönsten ist es auf einem Desktop-Browser.

## Lokal starten

* `index.html` doppelklicken — fertig (alles läuft ohne Server).
* Oder mit lokalem Server:

  ```bash
  python3 -m http.server 8000
  # danach http://localhost:8000 öffnen
  ```

---

## Erste Mission in zwei Minuten

1. **Aufträge** → einen einfachen Höhenauftrag annehmen (es gibt immer mindestens
   einen Auftrag ohne Nutzlast und ohne Spezialteile).
   Du erhältst sofort **20 % Vorschuss**.
2. **Montagehalle** → nacheinander anklicken:
   Sonden-Kern Mk1 · Funke S-1 (Feststoff) · Stufentrenner S · Fallschirm S ·
   Atmosphären-Sensor. Rechts siehst du live Masse, TWR, Delta-v und Kosten
   (eine so gebaute Sonde kostet ca. 12.000 $ und schafft ~2.260 m/s).
3. **Zur Startrampe** → Wetter und Go/No-Go prüfen → **Countdown starten**
   (kostet die Baukosten).
4. Im Flug: mit **Zeitraffer** beschleunigen, oben ankommen, wieder sinken lassen.
   Der Fallschirm öffnet automatisch unter 4 km. Sanft aufsetzen = Mission erfüllt.

Bei Erfolg gibt es die Restzahlung (80 %), Forschungspunkte, Ruf, Erfahrung für
die Triebwerke und eine Bergungserstattung für die gelandeten Teile.

---

## Steuerung im Flug

| Eingabe | Wirkung |
|---|---|
| `A` / `←` | Rakete nach links neigen (Schwerkraftwende) |
| `D` / `→` | Rakete nach rechts neigen |
| `Leertaste` | Stufe trennen (im Landeanflug: aufsetzen) |
| Schubregler | Schub drosseln (nur Flüssig-/Kryotriebwerke) |
| `1× … 10×` | Zeitraffer |
| Notabbruch | Mission abbrechen — mit Fluchtturm überlebt die Crew zu 95 % |

Für einen stabilen Orbit: nach dem Abheben langsam nach rechts neigen, bis die
Rakete fast waagerecht fliegt. Ziel sind ca. 2.200 m/s waagerecht auf 150 km Höhe.

---

## Was im Spiel steckt

* **63 Bauteile** in sechs Kategorien: Kapseln/Sonden/Cockpits, Tanks,
  Triebwerke & Booster, Struktur, Aerodynamik/Landung, Systeme & Wissenschaft.
* **18 Tech-Knoten** in drei Pfaden (Schwerlast, Bemannt & Shuttle, Sonden &
  Forschung), begrenzt durch die Ausbaustufe des Forschungslabors.
* **7 Gebäude mit je 4 Stufen**: Montagehalle, Startrampe, Kontrollzentrum,
  Forschungslabor, Astronautenkomplex, Landebahn & Hangar, Bergungsteam.
* **16 Kern-Aufträge** vom 20-km-Höhenrekord bis zur bemannten Mondlandung und
  Marsmission, plus laufend neue, wiederholbare Aufträge.
* **Echte Raketenphysik**: Ziolkowski-Gleichung je Stufe, effektiver Isp bei
  parallel brennenden Boostern, Start-TWR, Luftwiderstand, Zuverlässigkeit aus
  den Triebwerken (mit Erfahrungsbonus).
* **2D-Flugsimulation**: Countdown, Schwerkraftwende, Stufentrennung,
  Atmosphäre, Wiedereintritts-Glühen, Fallschirme, Shuttle-Gleitlandung,
  Triebwerksdefekte und Rettungssystem.
* **Wirtschaft**: Vorschuss/Restzahlung, Bonussziele, Versicherung,
  Bergungserstattung, Wartungskosten für Orbiter, monatliche Fixkosten,
  Bankkredit, Notfallhilfe und Subvention als Softlock-Schutz.
* **Wiederverwendung**: gelandete Orbiter bleiben im Hangar und fliegen für
  Wartungskosten (6–10 % ihres Werts) erneut — der profitabelste Weg nach oben.
* **Zufallsereignisse**, Wetter, Astronauten mit Rollen und ein Sandbox-Modus.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | UI-Struktur aller sechs Ansichten und Dialoge |
| `styles.css` | Mission-Control-Design (Dark Mode, responsiv) |
| `data.js` | Bauteile, Tech-Baum, Gebäude, Aufträge, Ereignisse |
| `physics.js` | Masse, Delta-v, TWR, Zuverlässigkeit, Missionsprüfung |
| `launch.js` | 2D-Start-, Flug- und Landungssimulation |
| `app.js` | Spielzustand, Wirtschaft, VAB-Editor, Tech-Baum, Hangar, UI |

## Spielstand

Der Fortschritt wird automatisch im `localStorage` des Browsers gespeichert.
Über **Export**/**Import** in der Kopfzeile lässt sich der Spielstand als JSON
sichern oder auf ein anderes Gerät übertragen. Raketen-Baupläne haben einen
eigenen Export/Import in der Montagehalle.

**Sandbox:** In *Personal & Flotte → Optionen* schaltbar (unbegrenzt Kapital,
alle Technologien frei). Der Schalter setzt beim Ausschalten den Technologie-
Fortschritt zurück.
