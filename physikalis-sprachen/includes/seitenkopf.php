<?php
/**
 * Sprache der Seite nach außen: lang-Attribut, hreflang-Verweise, WordPress-Sprache und Menü je Sprache.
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

/* hreflang: alle veröffentlichten Fassungen, x-default = deutsche Fassung */
add_action(
	'wp_head',
	static function () {
		if ( ! is_singular() ) {
			return;
		}
		$post = get_queried_object();
		if ( ! $post || 'publish' !== $post->post_status ) {
			return;
		}
		$fassungen = physikalis_uebersetzungen( $post );
		if ( count( $fassungen ) < 2 ) {
			return;
		}
		$alle = physikalis_sprachen();
		foreach ( $alle as $kuerzel => $sprache ) {
			if ( isset( $fassungen[ $kuerzel ] ) ) {
				printf( '<link rel="alternate" hreflang="%s" href="%s">' . "\n", esc_attr( $sprache['hreflang'] ), esc_url( get_permalink( $fassungen[ $kuerzel ] ) ) );
			}
		}
		if ( isset( $fassungen['de'] ) ) {
			printf( '<link rel="alternate" hreflang="x-default" href="%s">' . "\n", esc_url( get_permalink( $fassungen['de'] ) ) );
		}
	},
	2
);

/**
 * Hauptmenü je Sprache (Deutsch steht im Theme). Solange der Physikteil nicht übersetzt ist,
 * führt das Menü zu den Werkzeugen und zum deutschen Physikteil.
 *
 * @return array<string,string> Sprachkürzel => Block-Markup der Menüeinträge.
 */
function physikalis_sprach_menues() {
	return array(
		'en' => '<!-- wp:navigation-link {"label":"Tools","url":"/en/tools/","kind":"custom"} /-->
<!-- wp:navigation-link {"label":"Physics (in German)","url":"/","kind":"custom"} /-->',
		'es' => '<!-- wp:navigation-link {"label":"Herramientas","url":"/es/herramientas/","kind":"custom"} /-->
<!-- wp:navigation-link {"label":"Física (en alemán)","url":"/","kind":"custom"} /-->',
	);
}

/* Das Hauptmenü des Themes (Klasse ph-hauptmenue) gegen das Menü der Seitensprache tauschen. */
add_filter(
	'render_block_core/navigation',
	static function ( $html, $block ) {
		$klassen = ' ' . ( $block['attrs']['className'] ?? '' ) . ' ';
		if ( false === strpos( $klassen, ' ph-hauptmenue ' ) || is_admin() ) {
			return $html;
		}
		$kuerzel = physikalis_aktuelle_sprache();
		$menues  = physikalis_sprach_menues();
		if ( ! isset( $menues[ $kuerzel ] ) ) {
			return $html;
		}
		$attrs              = $block['attrs'];
		$attrs['className'] = 'ph-hauptmenue-sprache';
		unset( $attrs['ref'] );
		return do_blocks( '<!-- wp:navigation ' . serialize_block_attributes( $attrs ) . ' -->' . "\n" . $menues[ $kuerzel ] . "\n" . '<!-- /wp:navigation -->' );
	},
	10,
	2
);

/* Fußzeile des Themes in der Sprache der Seite. Datenschutz, Impressum und die Lima-Seite gibt es nur auf Deutsch (hreflang="de"). */
add_filter(
	'render_block_core/template-part',
	static function ( $html, $block ) {
		if ( is_admin() || 'footer' !== ( $block['attrs']['slug'] ?? '' ) ) {
			return $html;
		}
		$texte = array(
			'en' => array(
				'Inhalte: '                => 'Content: ',
				'Programmcode: GPL-3.0'    => 'Program code: GPL-3.0',
				'>Lizenz und Nutzung<'     => '>License and use<',
				'>Datenschutz<'            => '>Privacy policy<',
				'>Impressum<'              => '>Legal notice<',
				'>Für die DS Lima<'        => '>For DS Lima<',
				'by-nc-sa/4.0/deed.de'     => 'by-nc-sa/4.0/deed.en',
			),
			'es' => array(
				'Inhalte: '                => 'Contenidos: ',
				'Programmcode: GPL-3.0'    => 'Código: GPL-3.0',
				'>Lizenz und Nutzung<'     => '>Licencia y uso<',
				'>Datenschutz<'            => '>Protección de datos<',
				'>Impressum<'              => '>Aviso legal<',
				'>Für die DS Lima<'        => '>Para la DS Lima<',
				'by-nc-sa/4.0/deed.de'     => 'by-nc-sa/4.0/deed.es',
			),
		);
		$kuerzel = physikalis_aktuelle_sprache();
		if ( empty( $texte[ $kuerzel ] ) ) {
			return $html;
		}
		foreach ( array( '/lizenz/', '/datenschutzerklaerung/', '/impressum/', '/lima/' ) as $ziel ) {
			$html = str_replace( 'href="' . $ziel . '"', 'href="' . $ziel . '" hreflang="de"', $html );
		}
		return strtr( $html, $texte[ $kuerzel ] );
	},
	10,
	2
);
