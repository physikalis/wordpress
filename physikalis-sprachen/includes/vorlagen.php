<?php
/**
 * Texte und Verweise des Themes (Kopfzeile, Menü, Fußzeile, Suche, 404) in der Sprache der Seite.
 *
 * Das Theme bleibt deutsch und ist die einzige Quelle: Hier werden seine Texte ausgetauscht und
 * Verweise auf deutsche Seiten durch die übersetzten ersetzt (physikalis_pfad_in_sprache).
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Text des Themes in der Sprache der Seite.
 */
function physikalis_vorlagen_text( $text, $kuerzel ) {
	static $texte = array(
		'en' => array(
			'Themen'                         => 'Topics',
			'Physik und Methoden'            => 'Physics and Methods',
			'Optik'                          => 'Optics',
			'Mechanik'                       => 'Mechanics',
			'Energie und Wärme'              => 'Energy and Heat',
			'E-Lehre'                        => 'Electricity and Magnetism',
			'Schwingungen und Wellen'        => 'Oscillations and Waves',
			'Atom-, Kern- und Quantenphysik' => 'Atomic, Nuclear, and Quantum Physics',
			'Werkzeuge'                      => 'Tools',
			'Für Lehrer'                     => 'For Teachers',
			'Suche'                          => 'Search',
			'Suchen'                         => 'Search',
			'Suchbegriff'                    => 'Search term',
			'Inhalte: '                      => 'Content: ',
			'Programmcode: GPL-3.0'          => 'Program code: GPL-3.0',
			'Lizenz und Nutzung'             => 'License and Use',
			'Kontakt'                        => 'Contact',
			'Datenschutz'                    => 'Privacy Policy',
			'Impressum'                      => 'Legal Notice',
			'Für die DS Lima'                => 'For DS Lima',
			'by-nc-sa/4.0/deed.de'           => 'by-nc-sa/4.0/deed.en',
			'Seite nicht gefunden'           => 'Page Not Found',
			'Diese Seite gibt es nicht oder nicht mehr. Such danach oder wähle ein Thema.' => 'This page does not exist or no longer exists. Search for it or choose a topic.',
			'Dazu gibt es noch nichts. Versuch es mit einem anderen Begriff oder wähle auf der <a href="/">Startseite</a> ein Thema.' => 'There is nothing on this yet. Try another term or choose a topic on the <a href="/">home page</a>.',
		),
		'es' => array(
			'Themen'                         => 'Temas',
			'Physik und Methoden'            => 'Física y métodos',
			'Optik'                          => 'Óptica',
			'Mechanik'                       => 'Mecánica',
			'Energie und Wärme'              => 'Energía y calor',
			'E-Lehre'                        => 'Electricidad y magnetismo',
			'Schwingungen und Wellen'        => 'Oscilaciones y ondas',
			'Atom-, Kern- und Quantenphysik' => 'Física atómica, nuclear y cuántica',
			'Werkzeuge'                      => 'Herramientas',
			'Für Lehrer'                     => 'Para profesores',
			'Suche'                          => 'Buscar',
			'Suchen'                         => 'Buscar',
			'Suchbegriff'                    => 'Término de búsqueda',
			'Inhalte: '                      => 'Contenidos: ',
			'Programmcode: GPL-3.0'          => 'Código: GPL-3.0',
			'Lizenz und Nutzung'             => 'Licencia y uso',
			'Kontakt'                        => 'Contacto',
			'Datenschutz'                    => 'Protección de datos',
			'Impressum'                      => 'Aviso legal',
			'Für die DS Lima'                => 'Para la DS Lima',
			'by-nc-sa/4.0/deed.de'           => 'by-nc-sa/4.0/deed.es',
			'Seite nicht gefunden'           => 'Página no encontrada',
			'Diese Seite gibt es nicht oder nicht mehr. Such danach oder wähle ein Thema.' => 'Esta página no existe o ya no existe. Búscala o elige un tema.',
			'Dazu gibt es noch nichts. Versuch es mit einem anderen Begriff oder wähle auf der <a href="/">Startseite</a> ein Thema.' => 'Todavía no hay nada sobre esto. Prueba con otro término o elige un tema en la <a href="/">página de inicio</a>.',
		),
	);
	return $texte[ $kuerzel ][ $text ] ?? $text;
}

/**
 * Verweise auf deutsche Seiten in die Seitensprache umschreiben; ohne Fassung bleibt der Verweis und bekommt hreflang="de".
 */
function physikalis_vorlagen_verweise( $html, $kuerzel ) {
	return preg_replace_callback(
		'#href="(/(?:[a-z0-9-]+/)*)"#',
		static function ( $m ) use ( $kuerzel ) {
			$sprache = physikalis_sprachen()[ $kuerzel ];
			if ( 0 === strpos( $m[1], '/' . $sprache['praefix'] . '/' ) ) {
				return $m[0];
			}
			$ziel = physikalis_pfad_in_sprache( $m[1], $kuerzel );
			return $ziel ? 'href="' . esc_url( $ziel ) . '"' : $m[0] . ' hreflang="de"';
		},
		$html
	);
}

/**
 * Menüeinträge des Themes (auch Untermenüs) übersetzen.
 */
function physikalis_menue_uebersetzt( $bloecke, $kuerzel ) {
	foreach ( $bloecke as &$b ) {
		if ( isset( $b['attrs']['label'] ) ) {
			$b['attrs']['label'] = physikalis_vorlagen_text( $b['attrs']['label'], $kuerzel );
		}
		if ( isset( $b['attrs']['url'] ) && '/' === ( $b['attrs']['url'][0] ?? '' ) ) {
			$b['attrs']['url'] = physikalis_pfad_in_sprache( $b['attrs']['url'], $kuerzel ) ?: $b['attrs']['url'];
		}
		if ( ! empty( $b['innerBlocks'] ) ) {
			$b['innerBlocks'] = physikalis_menue_uebersetzt( $b['innerBlocks'], $kuerzel );
		}
	}
	return $bloecke;
}

/* Hauptmenü des Themes (Klasse ph-hauptmenue) vor der Ausgabe übersetzen. */
add_filter(
	'render_block_data',
	static function ( $block ) {
		if ( 'core/navigation' !== ( $block['blockName'] ?? '' ) || is_admin() || false === strpos( ' ' . ( $block['attrs']['className'] ?? '' ) . ' ', ' ph-hauptmenue ' ) ) {
			return $block;
		}
		$kuerzel = physikalis_aktuelle_sprache();
		if ( 'de' !== $kuerzel ) {
			$block['innerBlocks'] = physikalis_menue_uebersetzt( $block['innerBlocks'], $kuerzel );
		}
		return $block;
	}
);

/* Kopf- und Fußzeile: Texte zwischen Tags bzw. in Beschriftungen, Verweise, Startadresse und Sprache der Suche. */
add_filter(
	'render_block_core/template-part',
	static function ( $html, $block ) {
		$teil    = $block['attrs']['slug'] ?? '';
		$kuerzel = physikalis_aktuelle_sprache();
		if ( is_admin() || 'de' === $kuerzel || ! in_array( $teil, array( 'header', 'footer' ), true ) ) {
			return $html;
		}
		if ( 'header' === $teil ) {
			$suche = physikalis_vorlagen_text( 'Suche', $kuerzel );
			$start = physikalis_sprach_start( $kuerzel ) ?: home_url( '/' );
			$html  = strtr(
				$html,
				array(
					'>Suche</label>'        => '>' . $suche . '</label>',
					'placeholder="Suche"'   => 'placeholder="' . esc_attr( $suche ) . '"',
					'aria-label="Suchen"'   => 'aria-label="' . esc_attr( physikalis_vorlagen_text( 'Suchen', $kuerzel ) ) . '"',
					'<button type="submit"' => '<input type="hidden" name="sprache" value="' . esc_attr( $kuerzel ) . '"><button type="submit"',
				)
			);
			return preg_replace( '#(<[^>]*class="[^"]*wp-block-site-title[^"]*"[^>]*>\s*<a href=")[^"]*"#', '${1}' . esc_url( $start ) . '"', $html );
		}
		foreach ( array( 'Lizenz und Nutzung', 'Kontakt', 'Datenschutz', 'Impressum', 'Für die DS Lima' ) as $text ) {
			$html = str_replace( '>' . $text . '<', '>' . esc_html( physikalis_vorlagen_text( $text, $kuerzel ) ) . '<', $html );
		}
		foreach ( array( 'Inhalte: ', 'Programmcode: GPL-3.0', 'by-nc-sa/4.0/deed.de' ) as $text ) {
			$html = str_replace( $text, physikalis_vorlagen_text( $text, $kuerzel ), $html );
		}
		return physikalis_vorlagen_verweise( $html, $kuerzel );
	},
	10,
	2
);

/* Such- und 404-Vorlage: Überschrift, Absätze und Suchfeld außerhalb des Seiteninhalts. */
foreach ( array( 'core/heading', 'core/paragraph', 'core/search' ) as $physikalis_block ) {
	add_filter(
		'render_block_' . $physikalis_block,
		static function ( $html, $block ) {
			if ( is_admin() || ! ( is_search() || is_404() ) ) {
				return $html;
			}
			$kuerzel = physikalis_aktuelle_sprache();
			if ( 'de' === $kuerzel ) {
				return $html;
			}
			if ( 'core/search' === $block['blockName'] ) {
				return strtr(
					$html,
					array(
						'>Suche<'                  => '>' . physikalis_vorlagen_text( 'Suche', $kuerzel ) . '<',
						'>Suchen<'                 => '>' . physikalis_vorlagen_text( 'Suchen', $kuerzel ) . '<',
						'placeholder="Suchbegriff"' => 'placeholder="' . physikalis_vorlagen_text( 'Suchbegriff', $kuerzel ) . '"',
						'</form>'                  => '<input type="hidden" name="sprache" value="' . esc_attr( $kuerzel ) . '"></form>',
					)
				);
			}
			if ( preg_match( '#^(\s*<(h1|p)\b[^>]*>)(.*?)(</\2>\s*)$#s', $html, $m ) ) {
				$neu = physikalis_vorlagen_text( trim( $m[3] ), $kuerzel );
				if ( trim( $m[3] ) !== $neu ) {
					return $m[1] . physikalis_vorlagen_verweise( $neu, $kuerzel ) . $m[4];
				}
			}
			return $html;
		},
		10,
		2
	);
}
unset( $physikalis_block );
