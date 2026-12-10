<?php
/**
 * Registrierung der Skripte, Stile und Blöcke.
 *
 * Alle Blöcke liegen unter blocks/<name>/block.json. Ohne Build-Schritt: ein gemeinsames
 * Editor-Skript (assets/editor.js), ein Ansichtsskript (assets/ansicht.js) und ein Stylesheet.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'init',
	static function () {
		$v = PHYSIKALIS_BLOECKE_VERSION;
		wp_register_script(
			'physikalis-bloecke-editor',
			PHYSIKALIS_BLOECKE_URL . 'assets/editor.js',
			array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-data', 'wp-core-data', 'wp-server-side-render', 'wp-plugins', 'wp-editor', 'wp-i18n' ),
			$v,
			true
		);
		wp_register_script(
			'physikalis-bloecke-ansicht',
			PHYSIKALIS_BLOECKE_URL . 'assets/ansicht.js',
			array(),
			$v,
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);
		wp_register_style( 'physikalis-bloecke', PHYSIKALIS_BLOECKE_URL . 'assets/bloecke.css', array(), $v );
		wp_register_style( 'physikalis-bloecke-editor', PHYSIKALIS_BLOECKE_URL . 'assets/editor.css', array(), $v );

		foreach ( glob( PHYSIKALIS_BLOECKE_DIR . 'blocks/*/block.json' ) as $datei ) {
			$ordner = dirname( $datei );
			$funk   = 'physikalis_render_' . str_replace( '-', '_', basename( $ordner ) );
			$args   = function_exists( $funk ) ? array( 'render_callback' => $funk ) : array();
			register_block_type( $ordner, $args );
		}
	}
);

/* Eigene Block-Kategorie im Einfügen-Menü */
add_filter(
	'block_categories_all',
	static function ( $kategorien ) {
		array_unshift(
			$kategorien,
			array(
				'slug'  => 'physikalis',
				'title' => 'Physikalis',
				'icon'  => null,
			)
		);
		return $kategorien;
	}
);
