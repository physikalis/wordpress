/*!
 * Physikalis – Kontakt 0.3.0
 * © 2026 Physikalis (physikalis.de), GPL-3.0-or-later
 *
 * - setzt maskierte Mailadressen zusammen (.ph-mail)
 * - Kontaktformular: verschlüsselt den Text mit OpenPGP.js (LGPL-3.0, wird erst beim Absenden geladen),
 *   löst die Rechenaufgabe (Verfahren nach ALTCHA) und schickt nur den verschlüsselten Block
 * - Bestätigungsseite: Knopf „Jetzt zustellen“
 */
( function () {
	'use strict';

	const K = window.PhysikalisKontakt || {};
	/* Text in der Sprache der Seite; ohne Übersetzung deutsch. */
	const T = ( s ) => ( K.texte && K.texte[ s ] ) || s;

	/* ---------- Mailadressen ---------- */
	document.querySelectorAll( '.ph-mail[data-a][data-b]' ).forEach( ( el ) => {
		const umdrehen = ( s ) => s.split( '' ).reverse().join( '' );
		const adr = umdrehen( el.dataset.a ) + '@' + umdrehen( el.dataset.b );
		const a = document.createElement( 'a' );
		a.href = 'mai' + 'lto:' + adr;
		a.textContent = adr;
		el.replaceChildren( a );
	} );

	/* ---------- SHA-256 (synchron, für viele kurze Eingaben deutlich schneller als crypto.subtle) ---------- */
	const KK = new Uint32Array( [
		0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
		0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
		0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
		0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
		0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
		0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
		0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
		0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
	] );
	const W = new Uint32Array( 64 );
	const H = new Uint32Array( 8 );
	const HEX = Array.from( { length: 256 }, ( _, i ) => i.toString( 16 ).padStart( 2, '0' ) );

	/** SHA-256 eines ASCII-Texts als Hex. */
	function sha256( text ) {
		const n = text.length;
		const bloecke = ( ( n + 8 ) >> 6 ) + 1;
		const m = new Uint32Array( bloecke * 16 );
		for ( let i = 0; i < n; i++ ) m[ i >> 2 ] |= text.charCodeAt( i ) << ( 24 - ( i & 3 ) * 8 );
		m[ n >> 2 ] |= 0x80 << ( 24 - ( n & 3 ) * 8 );
		m[ bloecke * 16 - 1 ] = n * 8;
		H.set( [ 0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19 ] );
		for ( let b = 0; b < bloecke; b++ ) {
			for ( let t = 0; t < 16; t++ ) W[ t ] = m[ b * 16 + t ];
			for ( let t = 16; t < 64; t++ ) {
				const x = W[ t - 15 ], y = W[ t - 2 ];
				const s0 = ( ( x >>> 7 ) | ( x << 25 ) ) ^ ( ( x >>> 18 ) | ( x << 14 ) ) ^ ( x >>> 3 );
				const s1 = ( ( y >>> 17 ) | ( y << 15 ) ) ^ ( ( y >>> 19 ) | ( y << 13 ) ) ^ ( y >>> 10 );
				W[ t ] = ( W[ t - 16 ] + s0 + W[ t - 7 ] + s1 ) | 0;
			}
			let a = H[ 0 ], bb = H[ 1 ], c = H[ 2 ], d = H[ 3 ], e = H[ 4 ], f = H[ 5 ], g = H[ 6 ], h = H[ 7 ];
			for ( let t = 0; t < 64; t++ ) {
				const S1 = ( ( e >>> 6 ) | ( e << 26 ) ) ^ ( ( e >>> 11 ) | ( e << 21 ) ) ^ ( ( e >>> 25 ) | ( e << 7 ) );
				const t1 = ( h + S1 + ( ( e & f ) ^ ( ~e & g ) ) + KK[ t ] + W[ t ] ) | 0;
				const S0 = ( ( a >>> 2 ) | ( a << 30 ) ) ^ ( ( a >>> 13 ) | ( a << 19 ) ) ^ ( ( a >>> 22 ) | ( a << 10 ) );
				const t2 = ( S0 + ( ( a & bb ) ^ ( a & c ) ^ ( bb & c ) ) ) | 0;
				h = g; g = f; f = e; e = ( d + t1 ) | 0; d = c; c = bb; bb = a; a = ( t1 + t2 ) | 0;
			}
			H[ 0 ] += a; H[ 1 ] += bb; H[ 2 ] += c; H[ 3 ] += d; H[ 4 ] += e; H[ 5 ] += f; H[ 6 ] += g; H[ 7 ] += h;
		}
		let s = '';
		for ( let i = 0; i < 8; i++ ) {
			const v = H[ i ];
			s += HEX[ v >>> 24 ] + HEX[ ( v >>> 16 ) & 255 ] + HEX[ ( v >>> 8 ) & 255 ] + HEX[ v & 255 ];
		}
		return s;
	}

	/** Löst die Aufgabe in Häppchen, damit die Seite bedienbar bleibt. */
	async function loesen( aufgabe, fortschritt ) {
		const { salt, challenge, maxnumber } = aufgabe;
		for ( let n = 0; n <= maxnumber; n++ ) {
			if ( sha256( salt + n ) === challenge ) return n;
			if ( n % 4000 === 0 ) {
				fortschritt( n / maxnumber );
				await new Promise( ( r ) => setTimeout( r, 0 ) );
			}
		}
		throw new Error( 'aufgabe' );
	}

	/* ---------- Hilfen ---------- */
	const warten = ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) );

	async function holen( pfad, daten ) {
		const r = await fetch( K.rest + pfad, daten ? {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify( daten ),
			credentials: 'omit',
		} : { credentials: 'omit', cache: 'no-store' } );
		let json = {};
		try { json = await r.json(); } catch ( e ) { /* leer */ }
		if ( ! r.ok || json.ok === false ) {
			const f = new Error( json.meldung || T( 'Der Server antwortet gerade nicht. Versuche es bitte später noch einmal.' ) );
			f.code = json.code;
			throw f;
		}
		return json;
	}

	let openpgpLaden = null;
	function openpgpHolen() {
		if ( window.openpgp ) return Promise.resolve( window.openpgp );
		if ( ! openpgpLaden ) {
			openpgpLaden = new Promise( ( ja, nein ) => {
				const s = document.createElement( 'script' );
				s.src = K.openpgp;
				s.onload = () => ( window.openpgp ? ja( window.openpgp ) : nein( new Error( 'openpgp' ) ) );
				s.onerror = () => { openpgpLaden = null; nein( new Error( 'openpgp' ) ); };
				document.head.appendChild( s );
			} );
		}
		return openpgpLaden;
	}

	async function verschluesseln( text ) {
		const openpgp = await openpgpHolen();
		const armiert = await ( await fetch( K.schluessel, { credentials: 'omit' } ) ).text();
		const schluessel = await openpgp.readKey( { armoredKey: armiert } );
		if ( schluessel.getFingerprint().toUpperCase() !== String( K.fingerabdruck ).toUpperCase() ) {
			throw new Error( T( 'Der Schlüssel auf dem Server passt nicht zum veröffentlichten Fingerabdruck. Bitte nichts senden und Physikalis anders benachrichtigen.' ) );
		}
		const block = await openpgp.encrypt( {
			message: await openpgp.createMessage( { text } ),
			encryptionKeys: schluessel,
			format: 'armored',
		} );
		// Ohne diese Kopfzeile liest Thunderbird Inline-PGP als Latin-1, Umlaute würden verstümmelt.
		return block.replace( /^(-----BEGIN PGP MESSAGE-----\r?\n)/, '$1Charset: UTF-8\n' );
	}

	/* ---------- Formular ---------- */
	const form = document.querySelector( 'form.ph-kontakt' );
	if ( form ) {
		const status = form.querySelector( '.ph-kontakt-status' );
		const knopf = form.querySelector( 'button[type=submit]' );
		let aufgabe = null;
		let geholt = 0;

		const neueAufgabe = async () => {
			aufgabe = await holen( 'aufgabe' );
			geholt = Date.now();
		};
		neueAufgabe().catch( () => { aufgabe = null; } );
		// OpenPGP.js erst laden, wenn jemand wirklich schreibt.
		form.addEventListener( 'focusin', () => { openpgpHolen().catch( () => {} ); }, { once: true } );

		const zeige = ( text, art ) => {
			status.textContent = text;
			status.dataset.art = art || '';
		};

		form.addEventListener( 'submit', async ( ev ) => {
			ev.preventDefault();
			const f = form.elements;
			const adresse = f.adresse.value.trim();
			const betreff = f.betreff.value.trim();
			const nachricht = f.nachricht.value.trim();
			if ( ! f.adresse.checkValidity() || ! adresse ) { zeige( T( 'Bitte gib eine gültige E-Mail-Adresse an.' ), 'fehler' ); f.adresse.focus(); return; }
			if ( ! betreff ) { zeige( T( 'Bitte gib einen Betreff an.' ), 'fehler' ); f.betreff.focus(); return; }
			if ( nachricht.length < 10 ) { zeige( T( 'Bitte schreib eine Nachricht.' ), 'fehler' ); f.nachricht.focus(); return; }

			knopf.disabled = true;
			try {
				zeige( T( 'Verschlüssele …' ) );
				const zeit = new Date().toLocaleString( 'de-DE', { dateStyle: 'long', timeStyle: 'short' } );
				const block = await verschluesseln(
					'Von: ' + adresse + '\nBetreff: ' + betreff + '\nGeschrieben: ' + zeit + ' (Kontaktformular physikalis.de)\n\n' + nachricht + '\n'
				);

				// Aufgabe frisch genug? (Server: 6 Stunden gültig)
				const ablauf = aufgabe && Number( ( /&e=(\d+)/.exec( aufgabe.salt ) || [] )[ 1 ] ) * 1000;
				if ( ! aufgabe || ! ablauf || Date.now() > ablauf - 120000 ) await neueAufgabe();

				zeige( T( 'Kurze Prüfung läuft …' ) + ' 0 %' );
				const zahl = await loesen( aufgabe, ( q ) => zeige( T( 'Kurze Prüfung läuft …' ) + ' ' + Math.round( q * 100 ) + ' %' ) );
				const rest = ( Number( K.mindest ) || 5 ) * 1000 + 700 - ( Date.now() - geholt );
				if ( rest > 0 ) await warten( rest );

				zeige( T( 'Sende …' ) );
				const benutzt = aufgabe;
				aufgabe = null;
				await holen( 'senden', {
					adresse,
					nachricht: block,
					sprache: K.sprache || 'de',
					webseite: f.webseite.value,
					loesung: { salt: benutzt.salt, number: zahl, challenge: benutzt.challenge, signature: benutzt.signature },
				} );

				const fertig = document.createElement( 'div' );
				fertig.className = 'ph-kontakt ph-kontakt-fertig';
				fertig.setAttribute( 'role', 'status' );
				const p1 = document.createElement( 'p' );
				const stark = ( s ) => Object.assign( document.createElement( 'strong' ), { textContent: s } );
				const satz = T( 'Wir haben eine Mail an %s geschickt. Öffne den Link darin und klicke auf „Jetzt zustellen“.' ).split( '%s' );
				p1.append( stark( T( 'Fast geschafft.' ) ), ' ' + satz[ 0 ], stark( adresse ), satz[ 1 ] || '' );
				const p2 = document.createElement( 'p' );
				p2.className = 'ph-kontakt-leise';
				p2.textContent = T( 'Der Link gilt 24 Stunden. Ohne Bestätigung wird die Nachricht gelöscht. Keine Mail bekommen? Sieh im Spam-Ordner nach.' );
				fertig.append( p1, p2 );
				form.replaceWith( fertig );
			} catch ( e ) {
				zeige( e && e.message && e.message !== 'openpgp' && e.message !== 'aufgabe'
					? e.message
					: T( 'Das hat nicht geklappt. Lade die Seite bitte neu und versuche es noch einmal.' ), 'fehler' );
				knopf.disabled = false;
				if ( ! aufgabe ) neueAufgabe().catch( () => {} );
			}
		} );
	}

	/* ---------- Bestätigungsseite ---------- */
	const best = document.querySelector( '.ph-kontakt-bestaetigen[data-t]' );
	if ( best ) {
		const knopf = best.querySelector( 'button' );
		const status = best.querySelector( '.ph-kontakt-status' );
		knopf.addEventListener( 'click', async () => {
			knopf.disabled = true;
			status.textContent = T( 'Stelle zu …' );
			try {
				await holen( 'zustellen', { t: best.dataset.t, sprache: K.sprache || 'de' } );
				knopf.remove();
				status.dataset.art = 'ok';
				status.textContent = T( 'Danke! Deine Nachricht ist angekommen.' );
			} catch ( e ) {
				status.dataset.art = 'fehler';
				status.textContent = e.message;
				knopf.disabled = e.code === 'token';
			}
		} );
	}
}() );
