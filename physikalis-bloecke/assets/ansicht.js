/**
 * Physikalis-Blöcke: Verhalten auf der Website (Wortschatz, Rechenaufgabe, Video, Filter).
 * Keine Cookies, kein Laden fremder Inhalte ohne Klick.
 * GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';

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
		const t = String( text ).trim().replace( /\s/g, '' ).replace( /−/g, '-' ).replace( /\.(?=\d{3}(\D|$))/g, '' ).replace( ',', '.' );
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
		return x.toLocaleString( 'de-DE', { maximumFractionDigits: stellen, useGrouping: false } );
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
		const lab = element( 'label', '', ( k.groesse || 'Ergebnis' ) + ' =' );
		const zahl = element( 'input' );
		zahl.type = 'text'; zahl.inputMode = 'decimal'; zahl.autocomplete = 'off'; zahl.id = 'ph-rechen-' + nr; lab.htmlFor = zahl.id;
		zahl.setAttribute( 'aria-label', 'Zahlenwert' );
		const einheit = element( 'input' );
		einheit.type = 'text'; einheit.autocomplete = 'off'; einheit.placeholder = 'Einheit'; einheit.setAttribute( 'aria-label', 'Einheit' ); einheit.className = 'ph-einheit';
		zeile.append( lab, zahl );
		if ( k.einheit ) { zeile.append( einheit ); }
		const knoepfe = element( 'div', 'ph-rechen-knoepfe' );
		const pruefen = element( 'button', 'ph-knopf ph-knopf-haupt', 'Prüfen' ); pruefen.type = 'submit';
		const tipp = element( 'button', 'ph-knopf', 'Tipp' ); tipp.type = 'button';
		const neu = element( 'button', 'ph-knopf', 'Neue Werte' ); neu.type = 'button';
		const loes = element( 'button', 'ph-knopf ph-knopf-leise', 'Lösung zeigen' ); loes.type = 'button';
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
			if ( ! isFinite( erwartet ) ) { rueck.textContent = 'Diese Aufgabe ist noch nicht vollständig eingerichtet.'; return; }
			const ein = k.einheit ? eingabeTrennen( zahl.value, einheit.value ) : { zahl: zahl.value, einheit: '' };
			const x = zahlLesen( ein.zahl );
			if ( isNaN( x ) ) { rueck.textContent = 'Gib zuerst einen Zahlenwert ein.'; rueck.className = 'ph-rueckmeldung ph-falsch'; zahl.focus(); return; }
			const tol = Math.max( Math.abs( erwartet ) * ( Number( k.toleranz ) || 0 ) / 100, Math.pow( 10, -stellen ) / 2 );
			const passt = function ( w ) { return Math.abs( w - erwartet ) <= tol; };
			const tippHinweis = k.tipps && k.tipps.length ? ' oder hol dir einen Tipp.' : '.';
			function melde( text, art ) { rueck.textContent = text; rueck.className = 'ph-rueckmeldung ph-' + art; }

			if ( ! k.einheit ) {
				if ( passt( x ) ) { melde( 'Richtig! ' + loesungText(), 'richtig' ); } else { melde( 'Das stimmt noch nicht. Prüfe deine Rechnung' + tippHinweis, 'falsch' ); }
				return;
			}
			if ( ! String( ein.einheit ).trim() ) {
				if ( passt( x ) ) { melde( 'Der Zahlenwert stimmt. Ergänze die Einheit.', 'halb' ); } else { melde( 'Das stimmt noch nicht. Prüfe deine Rechnung' + tippHinweis, 'falsch' ); }
				return;
			}
			const soll = einheitLesen( k.einheit ), ist = einheitLesen( ein.einheit );
			if ( soll && ist ) {
				if ( soll.d.join() === ist.d.join() ) {
					// Gleiche Art von Einheit: in die erwartete Einheit umrechnen (Vorsätze, V/A = Ω, N·m = J …).
					if ( passt( x * ist.f / soll.f ) ) { melde( 'Richtig! ' + loesungText(), 'richtig' ); }
					else if ( passt( x ) ) { melde( 'Zahlenwert und Einheit passen nicht zusammen. Prüfe den Vorsatz der Einheit (zum Beispiel m oder k).', 'halb' ); }
					else { melde( 'Das stimmt noch nicht. Prüfe deine Rechnung' + tippHinweis, 'falsch' ); }
				} else if ( passt( x ) ) {
					melde( 'Der Zahlenwert stimmt, die Einheit nicht. Prüfe die Einheit.', 'halb' );
				} else {
					melde( 'Das stimmt noch nicht. Auch die Einheit passt nicht zur gesuchten Größe' + ( k.groesse ? ' ' + k.groesse : '' ) + '.', 'falsch' );
				}
				return;
			}
			// Einheit nicht in der Liste (z. B. °C): Schreibweise vergleichen.
			const gleich = einheitNorm( ein.einheit ) === einheitNorm( k.einheit );
			if ( passt( x ) && gleich ) { melde( 'Richtig! ' + loesungText(), 'richtig' ); }
			else if ( passt( x ) ) { melde( 'Der Zahlenwert stimmt, die Einheit nicht. Prüfe die Einheit und ihre Schreibweise.', 'halb' ); }
			else { melde( 'Das stimmt noch nicht. Prüfe deine Rechnung' + tippHinweis, 'falsch' ); }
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
			if ( isFinite( erwartet ) ) { rueck.textContent = 'Lösung: ' + loesungText(); rueck.className = 'ph-rueckmeldung ph-loesung'; }
		} );
		neueWerte();
	} );
} )();
