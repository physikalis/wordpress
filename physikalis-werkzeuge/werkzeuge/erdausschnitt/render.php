<?php
/**
 * Ausgabe des Erdausschnitts. Die Oberfläche baut erdausschnitt.js im Browser auf.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$physikalis_daten   = PHYSIKALIS_WERKZEUGE_URL . 'vendor/world-atlas/';
$physikalis_sprachen = PHYSIKALIS_WERKZEUGE_URL . 'werkzeuge/erdausschnitt/sprachen/';
$physikalis_sprache  = function_exists( 'physikalis_wz_sprache' ) ? physikalis_wz_sprache() : 'de';
$physikalis_ohne_js  = array(
	'de' => 'Der Erdausschnitt braucht JavaScript. Er läuft vollständig in deinem Browser; es werden keine Daten übertragen.',
	'en' => 'The Earth view tool needs JavaScript. It runs entirely in your browser; no data is transmitted.',
	'es' => 'La herramienta de vista de la Tierra necesita JavaScript. Funciona completamente en tu navegador; no se transmite ningún dato.',
);
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-erde' ) ); ?> data-werkzeug="erdausschnitt" data-daten="<?php echo esc_url( $physikalis_daten ); ?>" data-sprachen="<?php echo esc_url( $physikalis_sprachen ); ?>" data-version="<?php echo esc_attr( PHYSIKALIS_WERKZEUGE_VERSION ); ?>" data-sprache="<?php echo esc_attr( $physikalis_sprache ); ?>">
	<noscript><p><?php echo esc_html( $physikalis_ohne_js[ $physikalis_sprache ] ?? $physikalis_ohne_js['de'] ); ?></p></noscript>
</div>
