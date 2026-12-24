/**
 * SVG-Animator – Lottie-Ausfuhr: wandelt ein Projekt in Bodymovin-JSON (Lottie 5.x) um,
 * wie es lottie-web, LottieFiles, lottie-android und lottie-ios abspielen.
 *
 * Aufbau: Formebenen (ty 4) mit einem Gruppenbaum. Jedes SVG-Element wird zu einer
 * Lottie-Gruppe ('gr') mit eigener Transformation ('tr'); Formen werden zu kubischen Pfaden ('sh'),
 * Füllung und Kontur zu 'fl'/'st' bzw. Verläufen 'gf'/'gs', „Linie zeichnen“ zu Trim Paths ('tm').
 * Spuren werden zu Schlüsselbildern: kubische Bézier-Übergänge bleiben als Lottie-Easing erhalten,
 * alles andere (elastisch, federnd, Schwingung, Bewegung entlang Pfad, …) wird bildgenau abgetastet.
 *
 * Transformationssemantik (wie lottie-web, TransformProperty):
 *   M = verschiebung(p) · drehung(r) · [drehung(−sa) · scherX(−sk) · drehung(sa)] · skalierung(s/100) · verschiebung(−a)
 *
 * Texte (nur erzeugenAsync) werden zu Formen: Weg 1 nimmt die echten Glyphenumrisse aus der Schriftdatei (schrift.js;
 * Option schriften oder Local Font Access API), die Lage jedes Zeichens kommt aus dem Browser-Layout. Ohne passende
 * Schrift wird der Text hochaufgelöst gerastert und seine Umrisse werden verfolgt und geglättet (Hinweis 'text-vektorisiert').
 * <image> (nur erzeugenAsync) wird zum Bild-Asset mit eigener Bildebene (ty 2) an seiner Stelle der Zeichenreihenfolge; die
 * Formebene wird dort geteilt. Animierte Vorfahren laufen über Null-Ebenen (ty 3), Deckkraft/Sichtbarkeit werden multipliziert.
 *
 * Nicht übertragbar (→ hinweise): Filter, Masken/Beschneidung, Mischmodus, animierte Bildstile,
 * Start per Klick/Hover/Sichtbarkeit, begrenzte Wiederholungszahl, Musterfüllungen.
 *
 * Nutzung: await PhysikalisSVGA.lottie.erzeugenAsync( projekt, { fps: 60, name, hintergrund: true, zielBreite: 1000,
 *            schriften: [ ArrayBuffer | Blob, … ], lokaleSchriften: true } )
 *   → { json, hinweise }   (braucht DOM: getBBox/getCTM über ausfuhr.arbeitsSzene, Canvas; Texte als Formen brauchen schrift.js)
 * PhysikalisSVGA.lottie.erzeugen( projekt, optionen ) arbeitet synchron ohne Texte und Bilder (Hinweise 'text'/'bild').
 * Die DOM-freien Umrechnungen stehen unter PhysikalisSVGA.lottie.intern (für Tests).
 *
 * Teil von Physikalis – Werkzeuge, GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';

	const ziel = ( globalThis.PhysikalisSVGA = globalThis.PhysikalisSVGA || {} );
	const K = () => ziel.kern;
	const P = () => ziel.pfade;
	const XLINK = 'http://www.w3.org/1999/xlink';
	const KAPPA = 0.5522847498307936; /* Kreisnäherung mit kubischen Bézierkurven (90°-Bogen) */
	const LIN = { art: 'linear' };
	const HALTEN = { art: 'halten' };
	const LOTTIE_VERSION = '5.7.4';

	/* ================================================================== */
	/* DOM-freie Hilfen                                                    */
	/* ================================================================== */

	function rund( x, stellen = 3 ) {
		if ( ! isFinite( x ) ) {
			return 0;
		}
		const f = Math.pow( 10, stellen );
		const r = Math.round( x * f ) / f;
		return r === 0 ? 0 : r; /* kein −0 */
	}
	const rundListe = ( l, stellen = 3 ) => l.map( ( x ) => rund( x, stellen ) );
	const begrenzen = ( x, a, b ) => Math.max( a, Math.min( b, x ) );
	const gleich = ( a, b ) => a === b || JSON.stringify( a ) === JSON.stringify( b );
	const tiefeKopie = ( o ) => JSON.parse( JSON.stringify( o ) );

	/* ------------------------------------------------------------------ */
	/* Farben                                                              */
	/* ------------------------------------------------------------------ */
	/* Farbtext → [r, g, b, a] mit r, g, b in 0…1 (a = Deckkraft der Farbe), null bei none */
	function farbe01( wert ) {
		const f = K().farbeLesen( wert );
		if ( ! f ) {
			return null;
		}
		return [ rund( f[ 0 ] / 255, 4 ), rund( f[ 1 ] / 255, 4 ), rund( f[ 2 ] / 255, 4 ), f[ 3 ] == null ? 1 : f[ 3 ] ];
	}
	/* Lottie-Farbwert (4. Stelle immer 1, Deckkraft steckt in o) */
	function lottieFarbe( wert ) {
		const f = Array.isArray( wert ) ? [ wert[ 0 ] / 255, wert[ 1 ] / 255, wert[ 2 ] / 255 ] : farbe01( wert );
		if ( ! f ) {
			return [ 0, 0, 0, 1 ];
		}
		return [ rund( f[ 0 ], 4 ), rund( f[ 1 ], 4 ), rund( f[ 2 ], 4 ), 1 ];
	}

	/* ------------------------------------------------------------------ */
	/* Pfade                                                               */
	/* ------------------------------------------------------------------ */
	/* Teilpfad { start, segmente: [[c1x,c1y,c2x,c2y,x,y]], geschlossen } → Lottie-Form { c, v, i, o } (Tangenten relativ) */
	function formAusTeilpfad( tp, stellen = 3 ) {
		const v = [ [ tp.start[ 0 ], tp.start[ 1 ] ] ];
		const ein = [ [ 0, 0 ] ];
		const aus = [];
		for ( const s of tp.segmente ) {
			const p = v[ v.length - 1 ];
			aus.push( [ s[ 0 ] - p[ 0 ], s[ 1 ] - p[ 1 ] ] );
			v.push( [ s[ 4 ], s[ 5 ] ] );
			ein.push( [ s[ 2 ] - s[ 4 ], s[ 3 ] - s[ 5 ] ] );
		}
		aus.push( [ 0, 0 ] );
		const zu = !! tp.geschlossen;
		if ( zu && v.length > 1 ) {
			const n = v.length - 1;
			if ( Math.abs( v[ n ][ 0 ] - v[ 0 ][ 0 ] ) < 1e-6 && Math.abs( v[ n ][ 1 ] - v[ 0 ][ 1 ] ) < 1e-6 ) {
				/* letzter Punkt = Startpunkt: Schließsegment nutzt o[letzter] und i[0] */
				ein[ 0 ] = ein[ n ];
				v.pop();
				ein.pop();
				aus.pop();
			}
		}
		const r = ( l ) => l.map( ( p ) => [ rund( p[ 0 ], stellen ), rund( p[ 1 ], stellen ) ] );
		return { c: zu, v: r( v ), i: r( ein ), o: r( aus ) };
	}

	/* Rechteck mit fester Struktur (8 Ecken, auch bei Radius 0) – Start bei (x+rx, y), im Uhrzeigersinn wie SVG */
	function rechteckForm( x, y, b, h, rx, ry ) {
		b = Math.max( 0, b );
		h = Math.max( 0, h );
		rx = Math.min( Math.max( 0, rx || 0 ), b / 2 );
		ry = Math.min( Math.max( 0, ry || 0 ), h / 2 );
		const kx = KAPPA * rx, ky = KAPPA * ry;
		return formRunden( {
			c: true,
			v: [ [ x + rx, y ], [ x + b - rx, y ], [ x + b, y + ry ], [ x + b, y + h - ry ], [ x + b - rx, y + h ], [ x + rx, y + h ], [ x, y + h - ry ], [ x, y + ry ] ],
			i: [ [ -kx, 0 ], [ 0, 0 ], [ 0, -ky ], [ 0, 0 ], [ kx, 0 ], [ 0, 0 ], [ 0, ky ], [ 0, 0 ] ],
			o: [ [ 0, 0 ], [ kx, 0 ], [ 0, 0 ], [ 0, ky ], [ 0, 0 ], [ -kx, 0 ], [ 0, 0 ], [ 0, -ky ] ],
		} );
	}
	/* Ellipse mit 4 Ecken – Start bei (cx+rx, cy), im Uhrzeigersinn wie SVG */
	function ellipseForm( cx, cy, rx, ry ) {
		rx = Math.max( 0, rx || 0 );
		ry = Math.max( 0, ry || 0 );
		const kx = KAPPA * rx, ky = KAPPA * ry;
		return formRunden( {
			c: true,
			v: [ [ cx + rx, cy ], [ cx, cy + ry ], [ cx - rx, cy ], [ cx, cy - ry ] ],
			i: [ [ 0, -ky ], [ kx, 0 ], [ 0, ky ], [ -kx, 0 ] ],
			o: [ [ 0, ky ], [ -kx, 0 ], [ 0, -ky ], [ kx, 0 ] ],
		} );
	}
	function linienForm( x1, y1, x2, y2 ) {
		return formRunden( { c: false, v: [ [ x1, y1 ], [ x2, y2 ] ], i: [ [ 0, 0 ], [ 0, 0 ] ], o: [ [ 0, 0 ], [ 0, 0 ] ] } );
	}
	function formRunden( f, stellen = 3 ) {
		const r = ( l ) => l.map( ( p ) => [ rund( p[ 0 ], stellen ), rund( p[ 1 ], stellen ) ] );
		return { c: f.c, v: r( f.v ), i: r( f.i ), o: r( f.o ) };
	}

	/* Lage und Richtung an Anfang und Ende eines Pfades (für Marker), Winkel in Grad */
	function pfadEnden( tps ) {
		if ( ! tps || ! tps.length || ! tps[ 0 ].segmente.length ) {
			return null;
		}
		const nichtNull = ( kandidaten ) => kandidaten.find( ( d ) => Math.hypot( d[ 0 ], d[ 1 ] ) > 1e-9 ) || [ 1, 0 ];
		const tp0 = tps[ 0 ], s0 = tp0.segmente[ 0 ], p0 = tp0.start;
		const d0 = nichtNull( [ [ s0[ 0 ] - p0[ 0 ], s0[ 1 ] - p0[ 1 ] ], [ s0[ 2 ] - p0[ 0 ], s0[ 3 ] - p0[ 1 ] ], [ s0[ 4 ] - p0[ 0 ], s0[ 5 ] - p0[ 1 ] ] ] );
		const tpL = tps[ tps.length - 1 ], n = tpL.segmente.length, sL = tpL.segmente[ n - 1 ];
		const vorher = n > 1 ? [ tpL.segmente[ n - 2 ][ 4 ], tpL.segmente[ n - 2 ][ 5 ] ] : tpL.start;
		const pe = [ sL[ 4 ], sL[ 5 ] ];
		const dE = nichtNull( [ [ pe[ 0 ] - sL[ 2 ], pe[ 1 ] - sL[ 3 ] ], [ pe[ 0 ] - sL[ 0 ], pe[ 1 ] - sL[ 1 ] ], [ pe[ 0 ] - vorher[ 0 ], pe[ 1 ] - vorher[ 1 ] ] ] );
		return {
			start: { x: p0[ 0 ], y: p0[ 1 ], w: Math.atan2( d0[ 1 ], d0[ 0 ] ) * 180 / Math.PI },
			ende: { x: pe[ 0 ], y: pe[ 1 ], w: Math.atan2( dE[ 1 ], dE[ 0 ] ) * 180 / Math.PI },
		};
	}

	/* ------------------------------------------------------------------ */
	/* Matrizen und Transformationen                                       */
	/* ------------------------------------------------------------------ */
	/* Zerlegung m = verschiebung · drehung · scherX(kx) · skalierung(sx, sy) */
	function zerlegen( m ) {
		const [ a, b, c, d, e, f ] = m;
		const sx = Math.hypot( a, b );
		const r = Math.atan2( b, a );
		const det = a * d - b * c;
		const sy = sx > 1e-12 ? det / sx : Math.hypot( c, d );
		const t = Math.abs( det ) > 1e-12 ? ( a * c + b * d ) / det : 0;
		return { tx: e, ty: f, r: r * 180 / Math.PI, kx: Math.atan( t ) * 180 / Math.PI, sx, sy };
	}
	/* Werte einer Lottie-Transformation aus einer SVG-Matrix (Anker im Ursprung) */
	function transformAusMatrix( m ) {
		const z = zerlegen( m );
		return {
			a: [ 0, 0 ],
			p: [ rund( z.tx, 3 ), rund( z.ty, 3 ) ],
			r: rund( z.r, 4 ),
			s: [ rund( z.sx * 100, 4 ), rund( z.sy * 100, 4 ) ],
			sk: rund( -z.kx, 4 ),
			sa: 0,
		};
	}
	/* Matrix einer Lottie-Transformation (Semantik von lottie-web) – für Tests und Prüfungen */
	function lottieMatrix( tr ) {
		const M = K().M;
		const a = tr.a || [ 0, 0 ], p = tr.p || [ 0, 0 ], s = tr.s || [ 100, 100 ];
		let m = M.verschiebung( p[ 0 ], p[ 1 ] );
		m = M.mal( m, M.drehung( tr.r || 0 ) );
		if ( tr.sk ) {
			const sa = tr.sa || 0;
			m = M.mal( m, M.mal( M.drehung( -sa ), M.mal( M.scherX( -tr.sk ), M.drehung( sa ) ) ) );
		}
		m = M.mal( m, M.skalierung( s[ 0 ] / 100, s[ 1 ] / 100 ) );
		return M.mal( m, M.verschiebung( -a[ 0 ], -a[ 1 ] ) );
	}
	const istEins = ( m ) => Math.abs( m[ 0 ] - 1 ) < 1e-9 && Math.abs( m[ 1 ] ) < 1e-9 && Math.abs( m[ 2 ] ) < 1e-9 && Math.abs( m[ 3 ] - 1 ) < 1e-9 && Math.abs( m[ 4 ] ) < 1e-9 && Math.abs( m[ 5 ] ) < 1e-9;

	/* SVG-Transformliste (z. B. gradientTransform) → Matrix */
	function transformParsen( text ) {
		const M = K().M;
		let m = M.eins();
		const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
		let t;
		while ( ( t = re.exec( String( text || '' ) ) ) ) {
			const w = t[ 2 ].split( /[\s,]+/ ).filter( Boolean ).map( Number );
			let n;
			switch ( t[ 1 ] ) {
				case 'matrix': n = w.length >= 6 ? w.slice( 0, 6 ) : M.eins(); break;
				case 'translate': n = M.verschiebung( w[ 0 ] || 0, w[ 1 ] || 0 ); break;
				case 'scale': n = M.skalierung( w[ 0 ] == null ? 1 : w[ 0 ], w[ 1 ] == null ? ( w[ 0 ] == null ? 1 : w[ 0 ] ) : w[ 1 ] ); break;
				case 'rotate':
					n = M.drehung( w[ 0 ] || 0 );
					if ( w.length >= 3 ) {
						n = M.mal( M.verschiebung( w[ 1 ], w[ 2 ] ), M.mal( n, M.verschiebung( -w[ 1 ], -w[ 2 ] ) ) );
					}
					break;
				case 'skewX': n = M.scherX( w[ 0 ] || 0 ); break;
				case 'skewY': n = M.scherY( w[ 0 ] || 0 ); break;
			}
			m = M.mal( m, n );
		}
		return m;
	}

	/* ------------------------------------------------------------------ */
	/* Verläufe                                                            */
	/* ------------------------------------------------------------------ */
	/* Linearer Verlauf unter affiner Abbildung m: Anfangs-/Endpunkt so, dass die Isolinien exakt erhalten bleiben */
	function linearVerlaufTransformieren( p1, p2, m ) {
		const M = K().M;
		const q1 = M.punkt( m, p1[ 0 ], p1[ 1 ] );
		const vx = p2[ 0 ] - p1[ 0 ], vy = p2[ 1 ] - p1[ 1 ];
		const vv = vx * vx + vy * vy;
		const det = m[ 0 ] * m[ 3 ] - m[ 1 ] * m[ 2 ];
		if ( vv < 1e-18 || Math.abs( det ) < 1e-18 ) {
			return [ q1, M.punkt( m, p2[ 0 ], p2[ 1 ] ) ];
		}
		/* n = L^(−T) v / |v|², Endpunkt = q1 + n / |n|² */
		const nx = ( m[ 3 ] * vx - m[ 1 ] * vy ) / det / vv;
		const ny = ( -m[ 2 ] * vx + m[ 0 ] * vy ) / det / vv;
		const nn = nx * nx + ny * ny;
		return [ q1, [ q1[ 0 ] + nx / nn, q1[ 1 ] + ny / nn ] ];
	}
	const konform = ( m ) => {
		const s = Math.max( Math.abs( m[ 0 ] ), Math.abs( m[ 1 ] ), Math.abs( m[ 2 ] ), Math.abs( m[ 3 ] ), 1e-12 );
		const tol = 1e-3 * s;
		return ( Math.abs( m[ 0 ] - m[ 3 ] ) < tol && Math.abs( m[ 1 ] + m[ 2 ] ) < tol ) || ( Math.abs( m[ 0 ] + m[ 3 ] ) < tol && Math.abs( m[ 1 ] - m[ 2 ] ) < tol );
	};
	/* Verlauf (aus kern.verlaufLesen) + Begrenzungsrahmen → Lottie-Geometrie { t, s, e, h, a } oder null */
	function verlaufGeometrie( v, box, hinweise ) {
		const M = K().M;
		let m = M.eins();
		if ( v.einheiten !== 'userSpaceOnUse' ) {
			if ( ! box || box.width <= 0 || box.height <= 0 ) {
				return null; /* SVG malt einen Rahmen-Verlauf ohne Fläche nicht */
			}
			m = [ box.width, 0, 0, box.height, box.x, box.y ];
		}
		if ( v.transform ) {
			m = M.mal( m, transformParsen( v.transform ) );
		}
		if ( hinweise && v.ausbreitung && v.ausbreitung !== 'pad' ) {
			hinweise.add( 'verlauf-ausbreitung' );
		}
		const z = ( n, std = 0 ) => {
			const x = parseFloat( v.attr[ n ] );
			return isFinite( x ) ? x : std;
		};
		if ( v.typ === 'linear' ) {
			const [ s, e ] = linearVerlaufTransformieren( [ z( 'x1' ), z( 'y1' ) ], [ z( 'x2', 1 ), z( 'y2' ) ], m );
			return { t: 1, s: rundListe( s ), e: rundListe( e ), h: 0, a: 0 };
		}
		const c = M.punkt( m, z( 'cx', 0.5 ), z( 'cy', 0.5 ) );
		const f = M.punkt( m, z( 'fx', z( 'cx', 0.5 ) ), z( 'fy', z( 'cy', 0.5 ) ) );
		const r = z( 'r', 0.5 ) * Math.sqrt( Math.abs( m[ 0 ] * m[ 3 ] - m[ 1 ] * m[ 2 ] ) );
		if ( hinweise && ! konform( m ) ) {
			hinweise.add( 'verlauf-verzerrt' );
		}
		const dx = f[ 0 ] - c[ 0 ], dy = f[ 1 ] - c[ 1 ], dist = Math.hypot( dx, dy );
		return {
			t: 2,
			s: rundListe( c ),
			e: rundListe( [ c[ 0 ] + Math.max( r, 1e-6 ), c[ 1 ] ] ),
			h: r > 0 ? rund( begrenzen( 100 * dist / r, 0, 99 ), 3 ) : 0,
			a: dist > 1e-9 ? rund( Math.atan2( dy, dx ) * 180 / Math.PI, 3 ) : 0,
		};
	}
	/* Farbstopps → Lottie-Zahlenliste [o, r, g, b, …, (o, a, …)] */
	function verlaufFarbListe( stopps, mitDeckkraft ) {
		const k = [];
		for ( const s of stopps ) {
			k.push( rund( s.o, 4 ), rund( s.farbe[ 0 ] / 255, 4 ), rund( s.farbe[ 1 ] / 255, 4 ), rund( s.farbe[ 2 ] / 255, 4 ) );
		}
		if ( mitDeckkraft ) {
			for ( const s of stopps ) {
				k.push( rund( s.o, 4 ), rund( s.farbe[ 3 ] == null ? 1 : begrenzen( s.farbe[ 3 ], 0, 1 ), 4 ) );
			}
		}
		return k;
	}

	/* ------------------------------------------------------------------ */
	/* Übergänge und Schlüsselbilder                                       */
	/* ------------------------------------------------------------------ */
	/* Übergangstext → { art: 'linear' | 'bezier' (b) | 'halten' | 'stufen' (n) | 'abtasten' } */
	function uebergangLottie( e ) {
		const k = K();
		const u = k.uebergangLesen( e );
		if ( u.name === 'halten' ) {
			return HALTEN;
		}
		if ( u.name === 'stufen' ) {
			return { art: 'stufen', n: Math.max( 1, ( u.p[ 0 ] | 0 ) || 1 ) };
		}
		const b = k.uebergangBezier( e );
		if ( b && b.length === 4 && b.every( ( x ) => isFinite( x ) ) && b[ 0 ] >= 0 && b[ 0 ] <= 1 && b[ 2 ] >= 0 && b[ 2 ] <= 1 ) {
			return { art: 'bezier', b: b.slice() };
		}
		return { art: 'abtasten' };
	}
	function easingObjekt( b, form ) {
		const z = ( x ) => rund( x, 4 );
		return form
			? { o: { x: z( b[ 0 ] ), y: z( b[ 1 ] ) }, i: { x: z( b[ 2 ] ), y: z( b[ 3 ] ) } }
			: { o: { x: [ z( b[ 0 ] ) ], y: [ z( b[ 1 ] ) ] }, i: { x: [ z( b[ 2 ] ) ], y: [ z( b[ 3 ] ) ] } };
	}

	/* Zeitrahmen der Ausgabe: Dauer, Richtung, Tempo, Bildrate */
	function zeitKontext( projekt, fps ) {
		const D = Math.max( 1, +projekt.dauer || 1 );
		const richtung = ( projekt.schleife && projekt.schleife.richtung ) || 'normal';
		const faktor = richtung === 'alternate' || richtung === 'alternate-reverse' ? 2 : 1;
		const tempo = Math.max( 1, +projekt.tempo || 100 ) / 100;
		fps = Math.max( 1, Math.min( 240, +fps || 60 ) );
		const op = Math.max( 1, Math.round( D * faktor / tempo / 1000 * fps ) );
		const msJeBild = D * faktor / op; /* Animations-ms je Ausgabebild */
		return { D, richtung, faktor, tempo, fps, op, msJeBild, bild: ( tAus ) => tAus / msJeBild };
	}
	/* Ausgabezeit (ms, 0 … D·faktor) → Animationszeit (ms, 0 … D) */
	function zeitAbbilden( tAus, Z ) {
		const D = Z.D;
		switch ( Z.richtung ) {
			case 'reverse': return D - tAus;
			case 'alternate': return tAus <= D ? tAus : 2 * D - tAus;
			case 'alternate-reverse': return tAus <= D ? D - tAus : tAus - D;
			default: return tAus;
		}
	}

	/* Wert einer Spur zum Zeitpunkt t mit eigenen Wert-/Mischfunktionen */
	function wertZurZeit( spur, t, wert, misch, opt = {} ) {
		const n = spur.length;
		if ( n === 1 || t <= spur[ 0 ].t ) {
			return wert( 0 );
		}
		if ( t >= spur[ n - 1 ].t ) {
			return wert( n - 1 );
		}
		let i = 0;
		while ( i < n - 2 && spur[ i + 1 ].t <= t ) {
			i++;
		}
		if ( opt.diskret ) {
			return wert( i );
		}
		const a = spur[ i ], b = spur[ i + 1 ];
		const p = b.t > a.t ? ( t - a.t ) / ( b.t - a.t ) : 1;
		const eFn = opt.eFn || ( ( kf ) => kf.e );
		return misch( i, K().uebergangFunktion( eFn( a ) )( p ) );
	}

	/**
	 * Spur → Zwischenliste [ { t (ms Animationszeit), w (Lottie-Wert), e (Übergang zum nächsten) } ] im Bereich [0, D].
	 * opt: { wert(i), misch(i, q), eFn(kf) → Übergangstext, diskret, msJeBild }
	 */
	function schluesselAusSpur( spur, opt, D ) {
		const n = spur.length;
		const eFn = opt.eFn || ( ( kf ) => kf.e );
		const schritt = Math.max( 1e-3, opt.msJeBild || 1000 / 60 );
		const liste = [];
		if ( ! n ) {
			return liste;
		}
		if ( n === 1 ) {
			return [ { t: begrenzen( spur[ 0 ].t, 0, D ), w: opt.wert( 0 ), e: LIN } ];
		}
		let ende = false;
		for ( let i = 0; i < n - 1; i++ ) {
			const a = spur[ i ], b = spur[ i + 1 ];
			if ( a.t >= D ) {
				liste.push( { t: Math.max( 0, Math.min( D, a.t ) ), w: opt.wert( i ), e: LIN } );
				ende = true;
				break;
			}
			if ( b.t <= 0 ) {
				continue;
			}
			if ( b.t <= a.t ) {
				liste.push( { t: a.t, w: opt.wert( i ), e: HALTEN } ); /* Sprung */
				continue;
			}
			const ue = opt.diskret ? HALTEN : uebergangLottie( eFn( a ) );
			const kreuzt = a.t < 0 || b.t > D;
			if ( ! kreuzt && ue.art !== 'abtasten' ) {
				if ( ue.art === 'stufen' ) {
					for ( let j = 0; j < ue.n; j++ ) {
						liste.push( { t: a.t + ( b.t - a.t ) * j / ue.n, w: j ? opt.misch( i, j / ue.n ) : opt.wert( i ), e: HALTEN } );
					}
				} else {
					liste.push( { t: a.t, w: opt.wert( i ), e: ue } );
				}
				continue;
			}
			if ( ue.art === 'halten' ) {
				liste.push( { t: Math.max( 0, a.t ), w: opt.wert( i ), e: HALTEN } );
				if ( b.t > D ) {
					liste.push( { t: D, w: opt.wert( i ), e: LIN } );
					ende = true;
					break;
				}
				continue;
			}
			/* abtasten: jedes Ausgabebild ein lineares Schlüsselbild */
			const f = K().uebergangFunktion( eFn( a ) );
			const t0 = Math.max( 0, a.t ), t1 = Math.min( D, b.t );
			const m = Math.max( 2, Math.ceil( ( t1 - t0 ) / schritt - 1e-9 ) );
			for ( let j = 0; j < m; j++ ) {
				const t = t0 + ( t1 - t0 ) * j / m;
				liste.push( { t, w: opt.misch( i, f( ( t - a.t ) / ( b.t - a.t ) ) ), e: LIN } );
			}
			if ( b.t > D ) {
				liste.push( { t: D, w: opt.misch( i, f( ( D - a.t ) / ( b.t - a.t ) ) ), e: LIN } );
				ende = true;
				break;
			}
		}
		if ( ! ende ) {
			liste.push( { t: Math.max( 0, spur[ n - 1 ].t ), w: opt.wert( n - 1 ), e: LIN } );
		}
		return liste;
	}

	/* Bézier-Übergang für die Gegenrichtung */
	const bezierUmkehren = ( b ) => [ 1 - b[ 2 ], 1 - b[ 3 ], 1 - b[ 0 ], 1 - b[ 1 ] ];

	/* Zwischenliste (Animationszeit) → Liste in Ausgabezeit unter Beachtung der Richtung */
	function richtungAnwenden( liste, Z ) {
		if ( ! liste.length || Z.richtung === 'normal' || ! Z.richtung ) {
			return liste;
		}
		const D = Z.D;
		const vor = liste.map( ( k ) => ( { t: k.t, w: k.w, e: k.e } ) );
		if ( vor[ 0 ].t > 0 ) {
			vor.unshift( { t: 0, w: vor[ 0 ].w, e: LIN } );
		}
		if ( vor[ vor.length - 1 ].t < D ) {
			vor[ vor.length - 1 ].e = LIN;
			vor.push( { t: D, w: vor[ vor.length - 1 ].w, e: LIN } );
		}
		const rueck = [];
		for ( let j = vor.length - 1; j >= 0; j-- ) {
			const t = D - vor[ j ].t;
			if ( j === 0 ) {
				rueck.push( { t, w: vor[ 0 ].w, e: LIN } );
				break;
			}
			const ev = vor[ j - 1 ].e;
			if ( ev.art === 'halten' ) {
				/* vorwärts: Wert j−1 bis zum Zeitpunkt j gehalten → rückwärts: Sprung auf Wert j−1 */
				rueck.push( { t, w: vor[ j ].w, e: HALTEN } );
				rueck.push( { t, w: vor[ j - 1 ].w, e: HALTEN } );
			} else if ( ev.art === 'bezier' ) {
				rueck.push( { t, w: vor[ j ].w, e: { art: 'bezier', b: bezierUmkehren( ev.b ) } } );
			} else {
				rueck.push( { t, w: vor[ j ].w, e: LIN } );
			}
		}
		const verschoben = ( l ) => l.map( ( k ) => ( { t: k.t + D, w: k.w, e: k.e } ) );
		switch ( Z.richtung ) {
			case 'reverse': return rueck;
			case 'alternate': return vor.slice( 0, -1 ).concat( verschoben( rueck ) );
			case 'alternate-reverse': return rueck.slice( 0, -1 ).concat( verschoben( vor ) );
		}
		return liste;
	}

	/* Überflüssige lineare Zwischenschlüssel entfernen (gleiche oder linear liegende Werte) */
	function vereinfachen( liste, toleranz = 1e-3 ) {
		if ( liste.length < 3 ) {
			return liste;
		}
		const zahlen = ( w ) => ( typeof w === 'number' ? [ w ] : ( Array.isArray( w ) && w.every( ( x ) => typeof x === 'number' ) ? w : null ) );
		for ( let j = 0; j < liste.length - 1; j++ ) {
			if ( liste[ j ].e.art !== 'linear' && gleich( liste[ j ].w, liste[ j + 1 ].w ) ) {
				liste[ j ] = { t: liste[ j ].t, w: liste[ j ].w, e: LIN };
			}
		}
		const erg = [ liste[ 0 ] ];
		let anker = 0;
		for ( let j = 1; j < liste.length - 1; j++ ) {
			const a = liste[ anker ], b = liste[ j + 1 ];
			let weg = a.e.art === 'linear' && liste[ j ].e.art === 'linear' && b.t > a.t && liste[ j ].t > a.t && liste[ j ].t < b.t;
			if ( weg ) {
				const za = zahlen( a.w ), zb = zahlen( b.w );
				for ( let m = anker + 1; m <= j && weg; m++ ) {
					const zm = zahlen( liste[ m ].w );
					if ( za && zb && zm && za.length === zb.length && zm.length === za.length ) {
						const q = ( liste[ m ].t - a.t ) / ( b.t - a.t );
						for ( let d = 0; d < za.length; d++ ) {
							if ( Math.abs( za[ d ] + ( zb[ d ] - za[ d ] ) * q - zm[ d ] ) > toleranz ) {
								weg = false;
								break;
							}
						}
					} else {
						weg = gleich( a.w, liste[ m ].w ) && gleich( liste[ m ].w, b.w );
					}
				}
			}
			if ( ! weg ) {
				erg.push( liste[ j ] );
				anker = j;
			}
		}
		erg.push( liste[ liste.length - 1 ] );
		return erg;
	}

	/* Winkelfolge stetig machen (keine Sprünge um 360°) */
	function winkelGlaetten( liste ) {
		for ( let j = 1; j < liste.length; j++ ) {
			let w = liste[ j ].w;
			const vorher = liste[ j - 1 ].w;
			while ( w - vorher > 180 ) {
				w -= 360;
			}
			while ( w - vorher < -180 ) {
				w += 360;
			}
			liste[ j ] = { t: liste[ j ].t, w: rund( w, 3 ), e: liste[ j ].e };
		}
		return liste;
	}

	/* Liste (Ausgabezeit) → Lottie-Schlüsselbilder */
	function lottieKeyframes( liste, Z, form ) {
		return liste.map( ( k, idx ) => {
			const o = { t: rund( Z.bild( k.t ), 3 ), s: form || ! Array.isArray( k.w ) ? [ k.w ] : k.w };
			if ( idx === liste.length - 1 ) {
				return o;
			}
			if ( k.e.art === 'halten' ) {
				o.h = 1;
			} else {
				Object.assign( o, easingObjekt( k.e.art === 'bezier' ? k.e.b : [ 0, 0, 1, 1 ], form ) );
			}
			return o;
		} );
	}

	/* Liste (Ausgabezeit) → Lottie-Eigenschaft { a, k } */
	function eigenschaftAusListe( liste, Z, form, winkel ) {
		if ( ! liste || ! liste.length ) {
			return null;
		}
		if ( winkel ) {
			liste = winkelGlaetten( liste.slice() );
		}
		if ( liste.every( ( k ) => gleich( k.w, liste[ 0 ].w ) ) ) {
			return { a: 0, k: liste[ 0 ].w };
		}
		return { a: 1, k: lottieKeyframes( vereinfachen( liste.slice() ), Z, form ) };
	}

	/* Abgetastete Eigenschaft: fn(Animationszeit) → Lottie-Wert, ein Schlüsselbild je Ausgabebild */
	function abtasten( fn, Z, opt = {} ) {
		const liste = [];
		for ( let f = 0; f <= Z.op; f++ ) {
			const tAus = f * Z.msJeBild;
			liste.push( { t: tAus, w: fn( zeitAbbilden( tAus, Z ) ), e: LIN } );
		}
		return eigenschaftAusListe( liste, Z, opt.form, opt.winkel );
	}

	/* Eigenschaft aus einer Spur (DOM-frei) */
	function eigenschaftAusSpur( spur, Z, opt ) {
		const liste = schluesselAusSpur( spur, { wert: opt.wert, misch: opt.misch, eFn: opt.eFn, diskret: opt.diskret, msJeBild: Z.msJeBild }, Z.D );
		return eigenschaftAusListe( richtungAnwenden( liste, Z ), Z, opt.form, opt.winkel );
	}

	/* ------------------------------------------------------------------ */
	/* Lottie-Bausteine                                                    */
	/* ------------------------------------------------------------------ */
	const istEigenschaft = ( w ) => !! w && typeof w === 'object' && ! Array.isArray( w ) && ( ( 'k' in w && 'a' in w ) || w.s === true );
	const eig = ( w ) => ( istEigenschaft( w ) ? w : { a: 0, k: w } );
	function trItem( w = {} ) {
		return {
			ty: 'tr',
			p: eig( w.p === undefined ? [ 0, 0 ] : w.p ),
			a: eig( w.a === undefined ? [ 0, 0 ] : w.a ),
			s: eig( w.s === undefined ? [ 100, 100 ] : w.s ),
			r: eig( w.r === undefined ? 0 : w.r ),
			o: eig( w.o === undefined ? 100 : w.o ),
			sk: eig( w.sk === undefined ? 0 : w.sk ),
			sa: eig( w.sa === undefined ? 0 : w.sa ),
			nm: 'Transformieren',
		};
	}
	function gr( inhalt, tr, nm ) {
		return { ty: 'gr', nm: nm || 'Gruppe', np: inhalt.length + 1, it: inhalt.concat( [ tr || trItem() ] ) };
	}
	function shItem( form, nm ) {
		return { ty: 'sh', nm: nm || 'Pfad', ks: eig( form ) };
	}

	/* Teile (siehe Bau.gruppenTeile) umhüllen: aufeinanderfolgende Formteile kommen gemeinsam in eine Gruppe (huelle(items) mit
	 * items in Lottie-Reihenfolge), Bildteile bekommen die Rahmen (innen zuerst) an ihre Kette gehängt. */
	function teileUmhuellen( teile, huelle, rahmen ) {
		const erg = [];
		let lauf = [];
		const abschliessen = () => {
			if ( lauf.length ) {
				erg.push( { f: huelle( lauf.slice().reverse() ) } );
				lauf = [];
			}
		};
		for ( const t of teile ) {
			if ( t.f ) {
				lauf.push( t.f );
			} else {
				abschliessen();
				t.b.kette.push( ...rahmen );
				erg.push( t );
			}
		}
		abschliessen();
		return erg;
	}

	/* Kubische Bézier-Lockerung wie in lottie-web (x → y) */
	function bezierY( x1, y1, x2, y2, x ) {
		if ( x <= 0 ) {
			return 0;
		}
		if ( x >= 1 ) {
			return 1;
		}
		const bx = ( t ) => 3 * ( 1 - t ) * ( 1 - t ) * t * x1 + 3 * ( 1 - t ) * t * t * x2 + t * t * t;
		let lo = 0, hi = 1, t = x;
		for ( let i = 0; i < 60; i++ ) {
			t = ( lo + hi ) / 2;
			if ( bx( t ) < x ) {
				lo = t;
			} else {
				hi = t;
			}
		}
		return 3 * ( 1 - t ) * ( 1 - t ) * t * y1 + 3 * ( 1 - t ) * t * t * y2 + t * t * t;
	}
	/* Wert einer Lottie-Eigenschaft { a, k } im Bild f (Zahl oder Zahlenliste) */
	function wertBeiBild( p, f ) {
		if ( ! p ) {
			return undefined;
		}
		if ( p.s === true ) {
			return [ wertBeiBild( p.x, f ), wertBeiBild( p.y, f ) ];
		}
		if ( ! p.a ) {
			return p.k;
		}
		const kfs = p.k;
		const ausListe = ( v ) => ( Array.isArray( v ) && v.length === 1 && ! Array.isArray( kfs[ 0 ].s ) ? v[ 0 ] : v );
		const einzeln = ( v ) => ( Array.isArray( v ) && v.length === 1 ? v[ 0 ] : v );
		if ( f <= kfs[ 0 ].t ) {
			return einzeln( kfs[ 0 ].s );
		}
		for ( let i = 0; i < kfs.length - 1; i++ ) {
			const a = kfs[ i ], b = kfs[ i + 1 ];
			if ( f < b.t ) {
				if ( a.h ) {
					return einzeln( a.s );
				}
				const u = ( f - a.t ) / ( b.t - a.t || 1 );
				const s0 = [].concat( a.s ), s1 = [].concat( b.s );
				const w = s0.map( ( v, j ) => {
					const ox = [].concat( a.o.x ), oy = [].concat( a.o.y ), ix = [].concat( a.i.x ), iy = [].concat( a.i.y );
					const q = ( l ) => ( l[ j ] !== undefined ? l[ j ] : l[ 0 ] );
					return v + ( s1[ j ] - v ) * bezierY( q( ox ), q( oy ), q( ix ), q( iy ), u );
				} );
				return einzeln( ausListe( w ) );
			}
		}
		return einzeln( kfs[ kfs.length - 1 ].s );
	}
	/* Matrix einer Lottie-Transformation (tr-Item oder Ebenen-ks) im Bild f */
	function trMatrixBeiBild( tr, f ) {
		const w = ( n ) => ( tr[ n ] ? wertBeiBild( tr[ n ], f ) : undefined );
		return lottieMatrix( { p: w( 'p' ), a: w( 'a' ), s: w( 's' ), r: w( 'r' ), sk: w( 'sk' ), sa: w( 'sa' ) } );
	}
	/* Für Lottie-Ebenen: Positions-, Anker- und Skalenwerte dreidimensional */
	function dreiD( p, fuell ) {
		if ( ! p || p.s === true ) {
			return p;
		}
		const erg = tiefeKopie( p );
		const auf3 = ( v ) => ( Array.isArray( v ) && v.length === 2 ? v.concat( [ fuell ] ) : v );
		if ( erg.a ) {
			for ( const kf of erg.k ) {
				kf.s = auf3( kf.s );
				if ( kf.e ) {
					kf.e = auf3( kf.e );
				}
			}
		} else {
			erg.k = auf3( erg.k );
		}
		return erg;
	}

	/* Für das Rastern von Texten übernommene berechnete Stileigenschaften */
	const TEXT_STIL = [ 'font-family', 'font-size', 'font-style', 'font-weight', 'font-variant', 'font-stretch', 'font-kerning', 'font-feature-settings',
		'letter-spacing', 'word-spacing', 'text-anchor', 'dominant-baseline', 'alignment-baseline', 'baseline-shift', 'text-decoration', 'writing-mode',
		'direction', 'unicode-bidi', 'white-space', 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-opacity', 'stroke-width', 'stroke-linecap',
		'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'paint-order', 'opacity', 'visibility', 'display', 'text-rendering' ];
	/* Spuren, die bei Texten als Formen übertragen werden (zusätzlich zu den Transformationsspuren) */
	const TEXT_SPUREN = new Set( [ 'deckkraft', 'sichtbar', 'fuellung', 'fuellDeckkraft', 'kontur', 'konturDeckkraft', 'konturBreite', 'mischmodus' ] );

	/* Kontur { start, segmente: [ [ c1x, c1y, c2x, c2y, x, y ] ] } → Lottie-Form; abb(x, y) bildet jeden Punkt ab */
	function formAusKontur( k, abb ) {
		const v = [], ein = [], aus = [];
		let p0 = abb( k.start[ 0 ], k.start[ 1 ] );
		v.push( p0 );
		ein.push( [ 0, 0 ] );
		aus.push( [ 0, 0 ] );
		const n = k.segmente.length;
		k.segmente.forEach( ( s, j ) => {
			const c1 = abb( s[ 0 ], s[ 1 ] ), c2 = abb( s[ 2 ], s[ 3 ] ), p1 = abb( s[ 4 ], s[ 5 ] );
			aus[ aus.length - 1 ] = [ c1[ 0 ] - p0[ 0 ], c1[ 1 ] - p0[ 1 ] ];
			const zuStart = j === n - 1 && Math.abs( p1[ 0 ] - v[ 0 ][ 0 ] ) < 1e-9 && Math.abs( p1[ 1 ] - v[ 0 ][ 1 ] ) < 1e-9;
			if ( zuStart ) {
				ein[ 0 ] = [ c2[ 0 ] - p1[ 0 ], c2[ 1 ] - p1[ 1 ] ];
			} else {
				v.push( p1 );
				ein.push( [ c2[ 0 ] - p1[ 0 ], c2[ 1 ] - p1[ 1 ] ] );
				aus.push( [ 0, 0 ] );
			}
			p0 = p1;
		} );
		return { c: true, v: v.map( ( q ) => rundListe( q ) ), i: ein.map( ( q ) => rundListe( q ) ), o: aus.map( ( q ) => rundListe( q ) ) };
	}

	/* ================================================================== */
	/* Umwandlung der Szene (braucht DOM)                                  */
	/* ================================================================== */
	const UEBERSPRINGEN = new Set( [ 'defs', 'style', 'title', 'desc', 'metadata', 'script', 'clipPath', 'mask', 'pattern', 'marker',
		'linearGradient', 'radialGradient', 'symbol', 'filter', 'stop', 'animate', 'animateTransform', 'animateMotion', 'animateColor', 'set',
		'mpath', 'view', 'cursor', 'font', 'font-face', 'glyph', 'missing-glyph', 'hkern', 'vkern', 'color-profile', 'foreignObject', 'tspan', 'textPath' ] );
	const GRUPPEN = new Set( [ 'g', 'a', 'switch', 'svg' ] );
	const FORMEN = [ 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon' ];
	const MIT_MARKER = new Set( [ 'path', 'line', 'polyline', 'polygon' ] );
	const ERBBAR = [ [ 'fuellung', 'fill' ], [ 'fuellDeckkraft', 'fill-opacity' ], [ 'kontur', 'stroke' ], [ 'konturDeckkraft', 'stroke-opacity' ], [ 'konturBreite', 'stroke-width' ] ];
	const VERERBT = new Set( [ 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-opacity', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'visibility', 'marker-start', 'marker-mid', 'marker-end' ] );
	const STANDARD = { fill: 'black', 'fill-opacity': '1', 'fill-rule': 'nonzero', stroke: 'none', 'stroke-opacity': '1', 'stroke-width': '1', 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter', 'stroke-miterlimit': '4', 'stroke-dasharray': 'none', 'stroke-dashoffset': '0', opacity: '1', display: 'inline', visibility: 'visible' };

	/* Verweis-Id aus url(#id) – auch aus berechnetem Stil mit voller Adresse url("http://…#id") */
	function verweisIdLocker( w ) {
		const m = String( w || '' ).match( /url\(\s*['"]?[^'")#]*#([^'")]+)['"]?\s*\)/i );
		return m ? m[ 1 ] : null;
	}

	class Bau {
		constructor( projekt, optionen, arbeit ) {
			this.projekt = projekt;
			this.optionen = optionen;
			this.k = K();
			this.szene = arbeit.szene;
			this.svg = arbeit.svg;
			this.vb = arbeit.vb;
			this.Z = zeitKontext( projekt, optionen.fps || 60 );
			this.hinweise = new Set();
			this.ctx = this.szene.kontext();
			this.spurCache = new Map();
		}

		/* ---------------- Spuren und Eigenschaften ---------------- */
		spuren( pa ) {
			if ( pa == null ) {
				return {};
			}
			if ( ! this.spurCache.has( pa ) ) {
				const e = this.projekt.elemente && this.projekt.elemente[ pa ];
				const erg = {};
				if ( e && e.spuren ) {
					for ( const n of Object.keys( e.spuren ) ) {
						if ( Array.isArray( e.spuren[ n ] ) && e.spuren[ n ].length ) {
							erg[ n ] = this.k.spurSortieren( e.spuren[ n ].slice() );
						}
					}
				}
				this.spurCache.set( pa, erg );
			}
			return this.spurCache.get( pa );
		}
		ausSpur( kx, spur, wert, misch, opt = {} ) {
			if ( kx.festeZeit != null ) {
				return eig( wertZurZeit( spur, kx.festeZeit, wert, misch, opt ) );
			}
			return eigenschaftAusSpur( spur, this.Z, Object.assign( {}, opt, { wert, misch } ) );
		}
		ausSpurEinfach( kx, name, spur, abbild, opt = {} ) {
			return this.ausSpur( kx, spur,
				( i ) => abbild( spur[ i ].w ),
				( i, q ) => abbild( this.k.mischen( name, spur[ i ].w, spur[ i + 1 ].w, q, this.ctx ) ), opt );
		}
		abgetastet( kx, fn, opt = {} ) {
			if ( kx.festeZeit != null ) {
				return eig( fn( kx.festeZeit ) );
			}
			return abtasten( fn, this.Z, opt );
		}
		geerbteSpur( el, sp, kx, name, attr ) {
			if ( sp[ name ] ) {
				return sp[ name ];
			}
			const erb = kx.erbe && kx.erbe[ name ];
			if ( ! erb || el.hasAttribute( attr ) || ( el.style && el.style.getPropertyValue( attr ) ) ) {
				return null;
			}
			return erb;
		}

		/* ---------------- Stil ---------------- */
		stilVon( el ) {
			try {
				return typeof getComputedStyle === 'function' ? getComputedStyle( el ) : null;
			} catch ( e ) {
				return null;
			}
		}
		wertStil( el, cs, name ) {
			let v = cs ? cs.getPropertyValue( name ) : '';
			if ( ! v ) {
				for ( let x = el; x && x.nodeType === 1; x = x.parentNode ) {
					v = ( x.style && x.style.getPropertyValue( name ) ) || x.getAttribute( name ) || '';
					if ( v && v !== 'inherit' ) {
						break;
					}
					if ( ! VERERBT.has( name ) ) {
						break;
					}
				}
			}
			v = String( v || '' ).trim();
			return v || STANDARD[ name ] || '';
		}
		farbWert( el, cs, name, kx ) {
			let v = this.wertStil( el, cs, name );
			if ( /^context-(fill|stroke)$/i.test( v ) ) {
				v = ( kx.kontextFarbe && kx.kontextFarbe[ /fill/i.test( v ) ? 'fill' : 'stroke' ] ) || 'none';
			}
			return v;
		}
		laengeAttr( el, n, std = 0 ) {
			try {
				if ( el[ n ] && el[ n ].baseVal && typeof el[ n ].baseVal.value === 'number' && el.hasAttribute( n ) ) {
					return el[ n ].baseVal.value;
				}
			} catch ( e ) { /* Rückfall */ }
			const v = parseFloat( el.getAttribute( n ) );
			return isFinite( v ) ? v : std;
		}
		basis( el ) {
			const pa = el.getAttribute( 'data-pa' );
			if ( pa ) {
				const g = this.szene.grundVon( pa );
				if ( g ) {
					return g.basis;
				}
			}
			try {
				const c = el.transform && el.transform.baseVal && el.transform.baseVal.consolidate();
				if ( c ) {
					return [ c.matrix.a, c.matrix.b, c.matrix.c, c.matrix.d, c.matrix.e, c.matrix.f ];
				}
			} catch ( e ) { /* ohne */ }
			return this.k.M.eins();
		}
		elementName( el ) {
			return el.id || ( el.localName + ( el.getAttribute( 'data-pa' ) ? ' ' + el.getAttribute( 'data-pa' ) : '' ) );
		}

		/* ---------------- Baum ----------------
		 * Teile in SVG-Reihenfolge (unten → oben): { f: Lottie-Element } für Formen oder
		 * { b: { el, art, kette } } für ein Bild (Text/<image>), das eine eigene Bildebene bekommt.
		 * kette sammelt von innen nach außen die Rahmen der Vorfahren: { m } (feste Matrix), { tr } (animierte Transformation), { o } (Deckkraft).
		 */
		gruppenTeile( el, kx ) {
			const teile = [];
			for ( const c of Array.from( el.children ) ) {
				const pa = c.getAttribute( 'data-pa' );
				const e = pa != null && this.projekt.elemente ? this.projekt.elemente[ pa ] : null;
				if ( kx.festeZeit == null && e && e.strobo && e.strobo.aktiv ) {
					teile.push( ...this.stroboKopien( c, e, kx ) );
				}
				teile.push( ...this.knoten( c, kx ) );
			}
			return teile;
		}

		/* Nur Formen (Lottie-Reihenfolge), z. B. für Marker; Texte/Bilder darin fallen weg */
		gruppenInhalt( el, kx ) {
			const items = [];
			for ( const t of this.gruppenTeile( el, kx ) ) {
				if ( t.f ) {
					items.push( t.f );
				} else {
					this.hinweise.add( t.b.art );
				}
			}
			return items.reverse();
		}

		knoten( el, kx ) {
			if ( ! el || el.nodeType !== 1 || el.namespaceURI !== this.k.SVGNS ) {
				return [];
			}
			const tag = el.localName;
			if ( UEBERSPRINGEN.has( tag ) || el.hasAttribute( 'data-pa-kopie' ) || el.hasAttribute( 'data-pa-hilfen' ) ) {
				return [];
			}
			if ( ( kx.tiefe || 0 ) > 40 ) {
				return [];
			}
			const pa = el.getAttribute( 'data-pa' );
			const sp = this.spuren( pa );
			const cs = this.stilVon( el );
			if ( this.wertStil( el, cs, 'display' ) === 'none' ) {
				return [];
			}
			/* Nicht Übertragbares melden */
			const filter = this.wertStil( el, cs, 'filter' );
			if ( ( filter && filter !== 'none' ) || this.k.FILTER_SPUREN.some( ( x ) => sp[ x ] ) ) {
				this.hinweise.add( 'filter' );
			}
			const clip = this.wertStil( el, cs, 'clip-path' ), maske = this.wertStil( el, cs, 'mask' );
			if ( ( clip && clip !== 'none' ) || ( maske && maske !== 'none' ) ) {
				this.hinweise.add( 'maske' );
			}
			const misch = this.wertStil( el, cs, 'mix-blend-mode' );
			if ( ( misch && misch !== 'normal' ) || sp.mischmodus ) {
				this.hinweise.add( 'mischmodus' );
			}
			const kx2 = Object.assign( {}, kx, { tiefe: ( kx.tiefe || 0 ) + 1, sichtbarAktiv: kx.sichtbarAktiv || !! sp.sichtbar } );
			let teile;
			if ( GRUPPEN.has( tag ) ) {
				kx2.erbe = Object.assign( {}, kx.erbe );
				for ( const [ name, attr ] of ERBBAR ) {
					if ( sp[ name ] ) {
						kx2.erbe[ name ] = sp[ name ];
					} else if ( el.hasAttribute( attr ) || ( el.style && el.style.getPropertyValue( attr ) ) ) {
						delete kx2.erbe[ name ];
					}
				}
				teile = this.gruppenTeile( el, kx2 );
				if ( tag === 'svg' && teile.length ) {
					const x = this.laengeAttr( el, 'x' ), y = this.laengeAttr( el, 'y' );
					if ( el.hasAttribute( 'viewBox' ) ) {
						this.hinweise.add( 'verschachteltes-svg' );
					}
					if ( x || y ) {
						teile = teileUmhuellen( teile, ( items ) => gr( items, trItem( { p: [ rund( x ), rund( y ) ] } ), 'Verschiebung' ), [ { m: this.k.M.verschiebung( x, y ) } ] );
					}
				}
			} else if ( FORMEN.includes( tag ) ) {
				if ( this.wertStil( el, cs, 'visibility' ) !== 'visible' && ! kx2.sichtbarAktiv ) {
					return [];
				}
				/* formInhalt liefert Lottie-Reihenfolge (oben zuerst) */
				teile = this.formInhalt( el, sp, cs, kx2 ).reverse().map( ( f ) => ( { f } ) );
			} else if ( tag === 'text' ) {
				if ( this.wertStil( el, cs, 'visibility' ) !== 'visible' && ! kx2.sichtbarAktiv ) {
					return [];
				}
				const items = this.textInhalt( el, sp, cs, kx2 );
				if ( ! items ) {
					this.hinweise.add( 'text' );
					return [];
				}
				teile = items.reverse().map( ( f ) => ( { f } ) );
			} else if ( tag === 'image' ) {
				if ( this.wertStil( el, cs, 'visibility' ) !== 'visible' && ! kx2.sichtbarAktiv ) {
					return [];
				}
				const stilSpuren = Object.keys( sp ).filter( ( x ) => ! this.k.TRANSFORM_SPUREN.includes( x ) && x !== 'deckkraft' && x !== 'sichtbar' );
				if ( stilSpuren.length ) {
					this.hinweise.add( 'bild-animiert' );
				}
				teile = [ { b: { el, art: 'bild', kette: [], name: this.elementName( el ) } } ];
			} else if ( tag === 'use' ) {
				teile = this.verweisTeile( el, kx2 );
			} else {
				return [];
			}
			if ( ! teile || ! teile.length ) {
				return [];
			}
			return this.huelle( el, pa, sp, teile, kx, cs );
		}

		/* Transformation, Deckkraft und Sichtbarkeit eines Elements (für Formgruppen und als Rahmen für Bilder) */
		huelle( el, pa, sp, teile, kx, cs ) {
			const k = this.k;
			const basis = this.basis( el );
			const opS = parseFloat( this.wertStil( el, cs, 'opacity' ) );
			const o = eig( sp.deckkraft
				? this.ausSpurEinfach( kx, 'deckkraft', sp.deckkraft, ( w ) => rund( begrenzen( w, 0, 1 ) * 100, 2 ) )
				: rund( ( isFinite( opS ) ? begrenzen( opS, 0, 1 ) : 1 ) * 100, 2 ) );
			const name = this.elementName( el );
			if ( pa != null && k.TRANSFORM_SPUREN.some( ( x ) => sp[ x ] ) ) {
				const tw = this.trAnimiert( el, pa, sp, kx, basis );
				teile = teileUmhuellen( teile, ( items ) => {
					const innen = istEins( basis ) ? items : [ gr( items, trItem( transformAusMatrix( basis ) ), 'Grundtransformation' ) ];
					return gr( innen, trItem( Object.assign( tiefeKopie( tw ), { o: tiefeKopie( o ) } ) ), name );
				}, [ { m: basis }, { tr: trItem( Object.assign( tiefeKopie( tw ), { o: 100 } ) ) }, { o } ] );
			} else {
				teile = teileUmhuellen( teile, ( items ) => gr( items, trItem( Object.assign( transformAusMatrix( basis ), { o: tiefeKopie( o ) } ) ), name ), [ { m: basis }, { o } ] );
			}
			if ( sp.sichtbar ) {
				const s = sp.sichtbar;
				const w = ( i ) => ( s[ i ].w === 'hidden' ? 0 : 100 );
				const ov = eig( this.ausSpur( kx, s, w, w, { diskret: true } ) );
				teile = teileUmhuellen( teile, ( items ) => gr( items, trItem( { o: tiefeKopie( ov ) } ), name + ' (Sichtbarkeit)' ), [ { o: ov } ] );
			}
			return teile;
		}

		/* Animierte Transformation: Anker a im Elternsystem, Position p = Anker + Verschiebung (bzw. Bahnpunkt) */
		trAnimiert( el, pa, sp, kx, basis ) {
			const k = this.k;
			const sch = sp.scherung;
			if ( sch && sch.some( ( x ) => Math.abs( x.w[ 0 ] ) > 1e-9 ) && sch.some( ( x ) => Math.abs( x.w[ 1 ] ) > 1e-9 ) ) {
				return this.trVollAbgetastet( pa, sp, kx, basis );
			}
			const A = this.szene.ankerEltern( pa );
			const e = this.projekt.elemente[ pa ] || {};
			const tab = sp.bahn ? this.szene.bahnTabelle( pa ) : null;
			const erg = { a: rundListe( A, 3 ) };
			const posBei = ( t ) => ( sp.position ? k.wertBei( 'position', sp.position, t ) : [ 0, 0 ] );
			if ( tab ) {
				const ptBei = ( t ) => tab.tabelle.bei( begrenzen( ( k.wertBei( 'bahn', sp.bahn, t ) || 0 ) / 100, 0, 1 ) );
				erg.p = this.abgetastet( kx, ( t ) => {
					const pt = ptBei( t ), p = posBei( t );
					return rundListe( [ pt.x + p[ 0 ], pt.y + p[ 1 ] ], 3 );
				} );
				if ( e.bahn && e.bahn.ausrichten ) {
					erg.r = this.abgetastet( kx, ( t ) => rund( ptBei( t ).winkel + ( e.bahn.versatz || 0 ) + ( sp.drehung ? k.wertBei( 'drehung', sp.drehung, t ) : 0 ), 3 ), { winkel: true } );
				}
			} else if ( sp.position ) {
				const s = sp.position;
				const getrennt = s.some( ( x ) => x.ey && x.ey !== x.e );
				if ( getrennt && kx.festeZeit == null ) {
					const achse = ( j, eFn ) => this.ausSpur( kx, s,
						( i ) => rund( s[ i ].w[ j ] + A[ j ], 3 ),
						( i, q ) => rund( s[ i ].w[ j ] + ( s[ i + 1 ].w[ j ] - s[ i ].w[ j ] ) * q + A[ j ], 3 ), { eFn } );
					erg.p = { s: true, x: achse( 0, ( kf ) => kf.e ), y: achse( 1, ( kf ) => kf.ey || kf.e ) };
				} else if ( getrennt ) {
					const p = k.wertBei( 'position', s, kx.festeZeit );
					erg.p = rundListe( [ p[ 0 ] + A[ 0 ], p[ 1 ] + A[ 1 ] ], 3 );
				} else {
					erg.p = this.ausSpurEinfach( kx, 'position', s, ( w ) => rundListe( [ w[ 0 ] + A[ 0 ], w[ 1 ] + A[ 1 ] ], 3 ) );
				}
			} else {
				erg.p = rundListe( A, 3 );
			}
			if ( erg.r === undefined ) {
				erg.r = sp.drehung ? this.ausSpurEinfach( kx, 'drehung', sp.drehung, ( w ) => rund( w, 3 ) ) : 0;
			}
			erg.s = sp.skalierung ? this.ausSpurEinfach( kx, 'skalierung', sp.skalierung, ( w ) => rundListe( [ w[ 0 ] * 100, w[ 1 ] * 100 ], 3 ) ) : [ 100, 100 ];
			if ( sch ) {
				const nurY = sch.every( ( x ) => Math.abs( x.w[ 0 ] ) < 1e-9 );
				/* scherX(kx) = Lottie sk = −kx (Achse 0); scherY(ky) = Lottie sk = ky (Achse −90°) */
				erg.sk = this.ausSpurEinfach( kx, 'scherung', sch, ( w ) => rund( nurY ? w[ 1 ] : -w[ 0 ], 3 ) );
				erg.sa = nurY ? -90 : 0;
			}
			return erg;
		}
		/* Rückfall: ganze Matrix je Bild zerlegen (z. B. Scherung in x und y zugleich) */
		trVollAbgetastet( pa, sp, kx, basis ) {
			const k = this.k, M = k.M;
			const inv = M.inv( basis );
			const cache = new Map();
			const z = ( t ) => {
				if ( ! cache.has( t ) ) {
					const w = {};
					for ( const x of k.TRANSFORM_SPUREN ) {
						if ( sp[ x ] ) {
							w[ x ] = k.wertBei( x, sp[ x ], t, this.ctx );
						}
					}
					cache.set( t, zerlegen( M.mal( this.szene.matrix( pa, w ), inv ) ) );
				}
				return cache.get( t );
			};
			return {
				a: [ 0, 0 ],
				p: this.abgetastet( kx, ( t ) => rundListe( [ z( t ).tx, z( t ).ty ], 3 ) ),
				r: this.abgetastet( kx, ( t ) => rund( z( t ).r, 3 ), { winkel: true } ),
				s: this.abgetastet( kx, ( t ) => rundListe( [ z( t ).sx * 100, z( t ).sy * 100 ], 3 ) ),
				sk: this.abgetastet( kx, ( t ) => rund( -z( t ).kx, 3 ) ),
				sa: 0,
			};
		}

		/* ---------------- Formen ---------------- */
		geometrie( el, sp, kx ) {
			const tag = el.localName, L = ( n, std ) => this.laengeAttr( el, n, std );
			const k = this.k;
			const ausTps = ( tps ) => ( { shs: tps.map( ( tp, j ) => shItem( formAusTeilpfad( tp ), 'Pfad ' + ( j + 1 ) ) ), enden: pfadEnden( tps ) } );
			switch ( tag ) {
				case 'path': {
					if ( sp.form && sp.form.length ) {
						const s = sp.form;
						let strukt = null;
						try {
							strukt = P().angleichenViele( s.map( ( x ) => x.w ) );
						} catch ( err ) {
							this.hinweise.add( 'form' );
						}
						if ( strukt && strukt.length && strukt[ 0 ].length ) {
							const cache = new Map();
							const gemischt = ( i, q ) => {
								const schl = i + '|' + q;
								if ( ! cache.has( schl ) ) {
									cache.set( schl, P().mischen( strukt[ i ], strukt[ i + 1 ], q ) );
								}
								return cache.get( schl );
							};
							const shs = strukt[ 0 ].map( ( _, j ) => shItem( this.ausSpur( kx, s,
								( i ) => formAusTeilpfad( strukt[ i ][ j ] ),
								( i, q ) => formAusTeilpfad( gemischt( i, q )[ j ] ), { form: true } ), 'Pfad ' + ( j + 1 ) ) );
							return { shs, enden: pfadEnden( strukt[ 0 ] ) };
						}
					}
					return ausTps( P().zuKubisch( el.getAttribute( 'd' ) || '' ) );
				}
				case 'rect': {
					const x = L( 'x' ), y = L( 'y' ), b = L( 'width' ), h = L( 'height' );
					const hatRx = el.hasAttribute( 'rx' ) && el.getAttribute( 'rx' ) !== 'auto', hatRy = el.hasAttribute( 'ry' ) && el.getAttribute( 'ry' ) !== 'auto';
					const rx = hatRx ? L( 'rx' ) : ( hatRy ? L( 'ry' ) : 0 );
					const ry = hatRy ? L( 'ry' ) : rx;
					if ( sp.groesse || sp.eckenradius ) {
						const ks = this.abgetastet( kx, ( t ) => {
							const g = sp.groesse ? k.wertBei( 'groesse', sp.groesse, t ) : [ b, h ];
							const r = sp.eckenradius ? k.wertBei( 'eckenradius', sp.eckenradius, t ) : [ rx, ry ];
							return rechteckForm( x, y, g[ 0 ], g[ 1 ], r[ 0 ], r[ 1 ] );
						}, { form: true } );
						return { shs: [ shItem( ks, 'Rechteck' ) ], enden: null };
					}
					if ( b <= 0 || h <= 0 ) {
						return null;
					}
					return { shs: [ shItem( rechteckForm( x, y, b, h, rx, ry ), 'Rechteck' ) ], enden: null };
				}
				case 'circle':
				case 'ellipse': {
					const cx = L( 'cx' ), cy = L( 'cy' );
					const rx = tag === 'circle' ? L( 'r' ) : L( 'rx' ), ry = tag === 'circle' ? L( 'r' ) : L( 'ry' );
					if ( sp.groesse ) {
						const ks = this.abgetastet( kx, ( t ) => {
							const g = k.wertBei( 'groesse', sp.groesse, t );
							return ellipseForm( cx, cy, g[ 0 ], tag === 'circle' ? g[ 0 ] : g[ 1 ] );
						}, { form: true } );
						return { shs: [ shItem( ks, 'Ellipse' ) ], enden: null };
					}
					if ( rx <= 0 || ry <= 0 ) {
						return null;
					}
					return { shs: [ shItem( ellipseForm( cx, cy, rx, ry ), 'Ellipse' ) ], enden: null };
				}
				case 'line': {
					const x1 = L( 'x1' ), y1 = L( 'y1' ), x2 = L( 'x2' ), y2 = L( 'y2' );
					if ( sp.linienende ) {
						const s = sp.linienende;
						const ks = this.ausSpur( kx, s,
							( i ) => linienForm( x1, y1, s[ i ].w[ 0 ], s[ i ].w[ 1 ] ),
							( i, q ) => linienForm( x1, y1, s[ i ].w[ 0 ] + ( s[ i + 1 ].w[ 0 ] - s[ i ].w[ 0 ] ) * q, s[ i ].w[ 1 ] + ( s[ i + 1 ].w[ 1 ] - s[ i ].w[ 1 ] ) * q ), { form: true } );
						const endeBei = ( t ) => k.wertBei( 'linienende', s, t );
						const winkel = ( t ) => {
							const p = endeBei( t );
							return Math.atan2( p[ 1 ] - y1, p[ 0 ] - x1 ) * 180 / Math.PI;
						};
						return {
							shs: [ shItem( ks, 'Linie' ) ],
							enden: { animiert: true, start: ( t ) => ( { x: x1, y: y1, w: winkel( t ) } ), ende: ( t ) => {
								const p = endeBei( t );
								return { x: p[ 0 ], y: p[ 1 ], w: winkel( t ) };
							} },
						};
					}
					return ausTps( P().zuKubisch( P().linieZuPfad( x1, y1, x2, y2 ) ) );
				}
				case 'polyline':
				case 'polygon':
					return ausTps( P().zuKubisch( k.pfadAlsD( el ) ) );
			}
			return null;
		}

		formInhalt( el, sp, cs, kx ) {
			const geo = this.geometrie( el, sp, kx );
			if ( ! geo || ! geo.shs.length ) {
				return [];
			}
			const fl = this.fuellung( el, sp, cs, kx );
			const st = this.kontur( el, sp, cs, kx );
			const items = [];
			if ( MIT_MARKER.has( el.localName ) && geo.enden ) {
				items.push( ...this.marker( el, sp, cs, kx, geo.enden ) );
			}
			if ( st ) {
				const tm = sp.zeichnen ? this.trim( sp.zeichnen, kx ) : null;
				if ( tm && fl ) {
					/* „Linie zeichnen“ wirkt nur auf die Kontur: Füllung in eigener Gruppe darunter */
					items.push( gr( geo.shs.concat( [ tm, st ] ), trItem(), 'Kontur' ) );
					items.push( gr( tiefeKopie( geo.shs ).concat( [ fl ] ), trItem(), 'Füllung' ) );
				} else {
					items.push( gr( geo.shs.concat( tm ? [ tm ] : [], [ st ], fl ? [ fl ] : [] ), trItem(), 'Formzeichnung' ) );
				}
			} else if ( fl ) {
				items.push( gr( geo.shs.concat( [ fl ] ), trItem(), 'Formzeichnung' ) );
			}
			return items;
		}

		trim( spur, kx ) {
			const teil = ( j ) => this.ausSpur( kx, spur,
				( i ) => rund( begrenzen( spur[ i ].w[ j ], 0, 100 ), 3 ),
				( i, q ) => rund( begrenzen( spur[ i ].w[ j ] + ( spur[ i + 1 ].w[ j ] - spur[ i ].w[ j ] ) * q, 0, 100 ), 3 ) );
			return { ty: 'tm', nm: 'Linie zeichnen', s: teil( 0 ), e: teil( 1 ), o: { a: 0, k: 0 }, m: 2 };
		}

		/* ---------------- Füllung und Kontur ---------------- */
		fuellung( el, sp, cs, kx ) {
			const spur = this.geerbteSpur( el, sp, kx, 'fuellung', 'fill' );
			const deckSpur = this.geerbteSpur( el, sp, kx, 'fuellDeckkraft', 'fill-opacity' );
			const fo = parseFloat( this.wertStil( el, cs, 'fill-opacity' ) );
			const art = { item: 'fl', verlauf: 'gf', farbEig: 'fuellung', deckEig: 'fuellDeckkraft', regel: this.wertStil( el, cs, 'fill-rule' ) === 'evenodd' ? 2 : 1 };
			const deck = isFinite( fo ) ? begrenzen( fo, 0, 1 ) : 1;
			const item = spur
				? this.farbAnimiert( el, kx, spur, deckSpur, deck, art )
				: this.farbStatisch( el, kx, this.farbWert( el, cs, 'fill', kx ), deckSpur, deck, art );
			if ( item ) {
				item.r = art.regel;
			}
			return item;
		}
		kontur( el, sp, cs, kx ) {
			const spur = this.geerbteSpur( el, sp, kx, 'kontur', 'stroke' );
			const deckSpur = this.geerbteSpur( el, sp, kx, 'konturDeckkraft', 'stroke-opacity' );
			const breiteSpur = this.geerbteSpur( el, sp, kx, 'konturBreite', 'stroke-width' );
			const so = parseFloat( this.wertStil( el, cs, 'stroke-opacity' ) );
			const bw = parseFloat( this.wertStil( el, cs, 'stroke-width' ) );
			const breite = isFinite( bw ) ? bw : 1;
			if ( ! breiteSpur && breite <= 0 ) {
				return null;
			}
			const art = { item: 'st', verlauf: 'gs', farbEig: 'kontur', deckEig: 'konturDeckkraft' };
			const deck = isFinite( so ) ? begrenzen( so, 0, 1 ) : 1;
			const item = spur
				? this.farbAnimiert( el, kx, spur, deckSpur, deck, art )
				: this.farbStatisch( el, kx, this.farbWert( el, cs, 'stroke', kx ), deckSpur, deck, art );
			if ( ! item ) {
				return null;
			}
			item.w = breiteSpur ? this.ausSpurEinfach( kx, 'konturBreite', breiteSpur, ( w ) => rund( Math.max( 0, w ), 3 ) ) : { a: 0, k: rund( breite, 3 ) };
			item.lc = { butt: 1, round: 2, square: 3 }[ this.wertStil( el, cs, 'stroke-linecap' ) ] || 1;
			item.lj = { miter: 1, round: 2, bevel: 3 }[ this.wertStil( el, cs, 'stroke-linejoin' ) ] || 1;
			item.ml = rund( parseFloat( this.wertStil( el, cs, 'stroke-miterlimit' ) ) || 4, 3 );
			if ( ! sp.zeichnen ) {
				const d = this.strichMuster( el, sp, cs, kx );
				if ( d ) {
					item.d = d;
				}
			}
			return item;
		}
		/* Deckkraft-Eigenschaft (0–100) aus Spur oder festem Wert, mal Farbdeckkraft */
		deckEigenschaft( kx, deckSpur, deck, faktor, name ) {
			return deckSpur
				? this.ausSpurEinfach( kx, name, deckSpur, ( w ) => rund( begrenzen( w, 0, 1 ) * faktor * 100, 2 ) )
				: { a: 0, k: rund( deck * faktor * 100, 2 ) };
		}
		farbStatisch( el, kx, wert, deckSpur, deck, art ) {
			const id = this.k.istVerweis( wert ) || /^url\(/i.test( wert ) ? verweisIdLocker( wert ) : null;
			if ( id ) {
				return this.verlaufStatisch( el, kx, id, deckSpur, deck, art );
			}
			const f = this.k.farbeLesen( wert );
			if ( ! f ) {
				return null;
			}
			return { ty: art.item, nm: art.item === 'fl' ? 'Füllung' : 'Kontur', c: { a: 0, k: lottieFarbe( wert ) }, o: this.deckEigenschaft( kx, deckSpur, deck, f[ 3 ] == null ? 1 : f[ 3 ], art.deckEig ) };
		}
		farbAnimiert( el, kx, spur, deckSpur, deck, art ) {
			const k = this.k;
			if ( spur.some( ( x ) => k.istVerweis( x.w ) ) ) {
				return this.verlaufAnimiert( el, kx, spur, deckSpur, deck, art );
			}
			const nm = art.item === 'fl' ? 'Füllung' : 'Kontur';
			if ( spur.every( ( x ) => k.farbeLesen( x.w ) ) ) {
				return {
					ty: art.item, nm,
					c: this.ausSpurEinfach( kx, art.farbEig, spur, ( w ) => lottieFarbe( w ) ),
					o: this.deckEigenschaft( kx, deckSpur, deck, 1, art.deckEig ),
				};
			}
			/* mit „none“: Farbe und Deckkraft abtasten */
			const ersatz = spur.map( ( x ) => k.farbeLesen( x.w ) ).find( Boolean ) || [ 0, 0, 0, 1 ];
			const wertBei = ( t ) => k.wertBei( art.farbEig, spur, t, this.ctx );
			const deckBei = ( t ) => ( deckSpur ? begrenzen( k.wertBei( art.deckEig, deckSpur, t ), 0, 1 ) : deck );
			return {
				ty: art.item, nm,
				c: this.abgetastet( kx, ( t ) => lottieFarbe( k.farbeLesen( wertBei( t ) ) || ersatz ) ),
				o: this.abgetastet( kx, ( t ) => rund( ( k.farbeLesen( wertBei( t ) ) ? 1 : 0 ) * deckBei( t ) * 100, 2 ) ),
			};
		}

		/* ---------------- Verläufe ---------------- */
		/* Stopp-Elemente eines Verlaufs (mit Vererbung über href wie kern.verlaufLesen) */
		stoppElemente( id, tiefe = 0 ) {
			const el = id && this.svg.querySelector( '[id="' + CSS.escape( id ) + '"]' );
			if ( ! el || tiefe > 8 || ! /Gradient$/.test( el.localName ) ) {
				return [];
			}
			const eigene = Array.from( el.children ).filter( ( s ) => s.localName === 'stop' );
			if ( eigene.length ) {
				return eigene;
			}
			const href = el.getAttribute( 'href' ) || el.getAttributeNS( XLINK, 'href' );
			return href && href[ 0 ] === '#' ? this.stoppElemente( href.slice( 1 ), tiefe + 1 ) : [];
		}
		/* Stopps mit eigenen Spuren (Farbe, Deckkraft, Lage) → Funktion t → Stoppliste, sonst null */
		stoppAnimation( id, v ) {
			const k = this.k;
			const els = this.stoppElemente( id );
			const anim = [];
			els.forEach( ( s, j ) => {
				const sp = this.spuren( s.getAttribute( 'data-pa' ) );
				if ( sp.stoppFarbe || sp.stoppDeckkraft || sp.stoppVersatz ) {
					anim.push( { j, sp } );
				}
			} );
			if ( ! anim.length ) {
				return null;
			}
			return ( t ) => {
				const stopps = v.stopps.map( ( s ) => ( { o: s.o, farbe: s.farbe.slice() } ) );
				for ( const { j, sp } of anim ) {
					const s = stopps[ j ];
					if ( ! s ) {
						continue;
					}
					if ( sp.stoppFarbe ) {
						const f = k.farbeLesen( k.wertBei( 'stoppFarbe', sp.stoppFarbe, t ) ) || [ 0, 0, 0, 1 ];
						s.farbe = [ f[ 0 ], f[ 1 ], f[ 2 ], sp.stoppDeckkraft ? s.farbe[ 3 ] : ( f[ 3 ] == null ? 1 : f[ 3 ] ) * ( parseFloat( els[ j ].getAttribute( 'stop-opacity' ) || '1' ) || 0 ) ];
					}
					if ( sp.stoppDeckkraft ) {
						s.farbe[ 3 ] = begrenzen( k.wertBei( 'stoppDeckkraft', sp.stoppDeckkraft, t ), 0, 1 );
					}
					if ( sp.stoppVersatz ) {
						s.o = begrenzen( k.wertBei( 'stoppVersatz', sp.stoppVersatz, t ), 0, 1 );
					}
				}
				for ( let i = 1; i < stopps.length; i++ ) {
					stopps[ i ].o = Math.max( stopps[ i ].o, stopps[ i - 1 ].o );
				}
				return stopps;
			};
		}
		verlaufItem( art, geo, g, o, nm ) {
			const item = { ty: art.verlauf, nm, o, g, s: eig( geo.s ), e: eig( geo.e ), t: geo.t };
			if ( geo.t === 2 ) {
				item.h = eig( geo.h );
				item.a = eig( geo.a );
			}
			return item;
		}
		verlaufStatisch( el, kx, id, deckSpur, deck, art ) {
			const v = this.szene.verlauf( 'url(#' + id + ')' );
			if ( ! v ) {
				const ref = this.svg.querySelector( '[id="' + CSS.escape( id ) + '"]' );
				this.hinweise.add( ref && ref.localName === 'pattern' ? 'muster' : 'verweis' );
				return null;
			}
			if ( ! v.stopps.length ) {
				return null; /* Verlauf ohne Stopps: SVG malt nichts */
			}
			const geo = verlaufGeometrie( v, this.k.bbox( el ), this.hinweise );
			if ( ! geo ) {
				return null;
			}
			const stoppFn = this.stoppAnimation( id, v );
			const mitDeck = v.stopps.some( ( s ) => s.farbe[ 3 ] < 0.999 ) || !! stoppFn;
			const farben = stoppFn
				? this.abgetastet( kx, ( t ) => verlaufFarbListe( stoppFn( t ), mitDeck ) )
				: { a: 0, k: verlaufFarbListe( v.stopps, mitDeck ) };
			return this.verlaufItem( art, geo, { p: v.stopps.length, k: farben }, this.deckEigenschaft( kx, deckSpur, deck, 1, art.deckEig ), art.item === 'fl' ? 'Verlaufsfüllung' : 'Verlaufskontur' );
		}
		/* Füll-/Konturspur mit Verläufen: gemeinsame Stopplagen, Farben und Geometrie abgetastet */
		verlaufAnimiert( el, kx, spur, deckSpur, deck, art ) {
			const k = this.k;
			const verl = spur.map( ( x ) => this.szene.verlauf( x.w ) ).filter( Boolean );
			if ( ! verl.length ) {
				return null;
			}
			const vorlage = verl[ 0 ];
			const lagen = Array.from( new Set( [].concat( ...verl.map( ( v ) => v.stopps.map( ( s ) => s.o ) ) ) ) ).sort( ( a, b ) => a - b );
			if ( ! lagen.length ) {
				return null;
			}
			const alsVerlauf = ( w ) => {
				if ( w && typeof w === 'object' && w.mischVerlauf ) {
					return w.mischVerlauf;
				}
				const v = this.szene.verlauf( w );
				if ( v ) {
					return v;
				}
				return k.farbeAlsVerlauf( k.farbeLesen( w ) || [ 0, 0, 0, 0 ], vorlage );
			};
			const box = k.bbox( el );
			const cache = new Map();
			const bei = ( t ) => {
				if ( ! cache.has( t ) ) {
					const v = alsVerlauf( k.wertBei( art.farbEig, spur, t, this.ctx ) );
					const geoV = { typ: vorlage.typ, attr: v.typ === vorlage.typ ? v.attr : vorlage.attr, einheiten: vorlage.einheiten, transform: vorlage.transform, ausbreitung: vorlage.ausbreitung };
					cache.set( t, { v, geo: verlaufGeometrie( geoV, box, this.hinweise ) } );
				}
				return cache.get( t );
			};
			if ( ! bei( 0 ).geo ) {
				return null;
			}
			const mitDeck = verl.some( ( v ) => v.stopps.some( ( s ) => s.farbe[ 3 ] < 0.999 ) ) || spur.some( ( x ) => ! k.istVerweis( x.w ) && ( ! k.farbeLesen( x.w ) || k.farbeLesen( x.w )[ 3 ] < 0.999 ) );
			const g = { p: lagen.length, k: this.abgetastet( kx, ( t ) => verlaufFarbListe( lagen.map( ( o ) => ( { o, farbe: k.verlaufFarbeBei( bei( t ).v, o ) } ) ), mitDeck ) ) };
			const geo = {
				t: bei( 0 ).geo.t,
				s: this.abgetastet( kx, ( t ) => ( bei( t ).geo || bei( 0 ).geo ).s ),
				e: this.abgetastet( kx, ( t ) => ( bei( t ).geo || bei( 0 ).geo ).e ),
				h: this.abgetastet( kx, ( t ) => ( bei( t ).geo || bei( 0 ).geo ).h ),
				a: this.abgetastet( kx, ( t ) => ( bei( t ).geo || bei( 0 ).geo ).a ),
			};
			return this.verlaufItem( art, geo, g, this.deckEigenschaft( kx, deckSpur, deck, 1, art.deckEig ), art.item === 'fl' ? 'Verlaufsfüllung' : 'Verlaufskontur' );
		}

		/* ---------------- Strichmuster ---------------- */
		strichMuster( el, sp, cs, kx ) {
			const k = this.k;
			const norm = ( w ) => {
				const l = k.musterLesen( String( w == null ? 'none' : w ).replace( /px/g, '' ) ).filter( ( x ) => isFinite( x ) );
				if ( ! l.length || l.some( ( x ) => x < 0 ) || l.every( ( x ) => x === 0 ) ) {
					return [];
				}
				return l.length % 2 ? l.concat( l ) : l;
			};
			const musterSpur = sp.strichMuster, versatzSpur = sp.strichVersatz;
			let eintraege = null;
			if ( musterSpur ) {
				const listen = musterSpur.map( ( x ) => norm( x.w ) );
				const n = listen[ 0 ].length;
				if ( n && listen.every( ( l ) => l.length === n ) ) {
					eintraege = listen[ 0 ].map( ( _, j ) => this.ausSpur( kx, musterSpur,
						( i ) => rund( listen[ i ][ j ], 3 ),
						( i, q ) => rund( Math.max( 0, listen[ i ][ j ] + ( listen[ i + 1 ][ j ] - listen[ i ][ j ] ) * q ), 3 ) ) );
				} else {
					this.hinweise.add( 'strichmuster' );
					const erst = listen.find( ( l ) => l.length );
					eintraege = erst ? erst.map( ( x ) => ( { a: 0, k: rund( x, 3 ) } ) ) : null;
				}
			} else {
				const l = norm( this.wertStil( el, cs, 'stroke-dasharray' ).replace( /,/g, ' ' ) );
				eintraege = l.length ? l.map( ( x ) => ( { a: 0, k: rund( x, 3 ) } ) ) : null;
			}
			if ( ! eintraege || ! eintraege.length ) {
				return null;
			}
			const d = eintraege.map( ( v, j ) => ( { n: j % 2 ? 'g' : 'd', nm: ( j % 2 ? 'Lücke ' : 'Strich ' ) + ( ( j >> 1 ) + 1 ), v } ) );
			const ov = parseFloat( this.wertStil( el, cs, 'stroke-dashoffset' ) );
			d.push( { n: 'o', nm: 'Versatz', v: versatzSpur ? this.ausSpurEinfach( kx, 'strichVersatz', versatzSpur, ( w ) => rund( w, 3 ) ) : { a: 0, k: rund( isFinite( ov ) ? ov : 0, 3 ) } } );
			return d;
		}

		/* ---------------- Marker (Pfeilspitzen) ---------------- */
		marker( el, sp, cs, kx, enden ) {
			const erg = [];
			if ( verweisIdLocker( this.wertStil( el, cs, 'marker-mid' ) ) ) {
				this.hinweise.add( 'marker-mitte' );
			}
			const swSpur = this.geerbteSpur( el, sp, kx, 'konturBreite', 'stroke-width' );
			const swS = parseFloat( this.wertStil( el, cs, 'stroke-width' ) );
			const swBei = ( t ) => ( swSpur ? Math.max( 0, this.k.wertBei( 'konturBreite', swSpur, t ) ) : ( isFinite( swS ) ? swS : 1 ) );
			const kontextFarbe = { fill: this.farbWert( el, cs, 'fill', kx ), stroke: this.farbWert( el, cs, 'stroke', kx ) };
			for ( const [ art, eigName ] of [ [ 'ende', 'marker-end' ], [ 'start', 'marker-start' ] ] ) {
				const id = verweisIdLocker( this.wertStil( el, cs, eigName ) );
				const m = id && this.svg.querySelector( '[id="' + CSS.escape( id ) + '"]' );
				if ( ! m || m.localName !== 'marker' ) {
					continue;
				}
				const ortBei = enden.animiert ? enden[ art ] : () => enden[ art ];
				const g = this.markerGruppe( m, art, ortBei, swBei, !! enden.animiert, !! swSpur, Object.assign( {}, kx, { kontextFarbe, erbe: {}, tiefe: ( kx.tiefe || 0 ) + 1 } ) );
				if ( g ) {
					erg.push( g );
				}
			}
			return erg;
		}
		markerGruppe( m, art, ortBei, swBei, ortAnimiert, swAnimiert, kx ) {
			const z = ( n, std ) => {
				const v = parseFloat( m.getAttribute( n ) );
				return isFinite( v ) ? v : std;
			};
			const mw = z( 'markerWidth', 3 ), mh = z( 'markerHeight', 3 );
			const refX = z( 'refX', 0 ), refY = z( 'refY', 0 );
			const proStrich = ( m.getAttribute( 'markerUnits' ) || 'strokeWidth' ) === 'strokeWidth';
			let sx = 1, sy = 1;
			const vbA = ( m.getAttribute( 'viewBox' ) || '' ).split( /[\s,]+/ ).map( parseFloat );
			if ( vbA.length === 4 && vbA[ 2 ] > 0 && vbA[ 3 ] > 0 ) {
				sx = mw / vbA[ 2 ];
				sy = mh / vbA[ 3 ];
				const par = m.getAttribute( 'preserveAspectRatio' ) || '';
				if ( ! /none/.test( par ) ) {
					sx = sy = /slice/.test( par ) ? Math.max( sx, sy ) : Math.min( sx, sy );
				}
			}
			const orient = ( m.getAttribute( 'orient' ) || '0' ).trim();
			const winkelBei = ( t ) => {
				const o = ortBei( t );
				if ( orient === 'auto' ) {
					return o.w;
				}
				if ( orient === 'auto-start-reverse' ) {
					return art === 'start' ? o.w + 180 : o.w;
				}
				return parseFloat( orient ) || 0;
			};
			const skal = ( t ) => {
				const f = proStrich ? swBei( t ) : 1;
				return rundListe( [ sx * f * 100, sy * f * 100 ], 3 );
			};
			const inhalt = this.gruppenInhalt( m, kx );
			if ( ! inhalt.length ) {
				return null;
			}
			const tr = trItem( {
				a: [ rund( refX ), rund( refY ) ],
				p: ortAnimiert ? this.abgetastet( kx, ( t ) => rundListe( [ ortBei( t ).x, ortBei( t ).y ] ) ) : rundListe( [ ortBei( 0 ).x, ortBei( 0 ).y ] ),
				r: ortAnimiert && orient.startsWith( 'auto' ) ? this.abgetastet( kx, ( t ) => rund( winkelBei( t ), 3 ), { winkel: true } ) : rund( winkelBei( 0 ), 3 ),
				s: swAnimiert && proStrich ? this.abgetastet( kx, skal ) : skal( 0 ),
			} );
			return gr( inhalt, tr, 'Marker ' + ( art === 'ende' ? 'Ende' : 'Anfang' ) );
		}

		/* ---------------- Verweise (<use>) ---------------- */
		verweisTeile( el, kx ) {
			const href = el.getAttribute( 'href' ) || el.getAttributeNS( XLINK, 'href' ) || '';
			const id = href[ 0 ] === '#' ? href.slice( 1 ) : null;
			const zielEl = id && this.svg.querySelector( '[id="' + CSS.escape( id ) + '"]' );
			if ( ! zielEl || ( kx.tiefe || 0 ) > 30 || zielEl.contains( el ) ) {
				return [];
			}
			let teile;
			if ( zielEl.localName === 'symbol' ) {
				if ( zielEl.hasAttribute( 'viewBox' ) ) {
					this.hinweise.add( 'verweis-symbol' );
				}
				teile = this.gruppenTeile( zielEl, kx );
			} else {
				teile = this.knoten( zielEl, kx );
			}
			const x = this.laengeAttr( el, 'x' ), y = this.laengeAttr( el, 'y' );
			if ( teile.length && ( x || y ) ) {
				teile = teileUmhuellen( teile, ( items ) => gr( items, trItem( { p: [ rund( x ), rund( y ) ] } ), 'Verweis' ), [ { m: this.k.M.verschiebung( x, y ) } ] );
			}
			return teile;
		}

		/* ---------------- Stroboskop ---------------- */
		stroboKopien( el, e, kx ) {
			const s = e.strobo;
			const D = this.Z.D;
			const dt = Math.max( 20, s.abstand || 250 );
			const von = Math.max( 0, s.von || 0 ), bis = Math.min( D, s.bis == null ? D : s.bis );
			const deck = rund( ( s.deckkraft == null ? 0.35 : s.deckkraft ) * 100, 2 );
			const erg = [];
			for ( let t = von, i = 0; t <= bis + 1e-6 && i < 400; t += dt, i++ ) {
				const teile = this.knoten( el, Object.assign( {}, kx, { festeZeit: t } ) );
				if ( ! teile.length ) {
					continue;
				}
				let o = { a: 0, k: deck };
				if ( s.modus !== 'fest' && t > 0.5 ) {
					const spur = [ { t: 0, w: 0, e: 'halten' }, { t: t - 0.5, w: deck, e: 'linear' } ];
					o = eig( this.ausSpur( kx, spur, ( j ) => spur[ j ].w, ( j ) => spur[ j ].w, { diskret: true } ) );
				}
				erg.push( ...teileUmhuellen( teile, ( items ) => gr( items, trItem( { o: tiefeKopie( o ) } ), 'Stroboskop ' + Math.round( t ) + ' ms' ), [ { o } ] ) );
			}
			return erg;
		}

		/* ---------------- Texte und Bilder rastern ---------------- */
		/* Kette eines Bildes → Blöcke (feste Matrizen zusammengefasst, animierte Transformationen einzeln), außen zuerst */
		bildBloecke( b ) {
			const M = this.k.M;
			const bloecke = [ { m: M.verschiebung( -this.vb.x, -this.vb.y ) } ];
			for ( const r of b.kette.slice().reverse() ) {
				if ( r.m ) {
					const letzt = bloecke[ bloecke.length - 1 ];
					if ( letzt.m ) {
						letzt.m = M.mal( letzt.m, r.m );
					} else {
						bloecke.push( { m: r.m.slice() } );
					}
				} else if ( r.tr ) {
					bloecke.push( { tr: r.tr } );
				}
			}
			return bloecke;
		}
		/* Rasterauflösung (Bildpunkte je Elementeinheit): rasterFaktor (Standard 2) × Zielgröße bei Bild 0.
		 * ausrichten(x, y) verschiebt den Rasterursprung so, dass er auf einer Bildpunktgrenze der Zielgröße liegt
		 * (nur ohne Drehung/Scherung) – dann fallen je 2×2 Rasterpunkte genau auf einen Zielpunkt. */
		rasterMassstab( bloecke ) {
			const M = this.k.M;
			let m = M.eins();
			for ( const bl of bloecke ) {
				m = M.mal( m, bl.m || trMatrixBeiBild( bl.tr, 0 ) );
			}
			const welt = Math.sqrt( Math.abs( m[ 0 ] * m[ 3 ] - m[ 1 ] * m[ 2 ] ) ) || 1;
			const zielBreite = +this.optionen.zielBreite > 0 ? +this.optionen.zielBreite : 1000;
			const st = zielBreite / Math.max( 1e-9, this.vb.breite );
			const faktor = +this.optionen.rasterFaktor > 0 ? Math.min( 8, +this.optionen.rasterFaktor ) : 2;
			const f = Math.max( 1e-4, faktor * welt * st );
			const achsentreu = Math.abs( m[ 1 ] ) < 1e-9 && Math.abs( m[ 2 ] ) < 1e-9 && m[ 0 ] > 0 && m[ 3 ] > 0;
			const ausrichten = ( x, y ) => {
				if ( ! achsentreu ) {
					return [ x, y ];
				}
				const X = st * ( m[ 0 ] * x + m[ 4 ] ), Y = st * ( m[ 3 ] * y + m[ 5 ] );
				return [ x - ( X - Math.floor( X ) ) / ( st * m[ 0 ] ), y - ( Y - Math.floor( Y ) ) / ( st * m[ 3 ] ) ];
			};
			return { f, ausrichten };
		}
		/* ---------------- Texte als Formen ----------------
		 * Weg 1: echte Glyphenumrisse aus der Schriftdatei (Option schriften oder Local Font Access API), Lage jedes Zeichens
		 *        aus dem Browser-Layout (getStartPositionOfChar/getRotationOfChar – damit sind Kerning, text-anchor, dx/dy,
		 *        letter-spacing und tspan-Lagen genau wie im SVG).
		 * Weg 3: Text hochaufgelöst rastern, Umrisse verfolgen und zu Bézierkurven glätten (Hinweis „text-vektorisiert“).
		 * Ergebnis je <text>: Liste von Läufen { lauf, art: 'glyphen' | 'vektor', formen, strichFormen } in Textkoordinaten. */
		async textVorbereiten() {
			this.textFormen = new Map();
			const texte = Array.from( this.svg.querySelectorAll( 'text' ) );
			if ( ! texte.length ) {
				return;
			}
			this.schnitte = [];
			for ( const q of this.optionen.schriften || [] ) {
				try {
					const puffer = typeof Blob !== 'undefined' && q instanceof Blob ? await q.arrayBuffer() : q;
					this.schnitte.push( ...ziel.schrift.lesen( puffer ) );
				} catch ( e ) {
					this.hinweise.add( 'schrift-unlesbar' );
				}
			}
			for ( const el of texte ) {
				let erg = null;
				try {
					erg = await this.textGlyphen( el );
				} catch ( e ) {
					erg = null;
				}
				if ( ! erg ) {
					try {
						erg = await this.textVektorisieren( el );
					} catch ( e ) {
						erg = null;
					}
					if ( erg && erg.length ) {
						this.hinweise.add( 'text-vektorisiert' );
					}
				}
				if ( ! erg ) {
					this.hinweise.add( 'text-leer' );
				}
				this.textFormen.set( el, erg || [] );
			}
		}

		/* Zeichen des Textes nach der Leerraumbehandlung, je mit dem Element (text/tspan/textPath/a), das es trägt */
		textZeichen( el ) {
			const k = this.k;
			const roh = [];
			const gehe = ( knoten, lauf ) => {
				for ( const c of Array.from( knoten.childNodes ) ) {
					if ( c.nodeType === 3 || c.nodeType === 4 ) {
						for ( const z of c.data ) {
							roh.push( { z, lauf } );
						}
					} else if ( c.nodeType === 1 && c.namespaceURI === k.SVGNS && /^(tspan|textPath|a)$/.test( c.localName ) ) {
						const cs = this.stilVon( c );
						if ( cs && cs.display === 'none' ) {
							continue;
						}
						gehe( c, c );
					}
				}
			};
			gehe( el, el );
			const n = el.getNumberOfChars();
			const laenge = ( liste ) => liste.reduce( ( s, x ) => s + x.z.length, 0 );
			const zusammen = ( liste, zeilenweg ) => {
				const erg = [];
				for ( const x of liste ) {
					let z = x.z;
					if ( /[\n\r]/.test( z ) ) {
						if ( zeilenweg ) {
							continue;
						}
						z = ' ';
					}
					if ( z === '\t' ) {
						z = ' ';
					}
					if ( z === ' ' && erg.length && erg[ erg.length - 1 ].z === ' ' ) {
						continue;
					}
					erg.push( { z, lauf: x.lauf } );
				}
				return erg;
			};
			const kuerzen = ( liste ) => {
				let a = 0, b = liste.length;
				while ( a < b && liste[ a ].z === ' ' ) {
					a++;
				}
				while ( b > a && liste[ b - 1 ].z === ' ' ) {
					b--;
				}
				return liste.slice( a, b );
			};
			const cs = this.stilVon( el );
			let erhalten = /^pre|^break/.test( ( cs && cs.whiteSpace ) || '' );
			try {
				erhalten = erhalten || !! el.closest( '[*|space="preserve"]' );
			} catch ( e ) {
				/* Selektor nicht unterstützt */
			}
			const kandidaten = erhalten
				? [ roh.map( ( x ) => ( { z: /[\n\r\t]/.test( x.z ) ? ' ' : x.z, lauf: x.lauf } ) ) ]
				: [ kuerzen( zusammen( roh, false ) ), kuerzen( zusammen( roh, true ) ), zusammen( roh, false ) ];
			return kandidaten.find( ( l ) => laenge( l ) === n ) || null;
		}

		/* Schnitt zu einem berechneten Stil: aus der Option schriften, sonst über die Local Font Access API */
		async schnittFuer( cs ) {
			const S = ziel.schrift;
			let w = S.schnittWaehlen( this.schnitte, cs.fontFamily, cs.fontWeight, cs.fontStyle );
			if ( w || this.optionen.lokaleSchriften === false ) {
				return w;
			}
			const liste = await this.lokaleSchriftListe();
			if ( ! liste.length ) {
				return null;
			}
			this.geladeneFamilien = this.geladeneFamilien || new Set();
			for ( const fam of S.familienListe( cs.fontFamily ) ) {
				if ( this.geladeneFamilien.has( fam ) ) {
					continue;
				}
				this.geladeneFamilien.add( fam );
				const passend = liste.filter( ( f ) => String( f.family || '' ).toLowerCase() === fam || String( f.fullName || '' ).toLowerCase() === fam );
				const bekannt = new Set( this.schnitte.map( ( s ) => s.postscript ) );
				for ( const f of passend ) {
					if ( bekannt.has( f.postscriptName ) ) {
						continue;
					}
					try {
						const schnitte = S.lesen( await ( await f.blob() ).arrayBuffer() );
						for ( const s of schnitte ) {
							if ( ! bekannt.has( s.postscript ) ) {
								bekannt.add( s.postscript );
								this.schnitte.push( s );
							}
						}
					} catch ( e ) {
						/* Datei nicht lesbar (z. B. WOFF): überspringen */
					}
				}
				if ( passend.length ) {
					break;
				}
			}
			w = S.schnittWaehlen( this.schnitte, cs.fontFamily, cs.fontWeight, cs.fontStyle );
			return w;
		}
		async lokaleSchriftListe() {
			if ( this.lokaleListe ) {
				return this.lokaleListe;
			}
			this.lokaleListe = [];
			if ( typeof window === 'undefined' || typeof window.queryLocalFonts !== 'function' ) {
				return this.lokaleListe;
			}
			try {
				if ( navigator.permissions && navigator.permissions.query ) {
					const st = await navigator.permissions.query( { name: 'local-fonts' } ).catch( () => null );
					if ( st && st.state === 'denied' ) {
						this.hinweise.add( 'schriften-verweigert' );
						return this.lokaleListe;
					}
					if ( st && st.state === 'prompt' && navigator.userActivation && ! navigator.userActivation.isActive ) {
						return this.lokaleListe; /* Rechteabfrage bräuchte eine Benutzergeste */
					}
				}
				const zeit = Math.max( 1000, +this.optionen.schriftWartezeit || 60000 );
				this.lokaleListe = ( await Promise.race( [ window.queryLocalFonts(), new Promise( ( ok ) => setTimeout( () => ok( [] ), zeit ) ) ] ) ) || [];
			} catch ( e ) {
				this.hinweise.add( 'schriften-verweigert' );
				this.lokaleListe = [];
			}
			return this.lokaleListe;
		}

		/* Weg 1: Glyphenumrisse → { lauf, art: 'glyphen', formen } je Lauf, oder null (dann Weg 3) */
		async textGlyphen( el ) {
			const cs0 = this.stilVon( el );
			if ( ! cs0 || ! /^horizontal|^lr|^rl/.test( cs0.writingMode || 'horizontal-tb' ) ) {
				return null;
			}
			if ( el.getAttribute( 'lengthAdjust' ) === 'spacingAndGlyphs' && el.hasAttribute( 'textLength' ) ) {
				return null;
			}
			const zeichen = this.textZeichen( el );
			if ( ! zeichen ) {
				return null;
			}
			const laeufe = [];
			const schnittJeLauf = new Map();
			let idx = 0;
			for ( const z of zeichen ) {
				const i = idx;
				idx += z.z.length;
				if ( /^\s$/.test( z.z ) ) {
					continue;
				}
				let s = schnittJeLauf.get( z.lauf );
				if ( s === undefined ) {
					const cs = this.stilVon( z.lauf );
					if ( ! cs || ( cs.textDecorationLine && cs.textDecorationLine !== 'none' ) || ( cs.fontVariantCaps && cs.fontVariantCaps !== 'normal' ) ) {
						return null;
					}
					const w = await this.schnittFuer( cs );
					if ( ! w || w.ersatzFett || w.ersatzKursiv ) {
						return null;
					}
					s = { schnitt: w.schnitt, groesse: parseFloat( cs.fontSize ) || 16 };
					schnittJeLauf.set( z.lauf, s );
				}
				const g = s.schnitt.glyphe( z.z.codePointAt( 0 ) );
				if ( ! g ) {
					return null; /* Zeichen fehlt in der Schrift: der Browser nimmt eine Ersatzschrift */
				}
				let pos, dreh = 0;
				try {
					pos = el.getStartPositionOfChar( i );
					dreh = el.getRotationOfChar( i ) || 0;
				} catch ( e ) {
					return null;
				}
				const m = s.groesse / s.schnitt.einheiten;
				const c = Math.cos( dreh * Math.PI / 180 ), sn = Math.sin( dreh * Math.PI / 180 );
				const abb = ( x, y ) => {
					const u = x * m, v = -y * m;
					return [ pos.x + u * c - v * sn, pos.y + u * sn + v * c ];
				};
				let lauf = laeufe[ laeufe.length - 1 ];
				if ( ! lauf || lauf.lauf !== z.lauf ) {
					lauf = { lauf: z.lauf, art: 'glyphen', formen: [] };
					laeufe.push( lauf );
				}
				for ( const k of s.schnitt.konturen( g ) ) {
					lauf.formen.push( formAusKontur( k, abb ) );
				}
			}
			return laeufe;
		}

		/* Weg 3: Text je Lauf (Füllung und Kontur getrennt) hochaufgelöst rastern und Umrisse verfolgen */
		async textVektorisieren( el ) {
			const k = this.k, S = ziel.schrift;
			const bb = k.bbox( el );
			if ( ! ( bb.width > 0 ) || ! ( bb.height > 0 ) ) {
				return [];
			}
			const zeichen = this.textZeichen( el );
			const laeufe = [];
			const gesehen = new Set();
			if ( zeichen ) {
				for ( const z of zeichen ) {
					if ( ! /^\s$/.test( z.z ) && ! gesehen.has( z.lauf ) ) {
						gesehen.add( z.lauf );
						laeufe.push( z.lauf );
					}
				}
			} else {
				laeufe.push( el, ...Array.from( el.querySelectorAll( 'tspan, textPath, a' ) ) );
			}
			/* Auflösung: vektorFaktor (Standard 8) × Zielgröße, gemessen mit der Gesamtmatrix bis zur Wurzel */
			let welt = 1;
			try {
				const a = this.svg.getScreenCTM(), b = el.getScreenCTM();
				if ( a && b ) {
					const rel = a.inverse().multiply( b );
					welt = Math.sqrt( Math.abs( rel.a * rel.d - rel.b * rel.c ) ) || 1;
				}
			} catch ( e ) {
				welt = 1;
			}
			const zielBreite = +this.optionen.zielBreite > 0 ? +this.optionen.zielBreite : 1000;
			const faktor = +this.optionen.vektorFaktor > 0 ? Math.min( 32, +this.optionen.vektorFaktor ) : 8;
			const cs = this.stilVon( el );
			const fs = parseFloat( cs && cs.fontSize ) || 16;
			let strich = 0;
			for ( const l of laeufe ) {
				const c = this.stilVon( l );
				if ( c && c.stroke && c.stroke !== 'none' ) {
					strich = Math.max( strich, parseFloat( c.strokeWidth ) || 0 );
				}
			}
			const rand = 0.25 * fs + strich;
			const bx = bb.x - rand, by = bb.y - rand;
			let bw = bb.width + 2 * rand, bh = bb.height + 2 * rand;
			let f = faktor * welt * zielBreite / Math.max( 1e-9, this.vb.breite );
			f = Math.max( 1e-6, Math.min( f, 8192 / bw, 8192 / bh, Math.sqrt( 3.2e7 / ( bw * bh ) ) ) );
			const cw = Math.max( 1, Math.ceil( bw * f ) ), ch = Math.max( 1, Math.ceil( bh * f ) );
			bw = cw / f;
			bh = ch / f;
			const tol = +this.optionen.vektorToleranz > 0 ? +this.optionen.vektorToleranz : 0.35;
			const formenAus = async ( lauf, art ) => {
				const werte = await this.textMaske( el, lauf, art, { bx, by, bw, bh, cw, ch } );
				if ( ! werte ) {
					return [];
				}
				const erg = [];
				for ( const pkt of S.konturenVerfolgen( werte, cw, ch, 0.5 ) ) {
					let flaeche = 0;
					for ( let i = 0; i < pkt.length; i++ ) {
						const p = pkt[ i ], q = pkt[ ( i + 1 ) % pkt.length ];
						flaeche += p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ];
					}
					if ( Math.abs( flaeche ) < 1 ) {
						continue; /* Staub unter einem Rasterpunkt */
					}
					const g = S.glaetten( pkt, tol );
					if ( g ) {
						erg.push( formAusKontur( g, ( x, y ) => [ bx + x / f, by + y / f ] ) );
					}
				}
				return erg;
			};
			const erg = [];
			for ( const lauf of laeufe ) {
				const c = this.stilVon( lauf );
				const mitStrich = c && c.stroke && c.stroke !== 'none' && ( parseFloat( c.strokeWidth ) || 0 ) > 0;
				const mitFuell = c && c.fill && c.fill !== 'none';
				const formen = mitFuell ? await formenAus( lauf, 'fuellung' ) : [];
				const strichFormen = mitStrich ? await formenAus( lauf, 'kontur' ) : [];
				if ( formen.length || strichFormen.length ) {
					erg.push( { lauf, art: 'vektor', formen, strichFormen } );
				}
			}
			return erg;
		}
		/* Deckungsmaske (0…1 je Rasterpunkt) eines Laufs: nur dessen Füllung bzw. Kontur in Schwarz, alles andere unsichtbar */
		async textMaske( el, lauf, art, r ) {
			const k = this.k;
			const dok = document.implementation.createDocument( k.SVGNS, 'svg', null );
			const wurzel = dok.documentElement;
			wurzel.setAttribute( 'width', String( r.cw ) );
			wurzel.setAttribute( 'height', String( r.ch ) );
			wurzel.setAttribute( 'viewBox', [ r.bx, r.by, r.bw, r.bh ].join( ' ' ) );
			wurzel.setAttribute( 'preserveAspectRatio', 'none' );
			const defs = dok.createElementNS( k.SVGNS, 'defs' );
			wurzel.appendChild( defs );
			const verweise = new Set();
			const kopie = dok.importNode( el, true );
			this.stilUebertragen( el, kopie, true, verweise, ( orig ) => ( orig === lauf ? art : null ) );
			wurzel.appendChild( kopie );
			const erledigt = new Set();
			const hinzu = ( id, tiefe = 0 ) => {
				if ( ! id || erledigt.has( id ) || tiefe > 8 ) {
					return;
				}
				erledigt.add( id );
				const z = this.svg.querySelector( '[id="' + CSS.escape( id ) + '"]' );
				if ( ! z ) {
					return;
				}
				defs.appendChild( dok.importNode( z, true ) );
				const href = z.getAttribute( 'href' ) || z.getAttributeNS( XLINK, 'href' );
				if ( href && href[ 0 ] === '#' ) {
					hinzu( href.slice( 1 ), tiefe + 1 );
				}
			};
			verweise.forEach( ( id ) => hinzu( id ) );
			const url = URL.createObjectURL( new Blob( [ new XMLSerializer().serializeToString( wurzel ) ], { type: 'image/svg+xml' } ) );
			try {
				const bild = await bildLaden( url, false );
				const c = document.createElement( 'canvas' );
				c.width = r.cw;
				c.height = r.ch;
				const x = c.getContext( '2d', { willReadFrequently: true } );
				x.drawImage( bild, 0, 0, r.cw, r.ch );
				const d = x.getImageData( 0, 0, r.cw, r.ch ).data;
				const werte = new Float32Array( r.cw * r.ch );
				for ( let i = 0, j = 3; i < werte.length; i++, j += 4 ) {
					werte[ i ] = d[ j ] / 255;
				}
				return werte;
			} finally {
				URL.revokeObjectURL( url );
			}
		}
		/* Berechneten Stil auf die Kopie übertragen; maske(orig) → 'fuellung' | 'kontur' | null färbt nur diesen Teil schwarz */
		stilUebertragen( orig, kopie, istWurzel, verweise, maske ) {
			const cs = this.stilVon( orig );
			kopie.removeAttribute( 'data-pa' );
			kopie.removeAttribute( 'style' );
			if ( istWurzel ) {
				kopie.removeAttribute( 'transform' );
				kopie.removeAttribute( 'id' );
			}
			if ( cs ) {
				for ( const n of TEXT_STIL ) {
					let v = cs.getPropertyValue( n );
					if ( ! v ) {
						continue;
					}
					if ( /url\(/i.test( v ) ) {
						const id = verweisIdLocker( v );
						if ( ! id ) {
							continue;
						}
						verweise.add( id );
						v = 'url(#' + id + ')';
					}
					kopie.style.setProperty( n, v );
				}
			}
			if ( maske ) {
				const art = maske( orig );
				kopie.style.setProperty( 'fill', art === 'fuellung' ? '#000' : 'none' );
				kopie.style.setProperty( 'stroke', art === 'kontur' ? '#000' : 'none' );
				for ( const n of [ 'fill-opacity', 'stroke-opacity', 'opacity' ] ) {
					kopie.style.setProperty( n, '1' );
				}
			}
			if ( istWurzel ) {
				for ( const [ n, v ] of [ [ 'opacity', '1' ], [ 'visibility', 'visible' ], [ 'filter', 'none' ], [ 'clip-path', 'none' ], [ 'mask', 'none' ], [ 'transform', 'none' ] ] ) {
					kopie.style.setProperty( n, v );
				}
			}
			if ( orig.localName === 'textPath' ) {
				const href = orig.getAttribute( 'href' ) || orig.getAttributeNS( XLINK, 'href' );
				if ( href && href[ 0 ] === '#' ) {
					verweise.add( href.slice( 1 ) );
				}
			}
			const ok = Array.from( orig.children ), kk = Array.from( kopie.children );
			ok.forEach( ( c, i ) => {
				if ( kk[ i ] ) {
					this.stilUebertragen( c, kk[ i ], false, verweise, maske );
				}
			} );
		}
		/* Lottie-Inhalt eines <text> (Lottie-Reihenfolge, oben zuerst) oder null, wenn nicht vorbereitet */
		textInhalt( el, sp, cs, kx ) {
			if ( ! this.textFormen || ! this.textFormen.has( el ) ) {
				return null;
			}
			const laeufe = this.textFormen.get( el );
			const unbekannt = Object.keys( sp ).filter( ( x ) => ! this.k.TRANSFORM_SPUREN.includes( x ) && ! this.k.FILTER_SPUREN.includes( x ) && ! TEXT_SPUREN.has( x ) );
			if ( unbekannt.length || ( sp.konturBreite && laeufe.some( ( l ) => l.art === 'vektor' ) ) ) {
				this.hinweise.add( 'text-animiert' );
			}
			const items = [];
			for ( const l of laeufe ) {
				let spL = sp, kxL = kx, csL = cs;
				if ( l.lauf !== el ) {
					csL = this.stilVon( l.lauf );
					spL = this.spuren( l.lauf.getAttribute( 'data-pa' ) );
					kxL = Object.assign( {}, kx, { erbe: Object.assign( {}, kx.erbe ) } );
					/* Spuren des <text> (und dazwischenliegender tspan) erben, sofern der Lauf den Wert nicht selbst setzt */
					const kette = [];
					for ( let p = l.lauf.parentNode; p && p !== el.parentNode; p = p.parentNode ) {
						kette.unshift( p );
					}
					for ( const p of kette ) {
						const spP = p === el ? sp : this.spuren( p.getAttribute( 'data-pa' ) );
						for ( const [ name, attr ] of ERBBAR ) {
							if ( spP[ name ] ) {
								kxL.erbe[ name ] = spP[ name ];
							} else if ( p !== el && ( p.hasAttribute( attr ) || ( p.style && p.style.getPropertyValue( attr ) ) ) ) {
								delete kxL.erbe[ name ];
							}
						}
					}
				}
				const nm = 'Text ' + ( l.lauf === el ? this.elementName( el ) : this.elementName( l.lauf ) );
				const fl = this.fuellung( l.lauf, spL, csL, kxL );
				if ( fl ) {
					fl.r = l.art === 'vektor' ? 2 : 1; /* Glyphen: nonzero wie TrueType; verfolgte Umrisse: evenodd */
				}
				if ( l.art === 'glyphen' ) {
					const st = this.kontur( l.lauf, spL, csL, kxL );
					const shs = l.formen.map( ( f, i ) => shItem( f, 'Glyphe ' + ( i + 1 ) ) );
					if ( shs.length && ( st || fl ) ) {
						items.push( gr( shs.concat( st ? [ st ] : [], fl ? [ fl ] : [] ), trItem(), nm ) );
					}
				} else {
					if ( l.formen.length && fl ) {
						items.push( gr( l.formen.map( ( f, i ) => shItem( f, 'Umriss ' + ( i + 1 ) ) ).concat( [ fl ] ), trItem(), nm ) );
					}
					if ( l.strichFormen.length ) {
						const st = this.kontur( l.lauf, spL, csL, kxL );
						if ( st ) {
							const alsFl = { ty: st.ty === 'gs' ? 'gf' : 'fl', nm: 'Kontur (als Fläche)', o: st.o, r: 2 };
							for ( const n of [ 'c', 'g', 's', 'e', 't', 'h', 'a' ] ) {
								if ( st[ n ] !== undefined ) {
									alsFl[ n ] = st[ n ];
								}
							}
							items.push( gr( l.strichFormen.map( ( f, i ) => shItem( f, 'Umriss ' + ( i + 1 ) ) ).concat( [ alsFl ] ), trItem(), nm + ' (Kontur)' ) );
						}
					}
				}
			}
			/* spätere Läufe liegen oben; innerhalb eines Laufs die Kontur über der Füllung */
			const erg = [];
			for ( let i = items.length - 1; i >= 0; i-- ) {
				erg.push( items[ i ] );
			}
			return erg;
		}
		/* <image>: eingebettetes PNG/JPEG/WebP/GIF direkt als Asset; sonst (SVG, externe Datei, „slice“) in den Elementrahmen rastern */
		async bildRastern( el, f ) {
			const x = this.laengeAttr( el, 'x' ), y = this.laengeAttr( el, 'y' );
			const b = this.laengeAttr( el, 'width' ), h = this.laengeAttr( el, 'height' );
			const href = el.getAttribute( 'href' ) || el.getAttributeNS( XLINK, 'href' ) || '';
			if ( ! href ) {
				return null;
			}
			let bild;
			try {
				bild = await bildLaden( href, ! /^data:/i.test( href ) );
			} catch ( e ) {
				return null;
			}
			const nb = bild.naturalWidth || bild.width, nh = bild.naturalHeight || bild.height;
			const bw = b > 0 ? b : nb, bh = h > 0 ? h : nh;
			if ( ! ( bw > 0 ) || ! ( bh > 0 ) || ! nb || ! nh ) {
				return null;
			}
			const par = ( el.getAttribute( 'preserveAspectRatio' ) || 'xMidYMid meet' ).trim().split( /\s+/ );
			/* Eingebettete Rasterbilder unverändert übernehmen (keine erneute Abtastung); nur „slice“ braucht einen Zuschnitt */
			if ( /^data:image\/(png|jpe?g|webp|gif)[;,]/i.test( href ) && par[ 1 ] !== 'slice' ) {
				let sx = bw / nb, sy = bh / nh, ox = 0, oy = 0;
				if ( par[ 0 ] !== 'none' ) {
					sx = sy = Math.min( bw / nb, bh / nh );
					ox = ( bw - nb * sx ) * ( /xMin/.test( par[ 0 ] ) ? 0 : /xMax/.test( par[ 0 ] ) ? 1 : 0.5 );
					oy = ( bh - nh * sy ) * ( /YMin/.test( par[ 0 ] ) ? 0 : /YMax/.test( par[ 0 ] ) ? 1 : 0.5 );
				}
				return { png: href, w: nb, h: nh, bx: x + ox, by: y + oy, f: 1 / sx, fy: 1 / sy };
			}
			f = Math.min( f, 4096 / bw, 4096 / bh );
			const cw = Math.max( 1, Math.ceil( bw * f ) ), ch = Math.max( 1, Math.ceil( bh * f ) );
			const fx = cw / bw, fy = ch / bh;
			let dx = 0, dy = 0, dw = cw, dh = ch;
			if ( par[ 0 ] !== 'none' ) {
				const s = ( par[ 1 ] === 'slice' ? Math.max : Math.min )( bw / nb, bh / nh );
				dw = nb * s * fx;
				dh = nh * s * fy;
				const ax = /xMin/.test( par[ 0 ] ) ? 0 : /xMax/.test( par[ 0 ] ) ? 1 : 0.5;
				const ay = /YMin/.test( par[ 0 ] ) ? 0 : /YMax/.test( par[ 0 ] ) ? 1 : 0.5;
				dx = ( cw - dw ) * ax;
				dy = ( ch - dh ) * ay;
			}
			return leinwandPng( cw, ch, ( c ) => c.drawImage( bild, dx, dy, dw, dh ), { bx: x, by: y, f: fx, fy } );
		}
		/* Alle Bilder rastern (Zwischenspeicher je Element und Auflösung) */
		async bilderRastern( teile ) {
			const speicher = new Map();
			for ( const t of teile ) {
				if ( ! t.b ) {
					continue;
				}
				const bloecke = this.bildBloecke( t.b );
				const { f } = this.rasterMassstab( bloecke );
				const schl = t.b.el;
				let liste = speicher.get( schl );
				if ( ! liste ) {
					speicher.set( schl, liste = [] );
				}
				let r = liste.find( ( x ) => Math.abs( x.f0 - f ) / f < 0.05 );
				if ( ! r ) {
					let erg = null;
					try {
						erg = await this.bildRastern( t.b.el, f );
					} catch ( e ) {
						erg = null;
					}
					r = { f0: f, erg };
					liste.push( r );
				}
				t.b.raster = r.erg;
				t.b.bloecke = bloecke;
				if ( ! r.erg ) {
					this.hinweise.add( 'bild-extern' );
				}
			}
		}
		/* Bildebene (ty 2) samt Null-Ebenen (ty 3) für animierte Vorfahren → { ebenen, asset } */
		bildEbenen( b, nr ) {
			const M = this.k.M, Z = this.Z, r = b.raster;
			const bloecke = b.bloecke.map( ( bl ) => ( bl.m ? { m: bl.m.slice() } : bl ) );
			const R = M.mal( M.verschiebung( r.bx, r.by ), M.skalierung( 1 / r.f, 1 / ( r.fy || r.f ) ) );
			const letzt = bloecke[ bloecke.length - 1 ];
			if ( letzt.m ) {
				letzt.m = M.mal( letzt.m, R );
			} else {
				bloecke.push( { m: R } );
			}
			const basisEbene = ( ty, nm ) => ( { ddd: 0, ind: 0, ty, nm, sr: 1, ks: null, ao: 0, ip: 0, op: Z.op, st: 0, bm: 0 } );
			const ksAus = ( tr, o ) => ( { o: eig( o === undefined ? 100 : o ), r: tr.r, p: dreiD( tr.p, 0 ), a: dreiD( tr.a, 0 ), s: dreiD( tr.s, 100 ), sk: tr.sk, sa: tr.sa } );
			const ebenen = [];
			let eltern = null;
			bloecke.slice( 0, -1 ).forEach( ( bl, i ) => {
				const n = basisEbene( 3, b.name + ' (Bezug ' + ( i + 1 ) + ')' );
				n.ks = ksAus( bl.m ? trItem( transformAusMatrix( bl.m ) ) : tiefeKopie( bl.tr ) );
				n._eltern = eltern;
				ebenen.push( n );
				eltern = n;
			} );
			const id = 'bild_' + nr;
			const bildEbene = basisEbene( 2, b.name );
			bildEbene.refId = id;
			bildEbene.ks = ksAus( trItem( transformAusMatrix( bloecke[ bloecke.length - 1 ].m ) ), this.bildDeckkraft( b ) );
			bildEbene._eltern = eltern;
			return { ebenen: [ bildEbene ].concat( ebenen.reverse() ), asset: { id, w: r.w, h: r.h, u: '', p: r.png, e: 1 } };
		}
		/* Deckkraft aller Rahmen multipliziert (Lottie vererbt Deckkraft nicht über Eltern-Ebenen) */
		bildDeckkraft( b ) {
			const Z = this.Z;
			const props = b.kette.filter( ( r ) => r.o !== undefined ).map( ( r ) => eig( r.o ) );
			let faktor = 1;
			const anim = [];
			for ( const p of props ) {
				if ( p.a ) {
					anim.push( p );
				} else {
					faktor *= ( typeof p.k === 'number' ? p.k : 100 ) / 100;
				}
			}
			if ( ! anim.length ) {
				return { a: 0, k: rund( faktor * 100, 2 ) };
			}
			if ( anim.length === 1 ) {
				const p = tiefeKopie( anim[ 0 ] );
				for ( const kf of p.k ) {
					kf.s = kf.s.map( ( v ) => rund( v * faktor, 2 ) );
				}
				return p;
			}
			const liste = [];
			for ( let f = 0; f <= Z.op; f++ ) {
				let w = faktor * 100;
				for ( const p of anim ) {
					w *= wertBeiBild( p, f ) / 100;
				}
				liste.push( { t: f * Z.msJeBild, w: rund( w, 2 ), e: LIN } );
			}
			return eigenschaftAusListe( liste, Z, false, false );
		}

		/* ---------------- Ganzes Dokument ---------------- */
		bauenTeile() {
			const p = this.projekt, vb = this.vb;
			if ( p.start && p.start !== 'laden' ) {
				this.hinweise.add( 'start' );
			}
			if ( p.schleife && p.schleife.anzahl > 0 ) {
				this.hinweise.add( 'wiederholung' );
			}
			const wurzelKx = { festeZeit: null, erbe: {}, tiefe: 0, sichtbarAktiv: false };
			const teile = this.gruppenTeile( this.svg, wurzelKx );
			if ( p.hintergrund && this.optionen.hintergrund !== false && this.k.farbeLesen( p.hintergrund ) ) {
				const f = this.k.farbeLesen( p.hintergrund );
				teile.unshift( { f: gr( [ shItem( rechteckForm( vb.x, vb.y, vb.breite, vb.hoehe, 0, 0 ), 'Hintergrund' ),
					{ ty: 'fl', nm: 'Füllung', c: { a: 0, k: lottieFarbe( p.hintergrund ) }, o: { a: 0, k: rund( ( f[ 3 ] == null ? 1 : f[ 3 ] ) * 100, 2 ) }, r: 1 } ], trItem(), 'Hintergrund' ) } );
			}
			return teile;
		}
		/* Teile → Lottie-JSON: Formebenen, dazwischen Bildebenen an der richtigen Stelle der Zeichenreihenfolge */
		json( teile, mitBildern ) {
			const p = this.projekt, vb = this.vb, Z = this.Z;
			const wurzelOp = parseFloat( this.wertStil( this.svg, this.stilVon( this.svg ), 'opacity' ) );
			const wurzelO = rund( ( isFinite( wurzelOp ) ? begrenzen( wurzelOp, 0, 1 ) : 1 ) * 100, 2 );
			const stapel = []; /* unten → oben, je Eintrag eine Liste von Ebenen (oben zuerst) */
			const assets = [];
			let lauf = [];
			let nFormen = 0;
			const abschliessen = () => {
				if ( ! lauf.length ) {
					return;
				}
				nFormen++;
				stapel.push( [ {
					ddd: 0, ind: 0, ty: 4, nm: 'SVG' + ( nFormen > 1 ? ' ' + nFormen : '' ), sr: 1,
					ks: {
						o: { a: 0, k: wurzelO },
						r: { a: 0, k: 0 },
						p: { a: 0, k: [ rund( -vb.x ), rund( -vb.y ), 0 ] },
						a: { a: 0, k: [ 0, 0, 0 ] },
						s: { a: 0, k: [ 100, 100, 100 ] },
					},
					ao: 0, shapes: lauf.slice().reverse(), ip: 0, op: Z.op, st: 0, bm: 0,
				} ] );
				lauf = [];
			};
			for ( const t of teile ) {
				if ( t.f ) {
					lauf.push( t.f );
					continue;
				}
				if ( ! mitBildern ) {
					this.hinweise.add( t.b.art );
					continue;
				}
				if ( ! t.b.raster ) {
					continue;
				}
				abschliessen();
				t.b.kette.push( { o: wurzelO } );
				const be = this.bildEbenen( t.b, assets.length + 1 );
				assets.push( be.asset );
				stapel.push( be.ebenen );
			}
			abschliessen();
			if ( ! stapel.length ) {
				lauf = [ gr( [], trItem(), 'Leer' ) ];
				abschliessen();
			}
			const ebenen = [].concat( ...stapel.reverse() );
			ebenen.forEach( ( e, i ) => {
				e.ind = i + 1;
			} );
			for ( const e of ebenen ) {
				if ( e._eltern ) {
					e.parent = e._eltern.ind;
				}
				delete e._eltern;
			}
			return {
				v: LOTTIE_VERSION, fr: Z.fps, ip: 0, op: Z.op,
				w: rund( vb.breite ), h: rund( vb.hoehe ),
				nm: String( this.optionen.name || p.name || p.titel || 'SVG-Animator' ),
				ddd: 0, assets, layers: ebenen, markers: [],
				meta: { g: 'Physikalis SVG-Animator (physikalis.de)' },
			};
		}
	}

	/* Bild laden (Blob-, data- oder Netzadresse) */
	function bildLaden( url, fremd ) {
		return new Promise( ( ok, fehl ) => {
			const bild = new Image();
			if ( fremd ) {
				bild.crossOrigin = 'anonymous';
			}
			bild.decoding = 'sync';
			bild.onload = () => ok( bild );
			bild.onerror = () => fehl( new Error( 'bild' ) );
			bild.src = url;
		} );
	}
	/* Leinwand zeichnen und als PNG-data-URL liefern */
	function leinwandPng( cw, ch, malen, lage ) {
		const c = document.createElement( 'canvas' );
		c.width = cw;
		c.height = ch;
		const ctx = c.getContext( '2d' );
		malen( ctx );
		let png;
		try {
			png = c.toDataURL( 'image/png' );
		} catch ( e ) {
			return null; /* verunreinigte Leinwand (fremde Quelle ohne CORS) */
		}
		return { png, w: cw, h: ch, bx: lage.bx, by: lage.by, f: lage.f, fy: lage.fy };
	}

	function pruefeModule() {
		if ( ! ziel.ausfuhr || ! ziel.kern || ! ziel.pfade ) {
			throw new Error( 'lottie: kern, pfade und ausfuhr müssen geladen sein' );
		}
	}
	/**
	 * Erzeugt Lottie-JSON aus einem Projekt (synchron). Texte und <image> fallen weg (Hinweise 'text' bzw. 'bild').
	 * @param {object} projekt
	 * @param {object} optionen { fps: 60, name, hintergrund: true }
	 * @returns {{ json: object, hinweise: string[] }}
	 */
	function erzeugen( projekt, optionen = {} ) {
		pruefeModule();
		const arbeit = ziel.ausfuhr.arbeitsSzene( projekt );
		try {
			const bau = new Bau( projekt, optionen || {}, arbeit );
			const json = bau.json( bau.bauenTeile(), false );
			return { json, hinweise: Array.from( bau.hinweise ) };
		} finally {
			arbeit.weg();
		}
	}
	/**
	 * Wie erzeugen, aber mit Texten als Formen (Glyphenumrisse bzw. verfolgte Umrisse) und <image> als Bildebenen (ty 2)
	 * an der richtigen Stelle der Zeichenreihenfolge; animierte Vorfahren von Bildern über Null-Ebenen (ty 3).
	 * @param {object} projekt
	 * @param {object} optionen {
	 *   fps: 60, name, hintergrund: true,
	 *   zielBreite: 1000        Anzeigebreite in px (Auflösung beim Rastern),
	 *   schriften: []           Schriftdateien (TTF/OTF mit glyf, TTC) als ArrayBuffer, Uint8Array oder Blob,
	 *   lokaleSchriften: true   fehlende Schriften über window.queryLocalFonts() holen (Chromium, Rechteabfrage),
	 *   schriftWartezeit: 60000 höchstens so lange (ms) auf die Rechteabfrage warten,
	 *   vektorFaktor: 8         Rasterauflösung beim Vektorisieren (× Zielgröße), vektorToleranz: 0.35 (Rasterpunkte),
	 *   rasterFaktor: 2         Rasterauflösung für <image>, das nicht unverändert eingebettet werden kann }
	 * @returns {Promise<{ json: object, hinweise: string[] }>}
	 */
	async function erzeugenAsync( projekt, optionen = {} ) {
		pruefeModule();
		if ( ! ziel.schrift ) {
			throw new Error( 'lottie: schrift.js muss geladen sein' );
		}
		const arbeit = ziel.ausfuhr.arbeitsSzene( projekt );
		try {
			const bau = new Bau( projekt, optionen || {}, arbeit );
			await bau.textVorbereiten();
			const teile = bau.bauenTeile();
			await bau.bilderRastern( teile );
			const json = bau.json( teile, true );
			return { json, hinweise: Array.from( bau.hinweise ) };
		} finally {
			arbeit.weg();
		}
	}

	ziel.lottie = {
		erzeugen,
		erzeugenAsync,
		intern: {
			rund, farbe01, lottieFarbe, formAusTeilpfad, rechteckForm, ellipseForm, linienForm, pfadEnden,
			zerlegen, transformAusMatrix, lottieMatrix, transformParsen,
			linearVerlaufTransformieren, verlaufGeometrie, verlaufFarbListe,
			uebergangLottie, easingObjekt, zeitKontext, zeitAbbilden, wertZurZeit,
			schluesselAusSpur, richtungAnwenden, vereinfachen, lottieKeyframes, eigenschaftAusListe, eigenschaftAusSpur, abtasten,
			trItem, gr, verweisIdLocker, teileUmhuellen, wertBeiBild, trMatrixBeiBild, bezierY, dreiD,
		},
	};
} )();
