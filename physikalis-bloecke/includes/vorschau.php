<?php
/**
 * Kurzbeschreibung und Vorschaubild für Suchmaschinen und geteilte Links (Teams, WhatsApp, Mastodon …).
 * Nur eigene Texte der Seite: Auszug, Beschreibung der Reihe oder der erste Absatz. Kein Aufruf fremder Server.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Beschreibung der aktuellen Seite in höchstens 30 Wörtern.
 *
 * @return string
 */
function physikalis_vorschau_text() {
	$text = '';
	if ( is_tax() ) {
		$text = term_description();
	} elseif ( is_singular() ) {
		$post = get_queried_object();
		$text = $post->post_excerpt;
		if ( '' === trim( $text ) && preg_match( '#<p[^>]*>(.+?)</p>#s', $post->post_content, $treffer ) ) {
			$text = $treffer[1];
		}
	}
	return trim( html_entity_decode( wp_trim_words( wp_strip_all_tags( (string) $text ), 30, ' …' ), ENT_QUOTES, 'UTF-8' ) );
}

add_action(
	'wp_head',
	static function () {
		if ( ! is_singular() && ! is_tax() ) {
			return;
		}
		$text  = physikalis_vorschau_text();
		$titel = is_tax() ? single_term_title( '', false ) : wp_strip_all_tags( get_the_title( get_queried_object_id() ) );
		$link  = is_tax() ? get_term_link( get_queried_object() ) : get_permalink( get_queried_object_id() );
		$bild  = array( PHYSIKALIS_BLOECKE_URL . 'assets/vorschau.png', 1200, 630 );
		if ( is_singular( 'werkzeug' ) && function_exists( 'physikalis_app_symbol' ) && get_post_meta( get_queried_object_id(), 'physikalis_vollbild', true ) ) {
			$bild = array( physikalis_app_symbol( get_queried_object_id(), 512 ), 512, 512 );
		}
		$tags = array(
			'og:type'         => is_singular( 'baustein' ) ? 'article' : 'website',
			'og:site_name'    => 'Physikalis',
			'og:title'        => html_entity_decode( $titel, ENT_QUOTES, 'UTF-8' ),
			'og:description'  => $text,
			'og:url'          => is_wp_error( $link ) ? '' : $link,
			'og:image'        => $bild[0],
			'og:image:width'  => $bild[1],
			'og:image:height' => $bild[2],
		);
		if ( $text ) {
			printf( '<meta name="description" content="%s">' . "\n", esc_attr( $text ) );
		}
		foreach ( array_filter( $tags ) as $name => $wert ) {
			printf( '<meta property="%s" content="%s">' . "\n", esc_attr( $name ), esc_attr( $wert ) );
		}
		printf( '<meta name="twitter:card" content="%s">' . "\n", 512 === $bild[1] ? 'summary' : 'summary_large_image' );
	},
	4
);

/* Es gibt keinen Blog: Solange kein Beitrag veröffentlicht ist, führt die leere Beitragsseite zur Startseite. */
add_action(
	'template_redirect',
	static function () {
		if ( is_home() && ! is_front_page() && ! have_posts() ) {
			wp_safe_redirect( home_url( '/' ), 302 );
			exit;
		}
	}
);
