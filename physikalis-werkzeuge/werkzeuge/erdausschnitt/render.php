<?php
/**
 * Ausgabe des Erdausschnitts. Die Oberfläche baut erdausschnitt.js im Browser auf.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$physikalis_daten   = PHYSIKALIS_WERKZEUGE_URL . 'vendor/world-atlas/';
$physikalis_sprachen = PHYSIKALIS_WERKZEUGE_URL . 'werkzeuge/erdausschnitt/sprachen/';
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-erde' ) ); ?> data-werkzeug="erdausschnitt" data-daten="<?php echo esc_url( $physikalis_daten ); ?>" data-sprachen="<?php echo esc_url( $physikalis_sprachen ); ?>" data-version="<?php echo esc_attr( PHYSIKALIS_WERKZEUGE_VERSION ); ?>">
	<noscript><p>Der Erdausschnitt braucht JavaScript. Er läuft vollständig in deinem Browser; es werden keine Daten übertragen.</p></noscript>
</div>
