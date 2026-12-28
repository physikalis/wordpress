<?php
/**
 * Texte des Kontaktformulars auf Englisch und Spanisch. Schlüssel ist der deutsche Text.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/** Sprache der Anzeige (de, en, es). */
function physikalis_kontakt_sprache(): string {
	return function_exists( 'physikalis_aktuelle_sprache' ) ? physikalis_aktuelle_sprache() : 'de';
}

/** Gültiges Sprachkürzel aus einer Anfrage, sonst Deutsch. */
function physikalis_kontakt_sprache_aus( $wert ): string {
	return in_array( $wert, array( 'en', 'es' ), true ) ? $wert : 'de';
}

/** Pfad der Kontaktseite in einer Sprache. */
function physikalis_kontakt_seite( string $sprache ): string {
	$pfad = function_exists( 'physikalis_pfad_in_sprache' ) ? physikalis_pfad_in_sprache( PHYSIKALIS_KONTAKT['seite'], $sprache ) : null;
	return home_url( $pfad ?: PHYSIKALIS_KONTAKT['seite'] );
}

/** Übersetzt einen Text; ohne Übersetzung bleibt er deutsch. */
function physikalis_kontakt_t( string $text, string $sprache = '' ): string {
	$sprache = $sprache ?: physikalis_kontakt_sprache();
	return physikalis_kontakt_texte()[ $sprache ][ $text ] ?? $text;
}

/** Alle Übersetzungen: Formular, Bestätigung, Fehlermeldungen, Mail und Skript. */
function physikalis_kontakt_texte(): array {
	static $texte = null;
	if ( null !== $texte ) {
		return $texte;
	}
	$paare = array(
		/* Schlüsselkasten */
		'Fingerabdruck' => array( 'Fingerprint', 'Huella digital' ),
		'Öffentlichen Schlüssel herunterladen (.asc)' => array( 'Download the public key (.asc)', 'Descargar la clave pública (.asc)' ),
		/* Bestätigungsseite */
		'Dieser Link ist ungültig oder abgelaufen.' => array( 'This link is invalid or has expired.', 'Este enlace no es válido o ha caducado.' ),
		'Vielleicht ist die Nachricht schon zugestellt, oder sie war älter als 24 Stunden.' => array( 'The message may already have been delivered, or it was more than 24 hours old.', 'Es posible que el mensaje ya se haya entregado o que tuviera más de 24 horas.' ),
		'Neue Nachricht schreiben' => array( 'Write a new message', 'Escribir un mensaje nuevo' ),
		'Deine Nachricht vom %s Uhr ist bereit.' => array( 'Your message from %s is ready.', 'Tu mensaje del %s está listo.' ),
		'Jetzt zustellen' => array( 'Deliver now', 'Entregar ahora' ),
		/* Formular */
		'Deine E-Mail-Adresse' => array( 'Your email address', 'Tu correo electrónico' ),
		'(nur für die Antwort)' => array( '(only for the reply)', '(solo para la respuesta)' ),
		'Betreff' => array( 'Subject', 'Asunto' ),
		'Nachricht' => array( 'Message', 'Mensaje' ),
		'Webseite' => array( 'Website', 'Sitio web' ),
		'Deine Nachricht wird schon in deinem Browser verschlüsselt. Unterwegs und auf dem Server liegt nur unlesbarer Text.' => array( 'Your message is encrypted right in your browser. On the way and on the server there is only unreadable text.', 'Tu mensaje se cifra ya en tu navegador. En el camino y en el servidor solo hay texto ilegible.' ),
		'Absenden' => array( 'Send', 'Enviar' ),
		'Kein Rätsel, kein Bilderklicken: Dein Browser löst beim Absenden eine kleine Rechenaufgabe. Danach bekommst du eine Mail mit einem Bestätigungslink. Erst nach der Bestätigung wird die Nachricht zugestellt.' => array( 'No puzzles, no clicking on pictures: your browser solves a small calculation when you send the message. Then you receive an email with a confirmation link. The message is delivered only after you confirm it.', 'Sin acertijos ni clics en imágenes: tu navegador resuelve un pequeño cálculo al enviar. Después recibes un correo con un enlace de confirmación. El mensaje se entrega solo después de la confirmación.' ),
		'Das Formular braucht JavaScript, weil es deine Nachricht im Browser verschlüsselt.' => array( 'The form needs JavaScript because it encrypts your message in the browser.', 'El formulario necesita JavaScript porque cifra tu mensaje en el navegador.' ),
		/* Fehlermeldungen des Servers */
		'Die automatische Prüfung hat nicht geklappt. Lade die Seite bitte neu und versuche es noch einmal.' => array( 'The automatic check did not work. Please reload the page and try again.', 'La comprobación automática no funcionó. Vuelve a cargar la página e inténtalo de nuevo.' ),
		'Die Seite war zu lange offen. Lade sie bitte neu, dein Text bleibt erhalten, wenn du ihn vorher kopierst.' => array( 'The page was open for too long. Please reload it; copy your text first so that you do not lose it.', 'La página estuvo abierta demasiado tiempo. Vuelve a cargarla; copia antes tu texto para no perderlo.' ),
		'Das ging zu schnell. Warte bitte ein paar Sekunden und sende noch einmal.' => array( 'That was too fast. Please wait a few seconds and send it again.', 'Fue demasiado rápido. Espera unos segundos y envía de nuevo.' ),
		'Von deinem Netz kamen in der letzten Stunde schon mehrere Nachrichten. Versuche es bitte später noch einmal.' => array( 'Several messages have already come from your network in the last hour. Please try again later.', 'En la última hora ya llegaron varios mensajes desde tu red. Inténtalo más tarde.' ),
		'Bitte gib eine gültige E-Mail-Adresse an.' => array( 'Please enter a valid email address.', 'Escribe una dirección de correo válida.' ),
		'Für diese Adresse warten schon mehrere Nachrichten auf Bestätigung. Sieh bitte in dein Postfach (auch in den Spam-Ordner).' => array( 'Several messages are already waiting for confirmation for this address. Please check your inbox (and your spam folder).', 'Para esta dirección ya hay varios mensajes pendientes de confirmación. Revisa tu bandeja de entrada (y la carpeta de spam).' ),
		'An diese Adresse haben wir gerade erst eine Bestätigungsmail geschickt. Sieh bitte in dein Postfach oder warte zehn Minuten.' => array( 'We have just sent a confirmation email to this address. Please check your inbox or wait ten minutes.', 'Acabamos de enviar un correo de confirmación a esta dirección. Revisa tu bandeja de entrada o espera diez minutos.' ),
		'Die Nachricht konnte nicht verschlüsselt werden. Lade die Seite bitte neu.' => array( 'The message could not be encrypted. Please reload the page.', 'No se pudo cifrar el mensaje. Vuelve a cargar la página.' ),
		'Die Bestätigungsmail konnte gerade nicht verschickt werden. Versuche es bitte später noch einmal.' => array( 'The confirmation email could not be sent right now. Please try again later.', 'No se pudo enviar el correo de confirmación. Inténtalo más tarde.' ),
		'Dieser Link ist ungültig oder abgelaufen. Unbestätigte Nachrichten werden nach 24 Stunden gelöscht.' => array( 'This link is invalid or has expired. Unconfirmed messages are deleted after 24 hours.', 'Este enlace no es válido o ha caducado. Los mensajes sin confirmar se borran después de 24 horas.' ),
		'Unbekannter Fehler.' => array( 'Unknown error.', 'Error desconocido.' ),
		/* Bestätigungsmail */
		'Bitte bestätige deine Nachricht an Physikalis' => array( 'Please confirm your message to Physikalis', 'Confirma tu mensaje a Physikalis' ),
		"Hallo,\n\nauf physikalis.de wurde mit dieser Adresse eine Nachricht an Physikalis geschrieben.\nWenn du das warst, öffne diesen Link und klicke dort auf „Jetzt zustellen“:\n\n%s\n\nWenn nicht, musst du nichts tun. Die Nachricht wird nach 24 Stunden gelöscht.\n\nPhysikalis\n" => array(
			"Hello,\n\na message to Physikalis was written on physikalis.de using this address.\nIf that was you, open this link and click “Deliver now” there:\n\n%s\n\nIf not, you do not need to do anything. The message will be deleted after 24 hours.\n\nPhysikalis\n",
			"Hola:\n\nen physikalis.de se escribió un mensaje a Physikalis con esta dirección.\nSi fuiste tú, abre este enlace y haz clic en «Entregar ahora»:\n\n%s\n\nSi no, no tienes que hacer nada. El mensaje se borrará después de 24 horas.\n\nPhysikalis\n",
		),
		/* Skript im Browser */
		'Der Server antwortet gerade nicht. Versuche es bitte später noch einmal.' => array( 'The server is not responding right now. Please try again later.', 'El servidor no responde en este momento. Inténtalo más tarde.' ),
		'Der Schlüssel auf dem Server passt nicht zum veröffentlichten Fingerabdruck. Bitte nichts senden und Physikalis anders benachrichtigen.' => array( 'The key on the server does not match the published fingerprint. Please do not send anything and notify Physikalis in another way.', 'La clave del servidor no coincide con la huella digital publicada. No envíes nada y avisa a Physikalis por otro medio.' ),
		'Bitte gib einen Betreff an.' => array( 'Please enter a subject.', 'Escribe un asunto.' ),
		'Bitte schreib eine Nachricht.' => array( 'Please write a message.', 'Escribe un mensaje.' ),
		'Verschlüssele …' => array( 'Encrypting …', 'Cifrando…' ),
		'Kurze Prüfung läuft …' => array( 'Quick check in progress …', 'Comprobación breve en curso…' ),
		'Sende …' => array( 'Sending …', 'Enviando…' ),
		'Fast geschafft.' => array( 'Almost done.', 'Ya casi está.' ),
		'Wir haben eine Mail an %s geschickt. Öffne den Link darin und klicke auf „Jetzt zustellen“.' => array( 'We have sent an email to %s. Open the link in it and click “Deliver now.”', 'Enviamos un correo a %s. Abre el enlace que contiene y haz clic en «Entregar ahora».' ),
		'Der Link gilt 24 Stunden. Ohne Bestätigung wird die Nachricht gelöscht. Keine Mail bekommen? Sieh im Spam-Ordner nach.' => array( 'The link is valid for 24 hours. Without confirmation the message is deleted. No email? Check your spam folder.', 'El enlace es válido durante 24 horas. Sin confirmación, el mensaje se borra. ¿No recibiste ningún correo? Revisa la carpeta de spam.' ),
		'Das hat nicht geklappt. Lade die Seite bitte neu und versuche es noch einmal.' => array( 'That did not work. Please reload the page and try again.', 'No funcionó. Vuelve a cargar la página e inténtalo de nuevo.' ),
		'Stelle zu …' => array( 'Delivering …', 'Entregando…' ),
		'Danke! Deine Nachricht ist angekommen.' => array( 'Thank you! Your message has arrived.', '¡Gracias! Tu mensaje ha llegado.' ),
	);
	$texte = array(
		'en' => array_map( static fn( $p ) => $p[0], $paare ),
		'es' => array_map( static fn( $p ) => $p[1], $paare ),
	);
	return $texte;
}
