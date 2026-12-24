/*!
 * Physikalis-Werkzeug „QR-Code-Generator“
 * Copyright (C) 2026 Physikalis (physikalis.de) – GPL-3.0-or-later
 *
 * Läuft vollständig im Browser, nichts wird übertragen.
 * QR-Code-Erzeugung: „QR Code Generator for JavaScript“ (qrcode-generator 2.0.4)
 * von Kazuhiko Arase, MIT-Lizenz, https://github.com/kazuhikoarase/qrcode-generator
 * „QR Code“ ist eine eingetragene Marke der DENSO WAVE INCORPORATED.
 */
( function () {
	'use strict';

	/* ================= Sprache (de, en, es) ================= */

	/* Deutsch ist die Grundsprache; die Tabelle ordnet jedem deutschen Text Englisch und Spanisch zu. */
	const UEBERSETZUNG = {
		"Link": [
			"Link",
			"Enlace"
		],
		"Webadresse": [
			"Web address",
			"Dirección web"
		],
		"Text": [
			"Text",
			"Texto"
		],
		"WLAN": [
			"Wi-Fi",
			"Wifi"
		],
		"Netzwerkname (SSID)": [
			"Network name (SSID)",
			"Nombre de la red (SSID)"
		],
		"Passwort": [
			"Password",
			"Contraseña"
		],
		"Verschlüsselung": [
			"Encryption",
			"Cifrado"
		],
		"WPA, WPA2 oder WPA3": [
			"WPA, WPA2 or WPA3",
			"WPA, WPA2 o WPA3"
		],
		"WEP (veraltet)": [
			"WEP (outdated)",
			"WEP (obsoleto)"
		],
		"ohne Passwort": [
			"no password",
			"sin contraseña"
		],
		"verstecktes Netzwerk": [
			"hidden network",
			"red oculta"
		],
		"WLAN ": [
			"Wi-Fi ",
			"Wifi "
		],
		"Visitenkarte": [
			"Contact card",
			"Tarjeta de contacto"
		],
		"Vorname": [
			"First name",
			"Nombre"
		],
		"Nachname": [
			"Last name",
			"Apellidos"
		],
		"Organisation oder Schule": [
			"Organization or school",
			"Organización o colegio"
		],
		"Funktion": [
			"Job title",
			"Cargo"
		],
		"Mobil": [
			"Mobile",
			"Celular"
		],
		"Telefon (dienstlich)": [
			"Phone (work)",
			"Teléfono (trabajo)"
		],
		"E-Mail": [
			"Email",
			"Correo electrónico"
		],
		"Webseite": [
			"Website",
			"Sitio web"
		],
		"Straße und Hausnummer": [
			"Street address",
			"Calle y número"
		],
		"PLZ": [
			"ZIP code",
			"Código postal"
		],
		"Ort": [
			"Location",
			"Ubicación"
		],
		"Ort#Anschrift": [
			"City",
			"Ciudad"
		],
		"Land": [
			"Country",
			"País"
		],
		"Notiz": [
			"Note",
			"Nota"
		],
		"Kontakt ": [
			"Contact ",
			"Contacto "
		],
		"An (E-Mail-Adresse)": [
			"To (email address)",
			"Para (correo electrónico)"
		],
		"Betreff": [
			"Subject",
			"Asunto"
		],
		"E-Mail ": [
			"Email ",
			"Correo "
		],
		"Telefon": [
			"Phone",
			"Teléfono"
		],
		"Telefonnummer (am besten mit +49 …)": [
			"Phone number (preferably with +1 …)",
			"Número de teléfono (mejor con +51 …)"
		],
		"Telefon ": [
			"Phone ",
			"Teléfono "
		],
		"Telefonnummer": [
			"Phone number",
			"Número de teléfono"
		],
		"Nachricht": [
			"Message",
			"Mensaje"
		],
		"Koordinaten (Breite, Länge), z. B. aus OpenStreetMap oder Google Maps kopiert": [
			"Coordinates (latitude, longitude), e.g. copied from OpenStreetMap or Google Maps",
			"Coordenadas (latitud, longitud), p. ej. copiadas de OpenStreetMap o Google Maps"
		],
		"Bitte zwei Zahlen angeben: Breite (−90 bis 90) und Länge (−180 bis 180).": [
			"Please enter two numbers: latitude (−90 to 90) and longitude (−180 to 180).",
			"Indica dos números: latitud (−90 a 90) y longitud (−180 a 180)."
		],
		"Viele Links → ZIP": [
			"Many links → ZIP",
			"Muchos enlaces → ZIP"
		],
		"Ein Link oder Text je Zeile": [
			"One link or text per line",
			"Un enlace o texto por línea"
		],
		"fehlendes https:// ergänzen": [
			"add missing https://",
			"añadir https:// si falta"
		],
		"Dateien im ZIP": [
			"Files in the ZIP",
			"Archivos en el ZIP"
		],
		"SVG und PNG": [
			"SVG and PNG",
			"SVG y PNG"
		],
		"nur SVG": [
			"SVG only",
			"solo SVG"
		],
		"nur PNG": [
			"PNG only",
			"solo PNG"
		],
		"Bild nicht lesbar": [
			"Image not readable",
			"Imagen ilegible"
		],
		"Aus der Zwischenablage einfügen": [
			"Paste from clipboard",
			"Pegar del portapapeles"
		],
		"Der Browser erlaubt das Einlesen nicht. Klicke ins Feld und füge mit Strg+V (Mac: ⌘+V) ein.": [
			"The browser does not allow reading the clipboard. Click into the field and paste with Ctrl+V (Mac: ⌘+V).",
			"El navegador no permite leer el portapapeles. Haz clic en el campo y pega con Ctrl+V (Mac: ⌘+V)."
		],
		"Logo entfernen": [
			"Remove logo",
			"Quitar logo"
		],
		"Das Bild ließ sich nicht lesen. Bitte PNG, JPG oder SVG verwenden.": [
			"The image could not be read. Please use PNG, JPG or SVG.",
			"No se pudo leer la imagen. Usa PNG, JPG o SVG."
		],
		"Gestaltung: Farben, Formen, Logo": [
			"Design: colors, shapes, logo",
			"Diseño: colores, formas, logo"
		],
		"Code": [
			"Code",
			"Código"
		],
		"Hintergrund": [
			"Background",
			"Fondo"
		],
		"Hintergrund durchsichtig": [
			"Transparent background",
			"Fondo transparente"
		],
		"Punkte": [
			"Dots",
			"Puntos"
		],
		"Quadrate": [
			"squares",
			"cuadrados"
		],
		"abgerundet": [
			"rounded",
			"redondeados"
		],
		"Kreise": [
			"circles",
			"círculos"
		],
		"Ecken": [
			"Corners",
			"Esquinas"
		],
		"eckig": [
			"square",
			"rectas"
		],
		"rund": [
			"round",
			"redondas"
		],
		"Logo in der Mitte": [
			"Logo in the center",
			"Logo en el centro"
		],
		"Logogröße": [
			"Logo size",
			"Tamaño del logo"
		],
		"Das Logo bleibt auf deinem Gerät. Mit Logo stellt das Werkzeug die Fehlerkorrektur auf H (30 %), damit der Code lesbar bleibt.": [
			"The logo stays on your device. With a logo, the tool sets error correction to H (30 %) so the code stays readable.",
			"El logo se queda en tu dispositivo. Con logo, la herramienta pone la corrección de errores en H (30 %) para que el código siga siendo legible."
		],
		"automatisch (M; lange Inhalte L; mit Logo H)": [
			"automatic (M; long content L; with logo H)",
			"automática (M; contenido largo L; con logo H)"
		],
		"Erweitert: Fehlerkorrektur, Größe, Rand": [
			"Advanced: error correction, size, margin",
			"Avanzado: corrección de errores, tamaño, margen"
		],
		"Fehlerkorrektur": [
			"Error correction",
			"Corrección de errores"
		],
		"PNG-Größe": [
			"PNG size",
			"Tamaño del PNG"
		],
		"ca. 500 px": [
			"approx. 500 px",
			"aprox. 500 px"
		],
		"ca. 1000 px": [
			"approx. 1000 px",
			"aprox. 1000 px"
		],
		"ca. 2000 px": [
			"approx. 2000 px",
			"aprox. 2000 px"
		],
		"SVG-Druckgröße": [
			"SVG print size",
			"Tamaño de impresión del SVG"
		],
		"Rand (Ruhezone)": [
			"Margin (quiet zone)",
			"Margen (zona de silencio)"
		],
		"Standard (4 Module)": [
			"standard (4 modules)",
			"estándar (4 módulos)"
		],
		"schmal (2 Module)": [
			"narrow (2 modules)",
			"estrecho (2 módulos)"
		],
		"ohne": [
			"none",
			"sin margen"
		],
		"Höhere Fehlerkorrektur: Der Code bleibt trotz Knick, Fleck oder Logo lesbar, wird aber dichter. Ohne Rand braucht der Code beim Einfügen einen hellen Bereich drumherum.": [
			"Higher error correction: the code stays readable despite a crease, stain or logo, but becomes denser. Without a margin, the code needs a light area around it where you insert it.",
			"Mayor corrección de errores: el código sigue siendo legible pese a dobleces, manchas o un logo, pero se vuelve más denso. Sin margen, el código necesita una zona clara alrededor donde lo insertes."
		],
		"Vorschau des QR-Codes": [
			"QR code preview",
			"Vista previa del código QR"
		],
		"SVG speichern": [
			"Save SVG",
			"Guardar SVG"
		],
		"PNG speichern": [
			"Save PNG",
			"Guardar PNG"
		],
		"SVG kopieren": [
			"Copy SVG",
			"Copiar SVG"
		],
		"Als Vektorgrafik kopieren: bleibt in jeder Größe scharf": [
			"Copy as vector graphic: stays sharp at any size",
			"Copiar como gráfico vectorial: nítido en cualquier tamaño"
		],
		"PNG kopieren": [
			"Copy PNG",
			"Copiar PNG"
		],
		"Als Rastergrafik (Pixelbild) kopieren": [
			"Copy as raster graphic (pixel image)",
			"Copiar como imagen de mapa de bits (píxeles)"
		],
		"ZIP herunterladen": [
			"Download ZIP",
			"Descargar ZIP"
		],
		"Füge oben deine Links ein, einen je Zeile.": [
			"Paste your links above, one per line.",
			"Pega tus enlaces arriba, uno por línea."
		],
		"Hier erscheint dein QR-Code.": [
			"Your QR code appears here.",
			"Aquí aparece tu código QR."
		],
		"Zu viel Inhalt für einen QR-Code.": [
			"Too much content for one QR code.",
			"Demasiado contenido para un código QR."
		],
		"Kürze den Text oder wähle unter „Erweitert“ eine niedrigere Fehlerkorrektur.": [
			"Shorten the text or choose a lower error correction under “Advanced”.",
			"Acorta el texto o elige una corrección de errores menor en «Avanzado»."
		],
		". Dichter Code: mindestens 4 cm groß drucken oder den Inhalt kürzen.": [
			". Dense code: print it at least 4 cm (1.6 in) wide or shorten the content.",
			". Código denso: imprímelo de al menos 4 cm o acorta el contenido."
		],
		"Heller Code auf dunklem Grund: Viele Scanner lesen das nicht. Besser dunkel auf hell.": [
			"Light code on a dark background: many scanners cannot read that. Dark on light is better.",
			"Código claro sobre fondo oscuro: muchos lectores no lo leen. Mejor oscuro sobre claro."
		],
		"Wenig Kontrast zwischen Code und Hintergrund. Bitte mit dem Handy testen.": [
			"Low contrast between code and background. Please test with your phone.",
			"Poco contraste entre código y fondo. Pruébalo con el celular."
		],
		"Als Vektorgrafik (SVG) kopiert. In PowerPoint, Word oder Inkscape mit Strg+V einfügen. Klappt das nicht, „SVG speichern“ nutzen.": [
			"Copied as vector graphic (SVG). Paste into PowerPoint, Word or Inkscape with Ctrl+V. If that does not work, use “Save SVG”.",
			"Copiado como gráfico vectorial (SVG). Pégalo en PowerPoint, Word o Inkscape con Ctrl+V. Si no funciona, usa «Guardar SVG»."
		],
		"Dieser Browser kann keine Vektorgrafik in die Zwischenablage legen. Kopiert ist der SVG-Quelltext (für Inkscape oder Webseiten). Für Office bitte „SVG speichern“ nutzen.": [
			"This browser cannot put a vector graphic on the clipboard. The SVG source code was copied (for Inkscape or web pages). For Office, please use “Save SVG”.",
			"Este navegador no puede poner un gráfico vectorial en el portapapeles. Se copió el código fuente SVG (para Inkscape o páginas web). Para Office usa «Guardar SVG»."
		],
		"Höchstens 1000 Zeilen auf einmal.": [
			"At most 1000 lines at once.",
			"Como máximo 1000 líneas a la vez."
		],
		"  (zu lang, kein Code erzeugt)": [
			"  (too long, no code created)",
			"  (demasiado largo, sin código)"
		],
		"Liste.txt": [
			"List.txt",
			"Lista.txt"
		],
		"Quellen und Lizenzen": [
			"Sources and licenses",
			"Fuentes y licencias"
		],
		"QR-Code-Erzeugung: „QR Code Generator for JavaScript“ (qrcode-generator 2.0.4) von Kazuhiko Arase, © 2009, ": [
			"QR code generation: “QR Code Generator for JavaScript” (qrcode-generator 2.0.4) by Kazuhiko Arase, © 2009, ",
			"Generación del código QR: «QR Code Generator for JavaScript» (qrcode-generator 2.0.4) de Kazuhiko Arase, © 2009, "
		],
		"MIT-Lizenz": [
			"MIT License",
			"licencia MIT"
		],
		"„QR Code“ ist eine eingetragene Marke der DENSO WAVE INCORPORATED.": [
			"“QR Code” is a registered trademark of DENSO WAVE INCORPORATED.",
			"«QR Code» es una marca registrada de DENSO WAVE INCORPORATED."
		],
		"Formate: Visitenkarte als vCard 3.0 nach ": [
			"Formats: contact card as vCard 3.0 per ",
			"Formatos: tarjeta de contacto como vCard 3.0 según "
		],
		"; WLAN nach der Formatbeschreibung des ZXing-Projekts (": [
			"; Wi-Fi per the format description of the ZXing project (",
			"; wifi según la descripción de formato del proyecto ZXing ("
		],
		"); Ort als geo-URI nach ": [
			"); location as geo URI per ",
			"); ubicación como URI geo según "
		],
		"; E-Mail nach ": [
			"; email per ",
			"; correo según "
		],
		"; Telefon nach ": [
			"; phone per ",
			"; teléfono según "
		],
		"Dieses Werkzeug: © 2026 Physikalis (physikalis.de), ": [
			"This tool: © 2026 Physikalis (physikalis.de), ",
			"Esta herramienta: © 2026 Physikalis (physikalis.de), "
		],
		". Die erzeugten QR-Codes gehören dir und sind frei verwendbar.": [
			". The QR codes you create belong to you and are free to use.",
			". Los códigos QR que generes son tuyos y puedes usarlos libremente."
		],
		"Tipp: Ein weiterer sehr guter, kostenloser und datenschutzfreundlicher QR-Code-Generator ist der ": [
			"Tip: another very good, free and privacy-friendly QR code generator is the ",
			"Consejo: otro generador de códigos QR muy bueno, gratuito y respetuoso con la privacidad es el "
		],
		"QR-Code-Generator der TU Chemnitz": [
			"QR code generator of TU Chemnitz (in German)",
			"generador de códigos QR de la TU Chemnitz (en alemán)"
		],
		"Art des Inhalts": [
			"Type of content",
			"Tipo de contenido"
		],
		"Inhalt im Code (bei vielen Links: Liste)": [
			"Content in the code (for many links: list)",
			"Contenido del código (con muchos enlaces: lista)"
		],
		"Alles entsteht in deinem Browser. Es werden keine Daten übertragen oder gespeichert.": [
			"Everything is created in your browser. No data is transmitted or stored.",
			"Todo se genera en tu navegador. No se transmite ni se guarda ningún dato."
		],
		"{0} × {0} Module · Fehlerkorrektur {1} · {2} Zeichen": [
			"{0} × {0} modules · error correction {1} · {2} characters",
			"{0} × {0} módulos · corrección de errores {1} · {2} caracteres"
		],
		"Vorschau: Code 1 von {0}": [
			"Preview: code 1 of {0}",
			"Vista previa: código 1 de {0}"
		],
		"Als Rastergrafik (PNG, {0} × {0} px) kopiert. In Word, PowerPoint oder OneNote mit Strg+V einfügen.": [
			"Copied as raster graphic (PNG, {0} × {0} px). Paste into Word, PowerPoint or OneNote with Ctrl+V.",
			"Copiado como imagen de mapa de bits (PNG, {0} × {0} px). Pégalo en Word, PowerPoint u OneNote con Ctrl+V."
		],
		"Kopieren ist hier nicht möglich. Bitte „{0} speichern“ nutzen.": [
			"Copying is not possible here. Please use “Save {0}”.",
			"Aquí no se puede copiar. Usa «Guardar {0}»."
		],
		"Erzeuge Code {0} von {1} …": [
			"Creating code {0} of {1} …",
			"Generando código {0} de {1} …"
		],
		"Fertig. Zu lang für einen QR-Code waren die Zeilen {0}; sie stehen ohne Code in der Liste.": [
			"Done. Lines {0} were too long for a QR code; they are in the list without a code.",
			"Listo. Las líneas {0} eran demasiado largas para un código QR; figuran en la lista sin código."
		],
		"Fertig: {0} Code und Liste.txt im ZIP.": [
			"Done: {0} code and List.txt in the ZIP.",
			"Listo: {0} código y Lista.txt en el ZIP."
		],
		"Fertig: {0} Codes und Liste.txt im ZIP.": [
			"Done: {0} codes and List.txt in the ZIP.",
			"Listo: {0} códigos y Lista.txt en el ZIP."
		],
		"{0} Code": [
			"{0} code",
			"{0} código"
		],
		"{0} Codes": [
			"{0} codes",
			"{0} códigos"
		]
	};
	let SPRACHE = 'de';
	function _( s ) {
		if ( SPRACHE === 'de' || ! UEBERSETZUNG[ s ] ) {
			return s.split( '#' )[ 0 ]; /* „Text#Zusammenhang“ trennt gleich lautende deutsche Texte */
		}
		return UEBERSETZUNG[ s ][ SPRACHE === 'es' ? 1 : 0 ];
	}
	function f( vorlage, ...werte ) {
		return vorlage.replace( /\{(\d)\}/g, ( m, i ) => werte[ +i ] );
	}

	/* ================= Inhalte ================= */

	/* Sonderzeichen im WLAN-Format maskieren (ZXing „Barcode Contents“: \ ; , : ") */
	function wlanMaske( s ) {
		return String( s ).replace( /([\\;,:"])/g, '\\$1' );
	}
	/* Werte in vCard 3.0 maskieren (RFC 2426, Abschnitt 4: \ , ; und Zeilenumbruch) */
	function vMaske( s ) {
		return String( s ).replace( /\\/g, '\\\\' ).replace( /\r?\n/g, '\\n' ).replace( /([,;])/g, '\\$1' );
	}
	/* Fehlendes https:// vor Webadressen ergänzen */
	function linkErgaenzen( s ) {
		s = String( s ).trim();
		if ( ! s || /^[a-z][a-z0-9+.-]*:(?!\d)/i.test( s ) ) {
			return s;
		}
		if ( /^[^\s@/]+\.[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test( s ) ) {
			return 'https://' + s;
		}
		return s;
	}
	function telefon( s ) {
		return String( s ).replace( /\(0\)/g, '' ).replace( /[^\d+]/g, '' );
	}
	function koordinaten( s ) {
		const z = String( s ).replace( /[−–]/g, '-' ).match( /-?\d+(?:[.,]\d+)?/g );
		if ( ! z || z.length !== 2 ) {
			return null;
		}
		const [ b, l ] = z.map( ( t ) => parseFloat( t.replace( ',', '.' ) ) );
		if ( Math.abs( b ) > 90 || Math.abs( l ) > 180 ) {
			return null;
		}
		return [ b, l ];
	}
	function kurz( s, n ) {
		s = String( s ).replace( /^https?:\/\//i, '' ).replace( /[\\/:*?"<>|#%&{}$!'@+`=]+/g, ' ' ).replace( /\s+/g, ' ' ).trim();
		return s.slice( 0, n || 40 ).trim();
	}

	let TYPEN = [];
	const typenBauen = () => [
		{
			id: 'link', name: _( 'Link' ),
			felder: [ { n: 'url', label: _( 'Webadresse' ), typ: 'url', ph: 'physikalis.de', voll: true } ],
			inhalt: ( w ) => linkErgaenzen( w.url || '' ),
			datei: ( w ) => kurz( w.url ) || _( 'Link' ),
		},
		{
			id: 'text', name: _( 'Text' ),
			felder: [ { n: 'text', label: _( 'Text' ), typ: 'textarea', voll: true } ],
			inhalt: ( w ) => w.text || '',
			datei: () => _( 'Text' ),
		},
		{
			id: 'wlan', name: _( 'WLAN' ),
			felder: [
				{ n: 'ssid', label: _( 'Netzwerkname (SSID)' ) },
				{ n: 'pw', label: _( 'Passwort' ) },
				{ n: 'sich', label: _( 'Verschlüsselung' ), typ: 'select', opt: [ [ 'WPA', _( 'WPA, WPA2 oder WPA3' ) ], [ 'WEP', _( 'WEP (veraltet)' ) ], [ 'nopass', _( 'ohne Passwort' ) ] ] },
				{ n: 'versteckt', label: _( 'verstecktes Netzwerk' ), typ: 'check' },
			],
			inhalt: ( w ) => {
				if ( ! w.ssid ) {
					return '';
				}
				const t = w.sich || 'WPA';
				return 'WIFI:T:' + t + ';S:' + wlanMaske( w.ssid ) + ';' +
					( t !== 'nopass' && w.pw ? 'P:' + wlanMaske( w.pw ) + ';' : '' ) +
					( w.versteckt ? 'H:true;' : '' ) + ';';
			},
			datei: ( w ) => _( 'WLAN ' ) + kurz( w.ssid || '' ),
		},
		{
			id: 'kontakt', name: _( 'Visitenkarte' ),
			felder: [
				{ n: 'vor', label: _( 'Vorname' ) }, { n: 'nach', label: _( 'Nachname' ) },
				{ n: 'org', label: _( 'Organisation oder Schule' ) }, { n: 'titel', label: _( 'Funktion' ) },
				{ n: 'mobil', label: _( 'Mobil' ), typ: 'tel' }, { n: 'tel', label: _( 'Telefon (dienstlich)' ), typ: 'tel' },
				{ n: 'mail', label: _( 'E-Mail' ), typ: 'email' }, { n: 'web', label: _( 'Webseite' ), typ: 'url' },
				{ n: 'str', label: _( 'Straße und Hausnummer' ) }, { n: 'plz', label: _( 'PLZ' ) },
				{ n: 'ort', label: _( 'Ort#Anschrift' ) }, { n: 'land', label: _( 'Land' ) },
				{ n: 'notiz', label: _( 'Notiz' ), typ: 'textarea', voll: true },
			],
			inhalt: ( w ) => {
				const name = [ w.vor, w.nach ].filter( Boolean ).join( ' ' );
				if ( ! name && ! w.org ) {
					return '';
				}
				const z = [ 'BEGIN:VCARD', 'VERSION:3.0' ];
				z.push( 'N:' + vMaske( w.nach || '' ) + ';' + vMaske( w.vor || '' ) + ';;;' );
				z.push( 'FN:' + vMaske( name || w.org ) );
				if ( w.org ) z.push( 'ORG:' + vMaske( w.org ) );
				if ( w.titel ) z.push( 'TITLE:' + vMaske( w.titel ) );
				if ( w.mobil ) z.push( 'TEL;TYPE=CELL:' + w.mobil.trim() );
				if ( w.tel ) z.push( 'TEL;TYPE=WORK,VOICE:' + w.tel.trim() );
				if ( w.mail ) z.push( 'EMAIL;TYPE=INTERNET:' + w.mail.trim() );
				if ( w.web ) z.push( 'URL:' + linkErgaenzen( w.web ) );
				if ( w.str || w.plz || w.ort || w.land ) {
					z.push( 'ADR;TYPE=WORK:;;' + [ w.str, w.ort, '', w.plz, w.land ].map( ( t ) => vMaske( t || '' ) ).join( ';' ) );
				}
				if ( w.notiz ) z.push( 'NOTE:' + vMaske( w.notiz ) );
				z.push( 'END:VCARD' );
				return z.join( '\r\n' );
			},
			datei: ( w ) => _( 'Kontakt ' ) + kurz( [ w.vor, w.nach ].filter( Boolean ).join( ' ' ) || w.org || '' ),
		},
		{
			id: 'mail', name: _( 'E-Mail' ),
			felder: [
				{ n: 'an', label: _( 'An (E-Mail-Adresse)' ), typ: 'email' }, { n: 'betreff', label: _( 'Betreff' ) },
				{ n: 'text', label: _( 'Text' ), typ: 'textarea', voll: true },
			],
			inhalt: ( w ) => {
				if ( ! w.an ) {
					return '';
				}
				const p = [];
				if ( w.betreff ) p.push( 'subject=' + encodeURIComponent( w.betreff ) );
				if ( w.text ) p.push( 'body=' + encodeURIComponent( w.text.replace( /\r?\n/g, '\r\n' ) ) ); /* RFC 6068: Zeilenumbruch als %0D%0A */
				return 'mailto:' + w.an.trim() + ( p.length ? '?' + p.join( '&' ) : '' );
			},
			datei: ( w ) => _( 'E-Mail ' ) + kurz( w.an || '' ),
		},
		{
			id: 'tel', name: _( 'Telefon' ),
			felder: [ { n: 'nr', label: _( 'Telefonnummer (am besten mit +49 …)' ), typ: 'tel' } ],
			inhalt: ( w ) => ( telefon( w.nr || '' ) ? 'tel:' + telefon( w.nr ) : '' ),
			datei: ( w ) => _( 'Telefon ' ) + telefon( w.nr || '' ),
		},
		{
			id: 'sms', name: 'SMS',
			felder: [ { n: 'nr', label: _( 'Telefonnummer' ), typ: 'tel' }, { n: 'text', label: _( 'Nachricht' ), typ: 'textarea', voll: true } ],
			inhalt: ( w ) => ( telefon( w.nr || '' ) ? 'SMSTO:' + telefon( w.nr ) + ':' + ( w.text || '' ) : '' ),
			datei: ( w ) => 'SMS ' + telefon( w.nr || '' ),
		},
		{
			id: 'ort', name: _( 'Ort' ),
			felder: [ { n: 'koord', label: _( 'Koordinaten (Breite, Länge), z. B. aus OpenStreetMap oder Google Maps kopiert' ), ph: '-12.0931, -77.0465', voll: true } ],
			inhalt: ( w ) => {
				const k = koordinaten( w.koord || '' );
				return k ? 'geo:' + k[ 0 ] + ',' + k[ 1 ] : '';
			},
			pruefen: ( w ) => ( w.koord && ! koordinaten( w.koord ) ? _( 'Bitte zwei Zahlen angeben: Breite (−90 bis 90) und Länge (−180 bis 180).' ) : '' ),
			datei: () => _( 'Ort' ),
		},
		{
			id: 'stapel', name: _( 'Viele Links → ZIP' ), stapel: true,
			felder: [
				{ n: 'liste', label: _( 'Ein Link oder Text je Zeile' ), typ: 'textarea', zeilen: 9, voll: true, ph: 'https://physikalis.de/…\nhttps://www.youtube.com/@Physikalis\n…' },
				{ n: 'https', label: _( 'fehlendes https:// ergänzen' ), typ: 'check', start: true },
				{ n: 'format', label: _( 'Dateien im ZIP' ), typ: 'select', opt: [ [ 'beide', _( 'SVG und PNG' ) ], [ 'svg', _( 'nur SVG' ) ], [ 'png', _( 'nur PNG' ) ] ] },
			],
			zeilen: ( w ) => String( w.liste || '' ).split( /\r?\n/ ).map( ( z ) => z.trim() ).filter( Boolean )
				.map( ( z ) => ( w.https !== false ? linkErgaenzen( z ) : z ) ),
		},
	];

	/* ================= QR-Code und Geometrie ================= */

	function qrErzeugen( text, stufe ) {
		const q = window.qrcode( 0, stufe );
		q.addData( text, 'Byte' );
		q.make();
		return q;
	}

	const z3 = ( v ) => +v.toFixed( 3 );
	function rr( x, y, b, h, r ) {
		if ( r <= 0 ) {
			return 'M' + z3( x ) + ' ' + z3( y ) + 'h' + z3( b ) + 'v' + z3( h ) + 'h' + z3( -b ) + 'z';
		}
		return 'M' + z3( x + r ) + ' ' + z3( y ) + 'h' + z3( b - 2 * r ) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r +
			'v' + z3( h - 2 * r ) + 'a' + r + ' ' + r + ' 0 0 1 ' + -r + ' ' + r +
			'h' + z3( -( b - 2 * r ) ) + 'a' + r + ' ' + r + ' 0 0 1 ' + -r + ' ' + -r +
			'v' + z3( -( h - 2 * r ) ) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + -r + 'z';
	}
	function kreis( cx, cy, r ) {
		return 'M' + z3( cx - r ) + ' ' + z3( cy ) + 'a' + r + ' ' + r + ' 0 1 0 ' + z3( 2 * r ) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + z3( -2 * r ) + ' 0z';
	}
	function auge( x, y, art ) {
		if ( art === 'rund' ) {
			return kreis( x + 3.5, y + 3.5, 3.5 ) + kreis( x + 3.5, y + 3.5, 2.5 ) + kreis( x + 3.5, y + 3.5, 1.5 );
		}
		if ( art === 'weich' ) {
			return rr( x, y, 7, 7, 2 ) + rr( x + 1, y + 1, 5, 5, 1.4 ) + rr( x + 2, y + 2, 3, 3, 0.9 );
		}
		return rr( x, y, 7, 7, 0 ) + rr( x + 1, y + 1, 5, 5, 0 ) + rr( x + 2, y + 2, 3, 3, 0 );
	}

	/* Alle Formen in Moduleinheiten als ein Pfad (Füllregel evenodd) */
	function geometrie( q, g ) {
		const n = q.getModuleCount();
		const r = g.rand;
		const s = n + 2 * r;
		const finder = ( y, x ) => ( y < 7 && x < 7 ) || ( y < 7 && x >= n - 7 ) || ( y >= n - 7 && x < 7 );
		let frei = null;
		if ( g.logo ) {
			let k = Math.ceil( n * g.logoAnteil );
			if ( k % 2 === 0 ) {
				k += 1; /* n ist ungerade, so bleibt das Logo mittig */
			}
			const a = ( n - k ) / 2;
			frei = { a, b: a + k };
		}
		const dunkel = ( y, x ) => q.isDark( y, x ) && ! finder( y, x ) &&
			! ( frei && y >= frei.a && y < frei.b && x >= frei.a && x < frei.b );
		let d = '';
		for ( let y = 0; y < n; y++ ) {
			if ( g.form === 'kreis' ) {
				for ( let x = 0; x < n; x++ ) {
					if ( dunkel( y, x ) ) {
						d += kreis( x + r + 0.5, y + r + 0.5, 0.46 );
					}
				}
				continue;
			}
			let x = 0;
			while ( x < n ) {
				if ( ! dunkel( y, x ) ) {
					x++;
					continue;
				}
				let e = x;
				while ( e < n && dunkel( y, e ) ) {
					e++;
				}
				d += g.form === 'weich' ? rr( x + r, y + r + 0.05, e - x, 0.9, 0.45 ) : rr( x + r, y + r, e - x, 1, 0 );
				x = e;
			}
		}
		[ [ 0, 0 ], [ 0, n - 7 ], [ n - 7, 0 ] ].forEach( ( [ fy, fx ] ) => {
			d += auge( fx + r, fy + r, g.ecken );
		} );
		return { n, s, d, frei: frei ? { x: frei.a + r, w: frei.b - frei.a } : null };
	}

	function logoBox( geo, logo ) {
		const L = geo.frei;
		const box = L.w - 1;
		const f = Math.min( box / logo.w, box / logo.h );
		const bw = logo.w * f;
		const bh = logo.h * f;
		return { x: L.x + 0.5 + ( box - bw ) / 2, y: L.x + 0.5 + ( box - bh ) / 2, b: bw, h: bh };
	}

	function svgText( geo, g, mm ) {
		const s = geo.s;
		let o = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + s + ' ' + s +
			'" width="' + mm + 'mm" height="' + mm + 'mm">';
		if ( ! g.transparent ) {
			o += '<rect width="' + s + '" height="' + s + '" fill="' + g.bg + '"/>';
		}
		o += '<path fill="' + g.fg + '" fill-rule="evenodd"' + ( g.form === 'quadrat' ? ' shape-rendering="crispEdges"' : '' ) + ' d="' + geo.d + '"/>';
		if ( geo.frei && g.logo ) {
			const L = geo.frei;
			const k = logoBox( geo, g.logo );
			o += '<rect x="' + L.x + '" y="' + L.x + '" width="' + L.w + '" height="' + L.w + '" rx="1" fill="' + ( g.transparent ? '#ffffff' : g.bg ) + '"/>';
			o += '<image x="' + z3( k.x ) + '" y="' + z3( k.y ) + '" width="' + z3( k.b ) + '" height="' + z3( k.h ) + '" xlink:href="' + g.logo.svgSrc + '"/>';
		}
		return o + '</svg>';
	}

	function leinwand( geo, g, zielPx ) {
		const m = Math.max( 1, Math.floor( zielPx / geo.s ) );
		const px = m * geo.s;
		const c = document.createElement( 'canvas' );
		c.width = c.height = px;
		const x = c.getContext( '2d' );
		if ( ! g.transparent ) {
			x.fillStyle = g.bg;
			x.fillRect( 0, 0, px, px );
		}
		x.scale( m, m );
		x.fillStyle = g.fg;
		x.fill( new Path2D( geo.d ), 'evenodd' );
		if ( geo.frei && g.logo ) {
			const L = geo.frei;
			x.fillStyle = g.transparent ? '#ffffff' : g.bg;
			x.fill( new Path2D( rr( L.x, L.x, L.w, L.w, 1 ) ) );
			const k = logoBox( geo, g.logo );
			x.imageSmoothingQuality = 'high';
			x.drawImage( g.logo.bild, k.x, k.y, k.b, k.h );
		}
		return c;
	}
	const pngBlob = ( c ) => new Promise( ( ok ) => c.toBlob( ok, 'image/png' ) );

	/* ================= ZIP (ohne Kompression) ================= */

	const CRC = ( () => {
		const t = new Uint32Array( 256 );
		for ( let i = 0; i < 256; i++ ) {
			let c = i;
			for ( let k = 0; k < 8; k++ ) {
				c = c & 1 ? 0xedb88320 ^ ( c >>> 1 ) : c >>> 1;
			}
			t[ i ] = c >>> 0;
		}
		return t;
	} )();
	function crc32( b ) {
		let c = 0xffffffff;
		for ( let i = 0; i < b.length; i++ ) {
			c = CRC[ ( c ^ b[ i ] ) & 255 ] ^ ( c >>> 8 );
		}
		return ( c ^ 0xffffffff ) >>> 0;
	}
	function zipBauen( dateien ) {
		const enc = new TextEncoder();
		const jetzt = new Date();
		const zeit = ( jetzt.getHours() << 11 ) | ( jetzt.getMinutes() << 5 ) | ( jetzt.getSeconds() >> 1 );
		const datum = ( ( jetzt.getFullYear() - 1980 ) << 9 ) | ( ( jetzt.getMonth() + 1 ) << 5 ) | jetzt.getDate();
		const teile = [];
		const zentral = [];
		let ab = 0;
		let zl = 0;
		dateien.forEach( ( f ) => {
			const name = enc.encode( f.name );
			const n = f.daten.length;
			const crc = crc32( f.daten );
			const k = new DataView( new ArrayBuffer( 30 ) );
			k.setUint32( 0, 0x04034b50, true );
			k.setUint16( 4, 20, true );
			k.setUint16( 6, 0x0800, true ); /* Dateinamen in UTF-8 */
			k.setUint16( 10, zeit, true );
			k.setUint16( 12, datum, true );
			k.setUint32( 14, crc, true );
			k.setUint32( 18, n, true );
			k.setUint32( 22, n, true );
			k.setUint16( 26, name.length, true );
			teile.push( new Uint8Array( k.buffer ), name, f.daten );
			const z = new DataView( new ArrayBuffer( 46 ) );
			z.setUint32( 0, 0x02014b50, true );
			z.setUint16( 4, 20, true );
			z.setUint16( 6, 20, true );
			z.setUint16( 8, 0x0800, true );
			z.setUint16( 12, zeit, true );
			z.setUint16( 14, datum, true );
			z.setUint32( 16, crc, true );
			z.setUint32( 20, n, true );
			z.setUint32( 24, n, true );
			z.setUint16( 28, name.length, true );
			z.setUint32( 42, ab, true );
			zentral.push( new Uint8Array( z.buffer ), name );
			zl += 46 + name.length;
			ab += 30 + name.length + n;
		} );
		const e = new DataView( new ArrayBuffer( 22 ) );
		e.setUint32( 0, 0x06054b50, true );
		e.setUint16( 8, dateien.length, true );
		e.setUint16( 10, dateien.length, true );
		e.setUint32( 12, zl, true );
		e.setUint32( 16, ab, true );
		return new Blob( [ ...teile, ...zentral, new Uint8Array( e.buffer ) ], { type: 'application/zip' } );
	}

	function speichern( blob, name ) {
		const a = document.createElement( 'a' );
		a.href = URL.createObjectURL( blob );
		a.download = name;
		document.body.appendChild( a );
		a.click();
		a.remove();
		setTimeout( () => URL.revokeObjectURL( a.href ), 4000 );
	}

	/* ================= Farben ================= */

	function leuchtdichte( hex ) {
		const v = [ 1, 3, 5 ].map( ( i ) => parseInt( hex.substr( i, 2 ), 16 ) / 255 )
			.map( ( c ) => ( c <= 0.03928 ? c / 12.92 : Math.pow( ( c + 0.055 ) / 1.055, 2.4 ) ) );
		return 0.2126 * v[ 0 ] + 0.7152 * v[ 1 ] + 0.0722 * v[ 2 ];
	}

	/* ================= Logo ================= */

	function logoLaden( datei ) {
		return new Promise( ( ok, fehler ) => {
			const leser = new FileReader();
			leser.onerror = fehler;
			leser.onload = () => {
				const roh = new Image();
				roh.onerror = () => fehler( new Error( _( 'Bild nicht lesbar' ) ) );
				roh.onload = () => {
					const w = roh.naturalWidth || 512;
					const h = roh.naturalHeight || 512;
					const f = Math.min( 1, 512 / Math.max( w, h ) );
					const c = document.createElement( 'canvas' );
					c.width = Math.max( 1, Math.round( w * f ) );
					c.height = Math.max( 1, Math.round( h * f ) );
					c.getContext( '2d' ).drawImage( roh, 0, 0, c.width, c.height );
					const raster = c.toDataURL( 'image/png' );
					const bild = new Image();
					bild.onload = () => ok( {
						name: datei.name,
						w: c.width,
						h: c.height,
						bild,
						svgSrc: datei.type === 'image/svg+xml' ? leser.result : raster,
					} );
					bild.src = raster;
				};
				roh.src = leser.result;
			};
			leser.readAsDataURL( datei );
		} );
	}

	/* ================= Oberfläche ================= */

	let zaehler = 0;
	function h( tag, attr, ...kinder ) {
		const e = document.createElement( tag );
		Object.entries( attr || {} ).forEach( ( [ k, v ] ) => {
			if ( v === false || v == null ) {
				return;
			}
			if ( k.startsWith( 'on' ) ) {
				e.addEventListener( k.slice( 2 ), v );
			} else if ( k === 'text' ) {
				e.textContent = v;
			} else {
				e.setAttribute( k, v === true ? '' : v );
			}
		} );
		kinder.flat().forEach( ( k ) => k != null && e.append( k ) );
		return e;
	}

	function aufbauen( wurzel ) {
		const id = 'phqr' + ++zaehler;
		const werte = {};
		TYPEN.forEach( ( t ) => {
			werte[ t.id ] = {};
			t.felder.forEach( ( f ) => {
				if ( f.start !== undefined ) {
					werte[ t.id ][ f.n ] = f.start;
				}
			} );
		} );
		const g = {
			fg: '#000000', bg: '#ffffff', transparent: false, form: 'quadrat', ecken: 'eckig',
			logo: null, logoAnteil: 0.2, stufe: 'auto', rand: 4, px: 1024, mm: 40,
		};
		let typ = TYPEN[ 0 ];
		let aktuell = null; /* { text, q, geo, stufe } */

		/* --- Eingabe --- */
		const typKnoepfe = TYPEN.map( ( t ) => h( 'button', {
			type: 'button', 'aria-pressed': t === typ ? 'true' : 'false', text: t.name,
			onclick: () => {
				typ = t;
				typKnoepfe.forEach( ( k, i ) => k.setAttribute( 'aria-pressed', TYPEN[ i ] === t ? 'true' : 'false' ) );
				felderBauen();
				aktualisieren();
			},
		} ) );
		const felder = h( 'div', { class: 'ph-qr-felder' } );

		function feldBauen( f ) {
			const fid = id + '-' + typ.id + '-' + f.n;
			const w = werte[ typ.id ];
			const setzen = ( v ) => {
				w[ f.n ] = v;
				aktualisieren();
			};
			if ( f.typ === 'check' ) {
				return h( 'div', { class: 'ph-qr-feld ph-qr-haken' + ( f.voll ? ' voll' : '' ) },
					h( 'input', { type: 'checkbox', id: fid, checked: !! w[ f.n ], onchange: ( e ) => setzen( e.target.checked ) } ),
					h( 'label', { for: fid, text: f.label } ) );
			}
			let e;
			if ( f.typ === 'select' ) {
				e = h( 'select', { id: fid, onchange: ( ev ) => setzen( ev.target.value ) },
					f.opt.map( ( [ v, t ] ) => h( 'option', { value: v, selected: ( w[ f.n ] || f.opt[ 0 ][ 0 ] ) === v, text: t } ) ) );
			} else if ( f.typ === 'textarea' ) {
				e = h( 'textarea', { id: fid, rows: f.zeilen || 4, placeholder: f.ph || false, spellcheck: typ.stapel ? 'false' : false, oninput: ( ev ) => setzen( ev.target.value ) } );
				e.value = w[ f.n ] || '';
			} else {
				e = h( 'input', {
					type: f.typ || 'text', id: fid, placeholder: f.ph || false, autocomplete: 'off', spellcheck: 'false',
					inputmode: f.typ === 'tel' ? 'tel' : false, oninput: ( ev ) => setzen( ev.target.value ),
				} );
				e.value = w[ f.n ] || '';
			}
			return h( 'div', { class: 'ph-qr-feld' + ( f.voll ? ' voll' : '' ) }, h( 'label', { for: fid, text: f.label } ), e );
		}

		function felderBauen() {
			felder.replaceChildren( ...typ.felder.map( feldBauen ) );
			if ( typ.stapel ) {
				const ta = felder.querySelector( 'textarea' );
				felder.append( h( 'div', { class: 'ph-qr-feld voll ph-qr-zeile' },
					h( 'button', {
						type: 'button', class: 'ph-qr-knopf ph-qr-zweit', text: _( 'Aus der Zwischenablage einfügen' ),
						onclick: async () => {
							try {
								const t = await navigator.clipboard.readText();
								ta.value = ( ta.value.trim() ? ta.value.replace( /\s*$/, '\n' ) : '' ) + t;
								werte.stapel.liste = ta.value;
								aktualisieren();
							} catch ( err ) {
								melden( _( 'Der Browser erlaubt das Einlesen nicht. Klicke ins Feld und füge mit Strg+V (Mac: ⌘+V) ein.' ), true );
								ta.focus();
							}
						},
					} ) ) );
			}
		}

		/* --- Gestaltung --- */
		const auswahl = ( name, optionen, schluessel ) => h( 'fieldset', { class: 'ph-qr-wahl' },
			h( 'legend', { text: name } ),
			optionen.map( ( [ v, t ] ) => {
				const rid = id + '-' + schluessel + '-' + v;
				return h( 'span', null,
					h( 'input', { type: 'radio', name: id + '-' + schluessel, id: rid, value: v, checked: g[ schluessel ] === v, onchange: () => {
						g[ schluessel ] = v;
						aktualisieren();
					} } ),
					h( 'label', { for: rid, text: t } ) );
			} ) );
		const farbe = ( schluessel, text ) => {
			const fid = id + '-' + schluessel;
			return h( 'span', { class: 'ph-qr-farbe' },
				h( 'input', { type: 'color', id: fid, value: g[ schluessel ], oninput: ( e ) => {
					g[ schluessel ] = e.target.value;
					aktualisieren();
				} } ),
				h( 'label', { for: fid, text } ) );
		};
		const logoName = h( 'span', { class: 'ph-qr-logoname' } );
		const logoWeg = h( 'button', { type: 'button', class: 'ph-qr-knopf ph-qr-zweit', hidden: true, text: _( 'Logo entfernen' ), onclick: () => {
			g.logo = null;
			logoEingabe.value = '';
			logoName.textContent = '';
			logoWeg.hidden = true;
			aktualisieren();
		} } );
		const logoEingabe = h( 'input', { type: 'file', accept: 'image/png,image/jpeg,image/svg+xml,image/webp,image/gif', id: id + '-logo', onchange: async ( e ) => {
			const d = e.target.files && e.target.files[ 0 ];
			if ( ! d ) {
				return;
			}
			try {
				g.logo = await logoLaden( d );
				logoName.textContent = d.name;
				logoWeg.hidden = false;
			} catch ( err ) {
				melden( _( 'Das Bild ließ sich nicht lesen. Bitte PNG, JPG oder SVG verwenden.' ), true );
			}
			aktualisieren();
		} } );
		const logoGroesse = h( 'input', { type: 'range', id: id + '-lg', min: '12', max: '26', step: '1', value: '20', oninput: ( e ) => {
			g.logoAnteil = e.target.value / 100;
			aktualisieren();
		} } );

		const gestaltung = h( 'details', { class: 'ph-qr-mehr' },
			h( 'summary', { text: _( 'Gestaltung: Farben, Formen, Logo' ) } ),
			h( 'div', { class: 'ph-qr-gruppe' },
				farbe( 'fg', _( 'Code' ) ), farbe( 'bg', _( 'Hintergrund' ) ),
				h( 'span', { class: 'ph-qr-haken' },
					h( 'input', { type: 'checkbox', id: id + '-tr', onchange: ( e ) => {
						g.transparent = e.target.checked;
						aktualisieren();
					} } ),
					h( 'label', { for: id + '-tr', text: _( 'Hintergrund durchsichtig' ) } ) ) ),
			auswahl( _( 'Punkte' ), [ [ 'quadrat', _( 'Quadrate' ) ], [ 'weich', _( 'abgerundet' ) ], [ 'kreis', _( 'Kreise' ) ] ], 'form' ),
			auswahl( _( 'Ecken' ), [ [ 'eckig', _( 'eckig' ) ], [ 'weich', _( 'abgerundet' ) ], [ 'rund', _( 'rund' ) ] ], 'ecken' ),
			h( 'div', { class: 'ph-qr-gruppe' },
				h( 'label', { for: id + '-logo', class: 'ph-qr-fett', text: _( 'Logo in der Mitte' ) } ),
				logoEingabe, logoName, logoWeg ),
			h( 'div', { class: 'ph-qr-gruppe' },
				h( 'label', { for: id + '-lg', class: 'ph-qr-fett', text: _( 'Logogröße' ) } ), logoGroesse ),
			h( 'p', { class: 'ph-qr-hinweis', text: _( 'Das Logo bleibt auf deinem Gerät. Mit Logo stellt das Werkzeug die Fehlerkorrektur auf H (30 %), damit der Code lesbar bleibt.' ) } ) );

		const stufeWahl = h( 'select', { id: id + '-st', onchange: ( e ) => {
			g.stufe = e.target.value;
			aktualisieren();
		} },
		[ [ 'auto', _( 'automatisch (M; lange Inhalte L; mit Logo H)' ) ], [ 'L', 'L: 7 %' ], [ 'M', 'M: 15 %' ], [ 'Q', 'Q: 25 %' ], [ 'H', 'H: 30 %' ] ]
			.map( ( [ v, t ] ) => h( 'option', { value: v, text: t } ) ) );
		const auswahlListe = ( sid, liste, schluessel, zahl ) => h( 'select', { id: sid, onchange: ( e ) => {
			g[ schluessel ] = zahl ? +e.target.value : e.target.value;
			aktualisieren();
		} }, liste.map( ( [ v, t ] ) => h( 'option', { value: v, selected: g[ schluessel ] === v, text: t } ) ) );

		const erweitert = h( 'details', { class: 'ph-qr-mehr' },
			h( 'summary', { text: _( 'Erweitert: Fehlerkorrektur, Größe, Rand' ) } ),
			h( 'div', { class: 'ph-qr-felder' },
				h( 'div', { class: 'ph-qr-feld' }, h( 'label', { for: id + '-st', text: _( 'Fehlerkorrektur' ) } ), stufeWahl ),
				h( 'div', { class: 'ph-qr-feld' }, h( 'label', { for: id + '-px', text: _( 'PNG-Größe' ) } ),
					auswahlListe( id + '-px', [ [ 512, _( 'ca. 500 px' ) ], [ 1024, _( 'ca. 1000 px' ) ], [ 2048, _( 'ca. 2000 px' ) ] ], 'px', true ) ),
				h( 'div', { class: 'ph-qr-feld' }, h( 'label', { for: id + '-mm', text: _( 'SVG-Druckgröße' ) } ),
					auswahlListe( id + '-mm', [ [ 25, '25 mm' ], [ 40, '40 mm' ], [ 60, '60 mm' ], [ 100, '100 mm' ] ], 'mm', true ) ),
				h( 'div', { class: 'ph-qr-feld' }, h( 'label', { for: id + '-rd', text: _( 'Rand (Ruhezone)' ) } ),
					auswahlListe( id + '-rd', [ [ 4, _( 'Standard (4 Module)' ) ], [ 2, _( 'schmal (2 Module)' ) ], [ 0, _( 'ohne' ) ] ], 'rand', true ) ) ),
			h( 'p', { class: 'ph-qr-hinweis', text: _( 'Höhere Fehlerkorrektur: Der Code bleibt trotz Knick, Fleck oder Logo lesbar, wird aber dichter. Ohne Rand braucht der Code beim Einfügen einen hellen Bereich drumherum.' ) } ) );

		/* --- Ausgabe --- */
		const vorschau = h( 'div', { class: 'ph-qr-vorschau', role: 'img', 'aria-label': _( 'Vorschau des QR-Codes' ) } );
		const info = h( 'p', { class: 'ph-qr-info', 'aria-live': 'polite' } );
		const inhaltAnzeige = h( 'pre', { class: 'ph-qr-roh' } );
		const knopfSvg = h( 'button', { type: 'button', class: 'ph-qr-knopf', text: _( 'SVG speichern' ), onclick: () => einzelSpeichern( 'svg' ) } );
		const knopfPng = h( 'button', { type: 'button', class: 'ph-qr-knopf', text: _( 'PNG speichern' ), onclick: () => einzelSpeichern( 'png' ) } );
		const knopfKopieSvg = h( 'button', { type: 'button', class: 'ph-qr-knopf ph-qr-zweit', text: _( 'SVG kopieren' ), title: _( 'Als Vektorgrafik kopieren: bleibt in jeder Größe scharf' ), onclick: () => kopieren( 'svg' ) } );
		const knopfKopiePng = h( 'button', { type: 'button', class: 'ph-qr-knopf ph-qr-zweit', text: _( 'PNG kopieren' ), title: _( 'Als Rastergrafik (Pixelbild) kopieren' ), onclick: () => kopieren( 'png' ) } );
		const kannPng = !! ( window.ClipboardItem && navigator.clipboard && navigator.clipboard.write );
		const kannText = !! ( navigator.clipboard && navigator.clipboard.writeText );
		const knopfZip = h( 'button', { type: 'button', class: 'ph-qr-knopf', text: _( 'ZIP herunterladen' ), onclick: zipSpeichern } );
		const meldung = h( 'p', { class: 'ph-qr-meldung', role: 'status' } );

		function melden( t, warnung ) {
			meldung.textContent = t || '';
			meldung.classList.toggle( 'ph-qr-warnung', !! warnung );
		}

		/* automatisch: mit Logo H; lange Inhalte (z. B. Visitenkarten) L, damit der Code nicht zu dicht wird; sonst M */
		function stufeFuer( text ) {
			if ( g.stufe !== 'auto' ) {
				return g.stufe;
			}
			return g.logo ? 'H' : ( String( text || '' ).length > 150 ? 'L' : 'M' );
		}

		function aktualisieren() {
			melden( '' );
			const w = werte[ typ.id ];
			let text = '';
			let anzahl = 0;
			if ( typ.stapel ) {
				const z = typ.zeilen( w );
				anzahl = z.length;
				text = z[ 0 ] || '';
			} else {
				text = typ.inhalt( w );
				const p = typ.pruefen && typ.pruefen( w );
				if ( p ) {
					melden( p, true );
				}
			}
			knopfSvg.hidden = knopfPng.hidden = !! typ.stapel;
			knopfKopieSvg.hidden = !! typ.stapel || ! kannText;
			knopfKopiePng.hidden = !! typ.stapel || ! kannPng;
			knopfZip.hidden = ! typ.stapel;
			knopfZip.textContent = _( 'ZIP herunterladen' ) + ( anzahl ? ' (' + f( _( anzahl === 1 ? '{0} Code' : '{0} Codes' ), anzahl ) + ')' : '' );
			vorschau.classList.toggle( 'durchsichtig', g.transparent );

			if ( ! text ) {
				aktuell = null;
				vorschau.replaceChildren( h( 'span', { class: 'ph-qr-leer', text: typ.stapel ? _( 'Füge oben deine Links ein, einen je Zeile.' ) : _( 'Hier erscheint dein QR-Code.' ) } ) );
				info.textContent = '';
				inhaltAnzeige.textContent = '';
				[ knopfSvg, knopfPng, knopfKopieSvg, knopfKopiePng, knopfZip ].forEach( ( k ) => ( k.disabled = true ) );
				return;
			}
			const stufe = stufeFuer( text );
			let q;
			try {
				q = qrErzeugen( text, stufe );
			} catch ( err ) {
				aktuell = null;
				vorschau.replaceChildren( h( 'span', { class: 'ph-qr-leer', text: _( 'Zu viel Inhalt für einen QR-Code.' ) } ) );
				info.textContent = _( 'Kürze den Text oder wähle unter „Erweitert“ eine niedrigere Fehlerkorrektur.' );
				[ knopfSvg, knopfPng, knopfKopieSvg, knopfKopiePng, knopfZip ].forEach( ( k ) => ( k.disabled = true ) );
				return;
			}
			[ knopfSvg, knopfPng, knopfKopieSvg, knopfKopiePng, knopfZip ].forEach( ( k ) => ( k.disabled = false ) );
			const geo = geometrie( q, g );
			aktuell = { text, q, geo, stufe };
			vorschau.innerHTML = svgText( geo, g, g.mm );
			let t = f( _( '{0} × {0} Module · Fehlerkorrektur {1} · {2} Zeichen' ), geo.n, stufe, text.length );
			if ( typ.stapel ) {
				t = f( _( 'Vorschau: Code 1 von {0}' ), anzahl ) + ' · ' + t;
			}
			if ( geo.n > 57 ) {
				t += _( '. Dichter Code: mindestens 4 cm groß drucken oder den Inhalt kürzen.' );
			}
			info.textContent = t;
			inhaltAnzeige.textContent = typ.stapel ? typ.zeilen( w ).map( ( z, i ) => ( i + 1 ) + ': ' + z ).join( '\n' ) : text;
			const lf = leuchtdichte( g.fg );
			const lb = g.transparent ? 1 : leuchtdichte( g.bg );
			if ( lf > lb ) {
				melden( _( 'Heller Code auf dunklem Grund: Viele Scanner lesen das nicht. Besser dunkel auf hell.' ), true );
			} else if ( ( lb + 0.05 ) / ( lf + 0.05 ) < 4 ) {
				melden( _( 'Wenig Kontrast zwischen Code und Hintergrund. Bitte mit dem Handy testen.' ), true );
			}
		}

		function dateiname() {
			return ( 'QR ' + ( typ.datei( werte[ typ.id ] ) || '' ) ).trim();
		}

		async function einzelSpeichern( art ) {
			if ( ! aktuell ) {
				return;
			}
			if ( art === 'svg' ) {
				speichern( new Blob( [ '<?xml version="1.0" encoding="UTF-8"?>\n' + svgText( aktuell.geo, g, g.mm ) ], { type: 'image/svg+xml' } ), dateiname() + '.svg' );
			} else {
				speichern( await pngBlob( leinwand( aktuell.geo, g, g.px ) ), dateiname() + '.png' );
			}
		}

		/* Kopieren als Vektor (SVG) oder Raster (PNG). SVG in der Zwischenablage können nicht alle Browser;
		   dann wird der SVG-Quelltext als Text kopiert. */
		async function kopieren( art ) {
			if ( ! aktuell ) {
				return;
			}
			try {
				if ( art === 'svg' ) {
					const text = svgText( aktuell.geo, g, g.mm );
					const CI = window.ClipboardItem;
					if ( CI && typeof CI.supports === 'function' && CI.supports( 'image/svg+xml' ) ) {
						await navigator.clipboard.write( [ new CI( { 'image/svg+xml': new Blob( [ text ], { type: 'image/svg+xml' } ) } ) ] );
						melden( _( 'Als Vektorgrafik (SVG) kopiert. In PowerPoint, Word oder Inkscape mit Strg+V einfügen. Klappt das nicht, „SVG speichern“ nutzen.' ) );
					} else {
						await navigator.clipboard.writeText( text );
						melden( _( 'Dieser Browser kann keine Vektorgrafik in die Zwischenablage legen. Kopiert ist der SVG-Quelltext (für Inkscape oder Webseiten). Für Office bitte „SVG speichern“ nutzen.' ), true );
					}
				} else {
					const c = leinwand( aktuell.geo, g, g.px );
					await navigator.clipboard.write( [ new window.ClipboardItem( { 'image/png': pngBlob( c ) } ) ] );
					melden( f( _( 'Als Rastergrafik (PNG, {0} × {0} px) kopiert. In Word, PowerPoint oder OneNote mit Strg+V einfügen.' ), c.width ) );
				}
			} catch ( err ) {
				melden( f( _( 'Kopieren ist hier nicht möglich. Bitte „{0} speichern“ nutzen.' ), art === 'svg' ? 'SVG' : 'PNG' ), true );
			}
		}

		async function zipSpeichern() {
			const w = werte.stapel;
			const zeilen = typ.zeilen( w );
			if ( ! zeilen.length ) {
				return;
			}
			if ( zeilen.length > 1000 ) {
				melden( _( 'Höchstens 1000 Zeilen auf einmal.' ), true );
				return;
			}
			const format = w.format || 'beide';
			const enc = new TextEncoder();
			const dateien = [];
			const liste = [];
			const fehler = [];
			knopfZip.disabled = true;
			for ( let i = 0; i < zeilen.length; i++ ) {
				const nr = i + 1;
				melden( f( _( 'Erzeuge Code {0} von {1} …' ), nr, zeilen.length ) );
				let q;
				try {
					q = qrErzeugen( zeilen[ i ], stufeFuer( zeilen[ i ] ) );
				} catch ( err ) {
					fehler.push( nr );
					liste.push( nr + ': ' + zeilen[ i ] + _( '  (zu lang, kein Code erzeugt)' ) );
					continue;
				}
				const geo = geometrie( q, g );
				if ( format !== 'png' ) {
					dateien.push( { name: 'QR ' + nr + '.svg', daten: enc.encode( '<?xml version="1.0" encoding="UTF-8"?>\n' + svgText( geo, g, g.mm ) ) } );
				}
				if ( format !== 'svg' ) {
					const b = await pngBlob( leinwand( geo, g, g.px ) );
					dateien.push( { name: 'QR ' + nr + '.png', daten: new Uint8Array( await b.arrayBuffer() ) } );
				}
				liste.push( nr + ': ' + zeilen[ i ] );
			}
			dateien.push( { name: _( 'Liste.txt' ), daten: enc.encode( liste.join( '\r\n' ) + '\r\n' ) } );
			speichern( zipBauen( dateien ), 'QR-Codes.zip' );
			knopfZip.disabled = false;
			melden( fehler.length
				? f( _( 'Fertig. Zu lang für einen QR-Code waren die Zeilen {0}; sie stehen ohne Code in der Liste.' ), fehler.join( ', ' ) )
				: f( _( zeilen.length === 1 ? 'Fertig: {0} Code und Liste.txt im ZIP.' : 'Fertig: {0} Codes und Liste.txt im ZIP.' ), zeilen.length ), fehler.length > 0 );
		}

		/* --- Quellen --- */
		const a = ( href, text ) => h( 'a', { href, rel: 'noopener', text } );
		const quellen = h( 'details', { class: 'ph-qr-quellen' },
			h( 'summary', { text: _( 'Quellen und Lizenzen' ) } ),
			h( 'ul', null,
				h( 'li', null, _( 'QR-Code-Erzeugung: „QR Code Generator for JavaScript“ (qrcode-generator 2.0.4) von Kazuhiko Arase, © 2009, ' ),
					a( 'https://opensource.org/license/mit', _( 'MIT-Lizenz' ) ), ', ', a( 'https://github.com/kazuhikoarase/qrcode-generator', 'github.com/kazuhikoarase/qrcode-generator' ), '.' ),
				h( 'li', null, _( '„QR Code“ ist eine eingetragene Marke der DENSO WAVE INCORPORATED.' ) ),
				h( 'li', null, _( 'Formate: Visitenkarte als vCard 3.0 nach ' ), a( 'https://www.rfc-editor.org/rfc/rfc2426', 'RFC 2426' ),
					_( '; WLAN nach der Formatbeschreibung des ZXing-Projekts (' ), a( 'https://github.com/zxing/zxing/wiki/Barcode-Contents', 'Barcode Contents' ),
					_( '); Ort als geo-URI nach ' ), a( 'https://www.rfc-editor.org/rfc/rfc5870', 'RFC 5870' ), _( '; E-Mail nach ' ),
					a( 'https://www.rfc-editor.org/rfc/rfc6068', 'RFC 6068' ), _( '; Telefon nach ' ), a( 'https://www.rfc-editor.org/rfc/rfc3966', 'RFC 3966' ), '.' ),
				h( 'li', null, _( 'Dieses Werkzeug: © 2026 Physikalis (physikalis.de), ' ), a( 'https://www.gnu.org/licenses/gpl-3.0.html', 'GPL-3.0-or-later' ),
					_( '. Die erzeugten QR-Codes gehören dir und sind frei verwendbar.' ) ) ) );
		const tipp = h( 'p', { class: 'ph-qr-hinweis ph-qr-tipp' }, _( 'Tipp: Ein weiterer sehr guter, kostenloser und datenschutzfreundlicher QR-Code-Generator ist der ' ),
			a( 'https://www.tu-chemnitz.de/urz/apps/qrcode/', _( 'QR-Code-Generator der TU Chemnitz' ) ), '.' );

		wurzel.replaceChildren(
			h( 'div', { class: 'ph-qr-eingabe' },
				h( 'div', { class: 'ph-qr-typen', role: 'group', 'aria-label': _( 'Art des Inhalts' ) }, typKnoepfe ),
				felder, gestaltung, erweitert ),
			h( 'div', { class: 'ph-qr-ausgabe' },
				vorschau, info,
				h( 'div', { class: 'ph-qr-knoepfe' }, knopfSvg, knopfPng, knopfZip ),
				h( 'div', { class: 'ph-qr-knoepfe ph-qr-kopie' }, knopfKopieSvg, knopfKopiePng ),
				meldung,
				h( 'details', { class: 'ph-qr-mehr ph-qr-klein' }, h( 'summary', { text: _( 'Inhalt im Code (bei vielen Links: Liste)' ) } ), inhaltAnzeige ),
				h( 'p', { class: 'ph-qr-hinweis', text: _( 'Alles entsteht in deinem Browser. Es werden keine Daten übertragen oder gespeichert.' ) } ),
				tipp, quellen ) );
		felderBauen();
		aktualisieren();
	}

	/* Für Tests und spätere Werkzeuge */
	window.PhysikalisQR = { TYPEN, qrErzeugen, geometrie, svgText, leinwand, pngBlob, zipBauen, linkErgaenzen };

	function start() {
		if ( ! window.qrcode ) {
			return;
		}
		window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs[ 'UTF-8' ];
		document.querySelectorAll( '.ph-qr' ).forEach( ( w ) => {
			const l = ( w.getAttribute( 'data-sprache' ) || document.documentElement.lang || 'de' ).slice( 0, 2 ).toLowerCase();
			SPRACHE = [ 'de', 'en', 'es' ].includes( l ) ? l : 'de';
			TYPEN = typenBauen();
			window.PhysikalisQR.TYPEN = TYPEN;
			aufbauen( w );
		} );
	}
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
}() );
