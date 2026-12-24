/*!
 * Physikalis-Werkzeuge: Vollbild-Knopf. GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 * Echtes Vollbild, wo der Browser es kann (Computer, Android, iPad); sonst (iPhone) App-Ansicht.
 */
( function () {
	'use strict';
	function ziel() {
		return document.querySelector( '.ph-werkzeug-flaeche [data-werkzeug]' ) || document.querySelector( '.ph-werkzeug-flaeche' );
	}
	function aktiv() {
		return document.fullscreenElement || document.webkitFullscreenElement;
	}
	document.addEventListener( 'click', function ( e ) {
		var knopf = e.target.closest( '.ph-wz-vollbild, .ph-wz-vollbild-ende' );
		if ( ! knopf ) {
			return;
		}
		if ( aktiv() ) {
			( document.exitFullscreen || document.webkitExitFullscreen ).call( document );
			return;
		}
		var el = ziel();
		var app = document.querySelector( '.ph-wz-vollbild' ).getAttribute( 'data-app' );
		if ( el && el.requestFullscreen && document.fullscreenEnabled ) {
			el.requestFullscreen().catch( function () {
				location.href = app;
			} );
		} else if ( el && el.webkitRequestFullscreen ) {
			el.webkitRequestFullscreen();
		} else {
			location.href = app;
		}
	} );
	function text( k, art ) {
		return k.getAttribute( 'data-text-' + art ) || ( 'an' === art ? 'Vollbild' : 'Vollbild beenden' );
	}
	function wechsel() {
		var el = aktiv();
		var erster = document.querySelector( '.ph-wz-vollbild' );
		document.querySelectorAll( '.ph-wz-vollbild' ).forEach( function ( k ) {
			k.textContent = text( k, el ? 'aus' : 'an' );
		} );
		var ende = document.querySelector( '.ph-wz-vollbild-ende' );
		if ( el && ! ende ) {
			ende = document.createElement( 'button' );
			ende.type = 'button';
			ende.className = 'ph-wz-vollbild-ende';
			ende.setAttribute( 'aria-label', erster ? text( erster, 'aus' ) : 'Vollbild beenden' );
			ende.textContent = '×';
			el.appendChild( ende );
		} else if ( ! el && ende ) {
			ende.remove();
		}
	}
	document.addEventListener( 'fullscreenchange', wechsel );
	document.addEventListener( 'webkitfullscreenchange', wechsel );
}() );
