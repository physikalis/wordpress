/**
 * SVG-Animator – Schriften: kleiner OpenType/TrueType-Leser (glyf-Umrisse) und Umrissverfolgung für Rasterbilder.
 *
 * lesen( puffer ) → Liste der Schriftschnitte einer Datei (TTF, OTF mit glyf, TTC-Sammlung).
 *   Schnitt: { familie, unterfamilie, typoFamilie, typoUnterfamilie, vollname, postscript, gewicht, kursiv,
 *              einheiten (unitsPerEm), anzahl, umrisse (true bei glyf), cff (true bei CFF-Umrissen),
 *              glyphe( codepunkt ) → Glyphennummer (0 = fehlt), vorschub( g ), konturen( g ) }
 *   konturen( g ) liefert geschlossene Konturen in Schrifteinheiten (y nach oben) als kubische Segmente:
 *   [ { start: [ x, y ], segmente: [ [ c1x, c1y, c2x, c2y, x, y ], … ] }, … ] – quadratische TrueType-Kurven exakt umgerechnet.
 *
 * konturenVerfolgen( werte, breite, hoehe, schwelle ) → geschlossene Konturen (Marching Squares, mit Löchern, gleichsinnig
 *   orientiert) in Rasterkoordinaten (Bildpunktmitte = i + 0,5).
 * glaetten( punkte, toleranz ) → { start, segmente } wie oben: Douglas-Peucker, Ecken erkannt, sonst glatte Bézierkurven.
 *
 * Unterstützt: cmap Format 4 und 12 (auch 0/6), loca kurz/lang, einfache und zusammengesetzte Glyphen (inkl. Punktbindung),
 * hmtx, name (Windows/Unicode und Mac), OS/2 (Gewicht, kursiv). Nicht: CFF-Umrisse, Kerning (wird vom Browser-Layout übernommen).
 *
 * Teil von Physikalis – Werkzeuge, GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';

	const ziel = ( globalThis.PhysikalisSVGA = globalThis.PhysikalisSVGA || {} );

	/* ================================================================== */
	/* Lesen                                                               */
	/* ================================================================== */
	function alsDataView( puffer ) {
		if ( puffer instanceof DataView ) {
			return puffer;
		}
		if ( ArrayBuffer.isView( puffer ) ) {
			return new DataView( puffer.buffer, puffer.byteOffset, puffer.byteLength );
		}
		return new DataView( puffer );
	}
	const tag = ( dv, o ) => String.fromCharCode( dv.getUint8( o ), dv.getUint8( o + 1 ), dv.getUint8( o + 2 ), dv.getUint8( o + 3 ) );

	/**
	 * Alle Schriftschnitte einer Datei.
	 * @param {ArrayBuffer|ArrayBufferView} puffer
	 * @returns {object[]}
	 */
	function lesen( puffer ) {
		const dv = alsDataView( puffer );
		if ( dv.byteLength < 12 ) {
			throw new Error( 'schrift: Datei zu kurz' );
		}
		const kennung = tag( dv, 0 );
		if ( kennung === 'ttcf' ) {
			const n = dv.getUint32( 8 );
			const erg = [];
			for ( let i = 0; i < n && i < 256; i++ ) {
				try {
					erg.push( schnittLesen( dv, dv.getUint32( 12 + 4 * i ) ) );
				} catch ( e ) {
					/* defekten Schnitt überspringen */
				}
			}
			return erg;
		}
		if ( kennung === 'wOFF' || kennung === 'wOF2' ) {
			throw new Error( 'schrift: WOFF wird nicht unterstützt' );
		}
		return [ schnittLesen( dv, 0 ) ];
	}

	function schnittLesen( dv, basis ) {
		const anzahlTabellen = dv.getUint16( basis + 4 );
		const tab = {};
		for ( let i = 0; i < anzahlTabellen; i++ ) {
			const o = basis + 12 + 16 * i;
			tab[ tag( dv, o ) ] = { o: dv.getUint32( o + 8 ), l: dv.getUint32( o + 12 ) };
		}
		if ( ! tab.head || ! tab.maxp || ! tab.cmap ) {
			throw new Error( 'schrift: Pflichttabellen fehlen' );
		}
		const einheiten = dv.getUint16( tab.head.o + 18 ) || 1000;
		const locLang = dv.getInt16( tab.head.o + 50 ) === 1;
		const anzahl = dv.getUint16( tab.maxp.o + 4 );
		const namen = tab.name ? namenLesen( dv, tab.name.o ) : {};
		let gewicht = 400, kursiv = false;
		if ( tab[ 'OS/2' ] && tab[ 'OS/2' ].l >= 64 ) {
			gewicht = dv.getUint16( tab[ 'OS/2' ].o + 4 ) || 400;
			const sel = dv.getUint16( tab[ 'OS/2' ].o + 62 );
			kursiv = !! ( sel & 1 ) || !! ( sel & 512 );
		} else {
			const mac = dv.getUint16( tab.head.o + 44 );
			gewicht = mac & 1 ? 700 : 400;
			kursiv = !! ( mac & 2 );
		}
		const unter = String( namen[ 17 ] || namen[ 2 ] || '' );
		if ( /italic|oblique|kursiv/i.test( unter ) ) {
			kursiv = true;
		}
		const nMetriken = tab.hhea ? dv.getUint16( tab.hhea.o + 34 ) : 0;
		const cmap = cmapLesen( dv, tab.cmap.o );
		const umrisse = !! ( tab.glyf && tab.loca );

		const vorschub = ( g ) => {
			if ( ! tab.hmtx || ! nMetriken ) {
				return einheiten;
			}
			const i = Math.min( g, nMetriken - 1 );
			return dv.getUint16( tab.hmtx.o + 4 * i );
		};
		const glyphOrt = ( g ) => {
			if ( g < 0 || g >= anzahl ) {
				return null;
			}
			const a = locLang ? dv.getUint32( tab.loca.o + 4 * g ) : dv.getUint16( tab.loca.o + 2 * g ) * 2;
			const b = locLang ? dv.getUint32( tab.loca.o + 4 * g + 4 ) : dv.getUint16( tab.loca.o + 2 * g + 2 ) * 2;
			return b > a ? { o: tab.glyf.o + a, l: b - a } : null;
		};
		const zwischen = new Map();
		/* Rohpunkte einer Glyphe: Konturen aus { x, y, an } (an = auf der Kurve) */
		const rohKonturen = ( g, tiefe = 0 ) => {
			if ( zwischen.has( g ) ) {
				return zwischen.get( g );
			}
			const ort = umrisse ? glyphOrt( g ) : null;
			let erg = [];
			if ( ort && tiefe < 16 ) {
				const nk = dv.getInt16( ort.o );
				erg = nk >= 0 ? einfacheGlyphe( dv, ort.o, nk ) : zusammengesetzt( dv, ort.o + 10, ( h ) => rohKonturen( h, tiefe + 1 ) );
			}
			zwischen.set( g, erg );
			return erg;
		};
		return {
			familie: namen[ 1 ] || '', unterfamilie: namen[ 2 ] || '', typoFamilie: namen[ 16 ] || '', typoUnterfamilie: namen[ 17 ] || '',
			vollname: namen[ 4 ] || '', postscript: namen[ 6 ] || '',
			gewicht, kursiv, einheiten, anzahl, umrisse, cff: !! ( tab[ 'CFF ' ] || tab.CFF2 ),
			glyphe: ( cp ) => cmap( cp ),
			vorschub,
			konturen: ( g ) => rohKonturen( g ).map( kubischAusQuadratisch ).filter( Boolean ),
			rohKonturen,
		};
	}

	/* name-Tabelle: Windows (Unicode, Englisch bevorzugt), sonst Unicode-Plattform, sonst Mac Roman */
	function namenLesen( dv, o ) {
		const n = dv.getUint16( o + 2 ), speicher = o + dv.getUint16( o + 4 );
		const kandidaten = {};
		for ( let i = 0; i < n; i++ ) {
			const r = o + 6 + 12 * i;
			const plattform = dv.getUint16( r ), kodierung = dv.getUint16( r + 2 ), sprache = dv.getUint16( r + 4 );
			const id = dv.getUint16( r + 6 ), laenge = dv.getUint16( r + 8 ), start = speicher + dv.getUint16( r + 10 );
			let rang, text = '';
			if ( plattform === 3 && ( kodierung === 1 || kodierung === 10 || kodierung === 0 ) ) {
				rang = sprache === 0x409 ? 0 : 1;
				for ( let j = 0; j + 1 < laenge; j += 2 ) {
					text += String.fromCharCode( dv.getUint16( start + j ) );
				}
			} else if ( plattform === 0 ) {
				rang = 2;
				for ( let j = 0; j + 1 < laenge; j += 2 ) {
					text += String.fromCharCode( dv.getUint16( start + j ) );
				}
			} else if ( plattform === 1 && kodierung === 0 ) {
				rang = sprache === 0 ? 3 : 4;
				for ( let j = 0; j < laenge; j++ ) {
					text += String.fromCharCode( dv.getUint8( start + j ) );
				}
			} else {
				continue;
			}
			if ( ! kandidaten[ id ] || kandidaten[ id ].rang > rang ) {
				kandidaten[ id ] = { rang, text };
			}
		}
		const erg = {};
		for ( const id of Object.keys( kandidaten ) ) {
			erg[ id ] = kandidaten[ id ].text;
		}
		return erg;
	}

	/* cmap: bestes Untertabellenpaar wählen → Funktion Codepunkt → Glyphe */
	function cmapLesen( dv, o ) {
		const n = dv.getUint16( o + 2 );
		const tabellen = [];
		for ( let i = 0; i < n; i++ ) {
			const r = o + 4 + 8 * i;
			const plattform = dv.getUint16( r ), kodierung = dv.getUint16( r + 2 ), ort = o + dv.getUint32( r + 4 );
			const format = dv.getUint16( ort );
			let rang = 99;
			if ( format === 12 && ( ( plattform === 3 && kodierung === 10 ) || plattform === 0 ) ) {
				rang = 0;
			} else if ( format === 4 && ( ( plattform === 3 && ( kodierung === 1 || kodierung === 0 ) ) || plattform === 0 ) ) {
				rang = plattform === 3 && kodierung === 0 ? 3 : 1;
			} else if ( format === 6 && plattform === 0 ) {
				rang = 4;
			} else if ( format === 0 ) {
				rang = 5;
			}
			tabellen.push( { rang, ort, format, symbol: plattform === 3 && kodierung === 0 } );
		}
		tabellen.sort( ( a, b ) => a.rang - b.rang );
		const t = tabellen.find( ( x ) => x.rang < 99 );
		if ( ! t ) {
			return () => 0;
		}
		const fn = cmapFormat( dv, t.ort, t.format );
		/* Symbolschriften: Zeichen liegen bei U+F000 + Code */
		return t.symbol ? ( cp ) => fn( cp ) || ( cp < 256 ? fn( 0xF000 + cp ) : 0 ) : fn;
	}
	function cmapFormat( dv, o, format ) {
		if ( format === 4 ) {
			const segX2 = dv.getUint16( o + 6 );
			const ende = o + 14, start = ende + segX2 + 2, delta = start + segX2, bereich = delta + segX2;
			const nSeg = segX2 / 2;
			const speicher = new Map();
			return ( cp ) => {
				if ( cp > 0xFFFF ) {
					return 0;
				}
				if ( speicher.has( cp ) ) {
					return speicher.get( cp );
				}
				let lo = 0, hi = nSeg - 1, g = 0;
				while ( lo <= hi ) {
					const m = ( lo + hi ) >> 1;
					const e = dv.getUint16( ende + 2 * m );
					if ( cp > e ) {
						lo = m + 1;
						continue;
					}
					const s = dv.getUint16( start + 2 * m );
					if ( cp < s ) {
						hi = m - 1;
						continue;
					}
					const d = dv.getInt16( delta + 2 * m ), ro = dv.getUint16( bereich + 2 * m );
					if ( ro === 0 ) {
						g = ( cp + d ) & 0xFFFF;
					} else {
						const adr = bereich + 2 * m + ro + 2 * ( cp - s );
						const roh = adr + 1 < dv.byteLength ? dv.getUint16( adr ) : 0;
						g = roh ? ( roh + d ) & 0xFFFF : 0;
					}
					break;
				}
				speicher.set( cp, g );
				return g;
			};
		}
		if ( format === 12 ) {
			const n = dv.getUint32( o + 12 );
			return ( cp ) => {
				let lo = 0, hi = n - 1;
				while ( lo <= hi ) {
					const m = ( lo + hi ) >> 1, r = o + 16 + 12 * m;
					const s = dv.getUint32( r ), e = dv.getUint32( r + 4 );
					if ( cp < s ) {
						hi = m - 1;
					} else if ( cp > e ) {
						lo = m + 1;
					} else {
						return dv.getUint32( r + 8 ) + ( cp - s );
					}
				}
				return 0;
			};
		}
		if ( format === 6 ) {
			const erstes = dv.getUint16( o + 6 ), n = dv.getUint16( o + 8 );
			return ( cp ) => ( cp >= erstes && cp < erstes + n ? dv.getUint16( o + 10 + 2 * ( cp - erstes ) ) : 0 );
		}
		if ( format === 0 ) {
			return ( cp ) => ( cp < 256 ? dv.getUint8( o + 6 + cp ) : 0 );
		}
		return () => 0;
	}

	/* Einfache Glyphe → Konturen aus Rohpunkten */
	function einfacheGlyphe( dv, o, nk ) {
		const enden = [];
		for ( let i = 0; i < nk; i++ ) {
			enden.push( dv.getUint16( o + 10 + 2 * i ) );
		}
		const nPunkte = nk ? enden[ nk - 1 ] + 1 : 0;
		let p = o + 10 + 2 * nk;
		p += 2 + dv.getUint16( p ); /* Anweisungen überspringen */
		const flags = new Uint8Array( nPunkte );
		for ( let i = 0; i < nPunkte; ) {
			const f = dv.getUint8( p++ );
			flags[ i++ ] = f;
			if ( f & 8 ) {
				let w = dv.getUint8( p++ );
				while ( w-- > 0 && i < nPunkte ) {
					flags[ i++ ] = f;
				}
			}
		}
		const xs = new Int32Array( nPunkte ), ys = new Int32Array( nPunkte );
		let x = 0;
		for ( let i = 0; i < nPunkte; i++ ) {
			const f = flags[ i ];
			if ( f & 2 ) {
				const d = dv.getUint8( p++ );
				x += f & 16 ? d : -d;
			} else if ( ! ( f & 16 ) ) {
				x += dv.getInt16( p );
				p += 2;
			}
			xs[ i ] = x;
		}
		let y = 0;
		for ( let i = 0; i < nPunkte; i++ ) {
			const f = flags[ i ];
			if ( f & 4 ) {
				const d = dv.getUint8( p++ );
				y += f & 32 ? d : -d;
			} else if ( ! ( f & 32 ) ) {
				y += dv.getInt16( p );
				p += 2;
			}
			ys[ i ] = y;
		}
		const konturen = [];
		let a = 0;
		for ( const e of enden ) {
			const k = [];
			for ( let i = a; i <= e; i++ ) {
				k.push( { x: xs[ i ], y: ys[ i ], an: !! ( flags[ i ] & 1 ) } );
			}
			konturen.push( k );
			a = e + 1;
		}
		return konturen;
	}

	/* Zusammengesetzte Glyphe: Bestandteile transformiert einsetzen */
	function zusammengesetzt( dv, p, holen ) {
		const erg = [];
		const f2 = ( o ) => dv.getInt16( o ) / 16384;
		for ( let schutz = 0; schutz < 256; schutz++ ) {
			const flags = dv.getUint16( p ), g = dv.getUint16( p + 2 );
			p += 4;
			let a1, a2;
			if ( flags & 1 ) {
				a1 = flags & 2 ? dv.getInt16( p ) : dv.getUint16( p );
				a2 = flags & 2 ? dv.getInt16( p + 2 ) : dv.getUint16( p + 2 );
				p += 4;
			} else {
				a1 = flags & 2 ? dv.getInt8( p ) : dv.getUint8( p );
				a2 = flags & 2 ? dv.getInt8( p + 1 ) : dv.getUint8( p + 1 );
				p += 2;
			}
			let a = 1, b = 0, c = 0, d = 1;
			if ( flags & 8 ) {
				a = d = f2( p );
				p += 2;
			} else if ( flags & 0x40 ) {
				a = f2( p );
				d = f2( p + 2 );
				p += 4;
			} else if ( flags & 0x80 ) {
				a = f2( p );
				b = f2( p + 2 );
				c = f2( p + 4 );
				d = f2( p + 6 );
				p += 8;
			}
			const teil = holen( g );
			const tx = ( q ) => a * q.x + c * q.y, ty = ( q ) => b * q.x + d * q.y;
			let dx = 0, dy = 0;
			if ( flags & 2 ) {
				dx = a1;
				dy = a2;
				if ( flags & 0x800 && ! ( flags & 0x1000 ) ) {
					dx = a * a1 + c * a2;
					dy = b * a1 + d * a2;
				}
			} else {
				/* Punktbindung: Punkt a1 der bisherigen Glyphe deckt sich mit Punkt a2 des Bestandteils */
				const bisher = [].concat( ...erg ), eigene = [].concat( ...teil );
				const p1 = bisher[ a1 ], p2 = eigene[ a2 ];
				if ( p1 && p2 ) {
					dx = p1.x - tx( p2 );
					dy = p1.y - ty( p2 );
				}
			}
			for ( const k of teil ) {
				erg.push( k.map( ( q ) => ( { x: tx( q ) + dx, y: ty( q ) + dy, an: q.an } ) ) );
			}
			if ( ! ( flags & 0x20 ) ) {
				break;
			}
		}
		return erg;
	}

	/* TrueType-Kontur (quadratisch, mit gedachten Mittelpunkten) → kubische Segmente, exakt */
	function kubischAusQuadratisch( k ) {
		const n = k.length;
		if ( n < 2 ) {
			return null;
		}
		/* Startpunkt auf der Kurve suchen, sonst Mittelpunkt der ersten beiden Kontrollpunkte */
		let s = k.findIndex( ( q ) => q.an );
		let punkte;
		if ( s < 0 ) {
			const m = { x: ( k[ 0 ].x + k[ 1 ].x ) / 2, y: ( k[ 0 ].y + k[ 1 ].y ) / 2, an: true };
			punkte = [ m ].concat( k.slice( 1 ), [ k[ 0 ] ] );
		} else {
			punkte = k.slice( s ).concat( k.slice( 0, s ) );
		}
		const start = [ punkte[ 0 ].x, punkte[ 0 ].y ];
		const segmente = [];
		let p0 = start, kontrolle = null;
		const quad = ( c, p1 ) => {
			segmente.push( [ p0[ 0 ] + 2 / 3 * ( c[ 0 ] - p0[ 0 ] ), p0[ 1 ] + 2 / 3 * ( c[ 1 ] - p0[ 1 ] ),
				p1[ 0 ] + 2 / 3 * ( c[ 0 ] - p1[ 0 ] ), p1[ 1 ] + 2 / 3 * ( c[ 1 ] - p1[ 1 ] ), p1[ 0 ], p1[ 1 ] ] );
			p0 = p1;
		};
		const linie = ( p1 ) => {
			if ( p1[ 0 ] !== p0[ 0 ] || p1[ 1 ] !== p0[ 1 ] ) {
				segmente.push( [ p0[ 0 ], p0[ 1 ], p1[ 0 ], p1[ 1 ], p1[ 0 ], p1[ 1 ] ] );
			}
			p0 = p1;
		};
		const liste = punkte.slice( 1 ).concat( [ punkte[ 0 ] ] );
		for ( const q of liste ) {
			const pt = [ q.x, q.y ];
			if ( q.an ) {
				if ( kontrolle ) {
					quad( kontrolle, pt );
					kontrolle = null;
				} else {
					linie( pt );
				}
			} else if ( kontrolle ) {
				const mitte = [ ( kontrolle[ 0 ] + pt[ 0 ] ) / 2, ( kontrolle[ 1 ] + pt[ 1 ] ) / 2 ];
				quad( kontrolle, mitte );
				kontrolle = pt;
			} else {
				kontrolle = pt;
			}
		}
		if ( kontrolle ) {
			quad( kontrolle, start );
		}
		return segmente.length ? { start, segmente } : null;
	}

	/* ================================================================== */
	/* Umrissverfolgung (Rückfall: Text gerastert → Formen)               */
	/* ================================================================== */
	/**
	 * Iso-Linien eines Rasters (Werte 0…1 je Bildpunkt, Zeilen von oben) zur Schwelle; Rand gilt als außen.
	 * Innen liegt rechts der Laufrichtung (Bildschirmkoordinaten), Löcher laufen gegensinnig.
	 * @returns {number[][][]} Konturen als Punktlisten [ [ x, y ], … ]
	 */
	function konturenVerfolgen( werte, breite, hoehe, schwelle = 0.5 ) {
		const W = breite + 2, H = hoehe + 2; /* Gitter mit Rand aus Nullen; Gitterpunkt (i, j) = Bildpunkt (i − 1, j − 1) */
		const wert = ( i, j ) => ( i <= 0 || j <= 0 || i >= W - 1 || j >= H - 1 ? 0 : werte[ ( j - 1 ) * breite + ( i - 1 ) ] );
		/* Kanten: waagrecht (i, j)–(i + 1, j): 2·(j·W + i); senkrecht (i, j)–(i, j + 1): 2·(j·W + i) + 1 */
		const naechste = new Map(), ort = new Map();
		const kantePunkt = ( schl, i1, j1, i2, j2 ) => {
			if ( ! ort.has( schl ) ) {
				const a = wert( i1, j1 ), b = wert( i2, j2 );
				const t = b === a ? 0.5 : ( schwelle - a ) / ( b - a );
				ort.set( schl, [ i1 + ( i2 - i1 ) * t - 0.5, j1 + ( j2 - j1 ) * t - 0.5 ] );
			}
		};
		for ( let j = 0; j < H - 1; j++ ) {
			for ( let i = 0; i < W - 1; i++ ) {
				const tl = wert( i, j ) >= schwelle, tr = wert( i + 1, j ) >= schwelle, br = wert( i + 1, j + 1 ) >= schwelle, bl = wert( i, j + 1 ) >= schwelle;
				if ( tl === tr && tr === br && br === bl ) {
					continue;
				}
				/* Kanten im Uhrzeigersinn: oben, rechts, unten, links */
				const kanten = [
					{ s: 2 * ( j * W + i ), a: tl, b: tr, p: [ i, j, i + 1, j ] },
					{ s: 2 * ( j * W + i + 1 ) + 1, a: tr, b: br, p: [ i + 1, j, i + 1, j + 1 ] },
					{ s: 2 * ( ( j + 1 ) * W + i ), a: br, b: bl, p: [ i + 1, j + 1, i, j + 1 ] },
					{ s: 2 * ( j * W + i ) + 1, a: bl, b: tl, p: [ i, j + 1, i, j ] },
				];
				const rein = [], raus = [];
				for ( const k of kanten ) {
					if ( k.a !== k.b ) {
						kantePunkt( k.s, k.p[ 0 ], k.p[ 1 ], k.p[ 2 ], k.p[ 3 ] );
						( k.a ? raus : rein ).push( k.s );
					}
				}
				if ( rein.length === 1 ) {
					naechste.set( rein[ 0 ], raus[ 0 ] );
				} else if ( rein.length === 2 ) {
					/* Sattel: Mittelwert entscheidet, ob die Innenecken verbunden sind */
					const mitte = ( wert( i, j ) + wert( i + 1, j ) + wert( i + 1, j + 1 ) + wert( i, j + 1 ) ) / 4 >= schwelle;
					/* rein: [rechts, links] bzw. [oben, unten] je nach Fall; Paarung über Nachbarschaft im Umlauf */
					const idx = ( s ) => kanten.findIndex( ( k ) => k.s === s );
					for ( const r of rein ) {
						const ir = idx( r );
						/* verbunden: Ausgang ist die vorige Kante im Umlauf (Außenecke abschneiden), sonst die nächste */
						const kand = raus.map( ( x ) => ( { x, d: ( idx( x ) - ir + 4 ) % 4 } ) );
						const wahl = mitte ? kand.find( ( q ) => q.d === 3 ) : kand.find( ( q ) => q.d === 1 );
						naechste.set( r, ( wahl || kand[ 0 ] ).x );
					}
				}
			}
		}
		const konturen = [];
		const besucht = new Set();
		for ( const s of naechste.keys() ) {
			if ( besucht.has( s ) ) {
				continue;
			}
			const k = [];
			let c = s;
			while ( c != null && ! besucht.has( c ) ) {
				besucht.add( c );
				k.push( ort.get( c ) );
				c = naechste.get( c );
			}
			if ( k.length >= 3 ) {
				konturen.push( k );
			}
		}
		return konturen;
	}

	/* Douglas-Peucker für offene Punktfolgen (Index-Auswahl) */
	function dp( pkt, a, b, tol, behalten ) {
		let max = 0, idx = -1;
		const [ ax, ay ] = pkt[ a ], [ bx, by ] = pkt[ b ];
		const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
		for ( let i = a + 1; i < b; i++ ) {
			const [ px, py ] = pkt[ i ];
			let d;
			if ( l2 < 1e-12 ) {
				d = Math.hypot( px - ax, py - ay );
			} else {
				const t = Math.max( 0, Math.min( 1, ( ( px - ax ) * dx + ( py - ay ) * dy ) / l2 ) );
				d = Math.hypot( px - ax - t * dx, py - ay - t * dy );
			}
			if ( d > max ) {
				max = d;
				idx = i;
			}
		}
		if ( max > tol && idx > 0 ) {
			dp( pkt, a, idx, tol, behalten );
			behalten.push( idx );
			dp( pkt, idx, b, tol, behalten );
		}
	}
	/**
	 * Geschlossene Punktfolge → glatte kubische Kontur { start, segmente }.
	 * Ecken (Richtungswechsel > eckWinkel Grad) bleiben spitz, sonst Tangente aus den Nachbarpunkten.
	 */
	function glaetten( punkte, toleranz = 0.35, eckWinkel = 40 ) {
		const n = punkte.length;
		if ( n < 3 ) {
			return null;
		}
		/* Ankerpunkte: Punkt 0 und der am weitesten entfernte */
		let fern = 0, dmax = -1;
		for ( let i = 1; i < n; i++ ) {
			const d = Math.hypot( punkte[ i ][ 0 ] - punkte[ 0 ][ 0 ], punkte[ i ][ 1 ] - punkte[ 0 ][ 1 ] );
			if ( d > dmax ) {
				dmax = d;
				fern = i;
			}
		}
		const ring = punkte.concat( [ punkte[ 0 ] ] );
		const behalten = [ 0 ];
		dp( ring, 0, fern, toleranz, behalten );
		behalten.push( fern );
		dp( ring, fern, n, toleranz, behalten );
		const p = behalten.map( ( i ) => punkte[ i % n ] );
		const m = p.length;
		if ( m < 3 ) {
			return null;
		}
		const grenze = Math.cos( eckWinkel * Math.PI / 180 );
		const tang = p.map( ( q, i ) => {
			const v = p[ ( i - 1 + m ) % m ], w = p[ ( i + 1 ) % m ];
			const e1 = [ q[ 0 ] - v[ 0 ], q[ 1 ] - v[ 1 ] ], e2 = [ w[ 0 ] - q[ 0 ], w[ 1 ] - q[ 1 ] ];
			const l1 = Math.hypot( e1[ 0 ], e1[ 1 ] ) || 1, l2 = Math.hypot( e2[ 0 ], e2[ 1 ] ) || 1;
			const cos = ( e1[ 0 ] * e2[ 0 ] + e1[ 1 ] * e2[ 1 ] ) / ( l1 * l2 );
			if ( cos < grenze ) {
				return null; /* Ecke */
			}
			const t = [ w[ 0 ] - v[ 0 ], w[ 1 ] - v[ 1 ] ];
			const lt = Math.hypot( t[ 0 ], t[ 1 ] ) || 1;
			return [ t[ 0 ] / lt, t[ 1 ] / lt ];
		} );
		const segmente = [];
		for ( let i = 0; i < m; i++ ) {
			const a = p[ i ], b = p[ ( i + 1 ) % m ];
			const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 3;
			const ta = tang[ i ], tb = tang[ ( i + 1 ) % m ];
			const c1 = ta ? [ a[ 0 ] + ta[ 0 ] * l, a[ 1 ] + ta[ 1 ] * l ] : a;
			const c2 = tb ? [ b[ 0 ] - tb[ 0 ] * l, b[ 1 ] - tb[ 1 ] * l ] : b;
			segmente.push( [ c1[ 0 ], c1[ 1 ], c2[ 0 ], c2[ 1 ], b[ 0 ], b[ 1 ] ] );
		}
		return { start: p[ 0 ].slice(), segmente };
	}

	/* ================================================================== */
	/* Schriftwahl                                                         */
	/* ================================================================== */
	const GENERISCH = new Set( [ 'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji', 'fangsong' ] );
	/* font-family-Text → Namensliste (ohne Anführungszeichen, klein) */
	function familienListe( text ) {
		const erg = [];
		const re = /\s*(?:"([^"]*)"|'([^']*)'|([^,]+))\s*(?:,|$)/g;
		let m;
		while ( ( m = re.exec( String( text || '' ) ) ) && m[ 0 ] ) {
			const n = ( m[ 1 ] || m[ 2 ] || m[ 3 ] || '' ).trim().replace( /\s+/g, ' ' ).toLowerCase();
			if ( n ) {
				erg.push( n );
			}
		}
		return erg;
	}
	const gleichName = ( a, b ) => String( a || '' ).trim().toLowerCase() === b;
	/**
	 * Besten Schnitt für Familie, Gewicht und Stil wählen (CSS-Schriftabgleich vereinfacht).
	 * @returns {{ schnitt, familie, ersatzFett, ersatzKursiv } | null}
	 */
	function schnittWaehlen( schnitte, fontFamily, gewicht, stil ) {
		const w = parseInt( gewicht, 10 ) || ( gewicht === 'bold' ? 700 : 400 );
		const kursiv = /italic|oblique/.test( String( stil || '' ) );
		for ( const fam of familienListe( fontFamily ) ) {
			if ( GENERISCH.has( fam ) ) {
				return null; /* welche Schrift der Browser hier nimmt, ist nicht bekannt */
			}
			const passend = schnitte.filter( ( s ) => s.umrisse && ( gleichName( s.typoFamilie, fam ) || gleichName( s.familie, fam ) || gleichName( s.vollname, fam ) ) );
			if ( ! passend.length ) {
				continue;
			}
			const stilPassend = passend.filter( ( s ) => s.kursiv === kursiv );
			const kreis = stilPassend.length ? stilPassend : passend;
			/* CSS-Regel: bei ≤ 500 erst leichter, bei > 500 erst schwerer */
			const kosten = ( s ) => {
				const d = s.gewicht - w;
				if ( d === 0 ) {
					return 0;
				}
				if ( w <= 500 ) {
					return d < 0 ? -d : 1000 + d;
				}
				return d > 0 ? d : 1000 - d;
			};
			const s = kreis.slice().sort( ( a, b ) => kosten( a ) - kosten( b ) )[ 0 ];
			return { schnitt: s, familie: fam, ersatzFett: w >= 600 && s.gewicht < 600, ersatzKursiv: kursiv && ! s.kursiv };
		}
		return null;
	}

	ziel.schrift = { lesen, familienListe, schnittWaehlen, konturenVerfolgen, glaetten, kubischAusQuadratisch };
} )();
