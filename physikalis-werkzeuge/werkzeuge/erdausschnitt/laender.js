/**
 * Physikalis – Erdausschnitt: Zuordnung der Natural-Earth-Länder.
 * Schlüssel: ISO 3166-1 numerisch (wie in world-atlas), Wert: „ISO 3166-1 Alpha-2 Kontinent“.
 * Die Ländernamen liefert der Browser (Intl.DisplayNames, Unicode CLDR).
 * Kontinente wie im Globeplotter (Russland → Europa, Türkei/Zypern/Kaukasus → Asien).
 *
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (C) 2026 Physikalis (physikalis.de)
 */
window.PhysikalisErdeLaender = {
	kontinente: {
		EUR: { de: 'Europa', en: 'Europe', es: 'Europa' },
		ASI: { de: 'Asien', en: 'Asia', es: 'Asia' },
		AFR: { de: 'Afrika', en: 'Africa', es: 'África' },
		NAM: { de: 'Nordamerika', en: 'North America', es: 'América del Norte' },
		SAM: { de: 'Südamerika', en: 'South America', es: 'América del Sur' },
		OZE: { de: 'Australien und Ozeanien', en: 'Australia and Oceania', es: 'Oceanía' },
		ANT: { de: 'Antarktis', en: 'Antarctica', es: 'Antártida' }
	},
	codes: (
		'004 AF ASI|008 AL EUR|010 AQ ANT|012 DZ AFR|016 AS OZE|020 AD EUR|024 AO AFR|028 AG NAM|031 AZ ASI|032 AR SAM|' +
		'036 AU OZE|040 AT EUR|044 BS NAM|048 BH ASI|050 BD ASI|051 AM ASI|052 BB NAM|056 BE EUR|060 BM NAM|064 BT ASI|' +
		'068 BO SAM|070 BA EUR|072 BW AFR|076 BR SAM|084 BZ NAM|086 IO ASI|090 SB OZE|092 VG NAM|096 BN ASI|100 BG EUR|' +
		'104 MM ASI|108 BI AFR|112 BY EUR|116 KH ASI|120 CM AFR|124 CA NAM|132 CV AFR|136 KY NAM|140 CF AFR|144 LK ASI|' +
		'148 TD AFR|152 CL SAM|156 CN ASI|158 TW ASI|170 CO SAM|174 KM AFR|178 CG AFR|180 CD AFR|184 CK OZE|188 CR NAM|' +
		'191 HR EUR|192 CU NAM|196 CY ASI|203 CZ EUR|204 BJ AFR|208 DK EUR|212 DM NAM|214 DO NAM|218 EC SAM|222 SV NAM|' +
		'226 GQ AFR|231 ET AFR|232 ER AFR|233 EE EUR|234 FO EUR|238 FK SAM|239 GS ANT|242 FJ OZE|246 FI EUR|248 AX EUR|' +
		'250 FR EUR|258 PF OZE|260 TF AFR|262 DJ AFR|266 GA AFR|268 GE ASI|270 GM AFR|275 PS ASI|276 DE EUR|288 GH AFR|' +
		'296 KI OZE|300 GR EUR|304 GL NAM|308 GD NAM|316 GU OZE|320 GT NAM|324 GN AFR|328 GY SAM|332 HT NAM|334 HM ANT|' +
		'336 VA EUR|340 HN NAM|344 HK ASI|348 HU EUR|352 IS EUR|356 IN ASI|360 ID ASI|364 IR ASI|368 IQ ASI|372 IE EUR|' +
		'376 IL ASI|380 IT EUR|384 CI AFR|388 JM NAM|392 JP ASI|398 KZ ASI|400 JO ASI|404 KE AFR|408 KP ASI|410 KR ASI|' +
		'414 KW ASI|417 KG ASI|418 LA ASI|422 LB ASI|426 LS AFR|428 LV EUR|430 LR AFR|434 LY AFR|438 LI EUR|440 LT EUR|' +
		'442 LU EUR|446 MO ASI|450 MG AFR|454 MW AFR|458 MY ASI|462 MV ASI|466 ML AFR|470 MT EUR|478 MR AFR|480 MU AFR|' +
		'484 MX NAM|492 MC EUR|496 MN ASI|498 MD EUR|499 ME EUR|500 MS NAM|504 MA AFR|508 MZ AFR|512 OM ASI|516 NA AFR|' +
		'520 NR OZE|524 NP ASI|528 NL EUR|531 CW NAM|533 AW NAM|534 SX NAM|540 NC OZE|548 VU OZE|554 NZ OZE|558 NI NAM|' +
		'562 NE AFR|566 NG AFR|570 NU OZE|574 NF OZE|578 NO EUR|580 MP OZE|583 FM OZE|584 MH OZE|585 PW OZE|586 PK ASI|' +
		'591 PA NAM|598 PG OZE|600 PY SAM|604 PE SAM|608 PH ASI|612 PN OZE|616 PL EUR|620 PT EUR|624 GW AFR|626 TL ASI|' +
		'630 PR NAM|634 QA ASI|642 RO EUR|643 RU EUR|646 RW AFR|652 BL NAM|654 SH AFR|659 KN NAM|660 AI NAM|662 LC NAM|' +
		'663 MF NAM|666 PM NAM|670 VC NAM|674 SM EUR|678 ST AFR|682 SA ASI|686 SN AFR|688 RS EUR|690 SC AFR|694 SL AFR|' +
		'702 SG ASI|703 SK EUR|704 VN ASI|705 SI EUR|706 SO AFR|710 ZA AFR|716 ZW AFR|724 ES EUR|728 SS AFR|729 SD AFR|' +
		'732 EH AFR|740 SR SAM|748 SZ AFR|752 SE EUR|756 CH EUR|760 SY ASI|762 TJ ASI|764 TH ASI|768 TG AFR|776 TO OZE|' +
		'780 TT NAM|784 AE ASI|788 TN AFR|792 TR ASI|795 TM ASI|796 TC NAM|800 UG AFR|804 UA EUR|807 MK EUR|818 EG AFR|' +
		'826 GB EUR|831 GG EUR|832 JE EUR|833 IM EUR|834 TZ AFR|840 US NAM|850 VI NAM|854 BF AFR|858 UY SAM|860 UZ ASI|' +
		'862 VE SAM|876 WF OZE|882 WS OZE|887 YE ASI|894 ZM AFR'
	),
	/* Gebiete ohne eigenen ISO-Code oder mit doppeltem Code: Schlüssel = englischer Name in Natural Earth */
	sonder: {
		'Kosovo': { iso: 'XK', k: 'EUR' },
		'Somaliland': { k: 'AFR', de: 'Somaliland', en: 'Somaliland', es: 'Somalilandia' },
		'N. Cyprus': { k: 'ASI', de: 'Nordzypern', en: 'Northern Cyprus', es: 'Chipre del Norte' },
		'Indian Ocean Ter.': { k: 'OZE', zu: 'AU', de: 'Australische Territorien im Indischen Ozean', en: 'Australian Indian Ocean Territories', es: 'Territorios australianos del Océano Índico' },
		'Siachen Glacier': { k: 'ASI', de: 'Siachen-Gletscher', en: 'Siachen Glacier', es: 'Glaciar de Siachen' },
		'Ashmore and Cartier Is.': { k: 'OZE', zu: 'AU', de: 'Ashmore- und Cartierinseln', en: 'Ashmore and Cartier Islands', es: 'Islas Ashmore y Cartier' },
		/* abgetrennte Überseegebiete (siehe teilen) */
		'French Guiana': { iso: 'GF', k: 'SAM' },
		'Guadeloupe': { iso: 'GP', k: 'NAM' },
		'Martinique': { iso: 'MQ', k: 'NAM' },
		'Réunion': { iso: 'RE', k: 'AFR' },
		'Mayotte': { iso: 'YT', k: 'AFR' },
		'Caribbean Netherlands': { iso: 'BQ', k: 'NAM' },
		/* Inselgebiete ohne eigenen ISO-3166-1-Code, abgetrennt für die Wahl „Land mit Außengebieten“ */
		'Canary Islands': { iso: 'IC', k: 'AFR' },
		'Svalbard and Jan Mayen': { iso: 'SJ', k: 'EUR' },
		'Azores': { k: 'EUR', zu: 'PT', de: 'Azoren', en: 'Azores', es: 'Azores', fr: 'Açores', it: 'Azzorre', pt: 'Açores', nl: 'Azoren', da: 'Azorerne', sv: 'Azorerna', nb: 'Asorene', fi: 'Azorit', et: 'Assoorid', lv: 'Azoru salas', lt: 'Azorų salos', pl: 'Azory', cs: 'Azory', sk: 'Azory', sl: 'Azori', hu: 'Azori-szigetek', ro: 'Azore', hr: 'Azori', sq: 'Azoret', tr: 'Azorlar', el: 'Αζόρες', bg: 'Азорски острови', mk: 'Азорски Острови', sr: 'Азорска острва', uk: 'Азорські острови', ru: 'Азорские острова' },
		'Madeira': { k: 'AFR', zu: 'PT', de: 'Madeira', en: 'Madeira', es: 'Madeira', fr: 'Madère', it: 'Madera', pt: 'Madeira', nl: 'Madeira', da: 'Madeira', sv: 'Madeira', nb: 'Madeira', fi: 'Madeira', et: 'Madeira', lv: 'Madeira', lt: 'Madeira', pl: 'Madera', cs: 'Madeira', sk: 'Madeira', sl: 'Madeira', hu: 'Madeira', ro: 'Madeira', hr: 'Madeira', sq: 'Madeira', tr: 'Madeira', el: 'Μαδέρα', bg: 'Мадейра', mk: 'Мадеира', sr: 'Мадеира', uk: 'Мадейра', ru: 'Мадейра' },
		'Hawaii': { k: 'OZE', zu: 'US', de: 'Hawaii', en: 'Hawaii', es: 'Hawái', fr: 'Hawaï', it: 'Hawaii', pt: 'Havai', nl: 'Hawaï', da: 'Hawaii', sv: 'Hawaii', nb: 'Hawaii', fi: 'Havaiji', et: 'Hawaii', lv: 'Havaju salas', lt: 'Havajai', pl: 'Hawaje', cs: 'Havaj', sk: 'Havaj', sl: 'Havaji', hu: 'Hawaii', ro: 'Hawaii', hr: 'Havaji', sq: 'Havai', tr: 'Hawaii', el: 'Χαβάη', bg: 'Хавай', mk: 'Хаваи', sr: 'Хаваји', uk: 'Гаваї', ru: 'Гавайи' }
	},
	/*
	 * Natural Earth zählt diese Gebiete zum Mutterland. Gebiete mit eigenem
	 * ISO-3166-1-Code werden als eigene Fläche ihrem Kontinent zugeordnet
	 * (Französisch-Guayana → Südamerika). Kanaren, Azoren, Madeira, Hawaii und
	 * Spitzbergen werden ebenfalls abgetrennt, damit man ein Land mit oder ohne
	 * Außengebiete wählen kann. Mehrere Kästen mit demselben Namen ergeben eine Fläche.
	 * Kasten: [West, Süd, Ost, Nord] in Grad, geprüft wird der Schwerpunkt jedes Teilpolygons.
	 */
	teilen: {
		'France': [
			{ name: 'French Guiana', kasten: [ -55, 1, -51, 6.5 ] },
			{ name: 'Guadeloupe', kasten: [ -62, 15.7, -60.8, 16.7 ] },
			{ name: 'Martinique', kasten: [ -61.4, 14.2, -60.7, 15 ] },
			{ name: 'Réunion', kasten: [ 55, -21.6, 56, -20.7 ] },
			{ name: 'Mayotte', kasten: [ 44.8, -13.2, 45.5, -12.4 ] }
		],
		'Netherlands': [
			{ name: 'Caribbean Netherlands', kasten: [ -69, 11.8, -62.8, 17.8 ] }
		],
		'Spain': [
			{ name: 'Canary Islands', kasten: [ -18.5, 27.4, -13.2, 29.6 ] }
		],
		'Portugal': [
			{ name: 'Azores', kasten: [ -31.5, 36.8, -24.8, 40.1 ] },
			{ name: 'Madeira', kasten: [ -17.6, 29.9, -15.8, 33.3 ] }
		],
		'United States of America': [
			{ name: 'Hawaii', kasten: [ -179, 18.5, -154.5, 29 ] }
		],
		'Norway': [
			{ name: 'Svalbard and Jan Mayen', kasten: [ 10, 74, 35, 81.5 ] },
			{ name: 'Svalbard and Jan Mayen', kasten: [ -9.5, 70.5, -7.5, 71.5 ] }
		]
	},
	/*
	 * Abhängige Gebiete → Staat (ISO 3166-1 Alpha-2), für „Land mit Überseegebieten“
	 * und die politische Zuordnung zu Kontinenten.
	 */
	gehoert: (
		'IC ES|SJ NO|GF FR|GP FR|MQ FR|RE FR|YT FR|PF FR|NC FR|WF FR|PM FR|BL FR|MF FR|TF FR|' +
		'BQ NL|CW NL|AW NL|SX NL|GL DK|FO DK|AX FI|' +
		'FK GB|GS GB|IO GB|BM GB|VG GB|KY GB|TC GB|MS GB|AI GB|PN GB|SH GB|GG GB|JE GB|IM GB|' +
		'PR US|VI US|GU US|AS US|MP US|HK CN|MO CN|HM AU|NF AU|CK NZ|NU NZ'
	),
	/* Kürzere Namen, wo CLDR sehr lang ist */
	kurz: {
		de: { HK: 'Hongkong', MO: 'Macau', PS: 'Palästina', US: 'USA', GB: 'Vereinigtes Königreich' },
		en: { HK: 'Hong Kong', MO: 'Macao', PS: 'Palestine', US: 'United States' },
		es: { HK: 'Hong Kong', MO: 'Macao', PS: 'Palestina', US: 'Estados Unidos' }
	}
};
