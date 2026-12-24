/**
 * SVG-Animator – Kern: Datenmodell, Übergänge (Easing), Auswertung zu einem Zeitpunkt,
 * Anwenden auf das SVG, Einlesen von SVG-Dateien und SVGator-CSS-Animationen.
 *
 * Modell (projekt):
 *   { version, svg (Quelltext mit data-pa-Kennungen), dauer (ms), schleife: { anzahl (0 = endlos), richtung, fuellung },
 *     tempo (%), start ('laden'|'klick'|'hover'|'sichtbar'), hintergrund, elemente: { <pa>: { anker: [x,y], spuren: { <eigenschaft>: [ { t, w, e, ey } ] }, bahn, strobo } } }
 *   t = Zeit in ms, w = Wert, e = Übergang zum nächsten Schlüsselbild, ey = eigener Übergang der y-Richtung (nur Position).
 *
 * Teil von Physikalis – Werkzeuge, GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';

	const ziel = ( globalThis.PhysikalisSVGA = globalThis.PhysikalisSVGA || {} );
	const SVGNS = 'http://www.w3.org/2000/svg';
	const XLINK = 'http://www.w3.org/1999/xlink';

	/* ------------------------------------------------------------------ */
	/* Mathematik: 2D-Matrizen [a,b,c,d,e,f] wie in SVG                     */
	/* ------------------------------------------------------------------ */
	const M = {
		eins: () => [ 1, 0, 0, 1, 0, 0 ],
		mal( m, n ) {
			return [
				m[ 0 ] * n[ 0 ] + m[ 2 ] * n[ 1 ],
				m[ 1 ] * n[ 0 ] + m[ 3 ] * n[ 1 ],
				m[ 0 ] * n[ 2 ] + m[ 2 ] * n[ 3 ],
				m[ 1 ] * n[ 2 ] + m[ 3 ] * n[ 3 ],
				m[ 0 ] * n[ 4 ] + m[ 2 ] * n[ 5 ] + m[ 4 ],
				m[ 1 ] * n[ 4 ] + m[ 3 ] * n[ 5 ] + m[ 5 ],
			];
		},
		inv( m ) {
			const det = m[ 0 ] * m[ 3 ] - m[ 1 ] * m[ 2 ] || 1e-12;
			return [ m[ 3 ] / det, -m[ 1 ] / det, -m[ 2 ] / det, m[ 0 ] / det,
				( m[ 2 ] * m[ 5 ] - m[ 3 ] * m[ 4 ] ) / det, ( m[ 1 ] * m[ 4 ] - m[ 0 ] * m[ 5 ] ) / det ];
		},
		punkt: ( m, x, y ) => [ m[ 0 ] * x + m[ 2 ] * y + m[ 4 ], m[ 1 ] * x + m[ 3 ] * y + m[ 5 ] ],
		verschiebung: ( x, y ) => [ 1, 0, 0, 1, x, y ],
		drehung( g ) {
			const r = g * Math.PI / 180, c = Math.cos( r ), s = Math.sin( r );
			return [ c, s, -s, c, 0, 0 ];
		},
		skalierung: ( x, y ) => [ x, 0, 0, y, 0, 0 ],
		scherX: ( g ) => [ 1, 0, Math.tan( g * Math.PI / 180 ), 1, 0, 0 ],
		scherY: ( g ) => [ 1, Math.tan( g * Math.PI / 180 ), 0, 1, 0, 0 ],
		/* Zerlegung m = verschiebung · drehung · scherX · skalierung */
		zerlegen( m ) {
			const [ a, b, c, d, e, f ] = m;
			let sx = Math.hypot( a, b );
			const r = Math.atan2( b, a );
			const det = a * d - b * c;
			const sy = sx ? det / sx : 0;
			/* a·c + b·d = sx·sy·tan(k), det = sx·sy  ⇒  tan(k) = (a·c + b·d) / det */
			const kx = det ? Math.atan( ( a * c + b * d ) / det ) : 0;
			return { tx: e, ty: f, drehung: r * 180 / Math.PI, scherX: kx * 180 / Math.PI, sx, sy };
		},
		text: ( m ) => 'matrix(' + m.map( ( v ) => zahl( v, 6 ) ).join( ' ' ) + ')',
		gleich: ( m ) => Math.abs( m[ 0 ] - 1 ) < 1e-9 && Math.abs( m[ 1 ] ) < 1e-9 && Math.abs( m[ 2 ] ) < 1e-9 && Math.abs( m[ 3 ] - 1 ) < 1e-9 && Math.abs( m[ 4 ] ) < 1e-9 && Math.abs( m[ 5 ] ) < 1e-9,
	};

	function zahl( z, stellen = 4 ) {
		if ( ! isFinite( z ) ) {
			return '0';
		}
		const s = ( +z ).toFixed( stellen );
		return s.indexOf( '.' ) >= 0 ? s.replace( /\.?0+$/, '' ).replace( /^-0$/, '0' ) : s;
	}

	/* ------------------------------------------------------------------ */
	/* Farben                                                              */
	/* ------------------------------------------------------------------ */
	const FARBNAMEN = { black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', gray: '#808080', grey: '#808080', orange: '#ffa500', none: 'none', transparent: 'none' };
	let farbProbe = null;
	function farbeLesen( s ) {
		if ( s == null ) {
			return null;
		}
		s = String( s ).trim().toLowerCase();
		if ( ! s || s === 'none' || s === 'transparent' ) {
			return null;
		}
		if ( FARBNAMEN[ s ] && FARBNAMEN[ s ] !== 'none' ) {
			s = FARBNAMEN[ s ];
		}
		let m = s.match( /^#([0-9a-f]{3,8})$/ );
		if ( m ) {
			let h = m[ 1 ];
			if ( h.length === 3 || h.length === 4 ) {
				h = h.split( '' ).map( ( z ) => z + z ).join( '' );
			}
			return [ parseInt( h.slice( 0, 2 ), 16 ), parseInt( h.slice( 2, 4 ), 16 ), parseInt( h.slice( 4, 6 ), 16 ), h.length === 8 ? parseInt( h.slice( 6, 8 ), 16 ) / 255 : 1 ];
		}
		m = s.match( /^rgba?\(([^)]+)\)$/ );
		if ( m ) {
			const t = m[ 1 ].split( /[\s,/]+/ ).filter( Boolean ).map( ( x ) => x.endsWith( '%' ) ? parseFloat( x ) * 2.55 : parseFloat( x ) );
			return [ t[ 0 ], t[ 1 ], t[ 2 ], t[ 3 ] == null ? 1 : ( t[ 3 ] > 1 ? t[ 3 ] / 255 : t[ 3 ] ) ];
		}
		if ( typeof document !== 'undefined' ) {
			if ( ! farbProbe ) {
				farbProbe = document.createElement( 'canvas' ).getContext( '2d' );
			}
			farbProbe.fillStyle = '#010203';
			farbProbe.fillStyle = s;
			if ( farbProbe.fillStyle !== '#010203' ) {
				return farbeLesen( farbProbe.fillStyle );
			}
		}
		return null;
	}
	function farbeHex( f ) {
		if ( ! f ) {
			return 'none';
		}
		const h = ( v ) => Math.max( 0, Math.min( 255, Math.round( v ) ) ).toString( 16 ).padStart( 2, '0' );
		return '#' + h( f[ 0 ] ) + h( f[ 1 ] ) + h( f[ 2 ] );
	}
	function farbeMischen( a, b, q ) {
		return [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * q, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * q, a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * q, a[ 3 ] + ( b[ 3 ] - a[ 3 ] ) * q ];
	}
	const istVerweis = ( w ) => typeof w === 'string' && /^url\(/i.test( w.trim() );
	const verweisId = ( w ) => ( String( w ).match( /url\(\s*['"]?#([^'")]+)['"]?\s*\)/i ) || [] )[ 1 ] || null;

	/* ------------------------------------------------------------------ */
	/* Übergänge (Easing)                                                 */
	/* ------------------------------------------------------------------ */
	/* Kubische Bézier-Übergänge: Standard (CSS) und die bekannten Sammlungen (easings.net). */
	const BEZIER = {
		linear: [ 0, 0, 1, 1 ],
		ease: [ 0.25, 0.1, 0.25, 1 ],
		'ease-in': [ 0.42, 0, 1, 1 ],
		'ease-out': [ 0, 0, 0.58, 1 ],
		'ease-in-out': [ 0.42, 0, 0.58, 1 ],
		'sine-in': [ 0.12, 0, 0.39, 0 ], 'sine-out': [ 0.61, 1, 0.88, 1 ], 'sine-in-out': [ 0.37, 0, 0.63, 1 ],
		'quad-in': [ 0.11, 0, 0.5, 0 ], 'quad-out': [ 0.5, 1, 0.89, 1 ], 'quad-in-out': [ 0.45, 0, 0.55, 1 ],
		'cubic-in': [ 0.32, 0, 0.67, 0 ], 'cubic-out': [ 0.33, 1, 0.68, 1 ], 'cubic-in-out': [ 0.65, 0, 0.35, 1 ],
		'quart-in': [ 0.5, 0, 0.75, 0 ], 'quart-out': [ 0.25, 1, 0.5, 1 ], 'quart-in-out': [ 0.76, 0, 0.24, 1 ],
		'quint-in': [ 0.64, 0, 0.78, 0 ], 'quint-out': [ 0.22, 1, 0.36, 1 ], 'quint-in-out': [ 0.83, 0, 0.17, 1 ],
		'expo-in': [ 0.7, 0, 0.84, 0 ], 'expo-out': [ 0.16, 1, 0.3, 1 ], 'expo-in-out': [ 0.87, 0, 0.13, 1 ],
		'circ-in': [ 0.55, 0, 1, 0.45 ], 'circ-out': [ 0, 0.55, 0.45, 1 ], 'circ-in-out': [ 0.85, 0, 0.15, 1 ],
		'back-in': [ 0.36, 0, 0.66, -0.56 ], 'back-out': [ 0.34, 1.56, 0.64, 1 ], 'back-in-out': [ 0.68, -0.6, 0.32, 1.6 ],
		/* Physik: exakt als Bézier darstellbar */
		gleichfoermig: [ 0, 0, 1, 1 ],
		beschleunigt: [ 1 / 3, 0, 2 / 3, 1 / 3 ], /* s ~ t², Start aus der Ruhe */
		abbremsen: [ 1 / 3, 2 / 3, 2 / 3, 1 ], /* gleichmäßig verzögert bis zum Stillstand */
	};

	function bezierFunktion( x1, y1, x2, y2 ) {
		if ( x1 === y1 && x2 === y2 ) {
			return ( p ) => p;
		}
		const cx = 3 * x1, bx = 3 * ( x2 - x1 ) - cx, ax = 1 - cx - bx;
		const cy = 3 * y1, by = 3 * ( y2 - y1 ) - cy, ay = 1 - cy - by;
		const X = ( t ) => ( ( ax * t + bx ) * t + cx ) * t;
		const Y = ( t ) => ( ( ay * t + by ) * t + cy ) * t;
		const dX = ( t ) => ( 3 * ax * t + 2 * bx ) * t + cx;
		return ( p ) => {
			if ( p <= 0 ) {
				return 0;
			}
			if ( p >= 1 ) {
				return 1;
			}
			let t = p;
			for ( let i = 0; i < 8; i++ ) {
				const fx = X( t ) - p, d = dX( t );
				if ( Math.abs( fx ) < 1e-7 ) {
					return Y( t );
				}
				if ( Math.abs( d ) < 1e-6 ) {
					break;
				}
				t -= fx / d;
			}
			let lo = 0, hi = 1;
			t = p;
			for ( let i = 0; i < 40; i++ ) {
				const x = X( t );
				if ( Math.abs( x - p ) < 1e-7 ) {
					break;
				}
				if ( x < p ) {
					lo = t;
				} else {
					hi = t;
				}
				t = ( lo + hi ) / 2;
			}
			return Y( t );
		};
	}

	function federnAus( p ) {
		const n = 7.5625, d = 2.75;
		if ( p < 1 / d ) {
			return n * p * p;
		} else if ( p < 2 / d ) {
			return n * ( p -= 1.5 / d ) * p + 0.75;
		} else if ( p < 2.5 / d ) {
			return n * ( p -= 2.25 / d ) * p + 0.9375;
		}
		return n * ( p -= 2.625 / d ) * p + 0.984375;
	}
	const SONDER = {
		halten: () => () => 0,
		'elastisch-ein': () => ( p ) => p === 0 || p === 1 ? p : -Math.pow( 2, 10 * p - 10 ) * Math.sin( ( p * 10 - 10.75 ) * ( 2 * Math.PI / 3 ) ),
		'elastisch-aus': () => ( p ) => p === 0 || p === 1 ? p : Math.pow( 2, -10 * p ) * Math.sin( ( p * 10 - 0.75 ) * ( 2 * Math.PI / 3 ) ) + 1,
		'elastisch-ein-aus': () => ( p ) => {
			const c = ( 2 * Math.PI ) / 4.5;
			if ( p === 0 || p === 1 ) {
				return p;
			}
			return p < 0.5 ? -( Math.pow( 2, 20 * p - 10 ) * Math.sin( ( 20 * p - 11.125 ) * c ) ) / 2 : ( Math.pow( 2, -20 * p + 10 ) * Math.sin( ( 20 * p - 11.125 ) * c ) ) / 2 + 1;
		},
		'federnd-aus': () => federnAus,
		'federnd-ein': () => ( p ) => 1 - federnAus( 1 - p ),
		'federnd-ein-aus': () => ( p ) => p < 0.5 ? ( 1 - federnAus( 1 - 2 * p ) ) / 2 : ( 1 + federnAus( 2 * p - 1 ) ) / 2,
		/* Physik */
		aufprall: () => federnAus, /* freier Fall mit Aufprall und Abprallen */
		stufen: ( n ) => ( p ) => p >= 1 ? 1 : Math.floor( p * Math.max( 1, n | 0 ) ) / Math.max( 1, n | 0 ),
		/* Schwingung: startet beim ersten Wert (Auslenkung), schwingt um den zweiten Wert (Ruhelage) und kommt dort zur Ruhe.
		   n = Anzahl der Perioden, d = Dämpfung; die Hüllkurve erreicht am Ende genau null (stetiger Übergang). */
		schwingung: ( n = 2, d = 0 ) => ( p ) => {
			const huelle = d > 0 ? ( Math.exp( -d * p ) - Math.exp( -d ) ) / ( 1 - Math.exp( -d ) ) : 1 - p;
			return 1 - huelle * Math.cos( 2 * Math.PI * n * p );
		},
		/* Hin und her ohne Dämpfung: k Halbschwingungen (ungerade), harmonisch, endet beim zweiten Wert */
		pendel: ( k = 1 ) => {
			const u = 2 * Math.max( 0, Math.round( ( k - 1 ) / 2 ) ) + 1;
			return ( p ) => 0.5 - 0.5 * Math.cos( Math.PI * u * p );
		},
	};

	/* Übergang als Text: 'linear', 'ease-in', 'bezier(x1,y1,x2,y2)', 'stufen(4)', 'schwingung(3,0.5)', 'halten', … */
	function uebergangLesen( e ) {
		e = String( e || 'linear' ).trim();
		const m = e.match( /^([\w-]+)\s*(?:\(([^)]*)\))?$/ );
		if ( ! m ) {
			return { name: 'linear', p: [] };
		}
		return { name: m[ 1 ], p: m[ 2 ] ? m[ 2 ].split( /[\s,]+/ ).filter( Boolean ).map( Number ) : [] };
	}
	/* Liefert die Bézier-Punkte, falls der Übergang exakt eine kubische Bézierkurve ist, sonst null. */
	function uebergangBezier( e ) {
		const u = uebergangLesen( e );
		if ( u.name === 'bezier' && u.p.length === 4 ) {
			return u.p;
		}
		if ( u.name === 'cubic-bezier' && u.p.length === 4 ) {
			return u.p;
		}
		return BEZIER[ u.name ] || null;
	}
	const uebergangCache = new Map();
	function uebergangFunktion( e ) {
		const k = String( e || 'linear' );
		let f = uebergangCache.get( k );
		if ( f ) {
			return f;
		}
		const b = uebergangBezier( k );
		if ( b ) {
			f = bezierFunktion( b[ 0 ], b[ 1 ], b[ 2 ], b[ 3 ] );
		} else {
			const u = uebergangLesen( k );
			f = SONDER[ u.name ] ? SONDER[ u.name ]( ...u.p ) : ( ( p ) => p );
		}
		uebergangCache.set( k, f );
		return f;
	}
	/* Rückwärts laufender Übergang (für „abwechselnd“ und „rückwärts“) */
	function uebergangUmkehren( e ) {
		const b = uebergangBezier( e );
		if ( b ) {
			return 'bezier(' + [ 1 - b[ 2 ], 1 - b[ 3 ], 1 - b[ 0 ], 1 - b[ 1 ] ].map( ( z ) => zahl( z, 5 ) ).join( ',' ) + ')';
		}
		return null; /* nicht als Bézier darstellbar: wird abgetastet */
	}

	const UEBERGAENGE = [
		[ 'Standard', [ 'linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'halten' ] ],
		[ 'Sinus', [ 'sine-in', 'sine-out', 'sine-in-out' ] ],
		[ 'Quadratisch', [ 'quad-in', 'quad-out', 'quad-in-out' ] ],
		[ 'Kubisch', [ 'cubic-in', 'cubic-out', 'cubic-in-out' ] ],
		[ 'Quartisch', [ 'quart-in', 'quart-out', 'quart-in-out' ] ],
		[ 'Quintisch', [ 'quint-in', 'quint-out', 'quint-in-out' ] ],
		[ 'Exponentiell', [ 'expo-in', 'expo-out', 'expo-in-out' ] ],
		[ 'Kreis', [ 'circ-in', 'circ-out', 'circ-in-out' ] ],
		[ 'Zurückholen', [ 'back-in', 'back-out', 'back-in-out' ] ],
		[ 'Elastisch', [ 'elastisch-ein', 'elastisch-aus', 'elastisch-ein-aus' ] ],
		[ 'Federnd', [ 'federnd-ein', 'federnd-aus', 'federnd-ein-aus' ] ],
		[ 'Physik', [ 'gleichfoermig', 'beschleunigt', 'abbremsen', 'aufprall', 'schwingung(3,0)', 'schwingung(5,2.5)', 'pendel(3)', 'stufen(4)' ] ],
	];

	/* ------------------------------------------------------------------ */
	/* Eigenschaften (Animatoren)                                         */
	/* ------------------------------------------------------------------ */
	const FORMEN = [ 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon' ];
	const GRAFIK = FORMEN.concat( [ 'g', 'text', 'use', 'image', 'svg', 'a', 'switch', 'foreignObject' ] );
	const MIT_FARBE = FORMEN.concat( [ 'g', 'text', 'tspan', 'use', 'a' ] );
	/* typ: zahl | paar | farbe | form | muster | diskret; gruppe für das Menü */
	const EIGENSCHAFTEN = {
		position: { typ: 'paar', gruppe: 'Bewegung', name: 'Position', fuer: GRAFIK, einheit: '', schritt: 1 },
		bahn: { typ: 'zahl', gruppe: 'Bewegung', name: 'Bewegung entlang Pfad', fuer: GRAFIK, einheit: '%', schritt: 1, min: 0, max: 100 },
		drehung: { typ: 'zahl', gruppe: 'Bewegung', name: 'Drehung', fuer: GRAFIK, einheit: '°', schritt: 1 },
		skalierung: { typ: 'paar', gruppe: 'Bewegung', name: 'Skalierung', fuer: GRAFIK, einheit: '', schritt: 0.05 },
		scherung: { typ: 'paar', gruppe: 'Bewegung', name: 'Scherung', fuer: GRAFIK, einheit: '°', schritt: 1 },
		deckkraft: { typ: 'zahl', gruppe: 'Darstellung', name: 'Deckkraft', fuer: GRAFIK, einheit: '', schritt: 0.05, min: 0, max: 1 },
		fuellung: { typ: 'farbe', gruppe: 'Darstellung', name: 'Füllung', fuer: MIT_FARBE, attr: 'fill' },
		fuellDeckkraft: { typ: 'zahl', gruppe: 'Darstellung', name: 'Deckkraft der Füllung', fuer: MIT_FARBE, attr: 'fill-opacity', schritt: 0.05, min: 0, max: 1 },
		kontur: { typ: 'farbe', gruppe: 'Kontur', name: 'Konturfarbe', fuer: MIT_FARBE, attr: 'stroke' },
		konturDeckkraft: { typ: 'zahl', gruppe: 'Kontur', name: 'Deckkraft der Kontur', fuer: MIT_FARBE, attr: 'stroke-opacity', schritt: 0.05, min: 0, max: 1 },
		konturBreite: { typ: 'zahl', gruppe: 'Kontur', name: 'Konturbreite', fuer: MIT_FARBE, attr: 'stroke-width', schritt: 0.5, min: 0 },
		zeichnen: { typ: 'paar', gruppe: 'Kontur', name: 'Linie zeichnen', fuer: FORMEN, einheit: '%', schritt: 1, min: 0, max: 100 },
		strichMuster: { typ: 'muster', gruppe: 'Kontur', name: 'Strichmuster', fuer: MIT_FARBE, attr: 'stroke-dasharray' },
		strichVersatz: { typ: 'zahl', gruppe: 'Kontur', name: 'Strichversatz', fuer: MIT_FARBE, attr: 'stroke-dashoffset', schritt: 1 },
		form: { typ: 'form', gruppe: 'Form', name: 'Form (Morphen)', fuer: [ 'path' ] },
		groesse: { typ: 'paar', gruppe: 'Form', name: 'Größe', fuer: [ 'rect', 'ellipse', 'circle', 'image', 'use', 'foreignObject' ], schritt: 1, min: 0 },
		eckenradius: { typ: 'paar', gruppe: 'Form', name: 'Eckenradius', fuer: [ 'rect' ], schritt: 1, min: 0 },
		linienende: { typ: 'paar', gruppe: 'Form', name: 'Linienende (Vektorpfeil)', fuer: [ 'line' ], schritt: 1 },
		unschaerfe: { typ: 'zahl', gruppe: 'Filter', name: 'Unschärfe', fuer: GRAFIK, schritt: 0.5, min: 0 },
		helligkeit: { typ: 'zahl', gruppe: 'Filter', name: 'Helligkeit', fuer: GRAFIK, einheit: '%', schritt: 5, min: 0 },
		kontrast: { typ: 'zahl', gruppe: 'Filter', name: 'Kontrast', fuer: GRAFIK, einheit: '%', schritt: 5, min: 0 },
		saettigung: { typ: 'zahl', gruppe: 'Filter', name: 'Sättigung', fuer: GRAFIK, einheit: '%', schritt: 5, min: 0 },
		farbton: { typ: 'zahl', gruppe: 'Filter', name: 'Farbton drehen', fuer: GRAFIK, einheit: '°', schritt: 5 },
		graustufen: { typ: 'zahl', gruppe: 'Filter', name: 'Graustufen', fuer: GRAFIK, einheit: '%', schritt: 5, min: 0, max: 100 },
		schatten: { typ: 'paar', gruppe: 'Filter', name: 'Schatten (Versatz)', fuer: GRAFIK, schritt: 1 },
		schattenUnschaerfe: { typ: 'zahl', gruppe: 'Filter', name: 'Schatten (Unschärfe)', fuer: GRAFIK, schritt: 0.5, min: 0 },
		schattenFarbe: { typ: 'farbe', gruppe: 'Filter', name: 'Schatten (Farbe)', fuer: GRAFIK },
		mischmodus: { typ: 'diskret', gruppe: 'Darstellung', name: 'Mischmodus', fuer: GRAFIK, werte: [ 'normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity' ] },
		sichtbar: { typ: 'diskret', gruppe: 'Darstellung', name: 'Sichtbarkeit', fuer: GRAFIK, werte: [ 'visible', 'hidden' ] },
		stoppFarbe: { typ: 'farbe', gruppe: 'Verlauf', name: 'Farbe des Farbstopps', fuer: [ 'stop' ], attr: 'stop-color' },
		stoppDeckkraft: { typ: 'zahl', gruppe: 'Verlauf', name: 'Deckkraft des Farbstopps', fuer: [ 'stop' ], attr: 'stop-opacity', schritt: 0.05, min: 0, max: 1 },
		stoppVersatz: { typ: 'zahl', gruppe: 'Verlauf', name: 'Lage des Farbstopps', fuer: [ 'stop' ], attr: 'offset', schritt: 0.01, min: 0, max: 1 },
	};
	const TRANSFORM_SPUREN = [ 'position', 'bahn', 'drehung', 'skalierung', 'scherung' ];
	const FILTER_SPUREN = [ 'unschaerfe', 'helligkeit', 'kontrast', 'saettigung', 'farbton', 'graustufen', 'schatten', 'schattenUnschaerfe', 'schattenFarbe' ];

	function eigenschaftenFuer( el ) {
		const tag = el.localName;
		return Object.keys( EIGENSCHAFTEN ).filter( ( k ) => EIGENSCHAFTEN[ k ].fuer.includes( tag ) );
	}

	/* ------------------------------------------------------------------ */
	/* Werte mischen                                                      */
	/* ------------------------------------------------------------------ */
	function musterLesen( w ) {
		if ( w == null || w === 'none' ) {
			return [];
		}
		return String( w ).split( /[\s,]+/ ).filter( Boolean ).map( parseFloat );
	}

	/* Mischt zwei Werte einer Eigenschaft. q kann außerhalb [0,1] liegen (Überschwingen). */
	function mischen( eig, a, b, q, kontext ) {
		const typ = EIGENSCHAFTEN[ eig ] ? EIGENSCHAFTEN[ eig ].typ : 'zahl';
		switch ( typ ) {
			case 'zahl':
				return a + ( b - a ) * q;
			case 'paar':
				return [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * q, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * q ];
			case 'muster': {
				const x = musterLesen( a ), y = musterLesen( b );
				if ( x.length && x.length === y.length ) {
					return x.map( ( v, i ) => Math.max( 0, v + ( y[ i ] - v ) * q ) ).map( ( v ) => zahl( v, 3 ) ).join( ' ' );
				}
				return q < 0.5 ? a : b;
			}
			case 'form': {
				if ( a === b ) {
					return a;
				}
				const pf = ziel.pfade;
				if ( pf && pf.morphD ) {
					try {
						return pf.morphD( a, b, Math.max( -0.5, Math.min( 1.5, q ) ) );
					} catch ( err ) {
						return q < 0.5 ? a : b;
					}
				}
				return q < 0.5 ? a : b;
			}
			case 'farbe': {
				if ( a === b ) {
					return a;
				}
				if ( istVerweis( a ) || istVerweis( b ) ) {
					/* Verläufe: liefert einen Mischverlauf, den anwenden() als eigenes Verlaufselement einsetzt. */
					let va = kontext && kontext.verlauf ? kontext.verlauf( a ) : null;
					let vb = kontext && kontext.verlauf ? kontext.verlauf( b ) : null;
					if ( ! va && vb && farbeLesen( a ) ) {
						va = farbeAlsVerlauf( farbeLesen( a ), vb );
					}
					if ( ! vb && va && farbeLesen( b ) ) {
						vb = farbeAlsVerlauf( farbeLesen( b ), va );
					}
					if ( va && vb ) {
						return { mischVerlauf: verlaufMischen( va, vb, Math.max( 0, Math.min( 1, q ) ) ) };
					}
					return q < 0.5 ? a : b;
				}
				const fa = farbeLesen( a ), fb = farbeLesen( b );
				if ( ! fa || ! fb ) {
					return q < 0.5 ? a : b;
				}
				return farbeHex( farbeMischen( fa, fb, Math.max( 0, Math.min( 1, q ) ) ) );
			}
			default:
				return q < 1 ? a : b; /* diskret: Wechsel beim nächsten Schlüsselbild */
		}
	}

	/* ------------------------------------------------------------------ */
	/* Verläufe                                                           */
	/* ------------------------------------------------------------------ */
	/* Liest einen Verlauf mit Vererbung (href) zu { typ, attr, einheiten, transform, ausbreitung, stopps: [ { o, farbe:[r,g,b,a] } ] } */
	function verlaufLesen( wurzel, id, tiefe = 0 ) {
		const el = id && wurzel.querySelector( '[id="' + CSS.escape( id ) + '"]' );
		if ( ! el || tiefe > 8 || ! /Gradient$/.test( el.localName ) ) {
			return null;
		}
		const href = el.getAttribute( 'href' ) || el.getAttributeNS( XLINK, 'href' );
		const erbe = href && href[ 0 ] === '#' ? verlaufLesen( wurzel, href.slice( 1 ), tiefe + 1 ) : null;
		const typ = el.localName === 'radialGradient' ? 'radial' : 'linear';
		const namen = typ === 'linear' ? [ 'x1', 'y1', 'x2', 'y2' ] : [ 'cx', 'cy', 'r', 'fx', 'fy' ];
		const std = typ === 'linear' ? { x1: '0', y1: '0', x2: '1', y2: '0' } : { cx: '0.5', cy: '0.5', r: '0.5' };
		const einheiten = el.getAttribute( 'gradientUnits' ) || ( erbe && erbe.einheiten ) || 'objectBoundingBox';
		const attr = {};
		for ( const n of namen ) {
			let v = el.getAttribute( n );
			if ( v == null && erbe && erbe.typ === typ ) {
				v = erbe.attr[ n ];
			}
			if ( v == null ) {
				v = std[ n ] != null ? std[ n ] : ( n === 'fx' ? attr.cx : n === 'fy' ? attr.cy : '0' );
			}
			attr[ n ] = String( v ).trim().endsWith( '%' ) ? String( parseFloat( v ) / 100 ) : String( v );
		}
		let stopps = [];
		for ( const s of el.children ) {
			if ( s.localName !== 'stop' ) {
				continue;
			}
			let o = s.getAttribute( 'offset' ) || '0';
			o = o.trim().endsWith( '%' ) ? parseFloat( o ) / 100 : parseFloat( o );
			const stil = s.getAttribute( 'style' ) || '';
			const fs = ( stil.match( /stop-color\s*:\s*([^;]+)/ ) || [] )[ 1 ] || s.getAttribute( 'stop-color' ) || '#000';
			const os = ( stil.match( /stop-opacity\s*:\s*([^;]+)/ ) || [] )[ 1 ] || s.getAttribute( 'stop-opacity' ) || '1';
			const f = farbeLesen( fs ) || [ 0, 0, 0, 0 ];
			f[ 3 ] = ( f[ 3 ] == null ? 1 : f[ 3 ] ) * parseFloat( os );
			stopps.push( { o: Math.max( 0, Math.min( 1, o ) ), farbe: f } );
		}
		if ( ! stopps.length && erbe ) {
			stopps = erbe.stopps.map( ( s ) => ( { o: s.o, farbe: s.farbe.slice() } ) );
		}
		for ( let i = 1; i < stopps.length; i++ ) {
			stopps[ i ].o = Math.max( stopps[ i ].o, stopps[ i - 1 ].o );
		}
		const v = {
			typ, attr, einheiten,
			transform: el.getAttribute( 'gradientTransform' ) || ( erbe && erbe.transform ) || '',
			ausbreitung: el.getAttribute( 'spreadMethod' ) || ( erbe && erbe.ausbreitung ) || 'pad',
			stopps,
		};
		return verlaufNormieren( v );
	}
	/* SVG-transform-Zeichenkette → Matrix [a b c d e f] */
	function transformMatrix( text ) {
		let m = M.eins();
		const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
		let t;
		while ( ( t = re.exec( text || '' ) ) ) {
			const w = t[ 2 ].split( /[\s,]+/ ).filter( Boolean ).map( parseFloat );
			let n;
			switch ( t[ 1 ] ) {
				case 'matrix': n = w.length === 6 ? w : M.eins(); break;
				case 'translate': n = M.verschiebung( w[ 0 ] || 0, w[ 1 ] || 0 ); break;
				case 'scale': n = M.skalierung( w[ 0 ], w[ 1 ] == null ? w[ 0 ] : w[ 1 ] ); break;
				case 'rotate': {
					const r = M.drehung( w[ 0 ] || 0 );
					n = w.length >= 3 ? M.mal( M.verschiebung( w[ 1 ], w[ 2 ] ), M.mal( r, M.verschiebung( -w[ 1 ], -w[ 2 ] ) ) ) : r;
					break;
				}
				case 'skewX': n = M.scherX( w[ 0 ] || 0 ); break;
				case 'skewY': n = M.scherY( w[ 0 ] || 0 ); break;
			}
			m = M.mal( m, n );
		}
		return m;
	}
	/* Verlaufsgeometrie ohne gradientTransform ausdrücken, wenn die Matrix winkeltreu ist (Drehung, gleichmäßige
	   Skalierung, Verschiebung, Spiegelung) – dann lassen sich Verläufe mit verschiedenen Bezugssystemen
	   (z. B. aus SVGator: einmal mit gradientTransform, einmal mit absoluten Koordinaten) direkt ineinander überblenden. */
	function verlaufNormieren( v ) {
		if ( ! v.transform ) {
			return v;
		}
		const m = transformMatrix( v.transform );
		const s1 = Math.hypot( m[ 0 ], m[ 1 ] ), s2 = Math.hypot( m[ 2 ], m[ 3 ] );
		const senkrecht = Math.abs( m[ 0 ] * m[ 2 ] + m[ 1 ] * m[ 3 ] ) <= 1e-6 * s1 * s2;
		if ( ! s1 || ! s2 || Math.abs( s1 - s2 ) > 1e-6 * Math.max( s1, s2 ) || ! senkrecht ) {
			return v;
		}
		const a = v.attr, z = ( n ) => parseFloat( a[ n ] );
		const neu = {};
		if ( v.typ === 'linear' ) {
			const p1 = M.punkt( m, z( 'x1' ), z( 'y1' ) ), p2 = M.punkt( m, z( 'x2' ), z( 'y2' ) );
			Object.assign( neu, { x1: p1[ 0 ], y1: p1[ 1 ], x2: p2[ 0 ], y2: p2[ 1 ] } );
		} else {
			const c = M.punkt( m, z( 'cx' ), z( 'cy' ) ), fp = M.punkt( m, z( 'fx' ), z( 'fy' ) );
			Object.assign( neu, { cx: c[ 0 ], cy: c[ 1 ], r: z( 'r' ) * s1, fx: fp[ 0 ], fy: fp[ 1 ] } );
		}
		for ( const n of Object.keys( neu ) ) {
			neu[ n ] = String( neu[ n ] );
		}
		return Object.assign( {}, v, { attr: neu, transform: '' } );
	}
	function verlaufFarbeBei( v, o ) {
		const s = v.stopps;
		if ( ! s.length ) {
			return [ 0, 0, 0, 0 ];
		}
		if ( o <= s[ 0 ].o ) {
			return s[ 0 ].farbe;
		}
		for ( let i = 1; i < s.length; i++ ) {
			if ( o <= s[ i ].o ) {
				const d = s[ i ].o - s[ i - 1 ].o;
				return farbeMischen( s[ i - 1 ].farbe, s[ i ].farbe, d > 0 ? ( o - s[ i - 1 ].o ) / d : 1 );
			}
		}
		return s[ s.length - 1 ].farbe;
	}
	/* Einfarbig als Verlauf darstellen (Geometrie vom Partner) */
	function farbeAlsVerlauf( farbe, partner ) {
		return { typ: partner.typ, attr: Object.assign( {}, partner.attr ), einheiten: partner.einheiten, transform: partner.transform, ausbreitung: partner.ausbreitung, stopps: partner.stopps.map( ( s ) => ( { o: s.o, farbe: farbe.slice() } ) ) };
	}
	function verlaufMischen( a, b, q ) {
		const lagen = Array.from( new Set( a.stopps.map( ( s ) => s.o ).concat( b.stopps.map( ( s ) => s.o ) ) ) ).sort( ( x, y ) => x - y );
		const gleicheArt = a.typ === b.typ && a.einheiten === b.einheiten;
		const basis = q < 0.5 || ! gleicheArt ? a : b;
		const attr = {};
		for ( const n of Object.keys( basis.attr ) ) {
			attr[ n ] = gleicheArt ? String( parseFloat( a.attr[ n ] ) + ( parseFloat( b.attr[ n ] ) - parseFloat( a.attr[ n ] ) ) * q ) : basis.attr[ n ];
		}
		return {
			typ: basis.typ, attr, einheiten: basis.einheiten, transform: basis.transform, ausbreitung: basis.ausbreitung,
			stopps: lagen.map( ( o ) => ( { o, farbe: farbeMischen( verlaufFarbeBei( a, o ), verlaufFarbeBei( b, o ), q ) } ) ),
		};
	}
	function verlaufSchreiben( dok, el, v ) {
		/* el: vorhandenes Verlaufselement (wird angepasst) oder null */
		const tag = v.typ === 'radial' ? 'radialGradient' : 'linearGradient';
		if ( ! el || el.localName !== tag ) {
			const neu = dok.createElementNS( SVGNS, tag );
			if ( el ) {
				neu.id = el.id;
				el.replaceWith( neu );
			}
			el = neu;
		}
		el.setAttribute( 'gradientUnits', v.einheiten );
		el.setAttribute( 'spreadMethod', v.ausbreitung );
		if ( v.transform ) {
			el.setAttribute( 'gradientTransform', v.transform );
		} else {
			el.removeAttribute( 'gradientTransform' );
		}
		for ( const n of Object.keys( v.attr ) ) {
			el.setAttribute( n, zahl( parseFloat( v.attr[ n ] ), 5 ) );
		}
		while ( el.children.length > v.stopps.length ) {
			el.lastElementChild.remove();
		}
		while ( el.children.length < v.stopps.length ) {
			el.appendChild( dok.createElementNS( SVGNS, 'stop' ) );
		}
		v.stopps.forEach( ( s, i ) => {
			const st = el.children[ i ];
			st.setAttribute( 'offset', zahl( s.o, 5 ) );
			st.setAttribute( 'stop-color', farbeHex( s.farbe ) );
			st.setAttribute( 'stop-opacity', zahl( s.farbe[ 3 ], 4 ) );
		} );
		return el;
	}

	/* ------------------------------------------------------------------ */
	/* Spuren auswerten                                                   */
	/* ------------------------------------------------------------------ */
	function spurSortieren( spur ) {
		spur.sort( ( a, b ) => a.t - b.t );
		return spur;
	}
	/* Wert einer Spur zum Zeitpunkt t (ms) */
	function wertBei( eig, spur, t, kontext ) {
		if ( ! spur || ! spur.length ) {
			return undefined;
		}
		if ( t <= spur[ 0 ].t || spur.length === 1 ) {
			return spur[ 0 ].w;
		}
		const letztes = spur[ spur.length - 1 ];
		if ( t >= letztes.t ) {
			return letztes.w;
		}
		let i = 0;
		while ( i < spur.length - 2 && spur[ i + 1 ].t <= t ) {
			i++;
		}
		const a = spur[ i ], b = spur[ i + 1 ];
		const p = b.t > a.t ? ( t - a.t ) / ( b.t - a.t ) : 1;
		if ( eig === 'position' && a.ey ) {
			const qx = uebergangFunktion( a.e )( p ), qy = uebergangFunktion( a.ey )( p );
			return [ a.w[ 0 ] + ( b.w[ 0 ] - a.w[ 0 ] ) * qx, a.w[ 1 ] + ( b.w[ 1 ] - a.w[ 1 ] ) * qy ];
		}
		return mischen( eig, a.w, b.w, uebergangFunktion( a.e )( p ), kontext );
	}

	/* Abbildung der abgelaufenen Zeit (ms, ab Start) auf die Animationszeit unter Beachtung von Tempo, Wiederholung und Richtung */
	function animationsZeit( projekt, verstrichen ) {
		const D = Math.max( 1, projekt.dauer );
		const tempo = ( projekt.tempo || 100 ) / 100;
		const s = projekt.schleife || {};
		let tt = Math.max( 0, verstrichen * tempo );
		const anzahl = s.anzahl || 0;
		let ende = false;
		if ( anzahl > 0 && tt >= anzahl * D ) {
			tt = anzahl * D - 1e-6;
			ende = true;
		}
		const n = Math.floor( tt / D );
		let lokal = tt - n * D;
		if ( ende ) {
			lokal = D;
		}
		const r = s.richtung || 'normal';
		const rueck = r === 'reverse' || ( r === 'alternate' && n % 2 === 1 ) || ( r === 'alternate-reverse' && n % 2 === 0 );
		if ( rueck ) {
			lokal = D - lokal;
		}
		if ( ende && s.fuellung === 'none' ) {
			lokal = rueck ? D : 0;
		}
		return { t: lokal, ende };
	}

	/* ------------------------------------------------------------------ */
	/* Szene: lebendes SVG mit Grundwerten                                */
	/* ------------------------------------------------------------------ */
	/* Liest den Grundzustand eines Elements, den die Animation verändert. */
	function grundzustand( el ) {
		const g = { attr: {}, stil: {} };
		const merke = [ 'transform', 'opacity', 'fill', 'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-width', 'stroke-dasharray', 'stroke-dashoffset', 'd',
			'width', 'height', 'rx', 'ry', 'r', 'x1', 'y1', 'x2', 'y2', 'filter', 'visibility', 'stop-color', 'stop-opacity', 'offset', 'style' ];
		for ( const n of merke ) {
			g.attr[ n ] = el.getAttribute( n );
		}
		let basis = M.eins();
		try {
			const tl = el.transform && el.transform.baseVal;
			const c = tl && tl.consolidate && tl.consolidate();
			if ( c ) {
				const m = c.matrix;
				basis = [ m.a, m.b, m.c, m.d, m.e, m.f ];
			}
		} catch ( e ) { /* ohne Transformation */ }
		g.basis = basis;
		return g;
	}

	function bbox( el ) {
		try {
			const b = el.getBBox();
			return { x: b.x, y: b.y, width: b.width, height: b.height };
		} catch ( e ) {
			return { x: 0, y: 0, width: 0, height: 0 };
		}
	}

	/* Aktueller (berechneter) Wert einer Eigenschaft eines Elements – Startwert für ein neues Schlüsselbild */
	function aktuellerWert( szene, pa, eig ) {
		const el = szene.el( pa );
		if ( ! el ) {
			return null;
		}
		const cs = typeof getComputedStyle === 'function' ? getComputedStyle( el ) : null;
		const zahlAttr = ( n, std ) => {
			const v = parseFloat( el.getAttribute( n ) );
			return isFinite( v ) ? v : std;
		};
		const def = EIGENSCHAFTEN[ eig ];
		switch ( eig ) {
			case 'position': case 'schatten': return [ 0, 0 ];
			case 'bahn': return 0;
			case 'drehung': case 'farbton': case 'unschaerfe': case 'schattenUnschaerfe': return eig === 'schattenUnschaerfe' ? 4 : 0;
			case 'skalierung': return [ 1, 1 ];
			case 'scherung': return [ 0, 0 ];
			case 'deckkraft': return cs ? parseFloat( cs.opacity ) : 1;
			case 'helligkeit': case 'kontrast': case 'saettigung': return 100;
			case 'graustufen': return 0;
			case 'schattenFarbe': return '#000000';
			case 'fuellung': case 'kontur': {
				const roh = el.getAttribute( def.attr );
				const stil = ( ( el.getAttribute( 'style' ) || '' ).match( new RegExp( '(?:^|;)\\s*' + def.attr + '\\s*:\\s*([^;]+)' ) ) || [] )[ 1 ];
				const v = ( stil || roh || ( cs ? cs.getPropertyValue( def.attr ) : '' ) || '' ).trim();
				if ( istVerweis( v ) ) {
					return 'url(#' + verweisId( v ) + ')';
				}
				const f = farbeLesen( v );
				return f ? farbeHex( f ) : ( eig === 'fuellung' ? '#000000' : '#000000' );
			}
			case 'fuellDeckkraft': case 'konturDeckkraft': return cs ? parseFloat( cs.getPropertyValue( def.attr ) ) || 1 : 1;
			case 'konturBreite': return cs ? parseFloat( cs.getPropertyValue( 'stroke-width' ) ) || 1 : 1;
			case 'zeichnen': return [ 0, 100 ];
			case 'strichMuster': {
				const v = cs ? cs.getPropertyValue( 'stroke-dasharray' ) : '';
				return v && v !== 'none' ? v.replace( /px/g, '' ).replace( /,/g, ' ' ) : '10 5';
			}
			case 'strichVersatz': return cs ? parseFloat( cs.getPropertyValue( 'stroke-dashoffset' ) ) || 0 : 0;
			case 'form': return el.getAttribute( 'd' ) || '';
			case 'groesse': {
				if ( el.localName === 'circle' ) {
					const r = zahlAttr( 'r', 0 );
					return [ r, r ];
				}
				if ( el.localName === 'ellipse' ) {
					return [ zahlAttr( 'rx', 0 ), zahlAttr( 'ry', 0 ) ];
				}
				const b = bbox( el );
				return [ zahlAttr( 'width', b.width ), zahlAttr( 'height', b.height ) ];
			}
			case 'eckenradius': {
				const rx = zahlAttr( 'rx', NaN ), ry = zahlAttr( 'ry', NaN );
				const x = isFinite( rx ) ? rx : ( isFinite( ry ) ? ry : 0 );
				return [ x, isFinite( ry ) ? ry : x ];
			}
			case 'linienende': return [ zahlAttr( 'x2', 0 ), zahlAttr( 'y2', 0 ) ];
			case 'mischmodus': return cs ? cs.getPropertyValue( 'mix-blend-mode' ) || 'normal' : 'normal';
			case 'sichtbar': return 'visible';
			case 'stoppFarbe': {
				const v = ( ( el.getAttribute( 'style' ) || '' ).match( /stop-color\s*:\s*([^;]+)/ ) || [] )[ 1 ] || el.getAttribute( 'stop-color' ) || '#000';
				return farbeHex( farbeLesen( v ) || [ 0, 0, 0, 1 ] );
			}
			case 'stoppDeckkraft': return parseFloat( el.getAttribute( 'stop-opacity' ) || '1' );
			case 'stoppVersatz': {
				const o = el.getAttribute( 'offset' ) || '0';
				return o.trim().endsWith( '%' ) ? parseFloat( o ) / 100 : parseFloat( o );
			}
		}
		return null;
	}

	/**
	 * Szene: verbindet ein lebendes SVG-Element mit einem Projekt. Merkt sich die Grundzustände und
	 * setzt zu jedem Zeitpunkt die animierten Werte.
	 */
	class Szene {
		constructor( svg, projekt ) {
			this.svg = svg;
			this.projekt = projekt;
			this.grund = new Map();
			this.hilfen = null; /* <defs> für Misch-Verläufe und Filter */
			this.pfadTabellen = new Map();
			this.verlaufCache = new Map();
		}
		el( pa ) {
			return this.svg.querySelector( '[data-pa="' + pa + '"]' );
		}
		grundVon( pa ) {
			let g = this.grund.get( pa );
			if ( ! g ) {
				const el = this.el( pa );
				if ( ! el ) {
					return null;
				}
				g = grundzustand( el );
				this.grund.set( pa, g );
			}
			return g;
		}
		/* Nach Bearbeiten der Grafik (z. B. statisch verschoben) Grundzustand neu lesen */
		grundNeu( pa ) {
			if ( pa == null ) {
				this.grund.clear();
			} else {
				this.grund.delete( pa );
			}
			this.verlaufCache.clear();
			this.pfadTabellen.clear();
		}
		hilfsDefs() {
			if ( ! this.hilfen || ! this.hilfen.isConnected ) {
				this.hilfen = this.svg.querySelector( 'defs[data-pa-hilfen]' );
				if ( ! this.hilfen ) {
					this.hilfen = this.svg.ownerDocument.createElementNS( SVGNS, 'defs' );
					this.hilfen.setAttribute( 'data-pa-hilfen', '' );
					this.svg.insertBefore( this.hilfen, this.svg.firstChild );
				}
			}
			return this.hilfen;
		}
		verlauf( wert ) {
			if ( ! istVerweis( wert ) ) {
				return null;
			}
			const id = verweisId( wert );
			if ( ! this.verlaufCache.has( id ) ) {
				this.verlaufCache.set( id, verlaufLesen( this.svg, id ) );
			}
			return this.verlaufCache.get( id );
		}
		/* Kontext für mischen(): Verläufe auflösen, Einfarbiges dem Partner angleichen */
		kontext() {
			const s = this;
			return {
				verlauf( w ) {
					return s.verlauf( w );
				},
			};
		}
		/* Anker in Elternkoordinaten */
		ankerEltern( pa ) {
			const g = this.grundVon( pa );
			const e = this.projekt.elemente[ pa ];
			const a = ( e && e.anker ) || this.ankerStandard( pa );
			return M.punkt( g.basis, a[ 0 ], a[ 1 ] );
		}
		ankerStandard( pa ) {
			const el = this.el( pa );
			const b = el ? bbox( el ) : { x: 0, y: 0, width: 0, height: 0 };
			return [ b.x + b.width / 2, b.y + b.height / 2 ];
		}
		/* Pfad für „Bewegung entlang Pfad“ in Elternkoordinaten des Elements */
		bahnTabelle( pa ) {
			const e = this.projekt.elemente[ pa ];
			if ( ! e || ! e.bahn || e.bahn.pfad == null ) {
				return null;
			}
			const schluessel = pa + '|' + e.bahn.pfad;
			if ( this.pfadTabellen.has( schluessel ) ) {
				return this.pfadTabellen.get( schluessel );
			}
			let tab = null;
			const el = this.el( pa ), pfad = this.el( e.bahn.pfad );
			if ( el && pfad && ziel.pfade ) {
				const d = pfadAlsD( pfad );
				const m = matrixZwischen( pfad, el.parentNode );
				const dT = ziel.pfade.ausKubisch( transformiereTeilpfade( ziel.pfade.zuKubisch( d ), m ), 4 );
				tab = { d: dT, tabelle: ziel.pfade.pfadTabelle( dT, 600 ) };
			}
			this.pfadTabellen.set( schluessel, tab );
			return tab;
		}

		/* Berechnet den Zustand aller animierten Elemente zum Zeitpunkt t (ms innerhalb der Dauer) */
		zustand( t ) {
			const erg = new Map();
			const ctx = this.kontext();
			for ( const pa of Object.keys( this.projekt.elemente ) ) {
				const e = this.projekt.elemente[ pa ];
				if ( ! e || ! e.spuren ) {
					continue;
				}
				const w = {};
				for ( const eig of Object.keys( e.spuren ) ) {
					if ( e.spuren[ eig ] && e.spuren[ eig ].length ) {
						w[ eig ] = wertBei( eig, e.spuren[ eig ], t, ctx );
					}
				}
				erg.set( pa, w );
			}
			return erg;
		}

		/* Transformationsmatrix eines Elements aus den Werten w */
		matrix( pa, w ) {
			const g = this.grundVon( pa );
			const hatTrans = TRANSFORM_SPUREN.some( ( k ) => w[ k ] !== undefined );
			if ( ! hatTrans ) {
				return null;
			}
			const A = this.ankerEltern( pa );
			const p = w.position || [ 0, 0 ];
			let m = M.verschiebung( p[ 0 ] + A[ 0 ], p[ 1 ] + A[ 1 ] );
			if ( w.bahn !== undefined ) {
				const tab = this.bahnTabelle( pa );
				if ( tab ) {
					const e = this.projekt.elemente[ pa ];
					const pt = tab.tabelle.bei( Math.max( 0, Math.min( 1, w.bahn / 100 ) ) );
					m = M.verschiebung( pt.x + p[ 0 ], pt.y + p[ 1 ] );
					if ( e.bahn.ausrichten ) {
						m = M.mal( m, M.drehung( pt.winkel + ( e.bahn.versatz || 0 ) ) );
					}
				}
			}
			if ( w.drehung ) {
				m = M.mal( m, M.drehung( w.drehung ) );
			}
			if ( w.scherung ) {
				if ( w.scherung[ 0 ] ) {
					m = M.mal( m, M.scherX( w.scherung[ 0 ] ) );
				}
				if ( w.scherung[ 1 ] ) {
					m = M.mal( m, M.scherY( w.scherung[ 1 ] ) );
				}
			}
			if ( w.skalierung ) {
				m = M.mal( m, M.skalierung( w.skalierung[ 0 ], w.skalierung[ 1 ] ) );
			}
			m = M.mal( m, M.verschiebung( -A[ 0 ], -A[ 1 ] ) );
			return M.mal( m, g.basis );
		}

		/* Setzt die Werte zum Zeitpunkt t ins lebende SVG */
		anwenden( t ) {
			const zust = this.zustand( t );
			for ( const [ pa, w ] of zust ) {
				this.elementAnwenden( pa, w );
			}
			this.stroboAnwenden( t );
			return zust;
		}

		/* Stroboskop: Abdrücke eines Elements in gleichen Zeitabständen (Kopien mit dem Zustand zum Zeitpunkt k·Δt) */
		stroboKopien( pa ) {
			const e = this.projekt.elemente[ pa ];
			const el = this.el( pa );
			const s = e && e.strobo;
			const alt = Array.from( this.svg.querySelectorAll( '[data-pa-kopie="' + pa + '"]' ) );
			const sig = s && s.aktiv ? JSON.stringify( [ e.spuren, s, e.anker, e.bahn, this.projekt.dauer ] ) : '';
			if ( alt.length && alt[ 0 ].getAttribute( 'data-sig' ) === sig ) {
				return alt;
			}
			alt.forEach( ( k ) => k.remove() );
			if ( ! sig || ! el ) {
				return [];
			}
			const D = this.projekt.dauer;
			const dt = Math.max( 20, s.abstand || 250 );
			const von = Math.max( 0, s.von || 0 ), bis = Math.min( D, s.bis == null ? D : s.bis );
			const kopien = [];
			for ( let t = von, i = 0; t <= bis + 1e-6 && i < 400; t += dt, i++ ) {
				const k = el.cloneNode( true );
				k.removeAttribute( 'id' );
				k.removeAttribute( 'data-pa' );
				for ( const x of k.querySelectorAll( '[id],[data-pa]' ) ) {
					x.removeAttribute( 'id' );
					x.removeAttribute( 'data-pa' );
				}
				k.setAttribute( 'data-pa-kopie', pa );
				k.setAttribute( 'data-zeit', String( Math.round( t ) ) );
				k.setAttribute( 'data-sig', sig );
				k.setAttribute( 'pointer-events', 'none' );
				const w = this.zustand( t ).get( pa ) || {};
				this.elementAnwenden( pa, w, k );
				const d = w.deckkraft === undefined ? 1 : w.deckkraft;
				k.style.setProperty( 'opacity', zahl( Math.max( 0, Math.min( 1, d ) ) * ( s.deckkraft == null ? 0.35 : s.deckkraft ), 4 ) );
				el.parentNode.insertBefore( k, el );
				kopien.push( k );
			}
			return kopien;
		}
		stroboAnwenden( t ) {
			for ( const pa of Object.keys( this.projekt.elemente ) ) {
				const kopien = this.stroboKopien( pa );
				const s = this.projekt.elemente[ pa ].strobo;
				for ( const k of kopien ) {
					const sichtbar = s.modus === 'fest' || parseFloat( k.getAttribute( 'data-zeit' ) ) <= t + 0.5;
					k.style.setProperty( 'visibility', sichtbar ? 'visible' : 'hidden' );
				}
			}
			for ( const k of Array.from( this.svg.querySelectorAll( '[data-pa-kopie]' ) ) ) {
				const pa = k.getAttribute( 'data-pa-kopie' );
				const e = this.projekt.elemente[ pa ];
				if ( ! e || ! e.strobo || ! e.strobo.aktiv ) {
					k.remove();
				}
			}
		}

		/* Stellt ein Element auf seinen Grundzustand zurück (z. B. nach Löschen einer Spur) */
		zuruecksetzen( pa ) {
			const el = this.el( pa ), g = this.grund.get( pa );
			if ( ! el || ! g ) {
				return;
			}
			for ( const n of Object.keys( g.attr ) ) {
				if ( g.attr[ n ] == null ) {
					el.removeAttribute( n );
				} else {
					el.setAttribute( n, g.attr[ n ] );
				}
			}
			const h = this.hilfen;
			if ( h ) {
				for ( const x of h.querySelectorAll( '[data-pa-fuer="' + pa + '"]' ) ) {
					x.remove();
				}
			}
			this.grund.delete( pa );
		}

		elementAnwenden( pa, w, kopie ) {
			const el = kopie || this.el( pa );
			if ( ! el ) {
				return;
			}
			const g = this.grundVon( pa );
			const stil = el.style;
			const m = this.matrix( pa, w );
			if ( m ) {
				el.setAttribute( 'transform', M.text( m ) );
			}
			const setze = ( css, v ) => {
				if ( v === undefined ) {
					return;
				}
				stil.setProperty( css, String( v ) );
			};
			if ( w.deckkraft !== undefined ) {
				setze( 'opacity', zahl( Math.max( 0, Math.min( 1, w.deckkraft ) ), 4 ) );
			}
			for ( const eig of [ 'fuellung', 'kontur' ] ) {
				if ( w[ eig ] === undefined ) {
					continue;
				}
				const css = EIGENSCHAFTEN[ eig ].attr;
				const v = w[ eig ];
				if ( v && typeof v === 'object' && v.mischVerlauf && kopie ) {
					setze( css, farbeHex( v.mischVerlauf.stopps[ 0 ] ? v.mischVerlauf.stopps[ 0 ].farbe : [ 0, 0, 0, 1 ] ) );
				} else if ( v && typeof v === 'object' && v.mischVerlauf ) {
					const id = 'pa-v-' + pa + '-' + css;
					let vel = this.hilfsDefs().querySelector( '[id="' + id + '"]' );
					vel = verlaufSchreiben( this.svg.ownerDocument, vel, v.mischVerlauf );
					vel.id = id;
					vel.setAttribute( 'data-pa-fuer', pa );
					if ( ! vel.parentNode ) {
						this.hilfsDefs().appendChild( vel );
					}
					setze( css, 'url(#' + id + ')' );
				} else {
					setze( css, v );
				}
			}
			if ( w.fuellDeckkraft !== undefined ) {
				setze( 'fill-opacity', zahl( w.fuellDeckkraft, 4 ) );
			}
			if ( w.konturDeckkraft !== undefined ) {
				setze( 'stroke-opacity', zahl( w.konturDeckkraft, 4 ) );
			}
			if ( w.konturBreite !== undefined ) {
				setze( 'stroke-width', zahl( Math.max( 0, w.konturBreite ), 4 ) );
			}
			if ( w.zeichnen !== undefined ) {
				const L = this.laenge( pa );
				const a = Math.max( 0, Math.min( 100, Math.min( w.zeichnen[ 0 ], w.zeichnen[ 1 ] ) ) ) / 100 * L;
				const b = Math.max( 0, Math.min( 100, Math.max( w.zeichnen[ 0 ], w.zeichnen[ 1 ] ) ) ) / 100 * L;
				setze( 'stroke-dasharray', zahl( Math.max( 0.0001, b - a ), 3 ) + ' ' + zahl( L + 1, 3 ) );
				setze( 'stroke-dashoffset', zahl( -a, 3 ) );
			} else {
				if ( w.strichMuster !== undefined ) {
					setze( 'stroke-dasharray', w.strichMuster || 'none' );
				}
				if ( w.strichVersatz !== undefined ) {
					setze( 'stroke-dashoffset', zahl( w.strichVersatz, 3 ) );
				}
			}
			if ( w.form !== undefined ) {
				el.setAttribute( 'd', w.form );
			}
			if ( w.groesse !== undefined ) {
				const [ a, b ] = w.groesse.map( ( v ) => Math.max( 0, v ) );
				if ( el.localName === 'circle' ) {
					el.setAttribute( 'r', zahl( a ) );
				} else if ( el.localName === 'ellipse' ) {
					el.setAttribute( 'rx', zahl( a ) );
					el.setAttribute( 'ry', zahl( b ) );
				} else {
					el.setAttribute( 'width', zahl( a ) );
					el.setAttribute( 'height', zahl( b ) );
				}
			}
			if ( w.eckenradius !== undefined ) {
				el.setAttribute( 'rx', zahl( Math.max( 0, w.eckenradius[ 0 ] ) ) );
				el.setAttribute( 'ry', zahl( Math.max( 0, w.eckenradius[ 1 ] ) ) );
			}
			if ( w.linienende !== undefined ) {
				el.setAttribute( 'x2', zahl( w.linienende[ 0 ] ) );
				el.setAttribute( 'y2', zahl( w.linienende[ 1 ] ) );
			}
			if ( w.mischmodus !== undefined ) {
				setze( 'mix-blend-mode', w.mischmodus );
			}
			if ( w.sichtbar !== undefined ) {
				setze( 'visibility', w.sichtbar );
			}
			if ( w.stoppFarbe !== undefined ) {
				setze( 'stop-color', w.stoppFarbe );
			}
			if ( w.stoppDeckkraft !== undefined ) {
				setze( 'stop-opacity', zahl( w.stoppDeckkraft, 4 ) );
			}
			if ( w.stoppVersatz !== undefined ) {
				el.setAttribute( 'offset', zahl( Math.max( 0, Math.min( 1, w.stoppVersatz ) ), 4 ) );
			}
			if ( ! kopie && FILTER_SPUREN.some( ( k ) => w[ k ] !== undefined ) ) {
				const f = this.filterSchreiben( pa, w, g );
				setze( 'filter', 'url(#' + f.id + ')' );
			}
		}

		laenge( pa ) {
			const schluessel = 'L' + pa;
			if ( ! this.pfadTabellen.has( schluessel ) ) {
				const el = this.el( pa );
				let L = 0;
				try {
					L = el.getTotalLength();
				} catch ( e ) {
					L = 0;
				}
				this.pfadTabellen.set( schluessel, L );
			}
			return this.pfadTabellen.get( schluessel );
		}

		/* Filterkette für ein Element: Unschärfe → Helligkeit/Kontrast → Sättigung/Graustufen → Farbton → Schatten */
		filterSchreiben( pa, w ) {
			const id = 'pa-f-' + pa;
			const dok = this.svg.ownerDocument;
			let f = this.hilfsDefs().querySelector( '[id="' + id + '"]' );
			if ( ! f ) {
				f = dok.createElementNS( SVGNS, 'filter' );
				f.id = id;
				f.setAttribute( 'data-pa-fuer', pa );
				f.setAttribute( 'x', '-50%' );
				f.setAttribute( 'y', '-50%' );
				f.setAttribute( 'width', '200%' );
				f.setAttribute( 'height', '200%' );
				f.setAttribute( 'color-interpolation-filters', 'sRGB' );
				this.hilfsDefs().appendChild( f );
			}
			const teile = filterTeile( w );
			const schluessel = teile.map( ( t ) => t.tag + ( t.ergebnis || '' ) ).join( ',' );
			if ( f.getAttribute( 'data-aufbau' ) !== schluessel ) {
				while ( f.firstChild ) {
					f.firstChild.remove();
				}
				for ( const t of teile ) {
					f.appendChild( filterElement( dok, t ) );
				}
				f.setAttribute( 'data-aufbau', schluessel );
			} else {
				teile.forEach( ( t, i ) => filterWerte( f.children[ i ], t ) );
			}
			return f;
		}
	}

	/* Filterprimitive als neutrale Beschreibung (für Vorschau und Export) */
	function filterTeile( w ) {
		const teile = [];
		const v = ( k, std ) => ( w[ k ] === undefined ? std : w[ k ] );
		if ( w.unschaerfe !== undefined ) {
			teile.push( { tag: 'feGaussianBlur', attr: { stdDeviation: Math.max( 0, v( 'unschaerfe', 0 ) ) } } );
		}
		if ( w.helligkeit !== undefined || w.kontrast !== undefined ) {
			const b = Math.max( 0, v( 'helligkeit', 100 ) ) / 100, c = Math.max( 0, v( 'kontrast', 100 ) ) / 100;
			const steigung = b * c, achse = 0.5 - 0.5 * c;
			teile.push( { tag: 'feComponentTransfer', kanaele: { type: 'linear', slope: steigung, intercept: achse } } );
		}
		if ( w.saettigung !== undefined || w.graustufen !== undefined ) {
			const s = Math.max( 0, v( 'saettigung', 100 ) ) / 100 * ( 1 - Math.max( 0, Math.min( 100, v( 'graustufen', 0 ) ) ) / 100 );
			teile.push( { tag: 'feColorMatrix', attr: { type: 'saturate', values: s } } );
		}
		if ( w.farbton !== undefined ) {
			teile.push( { tag: 'feColorMatrix', attr: { type: 'hueRotate', values: v( 'farbton', 0 ) } } );
		}
		if ( w.schatten !== undefined || w.schattenUnschaerfe !== undefined || w.schattenFarbe !== undefined ) {
			const s = v( 'schatten', [ 4, 4 ] );
			const fb = farbeLesen( v( 'schattenFarbe', '#000000' ) ) || [ 0, 0, 0, 1 ];
			teile.push( { tag: 'feDropShadow', attr: { dx: s[ 0 ], dy: s[ 1 ], stdDeviation: Math.max( 0, v( 'schattenUnschaerfe', 4 ) ), 'flood-color': farbeHex( fb ), 'flood-opacity': fb[ 3 ] == null ? 0.5 : Math.min( 1, fb[ 3 ] ) * 0.5 } } );
		}
		return teile;
	}
	function filterElement( dok, t ) {
		const el = dok.createElementNS( SVGNS, t.tag );
		if ( t.kanaele ) {
			for ( const k of [ 'feFuncR', 'feFuncG', 'feFuncB' ] ) {
				el.appendChild( dok.createElementNS( SVGNS, k ) );
			}
		}
		filterWerte( el, t );
		return el;
	}
	function filterWerte( el, t ) {
		if ( ! el ) {
			return;
		}
		for ( const n of Object.keys( t.attr || {} ) ) {
			const v = t.attr[ n ];
			el.setAttribute( n, typeof v === 'number' ? zahl( v, 4 ) : v );
		}
		if ( t.kanaele ) {
			for ( const k of el.children ) {
				for ( const n of Object.keys( t.kanaele ) ) {
					const v = t.kanaele[ n ];
					k.setAttribute( n, typeof v === 'number' ? zahl( v, 4 ) : v );
				}
			}
		}
	}

	/* ------------------------------------------------------------------ */
	/* Geometrie-Hilfen                                                   */
	/* ------------------------------------------------------------------ */
	function pfadAlsD( el ) {
		const pf = ziel.pfade;
		const z = ( n ) => parseFloat( el.getAttribute( n ) ) || 0;
		switch ( el.localName ) {
			case 'path': return el.getAttribute( 'd' ) || '';
			case 'rect': {
				/* SVG: fehlt rx oder ry, gilt der andere Wert */
				const hatRx = el.hasAttribute( 'rx' ), hatRy = el.hasAttribute( 'ry' );
				const rx = hatRx ? z( 'rx' ) : z( 'ry' ), ry = hatRy ? z( 'ry' ) : z( 'rx' );
				return pf.rechteckZuPfad( z( 'x' ), z( 'y' ), z( 'width' ), z( 'height' ), rx, ry );
			}
			case 'circle': return pf.ellipseZuPfad( z( 'cx' ), z( 'cy' ), z( 'r' ), z( 'r' ) );
			case 'ellipse': return pf.ellipseZuPfad( z( 'cx' ), z( 'cy' ), z( 'rx' ), z( 'ry' ) );
			case 'line': return pf.linieZuPfad( z( 'x1' ), z( 'y1' ), z( 'x2' ), z( 'y2' ) );
			case 'polyline': return pf.polyZuPfad( el.getAttribute( 'points' ) || '', false );
			case 'polygon': return pf.polyZuPfad( el.getAttribute( 'points' ) || '', true );
		}
		return '';
	}
	/* Matrix, die Koordinaten von el in die Koordinaten des Elements ziel umrechnet */
	function matrixZwischen( el, zielEl ) {
		try {
			const a = el.getCTM(), b = zielEl.getCTM ? zielEl.getCTM() : null;
			if ( a && b ) {
				const ma = [ a.a, a.b, a.c, a.d, a.e, a.f ];
				const mb = [ b.a, b.b, b.c, b.d, b.e, b.f ];
				return M.mal( M.inv( mb ), ma );
			}
		} catch ( e ) { /* Rückfall */ }
		return M.eins();
	}
	function transformiereTeilpfade( teilpfade, m ) {
		return teilpfade.map( ( tp ) => ( {
			start: M.punkt( m, tp.start[ 0 ], tp.start[ 1 ] ),
			geschlossen: tp.geschlossen,
			segmente: tp.segmente.map( ( s ) => M.punkt( m, s[ 0 ], s[ 1 ] ).concat( M.punkt( m, s[ 2 ], s[ 3 ] ), M.punkt( m, s[ 4 ], s[ 5 ] ) ) ),
		} ) );
	}

	/* ------------------------------------------------------------------ */
	/* SVG einlesen                                                       */
	/* ------------------------------------------------------------------ */
	const UNSICHER = [ 'script', 'foreignObject', 'iframe', 'object', 'embed' ];
	/* Bereinigt und kennzeichnet ein SVG. Liefert { svg: SVGSVGElement (losgelöst), text } */
	function svgEinlesen( text ) {
		const dok = new DOMParser().parseFromString( text, 'image/svg+xml' );
		const fehler = dok.querySelector( 'parsererror' );
		const svg = dok.documentElement;
		if ( fehler || ! svg || svg.localName !== 'svg' ) {
			throw new Error( 'kein-svg' );
		}
		/* Sicherheit: Skripte und Ereignis-Attribute entfernen, externe Verweise in Links unschädlich machen */
		for ( const tag of UNSICHER ) {
			for ( const el of Array.from( svg.getElementsByTagName( tag ) ) ) {
				el.remove();
			}
		}
		let n = 0;
		const alle = [ svg ].concat( Array.from( svg.getElementsByTagName( '*' ) ) );
		for ( const el of alle ) {
			for ( const a of Array.from( el.attributes ) ) {
				if ( /^on/i.test( a.name ) ) {
					el.removeAttribute( a.name );
				}
				if ( /href$/i.test( a.name ) && /^\s*javascript:/i.test( a.value ) ) {
					el.removeAttribute( a.name );
				}
			}
			if ( el !== svg && ! el.hasAttribute( 'data-pa' ) ) {
				/* fortlaufende Nummern, vorhandene bleiben (Projektdatei) */
			}
		}
		for ( const el of alle ) {
			const v = parseInt( el.getAttribute( 'data-pa' ), 10 );
			if ( v > n ) {
				n = v;
			}
		}
		for ( const el of alle ) {
			if ( el !== svg && ! el.hasAttribute( 'data-pa' ) && el.namespaceURI === SVGNS ) {
				el.setAttribute( 'data-pa', String( ++n ) );
			}
		}
		/* Größe: viewBox sicherstellen */
		if ( ! svg.getAttribute( 'viewBox' ) ) {
			const b = parseFloat( svg.getAttribute( 'width' ) ) || 800;
			const h = parseFloat( svg.getAttribute( 'height' ) ) || 600;
			svg.setAttribute( 'viewBox', '0 0 ' + b + ' ' + h );
		}
		return { svg, text: new XMLSerializer().serializeToString( svg ), naechste: n };
	}

	function viewBox( svg ) {
		const v = ( svg.getAttribute( 'viewBox' ) || '0 0 800 600' ).split( /[\s,]+/ ).map( parseFloat );
		return { x: v[ 0 ] || 0, y: v[ 1 ] || 0, breite: v[ 2 ] || 800, hoehe: v[ 3 ] || 600 };
	}

	function neuesProjekt( svgText ) {
		return {
			version: 1,
			svg: svgText,
			dauer: 3000,
			schleife: { anzahl: 0, richtung: 'normal', fuellung: 'forwards' },
			tempo: 100,
			start: 'laden',
			hoverZurueck: false,
			hintergrund: '',
			elemente: {},
		};
	}

	/* ------------------------------------------------------------------ */
	/* SVGator-Dateien übernehmen (CSS-Animationen → Schlüsselbilder)     */
	/* ------------------------------------------------------------------ */
	function cssTexte( svg ) {
		const teile = [];
		for ( const st of Array.from( svg.getElementsByTagName( 'style' ) ) ) {
			let t = st.textContent || '';
			t = t.replace( /@import\s+(?:url\()?\s*["']?data:text\/css;base64,([A-Za-z0-9+/=]+)["']?\s*\)?\s*;?/g, ( _, b ) => {
				try {
					return decodeURIComponent( escape( atob( b ) ) );
				} catch ( e ) {
					return '';
				}
			} );
			teile.push( { el: st, text: t } );
		}
		return teile;
	}
	function klammerBlock( s, start ) {
		/* liefert Index der schließenden Klammer zu s[start] === '{' */
		let tiefe = 0;
		for ( let i = start; i < s.length; i++ ) {
			if ( s[ i ] === '{' ) {
				tiefe++;
			} else if ( s[ i ] === '}' ) {
				tiefe--;
				if ( tiefe === 0 ) {
					return i;
				}
			}
		}
		return s.length - 1;
	}
	function zeitMs( s ) {
		const m = String( s ).match( /([\d.]+)\s*(ms|s)/ );
		return m ? parseFloat( m[ 1 ] ) * ( m[ 2 ] === 's' ? 1000 : 1 ) : 0;
	}
	function transformListe( s ) {
		const r = { tx: 0, ty: 0, rot: 0, sx: 1, sy: 1, kx: 0, ky: 0, reihenfolge: [] };
		const re = /(translate|translateX|translateY|rotate|scale|scaleX|scaleY|skew|skewX|skewY|matrix)\(([^)]*)\)/g;
		let m;
		while ( ( m = re.exec( s ) ) ) {
			const w = m[ 2 ].split( /[\s,]+/ ).filter( Boolean ).map( ( x ) => parseFloat( x ) );
			r.reihenfolge.push( m[ 1 ] );
			switch ( m[ 1 ] ) {
				case 'translate': r.tx = w[ 0 ] || 0; r.ty = w[ 1 ] || 0; break;
				case 'translateX': r.tx = w[ 0 ] || 0; break;
				case 'translateY': r.ty = w[ 0 ] || 0; break;
				case 'rotate': r.rot = w[ 0 ] || 0; break;
				case 'scale': r.sx = w[ 0 ]; r.sy = w[ 1 ] == null ? w[ 0 ] : w[ 1 ]; break;
				case 'scaleX': r.sx = w[ 0 ]; break;
				case 'scaleY': r.sy = w[ 0 ]; break;
				case 'skew': r.kx = w[ 0 ] || 0; r.ky = w[ 1 ] || 0; break;
				case 'skewX': r.kx = w[ 0 ] || 0; break;
				case 'skewY': r.ky = w[ 0 ] || 0; break;
			}
		}
		return r;
	}
	function zeitfunktion( s ) {
		s = String( s || '' ).trim();
		if ( ! s ) {
			return null;
		}
		const m = s.match( /cubic-bezier\(([^)]*)\)/ );
		if ( m ) {
			return 'bezier(' + m[ 1 ].split( /[\s,]+/ ).filter( Boolean ).map( ( z ) => zahl( parseFloat( z ), 5 ) ).join( ',' ) + ')';
		}
		const st = s.match( /steps\((\d+)/ );
		if ( st ) {
			return 'stufen(' + st[ 1 ] + ')';
		}
		if ( BEZIER[ s ] ) {
			return s;
		}
		if ( s === 'step-end' ) {
			return 'halten';
		}
		return null;
	}

	/**
	 * Übernimmt CSS-@keyframes-Animationen (wie von SVGator erzeugt) in ein Projekt.
	 * Entfernt den versteckten Kennzeichnungsblock und die :has()-Bedingungen.
	 * Liefert { text, projekt, hinweise } oder null, wenn keine Animation gefunden wurde.
	 */
	function cssAnimationUebernehmen( text ) {
		const dok = new DOMParser().parseFromString( text, 'image/svg+xml' );
		const svg = dok.documentElement;
		if ( ! svg || svg.localName !== 'svg' ) {
			return null;
		}
		const css = cssTexte( svg );
		const alles = css.map( ( c ) => c.text ).join( '\n' );
		if ( ! /@keyframes/.test( alles ) ) {
			return null;
		}
		const hinweise = [];
		/* @keyframes sammeln */
		const keyframes = {};
		let rest = '';
		{
			let i = 0;
			const re = /@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{/g;
			let m;
			while ( ( m = re.exec( alles ) ) ) {
				rest += alles.slice( i, m.index );
				const ende = klammerBlock( alles, m.index + m[ 0 ].length - 1 );
				const inhalt = alles.slice( m.index + m[ 0 ].length, ende );
				const bilder = [];
				const reB = /([\d.%,\s\w]+)\{([^}]*)\}/g;
				let b;
				while ( ( b = reB.exec( inhalt ) ) ) {
					const lagen = b[ 1 ].split( ',' ).map( ( x ) => x.trim() ).map( ( x ) => x === 'from' ? 0 : x === 'to' ? 100 : parseFloat( x ) );
					const dekl = {};
					for ( const d of b[ 2 ].split( ';' ) ) {
						const k = d.indexOf( ':' );
						if ( k > 0 ) {
							dekl[ d.slice( 0, k ).trim() ] = d.slice( k + 1 ).trim();
						}
					}
					for ( const l of lagen ) {
						bilder.push( { lage: l, dekl } );
					}
				}
				bilder.sort( ( x, y ) => x.lage - y.lage );
				keyframes[ m[ 1 ] ] = bilder;
				i = ende + 1;
				re.lastIndex = i;
			}
			rest += alles.slice( i );
		}
		/* Regeln „#id { animation: … }“ */
		const zuordnung = [];
		const reR = /([^{}]+)\{([^{}]*)\}/g;
		let r;
		while ( ( r = reR.exec( rest ) ) ) {
			const sel = r[ 1 ].trim();
			const ids = sel.match( /#([\w-]+)\s*$/ );
			const anim = r[ 2 ].match( /animation\s*:\s*([^;]+)/ );
			if ( ids && anim ) {
				zuordnung.push( { id: ids[ 1 ], animation: anim[ 1 ].trim() } );
			}
		}
		if ( ! zuordnung.length ) {
			return null;
		}
		/* Versteckte Kennzeichnung (display:none !important) entfernen */
		for ( const g of Array.from( svg.querySelectorAll( '[style*="display:none !important"], [style*="display: none !important"]' ) ) ) {
			g.remove();
		}
		/* <style> mit Animationen entfernen, übrige Regeln (ohne :has()-Bedingungen) behalten */
		for ( const c of css ) {
			const ohne = c.text.replace( /@(?:-webkit-)?keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, '' ).replace( /[^{}]+\{[^{}]*animation\s*:[^{}]*\}/g, '' ).trim();
			if ( ohne ) {
				c.el.textContent = ohne.replace( /svg\[[^\]]*\](?::has\([^)]*\))+\s*/g, '' );
			} else {
				c.el.remove();
			}
		}
		const eingelesen = svgEinlesen( new XMLSerializer().serializeToString( svg ) );
		const neu = eingelesen.svg;
		const projekt = neuesProjekt( eingelesen.text );
		let dauer = 0, anzahl = 0, richtung = 'normal';
		for ( const z of zuordnung ) {
			const el = neu.querySelector( '[id="' + CSS.escape( z.id ) + '"]' );
			if ( ! el ) {
				continue;
			}
			const teile = z.animation.split( /\s+/ );
			const name = teile.find( ( t ) => keyframes[ t ] );
			const bilder = name && keyframes[ name ];
			if ( ! bilder || ! bilder.length ) {
				continue;
			}
			const D = zeitMs( teile.find( ( t ) => /\d(ms|s)$/.test( t ) ) || '1s' );
			dauer = Math.max( dauer, D );
			if ( teile.includes( 'infinite' ) ) {
				anzahl = 0;
			} else {
				const zahlTeil = teile.find( ( t ) => /^\d+(\.\d+)?$/.test( t ) );
				if ( zahlTeil ) {
					anzahl = Math.max( anzahl, parseFloat( zahlTeil ) );
				}
			}
			for ( const rr of [ 'alternate-reverse', 'alternate', 'reverse' ] ) {
				if ( teile.includes( rr ) ) {
					richtung = rr;
					break;
				}
			}
			const standardE = zeitfunktion( ( z.animation.match( /cubic-bezier\([^)]*\)|steps\([^)]*\)|\b(?:linear|ease-in-out|ease-in|ease-out|ease)\b/ ) || [] )[ 0 ] ) || 'linear';
			const pa = el.getAttribute( 'data-pa' );
			const eintrag = projekt.elemente[ pa ] || ( projekt.elemente[ pa ] = { spuren: {} } );
			const zeit = ( b ) => Math.round( b.lage / 100 * D );
			const eOf = ( b ) => zeitfunktion( b.dekl[ 'animation-timing-function' ] ) || standardE;
			const spurAus = ( fn ) => bilder.filter( ( b ) => fn( b.dekl ) !== undefined ).map( ( b ) => ( { t: zeit( b ), w: fn( b.dekl ), e: eOf( b ) } ) );
			const bilderTransform = bilder.filter( ( b ) => b.dekl.transform );
			if ( bilderTransform.length ) {
				const tl = bilderTransform.map( ( b ) => ( { b, tr: transformListe( b.dekl.transform ) } ) );
				const t0 = tl[ 0 ].tr;
				const verschiebungKonstant = tl.every( ( x ) => Math.abs( x.tr.tx - t0.tx ) < 1e-6 && Math.abs( x.tr.ty - t0.ty ) < 1e-6 );
				/* CSS-transform ersetzt das transform-Attribut: Basis = Verschiebung, Anker im Ursprung */
				el.setAttribute( 'transform', 'translate(' + zahl( t0.tx, 6 ) + ',' + zahl( t0.ty, 6 ) + ')' );
				eintrag.anker = [ 0, 0 ];
				const spur = ( fn ) => tl.map( ( x ) => ( { t: zeit( x.b ), w: fn( x.tr ), e: eOf( x.b ) } ) );
				if ( ! verschiebungKonstant ) {
					eintrag.spuren.position = spur( ( tr ) => [ tr.tx - t0.tx, tr.ty - t0.ty ] );
				}
				if ( tl.some( ( x ) => x.tr.rot !== t0.rot ) || t0.rot ) {
					eintrag.spuren.drehung = spur( ( tr ) => tr.rot );
				}
				if ( tl.some( ( x ) => x.tr.sx !== 1 || x.tr.sy !== 1 ) ) {
					eintrag.spuren.skalierung = spur( ( tr ) => [ tr.sx, tr.sy ] );
				}
				if ( tl.some( ( x ) => x.tr.kx || x.tr.ky ) ) {
					eintrag.spuren.scherung = spur( ( tr ) => [ tr.kx, tr.ky ] );
				}
			}
			const farbe = ( v ) => {
				if ( v === undefined ) {
					return undefined;
				}
				if ( istVerweis( v ) ) {
					return 'url(#' + verweisId( v ) + ')';
				}
				const f = farbeLesen( v );
				return f ? farbeHex( f ) : 'none';
			};
			const zahlW = ( v ) => ( v === undefined ? undefined : parseFloat( v ) );
			const zuordnen = {
				opacity: [ 'deckkraft', zahlW ],
				fill: [ el.localName === 'stop' ? 'stoppFarbe' : 'fuellung', farbe ],
				'fill-opacity': [ 'fuellDeckkraft', zahlW ],
				stroke: [ 'kontur', farbe ],
				'stroke-opacity': [ 'konturDeckkraft', zahlW ],
				'stroke-width': [ 'konturBreite', zahlW ],
				'stroke-dashoffset': [ 'strichVersatz', zahlW ],
				'stroke-dasharray': [ 'strichMuster', ( v ) => ( v === undefined ? undefined : v.replace( /px/g, '' ).replace( /,/g, ' ' ) ) ],
				'stop-color': [ 'stoppFarbe', farbe ],
				'stop-opacity': [ 'stoppDeckkraft', zahlW ],
				d: [ 'form', ( v ) => ( v === undefined ? undefined : ( v.match( /path\(\s*["']([^"']+)["']\s*\)/ ) || [] )[ 1 ] ) ],
				visibility: [ 'sichtbar', ( v ) => v ],
				'mix-blend-mode': [ 'mischmodus', ( v ) => v ],
			};
			for ( const css2 of Object.keys( zuordnen ) ) {
				const [ eig, fn ] = zuordnen[ css2 ];
				if ( ! bilder.some( ( b ) => b.dekl[ css2 ] !== undefined ) ) {
					continue;
				}
				const s = spurAus( ( d ) => fn( d[ css2 ] ) ).filter( ( k ) => k.w !== undefined );
				if ( ! s.length ) {
					continue;
				}
				const konstant = s.every( ( k ) => JSON.stringify( k.w ) === JSON.stringify( s[ 0 ].w ) );
				if ( konstant ) {
					/* unveränderlicher Wert: nur übernehmen, wenn er vom Grundwert abweicht */
					if ( eig === 'stoppFarbe' || eig === 'deckkraft' ) {
						continue;
					}
				}
				eintrag.spuren[ eig ] = s;
			}
			/* Bewegung entlang Pfad: offset-path + offset-distance */
			if ( bilder.some( ( b ) => b.dekl[ 'offset-distance' ] !== undefined ) ) {
				hinweise.push( 'bahn' );
			}
			if ( ! Object.keys( eintrag.spuren ).length ) {
				delete projekt.elemente[ pa ];
			}
		}
		projekt.dauer = Math.round( dauer ) || 3000;
		projekt.schleife.anzahl = anzahl;
		projekt.schleife.richtung = richtung;
		projekt.svg = new XMLSerializer().serializeToString( neu );
		return { text: projekt.svg, projekt, hinweise };
	}

	/* ------------------------------------------------------------------ */
	/* Ausfuhr                                                            */
	/* ------------------------------------------------------------------ */
	ziel.kern = {
		SVGNS, XLINK, M, zahl, farbeLesen, farbeHex, farbeMischen, istVerweis, verweisId,
		BEZIER, UEBERGAENGE, uebergangLesen, uebergangBezier, uebergangFunktion, uebergangUmkehren, bezierFunktion,
		EIGENSCHAFTEN, TRANSFORM_SPUREN, FILTER_SPUREN, eigenschaftenFuer, mischen, musterLesen,
		verlaufLesen, verlaufMischen, verlaufSchreiben, farbeAlsVerlauf, verlaufFarbeBei,
		spurSortieren, wertBei, animationsZeit, grundzustand, aktuellerWert, bbox, Szene,
		filterTeile, filterElement, pfadAlsD, matrixZwischen, transformiereTeilpfade,
		svgEinlesen, viewBox, neuesProjekt, cssAnimationUebernehmen,
	};
} )();
