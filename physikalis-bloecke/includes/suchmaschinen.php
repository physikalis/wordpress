<?php
/**
 * Suchmaschinen fernhalten, solange Inhalte noch durchgesehen werden.
 *
 * Gilt für alle Reihen ohne den Schalter „Für Suchmaschinen freigeben“ (Bausteine → Reihen) samt ihren
 * Bausteinen, für die Archive der Stufen und Themengebiete und für jede Seite, jedes Werkzeug oder
 * jeden Baustein mit dem Metafeld „physikalis_noindex“ = 1.
 * Wirkung: <meta name="robots" content="noindex, follow">, Kopfzeile X-Robots-Tag und kein Eintrag
 * in der WordPress-Sitemap. Die übrige Seite bleibt für Suchmaschinen offen.
 *
 * Freigeben: Haken in der Reihe setzen (Metafeld „physikalis_freigegeben“). Ein Baustein ist nur frei,
 * wenn alle seine Reihen frei sind. PHYSIKALIS_BAUSTEINE_INDEXIEREN = true gibt alles auf einmal frei.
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
 * IDs der Reihen, die für Suchmaschinen freigegeben ($frei = true) bzw. noch gesperrt sind.
 */
function physikalis_reihen_nach_freigabe( $frei ) {
	$ids = get_terms(
		array(
			'taxonomy'   => 'reihe',
			'hide_empty' => false,
			'fields'     => 'ids',
		)
	);
	return array_values(
		array_filter(
			is_wp_error( $ids ) ? array() : $ids,
			static function ( $id ) use ( $frei ) {
				return $frei === (bool) get_term_meta( $id, 'physikalis_freigegeben', true );
			}
		)
	);
}

/**
 * Gehört die aktuelle Anfrage zu einem Inhalt, der nicht in Suchmaschinen soll?
 */
function physikalis_noindex_aktuell() {
	if ( ! PHYSIKALIS_BAUSTEINE_INDEXIEREN ) {
		if ( is_tax( array( 'stufe', 'gebiet' ) ) ) {
			return true;
		}
		if ( is_tax( 'reihe' ) && ! get_term_meta( get_queried_object_id(), 'physikalis_freigegeben', true ) ) {
			return true;
		}
		if ( is_singular( 'baustein' ) ) {
			$reihen = wp_get_post_terms( get_queried_object_id(), 'reihe', array( 'fields' => 'ids' ) );
			if ( is_wp_error( $reihen ) || ! $reihen || array_diff( $reihen, physikalis_reihen_nach_freigabe( true ) ) ) {
				return true;
			}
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
		if ( ! PHYSIKALIS_BAUSTEINE_INDEXIEREN && ! physikalis_reihen_nach_freigabe( true ) ) {
			unset( $typen['baustein'] );
		}
		return $typen;
	}
);

add_filter(
	'wp_sitemaps_taxonomies',
	static function ( $taxonomien ) {
		if ( ! PHYSIKALIS_BAUSTEINE_INDEXIEREN ) {
			unset( $taxonomien['stufe'], $taxonomien['gebiet'] );
			if ( ! physikalis_reihen_nach_freigabe( true ) ) {
				unset( $taxonomien['reihe'] );
			}
		}
		return $taxonomien;
	}
);

add_filter(
	'wp_sitemaps_taxonomies_query_args',
	static function ( $args, $taxonomie ) {
		if ( 'reihe' === $taxonomie && ! PHYSIKALIS_BAUSTEINE_INDEXIEREN ) {
			$args['include'] = physikalis_reihen_nach_freigabe( true );
		}
		return $args;
	},
	10,
	2
);

add_filter(
	'wp_sitemaps_posts_query_args',
	static function ( $args, $typ ) {
		if ( 'baustein' === $typ && ! PHYSIKALIS_BAUSTEINE_INDEXIEREN ) {
			$args['tax_query'] = array(
				'relation' => 'AND',
				array(
					'taxonomy' => 'reihe',
					'terms'    => physikalis_reihen_nach_freigabe( true ),
				),
			);
			$gesperrt = physikalis_reihen_nach_freigabe( false );
			if ( $gesperrt ) {
				$args['tax_query'][] = array(
					'taxonomy' => 'reihe',
					'terms'    => $gesperrt,
					'operator' => 'NOT IN',
				);
			}
		}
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
	},
	10,
	2
);
