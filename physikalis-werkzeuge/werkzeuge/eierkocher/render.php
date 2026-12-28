<?php
/**
 * Galil-Ei (Eieruhr) als Browser-App. Die App selbst (WebAssembly, Stimmen, Töne)
 * liegt unverändert in dateien/ und wird per iframe eingebettet; die Sprache der
 * Seite geht als ?sprache= an die App. Darüber ein kurzer Hinweis, was im Browser
 * anders ist als in der Android-App (in der App-Ansicht ausgeblendet).
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

$ph_ei_l = function_exists( 'physikalis_wz_sprache' ) ? physikalis_wz_sprache() : 'de';
$ph_ei_l = in_array( $ph_ei_l, array( 'de', 'en', 'es' ), true ) ? $ph_ei_l : 'de';
$ph_ei_v = file_exists( __DIR__ . '/dateien/VERSION.txt' ) ? trim( (string) file_get_contents( __DIR__ . '/dateien/VERSION.txt' ) ) : PHYSIKALIS_WERKZEUGE_VERSION; // phpcs:ignore WordPress.WP.AlternativeFunctions
/* Versionierter Pfad (dateien/.htaccess leitet v-<Version>/ auf dateien/ um): jede App-Fassung
   hat eigene Adressen für HTML, JS, WASM und Töne, kein Browser mischt alte Teile aus dem Cache. */
$ph_ei_pfad = 'v-' . preg_replace( '/[^A-Za-z0-9._-]/', '-', $ph_ei_v );
$ph_ei_src  = add_query_arg(
	array( 'sprache' => $ph_ei_l ),
	plugins_url( 'dateien/' . $ph_ei_pfad . '/index.html', __FILE__ )
);

/* App-Ansicht: ohne Internet startbar (assets/offline.js). Gespeichert werden nur Programm, Töne und die Stimmen dieser Sprache. */
if ( function_exists( 'physikalis_ist_app_ansicht' ) && physikalis_ist_app_ansicht() ) {
	$ph_ei_ordner  = __DIR__ . '/dateien/';
	$ph_ei_basis   = plugins_url( 'dateien/', __FILE__ );
	$ph_ei_dateien = array( $ph_ei_src );
	$ph_ei_alle    = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $ph_ei_ordner, FilesystemIterator::SKIP_DOTS ) );
	foreach ( $ph_ei_alle as $ph_ei_datei ) {
		$ph_ei_rel = str_replace( '\\', '/', substr( $ph_ei_datei->getPathname(), strlen( $ph_ei_ordner ) ) );
		if ( preg_match( '#^(icon\.png|pkg/.+\.(js|wasm)|sounds/.+|stimme/liste\.json|stimme/' . $ph_ei_l . '/.+)$#', $ph_ei_rel ) ) {
			$ph_ei_dateien[] = $ph_ei_basis . $ph_ei_pfad . '/' . implode( '/', array_map( 'rawurlencode', explode( '/', $ph_ei_rel ) ) );
		}
	}
	add_filter(
		'physikalis_app_fassung',
		static function ( $fassung ) use ( $ph_ei_pfad ) {
			return $ph_ei_pfad . '-' . $fassung;
		}
	);
	add_filter(
		'physikalis_offline',
		static function ( $daten ) use ( $ph_ei_dateien, $ph_ei_basis ) {
			$daten['dateien']  = $ph_ei_dateien;
			$daten['bereiche'] = array( wp_parse_url( $ph_ei_basis, PHP_URL_PATH ) ); // die App läuft in einem iframe
			$daten['timer']    = 'galil-ei/stand.json'; // bei laufendem Timer nie neu laden
			return $daten;
		}
	);
}

/* ENTWURF – Texte vor dem Freischalten vom Autor freigeben lassen */
$ph_ei_t = array(
	'de' => array(
		'titel'  => 'Gut zu wissen',
		'p1'     => '<strong>Lass diese Seite geöffnet und den Bildschirm eingeschaltet</strong>, solange die Eier kochen. Im Hintergrund oder bei gesperrtem Bildschirm kann der Browser nicht wecken.',
		'p2'     => 'Gegenüber der Android-App fehlen im Browser: eigene Aufnahmen, Sprachpakete und der Import eigener Motive. Die App gibt es hier auf Deutsch, Englisch und Spanisch.',
		'rahmen' => 'Eieruhr Galil-Ei',
		'ohne'   => 'Die Eieruhr braucht JavaScript und WebAssembly. Sie läuft vollständig in deinem Browser.',
	),
	'en' => array(
		'titel'  => 'Good to know',
		'p1'     => '<strong>Keep this page open and the screen on</strong> while the eggs are cooking. In the background or with the screen locked, the browser cannot sound the alarm.',
		'p2'     => 'Compared with the Android app, the browser version does not offer your own recordings, language packs or importing your own designs. Here the app is available in German, English and Spanish.',
		'rahmen' => 'Galil-Ei egg timer',
		'ohne'   => 'The egg timer needs JavaScript and WebAssembly. It runs entirely in your browser.',
	),
	'es' => array(
		'titel'  => 'Bueno saberlo',
		'p1'     => '<strong>Deja esta página abierta y la pantalla encendida</strong> mientras se cocinan los huevos. En segundo plano o con la pantalla bloqueada, el navegador no puede hacer sonar la alarma.',
		'p2'     => 'A diferencia de la app para Android, en el navegador no hay grabaciones propias, paquetes de idioma ni importación de motivos propios. Aquí la app está disponible en alemán, inglés y español.',
		'rahmen' => 'Temporizador de huevos Galil-Ei',
		'ohne'   => 'El temporizador necesita JavaScript y WebAssembly. Funciona completamente en tu navegador.',
	),
);
$ph_ei = $ph_ei_t[ $ph_ei_l ];
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'ph-ei' ) ); ?>>
	<aside class="ph-ei-hinweis">
		<h2><?php echo esc_html( $ph_ei['titel'] ); ?></h2>
		<p><?php echo wp_kses( $ph_ei['p1'], array( 'strong' => array() ) ); ?></p>
		<p><?php echo esc_html( $ph_ei['p2'] ); ?></p>
	</aside>
	<div class="ph-ei-app" data-werkzeug="eierkocher">
		<iframe class="ph-ei-rahmen" src="<?php echo esc_url( $ph_ei_src ); ?>" title="<?php echo esc_attr( $ph_ei['rahmen'] ); ?>" allow="geolocation; screen-wake-lock; autoplay; fullscreen" allowfullscreen loading="eager" referrerpolicy="same-origin"></iframe>
		<noscript><p><?php echo esc_html( $ph_ei['ohne'] ); ?></p></noscript>
	</div>
</div>
