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

## Empfehlung im Werkzeug

Das Werkzeug verlinkt als Tipp auf den kostenlosen, datenschutzfreundlichen QR-Code-Generator der TU Chemnitz: https://www.tu-chemnitz.de/urz/apps/qrcode/
