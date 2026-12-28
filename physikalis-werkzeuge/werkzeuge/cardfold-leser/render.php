<?php
/**
 * Seite des Cardfold Readers: Start, Anleitung für iPhone und iPad, Prüfcode.
 * Der Reader selbst liegt in zwei gleichen Kopien auf cardfold.physikalis.de und auf GitHub, bewusst nicht in WordPress.
 * Nach jeder neuen Fassung pruefcode.json aus dem Cardfold-Bau (dist/github) hier ersetzen.
 * Texte in der Sprache der Seite (de, en, es).
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$ph_cf_l = function_exists( 'physikalis_wz_sprache' ) ? physikalis_wz_sprache() : 'de';
$ph_cf_l = in_array( $ph_cf_l, array( 'de', 'en', 'es' ), true ) ? $ph_cf_l : 'de';

/* Texte: HTML ist erlaubt (fest im Code, keine Eingaben) */
$ph_cf_t = array(
	'de' => array(
		'pc_soll' => 'Prüfcode der aktuellen Fassung',
		'pc_pruefen' => 'Deine Datei',
		'pc_waehlen' => 'Datei auswählen',
		'pc_ziehen' => 'oder hierher ziehen. Sie bleibt auf deinem Gerät, nichts wird übertragen.',
		'pc_rechnet' => 'Wird berechnet …',
		'pc_gut' => '✔ Echt: Die Datei ist die aktuelle Fassung.',
		'pc_schlecht' => '✖ Stimmt nicht überein. Diese Datei nicht benutzen.',
		'pc_warum' => 'Mögliche Gründe: eine ältere Fassung, eine andere Datei, mit „Seite speichern“ statt über den Download geholt oder verändert. Lade sie neu herunter und prüfe noch einmal.',
		'pc_fehler' => 'Die Datei ließ sich nicht lesen oder berechnen.',
		'pc_grenzen' => 'Was der Prüfcode nicht kann',
		'pc_g1' => 'Sind GitHub und physikalis.de gleichzeitig übernommen, hilft er nicht. Dann schützt nur die GnuPG-Signatur mit einem Schlüssel, den du schon vorher kanntest.',
		'pc_g2' => 'Er gilt für die heruntergeladene Datei. Beim direkten Öffnen im Browser kann ein gehackter Server dir eine andere Datei geben als allen anderen.',
		'pc_g3' => 'Für deinen echten Tresor deshalb: herunterladen, prüfen und genau diese Datei behalten.',
		'pc_g4' => 'Der Reader selbst zeigt keinen Prüfcode an. Eine Datei, die ihren eigenen Code anzeigt, beweist damit nichts.',
		'lies' => 'Bitte zuerst lesen',
		'pruefen' => 'Prüfen',
		'fp' => 'Der Schlüssel muss diesen Fingerabdruck haben:',
		'kann' => '<strong>Was der Leser kann:</strong> Ordner, Karten mit Kartenbild (Vorder- und Rückseite), Anmeldungen, Notizen und Anhänge ansehen; Werte kopieren (die Zwischenablage wird nach 30 s geleert); Sperre nach 5 min ohne Bedienung; Deutsch, Englisch, Spanisch; Schlüsseldatei möglich.',
		'kannnicht' => '<strong>Was er absichtlich nicht kann:</strong> ändern, speichern, synchronisieren, irgendetwas hochladen. Bank- und Kartennetz-Logos sind nicht enthalten.',
		'lizenz' => 'Lizenz',
		'start' => 'Cardfold Reader starten',
		'adresse' => 'Adresse: <code>cardfold.physikalis.de</code>. Sieh in der Adresszeile nach, dass du genau dort gelandet bist.',
		'zweite' => 'Dieselbe Fassung auf GitHub starten',
		'ios' => 'Auf iPhone und iPad',
		'ios1' => 'Den Knopf oben in <strong>Safari</strong> öffnen und warten, bis dort <strong>„Geprüft“</strong> steht.',
		'ios2' => 'Auf <strong>„Teilen“</strong> tippen, dann <strong>„Zum Home-Bildschirm“</strong>.',
		'ios3' => 'Ab jetzt über das Symbol starten und die Tresordatei wählen.',
		'andere' => '<strong>Android und PC:</strong> In Chrome und Edge zeigt der Reader nach der Prüfung selbst einen Knopf zum Installieren.',
		'p1' => 'Dein Tresor wird nur in deinem Browser entschlüsselt und nirgends hochgeladen. Die Seite selbst kommt aber von einem Server. Wer diesen Server oder mein Konto dort übernimmt, kann eine veränderte Fassung ausliefern, die dein Hauptpasswort mitliest. Du würdest es beim Benutzen nicht merken. Dasselbe gilt für den Knopf auf dieser Seite: Er könnte ausgetauscht werden.',
		'p2' => 'Der Reader liegt zweimal vor, auf physikalis.de und auf GitHub. Installieren und aktualisieren lässt er sich nur, wenn beide Kopien Datei für Datei gleich sind und alle Prüfsummen stimmen. Sonst warnt er und öffnet keinen Tresor, eine schon installierte Fassung bleibt, wie sie ist. Wer den Server beherrscht, von dem du installierst, könnte diese Prüfung entfernen. Deshalb vergleichen zwei tägliche Prüfungen beide Kopien mit meinen Prüfsummen und schlagen Alarm.',
		'p3' => 'Nutzung auf eigene Gefahr, ohne Gewähr und, soweit gesetzlich zulässig, ohne Haftung.',
		'sicher' => 'Sicherer sind fest installierte Programme:',
		'app' => 'oder die Cardfold-App.',
		'pc_wozu' => 'Hier siehst du, ob deine heruntergeladene Datei die echte ist. Die Datei kommt von GitHub, der Prüfcode von physikalis.de.',
		'laden' => 'Zum Prüfen die Dateien von GitHub herunterladen (ZIP)',
		'laden2' => 'Entpacken und unten die Datei <code>index.html</code> auswählen. Nicht „Seite speichern“ benutzen, das verändert die Datei. Die geprüfte <code>index.html</code> läuft auch direkt von deiner Festplatte.',
		'version' => 'Version %s · SHA-256 von <code>index.html</code>:',
		'sig' => '<strong>Prüfsummen und Signatur selbst prüfen</strong> (GnuPG, unter Windows z. B. Gpg4win), im entpackten Ordner:',
		'lizenz_t' => 'GPL-3.0-or-later. Die Lizenzen der verwendeten Bibliotheken und Schriften stehen in <code>LIZENZEN.txt</code>. Quelltext:',
	),
	'en' => array(
		'pc_soll' => 'Check code of the current version',
		'pc_pruefen' => 'Your file',
		'pc_waehlen' => 'Choose file',
		'pc_ziehen' => 'or drop it here. It stays on your device, nothing is uploaded.',
		'pc_rechnet' => 'Computing …',
		'pc_gut' => '✔ Genuine: this file is the current version.',
		'pc_schlecht' => '✖ No match. Do not use this file.',
		'pc_warum' => 'Possible reasons: an older version, a different file, saved with “Save page as” instead of the download, or modified. Download it again and repeat the check.',
		'pc_fehler' => 'The file could not be read or computed.',
		'pc_grenzen' => 'What the check code cannot do',
		'pc_g1' => 'It does not help if GitHub and physikalis.de are both taken over at the same time. Then only the GnuPG signature protects you, with a key you already knew before.',
		'pc_g2' => 'It applies to the downloaded file. If you open the reader directly in the browser, a hacked server can give you a different file than everyone else.',
		'pc_g3' => 'So for your real vault: download, check and keep exactly this file.',
		'pc_g4' => 'The reader itself shows no check code. A file showing its own code proves nothing.',
		'lies' => 'Please read first',
		'pruefen' => 'Verify',
		'fp' => 'The key must have this fingerprint:',
		'kann' => '<strong>What the reader can do:</strong> view folders, cards with card image (front and back), logins, notes and attachments; copy values (the clipboard is cleared after 30 s); lock after 5 min of inactivity; German, English, Spanish; key file supported.',
		'kannnicht' => '<strong>What it deliberately cannot do:</strong> edit, save, sync or upload anything. Bank and card network logos are not included.',
		'lizenz' => 'License',
		'start' => 'Open Cardfold Reader',
		'adresse' => 'Address: <code>cardfold.physikalis.de</code>. Check the address bar to make sure you are exactly there.',
		'zweite' => 'Open the same version on GitHub',
		'ios' => 'On iPhone and iPad',
		'ios1' => 'Open the button above in <strong>Safari</strong> and wait until it says <strong>“Verified”</strong>.',
		'ios2' => 'Tap <strong>“Share”</strong>, then <strong>“Add to Home Screen”</strong>.',
		'ios3' => 'From now on, start it from the icon and choose your vault file.',
		'andere' => '<strong>Android and PC:</strong> in Chrome and Edge the reader itself shows an install button once the check has passed.',
		'p1' => 'Your vault is decrypted only in your browser and is not uploaded anywhere. The page itself, however, comes from a server. Anyone who takes over that server or my account there can deliver a modified version that captures your master password. You would not notice while using it. The same applies to the button on this page: it could be replaced.',
		'p2' => 'There are two copies of the reader, on physikalis.de and on GitHub. It can only be installed or updated if both copies are identical file by file and all checksums match. Otherwise it warns you and does not open a vault, and a version you already installed stays as it is. Anyone who controls the server you install from could remove this check. That is why two daily checks compare both copies with my checksums and raise an alarm.',
		'p3' => 'Use at your own risk, without warranty and, as far as the law permits, without liability.',
		'sicher' => 'Programs installed on your device are safer:',
		'app' => 'or the Cardfold app.',
		'pc_wozu' => 'See whether the file you downloaded is the genuine one. The file comes from GitHub, the check code from physikalis.de.',
		'laden' => 'Download the files from GitHub for checking (ZIP)',
		'laden2' => 'Unpack it and choose the file <code>index.html</code> below. Do not use “Save page as”, it changes the file. The verified <code>index.html</code> also runs directly from your disk.',
		'version' => 'Version %s · SHA-256 of <code>index.html</code>:',
		'sig' => '<strong>Check checksums and signature yourself</strong> (GnuPG, on Windows e.g. Gpg4win), in the unpacked folder:',
		'lizenz_t' => 'GPL-3.0-or-later. The licenses of the libraries and fonts used are listed in <code>LIZENZEN.txt</code>. Source code:',
	),
	'es' => array(
		'pc_soll' => 'Código de comprobación de la versión actual',
		'pc_pruefen' => 'Tu archivo',
		'pc_waehlen' => 'Elegir archivo',
		'pc_ziehen' => 'o suéltalo aquí. Se queda en tu dispositivo, no se envía nada.',
		'pc_rechnet' => 'Calculando …',
		'pc_gut' => '✔ Auténtico: el archivo es la versión actual.',
		'pc_schlecht' => '✖ No coincide. No uses este archivo.',
		'pc_warum' => 'Posibles motivos: una versión anterior, otro archivo, guardado con «Guardar página» en lugar de la descarga, o modificado. Descárgalo de nuevo y repite la comprobación.',
		'pc_fehler' => 'No se pudo leer o calcular el archivo.',
		'pc_grenzen' => 'Lo que el código no puede hacer',
		'pc_g1' => 'No ayuda si GitHub y physikalis.de están comprometidos al mismo tiempo. Entonces solo protege la firma GnuPG con una clave que ya conocías antes.',
		'pc_g2' => 'Vale para el archivo descargado. Si abres el lector directamente en el navegador, un servidor atacado puede darte un archivo distinto que a los demás.',
		'pc_g3' => 'Por eso, para tu bóveda real: descarga, comprueba y guarda exactamente ese archivo.',
		'pc_g4' => 'El propio lector no muestra ningún código. Un archivo que muestra su propio código no demuestra nada.',
		'lies' => 'Léelo primero',
		'pruefen' => 'Comprobar',
		'fp' => 'La clave debe tener esta huella digital:',
		'kann' => '<strong>Lo que puede hacer el lector:</strong> ver carpetas, tarjetas con su imagen (anverso y reverso), inicios de sesión, notas y adjuntos; copiar valores (el portapapeles se vacía a los 30 s); bloqueo tras 5 min sin uso; alemán, inglés y español; admite archivo de clave.',
		'kannnicht' => '<strong>Lo que a propósito no puede hacer:</strong> modificar, guardar, sincronizar ni subir nada. No incluye logotipos de bancos ni de redes de tarjetas.',
		'lizenz' => 'Licencia',
		'start' => 'Abrir Cardfold Reader',
		'adresse' => 'Dirección: <code>cardfold.physikalis.de</code>. Comprueba en la barra de direcciones que estás exactamente ahí.',
		'zweite' => 'Abrir la misma versión en GitHub',
		'ios' => 'En iPhone y iPad',
		'ios1' => 'Abre el botón de arriba en <strong>Safari</strong> y espera hasta que aparezca <strong>«Comprobado»</strong>.',
		'ios2' => 'Toca <strong>«Compartir»</strong> y luego <strong>«Añadir a pantalla de inicio»</strong>.',
		'ios3' => 'A partir de ahora, ábrelo desde el icono y elige el archivo de tu bóveda.',
		'andere' => '<strong>Android y PC:</strong> en Chrome y Edge el propio lector muestra un botón para instalarlo después de la comprobación.',
		'p1' => 'Tu bóveda se descifra solo en tu navegador y no se sube a ningún sitio. Pero la página viene de un servidor. Quien se apodere de ese servidor o de mi cuenta puede entregar una versión modificada que lea tu contraseña maestra. Al usarla no lo notarías. Lo mismo vale para el botón de esta página: alguien podría cambiarlo.',
		'p2' => 'Hay dos copias del lector, en physikalis.de y en GitHub. Solo se puede instalar o actualizar si ambas copias son idénticas archivo por archivo y todas las sumas de comprobación coinciden. Si no, avisa y no abre ninguna bóveda, y la versión que ya tengas instalada se queda como está. Quien controle el servidor desde el que instalas podría quitar esta comprobación. Por eso, dos comprobaciones diarias comparan ambas copias con mis sumas y dan la alarma.',
		'p3' => 'Uso bajo tu propia responsabilidad, sin garantía y, en la medida en que la ley lo permita, sin responsabilidad por daños.',
		'sicher' => 'Son más seguros los programas instalados en tu dispositivo:',
		'app' => 'o la app Cardfold.',
		'pc_wozu' => 'Aquí ves si el archivo que descargaste es el auténtico. El archivo viene de GitHub y el código de comprobación, de physikalis.de.',
		'laden' => 'Descargar los archivos de GitHub para comprobarlos (ZIP)',
		'laden2' => 'Descomprímelo y elige abajo el archivo <code>index.html</code>. No uses «Guardar página», porque modifica el archivo. El <code>index.html</code> comprobado también funciona directamente desde tu disco.',
		'version' => 'Versión %s · SHA-256 de <code>index.html</code>:',
		'sig' => '<strong>Comprobar tú mismo las sumas y la firma</strong> (GnuPG, en Windows p. ej. Gpg4win), en la carpeta descomprimida:',
		'lizenz_t' => 'GPL-3.0-or-later. Las licencias de las bibliotecas y fuentes utilizadas figuran en <code>LIZENZEN.txt</code>. Código fuente:',
	),
);
$t = $ph_cf_t[ $ph_cf_l ];

/* Sollwerte: fest auf diesem Server, nie von GitHub geladen */
$ph_cf_pc = is_readable( __DIR__ . '/pruefcode.json' ) ? json_decode( file_get_contents( __DIR__ . '/pruefcode.json' ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions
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
	<p class="ph-cf-start"><a href="https://cardfold.physikalis.de/" rel="noopener"><?php echo esc_html( $t['start'] ); ?></a></p>
	<p><?php echo $ph_cf_html( $t['adresse'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?> <a href="https://physikalis.github.io/cardfold-reader/" rel="noopener"><?php echo esc_html( $t['zweite'] ); ?></a></p>

	<h2><?php echo esc_html( $t['ios'] ); ?></h2>
	<ol>
		<li><?php echo $ph_cf_html( $t['ios1'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></li>
		<li><?php echo $ph_cf_html( $t['ios2'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></li>
		<li><?php echo $ph_cf_html( $t['ios3'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></li>
	</ol>
	<p><?php echo $ph_cf_html( $t['andere'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>

	<div class="ph-cf-warnung">
		<h2><?php echo esc_html( $t['lies'] ); ?></h2>
		<p><?php echo esc_html( $t['p1'] ); ?></p>
		<p><?php echo esc_html( $t['p2'] ); ?></p>
		<p><?php echo esc_html( $t['p3'] ); ?></p>
		<p><strong><?php echo esc_html( $t['sicher'] ); ?></strong> <a href="https://keepassium.com" rel="noopener">KeePassium</a> (iPhone), <a href="https://www.keepassdx.com" rel="noopener">KeePassDX</a> (Android), <a href="https://keepassxc.org" rel="noopener">KeePassXC</a> (PC) <?php echo esc_html( $t['app'] ); ?></p>
	</div>

	<h2><?php echo esc_html( $t['pruefen'] ); ?></h2>
	<?php if ( $ph_cf_pc ) : ?>
		<div class="ph-cf-pruefen" data-soll="<?php echo esc_attr( $ph_cf_pc['sha256'] ); ?>" data-sprache="<?php echo esc_attr( $ph_cf_l ); ?>" data-texte="<?php echo esc_attr( wp_json_encode( $ph_cf_js ) ); ?>">
			<p><?php echo esc_html( $t['pc_wozu'] ); ?></p>
			<p><a href="https://github.com/physikalis/cardfold-reader/archive/refs/heads/main.zip" rel="noopener"><?php echo esc_html( $t['laden'] ); ?></a>. <?php echo $ph_cf_html( $t['laden2'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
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
		<p><?php echo $ph_cf_html( sprintf( $t['version'], esc_html( $ph_cf_pc['version'] ?? '' ) ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?><br><code class="ph-cf-hash"><?php echo esc_html( $ph_cf_pc['sha256'] ); ?></code></p>
	<?php endif; ?>
	<p><?php echo $ph_cf_html( $t['sig'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
	<pre>gpg --locate-keys github@physikalis.de
gpg --verify SHA256SUMS.txt.asc SHA256SUMS.txt
sha256sum --ignore-missing -c SHA256SUMS.txt</pre>
	<p><?php echo esc_html( $t['fp'] ); ?></p>
	<p class="ph-cf-fp">3A88 7E05 9FE0 9E32 06DB&nbsp;&nbsp;1B23 E02A 8900 8AA8 2FD2</p>

	<div class="ph-cf-info">
		<p><?php echo $ph_cf_html( $t['kann'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
		<p><?php echo $ph_cf_html( $t['kannnicht'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?></p>
	</div>

	<h2><?php echo esc_html( $t['lizenz'] ); ?></h2>
	<p><?php echo $ph_cf_html( $t['lizenz_t'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- wp_kses ?> <a href="https://github.com/physikalis/cardfold" rel="noopener">github.com/physikalis/cardfold</a></p>
</div>
