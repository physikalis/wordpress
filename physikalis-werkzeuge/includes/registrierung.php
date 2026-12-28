<?php
/**
 * Registrierung von Bibliotheken, Stilen, Blöcken und der Werkzeug-Vorlage.
 *
 * Offen für neue Werkzeuge: Jeder Ordner werkzeuge/<name>/ mit einer block.json wird
 * automatisch als Block angemeldet. Skripte und Stile eines Werkzeugs stehen in seiner
 * block.json (viewScript/style) und werden nur auf Seiten geladen, die den Block enthalten.
 * Werkzeug-Blöcke kennzeichnen ihre äußere Hülle mit data-werkzeug (Ziel für Vollbild).
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Namen der eigentlichen Werkzeug-Blöcke (Ordner werkzeuge/).
 *
 * @param string|null $neu Name zum Hinzufügen.
 * @return string[]
 */
function physikalis_werkzeug_bloecke( $neu = null ) {
	static $liste = array();
	if ( $neu ) {
		$liste[] = $neu;
	}
	return $liste;
}

add_action(
	'init',
	static function () {
		$v = PHYSIKALIS_WERKZEUGE_VERSION;

		/* Fremdbibliotheken: liegen unverändert unter vendor/, Herkunft und Lizenz dort. */
		wp_register_script(
			'qrcode-generator',
			PHYSIKALIS_WERKZEUGE_URL . 'vendor/qrcode-generator/qrcode.js',
			array(),
			'2.0.4',
			array( 'in_footer' => true )
		);
		$fuss = array( 'in_footer' => true );
		wp_register_script( 'physikalis-d3-array', PHYSIKALIS_WERKZEUGE_URL . 'vendor/d3-array/d3-array.min.js', array(), '3.2.5', $fuss );
		wp_register_script( 'physikalis-d3-geo', PHYSIKALIS_WERKZEUGE_URL . 'vendor/d3-geo/d3-geo.min.js', array( 'physikalis-d3-array' ), '3.1.2', $fuss );
		wp_register_script( 'physikalis-d3-geo-projection', PHYSIKALIS_WERKZEUGE_URL . 'vendor/d3-geo-projection/d3-geo-projection.min.js', array( 'physikalis-d3-geo' ), '4.0.1', $fuss );
		wp_register_script( 'physikalis-topojson-client', PHYSIKALIS_WERKZEUGE_URL . 'vendor/topojson-client/topojson-client.min.js', array(), '3.1.0', $fuss );
		wp_register_script( 'physikalis-erde-laender', PHYSIKALIS_WERKZEUGE_URL . 'werkzeuge/erdausschnitt/laender.js', array(), $v, $fuss );

		/* SVG-Animator: eigene Module (keine Fremdbibliotheken) */
		$sva = PHYSIKALIS_WERKZEUGE_URL . 'werkzeuge/svg-animator/';
		wp_register_script( 'physikalis-sva-pfade', $sva . 'pfade.js', array(), $v, $fuss );
		wp_register_script( 'physikalis-sva-kodierer', $sva . 'kodierer.js', array(), $v, $fuss );
		wp_register_script( 'physikalis-sva-kern', $sva . 'animator-kern.js', array( 'physikalis-sva-pfade' ), $v, $fuss );
		wp_register_script( 'physikalis-sva-ausfuhr', $sva . 'animator-export.js', array( 'physikalis-sva-kern', 'physikalis-sva-kodierer' ), $v, $fuss );
		wp_register_script( 'physikalis-sva-schrift', $sva . 'schrift.js', array(), $v, $fuss );
		wp_register_script( 'physikalis-sva-lottie', $sva . 'lottie.js', array( 'physikalis-sva-ausfuhr', 'physikalis-sva-schrift' ), $v, $fuss );
		wp_register_script( 'physikalis-sva-texte', $sva . 'animator-texte.js', array(), $v, $fuss );

		wp_register_style( 'physikalis-werkzeuge', PHYSIKALIS_WERKZEUGE_URL . 'assets/werkzeuge.css', array(), $v );
		wp_register_style( 'physikalis-werkzeuge-editor', PHYSIKALIS_WERKZEUGE_URL . 'assets/editor.css', array(), $v );
		wp_register_script( 'physikalis-werkzeuge-uebersicht', PHYSIKALIS_WERKZEUGE_URL . 'assets/uebersicht.js', array(), $v, array( 'in_footer' => true ) );
		wp_register_script( 'physikalis-werkzeuge-vollbild', PHYSIKALIS_WERKZEUGE_URL . 'assets/vollbild.js', array(), $v, array( 'in_footer' => true ) );
		wp_register_script( 'physikalis-werkzeuge-app', PHYSIKALIS_WERKZEUGE_URL . 'assets/app.js', array(), $v, array( 'in_footer' => true ) );
		wp_register_script(
			'physikalis-werkzeuge-editor',
			PHYSIKALIS_WERKZEUGE_URL . 'assets/editor.js',
			array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-server-side-render', 'wp-data', 'wp-plugins', 'wp-editor', 'wp-components' ),
			$v,
			true
		);

		$liste = array();
		foreach ( array( 'blocks', 'werkzeuge' ) as $art ) {
			foreach ( glob( PHYSIKALIS_WERKZEUGE_DIR . $art . '/*/block.json' ) ?: array() as $datei ) {
				$typ = register_block_type( dirname( $datei ) );
				if ( ! $typ ) {
					continue;
				}
				if ( 'werkzeuge' === $art ) {
					physikalis_werkzeug_bloecke( $typ->name );
				}
				$liste[] = array(
					'name'     => $typ->name,
					'titel'    => $typ->title,
					'text'     => $typ->description,
					'werkzeug' => 'werkzeuge' === $art,
				);
			}
		}
		$symbole = array_keys( physikalis_werkzeug_symbole() );
		wp_add_inline_script(
			'physikalis-werkzeuge-editor',
			'window.physikalisWerkzeuge = ' . wp_json_encode( $liste ) . '; window.physikalisSymbole = ' . wp_json_encode( $symbole ) . ';',
			'before'
		);

		/* Vorlage für einzelne Werkzeuge (das Theme kann sie mit single-werkzeug.html überschreiben). */
		if ( function_exists( 'register_block_template' ) ) {
			register_block_template(
				'physikalis-werkzeuge//single-werkzeug',
				array(
					'title'       => 'Einzelnes Werkzeug',
					'description' => 'Kopf mit Rückweg zur Übersicht und Vollbild-Knopf, darunter das Werkzeug in voller Breite.',
					'post_types'  => array( 'werkzeug' ),
					'content'     => '<!-- wp:template-part {"slug":"header","tagName":"header"} /-->
<!-- wp:group {"tagName":"main","className":"ph-haupt","layout":{"type":"default"}} -->
<main class="wp-block-group ph-haupt"><!-- wp:group {"layout":{"type":"constrained"}} -->
<div class="wp-block-group"><!-- wp:physikalis/werkzeug-kopf /--></div>
<!-- /wp:group -->
<!-- wp:post-content {"className":"ph-werkzeug-flaeche","layout":{"type":"constrained"}} /--></main>
<!-- /wp:group -->
<!-- wp:template-part {"slug":"footer","tagName":"footer"} /-->',
				)
			);
		}
	}
);

/* Eigene Kategorie im Einfügen-Menü */
add_filter(
	'block_categories_all',
	static function ( $kategorien ) {
		$kategorien[] = array(
			'slug'  => 'physikalis-werkzeuge',
			'title' => 'Physikalis-Werkzeuge',
			'icon'  => null,
		);
		return $kategorien;
	}
);
