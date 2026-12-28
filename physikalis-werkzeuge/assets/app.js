/*!
 * Physikalis-Werkzeuge: „Als App installieren“. GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 * Chrome und Edge (Android, Computer) installieren die Web-App direkt. Auf iPhone und iPad darf das keine
 * Webseite auslösen: Dort zeigt der Knopf die Schritte zum Home-Bildschirm. Firefox bringt die Web-App über
 * Menü (Android), Teilen (iPhone, iPad) oder Adressleiste (Windows, Linux) auf das Gerät: eigene Schritte.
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
		var ua = navigator.userAgent;
		if ( /FxiOS/.test( ua ) ) {
			return 'firefox-ios';
		}
		if ( 'boolean' === typeof navigator.standalone ) {
			return 'ios';
		}
		if ( /Android/i.test( ua ) ) {
			return /Firefox\//.test( ua ) ? 'firefox-android' : 'android';
		}
		return /Firefox\//.test( ua ) && ! /Mac OS X/.test( ua ) ? 'firefox' : 'sonst';
	}

	/* Firefox auf iPhone und iPad übergibt nur Adresse und Titel der offenen Seite, nicht das Manifest:
	   Solange der Hinweis offen ist, stehen dort Adresse und Name der App. */
	function appAdresse( hinweis, adresse ) {
		var vorher = { url: location.href, titel: document.title, stand: history.state };
		var name = document.querySelector( '.ph-wz-titel' );
		history.replaceState( vorher.stand, '', adresse );
		document.title = name ? name.textContent.trim() : vorher.titel;
		hinweis.addEventListener( 'close', function () {
			history.replaceState( vorher.stand, '', vorher.url );
			document.title = vorher.titel;
		}, { once: true } );
	}

	function zeigen( hinweis, adresse ) {
		var hier = system();
		hinweis.querySelectorAll( '[data-system]' ).forEach( function ( teil ) {
			teil.hidden = teil.dataset.system !== hier;
		} );
		if ( 'firefox-ios' === hier ) {
			appAdresse( hinweis, adresse );
		}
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
					zeigen( hinweis, knopf.href );
				} );
			}
			return;
		}
		zeigen( hinweis, knopf.href );
	} );
	document.addEventListener( 'click', function ( e ) {
		if ( e.target.matches && e.target.matches( 'dialog.ph-wz-appdialog, .ph-wz-appdialog-zu' ) ) {
			e.target.closest( 'dialog' ).close(); // Schließen-Knopf oder Tipp neben den Hinweis
		}
	} );
}() );
