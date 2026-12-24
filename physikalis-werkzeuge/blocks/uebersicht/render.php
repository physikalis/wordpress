<?php
/**
 * Werkzeug-Übersicht: Karten aller Werkzeuge, Filter nach Gruppen.
 *
 * Reihenfolge: Feld „Reihenfolge“ des Werkzeugs, dann Titel. Kurztext = Textauszug.
 * Wer bearbeiten darf, sieht auch Entwürfe (markiert); Besucher nur Veröffentlichtes.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$darf    = current_user_can( 'edit_posts' );
$seite   = (int) ( $block->context['postId'] ?? 0 );
$sprache = $seite ? physikalis_wz_sprache( $seite ) : physikalis_wz_sprache();
/* Nur Werkzeuge der obersten Ebene (Unterwerkzeuge wie Artikel stehen beim Werkzeug) und nur in der Sprache der Seite. */
$werkzeuge = array_values(
	array_filter(
		get_posts(
			array(
				'post_type'      => 'werkzeug',
				'post_status'    => $darf ? array( 'publish', 'draft', 'pending', 'future' ) : 'publish',
				'post_parent'    => 0,
				'posts_per_page' => 200,
				'orderby'        => array(
					'menu_order' => 'ASC',
					'title'      => 'ASC',
				),
			)
		),
		static function ( $w ) use ( $sprache ) {
			return physikalis_wz_sprache( $w ) === $sprache;
		}
	)
);

if ( ! $werkzeuge ) {
	if ( defined( 'REST_REQUEST' ) && REST_REQUEST ) {
		echo '<p>Noch keine Werkzeuge. Neue Werkzeuge legst du im Menü „Werkzeuge“ an.</p>';
	}
	return;
}

$gruppen = array();
foreach ( $werkzeuge as $w ) {
	foreach ( get_the_terms( $w, 'werkzeug_gruppe' ) ?: array() as $t ) {
		$gruppen[ $t->slug ] = $t;
	}
}
uasort(
	$gruppen,
	static function ( $a, $b ) use ( $sprache ) {
		return strcoll( physikalis_wz_gruppenname( $a, $sprache ), physikalis_wz_gruppenname( $b, $sprache ) );
	}
);
$zielgruppen = array(
	'lehrer'   => physikalis_wz_text( 'fuer_lehrer', $sprache ),
	'schueler' => physikalis_wz_text( 'fuer_schueler', $sprache ),
);
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-werkzeuge-block' ) ); ?>>
	<?php if ( ! empty( $attributes['filter'] ) && count( $gruppen ) > 1 ) : ?>
		<div class="ph-wz-filter" role="group" aria-label="<?php echo esc_attr( physikalis_wz_text( 'filter', $sprache ) ); ?>">
			<button type="button" aria-pressed="true" data-gruppe=""><?php echo esc_html( physikalis_wz_text( 'alle', $sprache ) ); ?></button>
			<?php foreach ( $gruppen as $t ) : ?>
				<button type="button" aria-pressed="false" data-gruppe="<?php echo esc_attr( $t->slug ); ?>"><?php echo esc_html( physikalis_wz_gruppenname( $t, $sprache ) ); ?></button>
			<?php endforeach; ?>
		</div>
	<?php endif; ?>
	<div class="ph-werkzeuge">
		<?php
		foreach ( $werkzeuge as $w ) :
			$bald     = (bool) get_post_meta( $w->ID, 'physikalis_bald', true );
			$entwurf  = 'publish' !== $w->post_status;
			$ziel     = $zielgruppen[ get_post_meta( $w->ID, 'physikalis_zielgruppe', true ) ] ?? '';
			$text     = has_excerpt( $w ) ? get_the_excerpt( $w ) : '';
			$terme    = wp_list_pluck( get_the_terms( $w, 'werkzeug_gruppe' ) ?: array(), 'slug' );
			$bild     = has_post_thumbnail( $w ) ? get_the_post_thumbnail( $w, 'thumbnail', array( 'alt' => '' ) ) : physikalis_werkzeug_symbol( (string) get_post_meta( $w->ID, 'physikalis_symbol', true ) );
			$tag      = $bald ? 'div' : 'a';
			$link     = $bald ? '' : ' href="' . esc_url( $entwurf ? get_preview_post_link( $w ) : get_permalink( $w ) ) . '"';
			$klassen  = 'ph-werkzeug' . ( $bald ? ' ph-werkzeug-bald' : '' ) . ( $entwurf ? ' ph-werkzeug-entwurf' : '' );
			?>
			<<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput ?> class="<?php echo esc_attr( $klassen ); ?>" data-gruppen="<?php echo esc_attr( implode( ' ', $terme ) ); ?>"<?php echo $link; // phpcs:ignore WordPress.Security.EscapeOutput -- oben maskiert ?>>
				<span class="ph-werkzeug-symbol"><?php echo $bild; // phpcs:ignore WordPress.Security.EscapeOutput -- festes SVG oder WordPress-Bild ?></span>
				<h3><?php echo esc_html( get_the_title( $w ) ); ?></h3>
				<?php if ( $text ) : ?>
					<p><?php echo esc_html( $text ); ?></p>
				<?php endif; ?>
				<?php if ( $ziel || $bald || $entwurf ) : ?>
					<span class="ph-werkzeug-marken">
						<?php if ( $ziel ) : ?>
							<span class="ph-werkzeug-marke ph-marke-ziel"><?php echo esc_html( $ziel ); ?></span>
						<?php endif; ?>
						<?php if ( $bald ) : ?>
							<span class="ph-werkzeug-marke"><?php echo esc_html( physikalis_wz_text( 'bald', $sprache ) ); ?></span>
						<?php endif; ?>
						<?php if ( $entwurf ) : ?>
							<span class="ph-werkzeug-marke ph-marke-entwurf"><?php echo esc_html( physikalis_wz_text( 'entwurf', $sprache ) ); ?></span>
						<?php endif; ?>
					</span>
				<?php endif; ?>
			</<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput ?>>
		<?php endforeach; ?>
	</div>
</div>
