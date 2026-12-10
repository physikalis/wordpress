/*!
 * Physikalis-Werkzeuge: Gruppenfilter der Übersicht. GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';
	document.addEventListener( 'click', function ( e ) {
		var k = e.target.closest( '.ph-wz-filter button' );
		if ( ! k ) {
			return;
		}
		var block = k.closest( '.ph-werkzeuge-block' );
		var g = k.getAttribute( 'data-gruppe' );
		block.querySelectorAll( '.ph-wz-filter button' ).forEach( function ( b ) {
			b.setAttribute( 'aria-pressed', b === k ? 'true' : 'false' );
		} );
		block.querySelectorAll( '.ph-werkzeug' ).forEach( function ( karte ) {
			karte.hidden = !! g && ( ' ' + karte.getAttribute( 'data-gruppen' ) + ' ' ).indexOf( ' ' + g + ' ' ) < 0;
		} );
	} );
}() );
