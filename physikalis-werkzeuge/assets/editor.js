/*!
 * Physikalis-Werkzeuge: Editor-Seite ohne Build-Schritt.
 * Copyright (C) 2026 Physikalis (physikalis.de) – GPL-3.0-or-later
 *
 * - Platzhalter für Werkzeug-Blöcke (sie laufen nur auf der Seite selbst).
 * - Vorschau der Übersicht und des Werkzeug-Kopfs per ServerSideRender.
 * - Seitenleiste „Werkzeug“ für Symbol, Zielgruppe, Vollbild und „in Vorbereitung“.
 * Die Blockliste kommt aus PHP (window.physikalisWerkzeuge); neue Werkzeuge brauchen hier nichts.
 */
( function ( wp ) {
	'use strict';
	var el = wp.element.createElement;
	var useBlockProps = wp.blockEditor.useBlockProps;
	var SSR = wp.serverSideRender;

	( window.physikalisWerkzeuge || [] ).forEach( function ( b ) {
		if ( wp.blocks.getBlockType( b.name ) ) {
			return;
		}
		var edit;
		if ( ! b.werkzeug ) {
			edit = function ( props ) {
				var id = wp.data.select( 'core/editor' ) && wp.data.select( 'core/editor' ).getCurrentPostId();
				return el( 'div', useBlockProps(), el( SSR, { block: b.name, attributes: props.attributes, urlQueryArgs: id ? { post_id: id } : {} } ) );
			};
		} else {
			edit = function () {
				return el(
					'div',
					useBlockProps( { className: 'ph-wz-platzhalter' } ),
					el( 'strong', null, b.titel ),
					el( 'p', null, 'Das Werkzeug erscheint auf der Seite selbst (Vorschau oder veröffentlicht).' )
				);
			};
		}
		wp.blocks.registerBlockType( b.name, { edit: edit, save: function () { return null; } } );
	} );

	/* Seitenleiste für den Inhaltstyp „Werkzeug“ */
	var Panel = wp.editor && wp.editor.PluginDocumentSettingPanel;
	if ( ! wp.plugins || ! Panel ) {
		return;
	}
	var C = wp.components;
	var namen = {
		werkzeug: 'Werkzeug (Kacheln)', qr: 'QR-Code', welt: 'Weltkugel', ei: 'Ei', uhr: 'Uhr',
		film: 'Film', rechner: 'Rechner', stift: 'Stift',
	};
	wp.plugins.registerPlugin( 'physikalis-werkzeug-felder', {
		render: function () {
			var typ = wp.data.useSelect( function ( s ) {
				return s( 'core/editor' ).getCurrentPostType();
			}, [] );
			var meta = wp.data.useSelect( function ( s ) {
				return s( 'core/editor' ).getEditedPostAttribute( 'meta' ) || {};
			}, [] );
			var editPost = wp.data.useDispatch( 'core/editor' ).editPost;
			if ( typ !== 'werkzeug' ) {
				return null;
			}
			var setz = function ( k ) {
				return function ( v ) {
					var m = Object.assign( {}, meta );
					m[ k ] = v;
					editPost( { meta: m } );
				};
			};
			return el(
				Panel,
				{ name: 'physikalis-werkzeug', title: 'Werkzeug' },
				el( C.SelectControl, {
					label: 'Symbol in der Übersicht',
					value: meta.physikalis_symbol || 'werkzeug',
					options: ( window.physikalisSymbole || [ 'werkzeug' ] ).map( function ( s ) {
						return { value: s, label: namen[ s ] || s };
					} ),
					onChange: setz( 'physikalis_symbol' ),
					help: 'Ein Beitragsbild ersetzt das Symbol.',
					__nextHasNoMarginBottom: true,
				} ),
				el( 'div', { style: { height: '12px' } } ),
				el( C.SelectControl, {
					label: 'Für wen?',
					value: meta.physikalis_zielgruppe || 'alle',
					options: [
						{ value: 'alle', label: 'alle' },
						{ value: 'schueler', label: 'Schülerinnen und Schüler' },
						{ value: 'lehrkraefte', label: 'Lehrkräfte' },
					],
					onChange: setz( 'physikalis_zielgruppe' ),
					__nextHasNoMarginBottom: true,
				} ),
				el( 'div', { style: { height: '12px' } } ),
				el( C.ToggleControl, {
					label: 'Vollbild und App-Ansicht anbieten',
					help: 'Knopf „Vollbild“ und Adresse …/app/ (iPhone: „Zum Home-Bildschirm“).',
					checked: !! meta.physikalis_vollbild,
					onChange: setz( 'physikalis_vollbild' ),
					__nextHasNoMarginBottom: true,
				} ),
				el( C.ToggleControl, {
					label: 'In Vorbereitung',
					help: 'Karte erscheint in der Übersicht, aber ohne Link.',
					checked: !! meta.physikalis_bald,
					onChange: setz( 'physikalis_bald' ),
					__nextHasNoMarginBottom: true,
				} ),
				el( 'p', { className: 'components-base-control__help' }, 'Kurzbeschreibung der Karte: Feld „Textauszug“. Gruppe: Feld „Gruppen“. Reihenfolge: „Reihenfolge“ unter Seiten-Attribute.' )
			);
		},
	} );
} )( window.wp );
