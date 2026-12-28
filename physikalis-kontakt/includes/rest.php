<?php
/**
 * REST-Schnittstelle des Kontaktformulars (Namensraum physikalis/v1).
 *
 *   GET  kontakt/aufgabe    neue Rechenaufgabe
 *   POST kontakt/senden     Adresse + verschlüsselter Block + Lösung → Bestätigungsmail
 *   POST kontakt/zustellen  Token aus dem Bestätigungslink → Zustellung an das Postfach
 *
 * Der Server bekommt den Nachrichtentext nie im Klartext, nur den OpenPGP-Block.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/** Einheitliche Fehlerantwort. */
function physikalis_kontakt_fehler( string $code, int $status = 400, string $sprache = 'de' ): WP_REST_Response {
	$texte = array(
		'aufgabe'       => 'Die automatische Prüfung hat nicht geklappt. Lade die Seite bitte neu und versuche es noch einmal.',
		'abgelaufen'    => 'Die Seite war zu lange offen. Lade sie bitte neu, dein Text bleibt erhalten, wenn du ihn vorher kopierst.',
		'zu_schnell'    => 'Das ging zu schnell. Warte bitte ein paar Sekunden und sende noch einmal.',
		'netz'          => 'Von deinem Netz kamen in der letzten Stunde schon mehrere Nachrichten. Versuche es bitte später noch einmal.',
		'adresse'       => 'Bitte gib eine gültige E-Mail-Adresse an.',
		'adresse_voll'  => 'Für diese Adresse warten schon mehrere Nachrichten auf Bestätigung. Sieh bitte in dein Postfach (auch in den Spam-Ordner).',
		'adresse_pause' => 'An diese Adresse haben wir gerade erst eine Bestätigungsmail geschickt. Sieh bitte in dein Postfach oder warte zehn Minuten.',
		'nachricht'     => 'Die Nachricht konnte nicht verschlüsselt werden. Lade die Seite bitte neu.',
		'mail'          => 'Die Bestätigungsmail konnte gerade nicht verschickt werden. Versuche es bitte später noch einmal.',
		'token'         => 'Dieser Link ist ungültig oder abgelaufen. Unbestätigte Nachrichten werden nach 24 Stunden gelöscht.',
	);
	return new WP_REST_Response(
		array(
			'ok'      => false,
			'code'    => $code,
			'meldung' => physikalis_kontakt_t( $texte[ $code ] ?? 'Unbekannter Fehler.', $sprache ),
		),
		$status
	);
}

add_action(
	'rest_api_init',
	static function () {
		register_rest_route(
			'physikalis/v1',
			'/kontakt/aufgabe',
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'callback'            => static function () {
					$antwort = new WP_REST_Response( physikalis_kontakt_aufgabe() );
					$antwort->header( 'Cache-Control', 'no-store' );
					return $antwort;
				},
			)
		);

		register_rest_route(
			'physikalis/v1',
			'/kontakt/senden',
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true',
				'callback'            => 'physikalis_kontakt_senden',
			)
		);

		register_rest_route(
			'physikalis/v1',
			'/kontakt/zustellen',
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true',
				'callback'            => 'physikalis_kontakt_zustellen',
			)
		);
	}
);

/** Schritt 1: prüfen, ablegen, Bestätigungsmail schicken. */
function physikalis_kontakt_senden( WP_REST_Request $anfrage ): WP_REST_Response {
	$ok      = new WP_REST_Response( array( 'ok' => true ) );
	$sprache = physikalis_kontakt_sprache_aus( $anfrage->get_param( 'sprache' ) );

	// Falle: Das versteckte Feld füllt nur ein Bot. Er bekommt dieselbe Antwort wie ein Mensch.
	if ( '' !== trim( (string) $anfrage->get_param( 'webseite' ) ) ) {
		return $ok;
	}

	$fehler = physikalis_kontakt_loesung_pruefen( $anfrage->get_param( 'loesung' ) );
	if ( $fehler ) {
		return physikalis_kontakt_fehler( $fehler, 400, $sprache );
	}

	$adresse = trim( (string) $anfrage->get_param( 'adresse' ) );
	if ( strlen( $adresse ) > 254 || preg_match( '/[\r\n,;<>"]/', $adresse ) || ! is_email( $adresse ) ) {
		return physikalis_kontakt_fehler( 'adresse', 400, $sprache );
	}

	$nachricht = str_replace( "\r\n", "\n", (string) $anfrage->get_param( 'nachricht' ) );
	if ( ! physikalis_kontakt_ist_pgp( $nachricht ) ) {
		return physikalis_kontakt_fehler( 'nachricht', 400, $sprache );
	}

	if ( ! physikalis_kontakt_netz_zaehlen() ) {
		return physikalis_kontakt_fehler( 'netz', 429, $sprache );
	}
	$fehler = physikalis_kontakt_adresse_zaehlen( $adresse );
	if ( $fehler ) {
		return physikalis_kontakt_fehler( $fehler, 429, $sprache );
	}

	$token = bin2hex( random_bytes( 24 ) );
	$zeit  = time();
	set_transient(
		physikalis_kontakt_ablage( $token ),
		array(
			'adresse'   => $adresse,
			'nachricht' => $nachricht,
			'zeit'      => $zeit,
		),
		PHYSIKALIS_KONTAKT['gueltig_h'] * HOUR_IN_SECONDS
	);

	$link = add_query_arg( 't', $token, physikalis_kontakt_seite( $sprache ) );
	$text = sprintf(
		physikalis_kontakt_t( "Hallo,\n\nauf physikalis.de wurde mit dieser Adresse eine Nachricht an Physikalis geschrieben.\nWenn du das warst, öffne diesen Link und klicke dort auf „Jetzt zustellen“:\n\n%s\n\nWenn nicht, musst du nichts tun. Die Nachricht wird nach 24 Stunden gelöscht.\n\nPhysikalis\n", $sprache ),
		$link
	);
	$gesendet = physikalis_kontakt_mail(
		$adresse,
		physikalis_kontakt_t( 'Bitte bestätige deine Nachricht an Physikalis', $sprache ),
		$text,
		array(
			'From: ' . PHYSIKALIS_KONTAKT['name'] . ' <' . PHYSIKALIS_KONTAKT['absender'] . '>',
			'Content-Type: text/plain; charset=UTF-8',
			'Auto-Submitted: auto-generated',
		)
	);
	if ( ! $gesendet ) {
		delete_transient( physikalis_kontakt_ablage( $token ) );
		physikalis_kontakt_adresse_freigeben( $adresse, $zeit );
		return physikalis_kontakt_fehler( 'mail', 503, $sprache );
	}
	return $ok;
}

/** Schritt 2: nach dem Klick auf „Jetzt zustellen“ an das Postfach schicken. */
function physikalis_kontakt_zustellen( WP_REST_Request $anfrage ): WP_REST_Response {
	$sprache = physikalis_kontakt_sprache_aus( $anfrage->get_param( 'sprache' ) );
	$token   = (string) $anfrage->get_param( 't' );
	if ( ! preg_match( '/^[0-9a-f]{48}$/', $token ) ) {
		return physikalis_kontakt_fehler( 'token', 410, $sprache );
	}
	$name  = physikalis_kontakt_ablage( $token );
	$daten = get_transient( $name );
	if ( ! is_array( $daten ) ) {
		return physikalis_kontakt_fehler( 'token', 410, $sprache );
	}
	delete_transient( $name ); // Erst löschen, dann senden: ein Doppelklick stellt nicht zweimal zu.

	$gesendet = physikalis_kontakt_mail(
		PHYSIKALIS_KONTAKT['empfaenger'],
		'Kontaktformular physikalis.de',
		$daten['nachricht'],
		array(
			'From: ' . PHYSIKALIS_KONTAKT['name'] . ' Kontaktformular <' . PHYSIKALIS_KONTAKT['absender'] . '>',
			'Reply-To: ' . $daten['adresse'],
			'Content-Type: text/plain; charset=UTF-8',
			'X-Physikalis: kontaktformular, bestaetigt',
		)
	);
	if ( ! $gesendet ) {
		set_transient( $name, $daten, PHYSIKALIS_KONTAKT['gueltig_h'] * HOUR_IN_SECONDS );
		return physikalis_kontakt_fehler( 'mail', 503, $sprache );
	}
	physikalis_kontakt_adresse_freigeben( $daten['adresse'], (int) $daten['zeit'] );
	return new WP_REST_Response( array( 'ok' => true ) );
}
