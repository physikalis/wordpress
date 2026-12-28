/*!
 * Physikalis-Werkzeuge: Vollbild-Knopf. GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 * Echtes Vollbild, wo der Browser es kann (Computer, Android, iPad). Sonst (iPhone) eine Ersatzansicht
 * auf derselben Seite: Das Werkzeug wird per CSS über die ganze Fläche gelegt, ohne Seitenwechsel und
 * ohne das Element im DOM zu verschieben. So laufen Werkzeuge in iframes (z. B. die Eieruhr) einfach weiter.
 */
( function () {
	'use strict';
	var ersatz = null; // Element in der Ersatzansicht oder null
	var stelle = 0; // Rollposition vor der Ersatzansicht (Safari springt sonst an den Seitenanfang)

	function ziel() {
		return document.querySelector( '.ph-werkzeug-flaeche [data-werkzeug]' ) || document.querySelector( '.ph-werkzeug-flaeche' );
	}
	function echt() {
		return document.fullscreenElement || document.webkitFullscreenElement || null;
	}
	function aktiv() {
		return echt() || ersatz;
	}
	function ersatzAn( el ) {
		if ( ersatz || ! el ) {
			return;
		}
		ersatz = el;
		stelle = window.pageYOffset;
		el.classList.add( 'ph-wz-ersatzvollbild' );
		document.documentElement.classList.add( 'ph-wz-ersatz-offen' );
		wechsel();
	}
	function ersatzAus() {
		if ( ! ersatz ) {
			return;
		}
		ersatz.classList.remove( 'ph-wz-ersatzvollbild' );
		document.documentElement.classList.remove( 'ph-wz-ersatz-offen' );
		ersatz = null;
		wechsel();
		window.scrollTo( { top: stelle, behavior: 'instant' } );
	}

	document.addEventListener( 'click', function ( e ) {
		var knopf = e.target.closest( '.ph-wz-vollbild, .ph-wz-vollbild-ende' );
		if ( ! knopf ) {
			return;
		}
		if ( echt() ) {
			( document.exitFullscreen || document.webkitExitFullscreen ).call( document );
			return;
		}
		if ( ersatz ) {
			ersatzAus();
			return;
		}
		var el = ziel();
		if ( ! el ) {
			return;
		}
		var versuch = false;
		if ( el.requestFullscreen && document.fullscreenEnabled ) {
			versuch = true;
			var p = el.requestFullscreen();
			if ( p && p.catch ) {
				p.catch( function () {
					ersatzAn( el );
				} );
			}
		} else if ( el.webkitRequestFullscreen && document.webkitFullscreenEnabled ) {
			versuch = true;
			el.webkitRequestFullscreen();
		}
		if ( ! versuch ) {
			ersatzAn( el );
			return;
		}
		// Manche Browser melden Unterstützung, schalten aber weder um noch lehnen sie ab: dann Ersatzansicht.
		setTimeout( function () {
			if ( ! echt() ) {
				ersatzAn( el );
			}
		}, 1000 );
	} );
	document.addEventListener( 'keydown', function ( e ) {
		if ( ersatz && 'Escape' === e.key ) {
			ersatzAus();
		}
	} );

	function text( k, art ) {
		return k.getAttribute( 'data-text-' + art ) || ( 'an' === art ? 'Vollbild' : 'Vollbild beenden' );
	}
	function wechsel() {
		if ( echt() && ersatz ) { // echtes Vollbild kam doch noch: Ersatzansicht still beenden
			ersatz.classList.remove( 'ph-wz-ersatzvollbild' );
			document.documentElement.classList.remove( 'ph-wz-ersatz-offen' );
			ersatz = null;
		}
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
			// iPhone in Safari: Webseiten dürfen die Leisten nicht ausblenden, vom Home-Bildschirm gestartet gibt es keine.
			if ( ersatz && false === navigator.standalone && erster && erster.dataset.app && erster.dataset.textLeisten ) {
				var weg = document.createElement( 'a' );
				weg.className = 'ph-wz-ohne-leisten';
				weg.href = erster.dataset.app;
				weg.textContent = erster.dataset.textLeisten + ' →';
				el.appendChild( weg );
			}
		} else if ( ! el && ende ) {
			ende.remove();
			var leisten = document.querySelector( '.ph-wz-ohne-leisten' );
			if ( leisten ) {
				leisten.remove();
			}
		}
	}
	document.addEventListener( 'fullscreenchange', wechsel );
	document.addEventListener( 'webkitfullscreenchange', wechsel );
}() );
