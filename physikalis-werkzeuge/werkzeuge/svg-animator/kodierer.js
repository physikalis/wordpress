/**
 * Physikalis – SVG-Animator: Kodierer
 *
 * Erzeugt im Browser die Exportdateien des SVG-Animators ohne Fremdbibliotheken:
 * GIF89a-Animation (eigene Palette je Bild, LZW), animiertes PNG (APNG),
 * animiertes WebP (aus Einzelbildern des Browsers), ZIP ohne Kompression (für
 * die PNG-Folge), MP4-Container für H.264 aus der WebCodecs-API und als
 * Rückfall WebM über MediaRecorder.
 *
 * Teil von Physikalis – Werkzeuge, GPL-3.0-or-later
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (C) 2026 Physikalis (physikalis.de)
 */
( function () {
	'use strict';

	const ziel = ( globalThis.PhysikalisSVGA = globalThis.PhysikalisSVGA || {} );

	/* ================= Hilfen: wachsender Bytepuffer ================= */

	class Puffer {
		constructor( anfang ) {
			this.b = new Uint8Array( anfang || 1024 );
			this.dv = new DataView( this.b.buffer );
			this.p = 0;
		}

		platz( n ) {
			if ( this.p + n <= this.b.length ) {
				return;
			}
			let m = this.b.length * 2;
			while ( m < this.p + n ) {
				m *= 2;
			}
			const neu = new Uint8Array( m );
			neu.set( this.b.subarray( 0, this.p ) );
			this.b = neu;
			this.dv = new DataView( neu.buffer );
		}

		u8( v ) {
			this.platz( 1 );
			this.b[ this.p++ ] = v & 0xff;
		}

		/* Little Endian (GIF, ZIP, WebP) */
		u16le( v ) {
			this.platz( 2 );
			this.dv.setUint16( this.p, v & 0xffff, true );
			this.p += 2;
		}

		u24le( v ) {
			this.u8( v );
			this.u8( v >>> 8 );
			this.u8( v >>> 16 );
		}

		u32le( v ) {
			this.platz( 4 );
			this.dv.setUint32( this.p, v >>> 0, true );
			this.p += 4;
		}

		/* Big Endian (MP4, PNG) */
		u16( v ) {
			this.platz( 2 );
			this.dv.setUint16( this.p, v & 0xffff );
			this.p += 2;
		}

		i16( v ) {
			this.platz( 2 );
			this.dv.setInt16( this.p, v );
			this.p += 2;
		}

		u24( v ) {
			this.u8( v >>> 16 );
			this.u8( v >>> 8 );
			this.u8( v );
		}

		u32( v ) {
			this.platz( 4 );
			this.dv.setUint32( this.p, v >>> 0 );
			this.p += 4;
		}

		i32( v ) {
			this.platz( 4 );
			this.dv.setInt32( this.p, v | 0 );
			this.p += 4;
		}

		u64( v ) {
			this.u32( Math.floor( v / 4294967296 ) );
			this.u32( v % 4294967296 );
		}

		bytes( a ) {
			this.platz( a.length );
			this.b.set( a, this.p );
			this.p += a.length;
		}

		text( s ) {
			for ( let i = 0; i < s.length; i++ ) {
				this.u8( s.charCodeAt( i ) );
			}
		}

		nullen( n ) {
			this.platz( n );
			this.b.fill( 0, this.p, this.p + n );
			this.p += n;
		}

		/* MP4-Box: Größenfeld wird nachträglich eingetragen */
		box( typ, inhalt ) {
			const start = this.p;
			this.u32( 0 );
			this.text( typ );
			inhalt();
			this.dv.setUint32( start, this.p - start );
		}

		vollBox( typ, version, flags, inhalt ) {
			this.box( typ, () => {
				this.u8( version );
				this.u24( flags );
				inhalt();
			} );
		}

		ergebnis() {
			return this.b.slice( 0, this.p );
		}
	}

	function verbinden( teile ) {
		let n = 0;
		for ( const t of teile ) {
			n += t.length;
		}
		const aus = new Uint8Array( n );
		let p = 0;
		for ( const t of teile ) {
			aus.set( t, p );
			p += t.length;
		}
		return aus;
	}

	function alsBytes( daten ) {
		if ( daten instanceof Uint8Array ) {
			return daten;
		}
		if ( typeof daten === 'string' ) {
			return new TextEncoder().encode( daten );
		}
		if ( daten instanceof ArrayBuffer ) {
			return new Uint8Array( daten );
		}
		if ( ArrayBuffer.isView( daten ) ) {
			return new Uint8Array( daten.buffer, daten.byteOffset, daten.byteLength );
		}
		throw new TypeError( 'Daten müssen Uint8Array, ArrayBuffer oder String sein.' );
	}

	function gleicheBytes( a, b ) {
		if ( a.length !== b.length ) {
			return false;
		}
		for ( let i = 0; i < a.length; i++ ) {
			if ( a[ i ] !== b[ i ] ) {
				return false;
			}
		}
		return true;
	}

	function abbruchFehler() {
		const f = new Error( 'Abgebrochen' );
		f.name = 'AbortError';
		return f;
	}

	/* Verteilt gerundete Dauern so, dass die Summe der Gesamtdauer entspricht */
	class Rundung {
		constructor( einheitMs, minimum, maximum ) {
			this.einheit = einheitMs;
			this.minimum = minimum;
			this.maximum = maximum;
			this.gesamtMs = 0;
			this.geschrieben = 0;
		}

		naechste( ms ) {
			this.gesamtMs += ms;
			let wert = Math.round( this.gesamtMs / this.einheit ) - this.geschrieben;
			wert = Math.max( this.minimum, Math.min( this.maximum, wert ) );
			this.geschrieben += wert;
			return wert;
		}
	}

	/* ================= CRC-32 (ZIP, PNG) ================= */

	const CRC_TABELLE = ( () => {
		const t = new Uint32Array( 256 );
		for ( let n = 0; n < 256; n++ ) {
			let c = n;
			for ( let k = 0; k < 8; k++ ) {
				c = c & 1 ? 0xedb88320 ^ ( c >>> 1 ) : c >>> 1;
			}
			t[ n ] = c >>> 0;
		}
		return t;
	} )();

	function crc32( daten, start ) {
		let c = start === undefined ? 0xffffffff : start;
		for ( let i = 0; i < daten.length; i++ ) {
			c = CRC_TABELLE[ ( c ^ daten[ i ] ) & 0xff ] ^ ( c >>> 8 );
		}
		return start === undefined ? ( c ^ 0xffffffff ) >>> 0 : c >>> 0;
	}

	ziel.crc32 = crc32;

	/* ================= GIF: LZW-Kompression ================= */

	/*
	 * Kodiert Farbindizes nach GIF-Spezifikation (variable Codelänge bis 12 Bit,
	 * Clear-Code bei voller Tabelle). Die Tabelle ist direkt adressiert
	 * (Schlüssel = Präfix·256 + Zeichen < 2^20); ein Stempel je Eintrag spart das
	 * Leeren beim Clear-Code.
	 */
	class LzwKodierer {
		constructor() {
			this.stempel = new Uint32Array( 1 << 20 );
			this.codes = new Uint16Array( 1 << 20 );
			this.generation = 0;
			this.roh = new Puffer( 1 << 16 );
		}

		neueGeneration() {
			this.generation++;
			if ( this.generation >= 0xffffffff ) {
				this.stempel.fill( 0 );
				this.generation = 1;
			}
		}

		/* Liefert Mindestcodegröße, Sub-Blöcke à höchstens 255 Byte und Blockende */
		kodieren( indizes, minCode ) {
			const roh = this.roh;
			roh.p = 0;
			const clear = 1 << minCode;
			const ende = clear + 1;
			let groesse = minCode + 1;
			let naechster = ende + 1;
			let akku = 0;
			let bits = 0;
			const stempel = this.stempel;
			const codes = this.codes;

			const schreiben = ( code ) => {
				akku |= code << bits;
				bits += groesse;
				while ( bits >= 8 ) {
					roh.u8( akku & 0xff );
					akku >>>= 8;
					bits -= 8;
				}
			};

			this.neueGeneration();
			let gen = this.generation;
			schreiben( clear );

			const n = indizes.length;
			if ( n > 0 ) {
				let praefix = indizes[ 0 ];
				for ( let i = 1; i < n; i++ ) {
					const c = indizes[ i ];
					const schluessel = ( praefix << 8 ) | c;
					if ( stempel[ schluessel ] === gen ) {
						praefix = codes[ schluessel ];
						continue;
					}
					schreiben( praefix );
					if ( naechster === 4096 ) {
						schreiben( clear );
						naechster = ende + 1;
						groesse = minCode + 1;
						this.neueGeneration();
						gen = this.generation;
					} else {
						if ( naechster >= ( 1 << groesse ) ) {
							groesse++;
						}
						stempel[ schluessel ] = gen;
						codes[ schluessel ] = naechster++;
					}
					praefix = c;
				}
				schreiben( praefix );
				/* Der Dekodierer legt nach dem letzten Code noch einen Eintrag an und
				   kann dabei die Codelänge erhöhen; das Endezeichen muss das abbilden. */
				if ( naechster < 4096 && naechster >= ( 1 << groesse ) ) {
					groesse++;
				}
			}
			schreiben( ende );
			if ( bits > 0 ) {
				roh.u8( akku & 0xff );
			}

			const laenge = roh.p;
			const bloecke = Math.ceil( laenge / 255 );
			const aus = new Uint8Array( 1 + laenge + bloecke + 1 );
			aus[ 0 ] = minCode;
			let p = 1;
			for ( let q = 0; q < laenge; q += 255 ) {
				const k = Math.min( 255, laenge - q );
				aus[ p++ ] = k;
				aus.set( roh.b.subarray( q, q + k ), p );
				p += k;
			}
			aus[ p ] = 0;
			return aus;
		}
	}

	/* ================= GIF-Kodierer ================= */

	const BINS = 1 << 18; // 6 Bit je Farbkanal

	function binSchluessel( r, g, b ) {
		return ( ( r >> 2 ) << 12 ) | ( ( g >> 2 ) << 6 ) | ( b >> 2 );
	}

	/* Rechteck [x0, y0, x1, y1] der Pixel, die sich zwischen a und b unterscheiden, oder null */
	function aenderungsBereich( a, b, w, h ) {
		let gleich;
		if ( a.byteOffset % 4 === 0 && b.byteOffset % 4 === 0 ) {
			const a32 = new Uint32Array( a.buffer, a.byteOffset, w * h );
			const b32 = new Uint32Array( b.buffer, b.byteOffset, w * h );
			gleich = ( i ) => a32[ i ] === b32[ i ];
		} else {
			gleich = ( i ) => {
				const p = i * 4;
				return a[ p ] === b[ p ] && a[ p + 1 ] === b[ p + 1 ] &&
					a[ p + 2 ] === b[ p + 2 ] && a[ p + 3 ] === b[ p + 3 ];
			};
		}
		const zeileGleich = ( y ) => {
			for ( let x = 0, i = y * w; x < w; x++, i++ ) {
				if ( ! gleich( i ) ) {
					return false;
				}
			}
			return true;
		};
		let y0 = 0;
		while ( y0 < h && zeileGleich( y0 ) ) {
			y0++;
		}
		if ( y0 === h ) {
			return null;
		}
		let y1 = h - 1;
		while ( y1 > y0 && zeileGleich( y1 ) ) {
			y1--;
		}
		let x0 = w;
		let x1 = -1;
		for ( let y = y0; y <= y1; y++ ) {
			const zeile = y * w;
			for ( let x = 0; x < x0; x++ ) {
				if ( ! gleich( zeile + x ) ) {
					x0 = x;
					break;
				}
			}
			for ( let x = w - 1; x > x1; x-- ) {
				if ( ! gleich( zeile + x ) ) {
					x1 = x;
					break;
				}
			}
		}
		return [ x0, y0, x1, y1 ];
	}

	/* Schneidet ein Rechteck aus RGBA-Daten aus */
	function ausschneiden( daten, w, x0, y0, bw, bh ) {
		const aus = new Uint8Array( bw * bh * 4 );
		for ( let y = 0; y < bh; y++ ) {
			const q = ( ( y0 + y ) * w + x0 ) * 4;
			aus.set( daten.subarray( q, q + bw * 4 ), y * bw * 4 );
		}
		return aus;
	}

	class GifKodierer {
		constructor( breite, hoehe, optionen ) {
			const o = optionen || {};
			this.breite = Math.max( 1, Math.round( breite ) );
			this.hoehe = Math.max( 1, Math.round( hoehe ) );
			if ( this.breite > 65535 || this.hoehe > 65535 ) {
				throw new RangeError( 'GIF: höchstens 65535 Pixel je Seite.' );
			}
			this.schleife = o.schleife === undefined ? 0 : o.schleife;
			this.transparent = !! o.transparent;
			this.dithering = !! o.dithering;

			this.teile = [];
			this.vorigesBild = null;
			this.anstehend = null;
			this.rundung = new Rundung( 10, 2, 65535 );
			this.anzahlBilder = 0;
			this.fertigGestellt = false;

			this.lzw = new LzwKodierer();
			this.histo = new Uint32Array( BINS );
			this.summeR = new Uint32Array( BINS );
			this.summeG = new Uint32Array( BINS );
			this.summeB = new Uint32Array( BINS );
			this.benutzt = new Uint32Array( BINS );
			this.cache = new Int16Array( BINS ).fill( -1 );
			this.cacheListe = new Uint32Array( BINS );

			this.kopfSchreiben();
		}

		kopfSchreiben() {
			const k = new Puffer( 64 );
			k.text( 'GIF89a' );
			k.u16le( this.breite );
			k.u16le( this.hoehe );
			/* kleine globale Farbtabelle (2 Farben) für ältere Anzeigeprogramme */
			k.u8( 0x80 );
			k.u8( 0 );
			k.u8( 0 );
			k.bytes( [ 0, 0, 0, 255, 255, 255 ] );
			if ( this.schleife >= 0 ) {
				k.u8( 0x21 );
				k.u8( 0xff );
				k.u8( 11 );
				k.text( 'NETSCAPE2.0' );
				k.u8( 3 );
				k.u8( 1 );
				k.u16le( Math.min( 65535, Math.round( this.schleife ) ) );
				k.u8( 0 );
			}
			this.teile.push( k.ergebnis() );
		}

		/* Fügt ein Einzelbild an (rgba: breite·hoehe·4 Byte, z. B. ImageData.data) */
		bild( rgba, verzoegerungMs ) {
			if ( this.fertigGestellt ) {
				throw new Error( 'GIF ist bereits fertiggestellt.' );
			}
			const w = this.breite;
			const h = this.hoehe;
			const daten = alsBytes( rgba );
			if ( daten.length !== w * h * 4 ) {
				throw new RangeError( 'GIF: Bilddaten passen nicht zur Größe ' + w + '×' + h + '.' );
			}
			const ms = Math.max( 0, Number( verzoegerungMs ) || 0 );

			/* Bereich bestimmen, der sich gegenüber dem vorigen Bild geändert hat */
			let x0 = 0;
			let y0 = 0;
			let x1 = w - 1;
			let y1 = h - 1;
			if ( this.vorigesBild ) {
				const box = aenderungsBereich( daten, this.vorigesBild, w, h );
				if ( ! box ) {
					/* identisches Bild: nur die Anzeigedauer des vorigen verlängern */
					this.anstehend.ms += ms;
					return;
				}
				/* bei Transparenz (Entsorgung 2) muss jedes Bild vollständig sein */
				if ( ! this.transparent ) {
					[ x0, y0, x1, y1 ] = box;
				}
			}

			const bw = x1 - x0 + 1;
			const bh = y1 - y0 + 1;
			const pixel = bw === w && bh === h ? daten : ausschneiden( daten, w, x0, y0, bw, bh );

			const q = this.quantisieren( pixel, bw, bh );
			let bitsTabelle = 1;
			while ( ( 1 << bitsTabelle ) < q.gesamt ) {
				bitsTabelle++;
			}
			const minCode = Math.max( 2, bitsTabelle );

			const puf = new Puffer( 32 + 3 * ( 1 << bitsTabelle ) );
			puf.u8( 0x2c );
			puf.u16le( x0 );
			puf.u16le( y0 );
			puf.u16le( bw );
			puf.u16le( bh );
			puf.u8( 0x80 | ( bitsTabelle - 1 ) );
			const tabelle = new Uint8Array( 3 * ( 1 << bitsTabelle ) );
			tabelle.set( q.palette.subarray( 0, Math.min( q.palette.length, tabelle.length ) ) );
			puf.bytes( tabelle );
			const bildDaten = verbinden( [ puf.ergebnis(), this.lzw.kodieren( q.indizes, minCode ) ] );

			this.anstehendSchreiben();
			this.anstehend = {
				daten: bildDaten,
				transIndex: q.transIndex,
				ms: ms,
			};
			if ( ! this.vorigesBild ) {
				this.vorigesBild = new Uint8Array( daten.length );
			}
			this.vorigesBild.set( daten );
			this.anzahlBilder++;
		}

		/*
		 * Palette (bis 256 Farben, bei Transparenz 255 + Transparenzindex) und
		 * Indizes für ein Bild. Zuerst wird geprüft, ob die Farben exakt passen;
		 * sonst Median-Cut auf einem Histogramm mit 6 Bit je Kanal.
		 */
		quantisieren( px, w, h ) {
			const n = w * h;
			const transparent = this.transparent;
			const maxFarben = transparent ? 255 : 256;
			const indizes = new Uint8Array( n );

			/* 1. exakte Palette, wenn höchstens maxFarben verschiedene Farben vorkommen */
			const exakt = new Map();
			let letzte = -1;
			let zuViele = false;
			for ( let i = 0, p = 0; i < n; i++, p += 4 ) {
				if ( transparent && px[ p + 3 ] < 128 ) {
					continue;
				}
				const k = ( px[ p ] << 16 ) | ( px[ p + 1 ] << 8 ) | px[ p + 2 ];
				if ( k === letzte ) {
					continue;
				}
				letzte = k;
				if ( ! exakt.has( k ) ) {
					if ( exakt.size >= maxFarben ) {
						zuViele = true;
						break;
					}
					exakt.set( k, exakt.size );
				}
			}
			if ( ! zuViele ) {
				const anzahl = exakt.size;
				const palette = new Uint8Array( 3 * ( anzahl + 1 ) );
				for ( const [ k, idx ] of exakt ) {
					palette[ idx * 3 ] = k >> 16;
					palette[ idx * 3 + 1 ] = ( k >> 8 ) & 0xff;
					palette[ idx * 3 + 2 ] = k & 0xff;
				}
				const transIndex = transparent ? anzahl : -1;
				letzte = -1;
				let letzterIndex = 0;
				for ( let i = 0, p = 0; i < n; i++, p += 4 ) {
					if ( transparent && px[ p + 3 ] < 128 ) {
						indizes[ i ] = transIndex;
						continue;
					}
					const k = ( px[ p ] << 16 ) | ( px[ p + 1 ] << 8 ) | px[ p + 2 ];
					if ( k !== letzte ) {
						letzte = k;
						letzterIndex = exakt.get( k );
					}
					indizes[ i ] = letzterIndex;
				}
				return {
					palette,
					indizes,
					transIndex,
					gesamt: Math.max( 2, anzahl + ( transparent ? 1 : 0 ) ),
				};
			}

			/* 2. Histogramm (bei sehr großen Bildern auf einer Stichprobe) */
			const histo = this.histo;
			const sr = this.summeR;
			const sg = this.summeG;
			const sb = this.summeB;
			const benutzt = this.benutzt;
			let anzahlBins = 0;
			const schritt = Math.max( 1, Math.ceil( n / 1048576 ) );
			let zufall = 12345;
			for ( let i = 0; i < n; i += schritt ) {
				let j = i;
				if ( schritt > 1 ) {
					zufall = ( zufall * 1103515245 + 12345 ) & 0x7fffffff;
					j = Math.min( n - 1, i + ( zufall % schritt ) );
				}
				const p = j * 4;
				if ( transparent && px[ p + 3 ] < 128 ) {
					continue;
				}
				const r = px[ p ];
				const g = px[ p + 1 ];
				const b = px[ p + 2 ];
				const k = binSchluessel( r, g, b );
				if ( histo[ k ] === 0 ) {
					benutzt[ anzahlBins++ ] = k;
				}
				histo[ k ]++;
				sr[ k ] += r;
				sg[ k ] += g;
				sb[ k ] += b;
			}

			const palette = this.medianCut( anzahlBins, maxFarben );
			const anzahl = palette.length / 3;
			const transIndex = transparent ? anzahl : -1;
			const palMitTrans = new Uint8Array( 3 * ( anzahl + 1 ) );
			palMitTrans.set( palette );

			/* 3. Zuordnung über einen Cache (Bin-Schlüssel → Index) */
			const cache = this.cache;
			const cacheListe = this.cacheListe;
			let cacheAnzahl = 0;
			const pr = new Int32Array( anzahl );
			const pg = new Int32Array( anzahl );
			const pb = new Int32Array( anzahl );
			for ( let i = 0; i < anzahl; i++ ) {
				pr[ i ] = palette[ i * 3 ];
				pg[ i ] = palette[ i * 3 + 1 ];
				pb[ i ] = palette[ i * 3 + 2 ];
			}
			const naechsteFarbe = ( k ) => {
				let r;
				let g;
				let b;
				const c = histo[ k ];
				if ( c > 0 ) {
					r = sr[ k ] / c;
					g = sg[ k ] / c;
					b = sb[ k ] / c;
				} else {
					r = ( ( k >> 12 ) << 2 ) | 2;
					g = ( ( ( k >> 6 ) & 63 ) << 2 ) | 2;
					b = ( ( k & 63 ) << 2 ) | 2;
				}
				let beste = 0;
				let besterAbstand = Infinity;
				for ( let i = 0; i < anzahl; i++ ) {
					const dr = r - pr[ i ];
					const dg = g - pg[ i ];
					const db = b - pb[ i ];
					const d = dr * dr + dg * dg + db * db;
					if ( d < besterAbstand ) {
						besterAbstand = d;
						beste = i;
					}
				}
				cache[ k ] = beste;
				cacheListe[ cacheAnzahl++ ] = k;
				return beste;
			};

			if ( anzahl === 0 ) {
				indizes.fill( transIndex < 0 ? 0 : transIndex );
			} else if ( ! this.dithering ) {
				for ( let i = 0, p = 0; i < n; i++, p += 4 ) {
					if ( transparent && px[ p + 3 ] < 128 ) {
						indizes[ i ] = transIndex;
						continue;
					}
					const k = binSchluessel( px[ p ], px[ p + 1 ], px[ p + 2 ] );
					const c = cache[ k ];
					indizes[ i ] = c >= 0 ? c : naechsteFarbe( k );
				}
			} else {
				/* Floyd-Steinberg: Fehler 7/16 rechts, 3/16 links unten, 5/16 unten, 1/16 rechts unten */
				let fehlerJetzt = new Float32Array( ( w + 2 ) * 3 );
				let fehlerNaechst = new Float32Array( ( w + 2 ) * 3 );
				for ( let y = 0; y < h; y++ ) {
					fehlerNaechst.fill( 0 );
					for ( let x = 0; x < w; x++ ) {
						const i = y * w + x;
						const p = i * 4;
						if ( transparent && px[ p + 3 ] < 128 ) {
							indizes[ i ] = transIndex;
							continue;
						}
						const f = ( x + 1 ) * 3;
						let r = px[ p ] + fehlerJetzt[ f ];
						let g = px[ p + 1 ] + fehlerJetzt[ f + 1 ];
						let b = px[ p + 2 ] + fehlerJetzt[ f + 2 ];
						r = r < 0 ? 0 : r > 255 ? 255 : Math.round( r );
						g = g < 0 ? 0 : g > 255 ? 255 : Math.round( g );
						b = b < 0 ? 0 : b > 255 ? 255 : Math.round( b );
						const k = binSchluessel( r, g, b );
						let c = cache[ k ];
						if ( c < 0 ) {
							c = naechsteFarbe( k );
						}
						indizes[ i ] = c;
						const er = r - pr[ c ];
						const eg = g - pg[ c ];
						const eb = b - pb[ c ];
						fehlerJetzt[ f + 3 ] += er * 7 / 16;
						fehlerJetzt[ f + 4 ] += eg * 7 / 16;
						fehlerJetzt[ f + 5 ] += eb * 7 / 16;
						fehlerNaechst[ f - 3 ] += er * 3 / 16;
						fehlerNaechst[ f - 2 ] += eg * 3 / 16;
						fehlerNaechst[ f - 1 ] += eb * 3 / 16;
						fehlerNaechst[ f ] += er * 5 / 16;
						fehlerNaechst[ f + 1 ] += eg * 5 / 16;
						fehlerNaechst[ f + 2 ] += eb * 5 / 16;
						fehlerNaechst[ f + 3 ] += er / 16;
						fehlerNaechst[ f + 4 ] += eg / 16;
						fehlerNaechst[ f + 5 ] += eb / 16;
					}
					const tausch = fehlerJetzt;
					fehlerJetzt = fehlerNaechst;
					fehlerNaechst = tausch;
				}
			}

			/* Histogramm und Cache für das nächste Bild zurücksetzen */
			for ( let i = 0; i < anzahlBins; i++ ) {
				const k = benutzt[ i ];
				histo[ k ] = 0;
				sr[ k ] = 0;
				sg[ k ] = 0;
				sb[ k ] = 0;
			}
			for ( let i = 0; i < cacheAnzahl; i++ ) {
				cache[ cacheListe[ i ] ] = -1;
			}

			return {
				palette: palMitTrans,
				indizes,
				transIndex,
				gesamt: Math.max( 2, anzahl + ( transparent ? 1 : 0 ) ),
			};
		}

		/* Median-Cut über die belegten Bins; teilt jeweils die Box mit der größten Fehlerquadratsumme */
		medianCut( anzahlBins, maxFarben ) {
			const histo = this.histo;
			const schluessel = this.benutzt.slice( 0, anzahlBins );
			const hilf = new Uint32Array( anzahlBins );
			const kanal = [
				( k ) => k >> 12,
				( k ) => ( k >> 6 ) & 63,
				( k ) => k & 63,
			];

			const analysieren = ( a, b ) => {
				let anzahl = 0;
				const s = [ 0, 0, 0 ];
				const q = [ 0, 0, 0 ];
				for ( let i = a; i < b; i++ ) {
					const k = schluessel[ i ];
					const c = histo[ k ];
					anzahl += c;
					for ( let ach = 0; ach < 3; ach++ ) {
						const v = kanal[ ach ]( k );
						s[ ach ] += c * v;
						q[ ach ] += c * v * v;
					}
				}
				let achse = 0;
				let bester = -1;
				let summe = 0;
				for ( let ach = 0; ach < 3; ach++ ) {
					const sse = q[ ach ] - s[ ach ] * s[ ach ] / ( anzahl || 1 );
					summe += sse;
					if ( sse > bester ) {
						bester = sse;
						achse = ach;
					}
				}
				return { a, b, anzahl, achse, wert: b - a > 1 ? summe : -1 };
			};

			const boxen = [ analysieren( 0, anzahlBins ) ];
			while ( boxen.length < maxFarben ) {
				let wahl = -1;
				let bester = 0;
				for ( let i = 0; i < boxen.length; i++ ) {
					if ( boxen[ i ].wert > bester ) {
						bester = boxen[ i ].wert;
						wahl = i;
					}
				}
				if ( wahl < 0 ) {
					break;
				}
				const box = boxen[ wahl ];
				/* Zählsortierung der Box entlang der gewählten Achse (64 Stufen) */
				const kf = kanal[ box.achse ];
				const zaehler = new Uint32Array( 65 );
				for ( let i = box.a; i < box.b; i++ ) {
					zaehler[ kf( schluessel[ i ] ) + 1 ]++;
				}
				for ( let v = 1; v <= 64; v++ ) {
					zaehler[ v ] += zaehler[ v - 1 ];
				}
				for ( let i = box.a; i < box.b; i++ ) {
					const k = schluessel[ i ];
					hilf[ box.a + zaehler[ kf( k ) ]++ ] = k;
				}
				schluessel.set( hilf.subarray( box.a, box.b ), box.a );
				/* gewichteter Median, beide Hälften nicht leer */
				const haelfte = box.anzahl / 2;
				let summe = 0;
				let m = box.a + 1;
				for ( let i = box.a; i < box.b - 1; i++ ) {
					summe += histo[ schluessel[ i ] ];
					m = i + 1;
					if ( summe >= haelfte ) {
						break;
					}
				}
				boxen[ wahl ] = analysieren( box.a, m );
				boxen.push( analysieren( m, box.b ) );
			}

			const palette = new Uint8Array( boxen.length * 3 );
			let idx = 0;
			for ( const box of boxen ) {
				if ( box.anzahl === 0 ) {
					continue;
				}
				let r = 0;
				let g = 0;
				let b = 0;
				for ( let i = box.a; i < box.b; i++ ) {
					const k = schluessel[ i ];
					r += this.summeR[ k ];
					g += this.summeG[ k ];
					b += this.summeB[ k ];
				}
				palette[ idx * 3 ] = Math.round( r / box.anzahl );
				palette[ idx * 3 + 1 ] = Math.round( g / box.anzahl );
				palette[ idx * 3 + 2 ] = Math.round( b / box.anzahl );
				idx++;
			}
			return palette.slice( 0, idx * 3 );
		}

		/* Schreibt das zurückgehaltene Bild mit seiner endgültigen Verzögerung */
		anstehendSchreiben() {
			const a = this.anstehend;
			if ( ! a ) {
				return;
			}
			/* Rundung auf Hundertstelsekunden mit Fehlerausgleich über alle Bilder */
			const cs = this.rundung.naechste( a.ms );
			const g = new Puffer( 8 );
			g.u8( 0x21 );
			g.u8( 0xf9 );
			g.u8( 4 );
			const entsorgung = this.transparent ? 2 : 1;
			g.u8( ( entsorgung << 2 ) | ( a.transIndex >= 0 ? 1 : 0 ) );
			g.u16le( cs );
			g.u8( a.transIndex >= 0 ? a.transIndex : 0 );
			g.u8( 0 );
			this.teile.push( g.ergebnis(), a.daten );
			this.anstehend = null;
		}

		fertig() {
			if ( ! this.fertigGestellt ) {
				this.anstehendSchreiben();
				this.teile.push( new Uint8Array( [ 0x3b ] ) );
				this.fertigGestellt = true;
				this.ergebnisDaten = verbinden( this.teile );
				this.teile = [];
			}
			return this.ergebnisDaten;
		}
	}

	ziel.GifKodierer = GifKodierer;

	/* ================= ZIP (STORE, ohne Kompression) ================= */

	class ZipSchreiber {
		constructor() {
			this.teile = [];
			this.eintraege = [];
			this.versatz = 0;
			const jetzt = new Date();
			this.dosZeit = ( jetzt.getHours() << 11 ) | ( jetzt.getMinutes() << 5 ) | ( jetzt.getSeconds() >> 1 );
			this.dosDatum = ( ( Math.max( 1980, jetzt.getFullYear() ) - 1980 ) << 9 ) |
				( ( jetzt.getMonth() + 1 ) << 5 ) | jetzt.getDate();
		}

		datei( name, daten ) {
			const bytes = alsBytes( daten );
			const nameBytes = new TextEncoder().encode( String( name ).replace( /\\/g, '/' ) );
			if ( this.eintraege.length >= 65535 ) {
				throw new RangeError( 'ZIP: höchstens 65535 Dateien.' );
			}
			if ( this.versatz + bytes.length + 30 + nameBytes.length > 0xffffffff ) {
				throw new RangeError( 'ZIP: höchstens 4 GiB.' );
			}
			const crc = crc32( bytes );
			const k = new Puffer( 30 + nameBytes.length );
			k.u32le( 0x04034b50 );
			k.u16le( 20 ); // benötigte Version 2.0 (UTF-8-Flag)
			k.u16le( 0x0800 ); // Bit 11: Name in UTF-8
			k.u16le( 0 ); // Methode STORE
			k.u16le( this.dosZeit );
			k.u16le( this.dosDatum );
			k.u32le( crc );
			k.u32le( bytes.length );
			k.u32le( bytes.length );
			k.u16le( nameBytes.length );
			k.u16le( 0 );
			k.bytes( nameBytes );
			const kopf = k.ergebnis();
			this.eintraege.push( { nameBytes, crc, groesse: bytes.length, versatz: this.versatz } );
			this.teile.push( kopf, bytes );
			this.versatz += kopf.length + bytes.length;
		}

		fertig() {
			const v = new Puffer( 64 + this.eintraege.length * 64 );
			for ( const e of this.eintraege ) {
				v.u32le( 0x02014b50 );
				v.u16le( 20 ); // erstellt mit Version 2.0
				v.u16le( 20 );
				v.u16le( 0x0800 );
				v.u16le( 0 );
				v.u16le( this.dosZeit );
				v.u16le( this.dosDatum );
				v.u32le( e.crc );
				v.u32le( e.groesse );
				v.u32le( e.groesse );
				v.u16le( e.nameBytes.length );
				v.u16le( 0 ); // Extrafeld
				v.u16le( 0 ); // Kommentar
				v.u16le( 0 ); // Datenträger
				v.u16le( 0 ); // interne Attribute
				v.u32le( 0 ); // externe Attribute
				v.u32le( e.versatz );
				v.bytes( e.nameBytes );
			}
			const verzeichnisGroesse = v.p;
			v.u32le( 0x06054b50 );
			v.u16le( 0 );
			v.u16le( 0 );
			v.u16le( this.eintraege.length );
			v.u16le( this.eintraege.length );
			v.u32le( verzeichnisGroesse );
			v.u32le( this.versatz );
			v.u16le( 0 );
			return verbinden( this.teile.concat( [ v.ergebnis() ] ) );
		}
	}

	ziel.ZipSchreiber = ZipSchreiber;

	/* ================= APNG (animiertes PNG) ================= */

	/* zlib-Deflate: im Browser über CompressionStream, in Node notfalls über zlib */
	async function deflate( daten ) {
		if ( typeof CompressionStream === 'function' && typeof Blob === 'function' && typeof Response === 'function' ) {
			const strom = new Blob( [ daten ] ).stream().pipeThrough( new CompressionStream( 'deflate' ) );
			return new Uint8Array( await new Response( strom ).arrayBuffer() );
		}
		if ( typeof require === 'function' ) {
			return new Uint8Array( require( 'zlib' ).deflateSync( daten ) );
		}
		throw new Error( 'Dieser Browser kann nicht komprimieren (CompressionStream fehlt).' );
	}

	/* Zeilenfilter je Zeile wählen (None, Sub, Up, Average, Paeth; kleinste Betragssumme) */
	function pngFiltern( px, w, h ) {
		const zeile = w * 4;
		const aus = new Uint8Array( h * ( zeile + 1 ) );
		const kandidat = [ 0, 1, 2, 3, 4 ].map( () => new Uint8Array( zeile ) );
		const [ k0, k1, k2, k3, k4 ] = kandidat;
		const leer = new Uint8Array( zeile );
		const betrag = ( v ) => ( v < 128 ? v : 256 - v );
		for ( let y = 0; y < h; y++ ) {
			const z = px.subarray( y * zeile, ( y + 1 ) * zeile );
			const o = y > 0 ? px.subarray( ( y - 1 ) * zeile, y * zeile ) : leer;
			let s0 = 0;
			let s1 = 0;
			let s2 = 0;
			let s3 = 0;
			let s4 = 0;
			for ( let i = 0; i < zeile; i++ ) {
				const a = i >= 4 ? z[ i - 4 ] : 0;
				const b = o[ i ];
				const c = i >= 4 ? o[ i - 4 ] : 0;
				const x = z[ i ];
				const p = a + b - c;
				const pa = p > a ? p - a : a - p;
				const pb = p > b ? p - b : b - p;
				const pc = p > c ? p - c : c - p;
				const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
				const v0 = x;
				const v1 = ( x - a ) & 0xff;
				const v2 = ( x - b ) & 0xff;
				const v3 = ( x - ( ( a + b ) >> 1 ) ) & 0xff;
				const v4 = ( x - paeth ) & 0xff;
				k0[ i ] = v0;
				k1[ i ] = v1;
				k2[ i ] = v2;
				k3[ i ] = v3;
				k4[ i ] = v4;
				s0 += betrag( v0 );
				s1 += betrag( v1 );
				s2 += betrag( v2 );
				s3 += betrag( v3 );
				s4 += betrag( v4 );
			}
			const summen = [ s0, s1, s2, s3, s4 ];
			let beste = 0;
			for ( let f = 1; f < 5; f++ ) {
				if ( summen[ f ] < summen[ beste ] ) {
					beste = f;
				}
			}
			const start = y * ( zeile + 1 );
			aus[ start ] = beste;
			aus.set( kandidat[ beste ], start + 1 );
		}
		return aus;
	}

	function pngChunk( teile, typ, daten ) {
		const k = new Puffer( 12 + daten.length );
		k.u32( daten.length );
		k.text( typ );
		k.bytes( daten );
		k.u32( crc32( k.b.subarray( 4, 8 + daten.length ) ) );
		teile.push( k.ergebnis() );
	}

	/* Verzögerung als Bruch zähler/nenner (beide höchstens 65535) */
	function pngVerzoegerung( ms ) {
		let zaehler = Math.round( ms );
		let nenner = 1000;
		while ( zaehler > 65535 && nenner > 1 ) {
			zaehler = Math.round( zaehler / 10 );
			nenner /= 10;
		}
		zaehler = Math.min( 65535, zaehler );
		const ggt = ( a, b ) => ( b ? ggt( b, a % b ) : a );
		const t = zaehler > 0 ? ggt( zaehler, nenner ) : nenner;
		return [ zaehler / t, nenner / t ];
	}

	/*
	 * bilder: Array von { rgba, verzoegerungMs }; Ergebnis: Uint8Array der APNG-Datei.
	 * Gleiche Folgebilder werden zusammengefasst, ab Bild 2 wird nur das geänderte
	 * Rechteck gespeichert (dispose_op 0, blend_op 0 = Quelle überschreibt).
	 */
	ziel.apngErzeugen = async function ( bilder, breite, hoehe, optionen ) {
		const o = optionen || {};
		const schleife = o.schleife === undefined ? 0 : Math.max( 0, Math.round( o.schleife ) );
		const w = Math.round( breite );
		const h = Math.round( hoehe );
		if ( ! bilder || ! bilder.length ) {
			throw new Error( 'APNG: keine Bilder.' );
		}

		/* Bilder vorbereiten: gleiche zusammenfassen, Änderungsrechteck bestimmen */
		const liste = [];
		let vorher = null;
		for ( const bild of bilder ) {
			const daten = alsBytes( bild.rgba );
			if ( daten.length !== w * h * 4 ) {
				throw new RangeError( 'APNG: Bilddaten passen nicht zur Größe ' + w + '×' + h + '.' );
			}
			const ms = Math.max( 0, Number( bild.verzoegerungMs ) || 0 );
			let box = [ 0, 0, w - 1, h - 1 ];
			if ( vorher ) {
				box = aenderungsBereich( daten, vorher, w, h );
				if ( ! box ) {
					liste[ liste.length - 1 ].ms += ms;
					continue;
				}
			}
			liste.push( { daten, box, ms } );
			vorher = daten;
		}

		const teile = [ new Uint8Array( [ 137, 80, 78, 71, 13, 10, 26, 10 ] ) ];
		const ihdr = new Puffer( 13 );
		ihdr.u32( w );
		ihdr.u32( h );
		ihdr.bytes( [ 8, 6, 0, 0, 0 ] ); // 8 Bit, RGBA, Deflate, Filter 0, ohne Zeilensprung
		pngChunk( teile, 'IHDR', ihdr.ergebnis() );
		const actl = new Puffer( 8 );
		actl.u32( liste.length );
		actl.u32( schleife );
		pngChunk( teile, 'acTL', actl.ergebnis() );

		let folge = 0;
		for ( let i = 0; i < liste.length; i++ ) {
			const { daten, box, ms } = liste[ i ];
			const [ x0, y0, x1, y1 ] = box;
			const bw = x1 - x0 + 1;
			const bh = y1 - y0 + 1;
			const pixel = bw === w && bh === h ? daten : ausschneiden( daten, w, x0, y0, bw, bh );
			const [ zaehler, nenner ] = pngVerzoegerung( ms );
			const fctl = new Puffer( 26 );
			fctl.u32( folge++ );
			fctl.u32( bw );
			fctl.u32( bh );
			fctl.u32( x0 );
			fctl.u32( y0 );
			fctl.u16( zaehler );
			fctl.u16( nenner );
			fctl.u8( 0 ); // dispose_op: nichts
			fctl.u8( 0 ); // blend_op: Quelle
			pngChunk( teile, 'fcTL', fctl.ergebnis() );
			const gepackt = await deflate( pngFiltern( pixel, bw, bh ) );
			if ( i === 0 ) {
				pngChunk( teile, 'IDAT', gepackt );
			} else {
				const fdat = new Puffer( gepackt.length + 4 );
				fdat.u32( folge++ );
				fdat.bytes( gepackt );
				pngChunk( teile, 'fdAT', fdat.ergebnis() );
			}
		}
		pngChunk( teile, 'IEND', new Uint8Array( 0 ) );
		return verbinden( teile );
	};

	/* ================= Animiertes WebP ================= */

	function vierCC( d, p ) {
		return String.fromCharCode( d[ p ], d[ p + 1 ], d[ p + 2 ], d[ p + 3 ] );
	}

	/* Zerlegt ein Einzelbild-WebP in Bilddaten-Chunks (ALPH, VP8, VP8L) mit Maßen und Alpha */
	function webpZerlegen( d ) {
		if ( d.length < 20 || vierCC( d, 0 ) !== 'RIFF' || vierCC( d, 8 ) !== 'WEBP' ) {
			throw new Error( 'WebP: Einzelbild ist kein WebP (Browser ohne WebP-Ausgabe?).' );
		}
		const dv = new DataView( d.buffer, d.byteOffset, d.byteLength );
		const chunks = [];
		let breite = 0;
		let hoehe = 0;
		let alpha = false;
		let p = 12;
		const ende = Math.min( d.length, 8 + dv.getUint32( 4, true ) );
		while ( p + 8 <= ende ) {
			const typ = vierCC( d, p );
			const groesse = dv.getUint32( p + 4, true );
			const gesamt = 8 + groesse + ( groesse & 1 );
			const inhalt = d.subarray( p + 8, p + 8 + groesse );
			if ( typ === 'VP8X' ) {
				breite = 1 + ( inhalt[ 4 ] | ( inhalt[ 5 ] << 8 ) | ( inhalt[ 6 ] << 16 ) );
				hoehe = 1 + ( inhalt[ 7 ] | ( inhalt[ 8 ] << 8 ) | ( inhalt[ 9 ] << 16 ) );
			} else if ( typ === 'ALPH' ) {
				alpha = true;
				chunks.push( d.subarray( p, p + gesamt ) );
			} else if ( typ === 'VP8 ' ) {
				/* Rahmenkopf (3 Byte), Startcode 9D 01 2A, dann 14 Bit Breite/Höhe */
				breite = breite || ( inhalt[ 6 ] | ( inhalt[ 7 ] << 8 ) ) & 0x3fff;
				hoehe = hoehe || ( inhalt[ 8 ] | ( inhalt[ 9 ] << 8 ) ) & 0x3fff;
				chunks.push( d.subarray( p, p + gesamt ) );
			} else if ( typ === 'VP8L' ) {
				/* Signatur 0x2F, dann 14 Bit Breite−1, 14 Bit Höhe−1, 1 Bit Alpha */
				const bits = inhalt[ 1 ] | ( inhalt[ 2 ] << 8 ) | ( inhalt[ 3 ] << 16 ) | ( inhalt[ 4 ] << 24 );
				breite = breite || ( bits & 0x3fff ) + 1;
				hoehe = hoehe || ( ( bits >>> 14 ) & 0x3fff ) + 1;
				alpha = alpha || ( ( bits >>> 28 ) & 1 ) === 1;
				chunks.push( d.subarray( p, p + gesamt ) );
			}
			/* ICCP, EXIF, XMP und ANIM/ANMF werden ignoriert */
			p += gesamt;
		}
		if ( ! chunks.length ) {
			throw new Error( 'WebP: Einzelbild enthält keine Bilddaten.' );
		}
		return { chunks, breite, hoehe, alpha };
	}

	async function webpBytes( eintrag ) {
		if ( eintrag.daten ) {
			return alsBytes( eintrag.daten );
		}
		if ( eintrag.blob ) {
			return new Uint8Array( await eintrag.blob.arrayBuffer() );
		}
		throw new Error( 'WebP: Eintrag ohne blob.' );
	}

	/*
	 * bilder: Array von { blob (image/webp) oder daten (Uint8Array), verzoegerungMs }.
	 * hintergrund: 0xAARRGGBB; Ergebnis: Uint8Array der animierten WebP-Datei.
	 */
	ziel.webpErzeugen = async function ( bilder, breite, hoehe, optionen ) {
		const o = optionen || {};
		const schleife = o.schleife === undefined ? 0 : Math.max( 0, Math.min( 65535, Math.round( o.schleife ) ) );
		const hintergrund = o.hintergrund === undefined ? 0 : o.hintergrund >>> 0;
		const w = Math.round( breite );
		const h = Math.round( hoehe );
		if ( ! bilder || ! bilder.length ) {
			throw new Error( 'WebP: keine Bilder.' );
		}

		/* Einzelbilder lesen, gleiche Folgebilder zusammenfassen */
		const liste = [];
		let vorher = null;
		for ( const eintrag of bilder ) {
			const bytes = await webpBytes( eintrag );
			const ms = Math.max( 0, Number( eintrag.verzoegerungMs ) || 0 );
			if ( vorher && gleicheBytes( bytes, vorher ) ) {
				liste[ liste.length - 1 ].ms += ms;
				continue;
			}
			const teil = webpZerlegen( bytes );
			teil.ms = ms;
			liste.push( teil );
			vorher = bytes;
		}

		const alpha = liste.some( ( t ) => t.alpha );
		const rundung = new Rundung( 1, 1, 0xffffff );
		const k = new Puffer( 64 );
		k.text( 'RIFF' );
		k.u32le( 0 ); // wird unten eingetragen
		k.text( 'WEBP' );
		k.text( 'VP8X' );
		k.u32le( 10 );
		k.u8( 0x02 | ( alpha ? 0x10 : 0 ) ); // Animation, ggf. Alpha
		k.nullen( 3 );
		k.u24le( w - 1 );
		k.u24le( h - 1 );
		k.text( 'ANIM' );
		k.u32le( 6 );
		/* Hintergrundfarbe in der Reihenfolge Blau, Grün, Rot, Alpha */
		k.u8( hintergrund );
		k.u8( hintergrund >>> 8 );
		k.u8( hintergrund >>> 16 );
		k.u8( hintergrund >>> 24 );
		k.u16le( schleife );
		const teile = [ k.ergebnis() ];
		let groesse = teile[ 0 ].length - 8;

		for ( const t of liste ) {
			let laenge = 0;
			for ( const c of t.chunks ) {
				laenge += c.length;
			}
			const f = new Puffer( 24 );
			f.text( 'ANMF' );
			f.u32le( 16 + laenge );
			f.u24le( 0 ); // X/2
			f.u24le( 0 ); // Y/2
			f.u24le( ( t.breite || w ) - 1 );
			f.u24le( ( t.hoehe || h ) - 1 );
			f.u24le( rundung.naechste( t.ms ) );
			f.u8( 0x02 ); // nicht mischen, nicht entsorgen: Bild ersetzt die Fläche
			const kopf = f.ergebnis();
			teile.push( kopf );
			groesse += kopf.length;
			for ( const c of t.chunks ) {
				teile.push( c );
				groesse += c.length;
			}
		}
		const aus = verbinden( teile );
		new DataView( aus.buffer ).setUint32( 4, groesse, true );
		return aus;
	};

	/* ================= MP4-Muxer (H.264 aus WebCodecs) ================= */

	const MATRIX = [ 0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000 ];

	class Mp4Muxer {
		constructor( optionen ) {
			const o = optionen || {};
			this.breite = Math.round( o.breite || 0 );
			this.hoehe = Math.round( o.hoehe || 0 );
			this.fps = o.fps > 0 ? o.fps : 30;
			this.zeitskala = Number.isInteger( this.fps ) && 90000 % this.fps === 0 ?
				90000 : Math.round( this.fps * 1000 );
			this.proben = [];
			this.datenTeile = [];
			this.datenGroesse = 0;
			this.avcC = null;
		}

		/* Argumente des VideoEncoder-output-Callbacks */
		chunk( chunk, metadata ) {
			if ( ! this.avcC && metadata && metadata.decoderConfig && metadata.decoderConfig.description ) {
				this.avcC = alsBytes( metadata.decoderConfig.description ).slice();
			}
			const daten = new Uint8Array( chunk.byteLength );
			chunk.copyTo( daten );
			this.datenTeile.push( daten );
			this.datenGroesse += daten.length;
			this.proben.push( {
				groesse: daten.length,
				pts: chunk.timestamp,
				dauer: chunk.duration,
				key: chunk.type === 'key',
			} );
		}

		zuSkala( mikro ) {
			return Math.round( mikro * this.zeitskala / 1e6 );
		}

		/* Liefert die Teile der Datei (für einen Blob ohne zusätzliche Kopie) */
		teile() {
			const proben = this.proben;
			const n = proben.length;
			if ( n === 0 ) {
				throw new Error( 'MP4: keine Videodaten.' );
			}
			if ( ! this.avcC ) {
				throw new Error( 'MP4: avcC-Konfiguration (decoderConfig.description) fehlt.' );
			}
			let pts0 = Infinity;
			for ( const p of proben ) {
				pts0 = Math.min( pts0, p.pts );
			}
			const pts = proben.map( ( p ) => this.zuSkala( p.pts - pts0 ) );
			const dts = pts.slice().sort( ( a, b ) => a - b );
			const nominal = Math.round( this.zeitskala / this.fps );
			const deltas = new Array( n );
			for ( let i = 0; i < n - 1; i++ ) {
				deltas[ i ] = Math.max( 1, dts[ i + 1 ] - dts[ i ] );
			}
			const letzte = proben[ n - 1 ].dauer;
			deltas[ n - 1 ] = letzte > 0 ? Math.max( 1, this.zuSkala( letzte ) ) : nominal;
			let dauer = 0;
			for ( const d of deltas ) {
				dauer += d;
			}
			let umgestellt = false;
			for ( let i = 0; i < n; i++ ) {
				if ( pts[ i ] !== dts[ i ] ) {
					umgestellt = true;
					break;
				}
			}

			const ftyp = new Puffer( 32 );
			ftyp.box( 'ftyp', () => {
				ftyp.text( 'isom' );
				ftyp.u32( 0x200 );
				ftyp.text( 'isom' );
				ftyp.text( 'iso2' );
				ftyp.text( 'avc1' );
				ftyp.text( 'mp41' );
			} );
			const ftypBytes = ftyp.ergebnis();

			const gross = this.datenGroesse > 0xffffffff - 16;
			const mdatKopf = gross ? 16 : 8;
			const zeiten = { pts, dts, deltas, dauer, umgestellt };
			const vorlaeufig = this.moovBauen( 0, false, zeiten );
			const co64 = ftypBytes.length + vorlaeufig.length + mdatKopf + this.datenGroesse > 0xffffffff;
			const laenge = ( co64 ? this.moovBauen( 0, true, zeiten ) : vorlaeufig ).length;
			/* faststart: moov steht vor mdat, der Versatz der Daten ist damit bekannt */
			const moov = this.moovBauen( ftypBytes.length + laenge + mdatKopf, co64, zeiten );

			const m = new Puffer( 16 );
			if ( gross ) {
				m.u32( 1 );
				m.text( 'mdat' );
				m.u64( this.datenGroesse + 16 );
			} else {
				m.u32( this.datenGroesse + 8 );
				m.text( 'mdat' );
			}
			return [ ftypBytes, moov, m.ergebnis() ].concat( this.datenTeile );
		}

		moovBauen( versatz, co64, zeiten ) {
			const { pts, dts, deltas, dauer, umgestellt } = zeiten;
			const b = new Puffer( 4096 + this.proben.length * 12 );
			const proben = this.proben;
			const n = proben.length;
			const w = this.breite;
			const h = this.hoehe;
			const skala = this.zeitskala;
			const lang = dauer > 0xffffffff;
			const zeitFelder = () => {
				if ( lang ) {
					b.u64( 0 );
					b.u64( 0 );
				} else {
					b.u32( 0 );
					b.u32( 0 );
				}
			};
			const dauerFeld = ( d ) => ( lang ? b.u64( d ) : b.u32( d ) );
			const v = lang ? 1 : 0;

			b.box( 'moov', () => {
				b.vollBox( 'mvhd', v, 0, () => {
					zeitFelder();
					b.u32( skala );
					dauerFeld( dauer );
					b.u32( 0x00010000 ); // Rate 1,0
					b.u16( 0x0100 ); // Lautstärke 1,0
					b.nullen( 10 );
					MATRIX.forEach( ( z ) => b.u32( z ) );
					b.nullen( 24 );
					b.u32( 2 ); // nächste Spur-ID
				} );
				b.box( 'trak', () => {
					b.vollBox( 'tkhd', v, 3, () => {
						zeitFelder();
						b.u32( 1 ); // Spur-ID
						b.u32( 0 );
						dauerFeld( dauer );
						b.nullen( 8 );
						b.u16( 0 ); // Ebene
						b.u16( 0 ); // Alternativgruppe
						b.u16( 0 ); // Lautstärke (Video)
						b.u16( 0 );
						MATRIX.forEach( ( z ) => b.u32( z ) );
						b.u32( w * 65536 );
						b.u32( h * 65536 );
					} );
					b.box( 'mdia', () => {
						b.vollBox( 'mdhd', v, 0, () => {
							zeitFelder();
							b.u32( skala );
							dauerFeld( dauer );
							b.u16( 0x55c4 ); // Sprache „und“
							b.u16( 0 );
						} );
						b.vollBox( 'hdlr', 0, 0, () => {
							b.u32( 0 );
							b.text( 'vide' );
							b.nullen( 12 );
							b.text( 'VideoHandler' );
							b.u8( 0 );
						} );
						b.box( 'minf', () => {
							b.vollBox( 'vmhd', 0, 1, () => {
								b.nullen( 8 );
							} );
							b.box( 'dinf', () => {
								b.vollBox( 'dref', 0, 0, () => {
									b.u32( 1 );
									b.vollBox( 'url ', 0, 1, () => {} );
								} );
							} );
							b.box( 'stbl', () => {
								b.vollBox( 'stsd', 0, 0, () => {
									b.u32( 1 );
									b.box( 'avc1', () => {
										b.nullen( 6 );
										b.u16( 1 ); // Datenreferenz
										b.u16( 0 );
										b.u16( 0 );
										b.nullen( 12 );
										b.u16( w );
										b.u16( h );
										b.u32( 0x00480000 ); // 72 dpi
										b.u32( 0x00480000 );
										b.u32( 0 );
										b.u16( 1 ); // Bilder je Probe
										b.nullen( 32 ); // Kompressorname
										b.u16( 0x0018 ); // Farbtiefe
										b.i16( -1 );
										b.box( 'avcC', () => {
											b.bytes( this.avcC );
										} );
									} );
								} );
								/* Zeit → Probe, lauflängenkodiert */
								const stts = [];
								for ( const d of deltas ) {
									const letzte = stts[ stts.length - 1 ];
									if ( letzte && letzte[ 1 ] === d ) {
										letzte[ 0 ]++;
									} else {
										stts.push( [ 1, d ] );
									}
								}
								b.vollBox( 'stts', 0, 0, () => {
									b.u32( stts.length );
									for ( const [ anzahl, d ] of stts ) {
										b.u32( anzahl );
										b.u32( d );
									}
								} );
								if ( umgestellt ) {
									/* B-Bilder: Darstellungszeit − Dekodierzeit (vorzeichenbehaftet) */
									b.vollBox( 'ctts', 1, 0, () => {
										b.u32( n );
										for ( let i = 0; i < n; i++ ) {
											b.u32( 1 );
											b.i32( pts[ i ] - dts[ i ] );
										}
									} );
								}
								const schluessel = [];
								proben.forEach( ( p, i ) => {
									if ( p.key ) {
										schluessel.push( i + 1 );
									}
								} );
								if ( schluessel.length < n ) {
									b.vollBox( 'stss', 0, 0, () => {
										b.u32( schluessel.length );
										schluessel.forEach( ( s ) => b.u32( s ) );
									} );
								}
								/* alle Proben liegen in einem Block (chunk) direkt hintereinander */
								b.vollBox( 'stsc', 0, 0, () => {
									b.u32( 1 );
									b.u32( 1 );
									b.u32( n );
									b.u32( 1 );
								} );
								b.vollBox( 'stsz', 0, 0, () => {
									b.u32( 0 );
									b.u32( n );
									proben.forEach( ( p ) => b.u32( p.groesse ) );
								} );
								if ( co64 ) {
									b.vollBox( 'co64', 0, 0, () => {
										b.u32( 1 );
										b.u64( versatz );
									} );
								} else {
									b.vollBox( 'stco', 0, 0, () => {
										b.u32( 1 );
										b.u32( versatz );
									} );
								}
							} );
						} );
					} );
				} );
			} );
			return b.ergebnis();
		}

		fertig() {
			return verbinden( this.teile() );
		}
	}

	ziel.Mp4Muxer = Mp4Muxer;

	/* ================= Video erzeugen ================= */

	const H264_CODECS = [ 'avc1.640034', 'avc1.640028', 'avc1.4d0028', 'avc1.42001f' ];

	function warten( ms ) {
		return new Promise( ( fertig ) => setTimeout( fertig, ms ) );
	}

	async function h264Konfiguration( breite, hoehe, fps, bitrate ) {
		if ( typeof VideoEncoder !== 'function' || typeof VideoFrame !== 'function' ||
			typeof VideoEncoder.isConfigSupported !== 'function' ) {
			return null;
		}
		for ( const codec of H264_CODECS ) {
			const konfig = {
				codec,
				width: breite,
				height: hoehe,
				bitrate,
				framerate: fps,
				avc: { format: 'avc' },
			};
			try {
				const antwort = await VideoEncoder.isConfigSupported( konfig );
				if ( antwort && antwort.supported ) {
					return konfig;
				}
			} catch ( e ) {
				/* nächsten Codec probieren */
			}
		}
		return null;
	}

	async function videoWebCodecs( konfig, o ) {
		const { breite, hoehe, fps, anzahl, zeichnen, fortschritt, abbrechen } = o;
		const leinwand = typeof OffscreenCanvas === 'function' ?
			new OffscreenCanvas( breite, hoehe ) :
			Object.assign( document.createElement( 'canvas' ), { width: breite, height: hoehe } );
		const muxer = new Mp4Muxer( { breite, hoehe, fps } );
		let fehler = null;
		const kodierer = new VideoEncoder( {
			output: ( chunk, meta ) => {
				try {
					muxer.chunk( chunk, meta );
				} catch ( e ) {
					fehler = fehler || e;
				}
			},
			error: ( e ) => {
				fehler = fehler || e;
			},
		} );
		try {
			kodierer.configure( konfig );
			const abstandSchluessel = Math.max( 1, Math.round( fps ) ); // Schlüsselbild jede Sekunde
			const bildDauer = Math.round( 1e6 / fps );
			for ( let i = 0; i < anzahl; i++ ) {
				if ( abbrechen && abbrechen() ) {
					throw abbruchFehler();
				}
				if ( fehler ) {
					throw fehler;
				}
				await zeichnen( i, leinwand );
				const bild = new VideoFrame( leinwand, {
					timestamp: Math.round( i * 1e6 / fps ),
					duration: bildDauer,
				} );
				try {
					kodierer.encode( bild, { keyFrame: i % abstandSchluessel === 0 } );
				} finally {
					bild.close();
				}
				/* Gegendruck: nicht zu viele Bilder in der Warteschlange */
				while ( kodierer.encodeQueueSize > 10 && ! fehler ) {
					await new Promise( ( weiter ) => {
						const zeit = setTimeout( weiter, 30 );
						if ( typeof kodierer.addEventListener === 'function' ) {
							kodierer.addEventListener( 'dequeue', () => {
								clearTimeout( zeit );
								weiter();
							}, { once: true } );
						}
					} );
				}
				if ( fortschritt ) {
					fortschritt( ( i + 1 ) / anzahl * 0.97 );
				}
			}
			await kodierer.flush();
			if ( fehler ) {
				throw fehler;
			}
			if ( abbrechen && abbrechen() ) {
				throw abbruchFehler();
			}
			const blob = new Blob( muxer.teile(), { type: 'video/mp4' } );
			if ( fortschritt ) {
				fortschritt( 1 );
			}
			return { blob, endung: 'mp4', mime: 'video/mp4' };
		} finally {
			if ( kodierer.state !== 'closed' ) {
				try {
					kodierer.close();
				} catch ( e ) {
					/* schon geschlossen */
				}
			}
		}
	}

	async function videoMediaRecorder( o ) {
		const { breite, hoehe, fps, bitrate, anzahl, zeichnen, fortschritt, abbrechen } = o;
		if ( typeof MediaRecorder !== 'function' || typeof document === 'undefined' ) {
			throw new Error( 'Dieser Browser kann keine Videos erzeugen (weder WebCodecs noch MediaRecorder).' );
		}
		const leinwand = document.createElement( 'canvas' );
		leinwand.width = breite;
		leinwand.height = hoehe;
		if ( typeof leinwand.captureStream !== 'function' ) {
			throw new Error( 'Dieser Browser kann die Zeichenfläche nicht aufnehmen.' );
		}
		const typen = [ 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4' ];
		const mime = typen.find( ( t ) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported( t ) ) || '';
		const grundTyp = ( mime || 'video/webm' ).split( ';' )[ 0 ];
		const endung = grundTyp === 'video/mp4' ? 'mp4' : 'webm';

		/* erstes Bild vor dem Start malen, damit die Spur nicht leer beginnt */
		await zeichnen( 0, leinwand );
		let strom = leinwand.captureStream( 0 );
		let spur = strom.getVideoTracks()[ 0 ];
		const manuell = spur && typeof spur.requestFrame === 'function';
		if ( ! manuell ) {
			strom.getTracks().forEach( ( t ) => t.stop() );
			strom = leinwand.captureStream( fps );
			spur = strom.getVideoTracks()[ 0 ];
		}
		const optionen = { videoBitsPerSecond: bitrate };
		if ( mime ) {
			optionen.mimeType = mime;
		}
		const rekorder = new MediaRecorder( strom, optionen );
		const stuecke = [];
		rekorder.ondataavailable = ( e ) => {
			if ( e.data && e.data.size > 0 ) {
				stuecke.push( e.data );
			}
		};
		const gestoppt = new Promise( ( fertig, fehlschlag ) => {
			rekorder.onstop = fertig;
			rekorder.onerror = ( e ) => fehlschlag( e.error || new Error( 'MediaRecorder-Fehler' ) );
		} );
		let abgebrochen = false;
		try {
			rekorder.start( 1000 );
			const start = performance.now();
			const takt = 1000 / fps;
			for ( let i = 0; i < anzahl; i++ ) {
				if ( abbrechen && abbrechen() ) {
					abgebrochen = true;
					break;
				}
				if ( i > 0 ) {
					await zeichnen( i, leinwand );
				}
				if ( manuell ) {
					spur.requestFrame();
				}
				/* Bilder im Echtzeittakt ausgeben */
				const rest = start + ( i + 1 ) * takt - performance.now();
				if ( rest > 0 ) {
					await warten( rest );
				}
				if ( fortschritt ) {
					fortschritt( ( i + 1 ) / anzahl * 0.97 );
				}
			}
		} finally {
			if ( rekorder.state !== 'inactive' ) {
				rekorder.stop();
			}
			await gestoppt.catch( () => {} );
			strom.getTracks().forEach( ( t ) => t.stop() );
		}
		if ( abgebrochen ) {
			throw abbruchFehler();
		}
		const blob = new Blob( stuecke, { type: grundTyp } );
		if ( fortschritt ) {
			fortschritt( 1 );
		}
		return { blob, endung, mime: grundTyp };
	}

	/*
	 * Erzeugt ein Video aus einzeln gezeichneten Bildern.
	 * zeichnen( i, leinwand ) malt Bild i (async); Ergebnis { blob, endung, mime }.
	 */
	ziel.videoErzeugen = async function ( optionen ) {
		const o = Object.assign( {}, optionen );
		o.breite = Math.max( 2, Math.round( o.breite / 2 ) * 2 );
		o.hoehe = Math.max( 2, Math.round( o.hoehe / 2 ) * 2 );
		o.fps = o.fps > 0 ? o.fps : 30;
		o.anzahl = Math.max( 1, Math.round( o.anzahl || 1 ) );
		o.bitrate = o.bitrate > 0 ? Math.round( o.bitrate ) :
			Math.max( 500000, Math.round( o.breite * o.hoehe * o.fps * 0.15 ) );
		if ( typeof o.zeichnen !== 'function' ) {
			throw new TypeError( 'videoErzeugen: zeichnen( i, leinwand ) fehlt.' );
		}

		const konfig = await h264Konfiguration( o.breite, o.hoehe, o.fps, o.bitrate );
		if ( konfig ) {
			try {
				return await videoWebCodecs( konfig, o );
			} catch ( e ) {
				if ( e && e.name === 'AbortError' ) {
					throw e;
				}
				/* WebCodecs ist gescheitert: Rückfall auf MediaRecorder, sonst Fehler weitergeben */
				if ( typeof MediaRecorder !== 'function' ) {
					throw e;
				}
				if ( o.fortschritt ) {
					o.fortschritt( 0 );
				}
			}
		}
		return videoMediaRecorder( o );
	};
}() );
