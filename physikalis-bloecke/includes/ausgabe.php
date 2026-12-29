<?php
/**
 * Ausgabe der dynamischen Blöcke: Übersichtsraster, Reihenlisten, Verweise, Pfad und Blättern.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Sortiert Terme nach Feld „Reihenfolge“, dann nach Name.
 *
 * @param WP_Term[] $terme Terme.
 * @return WP_Term[]
 */
function physikalis_sortiere_terme( $terme ) {
	usort(
		$terme,
		static function ( $a, $b ) {
			$ra = (int) get_term_meta( $a->term_id, 'physikalis_reihenfolge', true );
			$rb = (int) get_term_meta( $b->term_id, 'physikalis_reihenfolge', true );
			return $ra <=> $rb ?: strnatcasecmp( $a->name, $b->name );
		}
	);
	return $terme;
}

/**
 * Alle Terme einer Taxonomie, sortiert, auch leere.
 */
function physikalis_alle_terme( $taxonomie ) {
	$terme = get_terms(
		array(
			'taxonomy'   => $taxonomie,
			'hide_empty' => false,
		)
	);
	return is_wp_error( $terme ) ? array() : physikalis_sortiere_terme( $terme );
}

/**
 * Reihen, gefiltert nach Stufe und/oder Gebiet (Slugs), sortiert nach Stufe, Reihenfolge, Name.
 */
function physikalis_reihen( $stufe = '', $gebiet = '' ) {
	$args = array(
		'taxonomy'   => 'reihe',
		'hide_empty' => false,
		'meta_query' => array( 'relation' => 'AND' ),
	);
	if ( $stufe ) {
		$args['meta_query'][] = array(
			'key'   => 'physikalis_stufe',
			'value' => $stufe,
		);
	}
	if ( $gebiet ) {
		$args['meta_query'][] = array(
			'key'   => 'physikalis_gebiet',
			'value' => $gebiet,
		);
	}
	$reihen = get_terms( $args );
	if ( is_wp_error( $reihen ) ) {
		return array();
	}
	/* Reihen ohne einen einzigen veröffentlichten Baustein (z. B. zurückgezogene) erscheinen in keiner Übersicht; die Redaktion sieht sie mit ihren Entwürfen. */
	$reihen = array_filter(
		$reihen,
		static function ( $r ) {
			return (bool) physikalis_bausteine( $r->term_id, 'de' );
		}
	);
	$rang = array();
	foreach ( physikalis_alle_terme( 'stufe' ) as $i => $t ) {
		$rang[ $t->slug ] = $i;
	}
	usort(
		$reihen,
		static function ( $a, $b ) use ( $rang ) {
			$sa = $rang[ get_term_meta( $a->term_id, 'physikalis_stufe', true ) ] ?? 99;
			$sb = $rang[ get_term_meta( $b->term_id, 'physikalis_stufe', true ) ] ?? 99;
			$ra = (int) get_term_meta( $a->term_id, 'physikalis_reihenfolge', true );
			$rb = (int) get_term_meta( $b->term_id, 'physikalis_reihenfolge', true );
			return $sa <=> $sb ?: ( $ra <=> $rb ?: strnatcasecmp( $a->name, $b->name ) );
		}
	);
	return $reihen;
}

/**
 * Welche Beitragsstatus sieht der aktuelle Besucher in Listen? Redaktion sieht Entwürfe mit.
 */
function physikalis_sichtbare_status() {
	return current_user_can( 'edit_posts' ) ? array( 'publish', 'draft', 'pending', 'future', 'private' ) : array( 'publish' );
}

/**
 * Bausteine einer Reihe in ihrer Reihenfolge.
 *
 * @param int    $reihe_id Reihe.
 * @param string $kuerzel  Sprache; leer = Sprache der angezeigten Seite.
 * @return WP_Post[]
 */
function physikalis_bausteine( $reihe_id, $kuerzel = '' ) {
	$liste = get_posts(
		array(
			'post_type'   => 'baustein',
			'post_status' => physikalis_sichtbare_status(),
			'numberposts' => -1,
			'orderby'     => array(
				'menu_order' => 'ASC',
				'title'      => 'ASC',
			),
			'tax_query'   => array(
				array(
					'taxonomy' => 'reihe',
					'terms'    => (int) $reihe_id,
				),
			),
		)
	);
	if ( ! function_exists( 'physikalis_sprache_von' ) ) {
		return $liste;
	}
	$kuerzel = $kuerzel ?: physikalis_block_sprache();
	return array_values(
		array_filter(
			$liste,
			static function ( $p ) use ( $kuerzel ) {
				return physikalis_sprache_von( $p ) === $kuerzel;
			}
		)
	);
}

/**
 * Link auf die Übersichtsseite einer Stufe bzw. eines Gebiets: gleichnamige Seite, sonst Archiv.
 */
function physikalis_term_link( $term ) {
	$seite = get_page_by_path( $term->slug );
	if ( $seite && in_array( $seite->post_status, physikalis_sichtbare_status(), true ) ) {
		$pfad = function_exists( 'physikalis_pfad_in_sprache' ) ? physikalis_pfad_in_sprache( $term->slug, physikalis_block_sprache() ) : null;
		return $pfad && 'de' !== physikalis_block_sprache() ? $pfad : get_permalink( $seite );
	}
	$link = get_term_link( $term );
	return is_wp_error( $link ) ? '' : $link;
}

/**
 * Kennzeichnet Entwürfe für die Redaktion.
 */
function physikalis_entwurf_marke( $status ) {
	return 'publish' === $status ? '' : ' <span class="ph-entwurf">(Entwurf)</span>';
}

/**
 * Liste der Bausteine einer Reihe als HTML.
 */
function physikalis_baustein_liste( $reihe_id ) {
	$bausteine = physikalis_bausteine( $reihe_id );
	if ( ! $bausteine ) {
		return '<p class="ph-leer">' . esc_html( physikalis_t( 'Hier entstehen gerade Bausteine.' ) ) . '</p>';
	}
	$html = '<ol class="ph-baustein-liste">';
	foreach ( $bausteine as $b ) {
		$html .= sprintf( '<li><a href="%1$s">%2$s</a>%3$s</li>', esc_url( get_permalink( $b ) ), esc_html( get_the_title( $b ) ), physikalis_entwurf_marke( $b->post_status ) );
	}
	return $html . '</ol>';
}

/**
 * Hinweis im Editor für Blöcke, die nur auf der fertigen Seite Inhalt zeigen.
 */
function physikalis_editor_hinweis( $text ) {
	return '<p class="ph-editor-hinweis">' . esc_html( $text ) . '</p>';
}

/* ---------- Block: Übersichtsraster (Gebiete × Stufen) ---------- */
function physikalis_render_raster( $attribute ) {
	$stufen  = physikalis_alle_terme( 'stufe' );
	$gebiete = physikalis_alle_terme( 'gebiet' );
	if ( ! $stufen || ! $gebiete ) {
		return physikalis_editor_hinweis( 'Noch keine Stufen oder Themengebiete angelegt.' );
	}
	$html  = '<div ' . get_block_wrapper_attributes( array( 'class' => 'ph-raster alignwide' ) ) . '><table><thead><tr><th scope="col"><span class="screen-reader-text">' . esc_html( physikalis_t( 'Themengebiet' ) ) . '</span></th>';
	foreach ( $stufen as $s ) {
		$html .= sprintf( '<th scope="col"><a href="%1$s">%2$s</a></th>', esc_url( physikalis_term_link( $s ) ), esc_html( $s->name ) );
	}
	$html .= '</tr></thead><tbody>';
	foreach ( $gebiete as $g ) {
		$html .= sprintf( '<tr><th scope="row"><a href="%1$s">%2$s</a></th>', esc_url( physikalis_term_link( $g ) ), esc_html( $g->name ) );
		foreach ( $stufen as $s ) {
			$reihen = physikalis_reihen( $s->slug, $g->slug );
			$html  .= $reihen ? '<td data-stufe="' . esc_attr( $s->name ) . '">' : '<td class="ph-ohne">';
			if ( $reihen ) {
				$html .= '<ul>';
				foreach ( $reihen as $r ) {
					$html .= sprintf( '<li><a href="%1$s">%2$s</a></li>', esc_url( get_term_link( $r ) ), esc_html( $r->name ) );
				}
				$html .= '</ul>';
			} else {
				$html .= '<span class="ph-leer" aria-label="' . esc_attr( physikalis_t( 'noch nichts' ) ) . '">–</span>';
			}
			$html .= '</td>';
		}
		$html .= '</tr>';
	}
	return $html . '</tbody></table></div>';
}

/**
 * Links unter einer Reihe: Moodle-Kurs und Kahoot, soweit eingetragen.
 */
function physikalis_reihe_extras( $reihe_id, $moodle_text, $kahoot_text ) {
	$html = '';
	foreach ( array( 'moodle' => $moodle_text, 'kahoot' => $kahoot_text ) as $art => $text ) {
		$adresse = get_term_meta( $reihe_id, 'physikalis_' . $art, true );
		if ( $adresse ) {
			$html .= sprintf(
				'<p class="ph-moodle ph-%1$s"><a href="%2$s"%3$s>%4$s</a></p>',
				$art,
				esc_url( $adresse ),
				'kahoot' === $art ? ' target="_blank" rel="noopener noreferrer"' : '',
				esc_html( $text )
			);
		}
	}
	return $html;
}

/* ---------- Block: Reihenliste für ein Gebiet, eine Stufe oder die aktuelle Reihe ---------- */
function physikalis_render_reihen( $attribute ) {
	$gebiet = sanitize_title( $attribute['gebiet'] ?? '' );
	$stufe  = sanitize_title( $attribute['stufe'] ?? '' );
	$huelle = get_block_wrapper_attributes( array( 'class' => 'ph-reihen alignwide' ) );

	if ( ! $gebiet && ! $stufe ) {
		$reihe = get_queried_object();
		if ( ! ( $reihe instanceof WP_Term ) || 'reihe' !== $reihe->taxonomy ) {
			return physikalis_editor_hinweis( 'Zeigt auf einer Reihen-Seite deren Bausteine. Für Gebiets- oder Stufenseiten rechts Gebiet oder Stufe wählen.' );
		}
		$html = '<div ' . $huelle . '>';
		if ( $reihe->description ) {
			$html .= '<div class="ph-reihe-beschreibung">' . wp_kses_post( wpautop( $reihe->description ) ) . '</div>';
		}
		$html .= physikalis_baustein_liste( $reihe->term_id );
		$html .= physikalis_reihe_extras( $reihe->term_id, physikalis_t( 'Zum Moodle-Kurs dieser Reihe' ), physikalis_t( 'Kahoot zu dieser Reihe' ) );
		return $html . '</div>';
	}

	$reihen = physikalis_reihen( $stufe, $gebiet );
	if ( ! $reihen ) {
		return '<div ' . $huelle . '><p class="ph-leer">' . esc_html( physikalis_t( 'Hier entstehen gerade Reihen.' ) ) . '</p></div>';
	}

	/* Gruppieren: Gebietsseite nach Stufe, Stufenseite nach Gebiet. */
	$gruppe_tax = $gebiet ? 'stufe' : 'gebiet';
	$gruppen    = array();
	foreach ( $reihen as $r ) {
		$gruppen[ get_term_meta( $r->term_id, 'physikalis_' . $gruppe_tax, true ) ][] = $r;
	}

	$html = '<div ' . $huelle . '>';
	if ( $gebiet && count( $gruppen ) > 1 ) {
		$html .= '<div class="ph-filter" role="group" aria-label="' . esc_attr( physikalis_t( 'Nach Stufe filtern' ) ) . '" hidden><button type="button" class="ph-filter-knopf" aria-pressed="true" data-filter="">' . esc_html( physikalis_t( 'alle' ) ) . '</button>';
		foreach ( physikalis_alle_terme( 'stufe' ) as $s ) {
			if ( isset( $gruppen[ $s->slug ] ) ) {
				$html .= sprintf( '<button type="button" class="ph-filter-knopf" aria-pressed="false" data-filter="%1$s">%2$s</button>', esc_attr( $s->slug ), esc_html( $s->name ) );
			}
		}
		$html .= '</div>';
	}
	foreach ( physikalis_alle_terme( $gruppe_tax ) as $g ) {
		if ( empty( $gruppen[ $g->slug ] ) ) {
			continue;
		}
		$html .= sprintf( '<section class="ph-reihen-gruppe" data-gruppe="%1$s"><h2><a href="%2$s">%3$s</a></h2>', esc_attr( $g->slug ), esc_url( physikalis_term_link( $g ) ), esc_html( $g->name ) ) . '<div class="ph-reihen-karten">';
		foreach ( $gruppen[ $g->slug ] as $r ) {
			$html .= sprintf( '<div class="ph-reihe"><h3><a href="%1$s">%2$s</a></h3>', esc_url( get_term_link( $r ) ), esc_html( $r->name ) );
			if ( $r->description ) {
				$html .= '<p class="ph-reihe-beschreibung">' . esc_html( wp_trim_words( $r->description, 30 ) ) . '</p>';
			}
			$html .= physikalis_baustein_liste( $r->term_id ) . '</div>';
		}
		$html .= '</div></section>';
	}
	return $html . '</div>';
}

/* ---------- Block: Verweise „Baut auf“ / „Geht weiter in“ ---------- */
function physikalis_render_verweise( $attribute, $inhalt, $block ) {
	$id = $block->context['postId'] ?? get_the_ID();
	if ( ! $id || 'baustein' !== get_post_type( $id ) ) {
		return physikalis_editor_hinweis( 'Zeigt bei einem Baustein, worauf er aufbaut und wo es weitergeht.' );
	}
	$teile = array(
		'physikalis_baut_auf'    => 'Baut auf',
		'physikalis_geht_weiter' => 'Geht weiter in',
	);
	$html  = '';
	foreach ( $teile as $schluessel => $titel ) {
		$ziele = array_filter( array_map( 'get_post', (array) get_post_meta( $id, $schluessel, true ) ) );
		$ziele = array_filter(
			$ziele,
			static function ( $p ) {
				return 'baustein' === $p->post_type && in_array( $p->post_status, physikalis_sichtbare_status(), true );
			}
		);
		if ( ! $ziele ) {
			continue;
		}
		$html .= '<div class="ph-verweis"><p class="ph-verweis-titel">' . esc_html( physikalis_t( $titel ) ) . '</p><ul>';
		foreach ( $ziele as $z ) {
			$stufen = wp_get_object_terms( $z->ID, 'stufe' );
			$stufen = is_wp_error( $stufen ) ? array() : wp_list_pluck( $stufen, 'name' );
			$zusatz = $stufen ? ' <span class="ph-stufe">(' . esc_html( implode( ', ', $stufen ) ) . ')</span>' : '';
			$html  .= sprintf( '<li><a href="%1$s">%2$s</a>%3$s%4$s</li>', esc_url( get_permalink( $z ) ), esc_html( get_the_title( $z ) ), $zusatz, physikalis_entwurf_marke( $z->post_status ) );
		}
		$html .= '</ul></div>';
	}
	return $html ? '<nav ' . get_block_wrapper_attributes( array( 'class' => 'ph-verweise' ) ) . ' aria-label="' . esc_attr( physikalis_t( 'Verwandte Bausteine' ) ) . '">' . $html . '</nav>' : '';
}

/* ---------- Block: Pfad (Gebiet › Stufe › Reihe) bzw. Blättern innerhalb der Reihe ---------- */
function physikalis_render_reihen_nav( $attribute, $inhalt, $block ) {
	$id = $block->context['postId'] ?? get_the_ID();
	if ( ! $id || 'baustein' !== get_post_type( $id ) ) {
		return physikalis_editor_hinweis( 'Zeigt bei einem Baustein den Pfad bzw. vorherigen und nächsten Baustein der Reihe.' );
	}
	$reihen = wp_get_object_terms( $id, 'reihe' );
	if ( is_wp_error( $reihen ) || ! $reihen ) {
		return '';
	}
	$reihe = $reihen[0];

	if ( 'pfad' === ( $attribute['teil'] ?? 'blaettern' ) ) {
		$glieder = array();
		foreach ( array( 'gebiet', 'stufe' ) as $tax ) {
			$slug = get_term_meta( $reihe->term_id, 'physikalis_' . $tax, true );
			$term = $slug ? get_term_by( 'slug', $slug, $tax ) : false;
			if ( $term ) {
				$glieder[] = sprintf( '<a href="%1$s">%2$s</a>', esc_url( physikalis_term_link( $term ) ), esc_html( $term->name ) );
			}
		}
		$glieder[] = sprintf( '<a href="%1$s">%2$s</a>', esc_url( get_term_link( $reihe ) ), esc_html( $reihe->name ) );
		return '<nav ' . get_block_wrapper_attributes( array( 'class' => 'ph-pfad' ) ) . ' aria-label="' . esc_attr( physikalis_t( 'Pfad' ) ) . '"><ol><li>' . implode( '</li><li>', $glieder ) . '</li></ol></nav>';
	}

	$liste = physikalis_bausteine( $reihe->term_id );

	if ( 'liste' === ( $attribute['teil'] ?? 'blaettern' ) ) {
		$html  = '<nav ' . get_block_wrapper_attributes( array( 'class' => 'ph-reihe-liste' ) ) . ' aria-label="' . esc_attr( physikalis_t( 'Bausteine der Reihe' ) ) . '">';
		$html .= sprintf( '<p class="ph-reihe-liste-titel"><span>' . esc_html( physikalis_t( 'Reihe' ) ) . '</span> <a href="%1$s">%2$s</a></p><ol>', esc_url( get_term_link( $reihe ) ), esc_html( $reihe->name ) );
		foreach ( $liste as $b ) {
			$aktuell = (int) $b->ID === (int) $id;
			$html   .= sprintf(
				'<li%1$s><a href="%2$s"%3$s>%4$s</a>%5$s</li>',
				$aktuell ? ' class="ph-aktuell"' : '',
				esc_url( get_permalink( $b ) ),
				$aktuell ? ' aria-current="page"' : '',
				esc_html( get_the_title( $b ) ),
				physikalis_entwurf_marke( $b->post_status )
			);
		}
		return $html . '</ol>' . physikalis_reihe_extras( $reihe->term_id, physikalis_t( 'Moodle-Kurs zur Reihe' ), physikalis_t( 'Kahoot zur Reihe' ) ) . '</nav>';
	}

	$pos = null;
	foreach ( $liste as $i => $b ) {
		if ( (int) $b->ID === (int) $id ) {
			$pos = $i;
		}
	}
	$html = '<nav ' . get_block_wrapper_attributes( array( 'class' => 'ph-blaettern' ) ) . ' aria-label="' . esc_attr( physikalis_t( 'In der Reihe blättern' ) ) . '">';
	if ( null !== $pos && $pos > 0 ) {
		$v     = $liste[ $pos - 1 ];
		$html .= sprintf( '<a class="ph-zurueck" href="%1$s" rel="prev"><span>' . esc_html( physikalis_t( 'Zurück' ) ) . '</span> %2$s</a>', esc_url( get_permalink( $v ) ), esc_html( get_the_title( $v ) ) );
	}
	$html .= sprintf( '<a class="ph-reihe-link" href="%1$s">%2$s</a>', esc_url( get_term_link( $reihe ) ), esc_html( sprintf( physikalis_t( 'Alle Bausteine: %s' ), $reihe->name ) ) );
	if ( null !== $pos && $pos < count( $liste ) - 1 ) {
		$n     = $liste[ $pos + 1 ];
		$html .= sprintf( '<a class="ph-weiter" href="%1$s" rel="next"><span>' . esc_html( physikalis_t( 'Weiter' ) ) . '</span> %2$s</a>', esc_url( get_permalink( $n ) ), esc_html( get_the_title( $n ) ) );
	}
	$moodle = get_term_meta( $reihe->term_id, 'physikalis_moodle', true );
	if ( $moodle ) {
		$html .= sprintf( '<a class="ph-moodle" href="%1$s">%2$s</a>', esc_url( $moodle ), esc_html( physikalis_t( 'Moodle-Kurs zur Reihe' ) ) );
	}
	return $html . '</nav>';
}
