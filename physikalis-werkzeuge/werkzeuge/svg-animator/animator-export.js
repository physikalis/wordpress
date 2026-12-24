/**
 * SVG-Animator – Ausfuhr: animiertes SVG (SMIL, läuft auch als <img>, ohne Skript), Einzelbilder,
 * GIF, APNG, WebP, Video (MP4/WebM), PNG-Folge als ZIP und Projektdatei.
 *
 * Teil von Physikalis – Werkzeuge, GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';

	const ziel = ( globalThis.PhysikalisSVGA = globalThis.PhysikalisSVGA || {} );
	const K = () => ziel.kern;
	const SVGNS = 'http://www.w3.org/2000/svg';
	const EPS = 0.00002;

	/* ------------------------------------------------------------------ */
	/* Unsichtbare Arbeitsszene (frisch aus dem Projekt, mit Layout)      */
	/* ------------------------------------------------------------------ */
	function arbeitsSzene( projekt ) {
		const k = K();
		const huelle = document.createElement( 'div' );
		huelle.setAttribute( 'aria-hidden', 'true' );
		huelle.style.cssText = 'position:fixed;left:-20000px;top:0;width:800px;height:600px;overflow:hidden;opacity:0;pointer-events:none;';
		document.body.appendChild( huelle );
		const { svg } = k.svgEinlesen( projekt.svg );
		const lebend = document.importNode( svg, true );
		const vb = k.viewBox( lebend );
		lebend.setAttribute( 'width', String( vb.breite ) );
		lebend.setAttribute( 'height', String( vb.hoehe ) );
		huelle.appendChild( lebend );
		const szene = new k.Szene( lebend, projekt );
		for ( const pa of Object.keys( projekt.elemente ) ) {
			szene.grundVon( pa );
		}
		return {
			szene, svg: lebend, vb,
			weg() {
				huelle.remove();
			},
		};
	}

	/* ------------------------------------------------------------------ */
	/* Stützpunkte einer Spur für SMIL                                    */
	/* ------------------------------------------------------------------ */
	/* Liefert [ { z: Zeit ms, s: Spline-Kurve des Abschnitts BIS zu diesem Punkt ('x1 y1 x2 y2') } ] von 0 bis D */
	function stuetzpunkte( spuren, D, dichte ) {
		const k = K();
		const lin = '0 0 1 1';
		if ( spuren.length === 1 && ! dichte ) {
			const spur = spuren[ 0 ].spur, eig = spuren[ 0 ].eig;
			const p = [ { z: 0, s: lin } ];
			const plus = ( z, s ) => {
				z = Math.max( 0, Math.min( D, z ) );
				const letzt = p[ p.length - 1 ];
				if ( z < letzt.z ) {
					z = letzt.z;
				}
				p.push( { z, s } );
			};
			if ( spur[ 0 ].t > 0 ) {
				plus( spur[ 0 ].t, lin );
			}
			for ( let i = 0; i < spur.length - 1; i++ ) {
				const a = spur[ i ], b = spur[ i + 1 ];
				const dt = b.t - a.t;
				if ( dt <= 0 ) {
					plus( b.t, lin );
					continue;
				}
				const bz = k.uebergangBezier( a.e );
				const getrennt = eig === 'position' && a.ey && a.ey !== a.e;
				const istForm = eig === 'form';
				if ( k.uebergangLesen( a.e ).name === 'halten' && ! getrennt ) {
					plus( b.t - Math.min( dt * 0.001, 1 ), lin );
					plus( b.t, lin );
				} else if ( bz && ! getrennt && ! ( istForm && ( bz[ 1 ] < 0 || bz[ 3 ] > 1 ) ) && bz.every( ( x, j ) => j % 2 === 1 || ( x >= 0 && x <= 1 ) ) ) {
					plus( b.t, bz.map( ( x ) => k.zahl( Math.max( -2, Math.min( 3, x ) ), 4 ) ).join( ' ' ) );
				} else {
					const n = Math.max( 8, Math.min( 240, Math.ceil( dt / 1000 * 60 ) ) );
					for ( let j = 1; j <= n; j++ ) {
						plus( a.t + dt * j / n, lin );
					}
				}
			}
			if ( spur[ spur.length - 1 ].t < D ) {
				plus( D, lin );
			}
			return p;
		}
		/* mehrere Spuren oder erzwungen dicht: Schlüsselbilder aller Spuren + Abtastung */
		const zeiten = new Set( [ 0, D ] );
		for ( const { spur } of spuren ) {
			for ( const s of spur ) {
				zeiten.add( Math.max( 0, Math.min( D, s.t ) ) );
			}
		}
		const n = Math.max( 2, Math.ceil( D / 1000 * 30 ) );
		for ( let j = 0; j <= n; j++ ) {
			zeiten.add( D * j / n );
		}
		return Array.from( zeiten ).sort( ( a, b ) => a - b ).map( ( z ) => ( { z, s: lin } ) );
	}

	/* Richtung, Tempo, Wiederholung: Stützpunkte auf einen Zyklus abbilden. werte[i] gehört zu punkte[i]. */
	function zyklus( punkte, werte, projekt ) {
		const D = Math.max( 1, projekt.dauer );
		const r = ( projekt.schleife && projekt.schleife.richtung ) || 'normal';
		const umk = ( s ) => {
			const z = s.split( ' ' ).map( parseFloat );
			return [ 1 - z[ 2 ], 1 - z[ 3 ], 1 - z[ 0 ], 1 - z[ 1 ] ].map( ( x ) => K().zahl( x, 4 ) ).join( ' ' );
		};
		const vor = punkte.map( ( p, i ) => ( { z: p.z / D, s: p.s, w: werte[ i ] } ) );
		const rueck = [];
		for ( let i = vor.length - 1; i >= 0; i-- ) {
			rueck.push( { z: 1 - vor[ i ].z, s: i < vor.length - 1 ? umk( vor[ i + 1 ].s ) : '0 0 1 1', w: vor[ i ].w } );
		}
		if ( rueck.length ) {
			rueck[ 0 ].s = '0 0 1 1';
		}
		let liste, faktor = 1;
		if ( r === 'reverse' ) {
			liste = rueck;
		} else if ( r === 'alternate' || r === 'alternate-reverse' ) {
			const a = r === 'alternate' ? vor : rueck, b = r === 'alternate' ? rueck : vor;
			liste = a.map( ( p ) => ( { z: p.z / 2, s: p.s, w: p.w } ) ).concat( b.slice( 1 ).map( ( p ) => ( { z: 0.5 + p.z / 2, s: p.s, w: p.w } ) ) );
			faktor = 2;
		} else {
			liste = vor;
		}
		return { liste, faktor };
	}

	function zeitAttribute( projekt, faktor, wurzelId ) {
		const D = Math.max( 1, projekt.dauer );
		const tempo = ( projekt.tempo || 100 ) / 100;
		const anzahl = projekt.schleife && projekt.schleife.anzahl;
		const a = {
			dur: K().zahl( D * faktor / tempo / 1000, 4 ) + 's',
			repeatCount: anzahl ? K().zahl( anzahl / faktor, 4 ) : 'indefinite',
			fill: ( projekt.schleife && projekt.schleife.fuellung === 'none' ) ? 'remove' : 'freeze',
		};
		switch ( projekt.start ) {
			case 'klick': a.begin = wurzelId + '.click'; a.restart = 'whenNotActive'; break;
			case 'hover': a.begin = wurzelId + '.mouseenter'; a.restart = 'whenNotActive'; if ( projekt.hoverZurueck ) {
				a.end = wurzelId + '.mouseleave';
			} break;
			case 'sichtbar': a.begin = 'indefinite'; break;
			default: a.begin = '0s';
		}
		return a;
	}

	function animElement( dok, tag, attr ) {
		const el = dok.createElementNS( SVGNS, tag );
		for ( const n of Object.keys( attr ) ) {
			if ( attr[ n ] != null ) {
				el.setAttribute( n, attr[ n ] );
			}
		}
		return el;
	}

	/* Baut ein <animate…> aus Stützpunkten und Werten; gibt null zurück, wenn alle Werte gleich sind */
	function animAusPunkten( dok, tag, grund, punkte, werte, projekt, wurzelId, diskret ) {
		if ( werte.every( ( w ) => w === werte[ 0 ] ) ) {
			return null;
		}
		const { liste, faktor } = zyklus( punkte, werte, projekt );
		/* doppelte Zeitpunkte leicht auseinanderziehen, Anfang 0 und Ende 1 erzwingen */
		for ( let i = 1; i < liste.length; i++ ) {
			if ( liste[ i ].z <= liste[ i - 1 ].z ) {
				liste[ i ].z = liste[ i - 1 ].z + EPS;
			}
		}
		const n = liste.length;
		liste[ 0 ].z = 0;
		if ( liste[ n - 1 ].z > 1 || n > 1 ) {
			const max = liste[ n - 1 ].z;
			if ( max > 1 ) {
				for ( const p of liste ) {
					p.z = p.z / max;
				}
			}
			liste[ n - 1 ].z = 1;
		}
		const attr = Object.assign( {}, grund, zeitAttribute( projekt, faktor, wurzelId ) );
		attr.values = liste.map( ( p ) => p.w ).join( ';' );
		attr.keyTimes = liste.map( ( p ) => K().zahl( p.z, 6 ) ).join( ';' );
		if ( diskret ) {
			attr.calcMode = 'discrete';
		} else {
			attr.calcMode = 'spline';
			attr.keySplines = liste.slice( 1 ).map( ( p ) => p.s ).join( ';' );
		}
		return animElement( dok, tag, attr );
	}

	/* ------------------------------------------------------------------ */
	/* Animiertes SVG (SMIL)                                              */
	/* ------------------------------------------------------------------ */
	/**
	 * @param {object} projekt
	 * @param {object} optionen { projektEinbetten: true, groesse: 'responsiv'|'fest', breite, hoehe }
	 * @returns {{ text: string, hinweise: string[] }}
	 */
	function svgMitSmil( projekt, optionen = {} ) {
		const k = K();
		const arbeit = arbeitsSzene( projekt );
		const { szene } = arbeit;
		const hinweise = [];
		try {
			const quelle = arbeit.svg;
			const dok = quelle.ownerDocument;
			const wurzelId = quelle.id || ( quelle.id = 'pa-' + Math.random().toString( 36 ).slice( 2, 9 ) );
			const D = Math.max( 1, projekt.dauer );
			const defs = szene.hilfsDefs();
			defs.removeAttribute( 'data-pa-hilfen' );

			/* Grundzustand zum Zeitpunkt 0 (bzw. Anfang der Richtung) als statisches Bild */
			const startT = ( projekt.schleife && ( projekt.schleife.richtung === 'reverse' || projekt.schleife.richtung === 'alternate-reverse' ) ) ? D : 0;

			for ( const pa of Object.keys( projekt.elemente ) ) {
				const e = projekt.elemente[ pa ];
				const el = szene.el( pa );
				if ( ! el || ! e.spuren ) {
					continue;
				}
				const spuren = {};
				for ( const eig of Object.keys( e.spuren ) ) {
					if ( e.spuren[ eig ] && e.spuren[ eig ].length ) {
						spuren[ eig ] = k.spurSortieren( e.spuren[ eig ].slice() );
					}
				}
				const eigs = Object.keys( spuren );
				if ( ! eigs.length ) {
					continue;
				}
				const wBei = ( t ) => szene.zustand( t ).get( pa ) || {};
				/* statischer Startzustand */
				szene.elementAnwenden( pa, wBei( startT ) );
				const anhaengen = ( a ) => {
					if ( a ) {
						el.appendChild( a );
					}
				};
				const kanal = ( eigListe, tag, attrName, wertFn, extra = {}, zielEl = el ) => {
					const sp = eigListe.filter( ( x ) => spuren[ x ] ).map( ( x ) => ( { eig: x, spur: spuren[ x ] } ) );
					if ( ! sp.length ) {
						return;
					}
					const diskret = !! extra.diskret;
					const punkte = stuetzpunkte( sp, D, extra.dicht );
					const werte = punkte.map( ( p ) => wertFn( wBei( p.z ), p.z ) );
					const g = Object.assign( { attributeName: attrName }, extra.attr || {} );
					const a = animAusPunkten( dok, tag, g, punkte, werte, projekt, wurzelId, diskret );
					if ( a ) {
						( zielEl === el ? el : zielEl ).appendChild( a );
					}
				};

				/* ---- Transformation ---- */
				const transEigs = k.TRANSFORM_SPUREN.filter( ( x ) => spuren[ x ] );
				if ( transEigs.length ) {
					if ( [ 'stop', 'tspan' ].includes( el.localName ) ) {
						hinweise.push( 'transform-' + el.localName );
					} else {
						const A = szene.ankerEltern( pa );
						const g = szene.grundVon( pa );
						const tab = spuren.bahn ? szene.bahnTabelle( pa ) : null;
						/* 1) Verschiebung (ersetzt das statische transform-Attribut während der Animation) */
						const tAttr = { type: 'translate', additive: 'replace' };
						const posWert = ( w ) => {
							const p = w.position || [ 0, 0 ];
							return tab ? k.zahl( p[ 0 ], 3 ) + ',' + k.zahl( p[ 1 ], 3 ) : k.zahl( p[ 0 ] + A[ 0 ], 3 ) + ',' + k.zahl( p[ 1 ] + A[ 1 ], 3 );
						};
						const konstant = ( attr ) => {
							const z = zeitAttribute( projekt, 1, wurzelId );
							return animElement( dok, 'animateTransform', Object.assign( { attributeName: 'transform' }, attr, z ) );
						};
						if ( spuren.position ) {
							kanal( [ 'position' ], 'animateTransform', 'transform', posWert, { attr: tAttr } );
							/* falls alle Werte gleich: konstant */
							if ( ! el.lastElementChild || el.lastElementChild.localName !== 'animateTransform' ) {
								el.appendChild( konstant( Object.assign( { values: posWert( wBei( 0 ) ) }, tAttr ) ) );
							}
						} else {
							el.appendChild( konstant( Object.assign( { values: tab ? '0,0' : k.zahl( A[ 0 ], 3 ) + ',' + k.zahl( A[ 1 ], 3 ) }, tAttr ) ) );
						}
						const summe = { additive: 'sum' };
						if ( tab && e.bahn.versatz && e.bahn.ausrichten ) {
							el.appendChild( konstant( Object.assign( { type: 'rotate', values: k.zahl( e.bahn.versatz, 3 ) }, summe ) ) );
						}
						kanal( [ 'drehung' ], 'animateTransform', 'transform', ( w ) => k.zahl( w.drehung || 0, 3 ), { attr: Object.assign( { type: 'rotate' }, summe ) } );
						kanal( [ 'scherung' ], 'animateTransform', 'transform', ( w ) => k.zahl( ( w.scherung || [ 0, 0 ] )[ 0 ], 3 ), { attr: Object.assign( { type: 'skewX' }, summe ) } );
						kanal( [ 'scherung' ], 'animateTransform', 'transform', ( w ) => k.zahl( ( w.scherung || [ 0, 0 ] )[ 1 ], 3 ), { attr: Object.assign( { type: 'skewY' }, summe ) } );
						kanal( [ 'skalierung' ], 'animateTransform', 'transform', ( w ) => k.zahl( ( w.skalierung || [ 1, 1 ] )[ 0 ], 5 ) + ',' + k.zahl( ( w.skalierung || [ 1, 1 ] )[ 1 ], 5 ), { attr: Object.assign( { type: 'scale' }, summe ) } );
						/* 2) Anker zurück und ursprüngliche Transformation (zerlegt) */
						if ( Math.abs( A[ 0 ] ) > 1e-9 || Math.abs( A[ 1 ] ) > 1e-9 ) {
							el.appendChild( konstant( Object.assign( { type: 'translate', values: k.zahl( -A[ 0 ], 3 ) + ',' + k.zahl( -A[ 1 ], 3 ) }, summe ) ) );
						}
						const z = k.M.zerlegen( g.basis );
						if ( Math.abs( z.tx ) > 1e-9 || Math.abs( z.ty ) > 1e-9 ) {
							el.appendChild( konstant( Object.assign( { type: 'translate', values: k.zahl( z.tx, 4 ) + ',' + k.zahl( z.ty, 4 ) }, summe ) ) );
						}
						if ( Math.abs( z.drehung ) > 1e-9 ) {
							el.appendChild( konstant( Object.assign( { type: 'rotate', values: k.zahl( z.drehung, 5 ) }, summe ) ) );
						}
						if ( Math.abs( z.scherX ) > 1e-9 ) {
							el.appendChild( konstant( Object.assign( { type: 'skewX', values: k.zahl( z.scherX, 5 ) }, summe ) ) );
						}
						if ( Math.abs( z.sx - 1 ) > 1e-9 || Math.abs( z.sy - 1 ) > 1e-9 ) {
							el.appendChild( konstant( Object.assign( { type: 'scale', values: k.zahl( z.sx, 6 ) + ',' + k.zahl( z.sy, 6 ) }, summe ) ) );
						}
						/* 3) Bewegung entlang Pfad: animateMotion (wirkt zusätzlich, außen) */
						if ( tab ) {
							const sp = [ { eig: 'bahn', spur: spuren.bahn } ];
							const punkte = stuetzpunkte( sp, D, true );
							const werte = punkte.map( ( p ) => Math.max( 0, Math.min( 1, ( wBei( p.z ).bahn || 0 ) / 100 ) ) );
							const { liste, faktor } = zyklus( punkte, werte, projekt );
							for ( let i = 1; i < liste.length; i++ ) {
								if ( liste[ i ].z <= liste[ i - 1 ].z ) {
									liste[ i ].z = liste[ i - 1 ].z + EPS;
								}
							}
							liste[ 0 ].z = 0;
							liste[ liste.length - 1 ].z = 1;
							const am = animElement( dok, 'animateMotion', Object.assign( {
								path: tab.d,
								keyPoints: liste.map( ( p ) => k.zahl( p.w, 5 ) ).join( ';' ),
								keyTimes: liste.map( ( p ) => k.zahl( p.z, 6 ) ).join( ';' ),
								calcMode: 'linear',
								rotate: e.bahn.ausrichten ? 'auto' : '0',
							}, zeitAttribute( projekt, faktor, wurzelId ) ) );
							el.appendChild( am );
							/* Vor dem Bahnstart: Anker liegt im Ursprung der Bewegung */
							el.insertBefore( konstant( { type: 'translate', additive: 'sum', values: k.zahl( -A[ 0 ], 3 ) + ',' + k.zahl( -A[ 1 ], 3 ) } ), el.querySelector( 'animateTransform[additive="sum"]' ) || am );
							hinweise.push( 'bahn' );
						}
					}
				}

				/* ---- einfache Attribute ---- */
				const z4 = ( v ) => k.zahl( v, 4 );
				kanal( [ 'deckkraft' ], 'animate', 'opacity', ( w ) => z4( Math.max( 0, Math.min( 1, w.deckkraft ) ) ) );
				kanal( [ 'fuellDeckkraft' ], 'animate', 'fill-opacity', ( w ) => z4( w.fuellDeckkraft ) );
				kanal( [ 'konturDeckkraft' ], 'animate', 'stroke-opacity', ( w ) => z4( w.konturDeckkraft ) );
				kanal( [ 'konturBreite' ], 'animate', 'stroke-width', ( w ) => z4( Math.max( 0, w.konturBreite ) ) );
				if ( spuren.zeichnen ) {
					const L = szene.laenge( pa );
					const ab = ( w ) => {
						const a = Math.max( 0, Math.min( 100, Math.min( w.zeichnen[ 0 ], w.zeichnen[ 1 ] ) ) ) / 100 * L;
						const b = Math.max( 0, Math.min( 100, Math.max( w.zeichnen[ 0 ], w.zeichnen[ 1 ] ) ) ) / 100 * L;
						return [ a, b ];
					};
					kanal( [ 'zeichnen' ], 'animate', 'stroke-dasharray', ( w ) => {
						const [ a, b ] = ab( w );
						return k.zahl( Math.max( 0.0001, b - a ), 3 ) + ' ' + k.zahl( L + 1, 3 );
					} );
					kanal( [ 'zeichnen' ], 'animate', 'stroke-dashoffset', ( w ) => k.zahl( -ab( w )[ 0 ], 3 ) );
				} else {
					kanal( [ 'strichMuster' ], 'animate', 'stroke-dasharray', ( w ) => w.strichMuster || 'none' );
					kanal( [ 'strichVersatz' ], 'animate', 'stroke-dashoffset', ( w ) => k.zahl( w.strichVersatz, 3 ) );
				}
				if ( spuren.groesse ) {
					const tag = el.localName;
					const [ n1, n2 ] = tag === 'circle' ? [ 'r', null ] : tag === 'ellipse' ? [ 'rx', 'ry' ] : [ 'width', 'height' ];
					kanal( [ 'groesse' ], 'animate', n1, ( w ) => k.zahl( Math.max( 0, w.groesse[ 0 ] ) ) );
					if ( n2 ) {
						kanal( [ 'groesse' ], 'animate', n2, ( w ) => k.zahl( Math.max( 0, w.groesse[ 1 ] ) ) );
					}
				}
				kanal( [ 'eckenradius' ], 'animate', 'rx', ( w ) => k.zahl( Math.max( 0, w.eckenradius[ 0 ] ) ) );
				kanal( [ 'eckenradius' ], 'animate', 'ry', ( w ) => k.zahl( Math.max( 0, w.eckenradius[ 1 ] ) ) );
				kanal( [ 'linienende' ], 'animate', 'x2', ( w ) => k.zahl( w.linienende[ 0 ] ) );
				kanal( [ 'linienende' ], 'animate', 'y2', ( w ) => k.zahl( w.linienende[ 1 ] ) );
				kanal( [ 'sichtbar' ], 'animate', 'visibility', ( w ) => w.sichtbar, { diskret: true } );
				kanal( [ 'stoppFarbe' ], 'animate', 'stop-color', ( w ) => w.stoppFarbe );
				kanal( [ 'stoppDeckkraft' ], 'animate', 'stop-opacity', ( w ) => z4( w.stoppDeckkraft ) );
				kanal( [ 'stoppVersatz' ], 'animate', 'offset', ( w ) => z4( Math.max( 0, Math.min( 1, w.stoppVersatz ) ) ) );
				if ( spuren.mischmodus ) {
					hinweise.push( 'mischmodus' );
				}

				/* ---- Form (Morphen): alle Formen gleich strukturieren ---- */
				if ( spuren.form && k && ziel.pfade ) {
					const s = spuren.form;
					const strukt = ziel.pfade.angleichenViele( s.map( ( x ) => x.w ) );
					const formBei = ( t ) => {
						if ( t <= s[ 0 ].t ) {
							return strukt[ 0 ];
						}
						if ( t >= s[ s.length - 1 ].t ) {
							return strukt[ s.length - 1 ];
						}
						let i = 0;
						while ( i < s.length - 2 && s[ i + 1 ].t <= t ) {
							i++;
						}
						const p = ( t - s[ i ].t ) / Math.max( 1e-9, s[ i + 1 ].t - s[ i ].t );
						return ziel.pfade.mischen( strukt[ i ], strukt[ i + 1 ], k.uebergangFunktion( s[ i ].e )( p ) );
					};
					const punkte = stuetzpunkte( [ { eig: 'form', spur: s } ], D );
					const werte = punkte.map( ( p ) => ziel.pfade.ausKubisch( formBei( p.z ), 3 ) );
					el.setAttribute( 'd', werte[ 0 ] );
					anhaengen( animAusPunkten( dok, 'animate', { attributeName: 'd' }, punkte, werte, projekt, wurzelId, false ) );
				}

				/* ---- Füllung und Kontur ---- */
				for ( const eig of [ 'fuellung', 'kontur' ] ) {
					const s = spuren[ eig ];
					if ( ! s ) {
						continue;
					}
					const css = k.EIGENSCHAFTEN[ eig ].attr;
					const mitVerlauf = s.some( ( x ) => k.istVerweis( x.w ) );
					const mitNone = s.some( ( x ) => ! k.istVerweis( x.w ) && ! k.farbeLesen( x.w ) );
					el.style.removeProperty( css );
					if ( ! mitVerlauf ) {
						kanal( [ eig ], 'animate', css, ( w ) => w[ eig ], { diskret: mitNone } );
						el.setAttribute( css, wBei( startT )[ eig ] );
						continue;
					}
					/* Verlauf(e): gemeinsame Stopp-Struktur, eigener animierter Verlauf */
					const verl = s.map( ( x ) => szene.verlauf( x.w ) ).filter( Boolean );
					const vorlage = verl[ 0 ];
					const lagen = Array.from( new Set( [].concat( ...verl.map( ( v ) => v.stopps.map( ( st ) => st.o ) ) ) ) ).sort( ( a, b ) => a - b );
					const alsVerlauf = ( w ) => {
						if ( w && typeof w === 'object' && w.mischVerlauf ) {
							return w.mischVerlauf;
						}
						const v = szene.verlauf( w );
						if ( v ) {
							return v;
						}
						const f = k.farbeLesen( w ) || [ 0, 0, 0, 0 ];
						return k.farbeAlsVerlauf( f, vorlage );
					};
					const id = 'pa-v-' + pa + '-' + css;
					const v0 = alsVerlauf( wBei( startT )[ eig ] );
					const vel = k.verlaufSchreiben( dok, null, { typ: vorlage.typ, attr: Object.assign( {}, v0.typ === vorlage.typ ? v0.attr : vorlage.attr ), einheiten: vorlage.einheiten, transform: vorlage.transform, ausbreitung: vorlage.ausbreitung, stopps: lagen.map( ( o ) => ( { o, farbe: k.verlaufFarbeBei( v0, o ) } ) ) } );
					vel.id = id;
					defs.appendChild( vel );
					/* Verweis als Attribut und als Inline-Stil (schlägt Klassenregeln aus Illustrator/Inkscape-Stilblöcken);
					   kein SMIL-<set> mit url(): Chrome stellt das falsch dar */
					el.setAttribute( css, 'url(#' + id + ')' );
					el.style.setProperty( css, 'url(#' + id + ')' );
					const sp = [ { eig, spur: s } ];
					const punkte = stuetzpunkte( sp, D );
					const vs = punkte.map( ( p ) => alsVerlauf( wBei( p.z )[ eig ] ) );
					lagen.forEach( ( o, i ) => {
						const farben = vs.map( ( v ) => k.farbeHex( k.verlaufFarbeBei( v, o ) ) );
						const deck = vs.map( ( v ) => k.zahl( k.verlaufFarbeBei( v, o )[ 3 ], 4 ) );
						const stop = vel.children[ i ];
						const a1 = animAusPunkten( dok, 'animate', { attributeName: 'stop-color' }, punkte, farben, projekt, wurzelId, false );
						const a2 = animAusPunkten( dok, 'animate', { attributeName: 'stop-opacity' }, punkte, deck, projekt, wurzelId, false );
						if ( a1 ) {
							stop.appendChild( a1 );
						}
						if ( a2 ) {
							stop.appendChild( a2 );
						}
					} );
					for ( const n of Object.keys( vorlage.attr ) ) {
						const werte = vs.map( ( v ) => k.zahl( parseFloat( v.typ === vorlage.typ ? v.attr[ n ] : vorlage.attr[ n ] ), 5 ) );
						const a = animAusPunkten( dok, 'animate', { attributeName: n }, punkte, werte, projekt, wurzelId, false );
						if ( a ) {
							vel.appendChild( a );
						}
					}
				}

				/* ---- Filter ---- */
				const filterEigs = k.FILTER_SPUREN.filter( ( x ) => spuren[ x ] );
				if ( filterEigs.length ) {
					const f0 = szene.filterSchreiben( pa, wBei( startT ) );
					const id = f0.id;
					f0.removeAttribute( 'data-aufbau' );
					f0.removeAttribute( 'data-pa-fuer' );
					el.style.removeProperty( 'filter' );
					el.setAttribute( 'filter', 'url(#' + id + ')' );
					if ( f0.parentNode !== defs ) {
						defs.appendChild( f0 );
					}
					const sp = filterEigs.map( ( x ) => ( { eig: x, spur: spuren[ x ] } ) );
					const punkte = stuetzpunkte( sp, D, sp.length > 1 );
					const teileListe = punkte.map( ( p ) => k.filterTeile( wBei( p.z ) ) );
					Array.from( f0.children ).forEach( ( prim, i ) => {
						const t0 = teileListe[ 0 ][ i ];
						for ( const n of Object.keys( t0.attr || {} ) ) {
							const werte = teileListe.map( ( tl ) => {
								const v = tl[ i ].attr[ n ];
								return typeof v === 'number' ? k.zahl( v, 4 ) : v;
							} );
							const a = animAusPunkten( dok, 'animate', { attributeName: n }, punkte, werte, projekt, wurzelId, false );
							if ( a ) {
								prim.appendChild( a );
							}
						}
						if ( t0.kanaele ) {
							for ( const func of prim.children ) {
								for ( const n of [ 'slope', 'intercept' ] ) {
									const werte = teileListe.map( ( tl ) => k.zahl( tl[ i ].kanaele[ n ], 4 ) );
									const a = animAusPunkten( dok, 'animate', { attributeName: n }, punkte, werte, projekt, wurzelId, false );
									if ( a ) {
										func.appendChild( a );
									}
								}
							}
						}
					} );
				}
			}

			/* ---- Stroboskop-Abdrücke: statische Kopien, Sichtbarkeit im Takt ----
			   (nur die Kopien anlegen; die animierten Elemente selbst nicht erneut setzen, sonst überdeckt der Inline-Stil die Animation) */
			szene.stroboAnwenden( startT );
			for ( const kopie of Array.from( quelle.querySelectorAll( '[data-pa-kopie]' ) ) ) {
				const pa = kopie.getAttribute( 'data-pa-kopie' );
				const s = projekt.elemente[ pa ].strobo;
				const tz = parseFloat( kopie.getAttribute( 'data-zeit' ) );
				for ( const a of Array.from( kopie.querySelectorAll( 'animate,animateTransform,animateMotion,set' ) ) ) {
					a.remove();
				}
				kopie.style.removeProperty( 'visibility' );
				if ( s.modus !== 'fest' ) {
					const punkte = [ { z: 0, s: '0 0 1 1' }, { z: Math.max( 0, tz - 0.5 ), s: '0 0 1 1' }, { z: D, s: '0 0 1 1' } ];
					const werte = tz <= 0.5 ? [ 'visible', 'visible', 'visible' ] : [ 'hidden', 'visible', 'visible' ];
					const a = animAusPunkten( dok, 'animate', { attributeName: 'visibility' }, punkte, werte, projekt, wurzelId, true );
					if ( a ) {
						kopie.setAttribute( 'visibility', 'hidden' );
						kopie.appendChild( a );
					}
				}
				for ( const n of [ 'data-pa-kopie', 'data-zeit', 'data-sig' ] ) {
					kopie.removeAttribute( n );
				}
			}

			/* ---- Aufräumen ---- */
			for ( const el of [ quelle ].concat( Array.from( quelle.querySelectorAll( '*' ) ) ) ) {
				el.removeAttribute( 'data-pa' );
				el.removeAttribute( 'data-pa-fuer' );
				el.removeAttribute( 'data-aufbau' );
				if ( el.getAttribute( 'style' ) === '' ) {
					el.removeAttribute( 'style' );
				}
			}
			if ( ! defs.children.length ) {
				defs.remove();
			}
			quelle.removeAttribute( 'width' );
			quelle.removeAttribute( 'height' );
			if ( optionen.groesse === 'fest' ) {
				quelle.setAttribute( 'width', String( optionen.breite || arbeit.vb.breite ) );
				quelle.setAttribute( 'height', String( optionen.hoehe || arbeit.vb.hoehe ) );
			}
			if ( projekt.hintergrund ) {
				const r = dok.createElementNS( SVGNS, 'rect' );
				const vb = arbeit.vb;
				r.setAttribute( 'x', vb.x );
				r.setAttribute( 'y', vb.y );
				r.setAttribute( 'width', vb.breite );
				r.setAttribute( 'height', vb.hoehe );
				r.setAttribute( 'fill', projekt.hintergrund );
				quelle.insertBefore( r, defs.parentNode === quelle ? defs.nextSibling : quelle.firstChild );
			}
			if ( projekt.start === 'klick' || projekt.start === 'hover' ) {
				quelle.style.setProperty( 'cursor', 'pointer' );
			}
			if ( projekt.start === 'sichtbar' ) {
				/* Start beim Sichtbarwerden: nur möglich, wenn das SVG direkt in die Seite eingebettet ist (nicht als <img>) */
				const sk = dok.createElementNS( SVGNS, 'script' );
				sk.textContent = '(function(){var s=document.currentScript&&document.currentScript.ownerSVGElement||document.querySelector("svg");if(!s||!window.IntersectionObserver)return;var b=false;new IntersectionObserver(function(e){if(!b&&e[0].isIntersecting){b=true;s.querySelectorAll("animate,animateTransform,animateMotion,set").forEach(function(a){try{a.beginElement()}catch(x){}})}},{threshold:0.3}).observe(s)})();';
				quelle.appendChild( sk );
				hinweise.push( 'sichtbar' );
			}
			if ( optionen.projektEinbetten !== false ) {
				const meta = dok.createElementNS( SVGNS, 'metadata' );
				meta.setAttribute( 'id', 'physikalis-svg-animator' );
				meta.textContent = projektText( projekt );
				quelle.insertBefore( meta, quelle.firstChild );
			}
			const kommentar = dok.createComment( ' Erstellt mit dem SVG-Animator von physikalis.de ' );
			quelle.insertBefore( kommentar, quelle.firstChild );
			let text = new XMLSerializer().serializeToString( quelle );
			text = '<?xml version="1.0" encoding="UTF-8"?>\n' + text;
			return { text, hinweise: Array.from( new Set( hinweise ) ) };
		} finally {
			arbeit.weg();
		}
	}

	/* ------------------------------------------------------------------ */
	/* Projektdatei                                                       */
	/* ------------------------------------------------------------------ */
	function projektText( projekt ) {
		const json = JSON.stringify( projekt );
		/* Base64 (UTF-8), damit keine XML-Sonderzeichen stören */
		return btoa( unescape( encodeURIComponent( json ) ) );
	}
	function projektAusText( text ) {
		return JSON.parse( decodeURIComponent( escape( atob( text.trim() ) ) ) );
	}
	/* Sucht ein eingebettetes Projekt in einer (mit dem Animator erzeugten) SVG-Datei */
	function eingebettetesProjekt( svgText ) {
		const m = svgText.match( /<metadata[^>]*id="physikalis-svg-animator"[^>]*>([^<]+)<\/metadata>/ );
		if ( ! m ) {
			return null;
		}
		try {
			return projektAusText( m[ 1 ] );
		} catch ( e ) {
			return null;
		}
	}

	/* ------------------------------------------------------------------ */
	/* Einzelbilder                                                       */
	/* ------------------------------------------------------------------ */
	/**
	 * Erzeugt einen Bildgeber: zeichne( tMs, leinwand ) malt den Zustand zum Zeitpunkt t auf ein Canvas.
	 */
	function bildGeber( projekt, breite, hoehe, hintergrund ) {
		const arbeit = arbeitsSzene( projekt );
		const { szene, svg, vb } = arbeit;
		svg.setAttribute( 'width', String( breite ) );
		svg.setAttribute( 'height', String( hoehe ) );
		svg.setAttribute( 'preserveAspectRatio', 'xMidYMid meet' );
		const ser = new XMLSerializer();
		async function zeichne( t, leinwand ) {
			szene.anwenden( t );
			const text = ser.serializeToString( svg );
			const url = URL.createObjectURL( new Blob( [ text ], { type: 'image/svg+xml' } ) );
			try {
				const bild = new Image();
				bild.decoding = 'sync';
				await new Promise( ( ok, fehl ) => {
					bild.onload = ok;
					bild.onerror = () => fehl( new Error( 'bild' ) );
					bild.src = url;
				} );
				const c = leinwand.getContext( '2d' );
				c.setTransform( 1, 0, 0, 1, 0, 0 );
				c.clearRect( 0, 0, leinwand.width, leinwand.height );
				const hg = hintergrund != null ? hintergrund : projekt.hintergrund;
				if ( hg ) {
					c.fillStyle = hg;
					c.fillRect( 0, 0, leinwand.width, leinwand.height );
				}
				c.drawImage( bild, 0, 0, leinwand.width, leinwand.height );
			} finally {
				URL.revokeObjectURL( url );
			}
		}
		return { zeichne, weg: () => arbeit.weg(), vb };
	}

	/* Zeitpunkte für eine Bildfolge: eine Wiederholung inkl. Richtung und Tempo */
	function bildZeiten( projekt, fps, wiederholungen = 1 ) {
		const D = Math.max( 1, projekt.dauer );
		const tempo = ( projekt.tempo || 100 ) / 100;
		const r = ( projekt.schleife && projekt.schleife.richtung ) || 'normal';
		const zyklen = ( r === 'alternate' || r === 'alternate-reverse' ? 2 : 1 ) * Math.max( 1, wiederholungen );
		const gesamt = D * zyklen / tempo;
		const n = Math.max( 1, Math.round( gesamt / 1000 * fps ) );
		const zeiten = [];
		for ( let i = 0; i < n; i++ ) {
			const verstrichen = i * 1000 / fps;
			zeiten.push( K().animationsZeit( Object.assign( {}, projekt, { schleife: Object.assign( {}, projekt.schleife, { anzahl: 0 } ) } ), verstrichen ).t );
		}
		return { zeiten, verzoegerung: 1000 / fps };
	}

	function leinwandNeu( b, h ) {
		const c = document.createElement( 'canvas' );
		c.width = b;
		c.height = h;
		return c;
	}

	/**
	 * Gemeinsame Bildfolgen-Ausfuhr.
	 * art: 'gif' | 'apng' | 'webp' | 'png-zip' | 'video'
	 */
	async function bildfolge( projekt, art, o ) {
		const S = ziel;
		const breite = Math.max( 2, Math.round( o.breite ) ), hoehe = Math.max( 2, Math.round( o.hoehe ) );
		const fps = Math.max( 1, Math.min( 60, o.fps || 25 ) );
		const { zeiten, verzoegerung } = bildZeiten( projekt, fps, o.wiederholungen || 1 );
		const transparent = !! o.transparent;
		const geber = bildGeber( projekt, breite, hoehe, transparent ? '' : ( projekt.hintergrund || ( art === 'video' || art === 'gif' && ! transparent ? '#ffffff' : '' ) ) );
		const fort = o.fortschritt || ( () => {} );
		const abbr = o.abbrechen || ( () => false );
		const pruefen = () => {
			if ( abbr() ) {
				const e = new Error( 'abgebrochen' );
				e.name = 'AbortError';
				throw e;
			}
		};
		try {
			if ( art === 'video' ) {
				const geraden = ( v ) => v + ( v % 2 );
				return await S.videoErzeugen( {
					breite: geraden( breite ), hoehe: geraden( hoehe ), fps,
					bitrate: o.bitrate || Math.round( breite * hoehe * fps * 0.15 ),
					anzahl: zeiten.length,
					zeichnen: async ( i, leinwand ) => {
						pruefen();
						await geber.zeichne( zeiten[ i ], leinwand );
					},
					fortschritt: fort, abbrechen: abbr,
				} );
			}
			const lw = leinwandNeu( breite, hoehe );
			const ctx = lw.getContext( '2d', { willReadFrequently: true } );
			const schleife = projekt.schleife && projekt.schleife.anzahl ? projekt.schleife.anzahl : 0;
			if ( art === 'gif' ) {
				const g = new S.GifKodierer( breite, hoehe, { schleife: schleife ? Math.max( 0, schleife - 1 ) || -1 : 0, transparent, dithering: !! o.dithering } );
				for ( let i = 0; i < zeiten.length; i++ ) {
					pruefen();
					await geber.zeichne( zeiten[ i ], lw );
					g.bild( ctx.getImageData( 0, 0, breite, hoehe ).data, verzoegerung );
					fort( ( i + 1 ) / zeiten.length );
					if ( i % 4 === 3 ) {
						await new Promise( ( r ) => setTimeout( r, 0 ) );
					}
				}
				return { blob: new Blob( [ g.fertig() ], { type: 'image/gif' } ), endung: 'gif', mime: 'image/gif' };
			}
			if ( art === 'apng' ) {
				const bilder = [];
				for ( let i = 0; i < zeiten.length; i++ ) {
					pruefen();
					await geber.zeichne( zeiten[ i ], lw );
					bilder.push( { rgba: new Uint8ClampedArray( ctx.getImageData( 0, 0, breite, hoehe ).data ), verzoegerungMs: verzoegerung } );
					fort( 0.8 * ( i + 1 ) / zeiten.length );
				}
				const daten = await S.apngErzeugen( bilder, breite, hoehe, { schleife } );
				fort( 1 );
				return { blob: new Blob( [ daten ], { type: 'image/apng' } ), endung: 'png', mime: 'image/apng' };
			}
			if ( art === 'webp' ) {
				const bilder = [];
				for ( let i = 0; i < zeiten.length; i++ ) {
					pruefen();
					await geber.zeichne( zeiten[ i ], lw );
					const blob = await new Promise( ( r ) => lw.toBlob( r, 'image/webp', o.qualitaet || 0.9 ) );
					if ( ! blob || blob.type !== 'image/webp' ) {
						throw new Error( 'webp-nicht-unterstuetzt' );
					}
					bilder.push( { blob, verzoegerungMs: verzoegerung } );
					fort( 0.9 * ( i + 1 ) / zeiten.length );
				}
				const daten = await S.webpErzeugen( bilder, breite, hoehe, { schleife } );
				fort( 1 );
				return { blob: new Blob( [ daten ], { type: 'image/webp' } ), endung: 'webp', mime: 'image/webp' };
			}
			if ( art === 'png-zip' ) {
				const zip = new S.ZipSchreiber();
				const stellen = String( zeiten.length ).length;
				for ( let i = 0; i < zeiten.length; i++ ) {
					pruefen();
					await geber.zeichne( zeiten[ i ], lw );
					const blob = await new Promise( ( r ) => lw.toBlob( r, 'image/png' ) );
					zip.datei( ( o.name || 'Bild' ) + ' ' + String( i + 1 ).padStart( stellen, '0' ) + '.png', new Uint8Array( await blob.arrayBuffer() ) );
					fort( ( i + 1 ) / zeiten.length );
				}
				return { blob: new Blob( [ zip.fertig() ], { type: 'application/zip' } ), endung: 'zip', mime: 'application/zip' };
			}
			throw new Error( 'unbekannt' );
		} finally {
			geber.weg();
		}
	}

	/* Einzelnes Standbild als PNG */
	async function standbild( projekt, t, breite, hoehe, transparent ) {
		const geber = bildGeber( projekt, breite, hoehe, transparent ? '' : projekt.hintergrund );
		try {
			const lw = leinwandNeu( breite, hoehe );
			await geber.zeichne( t, lw );
			return await new Promise( ( r ) => lw.toBlob( r, 'image/png' ) );
		} finally {
			geber.weg();
		}
	}

	ziel.ausfuhr = { arbeitsSzene, svgMitSmil, projektText, projektAusText, eingebettetesProjekt, bildGeber, bildZeiten, bildfolge, standbild, stuetzpunkte, zyklus };
} )();
