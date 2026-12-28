/*!
 * Physikalis-Werkzeuge: „Als App installieren“. GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 * Chrome und Edge (Android, Computer) installieren die Web-App direkt. Auf iPhone und iPad darf das keine
 * Webseite auslösen: Dort zeigt der Knopf die Schritte zum Home-Bildschirm.
 */
( function () {
	'use strict';
	var angebot = null; // Installationsangebot des Browsers

	window.addEventListener( 'beforeinstallprompt', function ( e ) {
		e.preventDefault();
		angebot = e;
	} );
	window.addEventListener( 'appinstalled', function () {
		angebot = null;
	} );

	function system() {
		if ( 'boolean' === typeof navigator.standalone ) {
			return 'ios';
		}
		return /Android/i.test( navigator.userAgent ) ? 'android' : 'sonst';
	}

	function zeigen( hinweis ) {
		hinweis.querySelectorAll( '[data-system]' ).forEach( function ( teil ) {
			teil.hidden = teil.dataset.system !== system();
		} );
		hinweis.showModal();
	}

	document.addEventListener( 'click', function ( e ) {
		var knopf = e.target.closest && e.target.closest( '.ph-wz-app, .ph-wz-ohne-leisten' );
		var hinweis = document.querySelector( '.ph-wz-appdialog' );
		if ( ! knopf || ! hinweis || ! hinweis.showModal || e.ctrlKey || e.metaKey || e.shiftKey ) {
			return; // sonst wie ein normaler Verweis: App-Ansicht öffnen
		}
		e.preventDefault();
		if ( angebot ) {
			var a = angebot;
			angebot = null; // jedes Angebot gilt nur einmal, der Browser schickt bei Bedarf ein neues
			var p = a.prompt();
			if ( p && p.catch ) {
				p.catch( function () { // Browser lehnt ab: dann die Schritte zeigen
					zeigen( hinweis );
				} );
			}
			return;
		}
		zeigen( hinweis );
	} );
	document.addEventListener( 'click', function ( e ) {
		if ( e.target.matches && e.target.matches( 'dialog.ph-wz-appdialog, .ph-wz-appdialog-zu' ) ) {
			e.target.closest( 'dialog' ).close(); // Schließen-Knopf oder Tipp neben den Hinweis
		}
	} );
}() );
