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

$darf      = current_user_can( 'edit_posts' );
$werkzeuge = get_posts(
	array(
		'post_type'      => 'werkzeug',
		'post_status'    => $darf ? array( 'publish', 'draft', 'pending', 'future' ) : 'publish',
		'posts_per_page' => 200,
		'orderby'        => array(
			'menu_order' => 'ASC',
			'title'      => 'ASC',
		),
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
	static function ( $a, $b ) {
		return strcoll( $a->name, $b->name );
	}
);
$zielgruppen = array(
	'lehrkraefte' => 'für Lehrkräfte',
	'schueler'    => 'für Schülerinnen und Schüler',
);
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-werkzeuge-block' ) ); ?>>
	<?php if ( ! empty( $attributes['filter'] ) && count( $gruppen ) > 1 ) : ?>
		<div class="ph-wz-filter" role="group" aria-label="Werkzeuge nach Gruppe filtern">
			<button type="button" aria-pressed="true" data-gruppe="">Alle</button>
			<?php foreach ( $gruppen as $t ) : ?>
				<button type="button" aria-pressed="false" data-gruppe="<?php echo esc_attr( $t->slug ); ?>"><?php echo esc_html( $t->name ); ?></button>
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
							<span class="ph-werkzeug-marke">in Vorbereitung</span>
						<?php endif; ?>
						<?php if ( $entwurf ) : ?>
							<span class="ph-werkzeug-marke ph-marke-entwurf">Entwurf</span>
						<?php endif; ?>
					</span>
				<?php endif; ?>
			</<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput ?>>
		<?php endforeach; ?>
	</div>
</div>
