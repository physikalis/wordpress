<?php
/**
 * Texte der Blöcke auf Englisch und Spanisch. Schlüssel ist der deutsche Text; ohne Übersetzung bleibt er stehen.
 * Die Texte des Ansichtsskripts stehen in assets/ansicht.js.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Sprache der angezeigten Seite (ohne Sprachmodul: Deutsch).
 */
function physikalis_block_sprache() {
	return function_exists( 'physikalis_aktuelle_sprache' ) ? physikalis_aktuelle_sprache() : 'de';
}

/**
 * Übersetzt einen Text der Blöcke.
 */
function physikalis_t( $text, $kuerzel = '' ) {
	static $texte = array(
		'en' => array(
			'Hier entstehen gerade Bausteine.'       => 'Lessons are on their way.',
			'Hier entstehen gerade Reihen.'          => 'Units are on their way.',
			'Themengebiet'                           => 'Topic area',
			'noch nichts'                            => 'nothing yet',
			'alle'                                   => 'all',
			'Nach Stufe filtern'                     => 'Filter by grade',
			'Zum Moodle-Kurs dieser Reihe'           => 'Moodle course for this unit (in German)',
			'Kahoot zu dieser Reihe'                 => 'Kahoot for this unit (in German)',
			'Moodle-Kurs zur Reihe'                  => 'Moodle course (in German)',
			'Kahoot zur Reihe'                       => 'Kahoot (in German)',
			'Baut auf'                               => 'Builds on',
			'Geht weiter in'                         => 'Continues in',
			'Verwandte Bausteine'                    => 'Related lessons',
			'Pfad'                                   => 'Breadcrumb',
			'Reihe'                                  => 'Unit',
			'Bausteine der Reihe'                    => 'Lessons in this unit',
			'In der Reihe blättern'                  => 'Browse this unit',
			'Zurück'                                 => 'Back',
			'Weiter'                                 => 'Next',
			'Alle Bausteine: %s'                     => 'All lessons: %s',
			'Glossar'                                => 'Glossary',
			'Fachbegriffe üben'                      => 'Practice the terms',
			'Für die Übung wird JavaScript benötigt.' => 'This exercise requires JavaScript.',
			'Video laden (YouTube)'                  => 'Load video (YouTube)',
			'Erst beim Laden überträgt YouTube Daten wie deine IP-Adresse an Google.' => 'Only when the video is loaded does YouTube send data such as your IP address to Google.',
			'Auf YouTube ansehen'                    => 'Watch on YouTube',
		),
		'es' => array(
			'Hier entstehen gerade Bausteine.'       => 'Las lecciones están en preparación.',
			'Hier entstehen gerade Reihen.'          => 'Las unidades están en preparación.',
			'Themengebiet'                           => 'Área temática',
			'noch nichts'                            => 'todavía nada',
			'alle'                                   => 'todos',
			'Nach Stufe filtern'                     => 'Filtrar por grado',
			'Zum Moodle-Kurs dieser Reihe'           => 'Curso de Moodle de esta unidad (en alemán)',
			'Kahoot zu dieser Reihe'                 => 'Kahoot de esta unidad (en alemán)',
			'Moodle-Kurs zur Reihe'                  => 'Curso de Moodle (en alemán)',
			'Kahoot zur Reihe'                       => 'Kahoot (en alemán)',
			'Baut auf'                               => 'Se basa en',
			'Geht weiter in'                         => 'Continúa en',
			'Verwandte Bausteine'                    => 'Lecciones relacionadas',
			'Pfad'                                   => 'Ruta',
			'Reihe'                                  => 'Unidad',
			'Bausteine der Reihe'                    => 'Lecciones de la unidad',
			'In der Reihe blättern'                  => 'Recorrer la unidad',
			'Zurück'                                 => 'Anterior',
			'Weiter'                                 => 'Siguiente',
			'Alle Bausteine: %s'                     => 'Todas las lecciones: %s',
			'Glossar'                                => 'Glosario',
			'Fachbegriffe üben'                      => 'Practica los términos',
			'Für die Übung wird JavaScript benötigt.' => 'Este ejercicio necesita JavaScript.',
			'Video laden (YouTube)'                  => 'Cargar video (YouTube)',
			'Erst beim Laden überträgt YouTube Daten wie deine IP-Adresse an Google.' => 'Solo al cargar el video, YouTube transmite a Google datos como tu dirección IP.',
			'Auf YouTube ansehen'                    => 'Ver en YouTube',
		),
	);
	return $texte[ $kuerzel ?: physikalis_block_sprache() ][ $text ] ?? $text;
}

/* Feste Texte im gespeicherten Markup von Rechenaufgabe und Video erst bei der Ausgabe übersetzen (der Editor prüft das Original). */
foreach ( array( 'rechenaufgabe', 'video' ) as $physikalis_block ) {
	add_filter(
		'render_block_physikalis/' . $physikalis_block,
		static function ( $html ) {
			if ( 'de' === physikalis_block_sprache() ) {
				return $html;
			}
			foreach ( array( 'Für die Übung wird JavaScript benötigt.', 'Video laden (YouTube)', 'Erst beim Laden überträgt YouTube Daten wie deine IP-Adresse an Google.', 'Auf YouTube ansehen' ) as $text ) {
				$html = str_replace( '>' . $text . '<', '>' . esc_html( physikalis_t( $text ) ) . '<', $html );
			}
			return $html;
		}
	);
}
unset( $physikalis_block );

/* ---------- Block: Glossar mit Zuordnungsübung ---------- */
function physikalis_render_glossar( $attribute ) {
	$erlaubt = array(
		'em'     => array(),
		'strong' => array(),
		'sub'    => array(),
		'sup'    => array(),
	);
	$html = '';
	foreach ( (array) ( $attribute['eintraege'] ?? array() ) as $e ) {
		if ( empty( $e['begriff'] ) || empty( $e['erklaerung'] ) ) {
			continue;
		}
		$html .= '<div><dt>' . wp_kses( $e['begriff'], $erlaubt ) . '</dt><dd>' . wp_kses( $e['erklaerung'], $erlaubt ) . '</dd></div>';
	}
	if ( '' === $html ) {
		return '';
	}
	$titel = $attribute['titel'] ?? '';
	return '<aside ' . get_block_wrapper_attributes( array( 'class' => 'ph-glossar' ) ) . '><p class="ph-glossar-titel">' . esc_html( $titel ?: physikalis_t( 'Glossar' ) ) . '</p><dl>' . $html . '</dl>'
		. '<details class="ph-glossar-ueben" hidden><summary>' . esc_html( physikalis_t( 'Fachbegriffe üben' ) ) . '</summary></details></aside>';
}
