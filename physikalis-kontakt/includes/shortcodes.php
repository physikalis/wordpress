<?php
/**
 * Shortcodes:
 *   [physikalis_kontakt]                   Kontaktformular bzw. Bestätigungsseite (?t=…)
 *   [physikalis_mail name="bohr"]          Mailadresse, erst im Browser per JavaScript zusammengesetzt
 *   [physikalis_schluessel]                Fingerabdruck und Download des öffentlichen Schlüssels
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'init',
	static function () {
		$v = PHYSIKALIS_KONTAKT_VERSION;
		wp_register_style( 'physikalis-kontakt', PHYSIKALIS_KONTAKT_URL . 'assets/kontakt.css', array(), $v );
		wp_register_script(
			'physikalis-kontakt',
			PHYSIKALIS_KONTAKT_URL . 'assets/kontakt.js',
			array(),
			$v,
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);
		add_shortcode( 'physikalis_kontakt', 'physikalis_kontakt_formular' );
		add_shortcode( 'physikalis_mail', 'physikalis_kontakt_adresse' );
		add_shortcode( 'physikalis_schluessel', 'physikalis_kontakt_schluessel' );
	}
);

/** Skript und Einstellungen für den Browser einbinden (einmal je Seite). */
function physikalis_kontakt_skript(): void {
	static $fertig = false;
	wp_enqueue_style( 'physikalis-kontakt' );
	wp_enqueue_script( 'physikalis-kontakt' );
	if ( $fertig ) {
		return;
	}
	$fertig = true;
	wp_add_inline_script(
		'physikalis-kontakt',
		'window.PhysikalisKontakt = ' . wp_json_encode(
			array(
				'rest'          => esc_url_raw( rest_url( 'physikalis/v1/kontakt/' ) ),
				'openpgp'       => PHYSIKALIS_KONTAKT_URL . 'vendor/openpgp/openpgp.min.js?ver=6.3.3',
				'schluessel'    => PHYSIKALIS_KONTAKT_URL . PHYSIKALIS_KONTAKT['schluessel'] . '?ver=' . PHYSIKALIS_KONTAKT_VERSION,
				'fingerabdruck' => PHYSIKALIS_KONTAKT['fingerabdruck'],
				'mindest'       => PHYSIKALIS_KONTAKT['mindest_s'],
				'sprache'       => physikalis_kontakt_sprache(),
				'texte'         => (object) ( physikalis_kontakt_texte()[ physikalis_kontakt_sprache() ] ?? array() ),
			)
		) . ';',
		'before'
	);
}

/** Mailadresse ohne Klartext im Quelltext. */
function physikalis_kontakt_adresse( $atts ): string {
	$a = shortcode_atts(
		array(
			'name'   => 'bohr',
			'domain' => 'physikalis.de',
		),
		$atts,
		'physikalis_mail'
	);
	physikalis_kontakt_skript();
	$punkt  = array( 'en' => ' [dot] ', 'es' => ' [punto] ' );
	$ersatz = $a['name'] . ' [at] ' . str_replace( '.', $punkt[ function_exists( 'physikalis_aktuelle_sprache' ) ? physikalis_aktuelle_sprache() : 'de' ] ?? ' [punkt] ', $a['domain'] );
	return sprintf(
		'<span class="ph-mail" data-a="%s" data-b="%s">%s</span>',
		esc_attr( strrev( $a['name'] ) ),
		esc_attr( strrev( $a['domain'] ) ),
		esc_html( $ersatz )
	);
}

/** Fingerabdruck in Vierergruppen. */
function physikalis_kontakt_fingerabdruck(): string {
	$g = str_split( PHYSIKALIS_KONTAKT['fingerabdruck'], 4 );
	return implode( ' ', array_slice( $g, 0, 5 ) ) . "\u{2003}" . implode( ' ', array_slice( $g, 5 ) );
}

/** Kasten mit Fingerabdruck und Download. */
function physikalis_kontakt_schluessel(): string {
	physikalis_kontakt_skript();
	return '<div class="ph-schluessel">'
		. '<p class="ph-schluessel-fp"><span>' . esc_html( physikalis_kontakt_t( 'Fingerabdruck' ) ) . '</span> <code>' . esc_html( physikalis_kontakt_fingerabdruck() ) . '</code></p>'
		. '<p><a href="' . esc_url( PHYSIKALIS_KONTAKT_URL . PHYSIKALIS_KONTAKT['schluessel'] ) . '" download="physikalis-oeffentlicher-schluessel.asc">' . esc_html( physikalis_kontakt_t( 'Öffentlichen Schlüssel herunterladen (.asc)' ) ) . '</a></p>'
		. '</div>';
}

/** Formular oder Bestätigungsseite. */
function physikalis_kontakt_formular(): string {
	physikalis_kontakt_skript();

	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Token im Link, kein Formular.
	$token = isset( $_GET['t'] ) ? sanitize_text_field( wp_unslash( $_GET['t'] ) ) : '';
	if ( '' !== $token ) {
		$daten = preg_match( '/^[0-9a-f]{48}$/', $token ) ? get_transient( physikalis_kontakt_ablage( $token ) ) : false;
		if ( ! is_array( $daten ) ) {
			return '<div class="ph-kontakt ph-kontakt-hinweis"><p><strong>' . esc_html( physikalis_kontakt_t( 'Dieser Link ist ungültig oder abgelaufen.' ) ) . '</strong> '
				. esc_html( physikalis_kontakt_t( 'Vielleicht ist die Nachricht schon zugestellt, oder sie war älter als 24 Stunden.' ) )
				. ' <a href="' . esc_url( physikalis_kontakt_seite( physikalis_kontakt_sprache() ) ) . '">' . esc_html( physikalis_kontakt_t( 'Neue Nachricht schreiben' ) ) . '</a></p></div>';
		}
		$form = array(
			'en' => 'F j, Y, g:i a',
			'es' => 'd/m/Y, H:i',
		);
		$wann = wp_date( $form[ physikalis_kontakt_sprache() ] ?? 'j. F Y, H:i', (int) $daten['zeit'] );
		return '<div class="ph-kontakt ph-kontakt-bestaetigen" data-t="' . esc_attr( $token ) . '">'
			. '<p>' . sprintf( esc_html( physikalis_kontakt_t( 'Deine Nachricht vom %s Uhr ist bereit.' ) ), '<strong>' . esc_html( $wann ) . '</strong>' ) . '</p>'
			. '<button type="button" class="ph-knopf">' . esc_html( physikalis_kontakt_t( 'Jetzt zustellen' ) ) . '</button>'
			. '<p class="ph-kontakt-status" role="status" aria-live="polite"></p>'
			. '</div>';
	}

	ob_start();
	?>
<form class="ph-kontakt" novalidate>
	<label for="ph-k-adresse"><?php echo esc_html( physikalis_kontakt_t( 'Deine E-Mail-Adresse' ) ); ?> <small><?php echo esc_html( physikalis_kontakt_t( '(nur für die Antwort)' ) ); ?></small></label>
	<input id="ph-k-adresse" name="adresse" type="email" autocomplete="email" required maxlength="254">
	<label for="ph-k-betreff"><?php echo esc_html( physikalis_kontakt_t( 'Betreff' ) ); ?></label>
	<input id="ph-k-betreff" name="betreff" type="text" required maxlength="150">
	<label for="ph-k-nachricht"><?php echo esc_html( physikalis_kontakt_t( 'Nachricht' ) ); ?></label>
	<textarea id="ph-k-nachricht" name="nachricht" required maxlength="10000" rows="8"></textarea>
	<div class="ph-kontakt-falle" aria-hidden="true">
		<label for="ph-k-webseite"><?php echo esc_html( physikalis_kontakt_t( 'Webseite' ) ); ?></label>
		<input id="ph-k-webseite" name="webseite" type="text" tabindex="-1" autocomplete="off">
	</div>
	<p class="ph-kontakt-schloss"><?php echo esc_html( physikalis_kontakt_t( 'Deine Nachricht wird schon in deinem Browser verschlüsselt. Unterwegs und auf dem Server liegt nur unlesbarer Text.' ) ); ?></p>
	<button type="submit" class="ph-knopf"><?php echo esc_html( physikalis_kontakt_t( 'Absenden' ) ); ?></button>
	<p class="ph-kontakt-status" role="status" aria-live="polite"></p>
	<p class="ph-kontakt-leise"><?php echo esc_html( physikalis_kontakt_t( 'Kein Rätsel, kein Bilderklicken: Dein Browser löst beim Absenden eine kleine Rechenaufgabe. Danach bekommst du eine Mail mit einem Bestätigungslink. Erst nach der Bestätigung wird die Nachricht zugestellt.' ) ); ?></p>
	<noscript><p class="ph-kontakt-hinweis"><?php echo esc_html( physikalis_kontakt_t( 'Das Formular braucht JavaScript, weil es deine Nachricht im Browser verschlüsselt.' ) ); ?></p></noscript>
</form>
	<?php
	return (string) ob_get_clean();
}
