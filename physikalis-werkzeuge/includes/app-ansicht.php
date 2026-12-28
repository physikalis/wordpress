<?php
/**
 * Seitenvorlage der App-Ansicht: nur die Werkzeug-Blöcke, ganze Fläche.
 *
 * Die Blöcke werden vor wp_head() erzeugt, damit ihre Skripte und Stile im Kopf landen.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$werkzeug    = get_queried_object();
$namen   = physikalis_werkzeug_bloecke();
$inhalt  = '';
foreach ( parse_blocks( $werkzeug->post_content ) as $block ) {
	if ( in_array( $block['blockName'], $namen, true ) ) {
		$inhalt .= render_block( $block );
	}
}
if ( '' === $inhalt ) {
	$inhalt = apply_filters( 'the_content', $werkzeug->post_content ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals
}
$titel = wp_strip_all_tags( get_the_title( $werkzeug ) );
wp_enqueue_style( 'physikalis-werkzeuge' );
// Das zweite viewport-Tag von WordPress würde viewport-fit=cover (Darstellung bis zum Rand) wieder aufheben.
remove_action( 'wp_head', '_block_template_viewport_meta_tag', 0 );
?><!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<?php if ( 'publish' === $werkzeug->post_status ) : ?>
<link rel="manifest" href="<?php echo esc_url( rest_url( 'physikalis/v1/app/' . $werkzeug->ID ) ); ?>">
<?php endif; ?>
<meta name="theme-color" content="#2F3B35">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="<?php echo esc_attr( $titel ); ?>">
<link rel="apple-touch-icon" href="<?php echo esc_url( PHYSIKALIS_WERKZEUGE_URL . 'assets/app-symbol-180.png' ); ?>">
<?php wp_head(); ?>
</head>
<body class="ph-app">
<a class="ph-app-zurueck" href="<?php echo esc_url( 'publish' === $werkzeug->post_status ? get_permalink( $werkzeug ) : get_preview_post_link( $werkzeug ) ); ?>" aria-label="<?php echo esc_attr( physikalis_wz_text( 'app_schliessen', physikalis_wz_sprache( $werkzeug ) ) . ' ' . $titel ); ?>">×</a>
<main class="ph-app-flaeche">
<p class="ph-app-tipp" hidden><?php echo esc_html( physikalis_wz_text( 'app_tipp', physikalis_wz_sprache( $werkzeug ) ) ); ?></p>
<script>/* nur iPhone/iPad in Safari: dort ist navigator.standalone false, vom Home-Bildschirm aus true */ if ( false === navigator.standalone ) { document.querySelector( '.ph-app-tipp' ).hidden = false; }</script>
<?php echo $inhalt; // phpcs:ignore WordPress.Security.EscapeOutput -- gerenderte Blöcke ?>
</main>
<?php wp_footer(); ?>
</body>
</html>
