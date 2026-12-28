<?php
/**
 * Sprachen, Sprachfelder und Übersetzungsgruppen.
 *
 * Jede Seite, jeder Baustein und jedes Werkzeug trägt zwei Felder:
 * - physikalis_sprache:      "de" (Standard), "en" oder "es"
 * - physikalis_uebersetzung: Gruppenschlüssel; alle Fassungen desselben Inhalts tragen denselben Schlüssel.
 * Beide Felder lassen sich über die REST-Schnittstelle setzen (meta), mit dem Recht „Beiträge bearbeiten“.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Alle Sprachen der Seite. Deutsch steht ohne Präfix in der Adresse.
 *
 * @return array<string,array<string,mixed>>
 */
function physikalis_sprachen() {
	return array(
		'de' => array(
			'name'      => 'Deutsch',
			'kuerzel'   => 'DE',
			'lang'      => 'de-DE',
			'hreflang'  => 'de',
			'locale'    => 'de_DE',
			'praefix'   => '',
			'werkzeuge' => 'werkzeuge',
			'baustein'  => 'baustein',
			'reihe'     => 'reihe',
			'flaggen'   => array( 'de' ),
			'waehlen'   => 'Sprache wählen',
			'fehlt'     => 'noch nicht übersetzt',
		),
		'en' => array(
			'name'      => 'English',
			'kuerzel'   => 'EN',
			'lang'      => 'en-US',
			'hreflang'  => 'en',
			'locale'    => 'en_US',
			'praefix'   => 'en',
			'werkzeuge' => 'tools',
			'baustein'  => 'lesson',
			'reihe'     => 'unit',
			'flaggen'   => array( 'us', 'uk' ), /* USA oben links: das Sternenfeld bleibt immer ganz */
			'waehlen'   => 'Choose language',
			'fehlt'     => 'not translated yet',
		),
		'es' => array(
			'name'      => 'Español',
			'kuerzel'   => 'ES',
			'lang'      => 'es',
			'hreflang'  => 'es',
			'locale'    => 'es_PE',
			'praefix'   => 'es',
			'werkzeuge' => 'herramientas',
			'baustein'  => 'leccion',
			'reihe'     => 'unidad',
			'flaggen'   => array( 'es', 'pe' ),
			'waehlen'   => 'Elegir idioma',
			'fehlt'     => 'aún no traducido',
		),
	);
}

/**
 * Inhaltstypen mit Sprachfeldern.
 *
 * @return string[]
 */
function physikalis_sprach_typen() {
	return array_values( array_filter( array( 'page', 'werkzeug', 'baustein' ), 'post_type_exists' ) );
}

add_action(
	'init',
	static function () {
		$darf = static function () {
			return current_user_can( 'edit_posts' );
		};
		foreach ( physikalis_sprach_typen() as $typ ) {
			register_post_meta(
				$typ,
				'physikalis_sprache',
				array(
					'type'              => 'string',
					'single'            => true,
					'default'           => '',
					'description'       => 'Sprache dieser Fassung: de, en oder es (leer = de bzw. aus der Elternseite /en/ oder /es/).',
					'show_in_rest'      => array(
						'schema' => array(
							'type' => 'string',
							'enum' => array_merge( array( '' ), array_keys( physikalis_sprachen() ) ),
						),
					),
					'sanitize_callback' => static function ( $wert ) {
						$wert = sanitize_key( (string) $wert );
						return isset( physikalis_sprachen()[ $wert ] ) ? $wert : '';
					},
					'auth_callback'     => $darf,
				)
			);
			register_post_meta(
				$typ,
				'physikalis_uebersetzung',
				array(
					'type'              => 'string',
					'single'            => true,
					'default'           => '',
					'description'       => 'Übersetzungsgruppe: gleicher Schlüssel für alle Sprachfassungen desselben Inhalts.',
					'show_in_rest'      => true,
					'sanitize_callback' => 'sanitize_title',
					'auth_callback'     => $darf,
				)
			);
		}
	},
	20
);

/**
 * Sprache eines Eintrags. Ohne Feld: Seiten unter /en/ bzw. /es/ erben die Sprache, sonst Deutsch.
 *
 * @param int|WP_Post|null $post Eintrag.
 * @return string Sprachkürzel.
 */
function physikalis_sprache_von( $post ) {
	$post = get_post( $post );
	if ( ! $post ) {
		return 'de';
	}
	$alle = physikalis_sprachen();
	$s    = (string) get_post_meta( $post->ID, 'physikalis_sprache', true );
	if ( isset( $alle[ $s ] ) ) {
		return $s;
	}
	if ( 'page' === $post->post_type ) {
		$vorfahren = get_post_ancestors( $post );
		$wurzel    = $vorfahren ? get_post( end( $vorfahren ) ) : $post;
		foreach ( $alle as $kuerzel => $sprache ) {
			if ( $sprache['praefix'] && $wurzel && $wurzel->post_name === $sprache['praefix'] ) {
				return $kuerzel;
			}
		}
	}
	return 'de';
}

/**
 * Sprache der gerade angezeigten Seite.
 *
 * @return string Sprachkürzel.
 */
function physikalis_aktuelle_sprache() {
	if ( is_admin() && ! wp_doing_ajax() ) {
		return 'de';
	}
	if ( did_action( 'wp' ) && ( is_singular() || is_page() ) ) {
		return physikalis_sprache_von( get_queried_object_id() );
	}
	/* Suche: die Sprache steht als Feld im Suchformular (?s=…&sprache=en). */
	if ( isset( $_GET['s'], $_GET['sprache'] ) && is_string( $_GET['sprache'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		$s = sanitize_key( $_GET['sprache'] ); // phpcs:ignore WordPress.Security
		if ( isset( physikalis_sprachen()[ $s ] ) ) {
			return $s;
		}
	}
	/* Ohne einzelnen Eintrag (z. B. Reihe, 404): erstes Pfadstück nach der Startadresse. */
	$start = trailingslashit( (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH ) );
	$pfad  = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '/', PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	if ( 0 === strpos( $pfad, $start ) ) {
		$pfad = substr( $pfad, strlen( $start ) );
	}
	$erstes = strtok( trim( $pfad, '/' ), '/' );
	foreach ( physikalis_sprachen() as $kuerzel => $sprache ) {
		if ( $sprache['praefix'] && $erstes === $sprache['praefix'] ) {
			return $kuerzel;
		}
	}
	return 'de';
}

/**
 * Alle Sprachfassungen eines Eintrags (gleiche Übersetzungsgruppe).
 *
 * @param int|WP_Post $post         Eintrag.
 * @param bool        $auch_entwurf Auch unveröffentlichte Fassungen.
 * @return array<string,WP_Post> Sprachkürzel => Eintrag; der Eintrag selbst steht immer darin.
 */
function physikalis_uebersetzungen( $post, $auch_entwurf = false ) {
	$post = get_post( $post );
	if ( ! $post ) {
		return array();
	}
	$liste  = array( physikalis_sprache_von( $post ) => $post );
	$gruppe = (string) get_post_meta( $post->ID, 'physikalis_uebersetzung', true );
	if ( '' === $gruppe ) {
		return $liste;
	}
	$andere = get_posts(
		array(
			'post_type'        => physikalis_sprach_typen(),
			'post_status'      => $auch_entwurf ? array( 'publish', 'draft', 'pending', 'future', 'private' ) : 'publish',
			'posts_per_page'   => 30,
			'no_found_rows'    => true,
			'suppress_filters' => false,
			'meta_key'         => 'physikalis_uebersetzung', // phpcs:ignore WordPress.DB.SlowDBQuery
			'meta_value'       => $gruppe, // phpcs:ignore WordPress.DB.SlowDBQuery
			'post__not_in'     => array( $post->ID ),
		)
	);
	foreach ( $andere as $p ) {
		$s = physikalis_sprache_von( $p );
		if ( ! isset( $liste[ $s ] ) ) {
			$liste[ $s ] = $p;
		}
	}
	return $liste;
}

/**
 * Startseite einer Sprache (/ bzw. die veröffentlichte Seite /en/, /es/).
 *
 * @param string $kuerzel Sprachkürzel.
 * @return string|null Adresse oder null, wenn es sie noch nicht gibt.
 */
function physikalis_sprach_start( $kuerzel ) {
	$sprache = physikalis_sprachen()[ $kuerzel ] ?? null;
	if ( ! $sprache ) {
		return null;
	}
	if ( ! $sprache['praefix'] ) {
		return home_url( '/' );
	}
	$seite = get_page_by_path( $sprache['praefix'] );
	return ( $seite && 'publish' === $seite->post_status ) ? get_permalink( $seite ) : null;
}

/**
 * Übersichtsseite der Werkzeuge in einer Sprache (/werkzeuge/, /en/tools/, /es/herramientas/).
 *
 * @param string $kuerzel Sprachkürzel.
 * @return WP_Post|null
 */
function physikalis_werkzeug_uebersicht_seite( $kuerzel ) {
	$sprache = physikalis_sprachen()[ $kuerzel ] ?? physikalis_sprachen()['de'];
	$pfad    = ltrim( $sprache['praefix'] . '/' . $sprache['werkzeuge'], '/' );
	return get_page_by_path( $pfad ) ?: null;
}

/**
 * Adressen der angezeigten Seite in allen Sprachen, in denen es sie gibt (Einträge und Reihen).
 *
 * @return array<string,string> Sprachkürzel => Adresse.
 */
function physikalis_fassungen_adressen() {
	static $liste = null;
	if ( null !== $liste ) {
		return $liste;
	}
	$liste = array();
	$ziel  = get_queried_object();
	if ( is_singular() && $ziel instanceof WP_Post && 'publish' === $ziel->post_status ) {
		$liste = array_map( 'get_permalink', physikalis_uebersetzungen( $ziel ) );
	} elseif ( is_tax( 'reihe' ) && $ziel instanceof WP_Term && function_exists( 'physikalis_bausteine' ) ) {
		foreach ( array_keys( physikalis_sprachen() ) as $kuerzel ) {
			if ( physikalis_reihe_hat_sprache( $ziel->term_id, $kuerzel ) ) {
				$liste[ $kuerzel ] = physikalis_reihe_adresse( $ziel, $kuerzel );
			}
		}
	}
	return $liste;
}

/**
 * Eigene Adresse einer deutschen Seite (z. B. "/optik/") in einer anderen Sprache.
 *
 * @param string $pfad    Pfad der deutschen Seite.
 * @param string $kuerzel Zielsprache.
 * @return string|null Pfad der übersetzten Seite oder null, wenn es sie nicht gibt.
 */
function physikalis_pfad_in_sprache( $pfad, $kuerzel ) {
	static $merker = array();
	if ( 'de' === $kuerzel ) {
		return $pfad;
	}
	$name = trim( $pfad, '/' );
	if ( ! array_key_exists( $kuerzel . '|' . $name, $merker ) ) {
		$ziel = null;
		if ( '' === $name ) {
			$ziel = physikalis_sprach_start( $kuerzel );
		} else {
			$seite    = get_page_by_path( $name );
			$fassung  = $seite ? physikalis_uebersetzungen( $seite ) : array();
			$ziel     = isset( $fassung[ $kuerzel ] ) ? get_permalink( $fassung[ $kuerzel ] ) : null;
		}
		$merker[ $kuerzel . '|' . $name ] = $ziel ? wp_make_link_relative( $ziel ) : null;
	}
	return $merker[ $kuerzel . '|' . $name ];
}

/**
 * Bedingung „in dieser Sprache“ für meta_query (Deutsch auch ohne Feld).
 */
function physikalis_sprache_bedingung( $kuerzel ) {
	$gleich = array(
		'key'   => 'physikalis_sprache',
		'value' => $kuerzel,
	);
	if ( 'de' !== $kuerzel ) {
		return $gleich;
	}
	return array(
		'relation' => 'OR',
		array(
			'key'     => 'physikalis_sprache',
			'compare' => 'NOT EXISTS',
		),
		array(
			'key'     => 'physikalis_sprache',
			'value'   => array( '', 'de' ),
			'compare' => 'IN',
		),
	);
}

/* Suche und Reihen-Archive (auch ihre Feeds): nur Treffer in der Sprache der Seite. */
add_action(
	'pre_get_posts',
	static function ( $abfrage ) {
		if ( is_admin() || ! $abfrage->is_main_query() || ! ( $abfrage->is_search() || $abfrage->is_tax( array( 'reihe', 'stufe', 'gebiet' ) ) ) ) {
			return;
		}
		$bedingung   = (array) $abfrage->get( 'meta_query' );
		$bedingung[] = physikalis_sprache_bedingung( physikalis_aktuelle_sprache() );
		$abfrage->set( 'meta_query', array_filter( $bedingung ) );
	}
);
