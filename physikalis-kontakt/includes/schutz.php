<?php
/**
 * Schutz des Kontaktformulars: Rechenaufgabe (Proof of Work), Mengenbegrenzung, Ablage.
 *
 * Die Rechenaufgabe folgt dem Verfahren von ALTCHA (altcha.org): Der Server wählt eine Zufallszahl n
 * und schickt salt und SHA-256(salt . n) samt HMAC-Signatur. Der Browser probiert n = 0, 1, 2, …,
 * bis der Hash passt. Eigene Umsetzung, kein fremder Code.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/** Geheimer Schlüssel für Signaturen und Hashes, abgeleitet aus den WordPress-Salts. */
function physikalis_kontakt_geheim(): string {
	return hash( 'sha256', 'physikalis-kontakt|' . wp_salt( 'auth' ) );
}

/** Kurzer, nicht umkehrbarer Hash (für Transient-Namen). */
function physikalis_kontakt_hash( string $wert ): string {
	return substr( hash_hmac( 'sha256', $wert, physikalis_kontakt_geheim() ), 0, 32 );
}

/** Neue Rechenaufgabe. */
function physikalis_kontakt_aufgabe(): array {
	$jetzt = time();
	$salt  = bin2hex( random_bytes( 12 ) ) . '?t=' . $jetzt . '&e=' . ( $jetzt + 6 * HOUR_IN_SECONDS );
	$zahl  = random_int( 0, PHYSIKALIS_KONTAKT['aufgabe_max'] );
	$ziel  = hash( 'sha256', $salt . $zahl );
	return array(
		'algorithm' => 'SHA-256',
		'salt'      => $salt,
		'challenge' => $ziel,
		'maxnumber' => PHYSIKALIS_KONTAKT['aufgabe_max'],
		'signature' => hash_hmac( 'sha256', $ziel, physikalis_kontakt_geheim() ),
	);
}

/**
 * Prüft die Lösung. Gibt '' zurück, wenn alles stimmt, sonst einen Fehlercode.
 *
 * @param mixed $l Lösung aus dem Browser: salt, number, challenge, signature.
 */
function physikalis_kontakt_loesung_pruefen( $l ): string {
	if ( ! is_array( $l ) || ! isset( $l['salt'], $l['number'], $l['challenge'], $l['signature'] ) ) {
		return 'aufgabe';
	}
	$salt = (string) $l['salt'];
	$ziel = (string) $l['challenge'];
	if ( ! preg_match( '/^[0-9a-f]{24}\?t=(\d{10})&e=(\d{10})$/', $salt, $m ) || ! preg_match( '/^[0-9a-f]{64}$/', $ziel ) ) {
		return 'aufgabe';
	}
	if ( ! hash_equals( hash_hmac( 'sha256', $ziel, physikalis_kontakt_geheim() ), (string) $l['signature'] ) ) {
		return 'aufgabe';
	}
	$jetzt = time();
	if ( $jetzt > (int) $m[2] ) {
		return 'abgelaufen';
	}
	if ( $jetzt - (int) $m[1] < PHYSIKALIS_KONTAKT['mindest_s'] ) {
		return 'zu_schnell';
	}
	$zahl = (int) $l['number'];
	if ( $zahl < 0 || $zahl > PHYSIKALIS_KONTAKT['aufgabe_max'] || ! hash_equals( $ziel, hash( 'sha256', $salt . $zahl ) ) ) {
		return 'aufgabe';
	}
	// Jede Aufgabe nur einmal.
	$schon = 'phk_v_' . substr( $ziel, 0, 40 );
	if ( get_transient( $schon ) ) {
		return 'aufgabe';
	}
	set_transient( $schon, 1, 7 * HOUR_IN_SECONDS );
	return '';
}

/** IP-Netz statt einzelner Adresse (IPv4 /24, IPv6 /64), nur als Hash. */
function physikalis_kontakt_netz(): string {
	$ip = isset( $_SERVER['REMOTE_ADDR'] ) ? (string) $_SERVER['REMOTE_ADDR'] : '';
	if ( filter_var( $ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 ) ) {
		$netz = implode( '.', array_slice( explode( '.', $ip ), 0, 3 ) );
	} elseif ( filter_var( $ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6 ) ) {
		$voll = inet_pton( $ip );
		$netz = bin2hex( substr( $voll, 0, 8 ) );
	} else {
		$netz = 'unbekannt';
	}
	return physikalis_kontakt_hash( 'netz|' . $netz );
}

/** Zählt eine Nachricht für das IP-Netz. false, wenn das Netz in dieser Stunde schon genug geschickt hat. */
function physikalis_kontakt_netz_zaehlen(): bool {
	$name = 'phk_ip_' . physikalis_kontakt_netz();
	$daten = get_transient( $name );
	if ( ! is_array( $daten ) ) {
		$daten = array(
			'n'   => 0,
			'bis' => time() + HOUR_IN_SECONDS,
		);
	}
	if ( $daten['n'] >= PHYSIKALIS_KONTAKT['ip_pro_h'] ) {
		return false;
	}
	++$daten['n'];
	set_transient( $name, $daten, max( 60, $daten['bis'] - time() ) );
	return true;
}

/** Prüft und vermerkt die Grenzen je Adresse. '' oder Fehlercode. */
function physikalis_kontakt_adresse_zaehlen( string $adresse ): string {
	$name  = 'phk_a_' . physikalis_kontakt_hash( 'adr|' . strtolower( $adresse ) );
	$jetzt = time();
	$grenze = $jetzt - PHYSIKALIS_KONTAKT['gueltig_h'] * HOUR_IN_SECONDS;
	$zeiten = get_transient( $name );
	$zeiten = is_array( $zeiten ) ? array_values( array_filter( $zeiten, static fn( $z ) => $z > $grenze ) ) : array();
	if ( count( $zeiten ) >= PHYSIKALIS_KONTAKT['offen_je_adr'] ) {
		return 'adresse_voll';
	}
	if ( $zeiten && $jetzt - max( $zeiten ) < PHYSIKALIS_KONTAKT['pause_min'] * MINUTE_IN_SECONDS ) {
		return 'adresse_pause';
	}
	$zeiten[] = $jetzt;
	set_transient( $name, $zeiten, PHYSIKALIS_KONTAKT['gueltig_h'] * HOUR_IN_SECONDS );
	return '';
}

/** Gibt nach der Zustellung einen Platz für die Adresse frei. */
function physikalis_kontakt_adresse_freigeben( string $adresse, int $zeit ): void {
	$name   = 'phk_a_' . physikalis_kontakt_hash( 'adr|' . strtolower( $adresse ) );
	$zeiten = get_transient( $name );
	if ( is_array( $zeiten ) ) {
		$zeiten = array_values( array_diff( $zeiten, array( $zeit ) ) );
		set_transient( $name, $zeiten, PHYSIKALIS_KONTAKT['gueltig_h'] * HOUR_IN_SECONDS );
	}
}

/** Name des Transients für eine wartende Nachricht. */
function physikalis_kontakt_ablage( string $token ): string {
	return 'phk_n_' . physikalis_kontakt_hash( 'token|' . $token );
}

/** Prüft, ob der Text ein ASCII-gepanzerter OpenPGP-Block ist (der Server kann ihn nicht lesen). */
function physikalis_kontakt_ist_pgp( string $text ): bool {
	if ( strlen( $text ) > PHYSIKALIS_KONTAKT['max_zeichen'] ) {
		return false;
	}
	return (bool) preg_match( '/^-----BEGIN PGP MESSAGE-----\r?\n(?:[A-Za-z][A-Za-z-]*: [^\r\n]*\r?\n)*\r?\n[A-Za-z0-9+\/=\r\n]+(?:=[A-Za-z0-9+\/]{4}\r?\n)?-----END PGP MESSAGE-----\r?\n?$/', $text );
}

/** Setzt Envelope-Absender (Return-Path) für unsere Mails, damit SPF und Rückläufer passen. */
function physikalis_kontakt_mail( string $an, string $betreff, string $text, array $kopf ): bool {
	$absender = static function ( $mailer ) {
		$mailer->Sender = PHYSIKALIS_KONTAKT['absender']; // phpcs:ignore WordPress.NamingConventions.ValidVariableName
	};
	add_action( 'phpmailer_init', $absender );
	$ok = wp_mail( $an, $betreff, $text, $kopf );
	remove_action( 'phpmailer_init', $absender );
	return (bool) $ok;
}
