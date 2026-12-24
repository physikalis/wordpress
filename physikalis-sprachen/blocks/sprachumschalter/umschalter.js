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
