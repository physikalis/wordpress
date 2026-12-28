<?php
/**
 * Sprache der Seite nach außen: lang-Attribut, hreflang-Verweise und WordPress-Sprache. Menü, Kopf- und Fußzeile: vorlagen.php.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/* <html lang="…"> der angezeigten Fassung */
add_filter(
	'language_attributes',
	static function ( $ausgabe ) {
		if ( is_admin() ) {
			return $ausgabe;
		}
		$kuerzel = physikalis_aktuelle_sprache();
		if ( 'de' === $kuerzel ) {
			return $ausgabe;
		}
		$lang = esc_attr( physikalis_sprachen()[ $kuerzel ]['lang'] );
		return preg_match( '/lang="[^"]*"/', $ausgabe ) ? preg_replace( '/lang="[^"]*"/', 'lang="' . $lang . '"', $ausgabe ) : trim( $ausgabe . ' lang="' . $lang . '"' );
	}
);

/* WordPress-eigene Texte (z. B. „Menü öffnen“) in der Sprache der Seite, sofern das Sprachpaket da ist. */
add_action(
	'wp',
	static function () {
		if ( is_admin() ) {
			return;
		}
		$kuerzel = physikalis_aktuelle_sprache();
		if ( 'de' === $kuerzel ) {
			return;
		}
		$locale = physikalis_sprachen()[ $kuerzel ]['locale'];
		if ( 'en_US' === $locale || in_array( $locale, get_available_languages(), true ) ) {
			switch_to_locale( $locale );
		}
	}
);

/*
 * Ohne Sprachpaket (Spanisch): die WordPress-Texte, die auf den Seiten sichtbar sind, selbst übersetzen.
 * Früh eingehängt, weil Theme-Muster (z. B. die 404-Seite) schon vor „wp“ übersetzt werden.
 */
function physikalis_eigene_uebersetzung( $uebersetzung, $text, $bereich ) {
		static $eigene = array(
			'es' => array(
				'Open menu'       => 'Abrir menú',
				'Close menu'      => 'Cerrar menú',
				'Menu'            => 'Menú',
				'Submenu'         => 'Submenú',
				'Search'          => 'Buscar',
				'Skip to content' => 'Saltar al contenido',
				'%1$s %2$s Feed'  => '%1$s %2$s Feed',
				'%1$s %2$s Comments Feed' => '%1$s %2$s Feed de comentarios',
				'Type here...'    => 'Escribe aquí…',
				'Search results'  => 'Resultados de la búsqueda',
				'Search results for: "%s"' => 'Resultados de la búsqueda: «%s»',
				'Search Results for &#8220;%s&#8221;' => 'Resultados de la búsqueda: «%s»',
				'Previous Page'   => 'Página anterior',
				'Next Page'       => 'Página siguiente',
				'Read more'       => 'Leer más',
				'Page not found'  => 'Página no encontrada',
				"The page you are looking for doesn't exist, or it has been moved. Please try searching using the form below." => 'La página que buscas no existe o se ha movido. Prueba a buscarla con el formulario de abajo.',
				'Small totara tree on ridge above Long Point' => 'Pequeño árbol totara en la cresta sobre Long Point',
			),
		);
		if ( ! isset( $eigene['es'][ $text ] ) || ! in_array( $bereich, array( 'default', 'twentytwentyfive' ), true ) || is_admin() || ! function_exists( 'physikalis_aktuelle_sprache' ) ) {
			return $uebersetzung;
		}
		$kuerzel = physikalis_aktuelle_sprache();
		if ( empty( $eigene[ $kuerzel ] ) || in_array( physikalis_sprachen()[ $kuerzel ]['locale'], get_available_languages(), true ) ) {
			return $uebersetzung;
		}
		return $eigene[ $kuerzel ][ $text ];
}
add_filter( 'gettext', 'physikalis_eigene_uebersetzung', 10, 3 );
add_filter(
	'gettext_with_context',
	static function ( $uebersetzung, $text, $kontext, $bereich ) {
		return physikalis_eigene_uebersetzung( $uebersetzung, $text, $bereich );
	},
	10,
	4
);

/* hreflang: alle veröffentlichten Fassungen einer Seite oder Reihe, x-default = deutsche Fassung */
add_action(
	'wp_head',
	static function () {
		$adressen = physikalis_fassungen_adressen();
		if ( count( $adressen ) < 2 ) {
			return;
		}
		foreach ( physikalis_sprachen() as $kuerzel => $sprache ) {
			if ( isset( $adressen[ $kuerzel ] ) ) {
				printf( '<link rel="alternate" hreflang="%s" href="%s">' . "\n", esc_attr( $sprache['hreflang'] ), esc_url( $adressen[ $kuerzel ] ) );
			}
		}
		if ( isset( $adressen['de'] ) ) {
			printf( '<link rel="alternate" hreflang="x-default" href="%s">' . "\n", esc_url( $adressen['de'] ) );
		}
	},
	2
);

/* Startseiten /en/ und /es/: Titel wie die deutsche Startseite „Name – Untertitel“ statt doppeltem Namen */
add_filter(
	'document_title_parts',
	static function ( $teile ) {
		if ( is_page() && 'start' === get_post_meta( get_queried_object_id(), 'physikalis_uebersetzung', true ) && ! is_front_page() ) {
			$unter = array(
				'en' => 'All about physics at school',
				'es' => 'Todo sobre la física en el colegio',
			);
			$teile = array(
				'title'   => get_bloginfo( 'name', 'display' ),
				'tagline' => $unter[ physikalis_aktuelle_sprache() ] ?? get_bloginfo( 'description', 'display' ),
			);
		}
		return $teile;
	}
);

/* Feed-Verweis der Reihen im Seitenkopf trägt den deutschen Namen „Reihe“: auf Englisch und Spanisch weglassen */
add_filter(
	'feed_links_extra_show_tax_feed',
	static function ( $zeigen ) {
		return 'de' === physikalis_aktuelle_sprache() ? $zeigen : false;
	}
);
