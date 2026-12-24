<?php
/**
 * App-Ansicht /werkzeuge/<name>/app/: nur das Werkzeug, ohne Kopf und Fuß der Seite,
 * mit Web-App-Manifest („Zum Home-Bildschirm“ startet es wie eine App).
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Ist gerade die App-Ansicht eines Werkzeugs angefragt?
 *
 * @return bool
 */
function physikalis_ist_app_ansicht() {
	global $wp_query;
	return $wp_query && isset( $wp_query->query_vars['app'] ) && is_singular( 'werkzeug' );
}

/**
 * Adresse der App-Ansicht eines Werkzeugs.
 *
 * @param int|WP_Post $post Werkzeug.
 * @return string
 */
function physikalis_app_adresse( $post ) {
	$post = get_post( $post );
	if ( 'publish' !== $post->post_status ) {
		return add_query_arg( array( 'app' => '1' ), get_preview_post_link( $post ) );
	}
	return trailingslashit( get_permalink( $post ) ) . 'app/';
}

add_filter(
	'template_include',
	static function ( $vorlage ) {
		if ( physikalis_ist_app_ansicht() && get_post_meta( get_queried_object_id(), 'physikalis_vollbild', true ) ) {
			show_admin_bar( false );
			return PHYSIKALIS_WERKZEUGE_DIR . 'includes/app-ansicht.php';
		}
		return $vorlage;
	},
	99
);

/* Manifest je Werkzeug: /wp-json/physikalis/v1/app/<id> */
add_action(
	'rest_api_init',
	static function () {
		register_rest_route(
			'physikalis/v1',
			'/app/(?P<id>\d+)',
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'callback'            => static function ( WP_REST_Request $anfrage ) {
					$post = get_post( (int) $anfrage['id'] );
					if ( ! $post || 'werkzeug' !== $post->post_type || 'publish' !== $post->post_status || ! get_post_meta( $post->ID, 'physikalis_vollbild', true ) ) {
						return new WP_Error( 'physikalis_keine_app', 'Keine App', array( 'status' => 404 ) );
					}
					$start  = physikalis_app_adresse( $post );
					$symbol = PHYSIKALIS_WERKZEUGE_URL . 'assets/app-symbol-';
					$titel  = wp_strip_all_tags( get_the_title( $post ) );
					$antwort = new WP_REST_Response(
						array(
							'name'             => $titel . ' – Physikalis',
							'short_name'       => $titel,
							'description'      => wp_strip_all_tags( get_the_excerpt( $post ) ),
							'lang'             => physikalis_wz_sprache( $post ),
							'start_url'        => $start,
							'scope'            => $start,
							'display'          => 'standalone',
							'background_color' => '#FBF8F1',
							'theme_color'      => '#2F3B35',
							'icons'            => array(
								array( 'src' => $symbol . '192.png', 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any maskable' ),
								array( 'src' => $symbol . '512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any maskable' ),
							),
						)
					);
					$antwort->header( 'Content-Type', 'application/manifest+json; charset=utf-8' );
					return $antwort;
				},
			)
		);
	}
);
