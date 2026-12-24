/*!
 * Physikalis – Sprachumschalter im Editor (Vorschau vom Server). GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
 */
( function ( wp ) {
	'use strict';
	var el = wp.element.createElement;
	wp.blocks.registerBlockType( 'physikalis/sprachumschalter', {
		edit: function ( props ) {
			return el(
				'div',
				wp.blockEditor.useBlockProps(),
				el( wp.serverSideRender, { block: 'physikalis/sprachumschalter', attributes: props.attributes } )
			);
		},
		save: function () {
			return null;
		},
	} );
}( window.wp ) );
