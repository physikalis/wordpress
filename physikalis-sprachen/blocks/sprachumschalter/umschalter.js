/*!
 * Physikalis – Sprachumschalter: Menü schließt bei Klick daneben und mit Esc. GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';
	function schliessen( ausser ) {
		document.querySelectorAll( '.ph-sprachen-auswahl[open]' ).forEach( function ( d ) {
			if ( d !== ausser ) {
				d.removeAttribute( 'open' );
			}
		} );
	}
	document.addEventListener( 'click', function ( e ) {
		schliessen( e.target.closest( '.ph-sprachen-auswahl' ) );
	} );
	/* Menü immer ganz im Bild: Steht der Knopf links (Handy, Kopfzeile umgebrochen), öffnet es nach rechts. */
	function ausrichten( d ) {
		var menue = d.querySelector( '.ph-sprachen-menue' );
		if ( ! menue ) {
			return;
		}
		menue.classList.remove( 'ph-sprachen-links' );
		if ( d.open && menue.getBoundingClientRect().left < 8 ) {
			menue.classList.add( 'ph-sprachen-links' );
		}
	}
	document.querySelectorAll( '.ph-sprachen-auswahl' ).forEach( function ( d ) {
		d.addEventListener( 'toggle', function () {
			ausrichten( d );
		} );
	} );
	window.addEventListener( 'resize', function () {
		document.querySelectorAll( '.ph-sprachen-auswahl[open]' ).forEach( ausrichten );
	} );
	document.addEventListener( 'keydown', function ( e ) {
		if ( 'Escape' === e.key ) {
			var offen = document.querySelector( '.ph-sprachen-auswahl[open]' );
			if ( offen ) {
				offen.removeAttribute( 'open' );
				offen.querySelector( 'summary' ).focus();
			}
		}
	} );
}() );
