/*!
 * Physikalis-Werkzeuge ohne Internet: Service Worker für alle Werkzeuge. GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 * Gefüllt wird der Speicher von offline.js, erst vollständig, dann mit der Seite selbst als letztem Eintrag.
 * Seite der App: immer zuerst vom Server, nur ohne (brauchbare) Verbindung aus dem Speicher.
 * Alles andere zuerst aus dem Speicher, sonst vom Server; je Fassung füllt offline.js einen neuen Speicher.
 */
'use strict';
const GEDULD = 5000; // ms: so lange auf den Server warten, wenn es eine gespeicherte Seite gibt

self.addEventListener( 'install', () => self.skipWaiting() );
self.addEventListener( 'activate', ( e ) => e.waitUntil( self.clients.claim() ) );

self.addEventListener( 'fetch', ( e ) => {
	const r = e.request;
	if ( 'GET' !== r.method || 'no-store' === r.cache || // no-store: offline.js fragt nach der neuen Fassung
		 new URL( r.url ).origin !== self.location.origin ) {
		return;
	}
	e.respondWith( 'navigate' === r.mode && ! /\/dateien\/v-/.test( r.url ) ? seite( r ) : datei( r ) );
} );

async function seite( r ) {
	const alt = await caches.match( r.url, { ignoreSearch: true, ignoreVary: true } );
	const netz = fetch( r );
	if ( ! alt ) {
		return netz;
	}
	const spaet = new Promise( ( ok ) => setTimeout( ok, GEDULD, null ) );
	const neu = await Promise.race( [ netz.catch( () => null ), spaet ] );
	return neu && neu.status < 500 ? neu : alt;
}

async function datei( r ) {
	const da = await caches.match( r.url, { ignoreVary: true } );
	if ( ! da ) {
		return fetch( r );
	}
	const bereich = /^bytes=(\d*)-(\d*)$/.exec( r.headers.get( 'range' ) || '' );
	return bereich ? teil( da, bereich ) : da;
}

/* Safari holt Töne in Stücken (Range) und spielt sie nur bei passender Antwort 206. */
async function teil( antwort, bereich ) {
	const b = await antwort.blob();
	let von = bereich[ 1 ] ? Number( bereich[ 1 ] ) : b.size - Number( bereich[ 2 ] );
	let bis = bereich[ 1 ] && bereich[ 2 ] ? Number( bereich[ 2 ] ) : b.size - 1;
	von = Math.max( 0, von );
	bis = Math.min( bis, b.size - 1 );
	if ( von > bis ) {
		return new Response( null, { status: 416, headers: { 'Content-Range': 'bytes */' + b.size } } );
	}
	return new Response( b.slice( von, bis + 1 ), {
		status: 206,
		headers: {
			'Content-Type': antwort.headers.get( 'Content-Type' ) || 'application/octet-stream',
			'Content-Length': String( bis - von + 1 ),
			'Content-Range': 'bytes ' + von + '-' + bis + '/' + b.size,
			'Accept-Ranges': 'bytes',
		},
	} );
}
