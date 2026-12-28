/**
 * Physikalis-Blöcke: Editor-Teil (ohne Build-Schritt, wp.element.createElement).
 * GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function ( wp ) {
	'use strict';
	const el = wp.element.createElement;
	const Fragment = wp.element.Fragment;
	const RawHTML = wp.element.RawHTML;
	const { registerBlockType } = wp.blocks;
	const be = wp.blockEditor;
	const { useBlockProps, InnerBlocks, RichText, InspectorControls, MediaUpload, MediaUploadCheck } = be;
	const c = wp.components;
	const { useSelect } = wp.data;
	const ServerSideRender = wp.serverSideRender;

	/* ---------- kleine Helfer ---------- */
	function setzeEintrag( liste, i, feld, wert ) {
		const neu = liste.slice();
		neu[ i ] = Object.assign( {}, neu[ i ], { [ feld ]: wert } );
		return neu;
	}
	function entferne( liste, i ) {
		return liste.filter( function ( _, j ) { return j !== i; } );
	}
	function knopf( text, onClick, variante ) {
		return el( c.Button, { variant: variante || 'secondary', onClick: onClick, size: 'compact' }, text );
	}

	/* ---------- Merksatz ---------- */
	registerBlockType( 'physikalis/merksatz', {
		edit: function ( p ) {
			return el( 'div', useBlockProps( { className: 'ph-merksatz' } ),
				el( RichText, { tagName: 'p', className: 'ph-merksatz-titel', value: p.attributes.titel, allowedFormats: [], onChange: function ( v ) { p.setAttributes( { titel: v } ); } } ),
				el( 'div', { className: 'ph-merksatz-inhalt' },
					el( InnerBlocks, { allowedBlocks: [ 'core/paragraph', 'core/list', 'core/image', 'physikalis/formel' ], template: [ [ 'core/paragraph', { placeholder: 'Merksatz …' } ] ] } ) ) );
		},
		save: function ( p ) {
			return el( 'div', useBlockProps.save( { className: 'ph-merksatz' } ),
				el( RichText.Content, { tagName: 'p', className: 'ph-merksatz-titel', value: p.attributes.titel } ),
				el( 'div', { className: 'ph-merksatz-inhalt' }, el( InnerBlocks.Content ) ) );
		},
	} );

	/* ---------- Tipp von Prof. Physalis ---------- */
	registerBlockType( 'physikalis/tipp', {
		edit: function ( p ) {
			return el( 'aside', useBlockProps( { className: 'ph-tipp' } ),
				el( 'span', { className: 'ph-tipp-bild', 'aria-hidden': 'true' } ),
				el( 'div', { className: 'ph-tipp-text' },
					el( RichText, { tagName: 'p', className: 'ph-tipp-titel', value: p.attributes.titel, allowedFormats: [], onChange: function ( v ) { p.setAttributes( { titel: v } ); } } ),
					el( InnerBlocks, { allowedBlocks: [ 'core/paragraph', 'core/list', 'physikalis/formel' ], template: [ [ 'core/paragraph', { placeholder: 'Tipp …' } ] ] } ) ) );
		},
		save: function ( p ) {
			return el( 'aside', useBlockProps.save( { className: 'ph-tipp' } ),
				el( 'span', { className: 'ph-tipp-bild', 'aria-hidden': 'true' } ),
				el( 'div', { className: 'ph-tipp-text' },
					el( RichText.Content, { tagName: 'p', className: 'ph-tipp-titel', value: p.attributes.titel } ),
					el( InnerBlocks.Content ) ) );
		},
	} );

	/* ---------- Abschnitt: Schulbuch-Raster mit Text und Rand ---------- */
	const useInnerBlocksProps = be.useInnerBlocksProps;
	registerBlockType( 'physikalis/abschnitt', {
		edit: function () {
			return el( 'section', useInnerBlocksProps( useBlockProps( { className: 'ph-abschnitt' } ), {
				template: [ [ 'physikalis/abschnitt-text' ], [ 'physikalis/abschnitt-rand' ] ],
				templateLock: 'all',
			} ) );
		},
		save: function () {
			return el( 'section', useInnerBlocksProps.save( useBlockProps.save( { className: 'ph-abschnitt' } ) ) );
		},
	} );
	registerBlockType( 'physikalis/abschnitt-text', {
		edit: function () {
			return el( 'div', useInnerBlocksProps( useBlockProps( { className: 'ph-abschnitt-text' } ), {
				template: [ [ 'core/heading', { placeholder: 'Überschrift des Abschnitts' } ], [ 'core/paragraph', { placeholder: 'Text …' } ] ],
				templateLock: false,
			} ) );
		},
		save: function () {
			return el( 'div', useInnerBlocksProps.save( useBlockProps.save( { className: 'ph-abschnitt-text' } ) ) );
		},
	} );
	registerBlockType( 'physikalis/abschnitt-rand', {
		edit: function ( p ) {
			const leer = useSelect( function ( s ) { return s( 'core/block-editor' ).getBlockCount( p.clientId ) === 0; }, [ p.clientId ] );
			return el( 'div', useInnerBlocksProps( useBlockProps( { className: 'ph-abschnitt-rand' + ( leer ? ' ph-rand-leer' : '' ) } ), {
				templateLock: false,
				renderAppender: leer ? function () { return el( 'div', { className: 'ph-rand-hinweis' }, el( 'p', null, 'Rand: Abbildung, Merksatz, Tipp oder Wortschatz zu diesem Text. Leer lassen = Text über die volle Breite.' ), el( InnerBlocks.ButtonBlockAppender ) ); } : InnerBlocks.ButtonBlockAppender,
			} ) );
		},
		save: function () {
			return el( 'div', useInnerBlocksProps.save( useBlockProps.save( { className: 'ph-abschnitt-rand' } ) ) );
		},
	} );

	/* ---------- Formel (MathML) ---------- */
	registerBlockType( 'physikalis/formel', {
		edit: function ( p ) {
			const m = p.attributes.mathml || '';
			const gueltig = /^\s*<math[\s>]/.test( m );
			return el( 'figure', useBlockProps( { className: 'ph-formel' } ),
				m && gueltig ? el( RawHTML, null, m ) : el( 'p', { className: 'ph-editor-hinweis' }, m ? 'Das ist kein MathML (muss mit <math beginnen).' : 'Formel: MathML unten einfügen.' ),
				p.isSelected && el( c.TextareaControl, {
					label: 'MathML',
					help: 'Aus Word: Formel markieren, als MathML kopieren (Formeloptionen) oder Pandoc-Import. Ein Formeleingabefeld folgt.',
					value: m, rows: 4,
					onChange: function ( v ) { p.setAttributes( { mathml: v } ); },
				} ) );
		},
		save: function ( p ) {
			return el( 'figure', useBlockProps.save( { className: 'ph-formel' } ), el( RawHTML, null, p.attributes.mathml ) );
		},
	} );

	/* ---------- Wortschatz ---------- */
	function wortschatzZeile( e ) {
		const teile = [];
		if ( e.artikel ) { teile.push( el( 'b', { key: 'a' }, e.artikel ), ' ' ); }
		teile.push( e.wort || '' );
		if ( e.plural ) { teile.push( ', ', el( 'b', { key: 'p' }, 'die' ), ' ' + e.plural ); }
		return teile;
	}
	registerBlockType( 'physikalis/wortschatz', {
		edit: function ( p ) {
			const liste = p.attributes.eintraege || [];
			const setze = function ( l ) { p.setAttributes( { eintraege: l } ); };
			return el( 'aside', useBlockProps( { className: 'ph-wortschatz ph-es-an' } ),
				el( 'div', { className: 'ph-wortschatz-kopf' },
					el( RichText, { tagName: 'p', className: 'ph-wortschatz-titel', value: p.attributes.titel, allowedFormats: [], onChange: function ( v ) { p.setAttributes( { titel: v } ); } } ) ),
				el( 'ul', null, liste.map( function ( e, i ) {
					return el( 'li', { key: i, className: 'ph-wortschatz-bearbeiten' },
						el( c.SelectControl, { label: 'Artikel', value: e.artikel || '', options: [ { label: '–', value: '' }, { label: 'der', value: 'der' }, { label: 'die', value: 'die' }, { label: 'das', value: 'das' } ], onChange: function ( v ) { setze( setzeEintrag( liste, i, 'artikel', v ) ); }, __nextHasNoMarginBottom: true } ),
						el( c.TextControl, { label: 'Wort', value: e.wort || '', onChange: function ( v ) { setze( setzeEintrag( liste, i, 'wort', v ) ); }, __nextHasNoMarginBottom: true } ),
						el( c.TextControl, { label: 'Plural (ohne „die“)', value: e.plural || '', onChange: function ( v ) { setze( setzeEintrag( liste, i, 'plural', v ) ); }, __nextHasNoMarginBottom: true } ),
						el( c.TextControl, { label: 'Español', value: e.es || '', onChange: function ( v ) { setze( setzeEintrag( liste, i, 'es', v ) ); }, __nextHasNoMarginBottom: true } ),
						knopf( 'Entfernen', function () { setze( entferne( liste, i ) ); }, 'tertiary' ) );
				} ) ),
				knopf( 'Wort hinzufügen', function () { setze( liste.concat( [ { artikel: '', wort: '', plural: '', es: '' } ] ) ); } ) );
		},
		save: function ( p ) {
			const liste = p.attributes.eintraege || [];
			return el( 'aside', useBlockProps.save( { className: 'ph-wortschatz' } ),
				el( 'div', { className: 'ph-wortschatz-kopf' },
					el( RichText.Content, { tagName: 'p', className: 'ph-wortschatz-titel', value: p.attributes.titel } ),
					el( 'button', { type: 'button', className: 'ph-es-schalter', 'aria-pressed': 'false', hidden: true }, 'Español' ) ),
				el( 'ul', null, liste.map( function ( e, i ) {
					return el( 'li', { key: i },
						el( 'span', { className: 'ph-de', lang: 'de' }, wortschatzZeile( e ) ),
						e.es ? el( 'span', { className: 'ph-es', lang: 'es' }, e.es ) : null );
				} ) ) );
		},
	} );

	/* ---------- Glossar (Ausgabe vom Server) ---------- */
	registerBlockType( 'physikalis/glossar', {
		edit: function ( p ) {
			const liste = p.attributes.eintraege || [];
			const setze = function ( l ) { p.setAttributes( { eintraege: l } ); };
			return el( 'aside', useBlockProps( { className: 'ph-glossar' } ),
				el( RichText, { tagName: 'p', className: 'ph-glossar-titel', value: p.attributes.titel, placeholder: 'Glossar (Titel in der Sprache der Seite)', allowedFormats: [], onChange: function ( v ) { p.setAttributes( { titel: v } ); } } ),
				liste.map( function ( e, i ) {
					return el( 'div', { key: i, className: 'ph-glossar-bearbeiten' },
						el( c.TextControl, { label: 'Fachbegriff', value: e.begriff || '', onChange: function ( v ) { setze( setzeEintrag( liste, i, 'begriff', v ) ); }, __nextHasNoMarginBottom: true } ),
						el( c.TextControl, { label: 'Erklärung', value: e.erklaerung || '', onChange: function ( v ) { setze( setzeEintrag( liste, i, 'erklaerung', v ) ); }, __nextHasNoMarginBottom: true } ),
						knopf( 'Entfernen', function () { setze( entferne( liste, i ) ); }, 'tertiary' ) );
				} ),
				knopf( 'Begriff hinzufügen', function () { setze( liste.concat( [ { begriff: '', erklaerung: '' } ] ) ); } ) );
		},
		save: function () { return null; },
	} );

	/* ---------- Rechenaufgabe ---------- */
	function rechenKonfig( a ) {
		return {
			aufgabe: a.aufgabe, variablen: a.variablen, groesse: a.groesse, loesung: a.loesung,
			einheit: a.einheit, toleranz: a.toleranz, nachkomma: a.nachkomma, tipps: a.tipps,
		};
	}
	registerBlockType( 'physikalis/rechenaufgabe', {
		edit: function ( p ) {
			const a = p.attributes;
			const vars = a.variablen || [];
			const setzeV = function ( l ) { p.setAttributes( { variablen: l } ); };
			return el( 'div', useBlockProps( { className: 'ph-rechenaufgabe ph-rechen-bearbeiten' } ),
				el( 'p', { className: 'ph-rechen-kopf' }, 'Rechenaufgabe' ),
				el( c.TextareaControl, { label: 'Aufgabentext', help: 'Platzhalter in geschweiften Klammern, z. B. {U} und {I}. Sie werden durch Zufallswerte mit Einheit ersetzt.', value: a.aufgabe, rows: 3, onChange: function ( v ) { p.setAttributes( { aufgabe: v } ); } } ),
				el( 'p', { className: 'ph-rechen-unterkopf' }, 'Gegebene Größen' ),
				vars.map( function ( v, i ) {
					return el( 'div', { key: i, className: 'ph-rechen-variable' },
						el( c.TextControl, { label: 'Name', value: v.name || '', onChange: function ( x ) { setzeV( setzeEintrag( vars, i, 'name', x.replace( /[^A-Za-z0-9_]/g, '' ) ) ); }, __nextHasNoMarginBottom: true } ),
						el( c.TextControl, { label: 'von', type: 'number', value: v.min, onChange: function ( x ) { setzeV( setzeEintrag( vars, i, 'min', parseFloat( x ) ) ); }, __nextHasNoMarginBottom: true } ),
						el( c.TextControl, { label: 'bis', type: 'number', value: v.max, onChange: function ( x ) { setzeV( setzeEintrag( vars, i, 'max', parseFloat( x ) ) ); }, __nextHasNoMarginBottom: true } ),
						el( c.TextControl, { label: 'Schritt', type: 'number', value: v.schritt, onChange: function ( x ) { setzeV( setzeEintrag( vars, i, 'schritt', parseFloat( x ) ) ); }, __nextHasNoMarginBottom: true } ),
						el( c.TextControl, { label: 'Einheit', value: v.einheit || '', onChange: function ( x ) { setzeV( setzeEintrag( vars, i, 'einheit', x ) ); }, __nextHasNoMarginBottom: true } ),
						knopf( 'Entfernen', function () { setzeV( entferne( vars, i ) ); }, 'tertiary' ) );
				} ),
				knopf( 'Größe hinzufügen', function () { setzeV( vars.concat( [ { name: '', min: 1, max: 10, schritt: 1, einheit: '' } ] ) ); } ),
				el( 'p', { className: 'ph-rechen-unterkopf' }, 'Gesuchte Größe' ),
				el( 'div', { className: 'ph-rechen-variable' },
					el( c.TextControl, { label: 'Formelzeichen', value: a.groesse, onChange: function ( v ) { p.setAttributes( { groesse: v } ); }, __nextHasNoMarginBottom: true } ),
					el( c.TextControl, { label: 'Lösung (Rechenausdruck)', help: 'z. B. U / I  ·  erlaubt: + − * / ^ ( ) sqrt sin cos tan (Grad) ln log abs pi', value: a.loesung, onChange: function ( v ) { p.setAttributes( { loesung: v } ); }, __nextHasNoMarginBottom: true } ),
					el( c.TextControl, { label: 'Einheit', value: a.einheit, onChange: function ( v ) { p.setAttributes( { einheit: v } ); }, __nextHasNoMarginBottom: true } ),
					el( c.TextControl, { label: 'Toleranz in %', type: 'number', value: a.toleranz, onChange: function ( v ) { p.setAttributes( { toleranz: parseFloat( v ) || 0 } ); }, __nextHasNoMarginBottom: true } ),
					el( c.TextControl, { label: 'Nachkommastellen', type: 'number', value: a.nachkomma, onChange: function ( v ) { p.setAttributes( { nachkomma: parseInt( v, 10 ) || 0 } ); }, __nextHasNoMarginBottom: true } ) ),
				el( c.TextareaControl, { label: 'Tipps (einer pro Zeile, werden nacheinander gezeigt)', value: ( a.tipps || [] ).join( '\n' ), rows: 3, onChange: function ( v ) { p.setAttributes( { tipps: v.split( '\n' ) } ); } } ) );
		},
		save: function ( p ) {
			const k = rechenKonfig( p.attributes );
			k.tipps = ( k.tipps || [] ).filter( function ( t ) { return t && t.trim(); } );
			return el( 'div', useBlockProps.save( { className: 'ph-rechenaufgabe', 'data-aufgabe': JSON.stringify( k ) } ),
				el( 'p', { className: 'ph-aufgabe-text' }, p.attributes.aufgabe ),
				el( 'noscript', null, 'Für die Übung wird JavaScript benötigt.' ) );
		},
	} );

	/* ---------- Video (2-Klick) ---------- */
	function youtubeId( text ) {
		const t = ( text || '' ).trim();
		const m = t.match( /(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/ );
		if ( m ) { return m[ 1 ]; }
		return /^[A-Za-z0-9_-]{11}$/.test( t ) ? t : '';
	}
	registerBlockType( 'physikalis/video', {
		edit: function ( p ) {
			const a = p.attributes;
			return el( 'figure', useBlockProps( { className: 'ph-video' } ),
				el( 'div', { className: 'ph-video-flaeche', style: a.posterUrl ? { backgroundImage: 'url(' + a.posterUrl + ')' } : undefined },
					el( 'p', { className: 'ph-video-titel' }, a.titel || 'Video' ),
					el( 'span', { className: 'ph-video-laden' }, a.videoId ? 'Video laden (YouTube)' : 'Noch kein Video gewählt' ) ),
				p.isSelected && el( 'div', { className: 'ph-video-einstellungen' },
					el( c.TextControl, { label: 'YouTube-Link oder Video-ID', value: a.videoId, onChange: function ( v ) { p.setAttributes( { videoId: youtubeId( v ) || v.trim() } ); }, help: a.videoId && ! youtubeId( a.videoId ) ? 'Keine gültige Video-ID.' : undefined } ),
					el( c.TextControl, { label: 'Titel', value: a.titel, onChange: function ( v ) { p.setAttributes( { titel: v } ); } } ),
					el( c.TextControl, { label: 'Start bei Sekunde', type: 'number', value: a.start, onChange: function ( v ) { p.setAttributes( { start: parseInt( v, 10 ) || 0 } ); } } ),
					el( MediaUploadCheck, null, el( MediaUpload, {
						allowedTypes: [ 'image' ], value: a.posterId,
						onSelect: function ( m ) { p.setAttributes( { posterId: m.id, posterUrl: ( m.sizes && m.sizes.large ? m.sizes.large.url : m.url ) } ); },
						render: function ( o ) { return knopf( a.posterUrl ? 'Vorschaubild ändern' : 'Eigenes Vorschaubild wählen', o.open ); },
					} ) ) ) );
		},
		save: function ( p ) {
			const a = p.attributes;
			const id = youtubeId( a.videoId );
			return el( 'figure', useBlockProps.save( { className: 'ph-video', 'data-video-id': id, 'data-start': a.start || 0 } ),
				el( 'div', { className: 'ph-video-flaeche', style: a.posterUrl ? { backgroundImage: 'url(' + a.posterUrl + ')' } : undefined },
					el( 'p', { className: 'ph-video-titel' }, a.titel || 'Video' ),
					el( 'button', { type: 'button', className: 'ph-video-laden' }, 'Video laden (YouTube)' ),
					el( 'p', { className: 'ph-video-hinweis' }, 'Erst beim Laden überträgt YouTube Daten wie deine IP-Adresse an Google.' ) ),
				id ? el( 'figcaption', null, el( 'a', { href: 'https://www.youtube.com/watch?v=' + id + ( a.start ? '&t=' + a.start + 's' : '' ) }, 'Auf YouTube ansehen' ) ) : null );
		},
	} );

	/* ---------- Dynamische Blöcke: Vorschau vom Server ---------- */
	function serverBlock( name, einstellungen ) {
		registerBlockType( name, {
			edit: function ( p ) {
				return el( 'div', useBlockProps(),
					einstellungen ? el( InspectorControls, null, el( c.PanelBody, { title: 'Einstellungen' }, einstellungen( p ) ) ) : null,
					el( ServerSideRender, { block: name, attributes: p.attributes } ) );
			},
			save: function () { return null; },
		} );
	}
	function termAuswahl( taxonomie, label, wert, onChange ) {
		const terme = useSelect( function ( s ) { return s( 'core' ).getEntityRecords( 'taxonomy', taxonomie, { per_page: 100, hide_empty: false } ); }, [ taxonomie ] ) || [];
		return el( c.SelectControl, { label: label, value: wert, onChange: onChange, options: [ { label: '–', value: '' } ].concat( terme.map( function ( t ) { return { label: t.name, value: t.slug }; } ) ) } );
	}
	serverBlock( 'physikalis/raster' );
	serverBlock( 'physikalis/verweise' );
	serverBlock( 'physikalis/reihen', function ( p ) {
		return el( Fragment, null,
			termAuswahl( 'gebiet', 'Themengebiet', p.attributes.gebiet, function ( v ) { p.setAttributes( { gebiet: v } ); } ),
			termAuswahl( 'stufe', 'Stufe', p.attributes.stufe, function ( v ) { p.setAttributes( { stufe: v } ); } ),
			el( 'p', null, 'Beides leer: Auf einer Reihen-Seite werden die Bausteine dieser Reihe gezeigt.' ) );
	} );
	serverBlock( 'physikalis/reihen-nav', function ( p ) {
		return el( c.SelectControl, { label: 'Anzeige', value: p.attributes.teil, onChange: function ( v ) { p.setAttributes( { teil: v } ); },
			options: [ { label: 'Zurück / Weiter', value: 'blaettern' }, { label: 'Pfad (Gebiet › Stufe › Reihe)', value: 'pfad' }, { label: 'Liste aller Bausteine der Reihe', value: 'liste' } ] } );
	} );

	/* ---------- Seitenleiste für Bausteine: Lehrplan und Verweise ---------- */
	const DocPanel = ( wp.editor && wp.editor.PluginDocumentSettingPanel ) || ( wp.editPost && wp.editPost.PluginDocumentSettingPanel );
	function BausteinFelder() {
		const daten = useSelect( function ( s ) {
			const ed = s( 'core/editor' );
			const typ = ed.getCurrentPostType();
			return {
				typ: typ,
				id: ed.getCurrentPostId(),
				meta: ed.getEditedPostAttribute( 'meta' ) || {},
				alle: typ === 'baustein' ? s( 'core' ).getEntityRecords( 'postType', 'baustein', { per_page: 100, status: [ 'publish', 'draft', 'pending', 'future', 'private' ], _fields: 'id,title' } ) : null,
			};
		}, [] );
		const { editPost } = wp.data.useDispatch( 'core/editor' );
		if ( daten.typ !== 'baustein' || ! DocPanel ) { return null; }
		const andere = ( daten.alle || [] ).filter( function ( b ) { return b.id !== daten.id; } );
		const titel = function ( b ) { return ( b.title && ( b.title.rendered || b.title.raw ) ) || ( '#' + b.id ); };
		const nachTitel = {};
		andere.forEach( function ( b ) { nachTitel[ titel( b ) ] = b.id; } );
		const setzeMeta = function ( schluessel, wert ) { editPost( { meta: Object.assign( {}, daten.meta, { [ schluessel ]: wert } ) } ); };
		const verweis = function ( schluessel, label ) {
			const ids = daten.meta[ schluessel ] || [];
			return el( c.FormTokenField, {
				label: label,
				value: ids.map( function ( id ) { const b = andere.find( function ( x ) { return x.id === id; } ); return b ? titel( b ) : '#' + id; } ),
				suggestions: Object.keys( nachTitel ),
				__experimentalExpandOnFocus: true,
				onChange: function ( namen ) { setzeMeta( schluessel, namen.map( function ( n ) { return nachTitel[ n ]; } ).filter( Boolean ) ); },
			} );
		};
		return el( DocPanel, { name: 'physikalis-baustein', title: 'Baustein: Lehrplan und Verweise' },
			el( c.TextareaControl, { label: 'Lehrplan-Hinweis (RLP BE/BB, BP BW)', value: daten.meta.physikalis_lehrplan || '', rows: 3, onChange: function ( v ) { setzeMeta( 'physikalis_lehrplan', v ); } } ),
			verweis( 'physikalis_baut_auf', 'Baut auf' ),
			verweis( 'physikalis_geht_weiter', 'Geht weiter in' ) );
	}
	if ( wp.plugins && DocPanel ) {
		wp.plugins.registerPlugin( 'physikalis-baustein-felder', { render: BausteinFelder } );
	}
} )( window.wp );
