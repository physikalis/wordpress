<?php
/**
 * Kopf eines Werkzeugs: Rückweg, Titel, Gruppen, Vollbild-Knopf und App-Ansicht.
 *
 * Rückweg: bei Unterwerkzeugen (z. B. Artikel) zum Werkzeug darüber, sonst zur Übersicht in der Sprache des Werkzeugs.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$id = (int) ( $block->context['postId'] ?? get_the_ID() );
if ( ! $id ) {
	return;
}
$sprache  = physikalis_wz_sprache( $id );
$eltern   = (int) wp_get_post_parent_id( $id );
$vollbild = (bool) get_post_meta( $id, 'physikalis_vollbild', true );
if ( $eltern ) {
	$zurueck_link = 'publish' === get_post_status( $eltern ) ? get_permalink( $eltern ) : get_preview_post_link( $eltern );
	$zurueck_text = '← ' . wp_strip_all_tags( get_the_title( $eltern ) );
} else {
	$uebersicht   = function_exists( 'physikalis_werkzeug_uebersicht_seite' ) ? physikalis_werkzeug_uebersicht_seite( $sprache ) : get_page_by_path( 'werkzeuge' );
	$zurueck_link = $uebersicht ? get_permalink( $uebersicht ) : '';
	$zurueck_text = physikalis_wz_text( 'alle_werkzeuge', $sprache );
}
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-wz-kopf' ) ); ?>>
	<?php if ( $zurueck_link ) : ?>
		<a class="ph-wz-pfad" href="<?php echo esc_url( $zurueck_link ); ?>"><?php echo esc_html( $zurueck_text ); ?></a>
	<?php endif; ?>
	<div class="ph-wz-kopfzeile">
		<h1 class="ph-wz-titel"><?php echo esc_html( get_the_title( $id ) ); ?></h1>
		<?php if ( $vollbild ) : ?>
			<div class="ph-wz-aktionen">
				<button type="button" class="ph-wz-vollbild" data-app="<?php echo esc_url( physikalis_app_adresse( $id ) ); ?>" data-text-leisten="<?php echo esc_attr( physikalis_wz_text( 'ohne_leisten', $sprache ) ); ?>" data-text-an="<?php echo esc_attr( physikalis_wz_text( 'vollbild', $sprache ) ); ?>" data-text-aus="<?php echo esc_attr( physikalis_wz_text( 'vollbild_ende', $sprache ) ); ?>"><?php echo esc_html( physikalis_wz_text( 'vollbild', $sprache ) ); ?></button>
				<a class="ph-wz-app" href="<?php echo esc_url( physikalis_app_adresse( $id ) ); ?>"><?php echo esc_html( physikalis_wz_text( 'als_app', $sprache ) ); ?></a>
			</div>
		<?php endif; ?>
	</div>
</div>
