# Physikalis – WordPress-Code

Code der Lernseite [physikalis.de](https://physikalis.de): ein Theme und drei Plugins für WordPress (ab 6.6, PHP ab 8.1).

| Ordner | Art | Inhalt |
|---|---|---|
| `physikalis/` | Theme (Kind von Twenty Twenty-Five) | Tafel-Kopfzeile, Farben, Schrift Atkinson Hyperlegible (lokal, OFL 1.1), Vorlagen für Bausteine und Reihen |
| `physikalis-bloecke/` | Plugin | Inhaltstyp „Baustein“ mit Reihe, Stufe und Themengebiet; Blöcke Merksatz, Formel, Wortschatz, Rechenaufgabe, Video, Tipp, Abschnitt, Übersichten |
| `physikalis-werkzeuge/` | Plugin | Inhaltstyp „Werkzeug“ mit Übersicht, Vollbild und App-Ansicht; Werkzeuge **QR-Code-Generator** und **Erdausschnitt** (Globus in 29 Sprachen, Export als SVG und PNG) |
| `physikalis-kontakt/` | Plugin | Kontaktformular ohne CAPTCHA: Verschlüsselung im Browser (OpenPGP), Rechenaufgabe statt Bilderrätsel, Bestätigung per Mail; maskierte Mailadresse und Schlüsselangaben als Shortcodes |

Alle Werkzeuge laufen vollständig im Browser. Es werden keine Daten an einen Server übertragen.

Den Erdausschnitt gibt es auch einzeln zum Selbststarten: [physikalis/erdausschnitt](https://github.com/physikalis/erdausschnitt).

## Installation

Ordner als ZIP packen (Ordnername bleibt der oberste Eintrag im ZIP) und in WordPress unter *Plugins → Plugin hinzufügen → Plugin hochladen* bzw. *Design → Themes → Theme hochladen* installieren.

## Lizenz

Eigener Code: © 2026 Physikalis (physikalis.de), GNU General Public License, Version 3 oder später (GPL-3.0-or-later), siehe [LICENSE](LICENSE).

Ausgenommen sind der Name „Physikalis“ und die Bilder von Prof. Physalis (`physikalis/assets/logo-physikalis.png`, `physikalis-bloecke/assets/prof-physalis.png`, `physikalis-werkzeuge/assets/app-symbol-*.png`): alle Rechte vorbehalten.

Mitgelieferte Fremdsoftware und Daten liegen unverändert in `physikalis-werkzeuge/vendor/`, jeweils mit Lizenztext und `HERKUNFT.md`; Übersicht in [`physikalis-werkzeuge/LIZENZEN.md`](physikalis-werkzeuge/LIZENZEN.md):

- qrcode-generator 2.0.4 (Kazuhiko Arase, MIT)
- d3-array, d3-geo, d3-geo-projection, topojson-client (Mike Bostock u. a., ISC)
- world-atlas 2.0.2 (ISC) mit Geodaten von Natural Earth (gemeinfrei)
- Schrift Atkinson Hyperlegible (Braille Institute, SIL Open Font License 1.1), in `physikalis/assets/fonts/`
- OpenPGP.js 6.3.3 (LGPL-3.0-or-later) im Kontakt-Plugin, siehe [`physikalis-kontakt/LIZENZEN.md`](physikalis-kontakt/LIZENZEN.md)

„QR Code“ ist eine eingetragene Marke der DENSO WAVE INCORPORATED.
