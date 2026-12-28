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
			if ( ! headers_sent() ) {
				header( 'Cache-Control: no-cache' ); // installierte Web-Apps laden beim Start immer die aktuelle Fassung
			}
			return PHYSIKALIS_WERKZEUGE_DIR . 'includes/app-ansicht.php';
		}
		return $vorlage;
	},
	99
);

/**
 * Ordnername des Werkzeugs, das in einem Beitrag steckt (erster Block aus werkzeuge/).
 *
 * @param int|WP_Post $post Werkzeug.
 * @return string Leer, wenn es keins gibt.
 */
function physikalis_werkzeug_name( $post ) {
	$post = get_post( $post );
	foreach ( parse_blocks( $post ? $post->post_content : '' ) as $block ) {
		if ( 0 === strpos( (string) $block['blockName'], 'physikalis/' ) ) {
			$name = sanitize_key( substr( $block['blockName'], 11 ) );
			if ( is_file( PHYSIKALIS_WERKZEUGE_DIR . 'werkzeuge/' . $name . '/block.json' ) ) {
				return $name;
			}
		}
	}
	return '';
}

/**
 * App-Symbol eines Werkzeugs: das eigene Logo (werkzeuge/<name>/app-symbol-<größe>.png), sonst das der Webseite.
 *
 * @param int|WP_Post $post    Werkzeug.
 * @param int         $groesse 180, 192 oder 512.
 * @return string
 */
function physikalis_app_symbol( $post, $groesse ) {
	$datei = 'assets/app-symbol-' . (int) $groesse . '.png';
	$name  = physikalis_werkzeug_name( $post );
	$eigen = 'werkzeuge/' . $name . '/app-symbol-' . (int) $groesse . '.png';
	if ( $name && is_file( PHYSIKALIS_WERKZEUGE_DIR . $eigen ) ) {
		$datei = $eigen;
	}
	// Kennung aus dem Bild selbst: ändert sich nur mit dem Logo, nicht mit jeder Plugin-Version.
	return add_query_arg( 'ver', substr( (string) md5_file( PHYSIKALIS_WERKZEUGE_DIR . $datei ), 0, 8 ), PHYSIKALIS_WERKZEUGE_URL . $datei );
}

/**
 * Fassung der App-Ansicht. Ändert sie sich, legt offline.js einen neuen Speicher an.
 *
 * @return string
 */
function physikalis_app_fassung() {
	return (string) apply_filters( 'physikalis_app_fassung', 'w-' . PHYSIKALIS_WERKZEUGE_VERSION );
}

/* App-Ansicht: jedes Werkzeug startet nach dem ersten Mal auch ohne Internet (assets/offline.js, assets/sw.js).
   Was die Seite selbst lädt, wird von allein gespeichert. Dateien, die ein Werkzeug erst später nachlädt,
   meldet seine render.php über den Filter physikalis_offline an (dateien, bereiche, timer). */
add_action(
	'wp_enqueue_scripts',
	static function () {
		if ( ! physikalis_ist_app_ansicht() || ! physikalis_ist_app_werkzeug() ) {
			return;
		}
		$name = physikalis_werkzeug_name( get_queried_object_id() );
		if ( ! $name ) {
			return;
		}
		$daten = apply_filters(
			'physikalis_offline',
			array(
				'sw'       => home_url( '/?physikalis_sw=' . $name, 'relative' ),
				'fassung'  => physikalis_app_fassung(),
				'bereiche' => array(),
				'dateien'  => array(),
				'timer'    => '',
			)
		);
		wp_enqueue_script( 'physikalis-werkzeuge-offline', PHYSIKALIS_WERKZEUGE_URL . 'assets/offline.js', array(), PHYSIKALIS_WERKZEUGE_VERSION, array( 'in_footer' => true ) );
		wp_add_inline_script( 'physikalis-werkzeuge-offline', 'window.physikalisOffline = ' . wp_json_encode( $daten ) . ';', 'before' );
	}
);

/**
 * Ist die angefragte Seite ein veröffentlichtes Werkzeug, das es als Web-App gibt?
 *
 * @return bool
 */
function physikalis_ist_app_werkzeug() {
	return is_singular( 'werkzeug' ) && 'publish' === get_post_status( get_queried_object_id() ) && get_post_meta( get_queried_object_id(), 'physikalis_vollbild', true );
}

/* Manifest, Name und Symbol schon auf der Werkzeugseite: So lässt sich die App direkt von dort installieren. */
add_action(
	'wp_head',
	static function () {
		if ( ! physikalis_ist_app_werkzeug() ) {
			return;
		}
		$id = get_queried_object_id();
		printf(
			'<link rel="manifest" href="%s">' . "\n" . '<meta name="apple-mobile-web-app-title" content="%s">' . "\n" . '<link rel="apple-touch-icon" href="%s">' . "\n",
			esc_url( rest_url( 'physikalis/v1/app/' . $id ) ),
			esc_attr( wp_strip_all_tags( get_the_title( $id ) ) ),
			esc_url( physikalis_app_symbol( $id, 180 ) )
		);
	},
	5
);

/* Das Symbol der Webseite würde auf iPhone und iPad sonst mit dem App-Logo konkurrieren. */
add_filter(
	'site_icon_meta_tags',
	static function ( $tags ) {
		if ( ! physikalis_ist_app_werkzeug() ) {
			return $tags;
		}
		return array_filter(
			$tags,
			static function ( $tag ) {
				return false === strpos( $tag, 'apple-touch-icon' );
			}
		);
	}
);

/* Service Worker eines Werkzeugs: /?physikalis_sw=<name>. Unter der Hauptadresse darf er für App-Ansicht und
   Werkzeugdateien gelten; die sonst nötige Kopfzeile Service-Worker-Allowed lässt der Webserver bei .js-Dateien weg. */
add_action(
	'init',
	static function () {
		if ( empty( $_GET['physikalis_sw'] ) || ! is_string( $_GET['physikalis_sw'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		$datei = PHYSIKALIS_WERKZEUGE_DIR . 'assets/sw.js';
		if ( ! is_file( PHYSIKALIS_WERKZEUGE_DIR . 'werkzeuge/' . sanitize_key( $_GET['physikalis_sw'] ) . '/block.json' ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			status_header( 404 );
			exit;
		}
		header( 'Content-Type: text/javascript; charset=utf-8' );
		header( 'Cache-Control: no-cache' );
		header( 'X-Content-Type-Options: nosniff' );
		readfile( $datei ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		exit;
	}
);

/* /cardfold/fassung.json: Prüfsummen der aktuellen Leser-Fassung. Die Web-App auf GitHub vergleicht sie vor jeder
   Aktualisierung mit ihren eigenen. Die Datei kommt unverändert aus dem Cardfold-Bau; ohne sie bleibt es beim 404. */
add_action(
	'init',
	static function () {
		$pfad  = isset( $_SERVER['REQUEST_URI'] ) ? strtok( (string) wp_unslash( $_SERVER['REQUEST_URI'] ), '?' ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- nur Vergleich
		$datei = PHYSIKALIS_WERKZEUGE_DIR . 'werkzeuge/cardfold-leser/dateien/fassung.json';
		if ( '/cardfold/fassung.json' !== $pfad || ! is_readable( $datei ) ) {
			return;
		}
		header( 'Content-Type: application/json; charset=utf-8' );
		header( 'Access-Control-Allow-Origin: *' );
		header( 'Cache-Control: max-age=60' );
		header( 'X-Content-Type-Options: nosniff' );
		header( 'X-Robots-Tag: noindex' );
		readfile( $datei ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		exit;
	}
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
					$titel  = wp_strip_all_tags( get_the_title( $post ) );
					$antwort = new WP_REST_Response(
						array(
							'name'             => $titel . ' – Physikalis',
							'short_name'       => $titel,
							'description'      => wp_strip_all_tags( get_the_excerpt( $post ) ),
							'lang'             => physikalis_wz_sprache( $post ),
							'id'               => $start,
							'start_url'        => $start,
							'scope'            => trailingslashit( get_permalink( $post ) ), // Werkzeugseite und App-Ansicht
							'display'          => 'standalone',
							'background_color' => '#FBF8F1',
							'theme_color'      => '#2F3B35',
							'icons'            => array(
								array( 'src' => physikalis_app_symbol( $post, 192 ), 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any maskable' ),
								array( 'src' => physikalis_app_symbol( $post, 512 ), 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any maskable' ),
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
