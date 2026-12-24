/**
 * Physikalis – Erdausschnitt
 *
 * Globus oder Ausschnitt der Erde in Echtzeit drehen, zoomen und gestalten;
 * Export als SVG (modern oder für CorelDRAW) und als PNG.
 *
 * Verfahren: Die Länder werden auf der Kugel exakt am Horizont (Kleinkreis)
 * geschnitten und mit adaptiver Abtastung projiziert (d3-geo). Die Schnittkante
 * liegt dadurch genau auf dem Umriss; verdeckte Punkte werden nicht an den Rand
 * geschoben. Bei Zoom schneidet zusätzlich ein Rechteck am Bildrand. Die
 * SVG-Ausgabe braucht deshalb keinen Clip-Pfad.
 *
 * Bibliotheken: d3-array, d3-geo, d3-geo-projection, topojson-client (ISC).
 * Geodaten: Natural Earth (gemeinfrei) über world-atlas (ISC).
 *
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';

	const GRAD = 180 / Math.PI;
	const WENDE = 23.44; // Schiefe der Ekliptik, gerundet
	const POLAR = 90 - WENDE;
	const SPEICHER = 'physikalis-erdausschnitt-1';
	/* Sprachen: de, en, es sind eingebaut, die übrigen liegen in sprachen/<code>.js und werden bei Bedarf geladen */
	const SPRACHLISTE = [
		[ 'de', 'Deutsch', 'de-DE' ], [ 'en', 'English', 'en-GB' ], [ 'es', 'Español (Perú)', 'es-PE' ],
		[ 'fr', 'Français', 'fr-FR' ], [ 'it', 'Italiano', 'it-IT' ], [ 'pt', 'Português', 'pt-PT' ], [ 'nl', 'Nederlands', 'nl-NL' ],
		[ 'da', 'Dansk', 'da-DK' ], [ 'sv', 'Svenska', 'sv-SE' ], [ 'nb', 'Norsk (bokmål)', 'nb-NO' ], [ 'fi', 'Suomi', 'fi-FI' ],
		[ 'et', 'Eesti', 'et-EE' ], [ 'lv', 'Latviešu', 'lv-LV' ], [ 'lt', 'Lietuvių', 'lt-LT' ],
		[ 'pl', 'Polski', 'pl-PL' ], [ 'cs', 'Čeština', 'cs-CZ' ], [ 'sk', 'Slovenčina', 'sk-SK' ], [ 'sl', 'Slovenščina', 'sl-SI' ],
		[ 'hu', 'Magyar', 'hu-HU' ], [ 'ro', 'Română', 'ro-RO' ], [ 'hr', 'Hrvatski', 'hr-HR' ], [ 'sq', 'Shqip', 'sq-AL' ],
		[ 'tr', 'Türkçe', 'tr-TR' ], [ 'el', 'Ελληνικά', 'el-GR' ], [ 'bg', 'Български', 'bg-BG' ], [ 'mk', 'Македонски', 'mk-MK' ],
		[ 'sr', 'Српски', 'sr-Cyrl-RS' ], [ 'uk', 'Українська', 'uk-UA' ], [ 'ru', 'Русский', 'ru-RU' ]
	];
	const SPRACHEN = SPRACHLISTE.map( ( z ) => z[ 0 ] );
	const LOCALE = {};
	SPRACHLISTE.forEach( ( z ) => {
		LOCALE[ z[ 0 ] ] = z[ 2 ];
	} );
	/* Sprachen ohne eigene Datei: verwandte oder dort amtliche Sprache */
	const ERSATZ = { no: 'nb', nn: 'nb', is: 'da', fo: 'da', ga: 'en', mt: 'en', cy: 'en', lb: 'de', rm: 'de', ca: 'es', eu: 'es', gl: 'es', bs: 'hr', sh: 'hr', me: 'sr', cnr: 'sr', be: 'ru' };

	const TEXTE = {
		de: {
			aequator: 'Äquator', wn: 'Nördlicher Wendekreis', ws: 'Südlicher Wendekreis',
			pn: 'Nördlicher Polarkreis', ps: 'Südlicher Polarkreis', nullm: 'Nullmeridian', m180: '180. Längengrad',
			n: 'n. Br.', s: 's. Br.', o: 'ö. L.', w: 'w. L.', komma: ',',
			hg: 'Hintergrund', ozean: 'Ozean', laender: 'Länder', netz: 'Gitternetz', linien: 'Besondere Linien',
			umriss: 'Umriss', schrift: 'Beschriftung', schriftLinien: 'Beschriftung Linien', schriftNetz: 'Beschriftung Gitternetz',
			breitenkreis: 'Breitenkreis', laengenkreis: 'Längenkreis'
		},
		en: {
			aequator: 'Equator', wn: 'Tropic of Cancer', ws: 'Tropic of Capricorn',
			pn: 'Arctic Circle', ps: 'Antarctic Circle', nullm: 'Prime Meridian', m180: '180th Meridian',
			n: 'N', s: 'S', o: 'E', w: 'W', komma: '.',
			hg: 'Background', ozean: 'Ocean', laender: 'Countries', netz: 'Graticule', linien: 'Special lines',
			umriss: 'Outline', schrift: 'Labels', schriftLinien: 'Labels lines', schriftNetz: 'Labels graticule',
			breitenkreis: 'Parallel', laengenkreis: 'Meridian'
		},
		es: {
			aequator: 'Ecuador', wn: 'Trópico de Cáncer', ws: 'Trópico de Capricornio',
			pn: 'Círculo Polar Ártico', ps: 'Círculo Polar Antártico', nullm: 'Meridiano de Greenwich', m180: 'Meridiano 180',
			n: 'N', s: 'S', o: 'E', w: 'O', komma: '.',
			hg: 'Fondo', ozean: 'Océano', laender: 'Países', netz: 'Red geográfica', linien: 'Líneas imaginarias',
			umriss: 'Contorno', schrift: 'Rótulos', schriftLinien: 'Rótulos líneas', schriftNetz: 'Rótulos red geográfica',
			breitenkreis: 'Paralelo', laengenkreis: 'Meridiano'
		}
	};

	function tx( sp ) {
		return TEXTE[ sp ] || TEXTE.en;
	}

	const BESCHR = {
		de: [ 'Mittelpunkt', 'Perspektive aus {a} Erdradien Abstand vom Erdmittelpunkt', 'orthografische Projektion', 'Drehung', 'Geodaten: Natural Earth (gemeinfrei) über world-atlas. Erstellt mit Physikalis – Erdausschnitt (physikalis.de).' ],
		en: [ 'Center', 'perspective from {a} Earth radii from the Earth’s center', 'orthographic projection', 'rotation', 'Geodata: Natural Earth (public domain) via world-atlas. Made with Physikalis – Erdausschnitt (physikalis.de).' ],
		es: [ 'Centro', 'perspectiva desde {a} radios terrestres del centro de la Tierra', 'proyección ortográfica', 'rotación', 'Datos geográficos: Natural Earth (dominio público) mediante world-atlas. Creado con Physikalis – Erdausschnitt (physikalis.de).' ]
	};

	const GRUND = {
		proj: 'perspektive', abstand: 5.4, laenge: -30, breite: 15, drehung: 0, zoom: 1, rand: 10,
		bildB: 1000, bildH: 1000, hg: false, hgFarbe: '#ffffff',
		ozean: true, ozeanFarbe: '#bfe0f2', umriss: true, umrissFarbe: '#2f3b35', umrissBreite: 1.2,
		land: '#efe6c8', grenze: '#6b6b6b', grenzBreite: 0.5,
		laender: {},
		linien: {
			aequator: { an: true, farbe: '#c0392b', breite: 1.6, strich: false },
			wende: { an: true, farbe: '#d35400', breite: 1.1, strich: true },
			polar: { an: true, farbe: '#2471a3', breite: 1.1, strich: true },
			nullm: { an: true, farbe: '#555555', breite: 1.1, strich: true },
			m180: { an: false, farbe: '#555555', breite: 1.1, strich: true }
		},
		netz: { an: true, abstand: 15, farbe: '#7d8f96', breite: 0.5 },
		schrift: { linien: true, netz: true, sprache: 'de', groesse: 14, farbe: '#222222', groesseNetz: 11, farbeNetz: '#4a5a60', lageL: 0.35, lageB: 0.35 },
		pngFaktor: 2, mitGebieten: true, zuordnung: 'geografisch', ui: ''
	};

	/* ================= Hilfen ================= */

	function kopie( o ) {
		return JSON.parse( JSON.stringify( o ) );
	}

	function mischen( ziel, quelle ) {
		Object.keys( quelle || {} ).forEach( ( k ) => {
			const q = quelle[ k ];
			if ( q && typeof q === 'object' && ! Array.isArray( q ) && ziel[ k ] && typeof ziel[ k ] === 'object' && k !== 'laender' ) {
				mischen( ziel[ k ], q );
			} else if ( k in ziel ) {
				ziel[ k ] = q;
			}
		} );
		return ziel;
	}

	function holen( o, pfad ) {
		return pfad.split( '.' ).reduce( ( a, k ) => ( a == null ? a : a[ k ] ), o );
	}

	function setzen( o, pfad, wert ) {
		const t = pfad.split( '.' );
		const letzt = t.pop();
		t.reduce( ( a, k ) => a[ k ], o )[ letzt ] = wert;
	}

	function esc( s ) {
		return String( s ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );
	}

	function r2( x ) {
		return Math.round( x * 100 ) / 100;
	}

	function zahlText( x, sprache, stellen ) {
		const f = Math.pow( 10, stellen == null ? 1 : stellen );
		const t = String( Math.round( x * f ) / f );
		return tx( sprache ).komma === ',' ? t.replace( '.', ',' ) : t;
	}

	function normLaenge( l ) {
		return ( ( ( l + 180 ) % 360 ) + 360 ) % 360 - 180;
	}

	function breiteText( phi, sp ) {
		const l = tx( sp );
		if ( Math.abs( phi ) < 1e-9 ) {
			return '0°';
		}
		return zahlText( Math.abs( phi ), sp ) + '° ' + ( phi > 0 ? l.n : l.s );
	}

	function laengeText( lam, sp ) {
		const l = tx( sp );
		lam = normLaenge( lam );
		if ( Math.abs( lam ) < 1e-9 ) {
			return '0°';
		}
		if ( Math.abs( Math.abs( lam ) - 180 ) < 1e-9 ) {
			return '180°';
		}
		return zahlText( Math.abs( lam ), sp ) + '° ' + ( lam > 0 ? l.o : l.w );
	}

	/* Gültige, eindeutige SVG-IDs (werden in CorelDRAW zu Objektnamen) */
	function idVergabe() {
		const benutzt = {};
		return function ( name ) {
			let s = String( name ).normalize( 'NFC' ).replace( /,/g, '.' ).replace( /\s+/g, '_' ).replace( /[^\p{L}\p{N}_.-]/gu, '' );
			if ( ! /^[\p{L}_]/u.test( s ) ) {
				s = '_' + s;
			}
			let t = s;
			let i = 2;
			while ( benutzt[ t ] ) {
				t = s + '_' + i++;
			}
			benutzt[ t ] = true;
			return t;
		};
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

	/* ================= Länder ================= */

	const LD = window.PhysikalisErdeLaender;
	const CODES = {};
	LD.codes.split( '|' ).forEach( ( z ) => {
		const t = z.split( ' ' );
		CODES[ t[ 0 ] ] = { iso: t[ 1 ], k: t[ 2 ] };
	} );
	const GEHOERT = {};
	LD.gehoert.split( '|' ).forEach( ( z ) => {
		const t = z.split( ' ' );
		GEHOERT[ t[ 0 ] ] = t[ 1 ];
	} );
	const ISO_KONT = {};
	Object.keys( CODES ).forEach( ( n ) => {
		ISO_KONT[ CODES[ n ].iso ] = CODES[ n ].k;
	} );
	/* Ländernamen vom Browser in der Form des jeweiligen Landes (Spanisch: castellano peruano) */
	const NAMEN = {};
	SPRACHEN.forEach( ( l ) => {
		try {
			NAMEN[ l ] = new Intl.DisplayNames( [ LOCALE[ l ], l ], { type: 'region' } );
		} catch ( e ) {
			NAMEN[ l ] = null;
		}
	} );

	function landName( en, iso, l ) {
		const s = LD.sonder[ en ];
		let n = s && s[ l ];
		if ( ! n && iso ) {
			n = ( LD.kurz[ l ] || {} )[ iso ];
			if ( ! n && NAMEN[ l ] ) {
				try {
					n = NAMEN[ l ].of( iso );
				} catch ( e ) {}
			}
		}
		return n || ( s && s.en ) || en;
	}

	function landInfo( f ) {
		const en = f.properties.name;
		const s = LD.sonder[ en ];
		const c = CODES[ f.id ] || {};
		const iso = s ? s.iso || '' : c.iso || '';
		const namen = {};
		SPRACHEN.forEach( ( l ) => {
			namen[ l ] = landName( en, iso, l );
		} );
		return { key: en, iso, k: ( s && s.k ) || c.k || 'ASI', zu: ( s && s.zu ) || GEHOERT[ iso ] || '', namen };
	}

	function kontName( k, sp ) {
		return LD.kontinente[ k ][ sp ] || LD.kontinente[ k ].en;
	}

	/* ---- Sprachdateien ---- */
	const DATENSAETZE = [];
	const GELADEN = {};
	let SPRACH_URL = '';
	let SPRACH_VERSION = '';

	/* wird von sprachen/<code>.js aufgerufen */
	window.PhysikalisErdeSprache = function ( l, d ) {
		if ( ! LOCALE[ l ] || ! d ) {
			return;
		}
		const q = ( x ) => ( typeof x === 'string' ? x.replace( /\{(ne|wa|d3|tj)\}/g, ( m, k ) => QUELLEN_LINKS[ k ] ) : x );
		const ui = {};
		Object.keys( d.ui || {} ).forEach( ( k ) => {
			ui[ k ] = Array.isArray( d.ui[ k ] ) ? d.ui[ k ].map( q ) : q( d.ui[ k ] );
		} );
		UI[ l ] = ui;
		TEXTE[ l ] = d.texte;
		BESCHR[ l ] = d.beschreibung;
		Object.keys( d.kontinente || {} ).forEach( ( k ) => {
			if ( LD.kontinente[ k ] ) {
				LD.kontinente[ k ][ l ] = d.kontinente[ k ];
			}
		} );
		Object.keys( d.sonder || {} ).forEach( ( k ) => {
			if ( LD.sonder[ k ] ) {
				LD.sonder[ k ][ l ] = d.sonder[ k ];
			}
		} );
		LD.kurz[ l ] = d.kurz || {};
		DATENSAETZE.forEach( ( liste ) => liste.forEach( ( f ) => {
			f.ph.namen[ l ] = landName( f.ph.key, f.ph.iso, l );
		} ) );
	};

	function spracheLaden( l ) {
		if ( UI[ l ] || ! LOCALE[ l ] || ! SPRACH_URL ) {
			return Promise.resolve();
		}
		if ( ! GELADEN[ l ] ) {
			GELADEN[ l ] = new Promise( ( fertig ) => {
				const el = document.createElement( 'script' );
				el.src = SPRACH_URL + l + '.js' + ( SPRACH_VERSION ? '?ver=' + encodeURIComponent( SPRACH_VERSION ) : '' );
				el.onload = fertig;
				el.onerror = () => {
					delete GELADEN[ l ];
					fertig();
				};
				document.head.appendChild( el );
			} );
		}
		return GELADEN[ l ];
	}


	/* Überseegebiete mit eigenem ISO-Code vom Mutterland abtrennen */
	function teilen( liste ) {
		const d3 = window.d3;
		const neu = [];
		liste.forEach( ( f ) => {
			const regeln = LD.teilen[ f.properties.name ];
			if ( ! regeln || f.geometry.type !== 'MultiPolygon' ) {
				neu.push( f );
				return;
			}
			const rest = [];
			const teile = {};
			f.geometry.coordinates.forEach( ( poly ) => {
				const c = d3.geoCentroid( { type: 'Polygon', coordinates: poly } );
				const r = regeln.find( ( q ) => c[ 0 ] >= q.kasten[ 0 ] && c[ 1 ] >= q.kasten[ 1 ] && c[ 0 ] <= q.kasten[ 2 ] && c[ 1 ] <= q.kasten[ 3 ] );
				if ( r ) {
					( teile[ r.name ] || ( teile[ r.name ] = [] ) ).push( poly );
				} else {
					rest.push( poly );
				}
			} );
			neu.push( { type: 'Feature', id: f.id, properties: f.properties, geometry: { type: 'MultiPolygon', coordinates: rest } } );
			Object.keys( teile ).forEach( ( name ) => {
				neu.push( { type: 'Feature', id: null, properties: { name }, geometry: { type: 'MultiPolygon', coordinates: teile[ name ] } } );
			} );
		} );
		return neu;
	}

	function aufbereiten( topo ) {
		const liste = teilen( window.topojson.feature( topo, topo.objects.countries ).features );
		liste.forEach( ( f ) => {
			f.ph = landInfo( f );
		} );
		DATENSAETZE.push( liste );
		return liste;
	}

	/* ================= Geometrie ================= */

	function horizont( S ) {
		return S.proj === 'perspektive' ? Math.acos( 1 / S.abstand ) * GRAD : 90;
	}

	function projektion( S, w, h, grob ) {
		const d3 = window.d3;
		const p = S.proj === 'perspektive' ? d3.geoSatellite().distance( S.abstand ) : d3.geoOrthographic();
		p.clipAngle( horizont( S ) - 1e-6 )
			.rotate( [ -S.laenge, -S.breite, S.drehung ] )
			.precision( grob ? 1.5 : 0.3 );
		const r = Math.max( 0, Math.min( S.rand, Math.min( w, h ) / 2 - 5 ) );
		p.fitExtent( [ [ r, r ], [ w - r, h - r ] ], { type: 'Sphere' } );
		p.scale( p.scale() * S.zoom ).translate( [ w / 2, h / 2 ] );
		p.clipExtent( [ [ 0, 0 ], [ w, h ] ] );
		return p;
	}

	/* Umriss als Linie (nicht als Fläche), damit der Bildrand nicht mitgezeichnet wird */
	function umrissGeo( S ) {
		const ring = window.d3.geoCircle().center( [ S.laenge, S.breite ] ).radius( horizont( S ) - 1e-3 ).precision( 0.5 )().coordinates[ 0 ];
		return { type: 'LineString', coordinates: ring };
	}

	function breitenkreis( phi ) {
		const c = [];
		for ( let l = -180; l <= 180; l += 1 ) {
			c.push( [ l, phi ] );
		}
		return { type: 'LineString', coordinates: c };
	}

	function laengenkreis( lam ) {
		const c = [];
		for ( let b = -90; b <= 90; b += 1 ) {
			c.push( [ lam, b ] );
		}
		return { type: 'LineString', coordinates: c };
	}

	/* Besondere Linien und Gitternetz als Liste {typ, wert, geo, stil, text, gruppe} */
	function linienListe( S ) {
		const sp = S.schrift.sprache;
		const t = tx( sp );
		const L = S.linien;
		const aus = [];
		const mit = ( text, phi ) => text + ' (' + breiteText( phi, sp ) + ')';
		if ( L.aequator.an ) {
			aus.push( { typ: 'b', wert: 0, stil: L.aequator, text: t.aequator } );
		}
		if ( L.wende.an ) {
			aus.push( { typ: 'b', wert: WENDE, stil: L.wende, text: mit( t.wn, WENDE ) } );
			aus.push( { typ: 'b', wert: -WENDE, stil: L.wende, text: mit( t.ws, -WENDE ) } );
		}
		if ( L.polar.an ) {
			aus.push( { typ: 'b', wert: POLAR, stil: L.polar, text: mit( t.pn, POLAR ) } );
			aus.push( { typ: 'b', wert: -POLAR, stil: L.polar, text: mit( t.ps, -POLAR ) } );
		}
		if ( L.nullm.an ) {
			aus.push( { typ: 'l', wert: 0, stil: L.nullm, text: t.nullm } );
		}
		if ( L.m180.an ) {
			aus.push( { typ: 'l', wert: 180, stil: L.m180, text: t.m180 } );
		}
		aus.forEach( ( x ) => {
			x.gruppe = 'linien';
			x.name = x.text;
			x.geo = x.typ === 'b' ? breitenkreis( x.wert ) : laengenkreis( x.wert );
		} );
		if ( S.netz.an ) {
			const a = Math.max( 1, +S.netz.abstand || 15 );
			for ( let b = -90 + a; b < 90 - 1e-9; b += a ) {
				const phi = Math.round( b * 1e6 ) / 1e6;
				if ( Math.abs( phi ) < 1e-9 && L.aequator.an ) {
					continue;
				}
				aus.push( { gruppe: 'netz', typ: 'b', wert: phi, stil: S.netz, text: Math.abs( phi ) < 1e-9 ? t.aequator : breiteText( phi, sp ), name: t.breitenkreis + ' ' + breiteText( phi, sp ), geo: breitenkreis( phi ) } );
			}
			for ( let l = -180; l < 180 - 1e-9; l += a ) {
				const lam = Math.round( l * 1e6 ) / 1e6;
				if ( ( Math.abs( lam ) < 1e-9 && L.nullm.an ) || ( Math.abs( Math.abs( lam ) - 180 ) < 1e-9 && L.m180.an ) ) {
					continue;
				}
				aus.push( { gruppe: 'netz', typ: 'l', wert: lam, stil: S.netz, text: laengeText( lam, sp ), name: t.laengenkreis + ' ' + laengeText( lam, sp ), geo: laengenkreis( lam ) } );
			}
		}
		return aus;
	}

	function strichMuster( st ) {
		const b = Math.max( 0.3, +st.breite || 1 );
		return st.strich ? [ r2( 5 * b ), r2( 3.5 * b ) ] : [];
	}

	/* ================= Beschriftung entlang gekrümmter Linien ================= */

	const messLeinwand = document.createElement( 'canvas' ).getContext( '2d' );
	const SCHRIFT = 'Cambria, "Cambria Math", Georgia, serif';

	function zeichenBreite( c, groesse ) {
		messLeinwand.font = groesse + 'px ' + SCHRIFT;
		return messLeinwand.measureText( c ).width;
	}

	function laengen( pts ) {
		const c = [ 0 ];
		for ( let i = 1; i < pts.length; i++ ) {
			c.push( c[ i - 1 ] + Math.hypot( pts[ i ][ 0 ] - pts[ i - 1 ][ 0 ], pts[ i ][ 1 ] - pts[ i - 1 ][ 1 ] ) );
		}
		return c;
	}

	function punktBei( pts, cl, s ) {
		let i = 1;
		while ( i < pts.length - 1 && cl[ i ] < s ) {
			i++;
		}
		const d = cl[ i ] - cl[ i - 1 ] || 1;
		const t = Math.max( 0, Math.min( 1, ( s - cl[ i - 1 ] ) / d ) );
		const a = Math.atan2( pts[ i ][ 1 ] - pts[ i - 1 ][ 1 ], pts[ i ][ 0 ] - pts[ i - 1 ][ 0 ] );
		return [ pts[ i - 1 ][ 0 ] + t * ( pts[ i ][ 0 ] - pts[ i - 1 ][ 0 ] ), pts[ i - 1 ][ 1 ] + t * ( pts[ i ][ 1 ] - pts[ i - 1 ][ 1 ] ), a ];
	}

	/* Sichtbarer Winkelradius des Bildausschnitts (für die Lage der Beschriftung) */
	function sichtRadius( S, p, w, h ) {
		const d3 = window.d3;
		const H = horizont( S );
		const m = p.invert( [ w / 2 + Math.min( w, h ) * 0.45, h / 2 ] );
		if ( ! m || ! isFinite( m[ 0 ] ) ) {
			return H;
		}
		return Math.min( H, d3.geoDistance( m, [ S.laenge, S.breite ] ) * GRAD );
	}

	/* sichtbare Erdscheibe im Bild (Mittelpunkt und Radius in px) */
	function scheibe( S, p ) {
		const c = p.translate();
		const q = p( window.d3.geoCircle().center( [ S.laenge, S.breite ] ).radius( horizont( S ) - 1e-3 )().coordinates[ 0 ][ 0 ] );
		return { x: c[ 0 ], y: c[ 1 ], r: Math.hypot( q[ 0 ] - c[ 0 ], q[ 1 ] - c[ 1 ] ) };
	}

	/* Überlappen zwei konvexe Vierecke (Buchstabenkästen)? Trennachsen-Test mit Sicherheitsabstand */
	/* Viereck mit umschließendem Rechteck (für den schnellen Vortest) */
	function kasten( ecken, von ) {
		const xs = ecken.map( ( q ) => q[ 0 ] );
		const ys = ecken.map( ( q ) => q[ 1 ] );
		ecken.box = [ Math.min( ...xs ), Math.min( ...ys ), Math.max( ...xs ), Math.max( ...ys ) ];
		ecken.von = von;
		return ecken;
	}

	/* Belegte Flächen in einem Raster (Zellen 40 px), damit nur Nachbarn geprüft werden */
	function belegung() {
		const Z = 40;
		const zellen = new Map();
		const bereich = ( b, rand, fn ) => {
			for ( let i = Math.floor( ( b[ 0 ] - rand ) / Z ); i <= Math.floor( ( b[ 2 ] + rand ) / Z ); i++ ) {
				for ( let j = Math.floor( ( b[ 1 ] - rand ) / Z ); j <= Math.floor( ( b[ 3 ] + rand ) / Z ); j++ ) {
					if ( fn( i * 100003 + j ) ) {
						return true;
					}
				}
			}
			return false;
		};
		return {
			add( k ) {
				bereich( k.box, 0, ( z ) => {
					( zellen.get( z ) || zellen.set( z, [] ).get( z ) ).push( k );
				} );
			},
			trifft( k, von, rand ) {
				return bereich( k.box, rand, ( z ) => ( zellen.get( z ) || [] ).some( ( b ) => b.von !== von && kaestenUeberlappen( b, k, rand ) ) );
			},
		};
	}

	function kaestenUeberlappen( A, B, rand ) {
		if ( A.box && B.box && ( A.box[ 2 ] + rand <= B.box[ 0 ] || B.box[ 2 ] + rand <= A.box[ 0 ] || A.box[ 3 ] + rand <= B.box[ 1 ] || B.box[ 3 ] + rand <= A.box[ 1 ] ) ) {
			return false;
		}
		return ! ( trennt( A, A, B, rand ) || trennt( B, A, B, rand ) );
	}
	/* Gibt es unter den Kanten von P eine Achse, auf der A und B getrennt liegen? */
	function trennt( P, A, B, rand ) {
		for ( let i = 0; i < 4; i++ ) {
			const a = P[ i ];
			const b = P[ ( i + 1 ) % 4 ];
			let nx = b[ 1 ] - a[ 1 ];
			let ny = a[ 0 ] - b[ 0 ];
			const n = Math.hypot( nx, ny ) || 1;
			nx /= n;
			ny /= n;
			let aMin = Infinity;
			let aMax = -Infinity;
			let bMin = Infinity;
			let bMax = -Infinity;
			for ( let j = 0; j < 4; j++ ) {
				const pa = A[ j ][ 0 ] * nx + A[ j ][ 1 ] * ny;
				const pb = B[ j ][ 0 ] * nx + B[ j ][ 1 ] * ny;
				aMin = Math.min( aMin, pa );
				aMax = Math.max( aMax, pa );
				bMin = Math.min( bMin, pb );
				bMax = Math.max( bMax, pb );
			}
			if ( aMax + rand <= bMin || bMax + rand <= aMin ) {
				return true;
			}
		}
		return false;
	}

	function etikett( S, p, w, h, linie, R, sch, belegt, erzwingen ) {
		const d3 = window.d3;
		const H = horizont( S ) - 0.3;
		const mittel = [ S.laenge, S.breite ];
		const netz = linie.gruppe === 'netz';
		const g = +( netz ? S.schrift.groesseNetz : S.schrift.groesse ) || 12;
		const farbe = netz ? S.schrift.farbeNetz : S.schrift.farbe;
		const text = linie.text;
		const breiten = Array.from( text ).map( ( c ) => zeichenBreite( c, g ) );
		const tw = breiten.reduce( ( a, b ) => a + b, 0 );
		const sichtbar = ( ll ) => {
			if ( d3.geoDistance( ll, mittel ) * GRAD >= H ) {
				return null;
			}
			const q = p( ll );
			const m = g * 1.4;
			if ( ! q || q[ 0 ] < m || q[ 1 ] < m || q[ 0 ] > w - m || q[ 1 ] > h - m ) {
				return null;
			}
			return q;
		};
		let anker;
		if ( linie.typ === 'b' ) {
			anker = [ S.laenge - S.schrift.lageL * R, linie.wert ];
		} else {
			const richtung = S.breite >= 0 ? 1 : -1;
			anker = [ linie.wert, Math.max( -85, Math.min( 85, S.breite - richtung * S.schrift.lageB * R ) ) ];
		}
		const mitte = sichtbar( anker );
		if ( ! mitte ) {
			return null;
		}
		const seite = ( vz ) => {
			const out = [];
			let s = 0;
			let letzt = mitte;
			for ( let d = 0.5; d <= 175; d += 0.5 ) {
				const ll = linie.typ === 'b' ? [ anker[ 0 ] + vz * d, anker[ 1 ] ] : [ anker[ 0 ], anker[ 1 ] + vz * d ];
				if ( linie.typ === 'l' && Math.abs( ll[ 1 ] ) > 89.5 ) {
					break;
				}
				const q = sichtbar( ll );
				if ( ! q ) {
					break;
				}
				s += Math.hypot( q[ 0 ] - letzt[ 0 ], q[ 1 ] - letzt[ 1 ] );
				out.push( q );
				letzt = q;
				if ( s > tw * 2.5 + 2 * g ) {
					break;
				}
			}
			return out;
		};
		const vor = seite( -1 ).reverse();
		const nach = seite( 1 );
		let pts = vor.concat( [ mitte ], nach );
		if ( pts.length < 3 ) {
			return null;
		}
		let cl = laengen( pts );
		let L = cl[ cl.length - 1 ];
		if ( L < tw * 1.05 ) {
			return null;
		}
		let sA = cl[ vor.length ];
		/* Lesrichtung: nie auf dem Kopf */
		const i0 = Math.max( 0, vor.length - 1 );
		const i1 = Math.min( pts.length - 1, vor.length + 1 );
		const a0 = Math.atan2( pts[ i1 ][ 1 ] - pts[ i0 ][ 1 ], pts[ i1 ][ 0 ] - pts[ i0 ][ 0 ] );
		/* nie auf dem Kopf; fast senkrechte Linien (±10°) von unten nach oben lesen */
		const fastSenkrecht = Math.abs( Math.cos( a0 ) ) <= 0.17;
		if ( fastSenkrecht ? Math.sin( a0 ) > 0 : Math.cos( a0 ) < 0 ) {
			pts = pts.reverse();
			sA = L - sA;
		}
		/* Grundlinie etwas über die Linie legen */
		const abstand = g * 0.3;
		const versetzt = pts.map( ( q, i ) => {
			const a = pts[ Math.max( 0, i - 1 ) ];
			const b = pts[ Math.min( pts.length - 1, i + 1 ) ];
			const wi = Math.atan2( b[ 1 ] - a[ 1 ], b[ 0 ] - a[ 0 ] );
			return [ q[ 0 ] + abstand * Math.sin( wi ), q[ 1 ] - abstand * Math.cos( wi ) ];
		} );
		cl = laengen( versetzt );
		const L2 = cl[ cl.length - 1 ];
		/* Jeder Buchstabe muss ganz auf der Erdscheibe und im Bild liegen */
		const passt = ( x, y, zugabe ) => Math.hypot( x - sch.x, y - sch.y ) < sch.r - 1 + ( zugabe || 0 ) && x > 1 && y > 1 && x < w - 1 && y < h - 1;
		/* Oberkanten dürfen den Umriss knapp berühren (halbe Schriftgröße), die Grundlinie nicht */
		const ZUGABE = 0.5;
		const setzen = ( mitteS ) => {
			const zeichen = [];
			const kaesten = [];
			let ok = true;
			let s = mitteS - tw / 2;
			Array.from( text ).forEach( ( c, i ) => {
				const cw = breiten[ i ];
				const m = punktBei( versetzt, cl, s + cw / 2 );
				const cos = Math.cos( m[ 2 ] );
				const sin = Math.sin( m[ 2 ] );
				const x = m[ 0 ] - ( cw / 2 ) * cos;
				const y = m[ 1 ] - ( cw / 2 ) * sin;
				if ( c.trim() ) {
					zeichen.push( { c, x, y, a: m[ 2 ] } );
					const ux = sin * g * 0.75;
					const uy = -cos * g * 0.75;
					if ( ok && ! ( passt( x, y ) && passt( x + cw * cos, y + cw * sin ) && passt( x + ux, y + uy, g * ZUGABE ) && passt( x + cw * cos + ux, y + cw * sin + uy, g * ZUGABE ) ) ) {
						ok = false;
					}
					/* Kasten des Buchstabens mit Unterlänge; darf keinen schon gesetzten Buchstaben berühren */
					const dx = -sin * g * 0.25;
					const dy = cos * g * 0.25;
					const k = kasten( [ [ x + dx, y + dy ], [ x + cw * cos + dx, y + cw * sin + dy ], [ x + cw * cos + ux, y + cw * sin + uy ], [ x + ux, y + uy ] ], linie );
					kaesten.push( k );
					if ( ok && ! erzwingen && belegt.trifft( k, linie, g * 0.2 ) ) {
						ok = false;
					}
				}
				s += cw;
			} );
			if ( ok ) {
				zeichen.kaesten = kaesten;
			}
			return ok ? zeichen : null;
		};
		/* an der gewünschten Stelle lassen; nur bei Platzmangel entlang der Linie ausweichen, zuerst nach rechts */
		const lo = tw / 2;
		const hi = L2 - tw / 2;
		const start = Math.max( lo, Math.min( hi, sA * ( L2 / L ) ) );
		const schritt = Math.max( g * 0.5, tw / 10 );
		let sM = null;
		let zeichen = null;
		for ( let d = 0; d <= L2 && ! zeichen; d += schritt ) {
			for ( const k of d ? [ start + d, start - d ] : [ start ] ) {
				if ( k >= lo && k <= hi ) {
					zeichen = setzen( k );
					if ( zeichen ) {
						sM = k;
						break;
					}
				}
			}
		}
		if ( ! zeichen ) {
			return null;
		}
		zeichen.kaesten.forEach( ( k ) => belegt.add( k ) );
		return { text, gruppe: linie.gruppe, name: linie.name, pfad: versetzt, mitte: sM, groesse: g, farbe, zeichen };
	}

	function etiketten( S, p, w, h, liste ) {
		const R = sichtRadius( S, p, w, h );
		const sch = scheibe( S, p );
		const aktiv = liste.filter( ( l ) => ( l.gruppe === 'netz' ? S.schrift.netz : S.schrift.linien ) );
		/* Besondere Linien zuerst setzen, danach das Gradnetz; spätere Beschriftungen weichen gesetzten aus.
		   Findet eine besondere Linie gar keinen freien Platz, wird sie trotzdem gesetzt; Gradnetz-Zahlen entfallen dann. */
		/* Die besonderen Linien selbst (Äquator, Wende- und Polarkreise, Meridiane) sind für fremde Beschriftungen belegt */
		const belegt = belegung();
		const H = horizont( S ) - 0.3;
		const mittel = [ S.laenge, S.breite ];
		liste.filter( ( l ) => l.gruppe !== 'netz' && l.geo && l.geo.type === 'LineString' ).forEach( ( l ) => {
			let alt = null;
			l.geo.coordinates.forEach( ( ll ) => {
				const q = window.d3.geoDistance( ll, mittel ) * GRAD < H ? p( ll ) : null;
				if ( q && alt ) {
					const d = Math.hypot( q[ 0 ] - alt[ 0 ], q[ 1 ] - alt[ 1 ] ) || 1;
					const nx = ( -( q[ 1 ] - alt[ 1 ] ) / d ) * 0.75;
					const ny = ( ( q[ 0 ] - alt[ 0 ] ) / d ) * 0.75;
					belegt.add( kasten( [ [ alt[ 0 ] + nx, alt[ 1 ] + ny ], [ q[ 0 ] + nx, q[ 1 ] + ny ], [ q[ 0 ] - nx, q[ 1 ] - ny ], [ alt[ 0 ] - nx, alt[ 1 ] - ny ] ], l ) );
				}
				alt = q;
			} );
		} );
		const ergebnis = new Map();
		[ false, true ].forEach( ( netz ) => aktiv.filter( ( l ) => ( l.gruppe === 'netz' ) === netz ).forEach( ( l ) => {
			const e = etikett( S, p, w, h, l, R, sch, belegt, false ) || ( netz ? null : etikett( S, p, w, h, l, R, sch, belegt, true ) );
			if ( e ) {
				ergebnis.set( l, e );
			}
		} ) );
		return aktiv.map( ( l ) => ergebnis.get( l ) ).filter( Boolean );
	}

	/* ================= Zeichnen (Vorschau und PNG) ================= */

	/* Kontinent eines Landes: geografisch oder (bei abhängigen Gebieten) der des Staates */
	function kontinentVon( S, f ) {
		return S.zuordnung === 'politisch' && f.ph.zu && ISO_KONT[ f.ph.zu ] ? ISO_KONT[ f.ph.zu ] : f.ph.k;
	}

	/* Länder mit eigener Grenzfarbe oder -breite zuletzt zeichnen, damit Nachbarn ihre Grenze nicht überdecken */
	function eigeneGrenze( S, f ) {
		const e = S.laender[ f.ph.key ];
		return !! ( e && ( e.stroke || ( e.breite != null && e.breite !== '' ) ) );
	}

	function stil( S, f ) {
		const e = S.laender[ f.ph.key ] || {};
		return {
			fill: e.fill || S.land,
			stroke: e.stroke || S.grenze,
			breite: e.breite != null && e.breite !== '' ? +e.breite : +S.grenzBreite,
			aus: !! e.aus
		};
	}

	function zeichnen( ctx, S, laender, w, h, opt ) {
		const d3 = window.d3;
		const p = projektion( S, w, h, opt.grob );
		const pfad = d3.geoPath( p, ctx );
		ctx.clearRect( 0, 0, w, h );
		if ( S.hg ) {
			ctx.fillStyle = S.hgFarbe;
			ctx.fillRect( 0, 0, w, h );
		}
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		if ( S.ozean ) {
			ctx.beginPath();
			pfad( { type: 'Sphere' } );
			ctx.fillStyle = S.ozeanFarbe;
			ctx.fill();
		}
		const reihe = laender.filter( ( f ) => ! eigeneGrenze( S, f ) ).concat( laender.filter( ( f ) => eigeneGrenze( S, f ) ) );
		const grenze = ( f ) => {
			const st = stil( S, f );
			if ( st.breite > 0 ) {
				ctx.beginPath();
				pfad( f );
				ctx.strokeStyle = st.stroke;
				ctx.lineWidth = st.breite;
				ctx.stroke();
			}
		};
		reihe.forEach( ( f ) => {
			const st = stil( S, f );
			if ( st.aus ) {
				return;
			}
			ctx.beginPath();
			pfad( f );
			ctx.fillStyle = st.fill;
			ctx.fill( 'evenodd' );
			grenze( f );
		} );
		/* Markierung der Auswahl (nur Vorschau): heller Saum unter der eigenen Grenze */
		if ( opt.auswahl && opt.auswahl.size ) {
			ctx.save();
			ctx.strokeStyle = 'rgba(232, 116, 30, 0.45)';
			ctx.lineWidth = 7 / opt.massstab;
			reihe.forEach( ( f ) => {
				if ( opt.auswahl.has( f.ph.key ) && ! stil( S, f ).aus ) {
					ctx.beginPath();
					pfad( f );
					ctx.stroke();
				}
			} );
			ctx.restore();
			reihe.forEach( ( f ) => opt.auswahl.has( f.ph.key ) && ! stil( S, f ).aus && grenze( f ) );
		}
		const liste = linienListe( S );
		[ 'netz', 'linien' ].forEach( ( gr ) => {
			liste.filter( ( l ) => l.gruppe === gr ).forEach( ( l ) => {
				ctx.beginPath();
				pfad( l.geo );
				ctx.setLineDash( strichMuster( l.stil ) );
				ctx.strokeStyle = l.stil.farbe;
				ctx.lineWidth = +l.stil.breite;
				ctx.stroke();
			} );
		} );
		ctx.setLineDash( [] );
		if ( S.umriss && +S.umrissBreite > 0 ) {
			ctx.beginPath();
			pfad( umrissGeo( S ) );
			ctx.strokeStyle = S.umrissFarbe;
			ctx.lineWidth = +S.umrissBreite;
			ctx.stroke();
		}
		if ( ! opt.grob || opt.mitSchrift ) {
			ctx.textAlign = 'left';
			ctx.textBaseline = 'alphabetic';
			etiketten( S, p, w, h, liste ).forEach( ( e ) => {
				ctx.font = e.groesse + 'px ' + SCHRIFT;
				ctx.fillStyle = e.farbe;
				e.zeichen.forEach( ( z ) => {
					ctx.save();
					ctx.translate( z.x, z.y );
					ctx.rotate( z.a );
					ctx.fillText( z.c, 0, 0 );
					ctx.restore();
				} );
			} );
		}
		return p;
	}

	/* ================= SVG ================= */

	function svgErzeugen( S, laender, modus ) {
		const d3 = window.d3;
		const corel = modus === 'corel';
		const sp = S.schrift.sprache;
		const t = tx( sp );
		const w = Math.round( S.bildB );
		const h = Math.round( S.bildH );
		const p = projektion( S, w, h, false );
		const pfad = d3.geoPath( p ).digits( 2 );
		const id = idVergabe();
		const schrift = corel ? 'Cambria' : 'Cambria, Georgia, serif';
		const linie = ( st ) => {
			const m = strichMuster( st );
			return ' fill="none" stroke="' + st.farbe + '" stroke-width="' + r2( st.breite ) + '"' + ( m.length ? ' stroke-dasharray="' + m.join( ' ' ) + '"' : '' ) + ' stroke-linecap="round" stroke-linejoin="round"';
		};
		const o = [];
		o.push( '<?xml version="1.0" encoding="UTF-8"?>' );
		o.push( '<svg xmlns="http://www.w3.org/2000/svg"' + ( corel ? '' : ' xmlns:xlink="http://www.w3.org/1999/xlink"' ) + ' version="1.1"' + ( corel ? '' : ' xml:lang="' + S.schrift.sprache + '"' ) + ' width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' );
		if ( ! corel ) {
			o.push( '<title>Erdausschnitt</title>' );
			o.push( '<desc>' + esc( beschreibung( S ) ) + '</desc>' );
		}
		if ( S.hg ) {
			o.push( '<rect id="' + id( t.hg ) + '" x="0" y="0" width="' + w + '" height="' + h + '" fill="' + S.hgFarbe + '"/>' );
		}
		if ( S.ozean ) {
			const d = pfad( { type: 'Sphere' } );
			if ( d ) {
				o.push( '<path id="' + id( t.ozean ) + '" d="' + d + '" fill="' + S.ozeanFarbe + '" stroke="none"/>' );
			}
		}
		o.push( '<g id="' + id( t.laender ) + '">' );
		/* Kontinente mit eigenen Grenzen zuletzt, darin diese Länder zuletzt (Grenze liegt oben) */
		const konts = Object.keys( LD.kontinente );
		const hatEigene = ( k ) => laender.some( ( f ) => kontinentVon( S, f ) === k && eigeneGrenze( S, f ) );
		konts.filter( ( k ) => ! hatEigene( k ) ).concat( konts.filter( hatEigene ) ).forEach( ( k ) => {
			const liste = laender
				.filter( ( f ) => kontinentVon( S, f ) === k && ! stil( S, f ).aus )
				.map( ( f ) => ( { f, d: pfad( f ) } ) )
				.filter( ( x ) => x.d )
				.sort( ( a, b ) => ( eigeneGrenze( S, a.f ) - eigeneGrenze( S, b.f ) ) || a.f.ph.namen[ sp ].localeCompare( b.f.ph.namen[ sp ], LOCALE[ sp ] ) );
			if ( ! liste.length ) {
				return;
			}
			o.push( ' <g id="' + id( kontName( k, sp ) ) + '">' );
			liste.forEach( ( x ) => {
				const st = stil( S, x.f );
				const rand = st.breite > 0 ? ' stroke="' + st.stroke + '" stroke-width="' + r2( st.breite ) + '" stroke-linejoin="round"' : ' stroke="none"';
				const kopf = '  <path id="' + id( x.f.ph.namen[ sp ] ) + '"' + ( corel || ! x.f.ph.iso ? '' : ' data-iso="' + x.f.ph.iso + '"' ) + ' d="' + x.d + '" fill="' + st.fill + '" fill-rule="evenodd"' + rand;
				o.push( corel ? kopf + '/>' : kopf + '><title>' + esc( x.f.ph.namen[ sp ] ) + '</title></path>' );
			} );
			o.push( ' </g>' );
		} );
		o.push( '</g>' );

		const liste = linienListe( S );
		[ [ 'netz', t.netz ], [ 'linien', t.linien ] ].forEach( ( [ gr, name ] ) => {
			const teile = liste.filter( ( l ) => l.gruppe === gr ).map( ( l ) => ( { l, d: pfad( l.geo ) } ) ).filter( ( x ) => x.d );
			if ( ! teile.length ) {
				return;
			}
			o.push( '<g id="' + id( name ) + '">' );
			teile.forEach( ( x ) => o.push( ' <path id="' + id( x.l.name ) + '" d="' + x.d + '"' + linie( x.l.stil ) + '/>' ) );
			o.push( '</g>' );
		} );
		if ( S.umriss && +S.umrissBreite > 0 ) {
			const d = pfad( umrissGeo( S ) );
			if ( d ) {
				o.push( '<path id="' + id( t.umriss ) + '" d="' + d + '"' + linie( { farbe: S.umrissFarbe, breite: S.umrissBreite } ) + '/>' );
			}
		}

		const et = etiketten( S, p, w, h, liste );
		if ( et.length ) {
			o.push( '<g id="' + id( t.schrift ) + '">' );
			[ [ 'linien', t.schriftLinien ], [ 'netz', t.schriftNetz ] ].forEach( ( [ gr, name ] ) => {
				const teil = et.filter( ( e ) => e.gruppe === gr );
				if ( ! teil.length ) {
					return;
				}
				o.push( ' <g id="' + id( name ) + '">' );
				teil.forEach( ( e ) => {
					if ( corel ) {
						o.push( '  <g id="' + id( 'Text ' + e.name ) + '" font-family="' + schrift + '" font-size="' + r2( e.groesse ) + '" fill="' + e.farbe + '">' );
						e.zeichen.forEach( ( z ) => {
							o.push( '   <text transform="translate(' + r2( z.x ) + ' ' + r2( z.y ) + ') rotate(' + r2( z.a * GRAD ) + ')">' + esc( z.c ) + '</text>' );
						} );
						o.push( '  </g>' );
					} else {
						const pid = id( 'Pfad ' + e.name );
						const d = 'M' + e.pfad.map( ( q ) => r2( q[ 0 ] ) + ',' + r2( q[ 1 ] ) ).join( 'L' );
						o.push( '  <g id="' + id( 'Text ' + e.name ) + '">' );
						o.push( '   <path id="' + pid + '" d="' + d + '" fill="none" stroke="none"/>' );
						o.push( '   <text font-family="' + schrift + '" font-size="' + r2( e.groesse ) + '" fill="' + e.farbe + '"><textPath xlink:href="#' + pid + '" href="#' + pid + '" startOffset="' + r2( e.mitte ) + '" text-anchor="middle">' + esc( e.text ) + '</textPath></text>' );
						o.push( '  </g>' );
					}
				} );
				o.push( ' </g>' );
			} );
			o.push( '</g>' );
		}
		o.push( '</svg>' );
		return o.join( '\n' ) + '\n';
	}

	function beschreibung( S ) {
		const sp = S.schrift.sprache;
		const D = BESCHR[ sp ] || BESCHR.en;
		return D[ 0 ] + ' ' + laengeText( S.laenge, sp ) + ', ' + breiteText( S.breite, sp ) + '; ' +
			( S.proj === 'perspektive' ? D[ 1 ].replace( '{a}', zahlText( S.abstand, sp ) ) : D[ 2 ] ) +
			'; ' + uiText( sp, 'zoom' ) + ' ' + zahlText( S.zoom, sp, 2 ) + '; ' + D[ 3 ] + ' ' + zahlText( S.drehung, sp ) + '°. ' + D[ 4 ];
	}


	/* ================= Texte der Oberfläche ================= */

	const QUELLEN_LINKS = {
		ne: '<a href="https://www.naturalearthdata.com/" rel="noopener">Natural Earth</a>',
		wa: '<a href="https://github.com/topojson/world-atlas" rel="noopener">world-atlas</a> 2.0.2',
		d3: '<a href="https://github.com/d3/d3-geo" rel="noopener">d3-geo</a> 3.1.2, <a href="https://github.com/d3/d3-geo-projection" rel="noopener">d3-geo-projection</a> 4.0.1, <a href="https://github.com/d3/d3-array" rel="noopener">d3-array</a> 3.2.5',
		tj: '<a href="https://github.com/topojson/topojson-client" rel="noopener">topojson-client</a> 3.1.0'
	};

	const UI = {
		de: {
			spracheWerkzeug: 'Sprache des Werkzeugs', spracheErde: 'Sprache der Beschriftung',
			teilAnsicht: 'Ansicht',
			hilfeZiehen: 'Globus mit der Maus ziehen, mit dem Mausrad oder zwei Fingern zoomen. Klick auf ein Land wählt es aus.',
			laenge: 'Mittelpunkt Länge', breite: 'Mittelpunkt Breite', drehung: 'Drehung', zoom: 'Zoom',
			projektion: 'Projektion', perspektive: 'Perspektive (Blick aus dem All)', ortho: 'orthografisch (aus sehr großer Entfernung)',
			abstand: 'Abstand vom Erdmittelpunkt', bildB: 'Bildbreite (px)', bildH: 'Bildhöhe (px)', rand: 'Rand (px)',
			quadrat: 'Quadrat', quer: 'Querformat', hoch: 'Hochformat', norden: 'Norden oben',
			teilLaender: 'Länder einfärben', land: 'Land', grenzen: 'Grenzen', grenzBreite: 'Grenzbreite',
			suche: 'Land suchen und auswählen', suchePh: 'z. B. Peru, dann Enter', kontinent: 'Kontinent',
			kontinentWaehlen: '– ganzen Kontinent wählen –',
			mitGebieten: 'beim Auswählen eines Landes gleich seine Außengebiete mit auswählen (Voreinstellung)',
			zuLegende: 'Außengebiete gehören zum Kontinent …',
			zuGeo: 'in dem sie liegen (geografisch, z. B. Französisch-Guayana → Südamerika)',
			zuPol: 'ihres Staates (politisch, z. B. Französisch-Guayana → Europa)',
			zuHinweis: 'Die Zuordnung gilt für die Kontinentwahl und für die Kontinentgruppen im SVG.',
			fuellung: 'Füllung', umrandung: 'Umrandung', breiteL: 'Breite', wieAlle: 'wie alle', ausblenden: 'ausblenden',
			hinsehen: 'Ansicht auf Auswahl ausrichten', azurueck: 'Auswahl zurücksetzen', aleer: 'Auswahl aufheben', allezurueck: 'alle Länder zurücksetzen',
			nichts: 'Nichts ausgewählt. Klicke ein Land auf der Kugel an, suche es oder wähle einen Kontinent.',
			ausgewaehlt: 'Ausgewählt', chipTitel: 'aus der Auswahl nehmen', farbenFuerAlle: 'Die Farben unten gelten für alle ausgewählten Länder.',
			gefunden: '{n} ausgewählt und in die Bildmitte gedreht.', nichtGefunden: 'Kein Land gefunden für „{q}“.',
			feinLaedt: 'Die feine Karte wird noch geladen, bitte gleich noch einmal.', feinLaedtKurz: 'feine Karte wird geladen …',
			laden: 'Karte wird geladen …', ladeFehler: 'Die Karte konnte nicht geladen werden',
			mitte: 'Mitte', fach: '-fach', erdradien: 'Erdradien',
			teilOzean: 'Ozean, Umriss, Hintergrund', farbe: 'Farbe', ozeanZeigen: 'Ozean zeigen', umrissZeigen: 'Umriss zeigen',
			hgFuellen: 'Hintergrund füllen (sonst durchsichtig)',
			teilLinien: 'Linien und Gitternetz', aequator: 'Äquator', wende: 'Wendekreise', polar: 'Polarkreise',
			nullm: 'Nullmeridian', m180: '180. Längengrad', gestrichelt: 'gestrichelt', netz: 'Gitternetz', netzAbstand: 'Abstand',
			hinweis180: 'Der 180. Längengrad ist nicht die Datumsgrenze; diese weicht an mehreren Stellen von ihm ab.',
			teilSchrift: 'Beschriftung der Erde', schriftLinien: 'Besondere Linien beschriften', schriftNetz: 'Gitternetz beschriften',
			besLinien: 'Besondere Linien:', netzDoppel: 'Gitternetz:', schriftgroesse: 'Schriftgröße (px)',
			lageL: 'Lage an den Breitenkreisen', lageB: 'Lage an den Längenkreisen',
			hinweisSchrift: 'Die Sprache der Beschriftung gilt auch für die Namen der Länder, Kontinente und Gruppen im SVG und PNG. Die Schriftgröße bezieht sich auf die Bildgröße in Pixeln. Findet eine Beschriftung an ihrer Stelle keinen Platz, rückt sie entlang ihrer Linie.',
			grund: 'Alle Einstellungen zurücksetzen', quellen: 'Quellen und Lizenzen',
			quellenListe: [
				'Geodaten: ' + QUELLEN_LINKS.ne + ', Maßstab 1:110 Mio. (beim Drehen) und 1:50 Mio., gemeinfrei. Natural Earth zeigt De-facto-Grenzen; umstrittene Gebiete sind teils eigene Flächen. Überseegebiete mit eigenem ISO-Ländercode (z. B. Französisch-Guayana, Réunion) sind eigene Flächen.',
				'Aufbereitung: ' + QUELLEN_LINKS.wa + ' von Mike Bostock, ISC-Lizenz.',
				'Projektion und Schnitt am Horizont: ' + QUELLEN_LINKS.d3 + ' von Mike Bostock u. a., ISC-Lizenz.',
				'Umwandlung der Daten: ' + QUELLEN_LINKS.tj + ' von Mike Bostock, ISC-Lizenz.',
				'Ländernamen: vom Browser (Unicode CLDR).',
				'Eigener Code: GPL-3.0-or-later, © 2026 Physikalis (physikalis.de). Alles läuft in deinem Browser; es wird nichts übertragen.'
			],
			vorschau: 'Vorschau des Erdausschnitts', svgModern: 'SVG modern', svgCorel: 'SVG für CorelDRAW', pngSpeichern: 'PNG speichern',
			hinweisExport: 'Exportiert wird in der Sprache der Beschriftung; für eine weitere Sprache diese umstellen und noch einmal exportieren. „SVG modern“ enthält Ländercodes, Namen und Beschriftung als echten Text auf dem Pfad. „SVG für CorelDRAW“ enthält nur Gruppen, Pfade und einzeln gesetzte Buchstaben, ohne Clip-Pfade und CSS. In beiden sind die Länder nach Kontinenten gruppiert.',
			nurLand: 'nur {land}', mitGebietenN: 'mit Außengebieten ({n})',
			datei: 'Erdausschnitt', ost: 'O', west: 'W', nord: 'N', sued: 'S'
		},
		en: {
			spracheWerkzeug: 'Tool language', spracheErde: 'Language of the labels',
			teilAnsicht: 'View',
			hilfeZiehen: 'Drag the globe with the mouse; zoom with the mouse wheel or two fingers. Click a country to select it.',
			laenge: 'Center longitude', breite: 'Center latitude', drehung: 'Rotation', zoom: 'Zoom',
			projektion: 'Projection', perspektive: 'Perspective (view from space)', ortho: 'orthographic (from a very great distance)',
			abstand: 'Distance from the Earth’s center', bildB: 'Image width (px)', bildH: 'Image height (px)', rand: 'Margin (px)',
			quadrat: 'Square', quer: 'Landscape', hoch: 'Portrait', norden: 'North up',
			teilLaender: 'Color countries', land: 'Land', grenzen: 'Borders', grenzBreite: 'Border width',
			suche: 'Find and select a country', suchePh: 'e.g. Peru, then Enter', kontinent: 'Continent',
			kontinentWaehlen: '– select a whole continent –',
			mitGebieten: 'also select a country’s overseas territories',
			zuLegende: 'Overseas territories belong to the continent …',
			zuGeo: 'in which they lie (geographic, e.g. French Guiana → South America)',
			zuPol: 'of their state (political, e.g. French Guiana → Europe)',
			zuHinweis: 'This applies to selecting continents and to the continent groups in the SVG.',
			fuellung: 'Fill', umrandung: 'Border', breiteL: 'Width', wieAlle: 'as all', ausblenden: 'hide',
			hinsehen: 'Center view on selection', azurueck: 'Reset selected countries', aleer: 'Clear selection', allezurueck: 'reset all countries',
			nichts: 'Nothing selected. Click a country on the globe, search for it or choose a continent.',
			ausgewaehlt: 'Selected', chipTitel: 'remove from selection', farbenFuerAlle: 'The colors below apply to all selected countries.',
			gefunden: '{n} selected and turned to the center.', nichtGefunden: 'No country found for “{q}”.',
			feinLaedt: 'The detailed map is still loading, please try again in a moment.', feinLaedtKurz: 'detailed map loading …',
			laden: 'Loading map …', ladeFehler: 'The map could not be loaded',
			mitte: 'Center', fach: '×', erdradien: 'Earth radii',
			teilOzean: 'Ocean, outline, background', farbe: 'Color', ozeanZeigen: 'Show ocean', umrissZeigen: 'Show outline',
			hgFuellen: 'Fill background (otherwise transparent)',
			teilLinien: 'Lines and graticule', aequator: 'Equator', wende: 'Tropics', polar: 'Polar circles',
			nullm: 'Prime meridian', m180: '180th meridian', gestrichelt: 'dashed', netz: 'Graticule', netzAbstand: 'Spacing',
			hinweis180: 'The 180th meridian is not the International Date Line; the date line departs from it in several places.',
			teilSchrift: 'Labels on the globe', schriftLinien: 'Label special lines', schriftNetz: 'Label graticule',
			besLinien: 'Special lines:', netzDoppel: 'Graticule:', schriftgroesse: 'Font size (px)',
			lageL: 'Position on the parallels', lageB: 'Position on the meridians',
			hinweisSchrift: 'The label language also applies to the names of countries, continents and groups in the SVG and PNG. The font size refers to the image size in pixels. If a label does not fit at its position, it moves along its line.',
			grund: 'Reset all settings', quellen: 'Sources and licenses',
			quellenListe: [
				'Geodata: ' + QUELLEN_LINKS.ne + ', scale 1:110 million (while rotating) and 1:50 million, public domain. Natural Earth shows de facto borders; disputed areas are partly separate areas. Overseas territories with their own ISO country code (e.g. French Guiana, Réunion) are separate areas.',
				'Preparation: ' + QUELLEN_LINKS.wa + ' by Mike Bostock, ISC license.',
				'Projection and clipping at the horizon: ' + QUELLEN_LINKS.d3 + ' by Mike Bostock et al., ISC license.',
				'Data conversion: ' + QUELLEN_LINKS.tj + ' by Mike Bostock, ISC license.',
				'Country names: from the browser (Unicode CLDR).',
				'Own code: GPL-3.0-or-later, © 2026 Physikalis (physikalis.de). Everything runs in your browser; nothing is transmitted.'
			],
			vorschau: 'Preview of the map', svgModern: 'SVG modern', svgCorel: 'SVG for CorelDRAW', pngSpeichern: 'Save PNG',
			hinweisExport: 'Export uses the language of the labels; for another language, switch it and export again. “SVG modern” contains country codes, names and labels as real text on a path. “SVG for CorelDRAW” contains only groups, paths and individually placed letters, without clip paths or CSS. In both, countries are grouped by continent.',
			nurLand: 'only {land}', mitGebietenN: 'with overseas territories ({n})',
			datei: 'Earth view', ost: 'E', west: 'W', nord: 'N', sued: 'S'
		},
		es: {
			spracheWerkzeug: 'Idioma de la herramienta', spracheErde: 'Idioma de los rótulos',
			teilAnsicht: 'Vista',
			hilfeZiehen: 'Arrastra el globo con el mouse; haz zoom con la rueda del mouse o con dos dedos. Haz clic en un país para seleccionarlo.',
			laenge: 'Longitud del centro', breite: 'Latitud del centro', drehung: 'Rotación', zoom: 'Zoom',
			projektion: 'Proyección', perspektive: 'Perspectiva (vista desde el espacio)', ortho: 'ortográfica (desde muy lejos)',
			abstand: 'Distancia al centro de la Tierra', bildB: 'Ancho de imagen (px)', bildH: 'Alto de imagen (px)', rand: 'Margen (px)',
			quadrat: 'Cuadrado', quer: 'Horizontal', hoch: 'Vertical', norden: 'Norte arriba',
			teilLaender: 'Colorear países', land: 'Tierra', grenzen: 'Fronteras', grenzBreite: 'Grosor de frontera',
			suche: 'Buscar y seleccionar un país', suchePh: 'p. ej. Perú, luego Enter', kontinent: 'Continente',
			kontinentWaehlen: '– seleccionar un continente entero –',
			mitGebieten: 'seleccionar también los territorios de ultramar del país',
			zuLegende: 'Los territorios de ultramar pertenecen al continente …',
			zuGeo: 'en el que se encuentran (geográfico, p. ej. Guayana Francesa → América del Sur)',
			zuPol: 'de su Estado (político, p. ej. Guayana Francesa → Europa)',
			zuHinweis: 'Se aplica a la selección de continentes y a los grupos de continentes en el SVG.',
			fuellung: 'Relleno', umrandung: 'Contorno', breiteL: 'Grosor', wieAlle: 'como todos', ausblenden: 'ocultar',
			hinsehen: 'Centrar la vista en la selección', azurueck: 'Restablecer países seleccionados', aleer: 'Quitar selección', allezurueck: 'restablecer todos los países',
			nichts: 'Nada seleccionado. Haz clic en un país del globo, búscalo o elige un continente.',
			ausgewaehlt: 'Seleccionados', chipTitel: 'quitar de la selección', farbenFuerAlle: 'Los colores de abajo se aplican a todos los países seleccionados.',
			gefunden: '{n} seleccionado y girado al centro.', nichtGefunden: 'Ningún país encontrado para «{q}».',
			feinLaedt: 'El mapa detallado aún se está cargando; inténtalo de nuevo en un momento.', feinLaedtKurz: 'cargando mapa detallado …',
			laden: 'Cargando mapa …', ladeFehler: 'No se pudo cargar el mapa',
			mitte: 'Centro', fach: '×', erdradien: 'radios terrestres',
			teilOzean: 'Océano, contorno, fondo', farbe: 'Color', ozeanZeigen: 'Mostrar océano', umrissZeigen: 'Mostrar contorno',
			hgFuellen: 'Rellenar el fondo (si no, transparente)',
			teilLinien: 'Líneas imaginarias y red geográfica', aequator: 'Ecuador', wende: 'Trópicos', polar: 'Círculos polares',
			nullm: 'Meridiano de Greenwich', m180: 'Meridiano 180', gestrichelt: 'discontinua', netz: 'Red geográfica', netzAbstand: 'Separación',
			hinweis180: 'El meridiano 180 no es la línea internacional de cambio de fecha; esta se desvía de él en varios lugares.',
			teilSchrift: 'Rótulos del globo', schriftLinien: 'Rotular las líneas imaginarias', schriftNetz: 'Rotular la red geográfica',
			besLinien: 'Líneas imaginarias:', netzDoppel: 'Red geográfica:', schriftgroesse: 'Tamaño de letra (px)',
			lageL: 'Posición en los paralelos', lageB: 'Posición en los meridianos',
			hinweisSchrift: 'El idioma de los rótulos se aplica también a los nombres de países, continentes y grupos en el SVG y el PNG. El tamaño de letra se refiere al tamaño de la imagen en píxeles. Si un rótulo no cabe en su posición, se desplaza a lo largo de su línea.',
			grund: 'Restablecer todos los ajustes', quellen: 'Fuentes y licencias',
			quellenListe: [
				'Datos geográficos: ' + QUELLEN_LINKS.ne + ', escala 1:110 millones (al girar) y 1:50 millones, dominio público. Natural Earth muestra fronteras de facto; las zonas en disputa son en parte superficies propias. Los territorios de ultramar con código ISO propio (p. ej. Guayana Francesa, Reunión) son superficies propias.',
				'Preparación: ' + QUELLEN_LINKS.wa + ' de Mike Bostock, licencia ISC.',
				'Proyección y recorte en el horizonte: ' + QUELLEN_LINKS.d3 + ' de Mike Bostock y otros, licencia ISC.',
				'Conversión de datos: ' + QUELLEN_LINKS.tj + ' de Mike Bostock, licencia ISC.',
				'Nombres de países: del navegador (Unicode CLDR).',
				'Código propio: GPL-3.0-or-later, © 2026 Physikalis (physikalis.de). Todo se ejecuta en tu navegador; no se transmite nada.'
			],
			vorschau: 'Vista previa del mapa', svgModern: 'SVG moderno', svgCorel: 'SVG para CorelDRAW', pngSpeichern: 'Guardar PNG',
			hinweisExport: 'Se exporta en el idioma de los rótulos; para otro idioma, cámbialo y exporta de nuevo. «SVG moderno» contiene códigos de país, nombres y rótulos como texto real sobre un trazado. «SVG para CorelDRAW» contiene solo grupos, trazados y letras colocadas una a una, sin trazados de recorte ni CSS. En ambos, los países están agrupados por continente.',
			nurLand: 'solo {land}', mitGebietenN: 'con territorios de ultramar ({n})',
			datei: 'Vista de la Tierra', ost: 'E', west: 'O', nord: 'N', sued: 'S'
		}
	};

	function uiText( sp, k ) {
		const u = UI[ sp ];
		return u && u[ k ] != null ? u[ k ] : UI.en[ k ];
	}

	function startSprache() {
		/* zuerst die Sprache der Seite (DE/EN/ES-Fassung), dann die des Browsers */
		const kand = [].concat( [ document.documentElement.lang ], navigator.languages || [ navigator.language ] );
		for ( const c of kand ) {
			let l = String( c || '' ).toLowerCase().split( '-' )[ 0 ];
			l = ERSATZ[ l ] || l;
			if ( SPRACHEN.includes( l ) ) {
				return l;
			}
		}
		return 'de';
	}


	/* ================= Oberfläche ================= */

	let zaehler = 0;

	function aufbauen( wurzel ) {
		const d3 = window.d3;
		const nr = ++zaehler;
		const datenUrl = ( wurzel.getAttribute( 'data-daten' ) || '' ).replace( /\/?$/, '/' );
		let S = kopie( GRUND );
		try {
			mischen( S, JSON.parse( localStorage.getItem( SPEICHER ) || '{}' ) );
		} catch ( e ) {}
		/* Auf der englischen oder spanischen Fassung der Seite gilt deren Sprache für das Werkzeug, auch wenn zuvor eine andere gespeichert war */
		const seitenSprache = ( wurzel.getAttribute( 'data-sprache' ) || '' ).toLowerCase();
		if ( ( seitenSprache === 'en' || seitenSprache === 'es' ) && S.ui !== seitenSprache ) {
			S.ui = seitenSprache;
			S.schrift.sprache = seitenSprache;
		}
		if ( ! LOCALE[ S.ui ] ) {
			S.ui = startSprache();
			S.schrift.sprache = S.ui;
		}
		if ( ! LOCALE[ S.schrift.sprache ] ) {
			S.schrift.sprache = S.ui;
		}
		const T = ( k ) => uiText( S.ui, k );
		SPRACH_URL = ( wurzel.getAttribute( 'data-sprachen' ) || '' ).replace( /\/?$/, '/' );
		SPRACH_VERSION = wurzel.getAttribute( 'data-version' ) || '';
		if ( ! wurzel.getAttribute( 'data-sprachen' ) ) {
			SPRACH_URL = '';
		}
		let GROB = null;
		let FEIN = null;
		const auswahl = new Set();

		const t = ( k ) => `<span data-t="${ k }"></span>`;
		const regler = ( s, k, min, max, step, extra ) =>
			`<label class="ph-erde-regler">${ t( k ) }<input type="range" min="${ min }" max="${ max }" step="${ step }" data-s="${ s }"${ extra || '' }><output data-zeige="${ s }"></output></label>`;
		const haken = ( s, k ) => `<label class="ph-erde-haken"><input type="checkbox" data-s="${ s }"> ${ t( k ) }</label>`;
		const farbe = ( s, k ) => `<label class="ph-erde-farbe"><input type="color" data-s="${ s }"> ${ t( k || 'farbe' ) }</label>`;
		const zahl = ( s, k, min, max, step ) => `<label class="ph-erde-zahl">${ t( k ) } <input type="number" min="${ min }" max="${ max }" step="${ step }" data-s="${ s }"></label>`;
		const linienZeile = ( k ) =>
			`<div class="ph-erde-zeile">${ haken( 'linien.' + k + '.an', k ) }${ farbe( 'linien.' + k + '.farbe' ) }${ zahl( 'linien.' + k + '.breite', 'breiteL', 0, 10, 0.1 ) }${ haken( 'linien.' + k + '.strich', 'gestrichelt' ) }</div>`;
		const sprachWahl = ( s, k ) =>
			`<label class="ph-erde-feld">${ t( k ) } <select data-s="${ s }">${ SPRACHLISTE.map( ( z ) => '<option value="' + z[ 0 ] + '" lang="' + z[ 0 ] + '">' + z[ 1 ] + '</option>' ).join( '' ) }</select></label>`;

		wurzel.innerHTML = `
<div class="ph-erde-steuerung">
	<div class="ph-erde-zeile ph-erde-sprachen">${ sprachWahl( 'ui', 'spracheWerkzeug' ) }${ sprachWahl( 'schrift.sprache', 'spracheErde' ) }</div>
	<details class="ph-erde-teil" open><summary data-t="teilAnsicht"></summary>
		<p class="ph-erde-hinweis" data-t="hilfeZiehen"></p>
		${ regler( 'laenge', 'laenge', -180, 180, 0.5 ) }
		${ regler( 'breite', 'breite', -90, 90, 0.5 ) }
		${ regler( 'drehung', 'drehung', -180, 180, 1 ) }
		${ regler( 'zoom', 'zoom', 0, 100, 0.1, ' data-log="1"' ) }
		<fieldset class="ph-erde-wahl"><legend data-t="projektion"></legend>
			<label><input type="radio" name="ph-erde-proj-${ nr }" value="perspektive" data-s="proj"> ${ t( 'perspektive' ) }</label>
			<label><input type="radio" name="ph-erde-proj-${ nr }" value="ortho" data-s="proj"> ${ t( 'ortho' ) }</label>
		</fieldset>
		${ regler( 'abstand', 'abstand', 1.2, 20, 0.1 ) }
		<div class="ph-erde-zeile">${ zahl( 'bildB', 'bildB', 100, 8000, 10 ) }${ zahl( 'bildH', 'bildH', 100, 8000, 10 ) }${ zahl( 'rand', 'rand', 0, 500, 1 ) }</div>
		<div class="ph-erde-zeile ph-erde-formate">
			<button type="button" class="ph-erde-klein" data-format="1000x1000" data-t="quadrat"></button>
			<button type="button" class="ph-erde-klein" data-format="1600x1000" data-t="quer"></button>
			<button type="button" class="ph-erde-klein" data-format="1000x1400" data-t="hoch"></button>
			<button type="button" class="ph-erde-klein" data-tat="norden" data-t="norden"></button>
		</div>
	</details>

	<details class="ph-erde-teil" open><summary data-t="teilLaender"></summary>
		<div class="ph-erde-zeile">${ farbe( 'land', 'land' ) }${ farbe( 'grenze', 'grenzen' ) }${ zahl( 'grenzBreite', 'grenzBreite', 0, 10, 0.1 ) }</div>
		<div class="ph-erde-zeile">
			<label class="ph-erde-feld">${ t( 'suche' ) } <input type="search" list="ph-erde-liste-${ nr }" class="ph-erde-suche" data-tph="suchePh"></label>
			<datalist id="ph-erde-liste-${ nr }"></datalist>
			<label class="ph-erde-feld">${ t( 'kontinent' ) } <select class="ph-erde-kontinent"><option value="">–</option></select></label>
		</div>
		<div class="ph-erde-zeile">${ haken( 'mitGebieten', 'mitGebieten' ) }</div>
		<fieldset class="ph-erde-wahl"><legend data-t="zuLegende"></legend>
			<label><input type="radio" name="ph-erde-zu-${ nr }" value="geografisch" data-s="zuordnung"> ${ t( 'zuGeo' ) }</label>
			<label><input type="radio" name="ph-erde-zu-${ nr }" value="politisch" data-s="zuordnung"> ${ t( 'zuPol' ) }</label>
		</fieldset>
		<p class="ph-erde-hinweis" data-t="zuHinweis"></p>
		<div class="ph-erde-auswahl" aria-live="polite"></div>
		<div class="ph-erde-zeile ph-erde-auswahlfelder">
			<label class="ph-erde-farbe"><input type="color" class="ph-erde-afill" value="#e8741e"> ${ t( 'fuellung' ) }</label>
			<label class="ph-erde-farbe"><input type="color" class="ph-erde-astroke" value="#6b6b6b"> ${ t( 'umrandung' ) }</label>
			<label class="ph-erde-zahl">${ t( 'breiteL' ) } <input type="number" min="0" max="10" step="0.1" class="ph-erde-abreite" data-tph="wieAlle"></label>
			<label class="ph-erde-haken"><input type="checkbox" class="ph-erde-aaus"> ${ t( 'ausblenden' ) }</label>
		</div>
		<div class="ph-erde-zeile">
			<button type="button" class="ph-erde-klein" data-tat="hinsehen" data-t="hinsehen"></button>
			<button type="button" class="ph-erde-klein" data-tat="azurueck" data-t="azurueck"></button>
			<button type="button" class="ph-erde-klein" data-tat="aleer" data-t="aleer"></button>
			<button type="button" class="ph-erde-klein" data-tat="allezurueck" data-t="allezurueck"></button>
		</div>
	</details>

	<details class="ph-erde-teil"><summary data-t="teilOzean"></summary>
		<div class="ph-erde-zeile">${ haken( 'ozean', 'ozeanZeigen' ) }${ farbe( 'ozeanFarbe' ) }</div>
		<div class="ph-erde-zeile">${ haken( 'umriss', 'umrissZeigen' ) }${ farbe( 'umrissFarbe' ) }${ zahl( 'umrissBreite', 'breiteL', 0, 10, 0.1 ) }</div>
		<div class="ph-erde-zeile">${ haken( 'hg', 'hgFuellen' ) }${ farbe( 'hgFarbe' ) }</div>
	</details>

	<details class="ph-erde-teil"><summary data-t="teilLinien"></summary>
		${ linienZeile( 'aequator' ) }
		${ linienZeile( 'wende' ) }
		${ linienZeile( 'polar' ) }
		${ linienZeile( 'nullm' ) }
		${ linienZeile( 'm180' ) }
		<div class="ph-erde-zeile">${ haken( 'netz.an', 'netz' ) }
			<label class="ph-erde-zahl">${ t( 'netzAbstand' ) } <select data-s="netz.abstand"><option value="5">5°</option><option value="10">10°</option><option value="15">15°</option><option value="20">20°</option><option value="30">30°</option><option value="45">45°</option></select></label>
			${ farbe( 'netz.farbe' ) }${ zahl( 'netz.breite', 'breiteL', 0, 10, 0.1 ) }</div>
		<p class="ph-erde-hinweis" data-t="hinweis180"></p>
	</details>

	<details class="ph-erde-teil"><summary data-t="teilSchrift"></summary>
		<div class="ph-erde-zeile">${ haken( 'schrift.linien', 'schriftLinien' ) }${ haken( 'schrift.netz', 'schriftNetz' ) }</div>
		<div class="ph-erde-zeile">${ t( 'besLinien' ) } ${ zahl( 'schrift.groesse', 'schriftgroesse', 4, 80, 0.5 ) }${ farbe( 'schrift.farbe' ) }</div>
		<div class="ph-erde-zeile">${ t( 'netzDoppel' ) } ${ zahl( 'schrift.groesseNetz', 'schriftgroesse', 4, 80, 0.5 ) }${ farbe( 'schrift.farbeNetz' ) }</div>
		${ regler( 'schrift.lageL', 'lageL', -1, 1, 0.01 ) }
		${ regler( 'schrift.lageB', 'lageB', -1, 1, 0.01 ) }
		<p class="ph-erde-hinweis" data-t="hinweisSchrift"></p>
	</details>

	<p class="ph-erde-zeile"><button type="button" class="ph-erde-klein" data-tat="grund" data-t="grund"></button></p>

	<details class="ph-erde-quellen"><summary data-t="quellen"></summary>
		<ul data-thtml="quellenListe"></ul>
	</details>
</div>
<div class="ph-erde-ausgabe">
	<div class="ph-erde-buehne"><canvas class="ph-erde-leinwand" role="img" data-taria="vorschau"></canvas><p class="ph-erde-laden" data-t="laden"></p></div>
	<p class="ph-erde-info" aria-live="polite"></p>
	<div class="ph-erde-knoepfe">
		<button type="button" class="ph-erde-knopf" data-tat="svg" data-t="svgModern"></button>
		<button type="button" class="ph-erde-knopf" data-tat="corel" data-t="svgCorel"></button>
		<button type="button" class="ph-erde-knopf ph-erde-zweit" data-tat="png" data-t="pngSpeichern"></button>
		<label class="ph-erde-zahl">PNG <select data-s="pngFaktor"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
	</div>
	<p class="ph-erde-hinweis" data-t="hinweisExport"></p>
</div>`;

		const $ = ( s ) => wurzel.querySelector( s );

		/* Oberfläche in der gewählten Sprache beschriften */
		function uebersetzen() {
			wurzel.querySelectorAll( '[data-t]' ).forEach( ( e ) => {
				e.textContent = T( e.getAttribute( 'data-t' ) );
			} );
			wurzel.querySelectorAll( '[data-tph]' ).forEach( ( e ) => {
				e.placeholder = T( e.getAttribute( 'data-tph' ) );
			} );
			wurzel.querySelectorAll( '[data-taria]' ).forEach( ( e ) => {
				e.setAttribute( 'aria-label', T( e.getAttribute( 'data-taria' ) ) );
			} );
			wurzel.querySelectorAll( '[data-thtml]' ).forEach( ( e ) => {
				e.innerHTML = T( e.getAttribute( 'data-thtml' ) ).map( ( z ) => '<li>' + z + '</li>' ).join( '' );
			} );
			wurzel.setAttribute( 'lang', S.ui );
		}
		uebersetzen();
		const leinwand = $( '.ph-erde-leinwand' );
		const ctx = leinwand.getContext( '2d' );
		const info = $( '.ph-erde-info' );

		/* ---- Bindung der Felder ---- */
		const ZOOM_MIN = 0.5;
		const ZOOM_FAKTOR = 80; // 0,5 … 40
		const felder = Array.from( wurzel.querySelectorAll( '[data-s]' ) );

		function anzeige( s, v ) {
			const sp = S.ui;
			if ( s === 'laenge' ) {
				return laengeText( v, sp );
			}
			if ( s === 'breite' ) {
				return breiteText( v, sp );
			}
			if ( s === 'drehung' ) {
				return zahlText( v, sp ) + '°';
			}
			if ( s === 'zoom' ) {
				return zahlText( v, sp, 2 ) + T( 'fach' );
			}
			if ( s === 'abstand' ) {
				return zahlText( v, sp ) + ' ' + T( 'erdradien' );
			}
			return zahlText( v * 100, sp, 0 ) + ' %';
		}

		function felderSetzen() {
			felder.forEach( ( e ) => {
				const s = e.getAttribute( 'data-s' );
				const v = holen( S, s );
				if ( e.type === 'checkbox' ) {
					e.checked = !! v;
				} else if ( e.type === 'radio' ) {
					e.checked = e.value === v;
				} else if ( e.hasAttribute( 'data-log' ) ) {
					e.value = ( 100 * Math.log( v / ZOOM_MIN ) ) / Math.log( ZOOM_FAKTOR );
				} else if ( document.activeElement !== e ) {
					e.value = v;
				}
			} );
			wurzel.querySelectorAll( '[data-zeige]' ).forEach( ( o ) => {
				o.textContent = anzeige( o.getAttribute( 'data-zeige' ), holen( S, o.getAttribute( 'data-zeige' ) ) );
			} );
			wurzel.querySelector( '[data-s="abstand"]' ).closest( 'label' ).hidden = S.proj !== 'perspektive';
		}

		felder.forEach( ( e ) => {
			e.addEventListener( e.type === 'checkbox' || e.type === 'radio' || e.tagName === 'SELECT' ? 'change' : 'input', () => {
				const s = e.getAttribute( 'data-s' );
				let v;
				if ( e.type === 'checkbox' ) {
					v = e.checked;
				} else if ( e.type === 'radio' ) {
					if ( ! e.checked ) {
						return;
					}
					v = e.value;
				} else if ( e.hasAttribute( 'data-log' ) ) {
					v = ZOOM_MIN * Math.pow( ZOOM_FAKTOR, +e.value / 100 );
				} else if ( e.type === 'range' || e.type === 'number' ) {
					v = parseFloat( e.value );
					if ( ! isFinite( v ) ) {
						return;
					}
				} else if ( s === 'netz.abstand' || s === 'pngFaktor' ) {
					v = +e.value;
				} else {
					v = e.value;
				}
				setzen( S, s, v );
				if ( s === 'bildB' || s === 'bildH' ) {
					S.bildB = Math.max( 100, Math.min( 8000, S.bildB ) );
					S.bildH = Math.max( 100, Math.min( 8000, S.bildH ) );
					groesse();
				}
				if ( s === 'ui' || s === 'schrift.sprache' ) {
					spracheLaden( v ).then( () => {
						if ( s === 'ui' ) {
							uebersetzen();
						}
						listenFuellen();
						felderSetzen();
						neu();
					} );
				}
				felderSetzen();
				neu( e.type === 'range' );
			} );
		} );

		/* ---- Länderwahl ---- */
		const suche = $( '.ph-erde-suche' );
		const kontWahl = $( '.ph-erde-kontinent' );

		function listenFuellen() {
			const sp = S.ui;
			const daten = FEIN || GROB;
			if ( ! daten ) {
				return;
			}
			$( 'datalist' ).innerHTML = daten
				.map( ( f ) => f.ph.namen[ sp ] )
				.sort( ( a, b ) => a.localeCompare( b, LOCALE[ sp ] ) )
				.map( ( n ) => '<option value="' + esc( n ) + '">' )
				.join( '' );
			kontWahl.innerHTML = '<option value="">' + esc( T( 'kontinentWaehlen' ) ) + '</option>' + Object.keys( LD.kontinente ).map( ( k ) => '<option value="' + k + '">' + esc( kontName( k, sp ) ) + '</option>' ).join( '' );
			auswahlZeigen();
		}

		function auswahlZeigen() {
			const sp = S.ui;
			const daten = FEIN || GROB || [];
			const namen = daten.filter( ( f ) => auswahl.has( f.ph.key ) ).map( ( f ) => f.ph.namen[ sp ] ).sort( ( a, b ) => a.localeCompare( b, LOCALE[ sp ] ) );
			const box = $( '.ph-erde-auswahl' );
			const gewaehlt = daten.filter( ( f ) => auswahl.has( f.ph.key ) ).sort( ( a, b ) => a.ph.namen[ sp ].localeCompare( b.ph.namen[ sp ], LOCALE[ sp ] ) );
			if ( ! gewaehlt.length ) {
				box.textContent = T( 'nichts' );
			} else {
				/* je ausgewähltem Land mit Außengebieten: nur das Land oder mit Außengebieten */
				const wahl = gewaehlt.map( ( f ) => {
					const g = gebieteVon( f );
					if ( ! g.length ) {
						return '';
					}
					const alle = g.every( ( x ) => auswahl.has( x.ph.key ) );
					const keins = ! g.some( ( x ) => auswahl.has( x.ph.key ) );
					const liste = g.map( ( x ) => x.ph.namen[ sp ] ).sort( ( a, b ) => a.localeCompare( b, LOCALE[ sp ] ) ).join( ', ' );
					return '<span class="ph-erde-gebietwahl" role="group" aria-label="' + esc( f.ph.namen[ sp ] ) + '">' +
						'<button type="button" class="ph-erde-chip ph-erde-schalter" data-nur="' + esc( f.ph.key ) + '" aria-pressed="' + keins + '">' + esc( T( 'nurLand' ).replace( '{land}', f.ph.namen[ sp ] ) ) + '</button>' +
						'<button type="button" class="ph-erde-chip ph-erde-schalter" data-mit="' + esc( f.ph.key ) + '" aria-pressed="' + alle + '" title="' + esc( liste ) + '">' + esc( T( 'mitGebietenN' ).replace( '{n}', g.length ) ) + '</button></span>';
				} ).filter( Boolean );
				box.innerHTML = ( wahl.length ? '<div class="ph-erde-gebiete">' + wahl.join( ' ' ) + '</div>' : '' ) +
					'<span class="ph-erde-fett">' + esc( T( 'ausgewaehlt' ) ) + ' (' + gewaehlt.length + '):</span> ' + gewaehlt.slice( 0, 40 ).map( ( f ) =>
					'<button type="button" class="ph-erde-chip" data-weg="' + esc( f.ph.key ) + '" title="' + esc( T( 'chipTitel' ) ) + '">' + esc( f.ph.namen[ sp ] ) + ' <span aria-hidden="true">×</span></button>' ).join( ' ' ) +
					( gewaehlt.length > 40 ? ' …' : '' ) + '<br><span class="ph-erde-hinweis">' + esc( T( 'farbenFuerAlle' ) ) + '</span>';
			}
			$( '.ph-erde-auswahlfelder' ).classList.toggle( 'ph-erde-aus', ! namen.length );
			const erst = daten.find( ( f ) => auswahl.has( f.ph.key ) );
			if ( erst ) {
				const st = stil( S, erst );
				$( '.ph-erde-afill' ).value = st.fill;
				$( '.ph-erde-astroke' ).value = st.stroke;
				const e = S.laender[ erst.ph.key ] || {};
				$( '.ph-erde-abreite' ).value = e.breite != null ? e.breite : '';
				$( '.ph-erde-aaus' ).checked = !! e.aus;
			}
		}

		/* Außengebiete eines Staates (Überseegebiete, abgetrennte Inselgruppen) */
		function gebieteVon( f ) {
			const daten = FEIN || GROB || [];
			return f.ph.iso ? daten.filter( ( x ) => x.ph.zu === f.ph.iso ) : [];
		}

		/* Land wählen oder abwählen; die Voreinstellung entscheidet, ob die Außengebiete mitkommen */
		function mitGebieten( f ) {
			return S.mitGebieten ? [ f ].concat( gebieteVon( f ) ) : [ f ];
		}
		function waehlen( f, an ) {
			mitGebieten( f ).forEach( ( x ) => ( an ? auswahl.add( x.ph.key ) : auswahl.delete( x.ph.key ) ) );
		}

		function aufAuswahl( fn ) {
			auswahl.forEach( ( k ) => {
				const e = S.laender[ k ] || ( S.laender[ k ] = {} );
				fn( e );
				if ( ! Object.keys( e ).length ) {
					delete S.laender[ k ];
				}
			} );
			neu();
		}

		$( '.ph-erde-afill' ).addEventListener( 'input', ( ev ) => aufAuswahl( ( e ) => ( e.fill = ev.target.value ) ) );
		$( '.ph-erde-astroke' ).addEventListener( 'input', ( ev ) => aufAuswahl( ( e ) => ( e.stroke = ev.target.value ) ) );
		$( '.ph-erde-abreite' ).addEventListener( 'input', ( ev ) => aufAuswahl( ( e ) => {
			const v = parseFloat( ev.target.value );
			if ( isFinite( v ) ) {
				e.breite = v;
			} else {
				delete e.breite;
			}
		} ) );
		$( '.ph-erde-aaus' ).addEventListener( 'change', ( ev ) => aufAuswahl( ( e ) => {
			if ( ev.target.checked ) {
				e.aus = true;
			} else {
				delete e.aus;
			}
		} ) );

		const ohneAkzent = ( t ) => String( t ).normalize( 'NFD' ).replace( /\p{M}/gu, '' ).toLowerCase().trim();

		/* genau: nur vollständiger Name; sonst auch Anfang oder Teil des Namens */
		function landSuchen( genau ) {
			const sp = S.ui;
			const n = ohneAkzent( suche.value );
			if ( ! n ) {
				return;
			}
			const daten = FEIN || GROB || [];
			/* auch die langen CLDR-Namen finden (z. B. „Vereinigte Staaten“ neben „USA“) */
			const lang = ( f, l ) => {
				try {
					return f.ph.iso && NAMEN[ l ] ? NAMEN[ l ].of( f.ph.iso ) : '';
				} catch ( e ) {
					return '';
				}
			};
			const namen = ( f ) => [ f.ph.namen[ sp ], f.ph.namen.de, f.ph.namen.en, f.ph.namen.es, lang( f, sp ), lang( f, 'de' ), lang( f, 'en' ), f.ph.key ].concat( genau ? [] : [ f.ph.iso ] ).filter( Boolean ).map( ohneAkzent );
			let f = daten.find( ( x ) => namen( x ).includes( n ) );
			if ( ! f && ! genau ) {
				f = daten.find( ( x ) => namen( x ).some( ( m ) => m.startsWith( n ) ) ) || daten.find( ( x ) => namen( x ).some( ( m ) => m.includes( n ) ) );
			}
			if ( ! f ) {
				if ( ! genau ) {
					melden( T( 'nichtGefunden' ).replace( '{q}', suche.value ) );
				}
				return;
			}
			waehlen( f, true );
			suche.value = '';
			melden( T( 'gefunden' ).replace( '{n}', f.ph.namen[ sp ] ) );
			const c = d3.geoCentroid( f );
			S.laenge = Math.round( c[ 0 ] * 2 ) / 2;
			S.breite = Math.round( c[ 1 ] * 2 ) / 2;
			auswahlZeigen();
			felderSetzen();
			neu();
		}

		/* Während des Tippens nichts auswählen; nur wenn ein Vorschlag aus der Liste gewählt wurde */
		suche.addEventListener( 'input', ( ev ) => {
			if ( ! ( ev instanceof InputEvent ) || ev.inputType === 'insertReplacementText' ) {
				landSuchen( true );
			}
		} );
		suche.addEventListener( 'keydown', ( ev ) => {
			if ( ev.key === 'Enter' ) {
				ev.preventDefault();
				landSuchen( false );
			}
		} );
		kontWahl.addEventListener( 'change', () => {
			const k = kontWahl.value;
			if ( k ) {
				( FEIN || GROB || [] ).forEach( ( f ) => kontinentVon( S, f ) === k && auswahl.add( f.ph.key ) );
				kontWahl.value = '';
				auswahlZeigen();
				neu();
			}
		} );

		function hinsehen() {
			const daten = ( FEIN || GROB || [] ).filter( ( f ) => auswahl.has( f.ph.key ) );
			if ( ! daten.length ) {
				return;
			}
			const sammlung = { type: 'FeatureCollection', features: daten };
			const c = d3.geoCentroid( sammlung );
			let r = 0;
			daten.forEach( ( f ) => {
				const b = d3.geoBounds( f );
				[ [ b[ 0 ][ 0 ], b[ 0 ][ 1 ] ], [ b[ 1 ][ 0 ], b[ 1 ][ 1 ] ], [ b[ 0 ][ 0 ], b[ 1 ][ 1 ] ], [ b[ 1 ][ 0 ], b[ 0 ][ 1 ] ] ].forEach( ( q ) => {
					r = Math.max( r, d3.geoDistance( q, c ) * GRAD );
				} );
			} );
			S.laenge = Math.round( c[ 0 ] * 2 ) / 2;
			S.breite = Math.round( c[ 1 ] * 2 ) / 2;
			const H = horizont( S );
			S.zoom = Math.max( 1, Math.min( 40, ( 0.8 * H ) / Math.max( r, 0.5 ) ) );
			felderSetzen();
			neu();
		}

		/* ---- Knöpfe ---- */
		wurzel.addEventListener( 'click', ( ev ) => {
			const b = ev.target.closest( 'button' );
			if ( ! b ) {
				return;
			}
			const fmt = b.getAttribute( 'data-format' );
			if ( fmt ) {
				const [ bw, bh ] = fmt.split( 'x' ).map( Number );
				S.bildB = bw;
				S.bildH = bh;
				groesse();
				felderSetzen();
				neu();
				return;
			}
			const nur = b.getAttribute( 'data-nur' );
			const mit = b.getAttribute( 'data-mit' );
			if ( nur || mit ) {
				const f = ( FEIN || GROB || [] ).find( ( x ) => x.ph.key === ( nur || mit ) );
				if ( f ) {
					gebieteVon( f ).forEach( ( x ) => ( mit ? auswahl.add( x.ph.key ) : auswahl.delete( x.ph.key ) ) );
				}
				auswahlZeigen();
				neu();
				return;
			}
			const weg = b.getAttribute( 'data-weg' );
			if ( weg ) {
				auswahl.delete( weg );
				auswahlZeigen();
				neu();
				return;
			}
			const tat = b.getAttribute( 'data-tat' );
			if ( tat === 'norden' ) {
				S.drehung = 0;
			} else if ( tat === 'hinsehen' ) {
				hinsehen();
			} else if ( tat === 'azurueck' ) {
				auswahl.forEach( ( k ) => delete S.laender[ k ] );
			} else if ( tat === 'aleer' ) {
				auswahl.clear();
			} else if ( tat === 'allezurueck' ) {
				S.laender = {};
			} else if ( tat === 'grund' ) {
				const ui = S.ui;
				S = kopie( GRUND );
				S.ui = ui;
				S.schrift.sprache = ui;
				auswahl.clear();
				listenFuellen();
				groesse();
			} else if ( tat === 'svg' || tat === 'corel' || tat === 'png' ) {
				exportieren( tat );
				return;
			} else {
				return;
			}
			auswahlZeigen();
			felderSetzen();
			neu();
		} );

		/* ---- Zeichnen ---- */
		let meldung = '';
		let meldungUhr = 0;
		function melden( t ) {
			meldung = t;
			info.textContent = t;
			clearTimeout( meldungUhr );
			meldungUhr = setTimeout( () => {
				meldung = '';
				neu();
			}, 3500 );
		}
		let geplant = false;
		let grob = false;
		let feinUhr = 0;
		let speicherUhr = 0;

		function groesse() {
			const cssB = leinwand.clientWidth || 600;
			const dpr = window.devicePixelRatio || 1;
			leinwand.style.aspectRatio = S.bildB + ' / ' + S.bildH;
			const nb = Math.round( cssB * dpr );
			const nh = Math.round( ( cssB * dpr * S.bildH ) / S.bildB );
			/* Zuweisen leert die Leinwand, deshalb nur bei echter Änderung */
			if ( leinwand.width !== nb || leinwand.height !== nh ) {
				leinwand.width = nb;
				leinwand.height = nh;
				neu();
			}
		}

		function malen() {
			geplant = false;
			const daten = grob ? GROB || FEIN : FEIN || GROB;
			if ( ! daten ) {
				return;
			}
			const k = leinwand.width / S.bildB;
			ctx.setTransform( 1, 0, 0, 1, 0, 0 );
			ctx.clearRect( 0, 0, leinwand.width, leinwand.height );
			ctx.setTransform( k, 0, 0, k, 0, 0 );
			zeichnen( ctx, S, daten, S.bildB, S.bildH, { grob, auswahl, massstab: k } );
			info.textContent = meldung || T( 'mitte' ) + ' ' + laengeText( S.laenge, S.ui ) + ', ' + breiteText( S.breite, S.ui ) + ' · ' + T( 'zoom' ) + ' ' + zahlText( S.zoom, S.ui, 2 ) + T( 'fach' ) + ' · ' + S.bildB + ' × ' + S.bildH + ' px' + ( FEIN ? '' : ' · ' + T( 'feinLaedtKurz' ) );
			clearTimeout( speicherUhr );
			speicherUhr = setTimeout( () => {
				try {
					localStorage.setItem( SPEICHER, JSON.stringify( S ) );
				} catch ( e ) {}
			}, 400 );
		}

		function neu( schnell ) {
			if ( schnell ) {
				grob = true;
				clearTimeout( feinUhr );
				feinUhr = setTimeout( () => {
					grob = false;
					neu();
				}, 180 );
			}
			if ( ! geplant ) {
				geplant = true;
				requestAnimationFrame( malen );
			}
		}

		/* ---- Ziehen, Zoomen, Anklicken ---- */
		const zeiger = new Map();
		let weg = 0;
		let gradJePx = 0.1;

		function bildPunkt( ev ) {
			const r = leinwand.getBoundingClientRect();
			return [ ( ( ev.clientX - r.left ) * S.bildB ) / r.width, ( ( ev.clientY - r.top ) * S.bildH ) / r.height ];
		}

		function gradJePixel() {
			const p = projektion( S, S.bildB, S.bildH, true );
			const a = p.invert( [ S.bildB / 2, S.bildH / 2 ] );
			const b = p.invert( [ S.bildB / 2 + 1, S.bildH / 2 ] );
			return a && b ? d3.geoDistance( a, b ) * GRAD : 0.1;
		}

		leinwand.addEventListener( 'pointerdown', ( ev ) => {
			leinwand.setPointerCapture( ev.pointerId );
			zeiger.set( ev.pointerId, bildPunkt( ev ) );
			weg = 0;
			gradJePx = gradJePixel();
		} );
		leinwand.addEventListener( 'pointermove', ( ev ) => {
			if ( ! zeiger.has( ev.pointerId ) ) {
				return;
			}
			const alt = zeiger.get( ev.pointerId );
			const jetzt = bildPunkt( ev );
			if ( zeiger.size === 1 ) {
				let dx = jetzt[ 0 ] - alt[ 0 ];
				let dy = jetzt[ 1 ] - alt[ 1 ];
				weg += Math.hypot( dx, dy );
				const g = ( S.drehung * Math.PI ) / 180;
				const rx = dx * Math.cos( g ) + dy * Math.sin( g );
				const ry = -dx * Math.sin( g ) + dy * Math.cos( g );
				dx = rx;
				dy = ry;
				S.laenge = Math.round( normLaenge( S.laenge - dx * gradJePx ) * 100 ) / 100;
				S.breite = Math.round( Math.max( -90, Math.min( 90, S.breite + dy * gradJePx ) ) * 100 ) / 100;
			} else if ( zeiger.size === 2 ) {
				const anderer = Array.from( zeiger.entries() ).find( ( [ id ] ) => id !== ev.pointerId )[ 1 ];
				const vorher = Math.hypot( alt[ 0 ] - anderer[ 0 ], alt[ 1 ] - anderer[ 1 ] );
				const nachher = Math.hypot( jetzt[ 0 ] - anderer[ 0 ], jetzt[ 1 ] - anderer[ 1 ] );
				if ( vorher > 10 ) {
					S.zoom = Math.max( ZOOM_MIN, Math.min( ZOOM_MIN * ZOOM_FAKTOR, S.zoom * ( nachher / vorher ) ) );
				}
				weg += 10;
			}
			zeiger.set( ev.pointerId, jetzt );
			felderSetzen();
			neu( true );
		} );
		const loslassen = ( ev ) => {
			if ( ! zeiger.has( ev.pointerId ) ) {
				return;
			}
			if ( zeiger.size === 1 && weg < 4 && ev.type === 'pointerup' ) {
				anklicken( bildPunkt( ev ) );
			}
			zeiger.delete( ev.pointerId );
		};
		leinwand.addEventListener( 'pointerup', loslassen );
		leinwand.addEventListener( 'pointercancel', loslassen );
		leinwand.addEventListener( 'wheel', ( ev ) => {
			ev.preventDefault();
			S.zoom = Math.max( ZOOM_MIN, Math.min( ZOOM_MIN * ZOOM_FAKTOR, S.zoom * Math.exp( -ev.deltaY * 0.0015 ) ) );
			felderSetzen();
			neu( true );
		}, { passive: false } );

		function anklicken( q ) {
			const p = projektion( S, S.bildB, S.bildH, false );
			const ll = p.invert( q );
			if ( ! ll || ! isFinite( ll[ 0 ] ) || d3.geoDistance( ll, [ S.laenge, S.breite ] ) * GRAD > horizont( S ) ) {
				return;
			}
			const f = ( FEIN || GROB || [] ).find( ( x ) => d3.geoContains( x, ll ) );
			if ( ! f ) {
				return;
			}
			waehlen( f, ! auswahl.has( f.ph.key ) );
			auswahlZeigen();
			neu();
		}

		/* ---- Export ---- */
		function dateiname( endung ) {
			/* in der Sprache der Beschriftung, damit Exporte in mehreren Sprachen verschiedene Namen bekommen */
			const sp = S.schrift.sprache;
			const D = ( k ) => uiText( sp, k );
			const kurz = ( x, pos, neg ) => zahlText( Math.abs( x ), sp ) + ( Math.abs( x ) < 1e-9 ? '' : x > 0 ? pos : neg );
			return D( 'datei' ) + ' ' + kurz( normLaenge( S.laenge ), D( 'ost' ), D( 'west' ) ) + ' ' + kurz( S.breite, D( 'nord' ), D( 'sued' ) ) + endung;
		}

		function pngBlob( S2 ) {
			const f = Math.max( 1, Math.min( +S2.pngFaktor || 1, Math.floor( 16000 / Math.max( S2.bildB, S2.bildH ) ) ) );
			const c = document.createElement( 'canvas' );
			c.width = Math.round( S2.bildB * f );
			c.height = Math.round( S2.bildH * f );
			const x = c.getContext( '2d' );
			x.setTransform( f, 0, 0, f, 0, 0 );
			zeichnen( x, S2, FEIN, S2.bildB, S2.bildH, { grob: false } );
			return new Promise( ( fertig ) => c.toBlob( fertig, 'image/png' ) );
		}

		async function exportieren( art ) {
			if ( ! FEIN ) {
				melden( T( 'feinLaedt' ) );
				return;
			}
			const endung = art === 'corel' ? ' CorelDRAW.svg' : art === 'svg' ? ' modern.svg' : '.png';
			const datei = async ( S2 ) => ( art === 'png' ? pngBlob( S2 ) : new Blob( [ svgErzeugen( S2, FEIN, art ) ], { type: 'image/svg+xml;charset=utf-8' } ) );
			const b = await datei( S );
			if ( b ) {
				speichern( b, dateiname( endung ) );
			}
		}

		/* ---- Start ---- */
		groesse();
		felderSetzen();
		Promise.all( [ spracheLaden( S.ui ), spracheLaden( S.schrift.sprache ) ] ).then( () => {
			uebersetzen();
			listenFuellen();
			felderSetzen();
			neu();
		} );
		if ( window.ResizeObserver ) {
			new ResizeObserver( groesse ).observe( leinwand );
		}
		const laden = ( name ) => fetch( datenUrl + name ).then( ( r ) => {
			if ( ! r.ok ) {
				throw new Error( name + ': ' + r.status );
			}
			return r.json();
		} );
		laden( 'countries-110m.json' )
			.then( ( topo ) => {
				GROB = aufbereiten( topo );
				$( '.ph-erde-laden' ).hidden = true;
				listenFuellen();
				neu();
				return laden( 'countries-50m.json' );
			} )
			.then( ( topo ) => {
				FEIN = aufbereiten( topo );
				listenFuellen();
				neu();
			} )
			.catch( ( e ) => {
				$( '.ph-erde-laden' ).textContent = T( 'ladeFehler' ) + ' (' + e.message + ').';
			} );

		/* für Tests */
		wurzel.physikalisErde = { S: () => S, svg: ( m ) => svgErzeugen( S, FEIN || GROB, m ), auswahl, bereit: () => !! FEIN, neu, intern: { projektion, linienListe, etikett, etiketten, kaestenUeberlappen, sichtRadius, scheibe, horizont, UI, TEXTE, BESCHR, LD, spracheLaden } };
	}

	function start() {
		if ( ! window.d3 || ! window.d3.geoSatellite || ! window.topojson ) {
			return;
		}
		document.querySelectorAll( '[data-werkzeug="erdausschnitt"]' ).forEach( ( w ) => {
			if ( ! w.physikalisErde ) {
				aufbauen( w );
			}
		} );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
}() );
