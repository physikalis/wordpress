<?php
/**
 * Ausgabe des SVG-Animators. Die Oberfläche baut svg-animator.js im Browser auf,
 * in der Sprache der Seite (data-sprache).
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$physikalis_sprache = function_exists( 'physikalis_wz_sprache' ) ? physikalis_wz_sprache() : 'de';
$physikalis_ohne_js = array(
	'de' => 'Der SVG-Animator braucht JavaScript. Er läuft vollständig in deinem Browser; es werden keine Daten übertragen.',
	'en' => 'The SVG animator needs JavaScript. It runs entirely in your browser; no data is transmitted.',
	'es' => 'El animador SVG necesita JavaScript. Funciona completamente en tu navegador; no se transmite ningún dato.',
);
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-sva' ) ); ?> data-werkzeug="svg-animator" data-sprache="<?php echo esc_attr( $physikalis_sprache ); ?>">
	<noscript><p><?php echo esc_html( $physikalis_ohne_js[ $physikalis_sprache ] ?? $physikalis_ohne_js['de'] ); ?></p></noscript>
</div>
