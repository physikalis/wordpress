/*!
 * Werkzeuge als Web-App: ohne Internet startbar, mit Internet immer aktuell. Nur in der App-Ansicht (/…/app/).
 * Einstellungen je Werkzeug: window.physikalisOffline (includes/app.php, Filter physikalis_offline).
 * GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';
	var d = window.physikalisOffline;
	if ( ! d || ! ( 'serviceWorker' in navigator ) || ! window.caches ) {
		return;
	}
	var pfad = location.pathname;
	var reihe = 'ph-app|' + pfad + '|'; // Speicher dieser Seite, dahinter die Fassung
	var fassung = d.fassung;
	var geprueft = 0;
	var benutzt = false; // seit dem Laden etwas eingegeben oder angetippt?

	[ pfad ].concat( d.bereiche ).forEach( function ( bereich ) {
		navigator.serviceWorker.register( d.sw, { scope: bereich } ).catch( leise );
	} );
	[ 'pointerdown', 'keydown', 'drop' ].forEach( function ( art ) {
		document.addEventListener( art, function () {
			benutzt = true;
		}, { capture: true, passive: true } );
	} );

	function leise() {} // z. B. privates Fenster: dann läuft die App wie bisher nur mit Internet

	/* Würde Neuladen etwas zerstören? Eieruhr: laufender Timer; sonst: jede begonnene Arbeit. */
	function stoert() {
		if ( ! d.timer ) {
			return benutzt;
		}
		try {
			var s = ( JSON.parse( localStorage.getItem( d.timer ) || '{}' ).stand ) || {};
			return !! ( s.sitzung || s.abk_ende );
		} catch ( e ) {
			return false;
		}
	}

	function endung() { // wie in der Galil-Ei-App (web/bruecke.js)
		var a = document.createElement( 'audio' );
		if ( a.canPlayType( 'audio/ogg; codecs="opus"' ) ) {
			return 'ogg';
		}
		return a.canPlayType( 'audio/webm; codecs="opus"' ) ? 'webm' : 'mp3';
	}

	function adressen() {
		var ton = endung();
		var liste = d.dateien.filter( function ( u ) {
			return ! /\.(mp3|ogg|webm)$/.test( u ) || u.slice( - ton.length - 1 ) === '.' + ton;
		} );
		performance.getEntriesByType( 'resource' ).forEach( function ( r ) {
			var u = new URL( r.name );
			if ( u.origin === location.origin && /\.(css|js|json|woff2?|png|svg|jpe?g|webp)$/.test( u.pathname ) ) {
				liste.push( u.href );
			}
		} );
		return liste.filter( function ( u, i ) {
			return liste.indexOf( u ) === i;
		} );
	}

	async function speichern( html ) {
		var liste = adressen();
		var name = reihe + fassung;
		var c = await caches.open( name );
		var offen = [];
		for ( var u of liste ) {
			if ( ! ( await c.match( u ) ) ) {
				offen.push( u );
			}
		}
		async function holen() {
			while ( offen.length ) {
				var u = offen.shift();
				var fest = /[?&]ver=|\/v-/.test( u ); // Adresse mit Fassung: Inhalt ändert sich nie
				var a = ( fest && await caches.match( u ) ) || await fetch( u, fest ? {} : { cache: 'no-store' } );
				if ( 200 !== a.status ) {
					throw new Error( a.status + ' ' + u );
				}
				await c.put( u, a );
			}
		}
		await Promise.all( [ holen(), holen(), holen(), holen() ] );
		// Erst jetzt ist alles da: Seite ablegen, dann Altes entfernen.
		await c.put( pfad, new Response( html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } } ) );
		for ( var n of await caches.keys() ) {
			if ( n.indexOf( '|' + pfad + '|' ) > 0 && n !== name ) {
				await caches.delete( n );
			}
		}
		for ( var k of await c.keys() ) {
			if ( new URL( k.url ).pathname !== pfad && liste.indexOf( k.url ) < 0 ) {
				await c.delete( k );
			}
		}
		document.documentElement.dataset.offline = fassung; // zum Prüfen
	}

	/* Beim Start, beim Zurückholen aus dem Hintergrund und wenn das Internet wiederkommt. */
	async function abgleich() {
		if ( Date.now() - geprueft < 60000 ) {
			return;
		}
		geprueft = Date.now();
		var a = await fetch( pfad, { cache: 'no-store' } );
		if ( 200 !== a.status ) {
			return;
		}
		var html = await a.text();
		var neu = ( html.match( /<meta name="ph-fassung" content="([^"]+)"/ ) || [] )[ 1 ];
		if ( ! neu ) {
			return;
		}
		if ( neu !== fassung ) {
			// Neue Fassung: laden, aber nie einen laufenden Timer oder begonnene Arbeit stören und je Fassung nur einmal versuchen.
			if ( stoert() ) {
				geprueft = 0;
			} else if ( sessionStorage.getItem( 'ph-app-neu' ) !== neu ) {
				sessionStorage.setItem( 'ph-app-neu', neu );
				location.reload();
			}
			return;
		}
		await speichern( html );
	}
	function los() {
		if ( 'visible' === document.visibilityState ) {
			abgleich().catch( function () {
				geprueft = 0;
			} );
		}
	}
	function start() {
		setTimeout( los, 3000 ); // erst die App starten lassen
	}
	if ( 'complete' === document.readyState ) {
		start();
	} else {
		window.addEventListener( 'load', start );
	}
	document.addEventListener( 'visibilitychange', los );
	window.addEventListener( 'online', los );
}() );
