# Lizenzen und Quellen – Physikalis-Werkzeuge

## Dieses Plugin

© 2026 Physikalis (physikalis.de). Lizenz: GNU General Public License, Version 3 oder später (GPL-3.0-or-later),
https://www.gnu.org/licenses/gpl-3.0.html

## Mitgelieferte Fremdsoftware

| Bibliothek | Version | Autor | Lizenz | Ordner | Projekt |
|---|---|---|---|---|---|
| qrcode-generator („QR Code Generator for JavaScript“) | 2.0.4 | Kazuhiko Arase | MIT | vendor/qrcode-generator/ (LICENSE, HERKUNFT.md) | https://github.com/kazuhikoarase/qrcode-generator |
| d3-array | 3.2.5 | Mike Bostock | ISC | vendor/d3-array/ | https://github.com/d3/d3-array |
| d3-geo | 3.1.2 | Mike Bostock u. a. (enthält Teile von Charles Karney) | ISC | vendor/d3-geo/ | https://github.com/d3/d3-geo |
| d3-geo-projection | 4.0.1 | Mike Bostock u. a. | ISC | vendor/d3-geo-projection/ | https://github.com/d3/d3-geo-projection |
| topojson-client | 3.1.0 | Mike Bostock | ISC | vendor/topojson-client/ | https://github.com/topojson/topojson-client |
| world-atlas (Geodaten als TopoJSON) | 2.0.2 | Mike Bostock | ISC | vendor/world-atlas/ | https://github.com/topojson/world-atlas |

MIT- und ISC-Lizenz sind mit der GPL-3.0 vereinbar. Alle Bibliotheken liegen unverändert bei; Lizenztext, Quelle und Prüfsumme stehen jeweils in ihrem Ordner (LICENSE, HERKUNFT.md).

## Geodaten

Natural Earth, https://www.naturalearthdata.com/, Maßstab 1:110 Mio. und 1:50 Mio., gemeinfrei (Public Domain). Natural Earth zeigt De-facto-Grenzen. Ländernamen erzeugt der Browser aus Unicode CLDR (Intl.DisplayNames); Sonderfälle in werkzeuge/erdausschnitt/laender.js.

## Sprachen des Erdausschnitts

Deutsch, Englisch und Spanisch (castellano peruano) stehen in erdausschnitt.js. Die übrigen 26 Sprachen liegen als eigene Übersetzungen in werkzeuge/erdausschnitt/sprachen/<Sprachcode>.js (GPL-3.0-or-later) und werden erst geladen, wenn man sie wählt. Eine Durchsicht durch Muttersprachler steht noch aus.

„QR Code“ ist eine eingetragene Marke der DENSO WAVE INCORPORATED.

## Formatbeschreibungen (eigene Umsetzung, kein Code übernommen)

- vCard 3.0: RFC 2426, https://www.rfc-editor.org/rfc/rfc2426
- WLAN-Format „WIFI:“: ZXing-Projekt, „Barcode Contents“, https://github.com/zxing/zxing/wiki/Barcode-Contents
- geo-URI: RFC 5870; mailto: RFC 6068; tel: RFC 3966
- ZIP-Dateiformat: PKWARE APPNOTE.TXT (eigene Umsetzung ohne Kompression)

## SVG-Animator (werkzeuge/svg-animator/)

Vollständig eigener Code (GPL-3.0-or-later), keine Fremdbibliotheken: Pfadrechnung und Morphen, Animationskern, SMIL-Ausgabe, Lottie-Ausgabe sowie die Kodierer für GIF, APNG, WebP, MP4 und ZIP. Eigene Umsetzung nach den Formatbeschreibungen, kein Code übernommen:

- SVG 1.1/2 und SMIL Animation: W3C, https://www.w3.org/TR/SVG11/animate.html
- GIF89a: CompuServe, https://www.w3.org/Graphics/GIF/spec-gif89a.txt (LZW-Verfahren; das Patent ist seit 2004 abgelaufen)
- APNG: https://wiki.mozilla.org/APNG_Specification; PNG: W3C, https://www.w3.org/TR/png/
- WebP-Container (RIFF, ANIM/ANMF): https://developers.google.com/speed/webp/docs/riff_container; die Einzelbilder kodiert der Browser selbst (canvas.toBlob)
- MP4/ISO-BMFF (ISO/IEC 14496-12/-15); das Video (H.264) kodiert der Browser über die WebCodecs-Schnittstelle, ersatzweise WebM über MediaRecorder
- Lottie (Bodymovin-JSON): Lottie Animation Community, https://lottie.github.io/lottie-spec/
- Bewegungskurven nach CSS Easing Functions (W3C) und den bekannten Penner-Gleichungen (als Bézier-Näherung, eigene Werte)
- Einlesen von CSS-animierten SVG (z. B. aus SVGator): eigene Auswertung von CSS-Keyframes; Markennamen dienen nur der Beschreibung der Kompatibilität

Die Übersetzungen ins Englische und Spanische (werkzeuge/svg-animator/animator-texte.js) sind eigene Übersetzungen.

## Empfehlung im Werkzeug

Das Werkzeug verlinkt als Tipp auf den kostenlosen, datenschutzfreundlichen QR-Code-Generator der TU Chemnitz: https://www.tu-chemnitz.de/urz/apps/qrcode/

## Cardfold Leser

werkzeuge/cardfold-leser/dateien/ enthält den fertig gebauten Cardfold Leser (GPL-3.0-or-later, © 2026 Physikalis). Er ist aus Rust nach WebAssembly übersetzt; die Lizenzen aller darin enthaltenen Bibliotheken (MIT, Apache-2.0, BSD-3-Clause, Zlib, Unicode-3.0) und Schriften (Manrope: SIL OFL 1.1; Material Icons: Apache-2.0; Kredit: CC0) stehen in werkzeuge/cardfold-leser/dateien/LIZENZEN.txt.

## Galil-Ei (Eieruhr)

werkzeuge/eierkocher/dateien/ enthält die fertig gebaute Browser-Fassung der Eieruhr Galil-Ei (© 2026 Physikalis), aus Rust nach WebAssembly übersetzt und unverändert übernommen; die Seite bettet sie per iframe ein. Eigener Code GPL-3.0-or-later; weil die Oberflächenbibliothek Slint unter GPL-3.0-only genutzt wird, gilt für die gebaute App als Ganzes GPL-3.0-only. Herkunft und Lizenzen aller Bestandteile (Bibliotheken, Stimmen, Töne, Schriften) stehen in werkzeuge/eierkocher/dateien/LIZENZEN.txt, der Lizenztext in dateien/LICENSE.
