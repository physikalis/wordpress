/**
 * Physikalis-Blöcke: Verhalten auf der Website (Wortschatz, Rechenaufgabe, Video, Filter).
 * Keine Cookies, kein Laden fremder Inhalte ohne Klick.
 * GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';

	/* ---------- Sprache der Seite: Texte und Zahlenschreibweise ---------- */
	const SPRACHE = ( document.documentElement.lang || 'de' ).slice( 0, 2 );
	const TEXTE = {
		en: {
			'Ergebnis': 'Result', 'Zahlenwert': 'Numerical value', 'Einheit': 'Unit', 'Prüfen': 'Check', 'Tipp': 'Hint', 'Neue Werte': 'New values',
			'Lösung zeigen': 'Show solution', 'Lösung: ': 'Solution: ', 'Richtig! ': 'Correct! ',
			'Diese Aufgabe ist noch nicht vollständig eingerichtet.': 'This exercise is not fully set up yet.',
			'Gib zuerst einen Zahlenwert ein.': 'Enter a numerical value first.',
			' oder hol dir einen Tipp.': ' or get a hint.',
			'Das stimmt noch nicht. Prüfe deine Rechnung': 'That is not right yet. Check your calculation',
			'Der Zahlenwert stimmt. Ergänze die Einheit.': 'The numerical value is correct. Add the unit.',
			'Zahlenwert und Einheit passen nicht zusammen. Prüfe den Vorsatz der Einheit (zum Beispiel m oder k).': 'The numerical value and the unit do not match. Check the prefix of the unit (for example, m or k).',
			'Der Zahlenwert stimmt, die Einheit nicht. Prüfe die Einheit.': 'The numerical value is correct, but the unit is not. Check the unit.',
			'Das stimmt noch nicht. Auch die Einheit passt nicht zur gesuchten Größe': 'That is not right yet. The unit does not match the required quantity either',
			'Der Zahlenwert stimmt, die Einheit nicht. Prüfe die Einheit und ihre Schreibweise.': 'The numerical value is correct, but the unit is not. Check the unit and how it is written.',
			'Wähle zu jeder Erklärung den passenden Fachbegriff.': 'Choose the term that matches each explanation.',
			'Fachbegriff wählen': 'Choose a term', 'richtig': 'correct', 'noch nicht richtig': 'not right yet', '%1 von %2 richtig.': '%1 of %2 correct.', 'Neu mischen': 'Shuffle again',
		},
		es: {
			'Ergebnis': 'Resultado', 'Zahlenwert': 'Valor numérico', 'Einheit': 'Unidad', 'Prüfen': 'Comprobar', 'Tipp': 'Pista', 'Neue Werte': 'Nuevos valores',
			'Lösung zeigen': 'Mostrar solución', 'Lösung: ': 'Solución: ', 'Richtig! ': '¡Correcto! ',
			'Diese Aufgabe ist noch nicht vollständig eingerichtet.': 'Este ejercicio todavía no está completo.',
			'Gib zuerst einen Zahlenwert ein.': 'Primero escribe un valor numérico.',
			' oder hol dir einen Tipp.': ' o pide una pista.',
			'Das stimmt noch nicht. Prüfe deine Rechnung': 'Todavía no es correcto. Revisa tu cálculo',
			'Der Zahlenwert stimmt. Ergänze die Einheit.': 'El valor numérico es correcto. Agrega la unidad.',
			'Zahlenwert und Einheit passen nicht zusammen. Prüfe den Vorsatz der Einheit (zum Beispiel m oder k).': 'El valor numérico y la unidad no concuerdan. Revisa el prefijo de la unidad (por ejemplo, m o k).',
			'Der Zahlenwert stimmt, die Einheit nicht. Prüfe die Einheit.': 'El valor numérico es correcto, pero la unidad no. Revisa la unidad.',
			'Das stimmt noch nicht. Auch die Einheit passt nicht zur gesuchten Größe': 'Todavía no es correcto. La unidad tampoco corresponde a la magnitud buscada',
			'Der Zahlenwert stimmt, die Einheit nicht. Prüfe die Einheit und ihre Schreibweise.': 'El valor numérico es correcto, pero la unidad no. Revisa la unidad y cómo se escribe.',
			'Wähle zu jeder Erklärung den passenden Fachbegriff.': 'Elige el término que corresponde a cada explicación.',
			'Fachbegriff wählen': 'Elegir término', 'richtig': 'correcto', 'noch nicht richtig': 'todavía no es correcto', '%1 von %2 richtig.': '%1 de %2 correctos.', 'Neu mischen': 'Mezclar de nuevo',
		},
	};
	function T( s ) { return ( TEXTE[ SPRACHE ] && TEXTE[ SPRACHE ][ s ] ) || s; }

	/* ---------- Glossar: Zuordnungsübung aus den eigenen Einträgen ---------- */
	document.querySelectorAll( '.ph-glossar' ).forEach( function ( box ) {
		const huelle = box.querySelector( '.ph-glossar-ueben' );
		const paare = Array.from( box.querySelectorAll( 'dl > div' ) ).map( function ( d ) {
			return { begriff: d.querySelector( 'dt' ).textContent, dd: d.querySelector( 'dd' ) };
		} );
		if ( ! huelle || paare.length < 3 ) { return; }
		huelle.hidden = false;
		const dl = box.querySelector( 'dl' );
		function mischen( l ) {
			const m = l.slice();
			for ( let i = m.length - 1; i > 0; i-- ) { const j = Math.floor( Math.random() * ( i + 1 ) ); [ m[ i ], m[ j ] ] = [ m[ j ], m[ i ] ]; }
			return m;
		}
		function bauen() {
			huelle.querySelectorAll( ':scope > :not(summary)' ).forEach( function ( e ) { e.remove(); } );
			const form = element( 'form' );
			const ol = element( 'ol' );
			const namen = paare.map( function ( p ) { return p.begriff; } ).sort( function ( a, b ) { return a.localeCompare( b, SPRACHE ); } );
			const felder = mischen( paare ).map( function ( p ) {
				const li = element( 'li' ), lab = element( 'label' ), wahl = element( 'select' ), urteil = element( 'span', 'ph-urteil' );
				p.dd.childNodes.forEach( function ( n ) { lab.append( n.cloneNode( true ) ); } );
				wahl.append( new Option( '– ' + T( 'Fachbegriff wählen' ) + ' –', '' ) );
				namen.forEach( function ( n ) { wahl.append( new Option( n, n ) ); } );
				lab.append( element( 'br' ), wahl );
				li.append( lab, urteil );
				ol.append( li );
				wahl.addEventListener( 'change', function () { urteil.textContent = ''; } );
				return { wahl: wahl, urteil: urteil, soll: p.begriff };
			} );
			const rueck = element( 'p', 'ph-rueckmeldung' ); rueck.setAttribute( 'role', 'status' ); rueck.setAttribute( 'aria-live', 'polite' );
			const knoepfe = element( 'div', 'ph-rechen-knoepfe' );
			const pruefen = element( 'button', 'ph-knopf ph-knopf-haupt', T( 'Prüfen' ) ); pruefen.type = 'submit';
			const neu = element( 'button', 'ph-knopf', T( 'Neu mischen' ) ); neu.type = 'button';
			neu.addEventListener( 'click', bauen );
			knoepfe.append( pruefen, neu );
			form.addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				let gut = 0;
				felder.forEach( function ( f ) {
					const ok = f.wahl.value === f.soll;
					gut += ok ? 1 : 0;
					f.urteil.textContent = f.wahl.value ? ( ok ? '✓ ' + T( 'richtig' ) : '✗ ' + T( 'noch nicht richtig' ) ) : '';
				} );
				rueck.textContent = T( '%1 von %2 richtig.' ).replace( '%1', gut ).replace( '%2', felder.length );
				rueck.className = 'ph-rueckmeldung ph-' + ( gut === felder.length ? 'richtig' : 'halb' );
			} );
			form.append( element( 'p', '', T( 'Wähle zu jeder Erklärung den passenden Fachbegriff.' ) ), ol, knoepfe, rueck );
			huelle.append( form );
		}
		bauen();
		/* Beim Üben die Liste mit den Lösungen ausblenden. */
		huelle.addEventListener( 'toggle', function () { dl.hidden = huelle.open; } );
	} );

	/* ---------- Wortschatz: Spanisch ein-/ausblenden ---------- */
	document.querySelectorAll( '.ph-wortschatz' ).forEach( function ( box ) {
		const k = box.querySelector( '.ph-es-schalter' );
		if ( ! k || ! box.querySelector( '.ph-es' ) ) { return; }
		k.hidden = false;
		k.addEventListener( 'click', function () {
			const an = box.classList.toggle( 'ph-es-an' );
			k.setAttribute( 'aria-pressed', an ? 'true' : 'false' );
		} );
	} );

	/* ---------- Filter auf Gebietsseiten ---------- */
	document.querySelectorAll( '.ph-filter' ).forEach( function ( leiste ) {
		const huelle = leiste.closest( '.ph-reihen' );
		leiste.hidden = false;
		leiste.addEventListener( 'click', function ( e ) {
			const k = e.target.closest( '.ph-filter-knopf' );
			if ( ! k ) { return; }
			leiste.querySelectorAll( '.ph-filter-knopf' ).forEach( function ( b ) { b.setAttribute( 'aria-pressed', b === k ? 'true' : 'false' ); } );
			huelle.querySelectorAll( '.ph-reihen-gruppe' ).forEach( function ( g ) { g.hidden = !! k.dataset.filter && g.dataset.gruppe !== k.dataset.filter; } );
		} );
	} );

	/* ---------- Video: erst nach Klick von youtube-nocookie laden ---------- */
	document.querySelectorAll( '.ph-video' ).forEach( function ( fig ) {
		const id = fig.dataset.videoId || '';
		const knopf = fig.querySelector( '.ph-video-laden' );
		if ( ! knopf || ! /^[A-Za-z0-9_-]{11}$/.test( id ) ) { return; }
		knopf.addEventListener( 'click', function () {
			const start = parseInt( fig.dataset.start, 10 ) || 0;
			const f = document.createElement( 'iframe' );
			f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0' + ( start ? '&start=' + start : '' );
			f.title = ( fig.querySelector( '.ph-video-titel' ) || {} ).textContent || 'Video';
			f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
			f.allowFullscreen = true;
			f.referrerPolicy = 'strict-origin-when-cross-origin';
			f.setAttribute( 'credentialless', '' );
			f.loading = 'eager';
			const flaeche = fig.querySelector( '.ph-video-flaeche' );
			flaeche.replaceWith( f );
			f.focus();
		} );
	} );

	/* ---------- Rechenaufgabe ---------- */
	function zahlLesen( text ) {
		let t = String( text ).trim().replace( /\s/g, '' ).replace( /−/g, '-' );
		/* Englisch: 1,250.5 – sonst 1.250,5. Ein einzelnes „falsches“ Trennzeichen (1,5 bzw. 1.5) gilt immer als Dezimalzeichen. */
		t = SPRACHE === 'en' ? t.replace( /,(?=\d{3}(\D|$))/g, '' ).replace( ',', '.' ) : t.replace( /\.(?=\d{3}(\D|$))/g, '' ).replace( ',', '.' );
		return t === '' ? NaN : Number( t );
	}
	/* Steht im Zahlenfeld auch eine Einheit („16,7 Ω“), wird sie abgetrennt. */
	function eingabeTrennen( zahlText, einheitText ) {
		const m = /^\s*([-+−]?[\d.,\s]*\d)\s*(\S.*)?$/.exec( String( zahlText ) );
		if ( ! m || ! m[ 2 ] ) { return { zahl: zahlText, einheit: einheitText }; }
		return { zahl: m[ 1 ], einheit: String( einheitText ).trim() ? einheitText : m[ 2 ] };
	}

	/* Einheiten als Faktor und Exponenten der SI-Basiseinheiten [m, kg, s, A, K, mol, cd].
	   So gelten z. B. 16 667 mΩ, 16,7 V/A und 16,7 Ω als gleich. */
	const EINHEITEN = ( function () {
		function d( m, kg, s, A, K, mol, cd ) { return [ m || 0, kg || 0, s || 0, A || 0, K || 0, mol || 0, cd || 0 ]; }
		const J = d( 2, 1, -2 ), JAHR = 365.25 * 86400;
		return {
			m: [ 1, d( 1 ) ], g: [ 1e-3, d( 0, 1 ) ], s: [ 1, d( 0, 0, 1 ) ], A: [ 1, d( 0, 0, 0, 1 ) ], K: [ 1, d( 0, 0, 0, 0, 1 ) ],
			mol: [ 1, d( 0, 0, 0, 0, 0, 1 ) ], cd: [ 1, d( 0, 0, 0, 0, 0, 0, 1 ) ],
			N: [ 1, d( 1, 1, -2 ) ], J: [ 1, J ], W: [ 1, d( 2, 1, -3 ) ], Pa: [ 1, d( -1, 1, -2 ) ], C: [ 1, d( 0, 0, 1, 1 ) ],
			V: [ 1, d( 2, 1, -3, -1 ) ], 'Ω': [ 1, d( 2, 1, -3, -2 ) ], S: [ 1, d( -2, -1, 3, 2 ) ], F: [ 1, d( -2, -1, 4, 2 ) ],
			H: [ 1, d( 2, 1, -2, -2 ) ], T: [ 1, d( 0, 1, -2, -1 ) ], Wb: [ 1, d( 2, 1, -2, -1 ) ], Hz: [ 1, d( 0, 0, -1 ) ], Bq: [ 1, d( 0, 0, -1 ) ],
			eV: [ 1.602176634e-19, J ], Wh: [ 3600, J ], cal: [ 4.184, J ], bar: [ 1e5, d( -1, 1, -2 ) ],
			min: [ 60, d( 0, 0, 1 ) ], h: [ 3600, d( 0, 0, 1 ) ], d: [ 86400, d( 0, 0, 1 ) ], a: [ JAHR, d( 0, 0, 1 ) ],
			l: [ 1e-3, d( 3 ) ], L: [ 1e-3, d( 3 ) ], t: [ 1000, d( 0, 1 ) ], u: [ 1.66053906660e-27, d( 0, 1 ) ],
		};
	} )();
	const VORSATZ = { p: 1e-12, n: 1e-9, 'μ': 1e-6, m: 1e-3, c: 1e-2, d: 1e-1, h: 1e2, k: 1e3, M: 1e6, G: 1e9, T: 1e12 };

	function einheitEinfach( t ) {
		if ( EINHEITEN[ t ] ) { return { f: EINHEITEN[ t ][ 0 ], d: EINHEITEN[ t ][ 1 ].slice() }; }
		const v = VORSATZ[ t[ 0 ] ], rest = EINHEITEN[ t.slice( 1 ) ];
		return v && rest ? { f: v * rest[ 0 ], d: rest[ 1 ].slice() } : null;
	}
	/* Zusammengeschriebene Einheiten wie „Nm“, „Ws“, „kWh“; „ms“ bleibt Millisekunde. */
	function einheitZerlegen( t ) {
		const e = einheitEinfach( t );
		if ( e ) { return e; }
		for ( let i = 1; i < t.length; i++ ) {
			const a = einheitEinfach( t.slice( 0, i ) ), b = a && einheitZerlegen( t.slice( i ) );
			if ( b ) { return { f: a.f * b.f, d: a.d.map( function ( x, j ) { return x + b.d[ j ]; } ) }; }
		}
		return null;
	}
	function einheitLesen( text ) {
		let s = String( text || '' ).trim()
			.replace( /Ohm|ohm/g, 'Ω' ).replace( /µ/g, 'μ' ).replace( /[*⋅×]/g, '·' )
			.replace( /⁻/g, '-' ).replace( /¹/g, '1' ).replace( /²/g, '2' ).replace( /³/g, '3' )
			.replace( /\s*\/\s*/g, '/' ).replace( /\s*·\s*/g, '·' ).replace( /\s+/g, '·' );
		s = s.replace( /\/\(([^()]*)\)/g, function ( m, g ) { return '/' + g.split( '·' ).join( '/' ); } );
		if ( ! s || /[()]/.test( s ) ) { return null; }
		const erg = { f: 1, d: [ 0, 0, 0, 0, 0, 0, 0 ] };
		const teile = s.split( '/' );
		for ( let i = 0; i < teile.length; i++ ) {
			const faktoren = teile[ i ].split( '·' );
			for ( let j = 0; j < faktoren.length; j++ ) {
				if ( faktoren[ j ] === '1' && faktoren.length === 1 ) { continue; }
				const m = /^([^\d^-]+)\^?(-?\d+)?$/.exec( faktoren[ j ] );
				const e = m && einheitZerlegen( m[ 1 ] );
				if ( ! e ) { return null; }
				const n = ( m[ 2 ] ? Number( m[ 2 ] ) : 1 ) * ( i > 0 ? -1 : 1 );
				erg.f *= Math.pow( e.f, n );
				erg.d = erg.d.map( function ( x, k ) { return x + n * e.d[ k ]; } );
			}
		}
		return erg;
	}
	function zahlZeigen( x, stellen ) {
		return x.toLocaleString( SPRACHE === 'en' ? 'en-US' : 'de-DE', { maximumFractionDigits: stellen, useGrouping: false } );
	}
	function stellenVon( schritt ) {
		const s = String( schritt );
		return s.indexOf( '.' ) < 0 ? 0 : s.length - s.indexOf( '.' ) - 1;
	}
	function einheitNorm( e ) {
		return String( e || '' ).replace( /\s+/g, '' ).replace( /Ohm|ohm/g, 'Ω' ).replace( /[*⋅]/g, '·' ).replace( /\^2/g, '²' ).replace( /\^3/g, '³' ).replace( /µ/g, 'μ' );
	}

	/* Kleiner, sicherer Rechenausdruck-Auswerter (kein eval). */
	function auswerten( ausdruck, werte ) {
		const s = String( ausdruck ).replace( /·|×/g, '*' ).replace( /÷/g, '/' ).replace( /−/g, '-' ).replace( /,/g, '.' );
		let i = 0;
		const FUNK = {
			sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10,
			sin: function ( x ) { return Math.sin( x * Math.PI / 180 ); },
			cos: function ( x ) { return Math.cos( x * Math.PI / 180 ); },
			tan: function ( x ) { return Math.tan( x * Math.PI / 180 ); },
		};
		function leer() { while ( s[ i ] === ' ' ) { i++; } }
		function fehler() { throw new Error( 'Ausdruck' ); }
		function primaer() {
			leer();
			if ( s[ i ] === '(' ) { i++; const v = summe(); leer(); if ( s[ i ] !== ')' ) { fehler(); } i++; return v; }
			let m = /^\d+(\.\d+)?([eE][-+]?\d+)?/.exec( s.slice( i ) );
			if ( m ) { i += m[ 0 ].length; return parseFloat( m[ 0 ] ); }
			m = /^[A-Za-z_][A-Za-z0-9_]*/.exec( s.slice( i ) );
			if ( ! m ) { fehler(); }
			i += m[ 0 ].length;
			const name = m[ 0 ];
			leer();
			if ( FUNK[ name ] && s[ i ] === '(' ) { i++; const v = summe(); leer(); if ( s[ i ] !== ')' ) { fehler(); } i++; return FUNK[ name ]( v ); }
			if ( name === 'pi' ) { return Math.PI; }
			if ( Object.prototype.hasOwnProperty.call( werte, name ) ) { return werte[ name ]; }
			return fehler();
		}
		function vorzeichen() { leer(); if ( s[ i ] === '-' ) { i++; return -vorzeichen(); } if ( s[ i ] === '+' ) { i++; return vorzeichen(); } return potenz(); }
		function potenz() { const b = primaer(); leer(); if ( s[ i ] === '^' ) { i++; return Math.pow( b, vorzeichen() ); } return b; }
		function produkt() { let v = vorzeichen(); for ( ;; ) { leer(); if ( s[ i ] === '*' ) { i++; v *= vorzeichen(); } else if ( s[ i ] === '/' ) { i++; v /= vorzeichen(); } else { return v; } } }
		function summe() { let v = produkt(); for ( ;; ) { leer(); if ( s[ i ] === '+' ) { i++; v += produkt(); } else if ( s[ i ] === '-' ) { i++; v -= produkt(); } else { return v; } } }
		const ergebnis = summe();
		leer();
		if ( i < s.length ) { fehler(); }
		return ergebnis;
	}

	function element( tag, klasse, text ) {
		const e = document.createElement( tag );
		if ( klasse ) { e.className = klasse; }
		if ( text !== undefined ) { e.textContent = text; }
		return e;
	}

	let zaehler = 0;
	document.querySelectorAll( '.ph-rechenaufgabe[data-aufgabe]' ).forEach( function ( box ) {
		let k;
		try { k = JSON.parse( box.dataset.aufgabe ); } catch ( e ) { return; }
		const nr = ++zaehler;
		const textEl = box.querySelector( '.ph-aufgabe-text' ) || box.appendChild( element( 'p', 'ph-aufgabe-text' ) );
		const stellen = Number.isInteger( k.nachkomma ) ? k.nachkomma : 2;
		let werte = {};
		let erwartet = NaN;
		let tippNr = 0;

		const form = element( 'form', 'ph-rechen-form' );
		const zeile = element( 'div', 'ph-rechen-eingabe' );
		const lab = element( 'label', '', ( k.groesse || T( 'Ergebnis' ) ) + ' =' );
		const zahl = element( 'input' );
		zahl.type = 'text'; zahl.inputMode = 'decimal'; zahl.autocomplete = 'off'; zahl.id = 'ph-rechen-' + nr; lab.htmlFor = zahl.id;
		zahl.setAttribute( 'aria-label', T( 'Zahlenwert' ) );
		const einheit = element( 'input' );
		einheit.type = 'text'; einheit.autocomplete = 'off'; einheit.placeholder = T( 'Einheit' ); einheit.setAttribute( 'aria-label', T( 'Einheit' ) ); einheit.className = 'ph-einheit';
		zeile.append( lab, zahl );
		if ( k.einheit ) { zeile.append( einheit ); }
		const knoepfe = element( 'div', 'ph-rechen-knoepfe' );
		const pruefen = element( 'button', 'ph-knopf ph-knopf-haupt', T( 'Prüfen' ) ); pruefen.type = 'submit';
		const tipp = element( 'button', 'ph-knopf', T( 'Tipp' ) ); tipp.type = 'button';
		const neu = element( 'button', 'ph-knopf', T( 'Neue Werte' ) ); neu.type = 'button';
		const loes = element( 'button', 'ph-knopf ph-knopf-leise', T( 'Lösung zeigen' ) ); loes.type = 'button';
		knoepfe.append( pruefen );
		if ( k.tipps && k.tipps.length ) { knoepfe.append( tipp ); }
		knoepfe.append( neu, loes );
		const rueck = element( 'p', 'ph-rueckmeldung' ); rueck.setAttribute( 'role', 'status' ); rueck.setAttribute( 'aria-live', 'polite' );
		const tippBox = element( 'div', 'ph-rechen-tipps' );
		form.append( zeile, knoepfe, rueck, tippBox );
		box.append( form );

		function neueWerte() {
			werte = {};
			const anzeige = {};
			( k.variablen || [] ).forEach( function ( v ) {
				const schritt = v.schritt > 0 ? v.schritt : 1;
				const n = Math.max( 0, Math.floor( ( v.max - v.min ) / schritt + 1e-9 ) );
				const st = stellenVon( schritt );
				const x = Number( ( v.min + schritt * Math.floor( Math.random() * ( n + 1 ) ) ).toFixed( st ) );
				werte[ v.name ] = x;
				anzeige[ v.name ] = zahlZeigen( x, st ) + ( v.einheit ? ' ' + v.einheit : '' );
			} );
			textEl.textContent = String( k.aufgabe || '' ).replace( /\{([A-Za-z_][A-Za-z0-9_]*)\}/g, function ( m, n ) { return anzeige[ n ] !== undefined ? anzeige[ n ] : m; } );
			try { erwartet = auswerten( k.loesung, werte ); } catch ( e ) { erwartet = NaN; }
			zahl.value = ''; einheit.value = ''; rueck.textContent = ''; rueck.className = 'ph-rueckmeldung';
			tippNr = 0; tippBox.textContent = ''; tipp.disabled = false;
		}
		function loesungText() {
			return ( k.groesse ? k.groesse + ' = ' : '' ) + zahlZeigen( erwartet, stellen ) + ( k.einheit ? ' ' + k.einheit : '' );
		}
		form.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
			if ( ! isFinite( erwartet ) ) { rueck.textContent = T( 'Diese Aufgabe ist noch nicht vollständig eingerichtet.' ); return; }
			const ein = k.einheit ? eingabeTrennen( zahl.value, einheit.value ) : { zahl: zahl.value, einheit: '' };
			const x = zahlLesen( ein.zahl );
			if ( isNaN( x ) ) { rueck.textContent = T( 'Gib zuerst einen Zahlenwert ein.' ); rueck.className = 'ph-rueckmeldung ph-falsch'; zahl.focus(); return; }
			const tol = Math.max( Math.abs( erwartet ) * ( Number( k.toleranz ) || 0 ) / 100, Math.pow( 10, -stellen ) / 2 );
			const passt = function ( w ) { return Math.abs( w - erwartet ) <= tol; };
			const tippHinweis = k.tipps && k.tipps.length ? T( ' oder hol dir einen Tipp.' ) : '.';
			function melde( text, art ) { rueck.textContent = text; rueck.className = 'ph-rueckmeldung ph-' + art; }

			if ( ! k.einheit ) {
				if ( passt( x ) ) { melde( T( 'Richtig! ' ) + loesungText(), 'richtig' ); } else { melde( T( 'Das stimmt noch nicht. Prüfe deine Rechnung' ) + tippHinweis, 'falsch' ); }
				return;
			}
			if ( ! String( ein.einheit ).trim() ) {
				if ( passt( x ) ) { melde( T( 'Der Zahlenwert stimmt. Ergänze die Einheit.' ), 'halb' ); } else { melde( T( 'Das stimmt noch nicht. Prüfe deine Rechnung' ) + tippHinweis, 'falsch' ); }
				return;
			}
			const soll = einheitLesen( k.einheit ), ist = einheitLesen( ein.einheit );
			if ( soll && ist ) {
				if ( soll.d.join() === ist.d.join() ) {
					// Gleiche Art von Einheit: in die erwartete Einheit umrechnen (Vorsätze, V/A = Ω, N·m = J …).
					if ( passt( x * ist.f / soll.f ) ) { melde( T( 'Richtig! ' ) + loesungText(), 'richtig' ); }
					else if ( passt( x ) ) { melde( T( 'Zahlenwert und Einheit passen nicht zusammen. Prüfe den Vorsatz der Einheit (zum Beispiel m oder k).' ), 'halb' ); }
					else { melde( T( 'Das stimmt noch nicht. Prüfe deine Rechnung' ) + tippHinweis, 'falsch' ); }
				} else if ( passt( x ) ) {
					melde( T( 'Der Zahlenwert stimmt, die Einheit nicht. Prüfe die Einheit.' ), 'halb' );
				} else {
					melde( T( 'Das stimmt noch nicht. Auch die Einheit passt nicht zur gesuchten Größe' ) + ( k.groesse ? ' ' + k.groesse : '' ) + '.', 'falsch' );
				}
				return;
			}
			// Einheit nicht in der Liste (z. B. °C): Schreibweise vergleichen.
			const gleich = einheitNorm( ein.einheit ) === einheitNorm( k.einheit );
			if ( passt( x ) && gleich ) { melde( T( 'Richtig! ' ) + loesungText(), 'richtig' ); }
			else if ( passt( x ) ) { melde( T( 'Der Zahlenwert stimmt, die Einheit nicht. Prüfe die Einheit und ihre Schreibweise.' ), 'halb' ); }
			else { melde( T( 'Das stimmt noch nicht. Prüfe deine Rechnung' ) + tippHinweis, 'falsch' ); }
		} );
		tipp.addEventListener( 'click', function () {
			if ( tippNr >= k.tipps.length ) { return; }
			const t = element( 'p', 'ph-rechen-tipp' );
			t.append( element( 'span', 'ph-tipp-bild', '' ), element( 'span', '', k.tipps[ tippNr ] ) );
			t.firstChild.setAttribute( 'aria-hidden', 'true' );
			tippBox.append( t );
			tippNr++;
			if ( tippNr >= k.tipps.length ) { tipp.disabled = true; }
		} );
		neu.addEventListener( 'click', neueWerte );
		loes.addEventListener( 'click', function () {
			if ( isFinite( erwartet ) ) { rueck.textContent = T( 'Lösung: ' ) + loesungText(); rueck.className = 'ph-rueckmeldung ph-loesung'; }
		} );
		neueWerte();
	} );
} )();
