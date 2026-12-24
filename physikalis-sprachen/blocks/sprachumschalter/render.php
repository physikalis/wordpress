<?php
/**
 * Sprachumschalter: Knopf (Welt, Flagge, Kürzel) mit Menü aller Sprachen.
 *
 * Gibt es die Seite in einer Sprache, führt der Eintrag dorthin. Sonst ist er blass,
 * trägt den Hinweis „noch nicht übersetzt“ und führt zur Startseite der Sprache (falls vorhanden).
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$stil    = in_array( $attributes['stil'] ?? '', array( 'flach', 'leicht', 'stark', 'mast' ), true ) ? $attributes['stil'] : 'leicht';
$alle    = physikalis_sprachen();
$aktuell = physikalis_aktuelle_sprache();
$hier    = $alle[ $aktuell ];
$post    = is_singular() ? get_queried_object() : null;
$fassung = ( $post && 'publish' === $post->post_status ) ? physikalis_uebersetzungen( $post ) : array();
$welt    = '<svg class="ph-sprachen-welt" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19M4 7h16M4 17h16"/></g></svg>';
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-sprachen' ) ); ?>>
	<details class="ph-sprachen-auswahl">
		<summary class="ph-sprachen-knopf" aria-label="<?php echo esc_attr( $hier['waehlen'] . ': ' . $hier['name'] ); ?>">
			<?php echo $welt; // phpcs:ignore WordPress.Security.EscapeOutput -- festes SVG ?>
			<?php echo physikalis_flagge( $hier['flaggen'], $stil ); // phpcs:ignore WordPress.Security.EscapeOutput -- selbst erzeugtes SVG ?>
			<span class="ph-sprachen-kuerzel"><?php echo esc_html( $hier['kuerzel'] ); ?></span>
			<span class="ph-sprachen-pfeil" aria-hidden="true">▾</span>
		</summary>
		<ul class="ph-sprachen-menue">
			<?php
			foreach ( $alle as $kuerzel => $sprache ) :
				$an     = $kuerzel === $aktuell;
				$da     = $an || isset( $fassung[ $kuerzel ] );
				$ziel   = $an ? '' : ( isset( $fassung[ $kuerzel ] ) ? get_permalink( $fassung[ $kuerzel ] ) : physikalis_sprach_start( $kuerzel ) );
				$klasse = 'ph-sprache' . ( $an ? ' ph-sprache-an' : '' ) . ( $da ? '' : ' ph-sprache-fehlt' );
				$inhalt = physikalis_flagge( $sprache['flaggen'], $stil )
					. '<b>' . esc_html( $sprache['kuerzel'] ) . '</b>'
					. '<span lang="' . esc_attr( $sprache['lang'] ) . '">' . esc_html( $sprache['name'] ) . '</span>'
					. ( $da ? '' : '<small>' . esc_html( $hier['fehlt'] ) . '</small>' );
				?>
				<li class="<?php echo esc_attr( $klasse ); ?>">
					<?php if ( $an ) : ?>
						<span aria-current="true"><?php echo $inhalt; // phpcs:ignore WordPress.Security.EscapeOutput -- oben maskiert ?></span>
					<?php elseif ( $ziel ) : ?>
						<a href="<?php echo esc_url( $ziel ); ?>" hreflang="<?php echo esc_attr( $sprache['hreflang'] ); ?>"><?php echo $inhalt; // phpcs:ignore WordPress.Security.EscapeOutput -- oben maskiert ?></a>
					<?php else : ?>
						<span aria-disabled="true"><?php echo $inhalt; // phpcs:ignore WordPress.Security.EscapeOutput -- oben maskiert ?></span>
					<?php endif; ?>
				</li>
			<?php endforeach; ?>
		</ul>
	</details>
</div>
