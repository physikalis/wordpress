/*
 * SVG-Animator – Pfad-Geometrie
 *
 * Zweck: Zerlegen und Umrechnen von SVG-Pfaddaten (Attribut d) in kubische
 * Bézierkurven, Angleichen zweier oder mehrerer Formen für das Morphing,
 * Interpolation, Längenmessung, Punkt- und Tangentenabfrage entlang eines
 * Pfades („Bewegung entlang Pfad“), Umrechnung einfacher Formen in Pfade
 * sowie genaue Begrenzungsrahmen.
 *
 * Läuft ohne DOM im Browser und in Node. Keine Fremdbibliotheken.
 *
 * Teil von Physikalis – Werkzeuge, GPL-3.0-or-later
 */
( function () {
	'use strict';

	const ziel = ( globalThis.PhysikalisSVGA = globalThis.PhysikalisSVGA || {} );

	/* ------------------------------------------------------------------
	 * Einstellungen
	 * ------------------------------------------------------------------ */

	const optionen = {
		// Größter Winkel je kubischem Stück bei elliptischen Bögen (Grad).
		// 90° ist der übliche Wert; kleinere Werte erhöhen die Genauigkeit.
		bogenSchrittGrad: 90,
		// Größe des Zwischenspeichers von morphD (Anzahl Paare).
		morphSpeicherGroesse: 256,
		// Mindestzahl der Segmente je Teilpfad beim Angleichen. Mehr Segmente
		// erlauben eine feinere Wahl des Startpunkts (z. B. Quadratecken auf
		// die Diagonalpunkte des Kreises statt Verdrehung um 45°).
		mindestSegmente: 8,
	};

	const EPS = 1e-9;

	/* ------------------------------------------------------------------
	 * 1. Parser
	 * ------------------------------------------------------------------ */

	// Anzahl der Werte je Befehl
	const WERTE_ANZAHL = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
	const ZAHL_MUSTER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;

	/**
	 * Zerlegt einen SVG-Pfad in absolute Befehle.
	 * Bei einem Syntaxfehler wird – wie im SVG-Standard – alles bis zum
	 * Fehler zurückgegeben.
	 * @param {string} d
	 * @returns {{befehl: string, werte: number[]}[]}
	 */
	function zerlegen( d ) {
		const roh = zerlegenRoh( String( d == null ? '' : d ) );
		return absolutMachen( roh );
	}

	function zerlegenRoh( d ) {
		const erg = [];
		const n = d.length;
		let i = 0;

		function leerUeberspringen() {
			while ( i < n ) {
				const c = d.charCodeAt( i );
				// Leerzeichen, Tab, LF, CR, FF, Komma
				if ( c === 32 || c === 9 || c === 10 || c === 13 || c === 12 || c === 44 ) {
					i++;
				} else {
					break;
				}
			}
		}
		function zahlFolgt() {
			leerUeberspringen();
			if ( i >= n ) {
				return false;
			}
			const c = d[ i ];
			return ( c >= '0' && c <= '9' ) || c === '.' || c === '-' || c === '+';
		}
		function zahlLesen() {
			leerUeberspringen();
			ZAHL_MUSTER.lastIndex = i;
			const m = ZAHL_MUSTER.exec( d );
			if ( ! m ) {
				throw new Error( 'Zahl erwartet an Stelle ' + i );
			}
			i = ZAHL_MUSTER.lastIndex;
			return parseFloat( m[ 0 ] );
		}
		function flaggeLesen() {
			leerUeberspringen();
			const c = d[ i ];
			if ( c === '0' || c === '1' ) {
				i++;
				return c === '1' ? 1 : 0;
			}
			throw new Error( 'Bogen-Flagge erwartet an Stelle ' + i );
		}

		let letzter = null;
		try {
			while ( true ) {
				leerUeberspringen();
				if ( i >= n ) {
					break;
				}
				let befehl;
				const c = d[ i ];
				if ( /[MmLlHhVvCcSsQqTtAaZz]/.test( c ) ) {
					befehl = c;
					i++;
				} else if ( letzter && zahlFolgt() && letzter.toUpperCase() !== 'Z' ) {
					// Implizite Wiederholung (nach M/m wird L/l daraus)
					befehl = letzter === 'M' ? 'L' : letzter === 'm' ? 'l' : letzter;
				} else {
					throw new Error( 'Unerwartetes Zeichen „' + c + '“ an Stelle ' + i );
				}
				const gross = befehl.toUpperCase();
				const anzahl = WERTE_ANZAHL[ gross ];
				if ( anzahl === 0 ) {
					erg.push( { befehl, werte: [] } );
					letzter = befehl;
					continue;
				}
				// Erste Gruppe ist Pflicht, weitere sind implizite Wiederholungen
				let ersteGruppe = true;
				while ( ersteGruppe || zahlFolgt() ) {
					const werte = [];
					for ( let k = 0; k < anzahl; k++ ) {
						if ( gross === 'A' && ( k === 3 || k === 4 ) ) {
							werte.push( flaggeLesen() );
						} else {
							werte.push( zahlLesen() );
						}
					}
					let b = befehl;
					if ( ! ersteGruppe ) {
						b = befehl === 'M' ? 'L' : befehl === 'm' ? 'l' : befehl;
					}
					erg.push( { befehl: b, werte } );
					ersteGruppe = false;
				}
				letzter = befehl;
			}
		} catch ( fehler ) {
			// Bis zum Fehler auswerten (SVG-Fehlerbehandlung)
			erg.fehler = fehler.message;
		}
		return erg;
	}

	function absolutMachen( roh ) {
		const erg = [];
		let x = 0, y = 0, sx = 0, sy = 0;
		for ( const { befehl, werte } of roh ) {
			const rel = befehl !== befehl.toUpperCase();
			const B = befehl.toUpperCase();
			const w = werte.slice();
			switch ( B ) {
				case 'M':
					if ( rel ) {
						w[ 0 ] += x; w[ 1 ] += y;
					}
					x = sx = w[ 0 ]; y = sy = w[ 1 ];
					break;
				case 'L':
				case 'T':
					if ( rel ) {
						w[ 0 ] += x; w[ 1 ] += y;
					}
					x = w[ 0 ]; y = w[ 1 ];
					break;
				case 'H':
					if ( rel ) {
						w[ 0 ] += x;
					}
					x = w[ 0 ];
					break;
				case 'V':
					if ( rel ) {
						w[ 0 ] += y;
					}
					y = w[ 0 ];
					break;
				case 'C':
				case 'S':
				case 'Q':
					if ( rel ) {
						for ( let k = 0; k < w.length; k += 2 ) {
							w[ k ] += x; w[ k + 1 ] += y;
						}
					}
					x = w[ w.length - 2 ]; y = w[ w.length - 1 ];
					break;
				case 'A':
					if ( rel ) {
						w[ 5 ] += x; w[ 6 ] += y;
					}
					x = w[ 5 ]; y = w[ 6 ];
					break;
				case 'Z':
					x = sx; y = sy;
					break;
			}
			erg.push( { befehl: B, werte: w } );
		}
		if ( roh.fehler ) {
			erg.fehler = roh.fehler;
		}
		return erg;
	}

	/* ------------------------------------------------------------------
	 * 2. Umrechnung in kubische Bézierkurven
	 * ------------------------------------------------------------------ */

	function gerade( x0, y0, x1, y1 ) {
		const dx = x1 - x0, dy = y1 - y0;
		return [ x0 + dx / 3, y0 + dy / 3, x0 + 2 * dx / 3, y0 + 2 * dy / 3, x1, y1 ];
	}

	function winkelZwischen( ux, uy, vx, vy ) {
		return Math.atan2( ux * vy - uy * vx, ux * vx + uy * vy );
	}

	/**
	 * Elliptischer Bogen nach der SVG-Implementierungsnotiz (F.6.5/F.6.6)
	 * in kubische Stücke mit höchstens optionen.bogenSchrittGrad.
	 */
	function bogenZuKubisch( x1, y1, rx, ry, phiGrad, fA, fS, x2, y2 ) {
		if ( Math.abs( x1 - x2 ) < EPS && Math.abs( y1 - y2 ) < EPS ) {
			return []; // Endpunkte gleich: Bogen entfällt
		}
		rx = Math.abs( rx ); ry = Math.abs( ry );
		if ( rx < EPS || ry < EPS ) {
			return [ gerade( x1, y1, x2, y2 ) ];
		}
		const phi = ( ( phiGrad % 360 ) * Math.PI ) / 180;
		const cos = Math.cos( phi ), sin = Math.sin( phi );
		const dx2 = ( x1 - x2 ) / 2, dy2 = ( y1 - y2 ) / 2;
		const x1s = cos * dx2 + sin * dy2;
		const y1s = -sin * dx2 + cos * dy2;
		// Radien-Korrektur
		const lambda = ( x1s * x1s ) / ( rx * rx ) + ( y1s * y1s ) / ( ry * ry );
		if ( lambda > 1 ) {
			const s = Math.sqrt( lambda );
			rx *= s; ry *= s;
		}
		const rx2 = rx * rx, ry2 = ry * ry;
		const zaehler = rx2 * ry2 - rx2 * y1s * y1s - ry2 * x1s * x1s;
		const nenner = rx2 * y1s * y1s + ry2 * x1s * x1s;
		let faktor = nenner > 0 ? Math.sqrt( Math.max( 0, zaehler / nenner ) ) : 0;
		if ( ( fA ? 1 : 0 ) === ( fS ? 1 : 0 ) ) {
			faktor = -faktor;
		}
		const cxs = ( faktor * rx * y1s ) / ry;
		const cys = ( -faktor * ry * x1s ) / rx;
		const cx = cos * cxs - sin * cys + ( x1 + x2 ) / 2;
		const cy = sin * cxs + cos * cys + ( y1 + y2 ) / 2;
		const ux = ( x1s - cxs ) / rx, uy = ( y1s - cys ) / ry;
		const vx = ( -x1s - cxs ) / rx, vy = ( -y1s - cys ) / ry;
		const theta1 = winkelZwischen( 1, 0, ux, uy );
		let delta = winkelZwischen( ux, uy, vx, vy );
		if ( ! fS && delta > 0 ) {
			delta -= 2 * Math.PI;
		} else if ( fS && delta < 0 ) {
			delta += 2 * Math.PI;
		}
		const schritt = ( Math.max( 1, Math.min( 180, optionen.bogenSchrittGrad ) ) * Math.PI ) / 180;
		const stuecke = Math.max( 1, Math.ceil( Math.abs( delta ) / schritt - 1e-9 ) );
		const d = delta / stuecke;
		const k = ( 4 / 3 ) * Math.tan( d / 4 );
		// Einheitskreis -> Ellipse
		const abb = ( u, v ) => [ cx + rx * cos * u - ry * sin * v, cy + rx * sin * u + ry * cos * v ];
		const erg = [];
		let a = theta1;
		for ( let s = 0; s < stuecke; s++ ) {
			const b = a + d;
			const ca = Math.cos( a ), sa = Math.sin( a ), cb = Math.cos( b ), sb = Math.sin( b );
			const p1 = abb( ca - k * sa, sa + k * ca );
			const p2 = abb( cb + k * sb, sb - k * cb );
			const p3 = s === stuecke - 1 ? [ x2, y2 ] : abb( cb, sb );
			erg.push( [ p1[ 0 ], p1[ 1 ], p2[ 0 ], p2[ 1 ], p3[ 0 ], p3[ 1 ] ] );
			a = b;
		}
		return erg;
	}

	/**
	 * Wandelt einen Pfad (d-String oder Befehlsliste) in Teilpfade aus
	 * kubischen Bézierkurven um.
	 * @returns {{start: number[], segmente: number[][], geschlossen: boolean}[]}
	 */
	function zuKubisch( d ) {
		if ( Array.isArray( d ) && d.length && d[ 0 ] && d[ 0 ].segmente ) {
			return kopieren( d ); // bereits kubisch
		}
		const befehle = Array.isArray( d ) ? d : zerlegen( d );
		const teilpfade = [];
		let tp = null;
		let x = 0, y = 0, sx = 0, sy = 0;
		let letzteC2 = null, letzteQ = null; // für S bzw. T

		function abschliessen() {
			if ( tp && tp.segmente.length ) {
				teilpfade.push( tp );
			}
			tp = null;
		}
		function sicherstellen() {
			if ( ! tp ) {
				tp = { start: [ x, y ], segmente: [], geschlossen: false };
				sx = x; sy = y;
			}
		}

		for ( const { befehl, werte: w } of befehle ) {
			let neuC2 = null, neuQ = null;
			switch ( befehl ) {
				case 'M':
					abschliessen();
					x = sx = w[ 0 ]; y = sy = w[ 1 ];
					tp = { start: [ x, y ], segmente: [], geschlossen: false };
					break;
				case 'L':
					sicherstellen();
					tp.segmente.push( gerade( x, y, w[ 0 ], w[ 1 ] ) );
					x = w[ 0 ]; y = w[ 1 ];
					break;
				case 'H':
					sicherstellen();
					tp.segmente.push( gerade( x, y, w[ 0 ], y ) );
					x = w[ 0 ];
					break;
				case 'V':
					sicherstellen();
					tp.segmente.push( gerade( x, y, x, w[ 0 ] ) );
					y = w[ 0 ];
					break;
				case 'C':
					sicherstellen();
					tp.segmente.push( w.slice( 0, 6 ) );
					neuC2 = [ w[ 2 ], w[ 3 ] ];
					x = w[ 4 ]; y = w[ 5 ];
					break;
				case 'S': {
					sicherstellen();
					const c1x = letzteC2 ? 2 * x - letzteC2[ 0 ] : x;
					const c1y = letzteC2 ? 2 * y - letzteC2[ 1 ] : y;
					tp.segmente.push( [ c1x, c1y, w[ 0 ], w[ 1 ], w[ 2 ], w[ 3 ] ] );
					neuC2 = [ w[ 0 ], w[ 1 ] ];
					x = w[ 2 ]; y = w[ 3 ];
					break;
				}
				case 'Q':
				case 'T': {
					sicherstellen();
					let qx, qy, ex, ey;
					if ( befehl === 'Q' ) {
						qx = w[ 0 ]; qy = w[ 1 ]; ex = w[ 2 ]; ey = w[ 3 ];
					} else {
						qx = letzteQ ? 2 * x - letzteQ[ 0 ] : x;
						qy = letzteQ ? 2 * y - letzteQ[ 1 ] : y;
						ex = w[ 0 ]; ey = w[ 1 ];
					}
					// Exakte Graderhöhung quadratisch -> kubisch
					tp.segmente.push( [
						x + ( 2 / 3 ) * ( qx - x ), y + ( 2 / 3 ) * ( qy - y ),
						ex + ( 2 / 3 ) * ( qx - ex ), ey + ( 2 / 3 ) * ( qy - ey ),
						ex, ey,
					] );
					neuQ = [ qx, qy ];
					x = ex; y = ey;
					break;
				}
				case 'A':
					sicherstellen();
					for ( const s of bogenZuKubisch( x, y, w[ 0 ], w[ 1 ], w[ 2 ], w[ 3 ], w[ 4 ], w[ 5 ], w[ 6 ] ) ) {
						tp.segmente.push( s );
					}
					x = w[ 5 ]; y = w[ 6 ];
					break;
				case 'Z':
					if ( tp ) {
						if ( Math.abs( x - sx ) > EPS || Math.abs( y - sy ) > EPS ) {
							tp.segmente.push( gerade( x, y, sx, sy ) );
						} else if ( tp.segmente.length ) {
							// Endpunkt exakt auf den Start setzen
							const l = tp.segmente[ tp.segmente.length - 1 ];
							l[ 4 ] = sx; l[ 5 ] = sy;
						}
						tp.geschlossen = true;
						abschliessen();
					}
					x = sx; y = sy;
					break;
			}
			letzteC2 = neuC2;
			letzteQ = neuQ;
		}
		abschliessen();
		return teilpfade;
	}

	/* ------------------------------------------------------------------
	 * 3. Ausgabe
	 * ------------------------------------------------------------------ */

	function zahlText( v, stellen ) {
		const f = Math.pow( 10, stellen );
		const r = Math.round( v * f ) / f;
		if ( r === 0 || ! isFinite( r ) ) {
			return '0';
		}
		let s = r.toFixed( stellen );
		if ( s.indexOf( '.' ) >= 0 ) {
			s = s.replace( /0+$/, '' ).replace( /\.$/, '' );
		}
		return s === '-0' ? '0' : s;
	}

	/**
	 * Erzeugt aus Teilpfaden einen d-String mit absoluten M/C/Z-Befehlen.
	 */
	function ausKubisch( teilpfade, stellen = 3 ) {
		const teile = [];
		for ( const tp of teilpfade || [] ) {
			let s = 'M' + zahlText( tp.start[ 0 ], stellen ) + ' ' + zahlText( tp.start[ 1 ], stellen );
			if ( tp.segmente.length ) {
				const z = [];
				for ( const seg of tp.segmente ) {
					for ( let k = 0; k < 6; k++ ) {
						z.push( zahlText( seg[ k ], stellen ) );
					}
				}
				s += 'C' + z.join( ' ' );
			}
			if ( tp.geschlossen ) {
				s += 'Z';
			}
			teile.push( s );
		}
		return teile.join( '' );
	}

	/* ------------------------------------------------------------------
	 * Grundoperationen auf kubischen Segmenten
	 * ------------------------------------------------------------------ */

	function kopieren( teilpfade ) {
		return teilpfade.map( ( tp ) => ( {
			start: tp.start.slice(),
			segmente: tp.segmente.map( ( s ) => s.slice() ),
			geschlossen: !! tp.geschlossen,
		} ) );
	}

	// Anfangspunkt von Segment i eines Teilpfades
	function segAnfang( tp, i ) {
		if ( i === 0 ) {
			return tp.start;
		}
		const s = tp.segmente[ i - 1 ];
		return [ s[ 4 ], s[ 5 ] ];
	}

	function bezPunkt( x0, y0, s, t ) {
		const u = 1 - t;
		const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
		return [ a * x0 + b * s[ 0 ] + c * s[ 2 ] + e * s[ 4 ], a * y0 + b * s[ 1 ] + c * s[ 3 ] + e * s[ 5 ] ];
	}

	function bezAbleitung( x0, y0, s, t ) {
		const u = 1 - t;
		const a = 3 * u * u, b = 6 * u * t, c = 3 * t * t;
		return [
			a * ( s[ 0 ] - x0 ) + b * ( s[ 2 ] - s[ 0 ] ) + c * ( s[ 4 ] - s[ 2 ] ),
			a * ( s[ 1 ] - y0 ) + b * ( s[ 3 ] - s[ 1 ] ) + c * ( s[ 5 ] - s[ 3 ] ),
		];
	}

	// de Casteljau: teilt ein Segment bei t in zwei
	function segTeilen( x0, y0, s, t ) {
		const l = ( a, b ) => a + ( b - a ) * t;
		const x01 = l( x0, s[ 0 ] ), y01 = l( y0, s[ 1 ] );
		const x12 = l( s[ 0 ], s[ 2 ] ), y12 = l( s[ 1 ], s[ 3 ] );
		const x23 = l( s[ 2 ], s[ 4 ] ), y23 = l( s[ 3 ], s[ 5 ] );
		const xa = l( x01, x12 ), ya = l( y01, y12 );
		const xb = l( x12, x23 ), yb = l( y12, y23 );
		const xm = l( xa, xb ), ym = l( ya, yb );
		return [ [ x01, y01, xa, ya, xm, ym ], [ xb, yb, x23, y23, s[ 4 ], s[ 5 ] ] ];
	}

	// Gauß-Legendre-Knoten und -Gewichte auf [-1, 1]
	function glBerechnen( n ) {
		const x = [], w = [];
		for ( let i = 1; i <= n; i++ ) {
			let z = Math.cos( ( Math.PI * ( i - 0.25 ) ) / ( n + 0.5 ) );
			let pp = 0;
			for ( let it = 0; it < 100; it++ ) {
				let p1 = 1, p2 = 0;
				for ( let j = 1; j <= n; j++ ) {
					const p3 = p2;
					p2 = p1;
					p1 = ( ( 2 * j - 1 ) * z * p2 - ( j - 1 ) * p3 ) / j;
				}
				pp = ( n * ( z * p1 - p2 ) ) / ( z * z - 1 );
				const z1 = z;
				z = z1 - p1 / pp;
				if ( Math.abs( z - z1 ) < 1e-15 ) {
					break;
				}
			}
			x.push( z );
			w.push( 2 / ( ( 1 - z * z ) * pp * pp ) );
		}
		return { x, w };
	}
	const GL = glBerechnen( 12 );

	function glLaenge( x0, y0, s, t0, t1 ) {
		const h = ( t1 - t0 ) / 2, m = ( t1 + t0 ) / 2;
		let summe = 0;
		for ( let i = 0; i < GL.x.length; i++ ) {
			const d = bezAbleitung( x0, y0, s, m + h * GL.x[ i ] );
			summe += GL.w[ i ] * Math.hypot( d[ 0 ], d[ 1 ] );
		}
		return summe * h;
	}

	// Adaptive Gauß-Legendre-Integration der Bogenlänge
	function segLaenge( x0, y0, s, t0 = 0, t1 = 1, tiefe = 0, grob = null ) {
		if ( grob === null ) {
			grob = glLaenge( x0, y0, s, t0, t1 );
		}
		const m = ( t0 + t1 ) / 2;
		const l1 = glLaenge( x0, y0, s, t0, m );
		const l2 = glLaenge( x0, y0, s, m, t1 );
		const fein = l1 + l2;
		if ( tiefe >= 14 || Math.abs( fein - grob ) <= 1e-10 * Math.max( 1, fein ) ) {
			return fein;
		}
		return segLaenge( x0, y0, s, t0, m, tiefe + 1, l1 ) + segLaenge( x0, y0, s, m, t1, tiefe + 1, l2 );
	}

	// Schnelle Längenschätzung (Mittel aus Sehne und Kontrollpolygon)
	function segLaengeGrob( x0, y0, s ) {
		const sehne = Math.hypot( s[ 4 ] - x0, s[ 5 ] - y0 );
		const poly = Math.hypot( s[ 0 ] - x0, s[ 1 ] - y0 ) + Math.hypot( s[ 2 ] - s[ 0 ], s[ 3 ] - s[ 1 ] ) + Math.hypot( s[ 4 ] - s[ 2 ], s[ 5 ] - s[ 3 ] );
		return ( sehne + poly ) / 2;
	}

	// Abtastpunkte eines Teilpfades (für Fläche, Schwerpunkt)
	function abtasten( tp, jeSegment = 16 ) {
		const pkt = [ tp.start.slice() ];
		for ( let i = 0; i < tp.segmente.length; i++ ) {
			const a = segAnfang( tp, i );
			for ( let j = 1; j <= jeSegment; j++ ) {
				pkt.push( bezPunkt( a[ 0 ], a[ 1 ], tp.segmente[ i ], j / jeSegment ) );
			}
		}
		return pkt;
	}

	// Vorzeichenbehaftete Fläche und Schwerpunkt (als geschlossen gedacht)
	function flaecheUndSchwerpunkt( tp ) {
		const p = abtasten( tp );
		let a = 0, cx = 0, cy = 0, mx = 0, my = 0;
		for ( let i = 0; i < p.length; i++ ) {
			const [ x1, y1 ] = p[ i ];
			const [ x2, y2 ] = p[ ( i + 1 ) % p.length ];
			const k = x1 * y2 - x2 * y1;
			a += k;
			cx += ( x1 + x2 ) * k;
			cy += ( y1 + y2 ) * k;
			mx += x1; my += y1;
		}
		a /= 2;
		mx /= p.length; my /= p.length;
		// Bezugsgröße für „Fläche praktisch null“
		let laenge = 0;
		for ( let i = 1; i < p.length; i++ ) {
			laenge += Math.hypot( p[ i ][ 0 ] - p[ i - 1 ][ 0 ], p[ i ][ 1 ] - p[ i - 1 ][ 1 ] );
		}
		if ( Math.abs( a ) > 1e-6 * Math.max( 1e-12, laenge * laenge ) ) {
			return { flaeche: a, schwerpunkt: [ cx / ( 6 * a ), cy / ( 6 * a ) ], laenge };
		}
		return { flaeche: a, schwerpunkt: [ mx, my ], laenge };
	}

	function umkehren( tp ) {
		const n = tp.segmente.length;
		if ( ! n ) {
			return { start: tp.start.slice(), segmente: [], geschlossen: tp.geschlossen };
		}
		const letzte = tp.segmente[ n - 1 ];
		const segmente = [];
		for ( let j = n - 1; j >= 0; j-- ) {
			const s = tp.segmente[ j ];
			const a = segAnfang( tp, j );
			segmente.push( [ s[ 2 ], s[ 3 ], s[ 0 ], s[ 1 ], a[ 0 ], a[ 1 ] ] );
		}
		const start = tp.geschlossen ? tp.start.slice() : [ letzte[ 4 ], letzte[ 5 ] ];
		if ( tp.geschlossen ) {
			segmente[ n - 1 ][ 4 ] = start[ 0 ];
			segmente[ n - 1 ][ 5 ] = start[ 1 ];
		}
		return { start, segmente, geschlossen: tp.geschlossen };
	}

	// Zyklische Verschiebung: neuer Start ist der Anfang von Segment k
	function rotieren( tp, k ) {
		const n = tp.segmente.length;
		if ( ! n || k % n === 0 ) {
			return { start: tp.start.slice(), segmente: tp.segmente.map( ( s ) => s.slice() ), geschlossen: tp.geschlossen };
		}
		k = ( ( k % n ) + n ) % n;
		const start = segAnfang( tp, k ).slice();
		const segmente = [];
		for ( let i = 0; i < n; i++ ) {
			segmente.push( tp.segmente[ ( i + k ) % n ].slice() );
		}
		return { start, segmente, geschlossen: tp.geschlossen };
	}

	// Teilt die längsten Segmente, bis der Teilpfad ziel Segmente hat
	function segmenteAuffuellen( tp, zielAnzahl ) {
		const segs = tp.segmente.map( ( s ) => s.slice() );
		if ( ! segs.length ) {
			return { start: tp.start.slice(), segmente: segs, geschlossen: tp.geschlossen };
		}
		const anf = [];
		const laengen = [];
		let x = tp.start[ 0 ], y = tp.start[ 1 ];
		for ( const s of segs ) {
			anf.push( [ x, y ] );
			laengen.push( segLaengeGrob( x, y, s ) );
			x = s[ 4 ]; y = s[ 5 ];
		}
		while ( segs.length < zielAnzahl ) {
			let best = 0;
			for ( let i = 1; i < laengen.length; i++ ) {
				if ( laengen[ i ] > laengen[ best ] + 1e-12 ) {
					best = i;
				}
			}
			const a = anf[ best ];
			const [ s1, s2 ] = segTeilen( a[ 0 ], a[ 1 ], segs[ best ], 0.5 );
			segs.splice( best, 1, s1, s2 );
			anf.splice( best + 1, 0, [ s1[ 4 ], s1[ 5 ] ] );
			laengen.splice( best, 1, segLaengeGrob( a[ 0 ], a[ 1 ], s1 ), segLaengeGrob( s1[ 4 ], s1[ 5 ], s2 ) );
		}
		return { start: tp.start.slice(), segmente: segs, geschlossen: tp.geschlossen };
	}

	// Zusammengefallener Teilpfad (alle Punkte im Punkt p)
	function punktTeilpfad( p, anzahl, geschlossen ) {
		const segmente = [];
		for ( let i = 0; i < anzahl; i++ ) {
			segmente.push( [ p[ 0 ], p[ 1 ], p[ 0 ], p[ 1 ], p[ 0 ], p[ 1 ] ] );
		}
		return { start: [ p[ 0 ], p[ 1 ] ], segmente, geschlossen };
	}

	/* ------------------------------------------------------------------
	 * 4. Angleichen (Morphing)
	 * ------------------------------------------------------------------ */

	function alsKubisch( f ) {
		if ( typeof f === 'string' ) {
			return zuKubisch( f );
		}
		if ( Array.isArray( f ) ) {
			if ( ! f.length ) {
				return [];
			}
			if ( f[ 0 ] && f[ 0 ].segmente ) {
				return kopieren( f );
			}
			return zuKubisch( f ); // Befehlsliste
		}
		return [];
	}

	// Kosten der Zuordnung zweier gleich langer Teilpfade bei Verschiebung k
	function zuordnungsKosten( pa, pb, n, k ) {
		let summe = 0;
		for ( let i = 0; i < n; i++ ) {
			const a = pa[ i ], b = pb[ ( i + k ) % n ];
			for ( let j = 0; j < 6; j++ ) {
				const d = a[ j ] - b[ j ];
				summe += d * d;
			}
		}
		return summe;
	}

	/**
	 * Sucht für B die beste Startverschiebung (nur geschlossen) und
	 * Umlaufrichtung (falls erlaubt) relativ zu A.
	 * @returns {{tp: object, kosten: number, umgekehrt: boolean}}
	 */
	function besteLage( tpA, tpB, richtungErlaubt ) {
		const n = tpA.segmente.length;
		const kandidaten = richtungErlaubt ? [ false, true ] : [ false ];
		let best = null;
		for ( const umk of kandidaten ) {
			const b = umk ? umkehren( tpB ) : tpB;
			const verschiebungen = tpA.geschlossen && tpB.geschlossen ? n : 1;
			for ( let k = 0; k < verschiebungen; k++ ) {
				const kosten = zuordnungsKosten( tpA.segmente, b.segmente, n, k );
				if ( ! best || kosten < best.kosten - 1e-9 ) {
					best = { b, k, kosten, umgekehrt: umk };
				}
			}
		}
		return { tp: rotieren( best.b, best.k ), kosten: best.kosten, umgekehrt: best.umgekehrt };
	}

	function sortierReihenfolge( tps ) {
		const info = tps.map( ( tp, i ) => {
			const f = flaecheUndSchwerpunkt( tp );
			return { i, flaeche: Math.abs( f.flaeche ), laenge: f.laenge, schwerpunkt: f.schwerpunkt };
		} );
		const sortiert = info.slice().sort( ( a, b ) => ( b.flaeche - a.flaeche ) || ( b.laenge - a.laenge ) );
		return { info, sortiert };
	}

	/**
	 * Gleicht zwei Formen so an, dass sie zahlenweise interpoliert werden
	 * können. Die Reihenfolge der Teilpfade von A bleibt erhalten.
	 * @param dA, dB d-String, Befehlsliste oder Teilpfade
	 * @param {object} [opt] richtung: 'paarweise' (Standard, Umlaufrichtung
	 *   je Teilpfad frei), 'gemeinsam' (B wird ganz oder gar nicht umgekehrt –
	 *   erhält das Aussehen bei fill-rule nonzero), 'fest' (nie umkehren)
	 * @returns {[object[], object[]]}
	 */
	function angleichen( dA, dB, opt = {} ) {
		const richtung = opt.richtung || 'paarweise';
		const A = alsKubisch( dA );
		const B = alsKubisch( dB );
		if ( ! A.length && ! B.length ) {
			return [ [], [] ];
		}
		const sa = sortierReihenfolge( A );
		const sb = sortierReihenfolge( B );

		// Paare bilden: Rang i in A mit Rang i in B
		const anzahl = Math.max( A.length, B.length );
		const paarVonA = new Array( A.length );
		const extra = [];
		for ( let r = 0; r < anzahl; r++ ) {
			const ea = sa.sortiert[ r ], eb = sb.sortiert[ r ];
			const paar = {
				a: ea ? A[ ea.i ] : null,
				b: eb ? B[ eb.i ] : null,
				spA: ea ? ea.schwerpunkt : null,
				spB: eb ? eb.schwerpunkt : null,
			};
			if ( ea ) {
				paarVonA[ ea.i ] = paar;
			} else {
				extra.push( paar );
			}
		}
		const geordnet = paarVonA.concat( extra );

		// Struktur je Paar angleichen
		for ( const p of geordnet ) {
			if ( ! p.a ) {
				p.a = punktTeilpfad( p.spB, p.b.segmente.length, p.b.geschlossen );
				p.b = kopieren( [ p.b ] )[ 0 ];
				continue;
			}
			if ( ! p.b ) {
				p.b = punktTeilpfad( p.spA, p.a.segmente.length, p.a.geschlossen );
				p.a = kopieren( [ p.a ] )[ 0 ];
				continue;
			}
			let a = p.a, b = p.b;
			// Unterschiedlich geschlossen: beide offen (geometrisch bleibt die
			// Schließgerade als Segment erhalten)
			if ( a.geschlossen !== b.geschlossen ) {
				a = { start: a.start, segmente: a.segmente, geschlossen: false };
				b = { start: b.start, segmente: b.segmente, geschlossen: false };
			}
			const n = Math.max( a.segmente.length, b.segmente.length, opt.mindestSegmente ?? optionen.mindestSegmente );
			p.a = segmenteAuffuellen( a, n );
			p.b = segmenteAuffuellen( b, n );
		}

		// Lage (Startpunkt, Richtung) von B optimieren
		const listeA = geordnet.map( ( p ) => p.a );
		return [ listeA, lageAnpassen( listeA, geordnet.map( ( p ) => p.b ), richtung ) ];
	}

	/**
	 * Optimiert Startpunkt (geschlossene Teilpfade) und Umlaufrichtung der
	 * Teilpfade von B gegenüber den gleich strukturierten Teilpfaden von A.
	 */
	function lageAnpassen( listeA, listeB, richtung ) {
		if ( richtung === 'gemeinsam' ) {
			let summeNormal = 0, summeUmgekehrt = 0;
			const normal = [], umgekehrt = [];
			for ( let i = 0; i < listeA.length; i++ ) {
				const l1 = besteLage( listeA[ i ], listeB[ i ], false );
				const l2 = besteLage( listeA[ i ], umkehren( listeB[ i ] ), false );
				normal.push( l1.tp ); umgekehrt.push( l2.tp );
				summeNormal += l1.kosten; summeUmgekehrt += l2.kosten;
			}
			return summeUmgekehrt < summeNormal - 1e-9 ? umgekehrt : normal;
		}
		return listeA.map( ( a, i ) => besteLage( a, listeB[ i ], richtung !== 'fest' ).tp );
	}

	function gleicheStruktur( a, b ) {
		if ( ! a || ! b || a.length !== b.length ) {
			return false;
		}
		for ( let i = 0; i < a.length; i++ ) {
			if ( a[ i ].segmente.length !== b[ i ].segmente.length || !! a[ i ].geschlossen !== !! b[ i ].geschlossen ) {
				return false;
			}
		}
		return true;
	}

	/**
	 * Gleicht beliebig viele Formen an eine gemeinsame Struktur an
	 * (Morph-Schlüsselbilder einer Spur).
	 * @returns {object[][]} je Form die Teilpfade, alle gleich strukturiert
	 */
	function angleichenViele( liste, opt = {} ) {
		const formen = ( liste || [] ).map( alsKubisch );
		if ( formen.length === 0 ) {
			return [];
		}
		if ( formen.length === 1 ) {
			return [ formen[ 0 ] ];
		}
		// Referenz: die meisten Teilpfade, dann die meisten Segmente
		const segSumme = ( f ) => f.reduce( ( s, tp ) => s + tp.segmente.length, 0 );
		let ri = 0;
		for ( let i = 1; i < formen.length; i++ ) {
			const a = formen[ i ], r = formen[ ri ];
			if ( a.length > r.length || ( a.length === r.length && segSumme( a ) > segSumme( r ) ) ) {
				ri = i;
			}
		}
		// Durchgang 1: Referenz um die Feinheit aller anderen erweitern
		let ref = formen[ ri ];
		for ( let i = 0; i < formen.length; i++ ) {
			if ( i !== ri ) {
				ref = angleichen( ref, formen[ i ], opt )[ 0 ];
			}
		}
		// Durchgang 2: alle an die endgültige Referenz anpassen
		const erg = new Array( formen.length );
		for ( let i = 0; i < formen.length; i++ ) {
			if ( i === ri ) {
				continue;
			}
			const [ r2, f2 ] = angleichen( ref, formen[ i ], opt );
			if ( ! gleicheStruktur( r2, ref ) ) {
				// Sollte nicht vorkommen; dann Referenz nachziehen und von vorn
				ref = r2;
				i = -1;
				continue;
			}
			erg[ i ] = f2;
		}
		erg[ ri ] = ref;
		// Kette: jedes Schlüsselbild an seinen Vorgänger anlegen (Startpunkt,
		// Richtung), damit auch zwischen benachbarten Formen nichts verdreht.
		// Die Struktur bleibt dabei unverändert.
		for ( let i = 1; i < erg.length; i++ ) {
			erg[ i ] = lageAnpassen( erg[ i - 1 ], erg[ i ], opt.richtung || 'paarweise' );
		}
		for ( let i = 0; i < erg.length; i++ ) {
			if ( ! gleicheStruktur( erg[ i ], ref ) ) {
				throw new Error( 'angleichenViele: Struktur ungleich bei Form ' + i );
			}
		}
		return erg;
	}

	/* ------------------------------------------------------------------
	 * 6. Mischen
	 * ------------------------------------------------------------------ */

	function mischen( teilpfadeA, teilpfadeB, t ) {
		if ( ! gleicheStruktur( teilpfadeA, teilpfadeB ) ) {
			throw new Error( 'mischen: Teilpfade haben unterschiedliche Struktur' );
		}
		const u = 1 - t;
		const erg = new Array( teilpfadeA.length );
		for ( let i = 0; i < teilpfadeA.length; i++ ) {
			const a = teilpfadeA[ i ], b = teilpfadeB[ i ];
			const segmente = new Array( a.segmente.length );
			for ( let j = 0; j < a.segmente.length; j++ ) {
				const sa = a.segmente[ j ], sb = b.segmente[ j ];
				segmente[ j ] = [
					u * sa[ 0 ] + t * sb[ 0 ], u * sa[ 1 ] + t * sb[ 1 ],
					u * sa[ 2 ] + t * sb[ 2 ], u * sa[ 3 ] + t * sb[ 3 ],
					u * sa[ 4 ] + t * sb[ 4 ], u * sa[ 5 ] + t * sb[ 5 ],
				];
			}
			erg[ i ] = {
				start: [ u * a.start[ 0 ] + t * b.start[ 0 ], u * a.start[ 1 ] + t * b.start[ 1 ] ],
				segmente,
				geschlossen: a.geschlossen,
			};
		}
		return erg;
	}

	const morphSpeicher = new Map();

	function morphD( dA, dB, t, stellen = 3 ) {
		const schluessel = dA + '|' + dB;
		let paar = morphSpeicher.get( schluessel );
		if ( ! paar ) {
			paar = angleichen( dA, dB );
			morphSpeicher.set( schluessel, paar );
			if ( morphSpeicher.size > optionen.morphSpeicherGroesse ) {
				morphSpeicher.delete( morphSpeicher.keys().next().value );
			}
		}
		if ( t <= 0 ) {
			return ausKubisch( paar[ 0 ], stellen );
		}
		if ( t >= 1 ) {
			return ausKubisch( paar[ 1 ], stellen );
		}
		return ausKubisch( mischen( paar[ 0 ], paar[ 1 ], t ), stellen );
	}

	/* ------------------------------------------------------------------
	 * 7. Länge, Punkt und Tangente entlang des Pfades
	 * ------------------------------------------------------------------ */

	// Liste aller Segmente mit Anfangspunkt und Länge
	function segmentListe( d ) {
		const tps = alsKubisch( d );
		const liste = [];
		let gesamt = 0;
		for ( let ti = 0; ti < tps.length; ti++ ) {
			const tp = tps[ ti ];
			for ( let i = 0; i < tp.segmente.length; i++ ) {
				const a = segAnfang( tp, i );
				const s = tp.segmente[ i ];
				const l = segLaenge( a[ 0 ], a[ 1 ], s );
				liste.push( { x0: a[ 0 ], y0: a[ 1 ], s, laenge: l, beginn: gesamt, teilpfad: ti } );
				gesamt += l;
			}
		}
		return { tps, liste, gesamt };
	}

	function laenge( d ) {
		return segmentListe( d ).gesamt;
	}

	function tangentenWinkel( x0, y0, s, t ) {
		let d = bezAbleitung( x0, y0, s, t );
		if ( Math.hypot( d[ 0 ], d[ 1 ] ) < 1e-12 ) {
			const p1 = bezPunkt( x0, y0, s, Math.min( 1, t + 1e-4 ) );
			const p0 = bezPunkt( x0, y0, s, Math.max( 0, t - 1e-4 ) );
			d = [ p1[ 0 ] - p0[ 0 ], p1[ 1 ] - p0[ 1 ] ];
			if ( Math.hypot( d[ 0 ], d[ 1 ] ) < 1e-15 ) {
				d = [ s[ 4 ] - x0, s[ 5 ] - y0 ];
			}
		}
		return ( Math.atan2( d[ 1 ], d[ 0 ] ) * 180 ) / Math.PI;
	}

	// Parameter t, bei dem die Teillänge rest erreicht ist (Newton + Bisektion)
	function parameterBeiLaenge( x0, y0, s, rest, gesamt ) {
		if ( gesamt <= 0 ) {
			return 0;
		}
		let lo = 0, hi = 1, t = rest / gesamt;
		for ( let it = 0; it < 40; it++ ) {
			const f = segLaenge( x0, y0, s, 0, t ) - rest;
			if ( Math.abs( f ) < 1e-9 * Math.max( 1, gesamt ) ) {
				break;
			}
			if ( f > 0 ) {
				hi = t;
			} else {
				lo = t;
			}
			const d = bezAbleitung( x0, y0, s, t );
			const v = Math.hypot( d[ 0 ], d[ 1 ] );
			let tn = v > 1e-12 ? t - f / v : ( lo + hi ) / 2;
			if ( ! ( tn > lo && tn < hi ) ) {
				tn = ( lo + hi ) / 2;
			}
			t = tn;
		}
		return t;
	}

	/**
	 * Punkt bei einem Längenanteil (0 … 1) des Gesamtpfades.
	 * @returns {{x: number, y: number, winkel: number}} Winkel der Tangente in Grad
	 */
	function punktBei( d, anteil ) {
		const { tps, liste, gesamt } = segmentListe( d );
		if ( ! liste.length ) {
			const p = tps.length ? tps[ 0 ].start : [ 0, 0 ];
			return { x: p[ 0 ], y: p[ 1 ], winkel: 0 };
		}
		const a = Math.min( 1, Math.max( 0, +anteil || 0 ) );
		const zielL = a * gesamt;
		let e = liste[ liste.length - 1 ];
		for ( const s of liste ) {
			if ( zielL <= s.beginn + s.laenge ) {
				e = s;
				break;
			}
		}
		const t = Math.min( 1, Math.max( 0, parameterBeiLaenge( e.x0, e.y0, e.s, zielL - e.beginn, e.laenge ) ) );
		const p = bezPunkt( e.x0, e.y0, e.s, t );
		return { x: p[ 0 ], y: p[ 1 ], winkel: tangentenWinkel( e.x0, e.y0, e.s, t ) };
	}

	function winkelMischen( a0, a1, f ) {
		const diff = ( ( ( a1 - a0 ) % 360 ) + 540 ) % 360 - 180;
		let w = a0 + diff * f;
		w = ( ( w % 360 ) + 360 ) % 360;
		return w > 180 ? w - 360 : w;
	}

	/**
	 * Vorberechnete Längentabelle für schnelle wiederholte Abfragen.
	 * @returns {{laenge: number, anzahl: number, bei: function(number): {x, y, winkel}}}
	 */
	function pfadTabelle( d, n = 400 ) {
		const { tps, liste, gesamt } = segmentListe( d );
		const S = [], X = [], Y = [], W = [];
		if ( ! liste.length ) {
			const p = tps.length ? tps[ 0 ].start : [ 0, 0 ];
			return { laenge: 0, anzahl: 1, bei: () => ( { x: p[ 0 ], y: p[ 1 ], winkel: 0 } ) };
		}
		let letzterTp = -1;
		for ( const e of liste ) {
			const k = Math.max( 1, Math.ceil( ( n * e.laenge ) / ( gesamt || 1 ) ) );
			let s = e.beginn;
			let tAlt = 0;
			// Erster Punkt des Segments nur am Teilpfadanfang (sonst doppelt)
			const ab = e.teilpfad !== letzterTp ? 0 : 1;
			if ( ab === 1 ) {
				// Winkel am Segmentanfang aktualisieren (Ecke)
				W[ W.length - 1 ] = tangentenWinkel( e.x0, e.y0, e.s, 0 );
			}
			for ( let j = ab; j <= k; j++ ) {
				const t = j / k;
				if ( j > 0 ) {
					s += segLaenge( e.x0, e.y0, e.s, tAlt, t );
				}
				const p = bezPunkt( e.x0, e.y0, e.s, t );
				S.push( j === k ? e.beginn + e.laenge : s );
				X.push( p[ 0 ] ); Y.push( p[ 1 ] );
				W.push( tangentenWinkel( e.x0, e.y0, e.s, t ) );
				tAlt = t;
			}
			letzterTp = e.teilpfad;
		}
		const m = S.length;
		function bei( anteil ) {
			const a = Math.min( 1, Math.max( 0, +anteil || 0 ) );
			const zielL = a * gesamt;
			let lo = 0, hi = m - 1;
			while ( hi - lo > 1 ) {
				const mi = ( lo + hi ) >> 1;
				if ( S[ mi ] <= zielL ) {
					lo = mi;
				} else {
					hi = mi;
				}
			}
			const ds = S[ hi ] - S[ lo ];
			const f = ds > 1e-12 ? Math.min( 1, Math.max( 0, ( zielL - S[ lo ] ) / ds ) ) : 1;
			return {
				x: X[ lo ] + ( X[ hi ] - X[ lo ] ) * f,
				y: Y[ lo ] + ( Y[ hi ] - Y[ lo ] ) * f,
				winkel: winkelMischen( W[ lo ], W[ hi ], f ),
			};
		}
		return { laenge: gesamt, anzahl: m, bei };
	}

	/* ------------------------------------------------------------------
	 * 8. Einfache Formen als Pfad
	 * ------------------------------------------------------------------ */

	function z6( v ) {
		return zahlText( v, 6 );
	}

	function rechteckZuPfad( x, y, b, h, rx, ry ) {
		x = +x || 0; y = +y || 0; b = +b || 0; h = +h || 0;
		const rxGesetzt = rx !== undefined && rx !== null && rx !== '' && ! isNaN( +rx );
		const ryGesetzt = ry !== undefined && ry !== null && ry !== '' && ! isNaN( +ry );
		rx = rxGesetzt ? Math.abs( +rx ) : null;
		ry = ryGesetzt ? Math.abs( +ry ) : null;
		if ( rx === null && ry !== null ) {
			rx = ry;
		}
		if ( ry === null && rx !== null ) {
			ry = rx;
		}
		rx = Math.min( rx || 0, Math.abs( b ) / 2 );
		ry = Math.min( ry || 0, Math.abs( h ) / 2 );
		if ( rx <= 0 || ry <= 0 ) {
			return 'M' + z6( x ) + ' ' + z6( y ) + 'H' + z6( x + b ) + 'V' + z6( y + h ) + 'H' + z6( x ) + 'Z';
		}
		const bg = ( ex, ey ) => 'A' + z6( rx ) + ' ' + z6( ry ) + ' 0 0 1 ' + z6( ex ) + ' ' + z6( ey );
		return (
			'M' + z6( x + rx ) + ' ' + z6( y ) +
			'H' + z6( x + b - rx ) + bg( x + b, y + ry ) +
			'V' + z6( y + h - ry ) + bg( x + b - rx, y + h ) +
			'H' + z6( x + rx ) + bg( x, y + h - ry ) +
			'V' + z6( y + ry ) + bg( x + rx, y ) + 'Z'
		);
	}

	function ellipseZuPfad( cx, cy, rx, ry ) {
		cx = +cx || 0; cy = +cy || 0;
		rx = Math.abs( +rx || 0 );
		ry = ry === undefined || ry === null ? rx : Math.abs( +ry || 0 );
		const bg = ( ex, ey ) => 'A' + z6( rx ) + ' ' + z6( ry ) + ' 0 0 1 ' + z6( ex ) + ' ' + z6( ey );
		return (
			'M' + z6( cx + rx ) + ' ' + z6( cy ) +
			bg( cx, cy + ry ) + bg( cx - rx, cy ) + bg( cx, cy - ry ) + bg( cx + rx, cy ) + 'Z'
		);
	}

	function linieZuPfad( x1, y1, x2, y2 ) {
		return 'M' + z6( +x1 || 0 ) + ' ' + z6( +y1 || 0 ) + 'L' + z6( +x2 || 0 ) + ' ' + z6( +y2 || 0 );
	}

	function polyZuPfad( punkte, geschlossen = false ) {
		let zahlen;
		if ( Array.isArray( punkte ) ) {
			zahlen = [].concat( ...punkte.map( ( p ) => ( Array.isArray( p ) ? p : [ p.x, p.y ] ) ) ).map( Number );
		} else {
			zahlen = ( String( punkte || '' ).match( /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g ) || [] ).map( Number );
		}
		if ( zahlen.length < 2 ) {
			return '';
		}
		let d = 'M' + z6( zahlen[ 0 ] ) + ' ' + z6( zahlen[ 1 ] );
		for ( let i = 2; i + 1 < zahlen.length; i += 2 ) {
			d += 'L' + z6( zahlen[ i ] ) + ' ' + z6( zahlen[ i + 1 ] );
		}
		return geschlossen ? d + 'Z' : d;
	}

	/* ------------------------------------------------------------------
	 * 9. Begrenzungsrahmen
	 * ------------------------------------------------------------------ */

	// Nullstellen von a t² + b t + c in (0, 1)
	function quadNullstellen( a, b, c ) {
		const erg = [];
		if ( Math.abs( a ) < 1e-12 ) {
			if ( Math.abs( b ) > 1e-12 ) {
				erg.push( -c / b );
			}
		} else {
			const disk = b * b - 4 * a * c;
			if ( disk >= 0 ) {
				const w = Math.sqrt( disk );
				erg.push( ( -b + w ) / ( 2 * a ), ( -b - w ) / ( 2 * a ) );
			}
		}
		return erg.filter( ( t ) => t > 0 && t < 1 );
	}

	function grenzen( d ) {
		const tps = alsKubisch( d );
		let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
		const nehmen = ( x, y ) => {
			if ( x < minX ) {
				minX = x;
			}
			if ( x > maxX ) {
				maxX = x;
			}
			if ( y < minY ) {
				minY = y;
			}
			if ( y > maxY ) {
				maxY = y;
			}
		};
		for ( const tp of tps ) {
			nehmen( tp.start[ 0 ], tp.start[ 1 ] );
			for ( let i = 0; i < tp.segmente.length; i++ ) {
				const [ x0, y0 ] = segAnfang( tp, i );
				const s = tp.segmente[ i ];
				nehmen( s[ 4 ], s[ 5 ] );
				// Ableitung/3 = a t² + b t + c je Koordinate
				const ts = quadNullstellen( -x0 + 3 * s[ 0 ] - 3 * s[ 2 ] + s[ 4 ], 2 * ( x0 - 2 * s[ 0 ] + s[ 2 ] ), s[ 0 ] - x0 )
					.concat( quadNullstellen( -y0 + 3 * s[ 1 ] - 3 * s[ 3 ] + s[ 5 ], 2 * ( y0 - 2 * s[ 1 ] + s[ 3 ] ), s[ 1 ] - y0 ) );
				for ( const t of ts ) {
					const p = bezPunkt( x0, y0, s, t );
					nehmen( p[ 0 ], p[ 1 ] );
				}
			}
		}
		if ( minX === Infinity ) {
			return { x: 0, y: 0, breite: 0, hoehe: 0 };
		}
		return { x: minX, y: minY, breite: maxX - minX, hoehe: maxY - minY };
	}

	/* ------------------------------------------------------------------
	 * Veröffentlichen
	 * ------------------------------------------------------------------ */

	ziel.pfade = {
		optionen,
		zerlegen,
		zuKubisch,
		ausKubisch,
		angleichen,
		angleichenViele,
		gleicheStruktur,
		mischen,
		morphD,
		laenge,
		punktBei,
		pfadTabelle,
		rechteckZuPfad,
		ellipseZuPfad,
		linieZuPfad,
		polyZuPfad,
		grenzen,
		// Hilfsfunktionen für andere Module
		hilfen: {
			bezPunkt,
			bezAbleitung,
			segTeilen,
			segLaenge,
			umkehren,
			rotieren,
			flaecheUndSchwerpunkt,
			zahlText,
			bogenZuKubisch,
		},
	};
}() );
