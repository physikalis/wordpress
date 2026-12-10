<?php
/**
 * Kopf eines Werkzeugs: Rückweg, Titel, Gruppen, Vollbild-Knopf und App-Ansicht.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$id = (int) ( $block->context['postId'] ?? get_the_ID() );
if ( ! $id ) {
	return;
}
$uebersicht = get_page_by_path( 'werkzeuge' );
$vollbild   = (bool) get_post_meta( $id, 'physikalis_vollbild', true );
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-wz-kopf' ) ); ?>>
	<?php if ( $uebersicht ) : ?>
		<a class="ph-wz-pfad" href="<?php echo esc_url( get_permalink( $uebersicht ) ); ?>">← Alle Werkzeuge</a>
	<?php endif; ?>
	<div class="ph-wz-kopfzeile">
		<h1 class="ph-wz-titel"><?php echo esc_html( get_the_title( $id ) ); ?></h1>
		<?php if ( $vollbild ) : ?>
			<div class="ph-wz-aktionen">
				<button type="button" class="ph-wz-vollbild" data-app="<?php echo esc_url( physikalis_app_adresse( $id ) ); ?>">Vollbild</button>
				<a class="ph-wz-app" href="<?php echo esc_url( physikalis_app_adresse( $id ) ); ?>">Als App öffnen</a>
			</div>
		<?php endif; ?>
	</div>
</div>
