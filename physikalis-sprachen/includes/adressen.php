<?php
/**
 * Adressen der Sprachfassungen.
 *
 * Seiten: ergeben sich aus der Seitenhierarchie (Elternseite /en/ bzw. /es/).
 * Werkzeuge: /werkzeuge/<name>/ (de), /en/tools/<name>/, /es/herramientas/<name>/;
 * Unterwerkzeuge (z. B. Artikel zu einem Werkzeug) hängen den Pfad an: /en/tools/<werkzeug>/<artikel>/.
 * Lernseiten: /baustein/<name>/ (de), /en/lesson/<name>/, /es/leccion/<name>/; Reihen: /reihe/…, /en/unit/…, /es/unidad/….
 * Ruft jemand ein Werkzeug oder eine Lernseite unter der falschen Sprachadresse auf, leitet die Seite dauerhaft um.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Umschreibregeln für Werkzeuge in Sprachen mit Präfix (Muster => Ziel).
 *
 * @return array<string,string>
 */
function physikalis_sprachen_regeln() {
	$regeln = array();
	foreach ( physikalis_sprachen() as $sprache ) {
		if ( ! $sprache['praefix'] ) {
			continue;
		}
		$basis = preg_quote( $sprache['praefix'] . '/' . $sprache['werkzeuge'], '#' );
		/* Gleiches Schema wie die Kernregeln für hierarchische Inhaltstypen mit Endpunkt „app“. */
		$regeln[ '^' . $basis . '/(.+?)/app(/(.*))?/?$' ] = 'index.php?werkzeug=$matches[1]&app=$matches[3]';
		$regeln[ '^' . $basis . '/(.+?)/?$' ]             = 'index.php?werkzeug=$matches[1]';
		/* Lernseiten und Reihen: /en/lesson/<name>/, /en/unit/<name>/ bzw. /es/leccion/…, /es/unidad/… */
		$regeln[ '^' . preg_quote( $sprache['praefix'] . '/' . $sprache['baustein'], '#' ) . '/([^/]+)/?$' ] = 'index.php?baustein=$matches[1]';
		$basis = preg_quote( $sprache['praefix'] . '/' . $sprache['reihe'], '#' );
		foreach ( physikalis_begriffe()['reihe'] as $slug => $angaben ) {
			$regeln[ '^' . $basis . '/' . preg_quote( $angaben[ $sprache['praefix'] ][2] ?? $slug, '#' ) . '/?$' ] = 'index.php?reihe=' . $slug;
		}
		$regeln[ '^' . $basis . '/([^/]+)/?$' ] = 'index.php?reihe=$matches[1]';
	}
	return $regeln;
}

/* Früh anmelden, damit auch ein Neuaufbau durch andere Plugins (Priorität 10) die Regeln enthält. */
add_action(
	'init',
	static function () {
		foreach ( physikalis_sprachen_regeln() as $muster => $ziel ) {
			add_rewrite_rule( $muster, $ziel, 'top' );
		}
	},
	5
);

/* Regeln einmal je Version neu aufbauen (der Aktivierungs-Hook läuft beim Ersetzen nicht). */
add_action(
	'init',
	static function () {
		if ( get_option( 'physikalis_sprachen_regeln' ) !== PHYSIKALIS_SPRACHEN_VERSION ) {
			flush_rewrite_rules( false );
			update_option( 'physikalis_sprachen_regeln', PHYSIKALIS_SPRACHEN_VERSION, false );
		}
	},
	99
);

/**
 * Pfad eines Werkzeugs samt Eltern, z. B. "eierkocher/wie-lange-kocht-ein-ei".
 *
 * @param WP_Post $post      Werkzeug.
 * @param bool    $leavename Platzhalter statt eigenem Namen (Permalink-Bearbeitung im Editor).
 * @return string
 */
function physikalis_werkzeug_pfad( $post, $leavename = false ) {
	$teile = array( $leavename ? '%werkzeug%' : $post->post_name );
	foreach ( get_post_ancestors( $post ) as $id ) {
		$eltern = get_post( $id );
		if ( $eltern ) {
			array_unshift( $teile, $eltern->post_name );
		}
	}
	return implode( '/', $teile );
}

add_filter(
	'post_type_link',
	static function ( $link, $post, $leavename, $sample ) {
		if ( ! in_array( $post->post_type, array( 'werkzeug', 'baustein' ), true ) || '' === $post->post_name ) {
			return $link;
		}
		$sprache = physikalis_sprachen()[ physikalis_sprache_von( $post ) ];
		if ( ! $sprache['praefix'] ) {
			return $link;
		}
		/* Entwürfe behalten die Vorschau-Adresse (?post_type=werkzeug&p=…), wie im Kern. */
		if ( ! $sample && in_array( $post->post_status, array( 'draft', 'pending', 'auto-draft', 'future' ), true ) ) {
			return $link;
		}
		if ( 'baustein' === $post->post_type ) {
			return home_url( user_trailingslashit( $sprache['praefix'] . '/' . $sprache['baustein'] . '/' . ( $leavename ? '%baustein%' : $post->post_name ) ) );
		}
		return home_url( user_trailingslashit( $sprache['praefix'] . '/' . $sprache['werkzeuge'] . '/' . physikalis_werkzeug_pfad( $post, $leavename ) ) );
	},
	10,
	4
);

/* Falsche Sprachadresse eines Werkzeugs oder einer Lernseite → dauerhaft auf die richtige umleiten. */
add_action(
	'template_redirect',
	static function () {
		if ( ! is_singular( array( 'werkzeug', 'baustein' ) ) || is_preview() ) {
			return;
		}
		$post = get_queried_object();
		if ( ! $post || 'publish' !== $post->post_status ) {
			return;
		}
		$soll = wp_parse_url( get_permalink( $post ), PHP_URL_PATH );
		if ( isset( $GLOBALS['wp_query']->query_vars['app'] ) ) {
			$soll = trailingslashit( $soll ) . 'app/';
		}
		$ist = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
		if ( untrailingslashit( strtolower( rawurldecode( $ist ) ) ) === untrailingslashit( strtolower( rawurldecode( $soll ) ) ) ) {
			return;
		}
		$ziel  = preg_replace( '#^(https?://[^/]+).*$#', '$1', home_url() ) . $soll;
		$frage = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_QUERY ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
		if ( '' !== $frage ) {
			$ziel .= '?' . $frage;
		}
		wp_safe_redirect( $ziel, 301 );
		exit;
	},
	5
);

/* Die Kern-Weiterleitung soll Werkzeug-Adressen in Ruhe lassen (das erledigt die Regel oben). */
add_filter(
	'redirect_canonical',
	static function ( $ziel ) {
		return is_singular( array( 'werkzeug', 'baustein' ) ) ? false : $ziel;
	}
);
