/**
 * SVG-Animator – Oberfläche. SVG-Grafiken mit Schlüsselbildern animieren (wie SVGator), ohne Konto,
 * ohne Wasserzeichen, vollständig im Browser. Export als animiertes SVG, Lottie, GIF, APNG, WebP,
 * MP4/WebM-Video, PNG-Folge und Standbild.
 *
 * Teil von Physikalis – Werkzeuge, GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';

	const S = ( globalThis.PhysikalisSVGA = globalThis.PhysikalisSVGA || {} );
	const SVGNS = 'http://www.w3.org/2000/svg';
	const SPEICHER = 'physikalis-svg-animator-v1';

	/* ================================================================== */
	/* Sprache                                                            */
	/* ================================================================== */
	let SPRACHE = 'de';
	const UEBERSETZUNG = S.UEBERSETZUNG || {};
	function _( s ) {
		if ( SPRACHE === 'de' || ! UEBERSETZUNG[ s ] ) {
			return s.split( '#' )[ 0 ];
		}
		return UEBERSETZUNG[ s ][ SPRACHE === 'en' ? 0 : 1 ] || s.split( '#' )[ 0 ];
	}
	function f( vorlage, ...werte ) {
		return _( vorlage ).replace( /\{(\d)\}/g, ( m, i ) => werte[ i ] );
	}

	/* ================================================================== */
	/* Kleine DOM-Hilfen                                                  */
	/* ================================================================== */
	function el( tag, attr, ...kinder ) {
		const e = document.createElement( tag );
		for ( const k of Object.keys( attr || {} ) ) {
			const v = attr[ k ];
			if ( v == null || v === false ) {
				continue;
			}
			if ( k === 'text' ) {
				e.textContent = v;
			} else if ( k.startsWith( 'on' ) ) {
				e.addEventListener( k.slice( 2 ), v );
			} else if ( k === 'class' ) {
				e.className = v;
			} else if ( v === true ) {
				e.setAttribute( k, '' );
			} else {
				e.setAttribute( k, v );
			}
		}
		for ( const k of kinder.flat() ) {
			if ( k != null && k !== false ) {
				e.append( k.nodeType ? k : document.createTextNode( String( k ) ) );
			}
		}
		return e;
	}
	function svgEl( tag, attr ) {
		const e = document.createElementNS( SVGNS, tag );
		for ( const k of Object.keys( attr || {} ) ) {
			if ( attr[ k ] != null ) {
				e.setAttribute( k, attr[ k ] );
			}
		}
		return e;
	}
	function knopf( text, wenn, attr = {} ) {
		return el( 'button', Object.assign( { type: 'button', onclick: wenn }, attr ), text );
	}
	function zahlFeld( wert, schritt, wenn, attr = {} ) {
		const i = el( 'input', Object.assign( { type: 'number', step: schritt == null ? 'any' : String( schritt ), value: runden( wert ) }, attr ) );
		i.addEventListener( 'change', () => {
			const v = parseFloat( i.value );
			if ( isFinite( v ) ) {
				wenn( v );
			}
		} );
		return i;
	}
	function runden( v, n = 3 ) {
		return Number.isFinite( v ) ? String( Math.round( v * Math.pow( 10, n ) ) / Math.pow( 10, n ) ) : '';
	}
	function speichern( blob, name ) {
		const a = document.createElement( 'a' );
		a.href = URL.createObjectURL( blob );
		a.download = name;
		document.body.appendChild( a );
		a.click();
		setTimeout( () => {
			URL.revokeObjectURL( a.href );
			a.remove();
		}, 4000 );
	}
	function dateiLesen( datei ) {
		return new Promise( ( ok, fehl ) => {
			const r = new FileReader();
			r.onload = () => ok( r.result );
			r.onerror = () => fehl( r.error );
			r.readAsText( datei );
		} );
	}
	function dateiAlsDataUrl( datei ) {
		return new Promise( ( ok, fehl ) => {
			const r = new FileReader();
			r.onload = () => ok( r.result );
			r.onerror = () => fehl( r.error );
			r.readAsDataURL( datei );
		} );
	}
	const zeitText = ( ms ) => ( ms / 1000 ).toFixed( 2 ).replace( '.', SPRACHE === 'en' ? '.' : ',' ) + ' s';

	/* ================================================================== */
	/* Beispiele (eigene, einfache Physik-Grafiken)                       */
	/* ================================================================== */
	const BEISPIELE = [
		{
			name: 'Schiefer Wurf mit Stroboskop',
			svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#F3F1E7"/><path d="M0 320H640" stroke="#2F3B35" stroke-width="3"/><circle id="ball" cx="40" cy="300" r="14" fill="#E8741E" stroke="#9A4A0C" stroke-width="2"/></svg>',
			projekt( p, pa ) {
				p.dauer = 2400;
				p.elemente[ pa( 'ball' ) ] = {
					spuren: { position: [ { t: 0, w: [ 0, 0 ], e: 'gleichfoermig', ey: 'abbremsen' }, { t: 1200, w: [ 280, -230 ], e: 'gleichfoermig', ey: 'beschleunigt' }, { t: 2400, w: [ 560, 0 ], e: 'linear' } ] },
					strobo: { aktiv: true, abstand: 200, deckkraft: 0.35, modus: 'mitlaufend' },
				};
			},
		},
		{
			name: 'Gedämpftes Fadenpendel',
			svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 360"><rect width="400" height="360" fill="#F3F1E7"/><path d="M120 30H280" stroke="#2F3B35" stroke-width="6"/><g id="pendel"><path d="M200 30V270" stroke="#2B2B2B" stroke-width="2"/><circle cx="200" cy="280" r="18" fill="#E8741E" stroke="#9A4A0C" stroke-width="2"/></g></svg>',
			projekt( p, pa ) {
				p.dauer = 8000;
				p.elemente[ pa( 'pendel' ) ] = {
					anker: [ 200, 30 ],
					spuren: { drehung: [ { t: 0, w: 30, e: 'schwingung(5,2.2)' }, { t: 8000, w: 0, e: 'linear' } ] },
				};
			},
		},
		{
			name: 'Feldlinie zeichnen und Pfeil wachsen lassen',
			svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300"><defs><marker id="spitze" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#9A4A0C"/></marker></defs><rect width="480" height="300" fill="#fff"/><circle cx="80" cy="150" r="30" fill="#d20000"/><circle cx="400" cy="150" r="30" fill="#0000d2"/><path id="feldlinie" d="M110 150C180 40 300 40 370 150" fill="none" stroke="#2B2B2B" stroke-width="3"/><line id="pfeil" x1="240" y1="230" x2="250" y2="230" stroke="#9A4A0C" stroke-width="4" marker-end="url(#spitze)"/></svg>',
			projekt( p, pa ) {
				p.dauer = 3000;
				p.elemente[ pa( 'feldlinie' ) ] = { spuren: { zeichnen: [ { t: 0, w: [ 0, 0 ], e: 'ease-in-out' }, { t: 2000, w: [ 0, 100 ], e: 'linear' } ] } };
				p.elemente[ pa( 'pfeil' ) ] = { spuren: { linienende: [ { t: 1000, w: [ 250, 230 ], e: 'beschleunigt' }, { t: 3000, w: [ 400, 230 ], e: 'linear' } ] } };
			},
		},
	];

	/* ================================================================== */
	/* Editor                                                             */
	/* ================================================================== */
	function aufbauen( wurzel ) {
		const K = S.kern;
		const A = S.ausfuhr;
		const P = S.pfade;
		const E = K.EIGENSCHAFTEN;

		/* ---------- Zustand ---------- */
		let projekt = null;
		let szene = null;
		let lebend = null; /* lebendes <svg> */
		let wurzelStil = null;
		let auswahl = null; /* data-pa */
		let schluesselAuswahl = []; /* [ { pa, eig, t } ] */
		let zeit = 0;
		let spielt = false, spielStart = 0, spielBasis = 0;
		let zoom = 1;
		let zlZoom = 1; /* Zeitleisten-Zoom */
		let werkzeug = 'auswahl';
		let autoSchluessel = true;
		let einrasten = true;
		let zwischenablage = null;
		const rueck = [], vor = [];
		let naechstePa = 1;
		let zugeklappt = new Set();

		/* ---------- Gerüst ---------- */
		const dateiEingabe = el( 'input', { type: 'file', accept: '.svg,image/svg+xml,.json,application/json', hidden: true } );
		const bildEingabe = el( 'input', { type: 'file', accept: 'image/*', hidden: true } );
		const leiste = el( 'div', { class: 'ph-sva-leiste', role: 'toolbar', 'aria-label': _( 'Werkzeugleiste' ) } );
		const ebenen = el( 'div', { class: 'ph-sva-ebenen', 'aria-label': _( 'Ebenen' ) } );
		const buehneRahmen = el( 'div', { class: 'ph-sva-buehne' } );
		const buehne = el( 'div', { class: 'ph-sva-flaeche' } );
		const ueberlagerung = svgEl( 'svg', { class: 'ph-sva-ueber' } );
		const leer = el( 'div', { class: 'ph-sva-leer' } );
		buehne.append( ueberlagerung );
		buehneRahmen.append( buehne, leer );
		const eigen = el( 'div', { class: 'ph-sva-eigen', 'aria-label': _( 'Eigenschaften' ) } );
		const zeitleiste = el( 'div', { class: 'ph-sva-zeitleiste' } );
		const meldung = el( 'div', { class: 'ph-sva-meldung', role: 'status', 'aria-live': 'polite' } );
		const dialog = el( 'dialog', { class: 'ph-sva-dialog' } );
		wurzel.replaceChildren(
			leiste,
			el( 'div', { class: 'ph-sva-mitte' }, el( 'div', { class: 'ph-sva-spalte ph-sva-links' }, el( 'h3', { text: _( 'Ebenen' ) } ), ebenen ), buehneRahmen, el( 'div', { class: 'ph-sva-spalte ph-sva-rechts' }, eigen ) ),
			zeitleiste, meldung, dialog, dateiEingabe, bildEingabe, quellenBlock()
		);

		function melden( text, art ) {
			meldung.textContent = text;
			meldung.className = 'ph-sva-meldung' + ( art ? ' ' + art : '' );
			clearTimeout( melden.t );
			melden.t = setTimeout( () => {
				meldung.textContent = '';
			}, 7000 );
		}

		/* ---------- Werkzeugleiste ---------- */
		const werkzeugKnoepfe = {};
		const zoomAnzeige = el( 'span', { class: 'ph-sva-zoom' } );
		function leisteBauen() {
			const gruppe = ( ...k ) => el( 'span', { class: 'ph-sva-gruppe' }, ...k );
			const wz = ( id, text, titel ) => {
				const b = knopf( text, () => {
					werkzeug = id;
					for ( const k of Object.keys( werkzeugKnoepfe ) ) {
						werkzeugKnoepfe[ k ].setAttribute( 'aria-pressed', String( k === id ) );
					}
					buehne.dataset.werkzeug = id;
				}, { title: titel, 'aria-pressed': String( id === werkzeug ) } );
				werkzeugKnoepfe[ id ] = b;
				return b;
			};
			leiste.replaceChildren(
				gruppe(
					knopf( _( 'Neu' ), () => neuLeer(), { title: _( 'Neue leere Zeichenfläche' ) } ),
					knopf( _( 'Öffnen …' ), () => dateiEingabe.click(), { title: _( 'SVG-Datei oder Projektdatei öffnen (auch per Ziehen und Ablegen)' ) } ),
					knopf( _( 'Projekt speichern' ), () => projektSpeichern(), { title: _( 'Projekt als Datei speichern (Strg+S)' ) } )
				),
				gruppe(
					knopf( '↶', () => rueckgaengig(), { title: _( 'Rückgängig (Strg+Z)' ), 'aria-label': _( 'Rückgängig' ) } ),
					knopf( '↷', () => wiederholen(), { title: _( 'Wiederholen (Strg+Y)' ), 'aria-label': _( 'Wiederholen' ) } )
				),
				gruppe(
					wz( 'auswahl', '➚', _( 'Auswählen und verschieben' ) ),
					wz( 'rechteck', '▭', _( 'Rechteck zeichnen' ) ),
					wz( 'ellipse', '◯', _( 'Ellipse zeichnen' ) ),
					wz( 'linie', '╱', _( 'Linie zeichnen' ) ),
					wz( 'pfeil', '➝', _( 'Pfeil zeichnen' ) ),
					wz( 'text', 'T', _( 'Text einfügen' ) ),
					knopf( '🖼', () => bildEingabe.click(), { title: _( 'Bild einfügen' ), 'aria-label': _( 'Bild einfügen' ) } )
				),
				gruppe(
					knopf( '−', () => zoomSetzen( zoom / 1.25 ), { title: _( 'Verkleinern' ), 'aria-label': _( 'Verkleinern' ) } ),
					zoomAnzeige,
					knopf( '+', () => zoomSetzen( zoom * 1.25 ), { title: _( 'Vergrößern' ), 'aria-label': _( 'Vergrößern' ) } ),
					knopf( _( 'Einpassen' ), () => einpassen() )
				),
				el( 'span', { class: 'ph-sva-fuell' } ),
				knopf( _( 'Exportieren …' ), () => exportDialog(), { class: 'ph-sva-haupt' } )
			);
			buehne.dataset.werkzeug = werkzeug;
		}

		/* ---------- Laden ---------- */
		function leerAnzeigen() {
			const fortsetzen = ( () => {
				try {
					return localStorage.getItem( SPEICHER );
				} catch ( e ) {
					return null;
				}
			} )();
			leer.replaceChildren(
				el( 'p', { class: 'ph-sva-gross', text: _( 'SVG-Datei hierher ziehen oder öffnen' ) } ),
				el( 'p', { text: _( 'Auch animierte SVG aus SVGator (CSS-Export) und Projektdateien dieses Werkzeugs lassen sich öffnen. Alles bleibt auf deinem Gerät.' ) } ),
				el( 'div', { class: 'ph-sva-knopfreihe' },
					knopf( _( 'Datei öffnen …' ), () => dateiEingabe.click(), { class: 'ph-sva-haupt' } ),
					knopf( _( 'Leere Fläche' ), () => neuLeer() ),
					fortsetzen ? knopf( _( 'Letzte Arbeit fortsetzen' ), () => {
						try {
							laden( JSON.parse( fortsetzen ) );
						} catch ( e ) {
							melden( _( 'Die gespeicherte Arbeit ließ sich nicht öffnen.' ), 'fehler' );
						}
					} ) : null
				),
				el( 'p', { class: 'ph-sva-klein', text: _( 'Beispiele:' ) } ),
				el( 'div', { class: 'ph-sva-knopfreihe' }, BEISPIELE.map( ( b ) => knopf( _( b.name ), () => beispielLaden( b ) ) ) )
			);
			leer.hidden = false;
		}
		function beispielLaden( b ) {
			const { svg, text } = K.svgEinlesen( b.svg );
			const p = K.neuesProjekt( text );
			const pa = ( id ) => svg.querySelector( '[id="' + id + '"]' ).getAttribute( 'data-pa' );
			b.projekt( p, pa );
			laden( p );
		}
		function neuLeer() {
			laden( K.neuesProjekt( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><rect width="800" height="450" fill="#ffffff"/></svg>' ) );
		}

		async function dateiOeffnen( datei ) {
			if ( ! datei ) {
				return;
			}
			try {
				const text = await dateiLesen( datei );
				textOeffnen( text, datei.name );
			} catch ( e ) {
				melden( _( 'Die Datei ließ sich nicht lesen.' ), 'fehler' );
			}
		}
		function textOeffnen( text, name ) {
			try {
				const t = text.trim();
				if ( t[ 0 ] === '{' ) {
					const p = JSON.parse( t );
					if ( ! p.svg || ! p.elemente ) {
						throw new Error( 'kein-projekt' );
					}
					merken();
					laden( p );
					melden( _( 'Projekt geöffnet.' ) );
					return;
				}
				const eingebettet = A.eingebettetesProjekt( t );
				if ( eingebettet ) {
					merken();
					laden( eingebettet );
					melden( _( 'Mit diesem Werkzeug erstellte Animation geöffnet – alle Schlüsselbilder sind wieder bearbeitbar.' ) );
					return;
				}
				const css = K.cssAnimationUebernehmen( t );
				if ( css ) {
					merken();
					laden( css.projekt );
					const n = Object.keys( css.projekt.elemente ).length;
					melden( f( 'Animiertes SVG übernommen: {0} animierte Elemente als Schlüsselbilder.', n ) );
					return;
				}
				const { text: sauber } = K.svgEinlesen( t );
				merken();
				const p = K.neuesProjekt( sauber );
				laden( p );
				melden( f( '„{0}“ geöffnet. Element anklicken und unter „Animator hinzufügen“ eine Eigenschaft wählen.', name || 'SVG' ) );
			} catch ( e ) {
				melden( _( 'Das ist keine lesbare SVG- oder Projektdatei.' ), 'fehler' );
			}
		}

		function laden( p, behalteAuswahl ) {
			anhalten();
			p.schleife = Object.assign( { anzahl: 0, richtung: 'normal', fuellung: 'forwards' }, p.schleife || {} );
			p.elemente = p.elemente || {};
			p.dauer = p.dauer || 3000;
			p.tempo = p.tempo || 100;
			const { svg, naechste } = K.svgEinlesen( p.svg );
			naechstePa = naechste + 1;
			if ( lebend ) {
				lebend.remove();
			}
			lebend = document.importNode( svg, true );
			wurzelStil = lebend.getAttribute( 'style' );
			lebend.classList.add( 'ph-sva-grafik' );
			buehne.insertBefore( lebend, ueberlagerung );
			projekt = p;
			projekt.svg = new XMLSerializer().serializeToString( svg );
			/* Spuren aufräumen */
			for ( const pa of Object.keys( p.elemente ) ) {
				if ( ! lebend.querySelector( '[data-pa="' + pa + '"]' ) ) {
					delete p.elemente[ pa ];
					continue;
				}
				const e = p.elemente[ pa ];
				e.spuren = e.spuren || {};
				for ( const eig of Object.keys( e.spuren ) ) {
					if ( ! E[ eig ] || ! Array.isArray( e.spuren[ eig ] ) || ! e.spuren[ eig ].length ) {
						delete e.spuren[ eig ];
					} else {
						K.spurSortieren( e.spuren[ eig ] );
					}
				}
			}
			szene = new K.Szene( lebend, projekt );
			for ( const pa of Object.keys( projekt.elemente ) ) {
				szene.grundVon( pa );
			}
			if ( ! behalteAuswahl || ! lebend.querySelector( '[data-pa="' + auswahl + '"]' ) ) {
				auswahl = null;
				schluesselAuswahl = [];
			}
			zeit = Math.min( zeit, projekt.dauer );
			leer.hidden = true;
			if ( ! behalteAuswahl ) {
				einpassen();
			} else {
				zoomSetzen( zoom );
			}
			alles();
		}

		/* Sauberer Quelltext des lebenden SVG (ohne Animationswerte und Hilfselemente) */
		function quelle() {
			if ( ! lebend ) {
				return '';
			}
			for ( const pa of Array.from( szene.grund.keys() ) ) {
				szene.zuruecksetzen( pa );
			}
			const kopie = lebend.cloneNode( true );
			for ( const x of kopie.querySelectorAll( '[data-pa-kopie], defs[data-pa-hilfen]' ) ) {
				x.remove();
			}
			kopie.classList.remove( 'ph-sva-grafik' );
			if ( ! kopie.getAttribute( 'class' ) ) {
				kopie.removeAttribute( 'class' );
			}
			if ( wurzelStil == null ) {
				kopie.removeAttribute( 'style' );
			} else {
				kopie.setAttribute( 'style', wurzelStil );
			}
			const text = new XMLSerializer().serializeToString( kopie );
			szene.grundNeu();
			for ( const pa of Object.keys( projekt.elemente ) ) {
				szene.grundVon( pa );
			}
			szene.anwenden( zeit );
			return text;
		}
		function projektAktuell() {
			projekt.svg = quelle();
			return projekt;
		}

		/* ---------- Rückgängig ---------- */
		function schnappschuss() {
			return JSON.stringify( projektAktuell() );
		}
		function merken() {
			if ( ! projekt ) {
				return;
			}
			rueck.push( schnappschuss() );
			if ( rueck.length > 120 ) {
				rueck.shift();
			}
			vor.length = 0;
		}
		function rueckgaengig() {
			if ( ! rueck.length ) {
				return;
			}
			vor.push( schnappschuss() );
			laden( JSON.parse( rueck.pop() ), true );
		}
		function wiederholen() {
			if ( ! vor.length ) {
				return;
			}
			rueck.push( schnappschuss() );
			laden( JSON.parse( vor.pop() ), true );
		}
		let autoT = 0;
		function autoSpeichern() {
			clearTimeout( autoT );
			autoT = setTimeout( () => {
				try {
					localStorage.setItem( SPEICHER, JSON.stringify( projektAktuell() ) );
				} catch ( e ) { /* zu groß oder gesperrt */ }
			}, 1200 );
		}

		/* ---------- Zeichnen (alles neu darstellen) ---------- */
		function alles() {
			darstellen();
			ebenenBauen();
			eigenBauen();
			zeitleisteBauen();
			autoSpeichern();
		}
		function darstellen() {
			if ( ! szene ) {
				return;
			}
			szene.anwenden( zeit );
			ueberlagerungZeichnen();
			zeitAnzeigen();
		}

		/* ---------- Zoom ---------- */
		function zoomSetzen( z ) {
			zoom = Math.max( 0.02, Math.min( 40, z ) );
			if ( ! lebend ) {
				return;
			}
			const vb = K.viewBox( lebend );
			const b = vb.breite * zoom, h = vb.hoehe * zoom;
			for ( const s of [ lebend, ueberlagerung ] ) {
				s.style.width = b + 'px';
				s.style.height = h + 'px';
			}
			ueberlagerung.setAttribute( 'viewBox', [ vb.x, vb.y, vb.breite, vb.hoehe ].join( ' ' ) );
			lebend.setAttribute( 'preserveAspectRatio', 'xMidYMid meet' );
			buehne.style.width = b + 'px';
			buehne.style.height = h + 'px';
			zoomAnzeige.textContent = Math.round( zoom * 100 ) + ' %';
			ueberlagerungZeichnen();
		}
		function einpassen() {
			if ( ! lebend ) {
				return;
			}
			const vb = K.viewBox( lebend );
			const r = buehneRahmen.getBoundingClientRect();
			const b = Math.max( 200, r.width - 40 ), h = Math.max( 160, r.height - 40 );
			zoomSetzen( Math.min( b / vb.breite, h / vb.hoehe ) );
		}

		/* ---------- Koordinaten ---------- */
		const mat = ( m ) => ( m ? [ m.a, m.b, m.c, m.d, m.e, m.f ] : K.M.eins() );
		/* Matrix: Koordinaten von x → Wurzel-Benutzerkoordinaten */
		function zuWurzel( x ) {
			try {
				return K.M.mal( K.M.inv( mat( lebend.getCTM() ) ), mat( x.getCTM() ) );
			} catch ( e ) {
				return K.M.eins();
			}
		}
		function zeigerPunkt( ev ) {
			const m = lebend.getScreenCTM();
			if ( ! m ) {
				return [ 0, 0 ];
			}
			const i = K.M.inv( mat( m ) );
			return K.M.punkt( i, ev.clientX, ev.clientY );
		}
		function elementName( e ) {
			if ( ! e ) {
				return '';
			}
			const id = e.getAttribute( 'id' );
			const art = {
				g: _( 'Gruppe' ), path: _( 'Pfad' ), rect: _( 'Rechteck' ), circle: _( 'Kreis' ), ellipse: _( 'Ellipse' ), line: _( 'Linie' ), polyline: _( 'Linienzug' ), polygon: _( 'Vieleck' ),
				text: _( 'Text' ), tspan: _( 'Textteil' ), image: _( 'Bild' ), use: _( 'Verwendung' ), linearGradient: _( 'Linearer Verlauf' ), radialGradient: _( 'Radialer Verlauf' ), stop: _( 'Farbstopp' ),
				clipPath: _( 'Beschneidungspfad' ), mask: _( 'Maske' ), defs: _( 'Definitionen' ), symbol: _( 'Symbol' ), marker: _( 'Markierung' ), filter: _( 'Filter' ), style: _( 'Stil' ),
			}[ e.localName ] || e.localName;
			let zusatz = '';
			if ( e.localName === 'text' ) {
				zusatz = ' „' + ( e.textContent || '' ).trim().slice( 0, 18 ) + '“';
			}
			const lesbar = id && ! /^[a-z]{0,3}\d+$/i.test( id ) && ! /^e[A-Za-z0-9]{8,}\d+$/.test( id ) ? id : '';
			return ( lesbar ? lesbar + ' · ' : '' ) + art + zusatz;
		}
		const istAnimiert = ( pa ) => {
			const e = projekt && projekt.elemente[ pa ];
			return !! ( e && e.spuren && Object.keys( e.spuren ).length ) || !! ( e && e.strobo && e.strobo.aktiv );
		};

		/* ---------- Ebenen ---------- */
		function ebenenBauen() {
			if ( ! lebend ) {
				ebenen.replaceChildren();
				return;
			}
			const liste = el( 'ul', { role: 'tree' } );
			const zweig = ( knoten, ul, tiefe ) => {
				for ( const k of Array.from( knoten.children ) ) {
					if ( ! k.hasAttribute( 'data-pa' ) || [ 'title', 'desc', 'metadata', 'style', 'script' ].includes( k.localName ) ) {
						continue;
					}
					const pa = k.getAttribute( 'data-pa' );
					const kinder = Array.from( k.children ).filter( ( x ) => x.hasAttribute( 'data-pa' ) && ! [ 'title', 'desc' ].includes( x.localName ) );
					const offen = ! zugeklappt.has( pa ) && ( tiefe < 2 || k.localName !== 'defs' );
					const li = el( 'li', { role: 'treeitem', 'aria-selected': String( pa === auswahl ), 'aria-expanded': kinder.length ? String( offen ) : null } );
					const zeile = el( 'div', { class: 'ph-sva-ebene' + ( pa === auswahl ? ' gewaehlt' : '' ) + ( istAnimiert( pa ) ? ' animiert' : '' ), style: '--tiefe:' + tiefe } );
					if ( kinder.length ) {
						zeile.append( knopf( offen ? '▾' : '▸', ( ev ) => {
							ev.stopPropagation();
							if ( offen ) {
								zugeklappt.add( pa );
							} else {
								zugeklappt.delete( pa );
							}
							ebenenBauen();
						}, { class: 'ph-sva-klapp', 'aria-label': offen ? _( 'Zuklappen' ) : _( 'Aufklappen' ) } ) );
					} else {
						zeile.append( el( 'span', { class: 'ph-sva-klapp' } ) );
					}
					zeile.append( el( 'span', { class: 'ph-sva-ebenenname', text: elementName( k ) } ) );
					if ( istAnimiert( pa ) ) {
						zeile.append( el( 'span', { class: 'ph-sva-punkt', title: _( 'animiert' ) }, '◆' ) );
					}
					zeile.addEventListener( 'click', () => waehlen( pa ) );
					li.append( zeile );
					if ( kinder.length && offen ) {
						const unter = el( 'ul', { role: 'group' } );
						zweig( k, unter, tiefe + 1 );
						li.append( unter );
					}
					ul.append( li );
				}
			};
			zweig( lebend, liste, 0 );
			ebenen.replaceChildren( liste );
			const g = ebenen.querySelector( '.gewaehlt' );
			if ( g && g.scrollIntoView ) {
				g.scrollIntoView( { block: 'nearest' } );
			}
		}

		function waehlen( pa ) {
			auswahl = pa;
			schluesselAuswahl = schluesselAuswahl.filter( ( s ) => s.pa === pa );
			/* Vorfahren aufklappen */
			let k = pa && szene.el( pa );
			while ( k && k !== lebend ) {
				k = k.parentNode;
				if ( k && k.getAttribute ) {
					zugeklappt.delete( k.getAttribute( 'data-pa' ) );
				}
			}
			ebenenBauen();
			eigenBauen();
			zeitleisteBauen();
			ueberlagerungZeichnen();
		}

		/* ---------- Überlagerung: Auswahlrahmen, Anker, Bahn ---------- */
		function ueberlagerungZeichnen() {
			ueberlagerung.replaceChildren();
			if ( ! lebend || ! auswahl ) {
				return;
			}
			const e = szene.el( auswahl );
			if ( ! e || ! e.getBBox || e.closest( 'defs' ) ) {
				return;
			}
			const vb = K.viewBox( lebend );
			const strich = vb.breite / ( vb.breite * zoom ); /* 1 Bildschirmpixel */
			let b;
			try {
				b = e.getBBox();
			} catch ( x ) {
				return;
			}
			const m = zuWurzel( e );
			const ecken = [ [ b.x, b.y ], [ b.x + b.width, b.y ], [ b.x + b.width, b.y + b.height ], [ b.x, b.y + b.height ] ].map( ( p ) => K.M.punkt( m, p[ 0 ], p[ 1 ] ) );
			ueberlagerung.append( svgEl( 'polygon', { points: ecken.map( ( p ) => p.join( ',' ) ).join( ' ' ), fill: 'none', stroke: '#E8741E', 'stroke-width': 1.5 * strich, 'stroke-dasharray': ( 5 * strich ) + ' ' + ( 3 * strich ) } ) );
			/* Bahn anzeigen */
			const pe = projekt.elemente[ auswahl ];
			if ( pe && pe.bahn && pe.bahn.pfad != null ) {
				const tab = szene.bahnTabelle( auswahl );
				if ( tab ) {
					const mp = zuWurzel( e.parentNode );
					const tp = K.transformiereTeilpfade( P.zuKubisch( tab.d ), mp );
					ueberlagerung.append( svgEl( 'path', { d: P.ausKubisch( tp, 3 ), fill: 'none', stroke: '#2F6B9A', 'stroke-width': 1.5 * strich, 'stroke-dasharray': ( 6 * strich ) + ' ' + ( 4 * strich ) } ) );
				}
			}
			/* Positionsweg (Verlauf der Ankerpunkte) */
			if ( pe && pe.spuren && ( pe.spuren.position || pe.spuren.bahn ) ) {
				const pts = [];
				const n = 80;
				const mp = zuWurzel( e.parentNode );
				const ank = szene.ankerEltern( auswahl );
				for ( let i = 0; i <= n; i++ ) {
					const t = projekt.dauer * i / n;
					const w = szene.zustand( t ).get( auswahl ) || {};
					const mm = szene.matrix( auswahl, w ) || szene.grundVon( auswahl ).basis;
					const g = szene.grundVon( auswahl );
					const a = ( pe.anker ) || szene.ankerStandard( auswahl );
					const p = K.M.punkt( mp, ...K.M.punkt( mm, a[ 0 ], a[ 1 ] ) );
					void ank;
					void g;
					pts.push( p );
				}
				ueberlagerung.append( svgEl( 'polyline', { points: pts.map( ( p ) => p.map( ( z ) => z.toFixed( 2 ) ).join( ',' ) ).join( ' ' ), fill: 'none', stroke: '#9A4A0C', 'stroke-width': strich, opacity: 0.6 } ) );
				for ( const s of ( pe.spuren.position || [] ) ) {
					const w = szene.zustand( s.t ).get( auswahl ) || {};
					const mm = szene.matrix( auswahl, w );
					const a = pe.anker || szene.ankerStandard( auswahl );
					const p = K.M.punkt( mp, ...K.M.punkt( mm, a[ 0 ], a[ 1 ] ) );
					ueberlagerung.append( svgEl( 'rect', { x: p[ 0 ] - 3 * strich, y: p[ 1 ] - 3 * strich, width: 6 * strich, height: 6 * strich, fill: '#9A4A0C', transform: 'rotate(45 ' + p[ 0 ] + ' ' + p[ 1 ] + ')' } ) );
				}
			}
			/* Anker */
			const a = ( pe && pe.anker ) || szene.ankerStandard( auswahl );
			const ap = K.M.punkt( m, a[ 0 ], a[ 1 ] );
			const ring = svgEl( 'circle', { cx: ap[ 0 ], cy: ap[ 1 ], r: 6 * strich, fill: '#fff', stroke: '#E8741E', 'stroke-width': 2 * strich, class: 'ph-sva-anker' } );
			const kreuz = svgEl( 'path', { d: 'M' + ( ap[ 0 ] - 9 * strich ) + ' ' + ap[ 1 ] + 'H' + ( ap[ 0 ] + 9 * strich ) + 'M' + ap[ 0 ] + ' ' + ( ap[ 1 ] - 9 * strich ) + 'V' + ( ap[ 1 ] + 9 * strich ), stroke: '#9A4A0C', 'stroke-width': strich, 'pointer-events': 'none' } );
			ring.addEventListener( 'pointerdown', ankerZiehen );
			ueberlagerung.append( kreuz, ring );
		}

		function ankerZiehen( ev ) {
			if ( ! ev.altKey ) {
				return; /* ohne Alt: Ereignis an die Bühne weiterreichen (Element verschieben) */
			}
			ev.preventDefault();
			ev.stopPropagation();
			const e = szene.el( auswahl );
			merken();
			const bewegen = ( mv ) => {
				const p = zeigerPunkt( mv );
				const m = K.M.inv( zuWurzel( e ) );
				const lokal = K.M.punkt( m, p[ 0 ], p[ 1 ] );
				/* Ankerwechsel: Position so ausgleichen, dass das Element nicht springt, ist bei Drehung nicht eindeutig – SVGator verschiebt ebenfalls nur den Anker */
				const pe = eintrag( auswahl );
				pe.anker = lokal;
				szene.grundNeu( auswahl );
				darstellen();
			};
			const los = () => {
				window.removeEventListener( 'pointermove', bewegen );
				window.removeEventListener( 'pointerup', los );
				eigenBauen();
				autoSpeichern();
			};
			window.addEventListener( 'pointermove', bewegen );
			window.addEventListener( 'pointerup', los );
		}

		/* ---------- Bühne: Auswahl, Verschieben, Zeichnen ---------- */
		buehne.addEventListener( 'pointerdown', ( ev ) => {
			if ( ! lebend || ev.button !== 0 ) {
				return;
			}
			if ( werkzeug !== 'auswahl' ) {
				zeichnenStart( ev );
				return;
			}
			if ( auswahl && ueberlagerung.contains( ev.target ) && ev.target !== ueberlagerung ) {
				verschiebenStart( ev, auswahl );
				return;
			}
			const ziel = ev.target.closest && ev.target.closest( '[data-pa]' );
			if ( ! ziel || ziel === lebend || ! lebend.contains( ziel ) ) {
				waehlen( null );
				return;
			}
			let pa = ziel.getAttribute( 'data-pa' );
			/* Bei gewählter Gruppe: Klick auf ein Kind wählt weiter die Gruppe (Doppelklick geht hinein) */
			const gew = auswahl && szene.el( auswahl );
			if ( gew && gew !== ziel && gew.contains( ziel ) ) {
				pa = auswahl;
			}
			if ( pa !== auswahl ) {
				waehlen( pa );
			}
			verschiebenStart( ev, pa );
		} );
		buehne.addEventListener( 'dblclick', ( ev ) => {
			const ziel = ev.target.closest && ev.target.closest( '[data-pa]' );
			if ( ziel && ziel !== lebend && lebend.contains( ziel ) ) {
				waehlen( ziel.getAttribute( 'data-pa' ) );
			}
		} );

		function eintrag( pa ) {
			return projekt.elemente[ pa ] || ( projekt.elemente[ pa ] = { spuren: {} } );
		}
		function spurWertSetzen( pa, eig, w, t = zeit ) {
			const e = eintrag( pa );
			const spur = e.spuren[ eig ] || ( e.spuren[ eig ] = [] );
			const alt = spur.find( ( s ) => Math.abs( s.t - t ) < 0.5 );
			if ( alt ) {
				alt.w = w;
			} else {
				const vorher = spur.filter( ( s ) => s.t < t ).pop();
				spur.push( { t: Math.round( t ), w, e: vorher ? vorher.e : 'linear' } );
				K.spurSortieren( spur );
			}
		}

		function verschiebenStart( ev, pa ) {
			const e = szene.el( pa );
			if ( ! e || e === lebend || e.closest( 'defs' ) || [ 'stop', 'tspan' ].includes( e.localName ) ) {
				return;
			}
			const start = zeigerPunkt( ev );
			const pe = projekt.elemente[ pa ];
			const mitSpur = !! ( pe && pe.spuren && pe.spuren.position );
			const animiertMitPos = mitSpur || ( autoSchluessel && istAnimiert( pa ) && false );
			const startPos = mitSpur ? ( K.wertBei( 'position', pe.spuren.position, zeit ) || [ 0, 0 ] ).slice() : null;
			const mElt = K.M.inv( zuWurzel( e.parentNode ) );
			let bewegt = false;
			let basisAlt = null;
			const bewegen = ( mv ) => {
				const p = zeigerPunkt( mv );
				const dx = p[ 0 ] - start[ 0 ], dy = p[ 1 ] - start[ 1 ];
				if ( ! bewegt ) {
					if ( Math.hypot( mv.clientX - ev.clientX, mv.clientY - ev.clientY ) < 3 ) {
						return;
					}
					bewegt = true;
					merken();
					if ( ! animiertMitPos ) {
						szene.zuruecksetzen( pa );
						basisAlt = K.grundzustand( e ).basis;
					}
				}
				/* Verschiebung in Elternkoordinaten (nur linearer Anteil) */
				const d = [ mElt[ 0 ] * dx + mElt[ 2 ] * dy, mElt[ 1 ] * dx + mElt[ 3 ] * dy ];
				let x = d[ 0 ], y = d[ 1 ];
				if ( mv.shiftKey ) {
					if ( Math.abs( x ) > Math.abs( y ) ) {
						y = 0;
					} else {
						x = 0;
					}
				}
				if ( animiertMitPos ) {
					spurWertSetzen( pa, 'position', [ startPos[ 0 ] + x, startPos[ 1 ] + y ] );
				} else {
					const neu = K.M.mal( K.M.verschiebung( x, y ), basisAlt );
					e.setAttribute( 'transform', K.M.text( neu ) );
					szene.grundNeu( pa );
				}
				darstellen();
			};
			const los = () => {
				window.removeEventListener( 'pointermove', bewegen );
				window.removeEventListener( 'pointerup', los );
				if ( bewegt ) {
					alles();
				}
			};
			window.addEventListener( 'pointermove', bewegen );
			window.addEventListener( 'pointerup', los );
		}

		function neuesElement( tag, attr ) {
			const n = svgEl( tag, attr );
			n.setAttribute( 'data-pa', String( naechstePa++ ) );
			return n;
		}
		function pfeilspitze() {
			let m = lebend.querySelector( 'marker[id="pa-pfeilspitze"]' );
			if ( ! m ) {
				let defs = Array.from( lebend.children ).find( ( x ) => x.localName === 'defs' && ! x.hasAttribute( 'data-pa-hilfen' ) );
				if ( ! defs ) {
					defs = neuesElement( 'defs', {} );
					lebend.insertBefore( defs, lebend.firstChild );
				}
				m = neuesElement( 'marker', { id: 'pa-pfeilspitze', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '5', markerHeight: '5', orient: 'auto-start-reverse' } );
				m.append( neuesElement( 'path', { d: 'M0 0L10 5L0 10z', fill: '#2B2B2B' } ) );
				defs.append( m );
			}
			return 'url(#pa-pfeilspitze)';
		}
		function zeichnenStart( ev ) {
			ev.preventDefault();
			const a = zeigerPunkt( ev );
			merken();
			const vb = K.viewBox( lebend );
			const breite = Math.max( 1, vb.breite / 200 );
			let n;
			switch ( werkzeug ) {
				case 'rechteck': n = neuesElement( 'rect', { x: a[ 0 ], y: a[ 1 ], width: 1, height: 1, fill: '#E8741E', stroke: '#9A4A0C', 'stroke-width': breite } ); break;
				case 'ellipse': n = neuesElement( 'ellipse', { cx: a[ 0 ], cy: a[ 1 ], rx: 1, ry: 1, fill: '#E8741E', stroke: '#9A4A0C', 'stroke-width': breite } ); break;
				case 'linie': n = neuesElement( 'line', { x1: a[ 0 ], y1: a[ 1 ], x2: a[ 0 ] + 1, y2: a[ 1 ], stroke: '#2B2B2B', 'stroke-width': breite * 1.5, 'stroke-linecap': 'round' } ); break;
				case 'pfeil': n = neuesElement( 'line', { x1: a[ 0 ], y1: a[ 1 ], x2: a[ 0 ] + 1, y2: a[ 1 ], stroke: '#2B2B2B', 'stroke-width': breite * 1.5, 'marker-end': pfeilspitze() } ); break;
				case 'text': {
					n = neuesElement( 'text', { x: a[ 0 ], y: a[ 1 ], 'font-family': 'Cambria, Georgia, serif', 'font-size': Math.round( vb.hoehe / 14 ), fill: '#2B2B2B' } );
					n.textContent = _( 'Text' );
					lebend.append( n );
					werkzeugZurueck();
					waehlen( n.getAttribute( 'data-pa' ) );
					alles();
					return;
				}
			}
			lebend.append( n );
			const bewegen = ( mv ) => {
				let b = zeigerPunkt( mv );
				if ( mv.shiftKey && ( werkzeug === 'rechteck' || werkzeug === 'ellipse' ) ) {
					const s = Math.max( Math.abs( b[ 0 ] - a[ 0 ] ), Math.abs( b[ 1 ] - a[ 1 ] ) );
					b = [ a[ 0 ] + Math.sign( b[ 0 ] - a[ 0 ] || 1 ) * s, a[ 1 ] + Math.sign( b[ 1 ] - a[ 1 ] || 1 ) * s ];
				}
				if ( werkzeug === 'rechteck' ) {
					n.setAttribute( 'x', Math.min( a[ 0 ], b[ 0 ] ) );
					n.setAttribute( 'y', Math.min( a[ 1 ], b[ 1 ] ) );
					n.setAttribute( 'width', Math.abs( b[ 0 ] - a[ 0 ] ) );
					n.setAttribute( 'height', Math.abs( b[ 1 ] - a[ 1 ] ) );
				} else if ( werkzeug === 'ellipse' ) {
					n.setAttribute( 'cx', ( a[ 0 ] + b[ 0 ] ) / 2 );
					n.setAttribute( 'cy', ( a[ 1 ] + b[ 1 ] ) / 2 );
					n.setAttribute( 'rx', Math.abs( b[ 0 ] - a[ 0 ] ) / 2 );
					n.setAttribute( 'ry', Math.abs( b[ 1 ] - a[ 1 ] ) / 2 );
				} else {
					if ( mv.shiftKey ) {
						const w = Math.round( Math.atan2( b[ 1 ] - a[ 1 ], b[ 0 ] - a[ 0 ] ) / ( Math.PI / 4 ) ) * Math.PI / 4;
						const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
						b = [ a[ 0 ] + l * Math.cos( w ), a[ 1 ] + l * Math.sin( w ) ];
					}
					n.setAttribute( 'x2', b[ 0 ] );
					n.setAttribute( 'y2', b[ 1 ] );
				}
			};
			const los = () => {
				window.removeEventListener( 'pointermove', bewegen );
				window.removeEventListener( 'pointerup', los );
				werkzeugZurueck();
				waehlen( n.getAttribute( 'data-pa' ) );
				alles();
			};
			window.addEventListener( 'pointermove', bewegen );
			window.addEventListener( 'pointerup', los );
		}
		function werkzeugZurueck() {
			werkzeug = 'auswahl';
			for ( const k of Object.keys( werkzeugKnoepfe ) ) {
				werkzeugKnoepfe[ k ].setAttribute( 'aria-pressed', String( k === 'auswahl' ) );
			}
			buehne.dataset.werkzeug = 'auswahl';
		}

		/* ---------- Eigenschaften ---------- */
		function abschnitt( titel, ...inhalt ) {
			return el( 'section', { class: 'ph-sva-abschnitt' }, el( 'h4', { text: titel } ), ...inhalt );
		}
		function zeileFeld( beschriftung, ...felder ) {
			return el( 'label', { class: 'ph-sva-zeile' }, el( 'span', { text: beschriftung } ), el( 'span', { class: 'ph-sva-felder' }, ...felder ) );
		}
		function auswahlFeld( werte, aktuell, wenn ) {
			const s = el( 'select', {} );
			for ( const [ w, t ] of werte ) {
				s.append( el( 'option', { value: w, selected: String( w ) === String( aktuell ) }, t ) );
			}
			s.addEventListener( 'change', () => wenn( s.value ) );
			return s;
		}
		function farbFeld( wert, wenn ) {
			const f2 = K.farbeLesen( wert );
			const i = el( 'input', { type: 'color', value: f2 ? K.farbeHex( f2 ) : '#000000' } );
			i.addEventListener( 'input', () => wenn( i.value, true ) );
			i.addEventListener( 'change', () => wenn( i.value, false ) );
			return i;
		}
		function haken( text, an, wenn ) {
			const i = el( 'input', { type: 'checkbox' } );
			i.checked = !! an;
			i.addEventListener( 'change', () => wenn( i.checked ) );
			return el( 'label', { class: 'ph-sva-haken' }, i, el( 'span', { text } ) );
		}
		function aendern( fn ) {
			merken();
			fn();
			alles();
		}

		function eigenBauen() {
			eigen.replaceChildren();
			if ( ! projekt ) {
				eigen.append( el( 'p', { class: 'ph-sva-klein', text: _( 'Noch keine Grafik geöffnet.' ) } ) );
				return;
			}
			if ( ! auswahl ) {
				eigen.append( dokumentAbschnitt() );
				return;
			}
			const e = szene.el( auswahl );
			if ( ! e ) {
				auswahl = null;
				eigenBauen();
				return;
			}
			const pa = auswahl;
			const kopf = el( 'div', { class: 'ph-sva-kopf' },
				el( 'strong', { text: elementName( e ) } ),
				el( 'span', { class: 'ph-sva-knopfreihe' },
					e.parentNode !== lebend && e.parentNode.getAttribute ? knopf( '↑', () => waehlen( e.parentNode.getAttribute( 'data-pa' ) ), { title: _( 'Übergeordnetes Element wählen' ), 'aria-label': _( 'Übergeordnetes Element wählen' ) } ) : null,
					knopf( '✕', () => waehlen( null ), { title: _( 'Auswahl aufheben' ), 'aria-label': _( 'Auswahl aufheben' ) } )
				)
			);
			eigen.append( kopf );
			if ( schluesselAuswahl.length ) {
				eigen.append( schluesselAbschnitt() );
			}
			eigen.append( animatorAbschnitt( pa, e ) );
			if ( ! e.closest( 'defs' ) && ! [ 'stop', 'tspan' ].includes( e.localName ) ) {
				eigen.append( ankerAbschnitt( pa, e ) );
				eigen.append( stroboAbschnitt( pa ) );
			}
			eigen.append( grafikAbschnitt( pa, e ) );
		}

		function dokumentAbschnitt() {
			const p = projekt;
			const vb = K.viewBox( lebend );
			const s = p.schleife;
			return el( 'div', {},
				abschnitt( _( 'Animation' ),
					zeileFeld( _( 'Dauer (s)' ), zahlFeld( p.dauer / 1000, 0.1, ( v ) => aendern( () => dauerSetzen( v * 1000 ) ), { min: '0.1' } ) ),
					zeileFeld( _( 'Wiederholungen' ), auswahlFeld( [ [ 0, _( 'endlos' ) ], [ 1, '1' ], [ 2, '2' ], [ 3, '3' ], [ 5, '5' ], [ 10, '10' ] ], s.anzahl, ( v ) => aendern( () => {
						s.anzahl = parseInt( v, 10 );
					} ) ) ),
					zeileFeld( _( 'Richtung' ), auswahlFeld( [ [ 'normal', _( 'vorwärts' ) ], [ 'reverse', _( 'rückwärts' ) ], [ 'alternate', _( 'abwechselnd' ) ], [ 'alternate-reverse', _( 'abwechselnd, rückwärts beginnend' ) ] ], s.richtung, ( v ) => aendern( () => {
						s.richtung = v;
					} ) ) ),
					zeileFeld( _( 'Am Ende' ), auswahlFeld( [ [ 'forwards', _( 'letztes Bild stehen lassen' ) ], [ 'none', _( 'zum Anfang zurück' ) ] ], s.fuellung, ( v ) => aendern( () => {
						s.fuellung = v;
					} ) ) ),
					zeileFeld( _( 'Tempo (%)' ), zahlFeld( p.tempo, 5, ( v ) => aendern( () => {
						p.tempo = Math.max( 1, Math.min( 1000, v ) );
					} ), { min: '1', max: '1000' } ) ),
					zeileFeld( _( 'Start' ), auswahlFeld( [ [ 'laden', _( 'sofort' ) ], [ 'klick', _( 'bei Klick' ) ], [ 'hover', _( 'beim Darüberfahren' ) ], [ 'sichtbar', _( 'beim Sichtbarwerden' ) ] ], p.start, ( v ) => aendern( () => {
						p.start = v;
					} ) ) ),
					p.start === 'hover' ? haken( _( 'beim Verlassen anhalten' ), p.hoverZurueck, ( v ) => aendern( () => {
						p.hoverZurueck = v;
					} ) ) : null,
					p.start === 'sichtbar' ? el( 'p', { class: 'ph-sva-klein', text: _( 'Start beim Sichtbarwerden braucht ein kleines Skript im SVG; es wirkt nur, wenn das SVG direkt in die Seite eingebettet wird, nicht als Bild (<img>).' ) } ) : null
				),
				abschnitt( _( 'Zeichenfläche' ),
					zeileFeld( _( 'Größe' ), zahlFeld( vb.breite, 1, ( v ) => aendern( () => flaecheSetzen( v, vb.hoehe ) ), { min: '1' } ), el( 'span', { text: '×' } ), zahlFeld( vb.hoehe, 1, ( v ) => aendern( () => flaecheSetzen( vb.breite, v ) ), { min: '1' } ) ),
					zeileFeld( _( 'Hintergrund' ), farbFeld( p.hintergrund || '#ffffff', ( v, live ) => {
						if ( live ) {
							return;
						}
						aendern( () => {
							p.hintergrund = v;
						} );
					} ), knopf( _( 'keiner' ), () => aendern( () => {
						p.hintergrund = '';
					} ) ) )
				),
				el( 'p', { class: 'ph-sva-klein', text: _( 'Tipp: Element anklicken (Doppelklick wählt in Gruppen hinein), dann einen Animator hinzufügen. Verschieben auf der Bühne setzt bei vorhandener Positionsspur ein Schlüsselbild an der Abspielposition.' ) } )
			);
		}
		function dauerSetzen( neu ) {
			neu = Math.max( 100, Math.round( neu ) );
			projekt.dauer = neu;
			for ( const pa of Object.keys( projekt.elemente ) ) {
				for ( const sp of Object.values( projekt.elemente[ pa ].spuren || {} ) ) {
					for ( const s of sp ) {
						s.t = Math.min( s.t, neu );
					}
				}
			}
			zeit = Math.min( zeit, neu );
		}
		function flaecheSetzen( b, h ) {
			const vb = K.viewBox( lebend );
			lebend.setAttribute( 'viewBox', [ vb.x, vb.y, Math.max( 1, b ), Math.max( 1, h ) ].join( ' ' ) );
			zoomSetzen( zoom );
		}

		function animatorAbschnitt( pa, e ) {
			const pe = projekt.elemente[ pa ] || { spuren: {} };
			const moeglich = K.eigenschaftenFuer( e ).filter( ( k ) => ! pe.spuren[ k ] );
			const wahl = el( 'select', { 'aria-label': _( 'Animator hinzufügen' ) } );
			wahl.append( el( 'option', { value: '' }, _( '+ Animator hinzufügen …' ) ) );
			const gruppen = {};
			for ( const k of moeglich ) {
				( gruppen[ E[ k ].gruppe ] = gruppen[ E[ k ].gruppe ] || [] ).push( k );
			}
			for ( const g of Object.keys( gruppen ) ) {
				const og = el( 'optgroup', { label: _( g ) } );
				for ( const k of gruppen[ g ] ) {
					og.append( el( 'option', { value: k }, _( E[ k ].name ) ) );
				}
				wahl.append( og );
			}
			wahl.addEventListener( 'change', () => {
				const k = wahl.value;
				if ( k ) {
					spurHinzufuegen( pa, k );
				}
			} );
			const liste = el( 'div', { class: 'ph-sva-spuren' } );
			const zust = szene.zustand( zeit ).get( pa ) || {};
			for ( const eig of Object.keys( pe.spuren ) ) {
				liste.append( spurZeile( pa, e, eig, zust[ eig ] ) );
			}
			return abschnitt( _( 'Animatoren' ), liste, wahl,
				Object.keys( pe.spuren ).length ? el( 'p', { class: 'ph-sva-klein', text: _( 'Ein geänderter Wert setzt ein Schlüsselbild an der Abspielposition.' ) } ) : null );
		}

		function spurHinzufuegen( pa, eig ) {
			merken();
			const e = eintrag( pa );
			let w = K.aktuellerWert( szene, pa, eig );
			if ( eig === 'form' && ! w ) {
				melden( _( 'Dieser Pfad hat keine Form.' ), 'fehler' );
				return;
			}
			if ( eig === 'bahn' ) {
				e.bahn = e.bahn || { pfad: null, ausrichten: false, versatz: 0 };
				const ende = Math.min( projekt.dauer, zeit + Math.min( 2000, projekt.dauer ) );
				e.spuren.bahn = [ { t: Math.round( zeit ), w: 0, e: 'linear' }, { t: Math.round( ende ), w: 100, e: 'linear' } ];
			} else {
				e.spuren[ eig ] = [ { t: Math.round( zeit ), w, e: 'linear' } ];
			}
			szene.grundVon( pa );
			alles();
			if ( eig === 'bahn' ) {
				melden( _( 'Jetzt unter „Bewegung entlang Pfad“ den Pfad wählen, dem das Element folgen soll.' ) );
			}
		}
		function spurEntfernen( pa, eig ) {
			aendern( () => {
				const e = projekt.elemente[ pa ];
				delete e.spuren[ eig ];
				if ( eig === 'bahn' ) {
					delete e.bahn;
				}
				szene.zuruecksetzen( pa );
				schluesselAuswahl = schluesselAuswahl.filter( ( s ) => ! ( s.pa === pa && s.eig === eig ) );
				if ( ! Object.keys( e.spuren ).length && ! ( e.strobo && e.strobo.aktiv ) && ! e.anker ) {
					delete projekt.elemente[ pa ];
				}
			} );
		}

		function wertFelder( eig, wert, wenn ) {
			const d = E[ eig ];
			const attr = {};
			if ( d.min != null ) {
				attr.min = String( d.min );
			}
			if ( d.max != null ) {
				attr.max = String( d.max );
			}
			switch ( d.typ ) {
				case 'zahl': return [ zahlFeld( wert, d.schritt, ( v ) => wenn( v ), attr ), d.einheit ? el( 'span', { class: 'ph-sva-einheit', text: d.einheit } ) : null ];
				case 'paar': {
					const w = wert || [ 0, 0 ];
					const namen = eig === 'zeichnen' ? [ _( 'von' ), _( 'bis' ) ] : eig === 'groesse' ? [ _( 'B' ), _( 'H' ) ] : [ 'x', 'y' ];
					return [
						el( 'span', { class: 'ph-sva-mini', text: namen[ 0 ] } ), zahlFeld( w[ 0 ], d.schritt, ( v ) => wenn( [ v, w[ 1 ] ] ), attr ),
						el( 'span', { class: 'ph-sva-mini', text: namen[ 1 ] } ), zahlFeld( w[ 1 ], d.schritt, ( v ) => wenn( [ w[ 0 ], v ] ), attr ),
					];
				}
				case 'farbe': {
					const verlaeufe = Array.from( lebend.querySelectorAll( 'linearGradient[id], radialGradient[id]' ) ).filter( ( g ) => ! g.closest( '[data-pa-hilfen]' ) );
					const istV = K.istVerweis( wert );
					const felder = [];
					if ( ! istV && typeof wert === 'string' ) {
						felder.push( farbFeld( wert, ( v, live ) => {
							if ( ! live ) {
								wenn( v );
							}
						} ) );
					}
					if ( verlaeufe.length && eig !== 'stoppFarbe' && eig !== 'schattenFarbe' ) {
						const s = auswahlFeld( [ [ '', _( 'Farbe' ) ] ].concat( verlaeufe.map( ( g ) => [ 'url(#' + g.id + ')', _( 'Verlauf' ) + ' ' + g.id ] ) ), istV ? 'url(#' + K.verweisId( wert ) + ')' : '', ( v ) => wenn( v || ( typeof wert === 'string' && ! istV ? wert : '#000000' ) ) );
						felder.push( s );
					}
					if ( typeof wert === 'object' && wert ) {
						felder.push( el( 'span', { class: 'ph-sva-klein', text: _( 'Übergang zwischen Verläufen' ) } ) );
					}
					return felder;
				}
				case 'muster': {
					const i = el( 'input', { type: 'text', value: wert || '', size: '8', placeholder: '10 5' } );
					i.addEventListener( 'change', () => wenn( i.value.trim() || 'none' ) );
					return [ i ];
				}
				case 'diskret': return [ auswahlFeld( d.werte.map( ( v ) => [ v, v ] ), wert, ( v ) => wenn( v ) ) ];
				case 'form': return [ el( 'span', { class: 'ph-sva-klein', text: _( 'Form am Schlüsselbild:' ) } ), knopf( _( 'Pfad bearbeiten …' ), () => formDialog( wert, wenn ) ) ];
			}
			return [];
		}

		function spurZeile( pa, e, eig, wert ) {
			const d = E[ eig ];
			const pe = projekt.elemente[ pa ];
			const zeile = el( 'div', { class: 'ph-sva-spur' } );
			const hatHier = pe.spuren[ eig ].some( ( s ) => Math.abs( s.t - zeit ) < 0.5 );
			zeile.append( el( 'div', { class: 'ph-sva-spurkopf' },
				knopf( hatHier ? '◆' : '◇', () => aendern( () => {
					if ( hatHier ) {
						pe.spuren[ eig ] = pe.spuren[ eig ].filter( ( s ) => Math.abs( s.t - zeit ) >= 0.5 );
						if ( ! pe.spuren[ eig ].length ) {
							delete pe.spuren[ eig ];
							szene.zuruecksetzen( pa );
						}
					} else {
						spurWertSetzen( pa, eig, K.wertBei( eig, pe.spuren[ eig ], zeit, szene.kontext() ) );
					}
				} ), { class: 'ph-sva-raute' + ( hatHier ? ' an' : '' ), title: hatHier ? _( 'Schlüsselbild an dieser Stelle entfernen' ) : _( 'Schlüsselbild an der Abspielposition setzen' ) } ),
				el( 'span', { class: 'ph-sva-spurname', text: _( d.name ) } ),
				knopf( '✕', () => spurEntfernen( pa, eig ), { class: 'ph-sva-weg', title: _( 'Animator entfernen' ), 'aria-label': _( 'Animator entfernen' ) } )
			) );
			let w = wert;
			if ( w && typeof w === 'object' && w.mischVerlauf ) {
				w = null;
			}
			const felder = wertFelder( eig, w === undefined ? K.wertBei( eig, pe.spuren[ eig ], zeit ) : w, ( v ) => aendern( () => spurWertSetzen( pa, eig, v ) ) );
			zeile.append( el( 'div', { class: 'ph-sva-felder' }, ...felder ) );
			if ( eig === 'bahn' ) {
				const kandidaten = Array.from( lebend.querySelectorAll( 'path[data-pa], line[data-pa], polyline[data-pa], polygon[data-pa], circle[data-pa], ellipse[data-pa], rect[data-pa]' ) ).filter( ( x ) => x !== e && ! e.contains( x ) && ! x.closest( '[data-pa-hilfen]' ) );
				zeile.append(
					zeileFeld( _( 'Pfad' ), auswahlFeld( [ [ '', _( '– wählen –' ) ] ].concat( kandidaten.map( ( x ) => [ x.getAttribute( 'data-pa' ), elementName( x ) ] ) ), pe.bahn && pe.bahn.pfad != null ? pe.bahn.pfad : '', ( v ) => aendern( () => {
						pe.bahn.pfad = v || null;
						szene.grundNeu( pa );
					} ) ) ),
					haken( _( 'in Bewegungsrichtung drehen' ), pe.bahn && pe.bahn.ausrichten, ( v ) => aendern( () => {
						pe.bahn.ausrichten = v;
					} ) ),
					pe.bahn && pe.bahn.ausrichten ? zeileFeld( _( 'Zusatzwinkel (°)' ), zahlFeld( pe.bahn.versatz || 0, 1, ( v ) => aendern( () => {
						pe.bahn.versatz = v;
					} ) ) ) : null
				);
			}
			if ( eig === 'linienende' ) {
				zeile.append( knopf( e.getAttribute( 'marker-end' ) ? _( 'Pfeilspitze entfernen' ) : _( 'Pfeilspitze anfügen' ), () => aendern( () => {
					szene.zuruecksetzen( pa );
					if ( e.getAttribute( 'marker-end' ) ) {
						e.removeAttribute( 'marker-end' );
					} else {
						e.setAttribute( 'marker-end', pfeilspitze() );
					}
				} ) ) );
			}
			return zeile;
		}

		function formDialog( wert, wenn ) {
			const ta = el( 'textarea', { rows: '8', spellcheck: 'false' } );
			ta.value = wert || '';
			const vorschau = svgEl( 'svg', { class: 'ph-sva-formvorschau' } );
			const zeigen = () => {
				vorschau.replaceChildren();
				try {
					const g = P.grenzen( ta.value );
					const r = Math.max( g.breite, g.hoehe ) * 0.1 + 1;
					vorschau.setAttribute( 'viewBox', [ g.x - r, g.y - r, g.breite + 2 * r, g.hoehe + 2 * r ].join( ' ' ) );
					vorschau.append( svgEl( 'path', { d: ta.value, fill: '#FDE4CC', stroke: '#9A4A0C', 'stroke-width': Math.max( g.breite, g.hoehe ) / 150, 'vector-effect': 'non-scaling-stroke' } ) );
				} catch ( e ) { /* ungültig */ }
			};
			ta.addEventListener( 'input', zeigen );
			const formen = Array.from( lebend.querySelectorAll( 'path[data-pa], rect[data-pa], circle[data-pa], ellipse[data-pa], polygon[data-pa], polyline[data-pa], line[data-pa]' ) ).filter( ( x ) => ! x.closest( '[data-pa-hilfen]' ) && x.getAttribute( 'data-pa' ) !== auswahl );
			dialogZeigen( _( 'Form am Schlüsselbild' ), [
				el( 'p', { class: 'ph-sva-klein', text: _( 'Pfaddaten (d) eingeben oder die Form eines anderen Elements übernehmen. Beim Morphen gleicht das Werkzeug die Punktzahl automatisch an.' ) } ),
				zeileFeld( _( 'Form übernehmen von' ), auswahlFeld( [ [ '', '–' ] ].concat( formen.map( ( x ) => [ x.getAttribute( 'data-pa' ), elementName( x ) ] ) ), '', ( v ) => {
					if ( ! v ) {
						return;
					}
					const x = szene.el( v );
					const d = K.pfadAlsD( x );
					const m = K.matrixZwischen( x, szene.el( auswahl ) );
					ta.value = P.ausKubisch( K.transformiereTeilpfade( P.zuKubisch( d ), m ), 3 );
					zeigen();
				} ) ),
				ta, vorschau,
			], [ [ _( 'Übernehmen' ), () => {
				wenn( ta.value.trim() );
				return true;
			} ] ] );
			zeigen();
		}

		function ankerAbschnitt( pa, e ) {
			const pe = projekt.elemente[ pa ];
			const a = ( pe && pe.anker ) || szene.ankerStandard( pa );
			const b = K.bbox( e );
			const setzen = ( x, y ) => aendern( () => {
				eintrag( pa ).anker = [ x, y ];
				szene.grundNeu( pa );
			} );
			const raster = el( 'div', { class: 'ph-sva-ankerraster', role: 'group', 'aria-label': _( 'Anker auf Kante oder Mitte setzen' ) } );
			for ( const fy of [ 0, 0.5, 1 ] ) {
				for ( const fx of [ 0, 0.5, 1 ] ) {
					raster.append( knopf( '', () => setzen( b.x + fx * b.width, b.y + fy * b.height ), { title: _( 'Anker hierher' ), 'aria-label': _( 'Anker' ) + ' ' + fx + '/' + fy } ) );
				}
			}
			return abschnitt( _( 'Anker (Dreh- und Skalierpunkt)' ),
				zeileFeld( 'x, y', zahlFeld( a[ 0 ], 1, ( v ) => setzen( v, a[ 1 ] ) ), zahlFeld( a[ 1 ], 1, ( v ) => setzen( a[ 0 ], v ) ) ),
				raster,
				el( 'p', { class: 'ph-sva-klein', text: _( 'Den Anker kannst du auch auf der Bühne ziehen: Alt-Taste halten und den Kreis ziehen.' ) } )
			);
		}

		function stroboAbschnitt( pa ) {
			const pe = projekt.elemente[ pa ];
			const s = ( pe && pe.strobo ) || { aktiv: false, abstand: 250, deckkraft: 0.35, modus: 'mitlaufend' };
			const setze = ( fn ) => aendern( () => {
				const e = eintrag( pa );
				e.strobo = Object.assign( {}, s, e.strobo || {} );
				fn( e.strobo );
			} );
			return abschnitt( _( 'Stroboskop (Zeitmarken)' ),
				haken( _( 'Abdrücke in gleichen Zeitabständen zeigen' ), s.aktiv, ( v ) => setze( ( x ) => {
					x.aktiv = v;
				} ) ),
				s.aktiv ? el( 'div', {},
					zeileFeld( _( 'Abstand (s)' ), zahlFeld( s.abstand / 1000, 0.05, ( v ) => setze( ( x ) => {
						x.abstand = Math.max( 20, v * 1000 );
					} ), { min: '0.02' } ) ),
					zeileFeld( _( 'Deckkraft' ), zahlFeld( s.deckkraft, 0.05, ( v ) => setze( ( x ) => {
						x.deckkraft = Math.max( 0, Math.min( 1, v ) );
					} ), { min: '0', max: '1' } ) ),
					zeileFeld( _( 'Anzeige' ), auswahlFeld( [ [ 'mitlaufend', _( 'entstehen nacheinander' ) ], [ 'fest', _( 'alle von Anfang an' ) ] ], s.modus, ( v ) => setze( ( x ) => {
						x.modus = v;
					} ) ) )
				) : null
			);
		}

		function grafikAbschnitt( pa, e ) {
			const teile = [];
			const attrSetzen = ( n, v ) => aendern( () => {
				szene.zuruecksetzen( pa );
				e.style.removeProperty( n );
				if ( v == null || v === '' ) {
					e.removeAttribute( n );
				} else {
					e.setAttribute( n, v );
				}
				szene.grundNeu( pa );
			} );
			const cs = getComputedStyle( e );
			if ( K.EIGENSCHAFTEN.fuellung.fuer.includes( e.localName ) && e.localName !== 'g' ) {
				teile.push( zeileFeld( _( 'Füllung' ), farbFeld( cs.fill, ( v, live ) => {
					if ( ! live ) {
						attrSetzen( 'fill', v );
					}
				} ), knopf( _( 'keine' ), () => attrSetzen( 'fill', 'none' ) ) ) );
				teile.push( zeileFeld( _( 'Kontur' ), farbFeld( cs.stroke, ( v, live ) => {
					if ( ! live ) {
						attrSetzen( 'stroke', v );
					}
				} ), knopf( _( 'keine' ), () => attrSetzen( 'stroke', 'none' ) ) ) );
				teile.push( zeileFeld( _( 'Konturbreite' ), zahlFeld( parseFloat( cs.strokeWidth ) || 0, 0.5, ( v ) => attrSetzen( 'stroke-width', String( Math.max( 0, v ) ) ), { min: '0' } ) ) );
			}
			if ( e.localName === 'text' && e.children.length === 0 ) {
				const i = el( 'input', { type: 'text', value: e.textContent } );
				i.addEventListener( 'change', () => aendern( () => {
					e.textContent = i.value;
				} ) );
				teile.push( zeileFeld( _( 'Text' ), i ) );
				teile.push( zeileFeld( _( 'Schriftgröße' ), zahlFeld( parseFloat( cs.fontSize ) || 16, 1, ( v ) => attrSetzen( 'font-size', String( v ) ) ) ) );
			}
			const knoepfe = [];
			if ( [ 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon' ].includes( e.localName ) ) {
				knoepfe.push( knopf( _( 'In Pfad umwandeln' ), () => inPfadUmwandeln( pa ), { title: _( 'Nötig zum Morphen' ) } ) );
			}
			if ( e !== lebend && ! e.closest( 'defs' ) ) {
				knoepfe.push( knopf( _( 'Nach vorn' ), () => aendern( () => {
					if ( e.nextElementSibling ) {
						e.nextElementSibling.after( e );
					}
				} ) ) );
				knoepfe.push( knopf( _( 'Nach hinten' ), () => aendern( () => {
					const v = e.previousElementSibling;
					if ( v && ! v.hasAttribute( 'data-pa-kopie' ) && v.localName !== 'defs' ) {
						v.before( e );
					}
				} ) ) );
				knoepfe.push( knopf( _( 'Duplizieren' ), () => duplizieren( pa ) ) );
				knoepfe.push( knopf( _( 'Löschen' ), () => loeschen( pa ), { class: 'ph-sva-gefahr' } ) );
			}
			if ( knoepfe.length ) {
				teile.push( el( 'div', { class: 'ph-sva-knopfreihe' }, knoepfe ) );
			}
			return teile.length ? abschnitt( _( 'Grafik (ohne Animation)' ), ...teile ) : el( 'span' );
		}

		function inPfadUmwandeln( pa ) {
			aendern( () => {
				const e = szene.el( pa );
				szene.zuruecksetzen( pa );
				const d = K.pfadAlsD( e );
				const n = svgEl( 'path', { d } );
				for ( const a of Array.from( e.attributes ) ) {
					if ( ! [ 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points' ].includes( a.name ) ) {
						n.setAttribute( a.name, a.value );
					}
				}
				e.replaceWith( n );
				const pe = projekt.elemente[ pa ];
				if ( pe ) {
					for ( const k of [ 'groesse', 'eckenradius', 'linienende' ] ) {
						delete pe.spuren[ k ];
					}
				}
				szene.grundNeu( pa );
			} );
		}
		function duplizieren( pa ) {
			aendern( () => {
				const e = szene.el( pa );
				szene.zuruecksetzen( pa );
				const k = e.cloneNode( true );
				for ( const x of [ k ].concat( Array.from( k.querySelectorAll( '[data-pa]' ) ) ) ) {
					x.setAttribute( 'data-pa', String( naechstePa++ ) );
					if ( x.id ) {
						x.id = x.id + '-kopie';
					}
				}
				e.after( k );
				auswahl = k.getAttribute( 'data-pa' );
				szene.grundNeu();
			} );
		}
		function loeschen( pa ) {
			aendern( () => {
				const e = szene.el( pa );
				szene.zuruecksetzen( pa );
				for ( const x of [ e ].concat( Array.from( e.querySelectorAll( '[data-pa]' ) ) ) ) {
					delete projekt.elemente[ x.getAttribute( 'data-pa' ) ];
				}
				for ( const k of Array.from( lebend.querySelectorAll( '[data-pa-kopie="' + pa + '"]' ) ) ) {
					k.remove();
				}
				e.remove();
				auswahl = null;
				schluesselAuswahl = [];
				szene.grundNeu();
			} );
		}

		/* ---------- Schlüsselbild-Eigenschaften: Zeit, Übergang ---------- */
		function gewaehlteSchluessel() {
			const r = [];
			for ( const s of schluesselAuswahl ) {
				const sp = projekt.elemente[ s.pa ] && projekt.elemente[ s.pa ].spuren[ s.eig ];
				const k = sp && sp.find( ( x ) => x.t === s.t );
				if ( k ) {
					r.push( { ...s, k, spur: sp } );
				}
			}
			return r;
		}
		function schluesselAbschnitt() {
			const g = gewaehlteSchluessel();
			if ( ! g.length ) {
				return el( 'span' );
			}
			const erster = g[ 0 ];
			const alle = ( fn ) => aendern( () => {
				for ( const x of g ) {
					fn( x.k, x );
				}
			} );
			const uebergang = uebergangsEditor( erster.k.e, ( e ) => alle( ( k ) => {
				k.e = e;
			} ) );
			const teile = [
				zeileFeld( _( 'Zeit (s)' ), zahlFeld( erster.k.t / 1000, 0.01, ( v ) => aendern( () => {
					const t = Math.max( 0, Math.min( projekt.dauer, Math.round( v * 1000 ) ) );
					const d = t - erster.k.t;
					for ( const x of g ) {
						x.k.t = Math.max( 0, Math.min( projekt.dauer, x.k.t + d ) );
						K.spurSortieren( x.spur );
					}
					schluesselAuswahl = g.map( ( x ) => ( { pa: x.pa, eig: x.eig, t: x.k.t } ) );
				} ) ) ),
				el( 'p', { class: 'ph-sva-klein', text: g.length > 1 ? f( '{0} Schlüsselbilder gewählt.', g.length ) : _( 'Übergang zum nächsten Schlüsselbild:' ) } ),
				uebergang,
			];
			if ( erster.eig === 'position' ) {
				teile.push( zeileFeld( _( 'Senkrecht (y) eigener Übergang' ), auswahlFeld( [ [ '', _( 'wie waagerecht' ) ] ].concat( uebergangsListe() ), erster.k.ey || '', ( v ) => alle( ( k, x ) => {
					if ( x.eig === 'position' ) {
						if ( v ) {
							k.ey = v;
						} else {
							delete k.ey;
						}
					}
				} ) ) ) );
				teile.push( el( 'p', { class: 'ph-sva-klein', text: _( 'Beispiel Wurf: waagerecht „gleichförmig“, senkrecht „abbremsen“ bis zum Scheitel, danach „beschleunigt“.' ) } ) );
			}
			teile.push( el( 'div', { class: 'ph-sva-knopfreihe' },
				knopf( _( 'Kopieren' ), () => kopieren() ),
				knopf( _( 'Einfügen' ), () => einfuegen(), { disabled: ! zwischenablage } ),
				knopf( _( 'Umkehren' ), () => umkehren(), { title: _( 'Reihenfolge der gewählten Schlüsselbilder zeitlich umkehren' ) } ),
				knopf( _( 'Löschen' ), () => schluesselLoeschen(), { class: 'ph-sva-gefahr' } )
			) );
			return abschnitt( _( 'Schlüsselbild' ), ...teile );
		}

		function uebergangsListe() {
			const r = [];
			for ( const [ gruppe, liste ] of K.UEBERGAENGE ) {
				for ( const n of liste ) {
					r.push( [ n, _( gruppe ) + ': ' + uebergangName( n ) ] );
				}
			}
			return r;
		}
		function uebergangName( n ) {
			const u = K.uebergangLesen( n );
			const namen = {
				linear: _( 'linear' ), ease: _( 'weich' ), 'ease-in': _( 'weich ein' ), 'ease-out': _( 'weich aus' ), 'ease-in-out': _( 'weich ein und aus' ), halten: _( 'halten (Sprung)' ),
				gleichfoermig: _( 'gleichförmig' ), beschleunigt: _( 'gleichmäßig beschleunigt (aus der Ruhe)' ), abbremsen: _( 'gleichmäßig abbremsen (bis zur Ruhe)' ), aufprall: _( 'Fall mit Aufprall' ),
				schwingung: f( 'Schwingung ({0} Perioden, Dämpfung {1})', u.p[ 0 ] == null ? 2 : u.p[ 0 ], u.p[ 1 ] == null ? 0 : u.p[ 1 ] ), pendel: f( 'hin und her ({0} Halbschwingungen)', u.p[ 0 ] || 1 ), stufen: f( 'Stufen ({0})', u.p[ 0 ] || 4 ),
				bezier: _( 'eigene Kurve' ),
			};
			if ( namen[ u.name ] ) {
				return namen[ u.name ];
			}
			return n.replace( /-in-out$/, ' ' + _( 'ein und aus' ) ).replace( /-in$/, ' ' + _( 'ein' ) ).replace( /-out$/, ' ' + _( 'aus' ) ).replace( /-ein-aus$/, ' ' + _( 'ein und aus' ) ).replace( /-ein$/, ' ' + _( 'ein' ) ).replace( /-aus$/, ' ' + _( 'aus' ) )
				.replace( /^sine/, _( 'Sinus' ) ).replace( /^quad/, _( 'quadratisch' ) ).replace( /^cubic/, _( 'kubisch' ) ).replace( /^quart/, _( 'quartisch' ) ).replace( /^quint/, _( 'quintisch' ) ).replace( /^expo/, _( 'exponentiell' ) ).replace( /^circ/, _( 'kreisförmig#Übergang' ) ).replace( /^back/, _( 'zurückholen' ) ).replace( /^elastisch/, _( 'elastisch' ) ).replace( /^federnd/, _( 'federnd' ) );
		}

		/* Übergangs-Editor: Auswahl + Kurvenbild mit ziehbaren Griffen (Bézier) + Parameter */
		function uebergangsEditor( wert, wenn ) {
			const u = K.uebergangLesen( wert );
			const liste = uebergangsListe();
			const bekannt = liste.some( ( x ) => x[ 0 ] === wert );
			const wahl = auswahlFeld( ( bekannt ? [] : [ [ wert, uebergangName( wert ) ] ] ).concat( liste ), wert, ( v ) => wenn( v ) );
			const breite = 200, hoehe = 140, rand = 24;
			const bild = svgEl( 'svg', { class: 'ph-sva-kurve', viewBox: '0 0 ' + breite + ' ' + hoehe, role: 'img', 'aria-label': _( 'Verlauf des Übergangs' ) } );
			const X = ( p ) => rand + p * ( breite - 2 * rand );
			const Y = ( q ) => hoehe - rand - q * ( hoehe - 2 * rand );
			bild.append( svgEl( 'rect', { x: X( 0 ), y: Y( 1 ), width: X( 1 ) - X( 0 ), height: Y( 0 ) - Y( 1 ), fill: '#fff', stroke: '#E5DED0' } ) );
			const fn = K.uebergangFunktion( wert );
			let d = '';
			for ( let i = 0; i <= 100; i++ ) {
				const p = i / 100;
				d += ( i ? 'L' : 'M' ) + X( p ).toFixed( 2 ) + ' ' + Y( fn( p ) ).toFixed( 2 );
			}
			bild.append( svgEl( 'path', { d, fill: 'none', stroke: '#9A4A0C', 'stroke-width': 2 } ) );
			const bz = K.uebergangBezier( wert );
			if ( bz ) {
				const punkte = bz.slice();
				const g1 = svgEl( 'line', { x1: X( 0 ), y1: Y( 0 ), x2: X( punkte[ 0 ] ), y2: Y( punkte[ 1 ] ), stroke: '#E8741E' } );
				const g2 = svgEl( 'line', { x1: X( 1 ), y1: Y( 1 ), x2: X( punkte[ 2 ] ), y2: Y( punkte[ 3 ] ), stroke: '#E8741E' } );
				const h1 = svgEl( 'circle', { cx: X( punkte[ 0 ] ), cy: Y( punkte[ 1 ] ), r: 6, fill: '#E8741E', class: 'ph-sva-griff', tabindex: '0' } );
				const h2 = svgEl( 'circle', { cx: X( punkte[ 2 ] ), cy: Y( punkte[ 3 ] ), r: 6, fill: '#E8741E', class: 'ph-sva-griff', tabindex: '0' } );
				bild.append( g1, g2, h1, h2 );
				const ziehen = ( h, i ) => ( ev ) => {
					ev.preventDefault();
					h.setPointerCapture( ev.pointerId );
					const bewegen = ( mv ) => {
						const r = bild.getBoundingClientRect();
						const sx = breite / r.width, sy = hoehe / r.height;
						const px = Math.max( 0, Math.min( 1, ( ( mv.clientX - r.left ) * sx - rand ) / ( breite - 2 * rand ) ) );
						const py = Math.max( -1, Math.min( 2, ( hoehe - rand - ( mv.clientY - r.top ) * sy ) / ( hoehe - 2 * rand ) ) );
						punkte[ i ] = px;
						punkte[ i + 1 ] = py;
						h.setAttribute( 'cx', X( px ) );
						h.setAttribute( 'cy', Y( py ) );
						( i === 0 ? g1 : g2 ).setAttribute( 'x2', X( px ) );
						( i === 0 ? g1 : g2 ).setAttribute( 'y2', Y( py ) );
					};
					const los = () => {
						h.removeEventListener( 'pointermove', bewegen );
						h.removeEventListener( 'pointerup', los );
						wenn( 'bezier(' + punkte.map( ( z ) => runden( z, 3 ) ).join( ',' ) + ')' );
					};
					h.addEventListener( 'pointermove', bewegen );
					h.addEventListener( 'pointerup', los );
				};
				h1.addEventListener( 'pointerdown', ziehen( h1, 0 ) );
				h2.addEventListener( 'pointerdown', ziehen( h2, 2 ) );
			}
			const param = [];
			if ( u.name === 'schwingung' ) {
				param.push( zeileFeld( _( 'Perioden' ), zahlFeld( u.p[ 0 ] == null ? 2 : u.p[ 0 ], 0.5, ( v ) => wenn( 'schwingung(' + v + ',' + ( u.p[ 1 ] || 0 ) + ')' ), { min: '0.5' } ) ) );
				param.push( zeileFeld( _( 'Dämpfung' ), zahlFeld( u.p[ 1 ] || 0, 0.1, ( v ) => wenn( 'schwingung(' + ( u.p[ 0 ] == null ? 2 : u.p[ 0 ] ) + ',' + Math.max( 0, v ) + ')' ), { min: '0' } ) ) );
				param.push( el( 'p', { class: 'ph-sva-klein', text: _( 'Der erste Wert ist die Anfangsauslenkung, der zweite die Ruhelage. Die Schwingung klingt bis zum nächsten Schlüsselbild ab.' ) } ) );
			}
			if ( u.name === 'pendel' ) {
				param.push( zeileFeld( _( 'Halbschwingungen' ), zahlFeld( u.p[ 0 ] || 1, 2, ( v ) => wenn( 'pendel(' + ( 2 * Math.max( 0, Math.round( ( v - 1 ) / 2 ) ) + 1 ) + ')' ), { min: '1' } ) ) );
			}
			if ( u.name === 'stufen' ) {
				param.push( zeileFeld( _( 'Stufen' ), zahlFeld( u.p[ 0 ] || 4, 1, ( v ) => wenn( 'stufen(' + Math.max( 1, Math.round( v ) ) + ')' ), { min: '1' } ) ) );
			}
			return el( 'div', { class: 'ph-sva-uebergang' }, wahl, bild, ...param,
				bz ? el( 'p', { class: 'ph-sva-klein', text: _( 'Griffe ziehen für eine eigene Kurve.' ) } ) : null );
		}

		function kopieren() {
			const g = gewaehlteSchluessel();
			if ( ! g.length ) {
				return;
			}
			const t0 = Math.min( ...g.map( ( x ) => x.k.t ) );
			zwischenablage = g.map( ( x ) => ( { eig: x.eig, dt: x.k.t - t0, w: JSON.parse( JSON.stringify( x.k.w ) ), e: x.k.e, ey: x.k.ey } ) );
			melden( f( '{0} Schlüsselbilder kopiert.', g.length ) );
			eigenBauen();
		}
		function einfuegen() {
			if ( ! zwischenablage || ! auswahl ) {
				return;
			}
			const e = szene.el( auswahl );
			const erlaubt = K.eigenschaftenFuer( e );
			aendern( () => {
				schluesselAuswahl = [];
				for ( const z of zwischenablage ) {
					if ( ! erlaubt.includes( z.eig ) ) {
						continue;
					}
					const t = Math.min( projekt.dauer, Math.round( zeit + z.dt ) );
					spurWertSetzen( auswahl, z.eig, JSON.parse( JSON.stringify( z.w ) ), t );
					const k = projekt.elemente[ auswahl ].spuren[ z.eig ].find( ( x ) => x.t === t );
					k.e = z.e;
					if ( z.ey ) {
						k.ey = z.ey;
					}
					schluesselAuswahl.push( { pa: auswahl, eig: z.eig, t } );
				}
			} );
		}
		function umkehren() {
			const g = gewaehlteSchluessel();
			if ( g.length < 2 ) {
				return;
			}
			aendern( () => {
				const nach = {};
				for ( const x of g ) {
					( nach[ x.pa + '|' + x.eig ] = nach[ x.pa + '|' + x.eig ] || [] ).push( x );
				}
				for ( const gruppe of Object.values( nach ) ) {
					const werte = gruppe.map( ( x ) => x.k.w );
					werte.reverse();
					gruppe.forEach( ( x, i ) => {
						x.k.w = werte[ i ];
					} );
				}
			} );
		}
		function schluesselLoeschen() {
			const g = gewaehlteSchluessel();
			if ( ! g.length ) {
				return;
			}
			aendern( () => {
				for ( const x of g ) {
					const pe = projekt.elemente[ x.pa ];
					pe.spuren[ x.eig ] = pe.spuren[ x.eig ].filter( ( k ) => k !== x.k );
					if ( ! pe.spuren[ x.eig ].length ) {
						delete pe.spuren[ x.eig ];
						szene.zuruecksetzen( x.pa );
					}
				}
				schluesselAuswahl = [];
			} );
		}

		/* ---------- Zeitleiste ---------- */
		const zlSteuer = el( 'div', { class: 'ph-sva-zlsteuer' } );
		const zlInhalt = el( 'div', { class: 'ph-sva-zlinhalt' } );
		const zeitFeld = el( 'span', { class: 'ph-sva-zeit', 'aria-live': 'off' } );
		const spielKnopf = knopf( '▶', () => ( spielt ? anhalten() : abspielen() ), { class: 'ph-sva-spielen', 'aria-label': _( 'Abspielen' ), title: _( 'Abspielen/Anhalten (Leertaste)' ) } );
		zeitleiste.append( zlSteuer, zlInhalt );
		const SPALTE = 190; /* Breite der Namensspalte */

		function zlBreite() {
			return Math.max( 300, ( zlInhalt.clientWidth || 800 ) - SPALTE - 16 ) * zlZoom;
		}
		function zeitZuX( t ) {
			return t / projekt.dauer * zlBreite();
		}
		function xZuZeit( x ) {
			return Math.max( 0, Math.min( projekt.dauer, x / zlBreite() * projekt.dauer ) );
		}
		function zeitAnzeigen() {
			if ( ! projekt ) {
				return;
			}
			zeitFeld.textContent = zeitText( zeit ) + ' / ' + zeitText( projekt.dauer );
			const kopf = zlInhalt.querySelectorAll( '.ph-sva-kopflinie' );
			for ( const k of kopf ) {
				k.style.left = zeitZuX( zeit ) + 'px';
			}
		}

		function zeitleisteBauen() {
			zlSteuer.replaceChildren();
			zlInhalt.replaceChildren();
			if ( ! projekt ) {
				return;
			}
			zlSteuer.append(
				knopf( '⏮', () => {
					anhalten();
					zeitSetzen( 0 );
				}, { title: _( 'Zum Anfang' ), 'aria-label': _( 'Zum Anfang' ) } ),
				spielKnopf, zeitFeld,
				el( 'label', { class: 'ph-sva-haken' }, el( 'span', { text: _( 'Dauer (s)' ) } ), zahlFeld( projekt.dauer / 1000, 0.1, ( v ) => aendern( () => dauerSetzen( v * 1000 ) ), { min: '0.1', class: 'ph-sva-kurz' } ) ),
				haken( _( 'Auto-Schlüsselbild' ), autoSchluessel, ( v ) => {
					autoSchluessel = v;
				} ),
				haken( _( 'Einrasten' ), einrasten, ( v ) => {
					einrasten = v;
				} ),
				el( 'span', { class: 'ph-sva-fuell' } ),
				knopf( '−', () => {
					zlZoom = Math.max( 0.5, zlZoom / 1.5 );
					zeitleisteBauen();
				}, { title: _( 'Zeitleiste verkleinern' ), 'aria-label': _( 'Zeitleiste verkleinern' ) } ),
				knopf( '+', () => {
					zlZoom = Math.min( 20, zlZoom * 1.5 );
					zeitleisteBauen();
				}, { title: _( 'Zeitleiste vergrößern' ), 'aria-label': _( 'Zeitleiste vergrößern' ) } )
			);
			const B = zlBreite();
			const tabelle = el( 'div', { class: 'ph-sva-zltabelle', style: '--spalte:' + SPALTE + 'px;--breite:' + B + 'px' } );
			/* Lineal */
			const lineal = el( 'div', { class: 'ph-sva-lineal' } );
			const schritt = [ 50, 100, 250, 500, 1000, 2000, 5000, 10000 ].find( ( s ) => zeitZuX( s ) >= 60 ) || 10000;
			for ( let t = 0; t <= projekt.dauer + 1e-6; t += schritt ) {
				lineal.append( el( 'span', { class: 'ph-sva-strich', style: 'left:' + zeitZuX( t ) + 'px' }, zeitText( t ) ) );
			}
			lineal.append( el( 'div', { class: 'ph-sva-kopflinie ph-sva-kopfgriff' } ) );
			lineal.addEventListener( 'pointerdown', ( ev ) => {
				anhalten();
				const r = lineal.getBoundingClientRect();
				const setzen = ( x ) => zeitSetzen( einrastenZeit( xZuZeit( x - r.left ) ) );
				setzen( ev.clientX );
				const bewegen = ( mv ) => setzen( mv.clientX );
				const los = () => {
					window.removeEventListener( 'pointermove', bewegen );
					window.removeEventListener( 'pointerup', los );
					eigenBauen();
				};
				window.addEventListener( 'pointermove', bewegen );
				window.addEventListener( 'pointerup', los );
			} );
			tabelle.append( el( 'div', { class: 'ph-sva-zlzeile ph-sva-zlkopf' }, el( 'div', { class: 'ph-sva-zlname', text: _( 'Element / Eigenschaft' ) } ), lineal ) );
			/* Elemente: animierte + gewähltes */
			const pas = Object.keys( projekt.elemente ).filter( ( pa ) => istAnimiert( pa ) );
			if ( auswahl && ! pas.includes( auswahl ) ) {
				pas.unshift( auswahl );
			}
			/* Dokumentreihenfolge */
			const ordnung = new Map( Array.from( lebend.querySelectorAll( '[data-pa]' ) ).map( ( x, i ) => [ x.getAttribute( 'data-pa' ), i ] ) );
			pas.sort( ( a, b ) => ( ordnung.get( a ) || 0 ) - ( ordnung.get( b ) || 0 ) );
			if ( ! pas.length ) {
				tabelle.append( el( 'p', { class: 'ph-sva-klein ph-sva-zlhinweis', text: _( 'Noch keine Animation. Element wählen und einen Animator hinzufügen.' ) } ) );
			}
			for ( const pa of pas ) {
				const e = szene.el( pa );
				if ( ! e ) {
					continue;
				}
				const pe = projekt.elemente[ pa ] || { spuren: {} };
				const offen = ! zugeklappt.has( 'zl' + pa );
				const kopfzeile = el( 'div', { class: 'ph-sva-zlzeile ph-sva-zlelement' + ( pa === auswahl ? ' gewaehlt' : '' ) },
					el( 'div', { class: 'ph-sva-zlname' },
						knopf( offen ? '▾' : '▸', () => {
							if ( offen ) {
								zugeklappt.add( 'zl' + pa );
							} else {
								zugeklappt.delete( 'zl' + pa );
							}
							zeitleisteBauen();
						}, { class: 'ph-sva-klapp', 'aria-label': offen ? _( 'Zuklappen' ) : _( 'Aufklappen' ) } ),
						el( 'span', { text: elementName( e ), onclick: () => waehlen( pa ) } )
					),
					spurBahn( pa, null, Object.keys( pe.spuren ) )
				);
				tabelle.append( kopfzeile );
				if ( offen ) {
					for ( const eig of Object.keys( pe.spuren ) ) {
						tabelle.append( el( 'div', { class: 'ph-sva-zlzeile ph-sva-zlspur' },
							el( 'div', { class: 'ph-sva-zlname', text: _( E[ eig ].name ), onclick: () => waehlen( pa ) } ),
							spurBahn( pa, eig, [ eig ] )
						) );
					}
				}
			}
			zlInhalt.append( tabelle );
			zeitAnzeigen();
		}

		function einrastenZeit( t, ausser ) {
			if ( ! einrasten ) {
				return Math.round( t );
			}
			const toleranz = xZuZeit( 6 );
			const kandidaten = [ 0, projekt.dauer, zeit ];
			for ( const pa of Object.keys( projekt.elemente ) ) {
				for ( const sp of Object.values( projekt.elemente[ pa ].spuren || {} ) ) {
					for ( const k of sp ) {
						if ( ! ausser || ! ausser.includes( k ) ) {
							kandidaten.push( k.t );
						}
					}
				}
			}
			for ( const k of kandidaten ) {
				if ( Math.abs( k - t ) <= toleranz ) {
					return k;
				}
			}
			return Math.round( t / 10 ) * 10;
		}

		/* Eine Bahn mit Rauten (Schlüsselbilder) und Übergangsbalken */
		function spurBahn( pa, eig, eigs ) {
			const bahn = el( 'div', { class: 'ph-sva-bahn' } );
			bahn.append( el( 'div', { class: 'ph-sva-kopflinie' } ) );
			const pe = projekt.elemente[ pa ] || { spuren: {} };
			const zeiten = new Map();
			for ( const g of eigs ) {
				const sp = pe.spuren[ g ] || [];
				sp.forEach( ( k, i ) => {
					if ( eig ) {
						if ( i < sp.length - 1 ) {
							const a = zeitZuX( k.t ), b = zeitZuX( sp[ i + 1 ].t );
							const bz = K.uebergangLesen( k.e ).name;
							bahn.append( el( 'div', { class: 'ph-sva-balken' + ( bz === 'halten' ? ' halten' : '' ), style: 'left:' + a + 'px;width:' + Math.max( 0, b - a ) + 'px', title: uebergangName( k.e ) } ) );
						}
					}
					const liste = zeiten.get( k.t ) || [];
					liste.push( { eig: g, k } );
					zeiten.set( k.t, liste );
				} );
			}
			for ( const [ t, liste ] of zeiten ) {
				const gewaehlt = liste.some( ( x ) => schluesselAuswahl.some( ( s ) => s.pa === pa && s.eig === x.eig && s.t === t ) );
				const r = el( 'button', {
					type: 'button',
					class: 'ph-sva-schluessel' + ( gewaehlt ? ' gewaehlt' : '' ) + ( eig ? '' : ' sammel' ),
					style: 'left:' + zeitZuX( t ) + 'px',
					title: zeitText( t ) + ( eig ? '' : ' · ' + liste.map( ( x ) => _( E[ x.eig ].name ) ).join( ', ' ) ),
					'aria-label': _( 'Schlüsselbild' ) + ' ' + zeitText( t ),
				} );
				r.addEventListener( 'pointerdown', ( ev ) => schluesselZiehen( ev, pa, liste, t ) );
				bahn.append( r );
			}
			bahn.addEventListener( 'dblclick', ( ev ) => {
				if ( ev.target !== bahn && ! ev.target.classList.contains( 'ph-sva-balken' ) ) {
					return;
				}
				const r = bahn.getBoundingClientRect();
				const t = einrastenZeit( xZuZeit( ev.clientX - r.left ) );
				aendern( () => {
					for ( const g of eigs ) {
						const sp = pe.spuren[ g ];
						if ( sp ) {
							spurWertSetzen( pa, g, JSON.parse( JSON.stringify( K.wertBei( g, sp, t, szene.kontext() ) || sp[ 0 ].w ) ), t );
						}
					}
					zeit = t;
				} );
			} );
			bahn.addEventListener( 'pointerdown', ( ev ) => {
				if ( ev.target === bahn || ev.target.classList.contains( 'ph-sva-balken' ) ) {
					if ( pa !== auswahl ) {
						waehlen( pa );
					}
				}
			} );
			return bahn;
		}

		function schluesselZiehen( ev, pa, liste, t ) {
			ev.preventDefault();
			ev.stopPropagation();
			const schon = liste.every( ( x ) => schluesselAuswahl.some( ( s ) => s.pa === pa && s.eig === x.eig && s.t === t ) );
			if ( ev.shiftKey || ev.ctrlKey || ev.metaKey ) {
				if ( schon ) {
					schluesselAuswahl = schluesselAuswahl.filter( ( s ) => ! ( s.pa === pa && s.t === t && liste.some( ( x ) => x.eig === s.eig ) ) );
				} else {
					schluesselAuswahl = schluesselAuswahl.concat( liste.map( ( x ) => ( { pa, eig: x.eig, t } ) ) );
				}
			} else if ( ! schon ) {
				schluesselAuswahl = liste.map( ( x ) => ( { pa, eig: x.eig, t } ) );
			}
			if ( auswahl !== pa ) {
				auswahl = pa;
				ebenenBauen();
			}
			const g = gewaehlteSchluessel();
			const startX = ev.clientX;
			const startZeiten = g.map( ( x ) => x.k.t );
			let bewegt = false;
			const bewegen = ( mv ) => {
				const dx = mv.clientX - startX;
				if ( ! bewegt && Math.abs( dx ) < 3 ) {
					return;
				}
				if ( ! bewegt ) {
					bewegt = true;
					merken();
				}
				const dt = xZuZeit( Math.abs( dx ) ) * Math.sign( dx );
				const ziel = einrastenZeit( startZeiten[ 0 ] + dt, g.map( ( x ) => x.k ) );
				const d = ziel - startZeiten[ 0 ];
				g.forEach( ( x, i ) => {
					x.k.t = Math.max( 0, Math.min( projekt.dauer, startZeiten[ i ] + d ) );
				} );
				for ( const x of g ) {
					K.spurSortieren( x.spur );
				}
				schluesselAuswahl = g.map( ( x ) => ( { pa: x.pa, eig: x.eig, t: x.k.t } ) );
				zeitleisteBauen();
				darstellen();
			};
			const los = () => {
				window.removeEventListener( 'pointermove', bewegen );
				window.removeEventListener( 'pointerup', los );
				if ( bewegt ) {
					/* doppelte Zeitpunkte in einer Spur zusammenführen */
					for ( const x of g ) {
						const sp = x.spur;
						for ( let i = sp.length - 1; i > 0; i-- ) {
							if ( sp[ i ].t === sp[ i - 1 ].t ) {
								sp.splice( g.some( ( y ) => y.k === sp[ i ] ) ? i - 1 : i, 1 );
							}
						}
					}
					alles();
				} else {
					zeitSetzen( t );
					eigenBauen();
					zeitleisteBauen();
				}
			};
			window.addEventListener( 'pointermove', bewegen );
			window.addEventListener( 'pointerup', los );
		}

		function zeitSetzen( t ) {
			zeit = Math.max( 0, Math.min( projekt.dauer, t ) );
			darstellen();
		}

		/* ---------- Abspielen ---------- */
		function abspielen() {
			if ( ! projekt ) {
				return;
			}
			spielt = true;
			spielKnopf.textContent = '⏸';
			spielKnopf.setAttribute( 'aria-label', _( 'Anhalten' ) );
			const tempo = ( projekt.tempo || 100 ) / 100;
			spielBasis = zeit >= projekt.dauer - 1 ? 0 : zeit / tempo;
			spielStart = performance.now();
			const schritt = ( jetzt ) => {
				if ( ! spielt ) {
					return;
				}
				const a = K.animationsZeit( projekt, spielBasis + ( jetzt - spielStart ) );
				zeit = a.t;
				darstellen();
				if ( a.ende ) {
					anhalten();
					eigenBauen();
					return;
				}
				requestAnimationFrame( schritt );
			};
			requestAnimationFrame( schritt );
		}
		function anhalten() {
			if ( ! spielt ) {
				return;
			}
			spielt = false;
			spielKnopf.textContent = '▶';
			spielKnopf.setAttribute( 'aria-label', _( 'Abspielen' ) );
			eigenBauen();
		}

		/* ---------- Dialoge ---------- */
		function dialogZeigen( titel, inhalt, knoepfe ) {
			dialog.replaceChildren(
				el( 'h3', { text: titel } ),
				el( 'div', { class: 'ph-sva-dialoginhalt' }, ...inhalt ),
				el( 'div', { class: 'ph-sva-knopfreihe ph-sva-dialogfuss' },
					...( knoepfe || [] ).map( ( [ t, fn ], i ) => knopf( t, async () => {
						const r = await fn();
						if ( r !== false ) {
							dialog.close();
						}
					}, { class: i === 0 ? 'ph-sva-haupt' : '' } ) ),
					knopf( _( 'Schließen' ), () => dialog.close() )
				)
			);
			if ( ! dialog.open ) {
				dialog.showModal();
			}
		}

		/* ---------- Export ---------- */
		const FORMATE = [
			[ 'svg', _( 'Animiertes SVG' ), _( 'Für Webseiten und Browser; läuft auch als Bild (<img>), ohne Skript. Lässt sich hier wieder öffnen und weiterbearbeiten.' ) ],
			[ 'lottie', _( 'Lottie (JSON)' ), _( 'Für Apps und Webseiten mit Lottie-Player.' ) ],
			[ 'mp4', _( 'Video (MP4)' ), _( 'Für PowerPoint, Teams, Moodle. Ohne MP4-Unterstützung des Browsers entsteht WebM.' ) ],
			[ 'gif', _( 'GIF' ), _( 'Läuft überall, auch in PowerPoint und OneNote; höchstens 256 Farben je Bild.' ) ],
			[ 'apng', _( 'Animiertes PNG (APNG)' ), _( 'Volle Farben und Transparenz, in allen aktuellen Browsern.' ) ],
			[ 'webp', _( 'Animiertes WebP' ), _( 'Klein, volle Farben und Transparenz.' ) ],
			[ 'png-zip', _( 'PNG-Bildfolge (ZIP)' ), _( 'Jedes Bild einzeln, z. B. für Arbeitsblätter mit Bildfolgen.' ) ],
			[ 'standbild', _( 'Standbild (PNG)' ), _( 'Das Bild an der aktuellen Abspielposition.' ) ],
			[ 'standbild-svg', _( 'Standbild (SVG)' ), _( 'Die Vektorgrafik an der aktuellen Abspielposition, ohne Animation.' ) ],
			[ 'projekt', _( 'Projektdatei' ), _( 'Zum späteren Weiterarbeiten in diesem Werkzeug.' ) ],
		];
		let letzteWahl = { format: 'svg', breite: 0, fps: 30, transparent: false, wiederholungen: 1, groesse: 'responsiv', einbetten: true, dithering: false, qualitaet: 90 };
		function dateiName() {
			const e = lebend && Array.from( lebend.querySelectorAll( 'title' ) )[ 0 ];
			const n = ( e && e.textContent.trim() ) || _( 'Animation' );
			return n.replace( /[\\/:*?"<>|]+/g, ' ' ).trim().slice( 0, 80 ) || 'Animation';
		}
		function exportDialog() {
			if ( ! projekt ) {
				melden( _( 'Bitte zuerst eine Grafik öffnen.' ), 'fehler' );
				return;
			}
			anhalten();
			const vb = K.viewBox( lebend );
			const o = letzteWahl;
			if ( ! o.breite ) {
				o.breite = Math.round( Math.min( 1920, Math.max( 320, vb.breite > 1920 ? 1280 : vb.breite ) ) );
			}
			const hoeheVon = ( b ) => Math.round( b * vb.hoehe / vb.breite );
			const optionen = el( 'div', { class: 'ph-sva-exportoptionen' } );
			const fortschritt = el( 'progress', { max: '1', value: '0', hidden: true } );
			const status = el( 'p', { class: 'ph-sva-klein', role: 'status' } );
			const formatWahl = el( 'div', { class: 'ph-sva-formate', role: 'radiogroup' } );
			for ( const [ id, name, text ] of FORMATE ) {
				const r = el( 'input', { type: 'radio', name: 'ph-sva-format', value: id } );
				r.checked = id === o.format;
				r.addEventListener( 'change', () => {
					o.format = id;
					optionenBauen();
				} );
				formatWahl.append( el( 'label', { class: 'ph-sva-format' }, r, el( 'span', {}, el( 'strong', { text: name } ), el( 'small', { text } ) ) ) );
			}
			function optionenBauen() {
				optionen.replaceChildren();
				const fm = o.format;
				if ( [ 'mp4', 'gif', 'apng', 'webp', 'png-zip', 'standbild', 'lottie' ].includes( fm ) ) {
					const hFeld = el( 'span', { class: 'ph-sva-einheit', text: '× ' + hoeheVon( o.breite ) + ' px' } );
					optionen.append( zeileFeld( _( 'Breite (px)' ), zahlFeld( o.breite, 2, ( v ) => {
						o.breite = Math.max( 16, Math.min( 3840, Math.round( v ) ) );
						hFeld.textContent = '× ' + hoeheVon( o.breite ) + ' px';
					}, { min: '16', max: '3840' } ), hFeld ) );
				}
				if ( [ 'mp4', 'gif', 'apng', 'webp', 'png-zip', 'lottie' ].includes( fm ) ) {
					optionen.append( zeileFeld( _( 'Bilder pro Sekunde' ), auswahlFeld( [ 10, 12, 15, 20, 24, 25, 30, 50, 60 ].map( ( v ) => [ v, String( v ) ] ), o.fps, ( v ) => {
						o.fps = parseInt( v, 10 );
					} ) ) );
					optionen.append( zeileFeld( _( 'Durchläufe in der Datei' ), zahlFeld( o.wiederholungen, 1, ( v ) => {
						o.wiederholungen = Math.max( 1, Math.min( 20, Math.round( v ) ) );
					}, { min: '1', max: '20' } ) ) );
				}
				if ( [ 'gif', 'apng', 'webp', 'png-zip', 'standbild' ].includes( fm ) ) {
					optionen.append( haken( _( 'transparenter Hintergrund' ), o.transparent, ( v ) => {
						o.transparent = v;
					} ) );
				}
				if ( fm === 'gif' ) {
					optionen.append( haken( _( 'Farbverläufe rastern (Dithering)' ), o.dithering, ( v ) => {
						o.dithering = v;
					} ) );
				}
				if ( fm === 'webp' ) {
					optionen.append( zeileFeld( _( 'Qualität (%)' ), zahlFeld( o.qualitaet, 5, ( v ) => {
						o.qualitaet = Math.max( 10, Math.min( 100, v ) );
					}, { min: '10', max: '100' } ) ) );
				}
				if ( fm === 'svg' ) {
					optionen.append( zeileFeld( _( 'Größe' ), auswahlFeld( [ [ 'responsiv', _( 'passt sich an (responsiv)' ) ], [ 'fest', f( 'fest: {0} × {1}', vb.breite, vb.hoehe ) ] ], o.groesse, ( v ) => {
						o.groesse = v;
					} ) ) );
					optionen.append( haken( _( 'Projekt einbetten (zum Weiterbearbeiten)' ), o.einbetten, ( v ) => {
						o.einbetten = v;
					} ) );
				}
			}
			optionenBauen();
			let abbrechen = false;
			dialogZeigen( _( 'Exportieren' ), [ formatWahl, optionen, fortschritt, status ], [ [ _( 'Erstellen und speichern' ), async () => {
				abbrechen = false;
				fortschritt.hidden = false;
				fortschritt.value = 0;
				status.textContent = _( 'Wird erstellt …' );
				const fuss = dialog.querySelector( '.ph-sva-dialogfuss' );
				const haupt = fuss.querySelector( '.ph-sva-haupt' );
				haupt.disabled = true;
				const abbrKnopf = knopf( _( 'Abbrechen' ), () => {
					abbrechen = true;
				} );
				fuss.prepend( abbrKnopf );
				try {
					const name = dateiName();
					const p = projektAktuell();
					const opt = { breite: o.breite, hoehe: hoeheVon( o.breite ), fps: o.fps, transparent: o.transparent, dithering: o.dithering, qualitaet: o.qualitaet / 100, wiederholungen: o.wiederholungen, name, fortschritt: ( v ) => {
						fortschritt.value = v;
					}, abbrechen: () => abbrechen };
					let hinweise = [];
					switch ( o.format ) {
						case 'svg': {
							const r = A.svgMitSmil( p, { groesse: o.groesse, projektEinbetten: o.einbetten } );
							hinweise = r.hinweise;
							speichern( new Blob( [ r.text ], { type: 'image/svg+xml' } ), name + '.svg' );
							break;
						}
						case 'lottie': {
							if ( ! S.lottie ) {
								throw new Error( 'lottie-fehlt' );
							}
							const r = await S.lottie.erzeugenAsync( p, { fps: o.fps || 30, name, zielBreite: o.breite || 1000 } );
							hinweise = r.hinweise.map( ( h ) => 'lottie-' + h );
							speichern( new Blob( [ JSON.stringify( r.json ) ], { type: 'application/json' } ), name + '.json' );
							break;
						}
						case 'mp4': {
							const r = await A.bildfolge( p, 'video', opt );
							speichern( r.blob, name + '.' + r.endung );
							if ( r.endung !== 'mp4' ) {
								hinweise.push( 'webm' );
							}
							break;
						}
						case 'gif': case 'apng': case 'webp': case 'png-zip': {
							const r = await A.bildfolge( p, o.format, opt );
							speichern( r.blob, name + ( o.format === 'apng' ? ' (animiert)' : '' ) + '.' + r.endung );
							break;
						}
						case 'standbild': {
							const b = await A.standbild( p, zeit, opt.breite, opt.hoehe, o.transparent );
							speichern( b, name + ' ' + zeitText( zeit ).replace( /[ ,.]/g, '_' ) + '.png' );
							break;
						}
						case 'standbild-svg': {
							const arbeit = A.arbeitsSzene( p );
							try {
								arbeit.szene.anwenden( zeit );
								const kopie = arbeit.svg.cloneNode( true );
								for ( const x of [ kopie ].concat( Array.from( kopie.querySelectorAll( '*' ) ) ) ) {
									x.removeAttribute( 'data-pa' );
									x.removeAttribute( 'data-pa-fuer' );
									x.removeAttribute( 'data-pa-kopie' );
									x.removeAttribute( 'data-sig' );
									x.removeAttribute( 'data-zeit' );
									x.removeAttribute( 'data-pa-hilfen' );
									x.removeAttribute( 'data-aufbau' );
								}
								kopie.removeAttribute( 'width' );
								kopie.removeAttribute( 'height' );
								speichern( new Blob( [ '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString( kopie ) ], { type: 'image/svg+xml' } ), name + ' ' + zeitText( zeit ).replace( /[ ,.]/g, '_' ) + '.svg' );
							} finally {
								arbeit.weg();
							}
							break;
						}
						case 'projekt':
							projektSpeichern();
							break;
					}
					fortschritt.value = 1;
					const texte = {
						bahn: _( 'Bewegung entlang Pfad nutzt SMIL (animateMotion).' ),
						mischmodus: _( 'Der Mischmodus wird im animierten SVG nicht animiert, nur sein Anfangswert gilt.' ),
						sichtbar: _( 'Start beim Sichtbarwerden wirkt nur, wenn das SVG direkt eingebettet ist.' ),
						webm: _( 'Dieser Browser kann kein MP4 erzeugen, deshalb wurde ein WebM-Video gespeichert.' ),
						'lottie-text': _( 'Texte in Markierungen werden in Lottie nicht übertragen.' ),
						'lottie-bild': _( 'Bilder in Markierungen werden in Lottie nicht übertragen.' ),
						'lottie-text-animiert': _( 'Einige animierte Stile von Texten werden in Lottie nicht übertragen; es gilt der Anfangszustand.' ),
						'lottie-bild-animiert': _( 'Animierte Stile von Bildern werden in Lottie nicht übertragen; es gilt der Anfangszustand.' ),
						'lottie-text-leer': _( 'Ein Text ließ sich nicht in Formen umwandeln und fehlt in Lottie.' ),
						'lottie-text-vektorisiert': _( 'Für einen Text fand sich keine passende Schriftdatei; seine Umrisse wurden aus einem fein gerasterten Bild nachgezeichnet.' ),
						'lottie-schrift-unlesbar': _( 'Eine Schriftdatei ließ sich nicht lesen; die Texte wurden nachgezeichnet.' ),
						'lottie-schriften-verweigert': _( 'Der Zugriff auf die installierten Schriften wurde nicht erlaubt; die Texte wurden nachgezeichnet.' ),
						'lottie-bild-extern': _( 'Ein Bild aus fremder Quelle ließ sich nicht einbetten und fehlt in Lottie.' ),
						'lottie-filter': _( 'Filter werden in Lottie nicht übertragen.' ),
						'lottie-maske': _( 'Masken und Beschneidungen werden in Lottie nicht übertragen.' ),
						'lottie-mischmodus': _( 'Mischmodi werden in Lottie nicht übertragen.' ),
						'lottie-muster': _( 'Musterfüllungen werden in Lottie nicht übertragen.' ),
						'lottie-start': _( 'Lottie kennt keinen Start bei Klick, Darüberfahren oder Sichtbarwerden; das stellt der Lottie-Player ein.' ),
						'lottie-wiederholung': _( 'Die Zahl der Wiederholungen stellt der Lottie-Player ein.' ),
						'lottie-verlauf-verzerrt': _( 'Ein verzerrter radialer Verlauf wird in Lottie angenähert.' ),
						'lottie-verlauf-ausbreitung': _( 'Wiederholte oder gespiegelte Verläufe werden in Lottie angenähert.' ),
						'lottie-strichmuster': _( 'Ein Strichmuster mit wechselnder Anzahl von Strichen wird in Lottie angenähert.' ),
						'lottie-marker-mitte': _( 'Markierungen in der Mitte von Linien werden in Lottie nicht übertragen.' ),
						'lottie-verschachteltes-svg': _( 'Verschachtelte SVG-Elemente werden in Lottie angenähert.' ),
						'lottie-verweis-symbol': _( 'Symbole werden in Lottie angenähert.' ),
						'lottie-verweis': _( 'Nicht auflösbare Verweise wurden in Lottie ausgelassen.' ),
						'lottie-form': _( 'Einige Formen werden in Lottie angenähert.' ),
					};
					const ht = hinweise.map( ( h ) => texte[ h ] ).filter( Boolean );
					status.textContent = _( 'Fertig – die Datei wurde gespeichert.' ) + ( ht.length ? ' ' + ht.join( ' ' ) : '' );
				} catch ( e ) {
					status.textContent = e.name === 'AbortError' ? _( 'Abgebrochen.' ) : ( e.message === 'webp-nicht-unterstuetzt' ? _( 'Dieser Browser kann kein WebP erzeugen.' ) : _( 'Das hat nicht geklappt:' ) + ' ' + ( e.message || e ) );
				} finally {
					haupt.disabled = false;
					abbrKnopf.remove();
				}
				return false;
			} ] ] );
		}

		function projektSpeichern() {
			if ( ! projekt ) {
				return;
			}
			const p = projektAktuell();
			speichern( new Blob( [ JSON.stringify( p, null, 1 ) ], { type: 'application/json' } ), dateiName() + ' (SVG-Animator).json' );
			melden( _( 'Projektdatei gespeichert.' ) );
		}

		/* ---------- Bild einfügen ---------- */
		bildEingabe.addEventListener( 'change', async () => {
			const d = bildEingabe.files[ 0 ];
			bildEingabe.value = '';
			if ( ! d || ! lebend ) {
				return;
			}
			const url = await dateiAlsDataUrl( d );
			const img = new Image();
			img.onload = () => {
				const vb = K.viewBox( lebend );
				const s = Math.min( 1, vb.breite * 0.5 / img.width, vb.hoehe * 0.5 / img.height );
				aendern( () => {
					const n = neuesElement( 'image', { href: url, x: vb.x + ( vb.breite - img.width * s ) / 2, y: vb.y + ( vb.hoehe - img.height * s ) / 2, width: img.width * s, height: img.height * s } );
					lebend.append( n );
					auswahl = n.getAttribute( 'data-pa' );
				} );
			};
			img.src = url;
		} );

		/* ---------- Dateien öffnen, Ziehen und Ablegen ---------- */
		dateiEingabe.addEventListener( 'change', () => {
			dateiOeffnen( dateiEingabe.files[ 0 ] );
			dateiEingabe.value = '';
		} );
		for ( const z of [ buehneRahmen ] ) {
			z.addEventListener( 'dragover', ( ev ) => {
				ev.preventDefault();
				z.classList.add( 'ziel' );
			} );
			z.addEventListener( 'dragleave', () => z.classList.remove( 'ziel' ) );
			z.addEventListener( 'drop', ( ev ) => {
				ev.preventDefault();
				z.classList.remove( 'ziel' );
				const d = ev.dataTransfer.files[ 0 ];
				if ( d ) {
					dateiOeffnen( d );
				}
			} );
		}
		wurzel.addEventListener( 'paste', ( ev ) => {
			const t = ev.clipboardData && ev.clipboardData.getData( 'text/plain' );
			if ( t && /<svg[\s>]/.test( t ) && ! /input|textarea/i.test( document.activeElement.tagName ) ) {
				ev.preventDefault();
				textOeffnen( t, 'SVG' );
			}
		} );

		/* ---------- Tastatur ---------- */
		wurzel.tabIndex = -1;
		wurzel.addEventListener( 'keydown', ( ev ) => {
			const imFeld = /input|textarea|select/i.test( ev.target.tagName );
			const strg = ev.ctrlKey || ev.metaKey;
			if ( strg && ev.key.toLowerCase() === 'z' && ! imFeld ) {
				ev.preventDefault();
				if ( ev.shiftKey ) {
					wiederholen();
				} else {
					rueckgaengig();
				}
				return;
			}
			if ( strg && ev.key.toLowerCase() === 'y' && ! imFeld ) {
				ev.preventDefault();
				wiederholen();
				return;
			}
			if ( strg && ev.key.toLowerCase() === 's' ) {
				ev.preventDefault();
				projektSpeichern();
				return;
			}
			if ( imFeld ) {
				return;
			}
			if ( strg && ev.key.toLowerCase() === 'c' && schluesselAuswahl.length ) {
				ev.preventDefault();
				kopieren();
				return;
			}
			if ( strg && ev.key.toLowerCase() === 'v' && zwischenablage ) {
				ev.preventDefault();
				einfuegen();
				return;
			}
			if ( ev.key === ' ' && projekt && ev.target.tagName !== 'BUTTON' ) {
				ev.preventDefault();
				if ( spielt ) {
					anhalten();
				} else {
					abspielen();
				}
				return;
			}
			if ( ( ev.key === 'Delete' || ev.key === 'Backspace' ) && schluesselAuswahl.length ) {
				ev.preventDefault();
				schluesselLoeschen();
				return;
			}
			if ( ev.key === 'Escape' ) {
				if ( schluesselAuswahl.length ) {
					schluesselAuswahl = [];
					eigenBauen();
					zeitleisteBauen();
				} else {
					waehlen( null );
				}
				return;
			}
			if ( auswahl && [ 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown' ].includes( ev.key ) && ! ev.target.closest( '.ph-sva-zeitleiste' ) ) {
				ev.preventDefault();
				const e = szene.el( auswahl );
				if ( ! e || e.closest( 'defs' ) ) {
					return;
				}
				const vb = K.viewBox( lebend );
				const s = ( ev.shiftKey ? 10 : 1 ) * Math.max( 0.01, vb.breite / 800 );
				const dx = ev.key === 'ArrowLeft' ? -s : ev.key === 'ArrowRight' ? s : 0;
				const dy = ev.key === 'ArrowUp' ? -s : ev.key === 'ArrowDown' ? s : 0;
				const pe = projekt.elemente[ auswahl ];
				aendern( () => {
					if ( pe && pe.spuren.position ) {
						const w = K.wertBei( 'position', pe.spuren.position, zeit ) || [ 0, 0 ];
						spurWertSetzen( auswahl, 'position', [ w[ 0 ] + dx, w[ 1 ] + dy ] );
					} else {
						szene.zuruecksetzen( auswahl );
						const b = K.grundzustand( e ).basis;
						e.setAttribute( 'transform', K.M.text( K.M.mal( K.M.verschiebung( dx, dy ), b ) ) );
						szene.grundNeu( auswahl );
					}
				} );
			}
		} );

		/* ---------- Quellen und Lizenz ---------- */
		function quellenBlock() {
			return el( 'details', { class: 'ph-sva-quellen' },
				el( 'summary', { text: _( 'Über dieses Werkzeug' ) } ),
				el( 'p', { text: _( 'Der SVG-Animator ist eigene, freie Software von physikalis.de (GPL-3.0 oder neuer). Er läuft vollständig in deinem Browser; Grafiken und Projekte verlassen dein Gerät nicht. Ohne Konto, ohne Wasserzeichen, ohne Begrenzung.' ) } ),
				el( 'p', { text: _( 'Formate: SVG mit SMIL-Animation (W3C), Lottie (Bodymovin-JSON), GIF89a, APNG, WebP, MP4 (H.264 über die WebCodecs-Schnittstelle des Browsers) bzw. WebM, PNG, ZIP. Alle Kodierer sind selbst geschrieben, es werden keine fremden Bibliotheken geladen.' ) } )
			);
		}

		/* ---------- Start ---------- */
		leisteBauen();
		leerAnzeigen();
		zeitleisteBauen();
		eigenBauen();
		new ResizeObserver( () => {
			if ( projekt ) {
				zeitleisteBauen();
			}
		} ).observe( zlInhalt );

		return {
			laden, textOeffnen, projektAktuell,
			zeitSetzen: ( t ) => zeitSetzen( t ), abspielen, anhalten, waehlen,
			get projekt() {
				return projekt;
			},
			get szene() {
				return szene;
			},
		};
	}

	function start() {
		for ( const w of document.querySelectorAll( '.ph-sva:not([data-bereit])' ) ) {
			w.setAttribute( 'data-bereit', '' );
			const l = ( w.getAttribute( 'data-sprache' ) || document.documentElement.lang || 'de' ).slice( 0, 2 ).toLowerCase();
			SPRACHE = [ 'de', 'en', 'es' ].includes( l ) ? l : 'de';
			try {
				w.physikalisAnimator = aufbauen( w );
			} catch ( e ) {
				w.textContent = _( 'Der SVG-Animator konnte nicht starten:' ) + ' ' + e.message;
				throw e;
			}
		}
	}
	S.start = start;
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
} )();
