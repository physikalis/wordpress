<?php
/**
 * Downloadseite des Cardfold Lesers. Die Dateien liegen in dateien/; Größen und
 * Prüfsumme liest die Seite selbst aus den Dateien, damit sie nie veralten.
 * Texte in der Sprache der Seite (de, en, es).
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$ph_cf_ordner = __DIR__ . '/dateien/';
$ph_cf_url    = plugins_url( 'dateien/', __FILE__ );
$ph_cf_l      = function_exists( 'physikalis_wz_sprache' ) ? physikalis_wz_sprache() : 'de';
$ph_cf_l      = in_array( $ph_cf_l, array( 'de', 'en', 'es' ), true ) ? $ph_cf_l : 'de';

/* Texte: HTML ist erlaubt (fest im Code, keine Eingaben) */
$ph_cf_t = array(
	'de' => array(
		'pc_name'    => 'In SHA256SUMS.txt heißt die Datei index.html, wie auf GitHub.',
		'pc_wozu'     => 'Hier siehst du, ob deine heruntergeladene Datei die echte ist. Prüfe immer auf der Seite, von der du die Datei nicht hast: Datei von GitHub auf physikalis.de prüfen und umgekehrt.',
		'pc_soll'     => 'Prüfcode der aktuellen Fassung',
		'pc_pruefen'  => 'Deine Datei',
		'pc_waehlen'  => 'Datei auswählen',
		'pc_ziehen'   => 'oder hierher ziehen. Sie bleibt auf deinem Gerät, nichts wird übertragen.',
		'pc_rechnet'  => 'Wird berechnet …',
		'pc_gut'      => '✔ Echt: Die Datei ist die aktuelle Fassung.',
		'pc_schlecht' => '✖ Stimmt nicht überein. Diese Datei nicht benutzen.',
		'pc_warum'    => 'Mögliche Gründe: eine ältere Fassung, eine andere Datei, mit „Seite speichern“ statt über den Download geholt oder verändert. Lade sie neu herunter und prüfe noch einmal.',
		'pc_fehler'   => 'Die Datei ließ sich nicht lesen oder berechnen.',
		'pc_grenzen'  => 'Was der Prüfcode nicht kann',
		'pc_g1'       => 'Sind GitHub und physikalis.de gleichzeitig übernommen, hilft er nicht. Dann schützt nur die GnuPG-Signatur mit einem Schlüssel, den du schon vorher kanntest.',
		'pc_g2'       => 'Er gilt für die heruntergeladene Datei. Beim direkten Öffnen im Browser kann ein gehackter Server dir eine andere Datei geben als allen anderen.',
		'pc_g3'       => 'Für deinen echten Tresor deshalb: herunterladen, prüfen und genau diese Datei behalten.',
		'pc_g4'       => 'Der Reader selbst zeigt keinen Prüfcode an. Eine Datei, die ihren eigenen Code anzeigt, beweist damit nichts.',
		'lies'      => 'Bitte zuerst lesen',
		'p1'        => 'Der Leser ist eine einzige HTML-Datei. Er öffnet deine <code>.kdbx</code>-Datei nur in deinem Browser und schickt nichts ins Internet: Die Datei verbietet sich selbst jede Netzverbindung (Content-Security-Policy <code>connect-src \'none\'</code>).',
		'p2'        => '<strong>Trotzdem kann auch ich nicht garantieren, dass niemand Codezeilen ausgetauscht hat</strong> – auf diesem Server, unterwegs oder auf deinem Rechner. Eine veränderte Datei könnte dein Hauptpasswort mitlesen. Deshalb:',
		'li1'       => 'Datei herunterladen, nicht direkt von dieser Seite aus mit deinem echten Tresor benutzen.',
		'li2'       => 'Prüfsumme und Signatur prüfen (siehe unten). Stimmt etwas nicht: <strong>nicht öffnen</strong>.',
		'li3'       => 'Die geprüfte Datei offline aufheben und immer diese Kopie verwenden.',
		'alltag'    => 'Für den Alltag nimm lieber die Cardfold-App, KeePassXC oder KeePassDX.',
		'herunter'  => 'Herunterladen',
		'datei'     => 'Datei',
		'groesse'   => 'Größe',
		'wozu'      => 'Wozu',
		'd_leser'   => 'der Leser selbst (läuft offline)',
		'd_summen'  => 'Prüfsummen',
		'd_sig'     => 'Signatur der Prüfsummen',
		'd_schl'    => 'öffentlicher Schlüssel zum Prüfen der Signatur',
		'd_liz'     => 'Lizenzen der Bibliotheken und Schriften',
		'version'   => 'Version 0.1.0 vom 12.12.2026 · SHA-256 von <code>Cardfold Leser.html</code>:',
		'pruefen'   => 'Prüfen',
		'schritt1'  => '<strong>1. Prüfsumme</strong> – muss genau mit der Zeile in <code>SHA256SUMS.txt</code> übereinstimmen.',
		'schritt2'  => '<strong>2. Signatur</strong> – zeigt, dass die Prüfsummen von mir stammen (GnuPG, unter Windows z. B. Gpg4win):',
		'fp'        => 'Der Schlüssel muss diesen Fingerabdruck haben:',
		'wkd'       => 'Der erste Befehl holt den Schlüssel über das Web Key Directory dieser Domain; alternativ liegt er oben als <code>physikalis-signatur.asc</code> (<code>gpg --import physikalis-signatur.asc</code>). Ehrlich gesagt: Beide Wege führen über diesen Server. Wer ganz sicher gehen will, lässt sich den Fingerabdruck auf einem zweiten Weg bestätigen, zum Beispiel persönlich.',
		'kann'      => '<strong>Was der Leser kann:</strong> Ordner, Karten mit Kartenbild (Vorder- und Rückseite), Anmeldungen, Notizen und Anhänge ansehen; Werte kopieren (die Zwischenablage wird nach 30 s geleert); Sperre nach 5 min ohne Bedienung; Deutsch, Englisch, Spanisch; Schlüsseldatei möglich.',
		'kannnicht' => '<strong>Was er absichtlich nicht kann:</strong> ändern, speichern, synchronisieren, irgendetwas hochladen. Bank- und Kartennetz-Logos sind nicht enthalten.',
		'lizenz'    => 'Lizenz',
		'lizenz_t'  => 'GPL-3.0-or-later. Die Lizenzen der verwendeten Bibliotheken und Schriften stehen in <code>LIZENZEN.txt</code>.',
	),
	'en' => array(
		'pc_name'    => 'In SHA256SUMS.txt the file is called index.html, as on GitHub.',
		'pc_wozu'     => 'See whether the file you downloaded is the genuine one. Always check on the site you did not get the file from: check a file from GitHub on physikalis.de and vice versa.',
		'pc_soll'     => 'Check code of the current version',
		'pc_pruefen'  => 'Your file',
		'pc_waehlen'  => 'Choose file',
		'pc_ziehen'   => 'or drop it here. It stays on your device, nothing is uploaded.',
		'pc_rechnet'  => 'Computing …',
		'pc_gut'      => '✔ Genuine: this file is the current version.',
		'pc_schlecht' => '✖ No match. Do not use this file.',
		'pc_warum'    => 'Possible reasons: an older version, a different file, saved with “Save page as” instead of the download, or modified. Download it again and repeat the check.',
		'pc_fehler'   => 'The file could not be read or computed.',
		'pc_grenzen'  => 'What the check code cannot do',
		'pc_g1'       => 'It does not help if GitHub and physikalis.de are both taken over at the same time. Then only the GnuPG signature protects you, with a key you already knew before.',
		'pc_g2'       => 'It applies to the downloaded file. If you open the reader directly in the browser, a hacked server can give you a different file than everyone else.',
		'pc_g3'       => 'So for your real vault: download, check and keep exactly this file.',
		'pc_g4'       => 'The reader itself shows no check code. A file showing its own code proves nothing.',
		'lies'      => 'Please read first',
		'p1'        => 'The reader is a single HTML file. It opens your <code>.kdbx</code> file only in your browser and sends nothing to the internet: the file forbids itself any network connection (Content Security Policy <code>connect-src \'none\'</code>).',
		'p2'        => '<strong>Even so, I cannot guarantee that nobody has swapped lines of code</strong> – on this server, in transit or on your computer. A modified file could capture your master password. Therefore:',
		'li1'       => 'Download the file; do not use it with your real vault directly from this page.',
		'li2'       => 'Check the checksum and signature (see below). If anything does not match: <strong>do not open it</strong>.',
		'li3'       => 'Keep the verified file offline and always use that copy.',
		'alltag'    => 'For everyday use, prefer the Cardfold app, KeePassXC or KeePassDX.',
		'herunter'  => 'Download',
		'datei'     => 'File',
		'groesse'   => 'Size',
		'wozu'      => 'Purpose',
		'd_leser'   => 'the reader itself (works offline)',
		'd_summen'  => 'checksums',
		'd_sig'     => 'signature of the checksums',
		'd_schl'    => 'public key for checking the signature',
		'd_liz'     => 'licenses of the libraries and fonts',
		'version'   => 'Version 0.1.0 of December 12, 2026 · SHA-256 of <code>Cardfold Leser.html</code>:',
		'pruefen'   => 'Verify',
		'schritt1'  => '<strong>1. Checksum</strong> – must match the line in <code>SHA256SUMS.txt</code> exactly.',
		'schritt2'  => '<strong>2. Signature</strong> – shows that the checksums come from me (GnuPG, on Windows e.g. Gpg4win):',
		'fp'        => 'The key must have this fingerprint:',
		'wkd'       => 'The first command fetches the key via the Web Key Directory of this domain; alternatively it is listed above as <code>physikalis-signatur.asc</code> (<code>gpg --import physikalis-signatur.asc</code>). To be honest: both ways go through this server. If you want to be completely sure, have the fingerprint confirmed through a second channel, for example in person.',
		'kann'      => '<strong>What the reader can do:</strong> view folders, cards with card image (front and back), logins, notes and attachments; copy values (the clipboard is cleared after 30 s); lock after 5 min of inactivity; German, English, Spanish; key file supported.',
		'kannnicht' => '<strong>What it deliberately cannot do:</strong> edit, save, sync or upload anything. Bank and card network logos are not included.',
		'lizenz'    => 'License',
		'lizenz_t'  => 'GPL-3.0-or-later. The licenses of the libraries and fonts used are listed in <code>LIZENZEN.txt</code>.',
	),
	'es' => array(
		'pc_name'    => 'En SHA256SUMS.txt el archivo se llama index.html, como en GitHub.',
		'pc_wozu'     => 'Aquí ves si el archivo que descargaste es el auténtico. Compruébalo siempre en la página de la que no lo descargaste: un archivo de GitHub en physikalis.de y al revés.',
		'pc_soll'     => 'Código de comprobación de la versión actual',
		'pc_pruefen'  => 'Tu archivo',
		'pc_waehlen'  => 'Elegir archivo',
		'pc_ziehen'   => 'o suéltalo aquí. Se queda en tu dispositivo, no se envía nada.',
		'pc_rechnet'  => 'Calculando …',
		'pc_gut'      => '✔ Auténtico: el archivo es la versión actual.',
		'pc_schlecht' => '✖ No coincide. No uses este archivo.',
		'pc_warum'    => 'Posibles motivos: una versión anterior, otro archivo, guardado con «Guardar página» en lugar de la descarga, o modificado. Descárgalo de nuevo y repite la comprobación.',
		'pc_fehler'   => 'No se pudo leer o calcular el archivo.',
		'pc_grenzen'  => 'Lo que el código no puede hacer',
		'pc_g1'       => 'No ayuda si GitHub y physikalis.de están comprometidos al mismo tiempo. Entonces solo protege la firma GnuPG con una clave que ya conocías antes.',
		'pc_g2'       => 'Vale para el archivo descargado. Si abres el lector directamente en el navegador, un servidor atacado puede darte un archivo distinto que a los demás.',
		'pc_g3'       => 'Por eso, para tu bóveda real: descarga, comprueba y guarda exactamente ese archivo.',
		'pc_g4'       => 'El propio lector no muestra ningún código. Un archivo que muestra su propio código no demuestra nada.',
		'lies'      => 'Léelo primero',
		'p1'        => 'El lector es un único archivo HTML. Abre tu archivo <code>.kdbx</code> solo en tu navegador y no envía nada a internet: el propio archivo se prohíbe cualquier conexión de red (Content Security Policy <code>connect-src \'none\'</code>).',
		'p2'        => '<strong>Aun así, ni yo puedo garantizar que nadie haya cambiado líneas de código</strong>: en este servidor, por el camino o en tu computadora. Un archivo modificado podría leer tu contraseña maestra. Por eso:',
		'li1'       => 'Descarga el archivo; no lo uses con tu bóveda real directamente desde esta página.',
		'li2'       => 'Comprueba la suma de verificación y la firma (ver abajo). Si algo no coincide: <strong>no lo abras</strong>.',
		'li3'       => 'Guarda el archivo comprobado sin conexión y usa siempre esa copia.',
		'alltag'    => 'Para el día a día es mejor la app Cardfold, KeePassXC o KeePassDX.',
		'herunter'  => 'Descargar',
		'datei'     => 'Archivo',
		'groesse'   => 'Tamaño',
		'wozu'      => 'Para qué',
		'd_leser'   => 'el lector (funciona sin conexión)',
		'd_summen'  => 'sumas de verificación',
		'd_sig'     => 'firma de las sumas de verificación',
		'd_schl'    => 'clave pública para comprobar la firma',
		'd_liz'     => 'licencias de las bibliotecas y fuentes',
		'version'   => 'Versión 0.1.0 del 12/12/2026 · SHA-256 de <code>Cardfold Leser.html</code>:',
		'pruefen'   => 'Comprobar',
		'schritt1'  => '<strong>1. Suma de verificación</strong>: debe coincidir exactamente con la línea de <code>SHA256SUMS.txt</code>.',
		'schritt2'  => '<strong>2. Firma</strong>: muestra que las sumas de verificación son mías (GnuPG, en Windows p. ej. Gpg4win):',
		'fp'        => 'La clave debe tener esta huella digital:',
		'wkd'       => 'El primer comando obtiene la clave a través del Web Key Directory de este dominio; también está arriba como <code>physikalis-signatur.asc</code> (<code>gpg --import physikalis-signatur.asc</code>). Para ser sincero: ambos caminos pasan por este servidor. Si quieres total seguridad, haz que te confirmen la huella digital por un segundo camino, por ejemplo en persona.',
		'kann'      => '<strong>Lo que puede hacer el lector:</strong> ver carpetas, tarjetas con su imagen (anverso y reverso), inicios de sesión, notas y adjuntos; copiar valores (el portapapeles se vacía a los 30 s); bloqueo tras 5 min sin uso; alemán, inglés y español; admite archivo de clave.',
		'kannnicht' => '<strong>Lo que a propósito no puede hacer:</strong> modificar, guardar, sincronizar ni subir nada. No incluye logotipos de bancos ni de redes de tarjetas.',
		'lizenz'    => 'Licencia',
		'lizenz_t'  => 'GPL-3.0-or-later. Las licencias de las bibliotecas y fuentes utilizadas figuran en <code>LIZENZEN.txt</code>.',
	),
);
$t = $ph_cf_t[ $ph_cf_l ];

$ph_cf_dateien = array(
	array( 'Cardfold Leser.html', $t['d_leser'] ),
	array( 'SHA256SUMS.txt', $t['d_summen'] ),
	array( 'SHA256SUMS.txt.asc', $t['d_sig'] ),
	array( 'physikalis-signatur.asc', $t['d_schl'] ),
	array( 'LIZENZEN.txt', $t['d_liz'] ),
);

$ph_cf_groesse = static function ( $bytes ) {
	if ( $bytes >= 1048576 ) {
		return number_format_i18n( $bytes / 1048576, 1 ) . ' MB';
	}
	return max( 1, (int) ceil( $bytes / 1024 ) ) . ' KB';
};

$ph_cf_hash = '';
if ( is_readable( $ph_cf_ordner . 'SHA256SUMS.txt' ) ) {
	foreach ( file( $ph_cf_ordner . 'SHA256SUMS.txt' ) as $ph_cf_zeile ) {
		if ( preg_match( '/^[0-9a-f]{64} [ *](Cardfold Leser|index)\.html\s*$/', $ph_cf_zeile ) ) { // auf GitHub heißt dieselbe Datei index.html
			$ph_cf_hash = substr( trim( $ph_cf_zeile ), 0, 64 );
		}
	}
}
/* Prüfcode: erscheint erst, wenn die Sollwerte (pruefcode.json aus dem Cardfold-Bau, aus der signierten Prüfsumme) hier liegen */
$ph_cf_pc = is_readable( $ph_cf_ordner . 'pruefcode.json' ) ? json_decode( file_get_contents( $ph_cf_ordner . 'pruefcode.json' ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions
if ( ! is_array( $ph_cf_pc ) || 1 !== ( $ph_cf_pc['verfahren'] ?? 0 ) || ! preg_match( '/^[0-9a-f]{64}$/', $ph_cf_pc['sha256'] ?? '' ) || 6 !== count( $ph_cf_pc['code'] ?? array() ) ) {
	$ph_cf_pc = null;
}
if ( $ph_cf_pc ) {
	wp_enqueue_script( 'physikalis-cardfold-pruefcode', plugins_url( 'pruefcode.js', __FILE__ ), array(), PHYSIKALIS_WERKZEUGE_VERSION, array( 'in_footer' => true ) );
	wp_enqueue_script( 'physikalis-cardfold-pruefen', plugins_url( 'pruefen.js', __FILE__ ), array( 'physikalis-cardfold-pruefcode' ), PHYSIKALIS_WERKZEUGE_VERSION, array( 'in_footer' => true ) );
	$ph_cf_js = array();
	foreach ( array( 'rechnet', 'gut', 'schlecht', 'warum', 'fehler' ) as $ph_cf_k ) {
		$ph_cf_js[ $ph_cf_k ] = $t[ 'pc_' . $ph_cf_k ];
	}
}
$ph_cf_html = static function ( $s ) {
	return wp_kses( $s, array( 'code' => array(), 'strong' => array() ) );
};
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-cf' ) ); ?>>
	<div class="ph-cf-warnung">
		<h2><?php echo esc_html( $t['lies'] ); ?></h2>
		<p><?php echo $ph_cf_html( $t['p1'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
		<p><?php echo $ph_cf_html( $t['p2'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
		<ol>
			<li><?php echo $ph_cf_html( $t['li1'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></li>
			<li><?php echo $ph_cf_html( $t['li2'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></li>
			<li><?php echo $ph_cf_html( $t['li3'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></li>
		</ol>
		<p><?php echo esc_html( $t['alltag'] ); ?></p>
	</div>

	<h2><?php echo esc_html( $t['herunter'] ); ?></h2>
	<table>
		<tr><th><?php echo esc_html( $t['datei'] ); ?></th><th><?php echo esc_html( $t['groesse'] ); ?></th><th><?php echo esc_html( $t['wozu'] ); ?></th></tr>
		<?php foreach ( $ph_cf_dateien as $ph_cf_d ) : ?>
			<?php
			if ( ! is_readable( $ph_cf_ordner . $ph_cf_d[0] ) ) {
				continue;
			}
			?>
			<tr>
				<td><a href="<?php echo esc_url( $ph_cf_url . rawurlencode( $ph_cf_d[0] ) ); ?>" download="<?php echo esc_attr( $ph_cf_d[0] ); ?>"><?php echo esc_html( $ph_cf_d[0] ); ?></a></td>
				<td><?php echo esc_html( $ph_cf_groesse( filesize( $ph_cf_ordner . $ph_cf_d[0] ) ) ); ?></td>
				<td><?php echo esc_html( $ph_cf_d[1] ); ?></td>
			</tr>
		<?php endforeach; ?>
	</table>
	<?php if ( $ph_cf_hash ) : ?>
		<p><?php echo $ph_cf_html( $t['version'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?><br><code class="ph-cf-hash"><?php echo esc_html( $ph_cf_hash ); ?></code></p>
	<?php endif; ?>

	<h2><?php echo esc_html( $t['pruefen'] ); ?></h2>
	<?php if ( $ph_cf_pc ) : ?>
		<div class="ph-cf-pruefen" data-soll="<?php echo esc_attr( $ph_cf_pc['sha256'] ); ?>" data-sprache="<?php echo esc_attr( $ph_cf_l ); ?>" data-texte="<?php echo esc_attr( wp_json_encode( $ph_cf_js ) ); ?>">
			<p><?php echo esc_html( $t['pc_wozu'] ); ?></p>
			<h3><?php echo esc_html( $t['pc_soll'] ); ?></h3>
			<ul class="ph-cf-code wp-exclude-emoji">
				<?php foreach ( $ph_cf_pc['code'] as $ph_cf_c ) : ?>
					<li><span><?php echo esc_html( $ph_cf_c['emoji'] ); ?></span><?php echo esc_html( $ph_cf_c[ $ph_cf_l ] ); ?></li>
				<?php endforeach; ?>
			</ul>
			<label class="ph-cf-feld" hidden><input type="file"><strong><?php echo esc_html( $t['pc_waehlen'] ); ?></strong> <?php echo esc_html( $t['pc_ziehen'] ); ?></label>
			<div class="ph-cf-ergebnis" aria-live="polite"></div>
			<details><summary><?php echo esc_html( $t['pc_grenzen'] ); ?></summary>
				<ul><?php foreach ( array( 'g1', 'g2', 'g3', 'g4' ) as $ph_cf_k ) : ?><li><?php echo esc_html( $t[ 'pc_' . $ph_cf_k ] ); ?></li><?php endforeach; ?></ul>
			</details>
		</div>
	<?php endif; ?>
	<p><?php echo $ph_cf_html( $t['schritt1'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
	<p>Windows (PowerShell):</p>
	<pre>Get-FileHash ".\Cardfold Leser.html" -Algorithm SHA256</pre>
	<p>macOS / Linux:</p>
	<?php if ( $ph_cf_pc ) : ?>
		<pre>shasum -a 256 "Cardfold Leser.html"</pre>
		<p><?php echo esc_html( $t['pc_name'] ); ?></p>
	<?php else : ?>
		<pre>sha256sum -c SHA256SUMS.txt</pre>
	<?php endif; ?>
	<p><?php echo $ph_cf_html( $t['schritt2'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
	<pre>gpg --locate-keys github@physikalis.de
gpg --verify SHA256SUMS.txt.asc SHA256SUMS.txt</pre>
	<p><?php echo esc_html( $t['fp'] ); ?></p>
	<p class="ph-cf-fp">3A88 7E05 9FE0 9E32 06DB&nbsp;&nbsp;1B23 E02A 8900 8AA8 2FD2</p>
	<p><?php echo $ph_cf_html( $t['wkd'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>

	<div class="ph-cf-info">
		<p><?php echo $ph_cf_html( $t['kann'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
		<p><?php echo $ph_cf_html( $t['kannnicht'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
	</div>

	<h2><?php echo esc_html( $t['lizenz'] ); ?></h2>
	<p><?php echo $ph_cf_html( $t['lizenz_t'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
</div>
