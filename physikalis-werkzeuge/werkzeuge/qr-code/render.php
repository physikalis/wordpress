<?php
/**
 * Ausgabe des QR-Code-Generators. Die Oberfläche baut qr-code.js im Browser auf.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-qr' ) ); ?> data-werkzeug="qr-code">
	<noscript><p>Der QR-Code-Generator braucht JavaScript. Er läuft vollständig in deinem Browser; es werden keine Daten übertragen.</p></noscript>
</div>
