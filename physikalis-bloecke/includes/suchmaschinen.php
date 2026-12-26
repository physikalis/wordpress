<?php
/**
 * Suchmaschinen fernhalten, solange Inhalte noch durchgesehen werden.
 *
 * Gilt für alle Bausteine, die Übersichten der Reihen, Stufen und Themengebiete und für jede Seite,
 * jedes Werkzeug oder jeden Baustein mit dem Metafeld „physikalis_noindex“ = 1.
 * Wirkung: <meta name="robots" content="noindex, follow">, Kopfzeile X-Robots-Tag und kein Eintrag
 * in der WordPress-Sitemap. Die übrige Seite bleibt für Suchmaschinen offen.
 *
 * Freigeben: Konstante PHYSIKALIS_BAUSTEINE_INDEXIEREN auf true setzen (Plugin-Version) bzw. das
 * Metafeld einzelner Seiten auf 0 stellen.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

if ( ! defined( 'PHYSIKALIS_BAUSTEINE_INDEXIEREN' ) ) {
	define( 'PHYSIKALIS_BAUSTEINE_INDEXIEREN', false );
}

add_action(
	'init',
	static function () {
		foreach ( array( 'page', 'baustein', 'werkzeug' ) as $typ ) {
			register_post_meta(
				$typ,
				'physikalis_noindex',
				array(
					'type'          => 'boolean',
					'single'        => true,
					'default'       => false,
					'show_in_rest'  => true,
					'auth_callback' => static function () {
						return current_user_can( 'edit_posts' );
					},
				)
			);
		}
	},
	20
);

/**
 * Gehört die aktuelle Anfrage zu einem Inhalt, der nicht in Suchmaschinen soll?
 */
function physikalis_noindex_aktuell() {
	if ( ! PHYSIKALIS_BAUSTEINE_INDEXIEREN ) {
		if ( is_singular( 'baustein' ) || is_tax( array( 'reihe', 'stufe', 'gebiet' ) ) ) {
			return true;
		}
	}
	if ( is_singular() ) {
		return (bool) get_post_meta( get_queried_object_id(), 'physikalis_noindex', true );
	}
	return false;
}

add_filter(
	'wp_robots',
	static function ( $robots ) {
		if ( physikalis_noindex_aktuell() ) {
			$robots['noindex'] = true;
			$robots['follow']  = true;
			unset( $robots['max-image-preview'] );
		}
		return $robots;
	}
);

add_action(
	'template_redirect',
	static function () {
		if ( physikalis_noindex_aktuell() && ! headers_sent() ) {
			header( 'X-Robots-Tag: noindex, follow', true );
		}
	}
);

add_filter(
	'wp_sitemaps_post_types',
	static function ( $typen ) {
		if ( ! PHYSIKALIS_BAUSTEINE_INDEXIEREN ) {
			unset( $typen['baustein'] );
		}
		return $typen;
	}
);

add_filter(
	'wp_sitemaps_taxonomies',
	static function ( $taxonomien ) {
		if ( ! PHYSIKALIS_BAUSTEINE_INDEXIEREN ) {
			unset( $taxonomien['reihe'], $taxonomien['stufe'], $taxonomien['gebiet'] );
		}
		return $taxonomien;
	}
);

add_filter(
	'wp_sitemaps_posts_query_args',
	static function ( $args ) {
		$args['meta_query']   = isset( $args['meta_query'] ) ? (array) $args['meta_query'] : array();
		$args['meta_query'][] = array(
			'relation' => 'OR',
			array(
				'key'     => 'physikalis_noindex',
				'compare' => 'NOT EXISTS',
			),
			array(
				'key'     => 'physikalis_noindex',
				'value'   => '1',
				'compare' => '!=',
			),
		);
		return $args;
	}
);
