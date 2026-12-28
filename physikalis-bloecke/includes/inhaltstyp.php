<?php
/**
 * Inhaltstyp „Baustein“, Zuordnungen „Reihe“, „Stufe“, „Themengebiet“ und ihre Felder.
 *
 * Stufe und Themengebiet werden an der Reihe eingestellt. Bausteine erben beide automatisch
 * von ihrer Reihe (physikalis_abgeleitete_terme), damit nichts doppelt gepflegt werden muss.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

add_action( 'init', 'physikalis_registriere_inhaltstyp' );

/**
 * Registriert Inhaltstyp, Taxonomien und Metafelder.
 */
function physikalis_registriere_inhaltstyp() {
	register_post_type(
		'baustein',
		array(
			'labels'        => array(
				'name'               => 'Bausteine',
				'singular_name'      => 'Baustein',
				'add_new'            => 'Neuer Baustein',
				'add_new_item'       => 'Neuen Baustein anlegen',
				'edit_item'          => 'Baustein bearbeiten',
				'new_item'           => 'Neuer Baustein',
				'view_item'          => 'Baustein ansehen',
				'all_items'          => 'Alle Bausteine',
				'search_items'       => 'Bausteine durchsuchen',
				'not_found'          => 'Keine Bausteine gefunden',
				'not_found_in_trash' => 'Keine Bausteine im Papierkorb',
				'menu_name'          => 'Bausteine',
			),
			'public'        => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-lightbulb',
			'menu_position' => 5,
			'supports'      => array( 'title', 'editor', 'excerpt', 'thumbnail', 'revisions', 'custom-fields', 'page-attributes', 'author' ),
			'has_archive'   => false,
			'rewrite'       => array(
				'slug'       => 'baustein',
				'with_front' => false,
			),
		)
	);

	register_taxonomy(
		'reihe',
		'baustein',
		array(
			'labels'            => array(
				'name'          => 'Reihen',
				'singular_name' => 'Reihe',
				'add_new_item'  => 'Neue Reihe anlegen',
				'edit_item'     => 'Reihe bearbeiten',
				'search_items'  => 'Reihen durchsuchen',
				'all_items'     => 'Alle Reihen',
				'menu_name'     => 'Reihen',
			),
			'public'            => true,
			'hierarchical'      => true,
			'show_in_rest'      => true,
			'show_admin_column' => true,
			'rewrite'           => array(
				'slug'       => 'reihe',
				'with_front' => false,
			),
		)
	);

	register_taxonomy(
		'stufe',
		'baustein',
		array(
			'labels'            => array(
				'name'          => 'Stufen',
				'singular_name' => 'Stufe',
				'add_new_item'  => 'Neue Stufe anlegen',
				'edit_item'     => 'Stufe bearbeiten',
				'menu_name'     => 'Stufen',
			),
			'public'            => true,
			'hierarchical'      => true,
			'show_in_rest'      => true,
			'show_admin_column' => true,
			'meta_box_cb'       => false,
			'rewrite'           => array(
				'slug'       => 'stufe',
				'with_front' => false,
			),
		)
	);

	register_taxonomy(
		'gebiet',
		'baustein',
		array(
			'labels'            => array(
				'name'          => 'Themengebiete',
				'singular_name' => 'Themengebiet',
				'add_new_item'  => 'Neues Themengebiet anlegen',
				'edit_item'     => 'Themengebiet bearbeiten',
				'menu_name'     => 'Themengebiete',
			),
			'public'            => true,
			'hierarchical'      => true,
			'show_in_rest'      => true,
			'show_admin_column' => true,
			'meta_box_cb'       => false,
			'rewrite'           => array(
				'slug'       => 'gebiet',
				'with_front' => false,
			),
		)
	);

	$darf_bearbeiten = static function () {
		return current_user_can( 'edit_posts' );
	};

	foreach ( array( 'physikalis_stufe', 'physikalis_gebiet' ) as $schluessel ) {
		register_term_meta(
			'reihe',
			$schluessel,
			array(
				'type'              => 'string',
				'single'            => true,
				'show_in_rest'      => true,
				'sanitize_callback' => 'sanitize_title',
				'auth_callback'     => $darf_bearbeiten,
			)
		);
	}
	register_term_meta(
		'reihe',
		'physikalis_moodle',
		array(
			'type'              => 'string',
			'single'            => true,
			'show_in_rest'      => true,
			'sanitize_callback' => 'esc_url_raw',
			'auth_callback'     => $darf_bearbeiten,
		)
	);
	register_term_meta(
		'reihe',
		'physikalis_kahoot',
		array(
			'type'              => 'string',
			'single'            => true,
			'show_in_rest'      => true,
			'sanitize_callback' => 'esc_url_raw',
			'auth_callback'     => $darf_bearbeiten,
		)
	);
	/* Schalter: Darf die Reihe mit ihren Bausteinen in Suchmaschinen? Aus = noindex (suchmaschinen.php). */
	register_term_meta(
		'reihe',
		'physikalis_freigegeben',
		array(
			'type'              => 'boolean',
			'single'            => true,
			'default'           => false,
			'show_in_rest'      => true,
			'sanitize_callback' => 'rest_sanitize_boolean',
			'auth_callback'     => $darf_bearbeiten,
		)
	);
	foreach ( array( 'reihe', 'stufe', 'gebiet' ) as $taxonomie ) {
		register_term_meta(
			$taxonomie,
			'physikalis_reihenfolge',
			array(
				'type'              => 'integer',
				'single'            => true,
				'default'           => 0,
				'show_in_rest'      => true,
				'sanitize_callback' => 'absint',
				'auth_callback'     => $darf_bearbeiten,
			)
		);
	}

	register_post_meta(
		'baustein',
		'physikalis_lehrplan',
		array(
			'type'              => 'string',
			'single'            => true,
			'default'           => '',
			'show_in_rest'      => true,
			'sanitize_callback' => 'sanitize_textarea_field',
			'auth_callback'     => $darf_bearbeiten,
		)
	);
	foreach ( array( 'physikalis_baut_auf', 'physikalis_geht_weiter' ) as $schluessel ) {
		register_post_meta(
			'baustein',
			$schluessel,
			array(
				'type'              => 'array',
				'single'            => true,
				'default'           => array(),
				'show_in_rest'      => array(
					'schema' => array(
						'type'  => 'array',
						'items' => array( 'type' => 'integer' ),
					),
				),
				'sanitize_callback' => static function ( $wert ) {
					return array_values( array_filter( array_map( 'absint', (array) $wert ) ) );
				},
				'auth_callback'     => $darf_bearbeiten,
			)
		);
	}
}

/**
 * Stufe und Themengebiet nicht im Block-Editor anbieten: sie werden aus der Reihe abgeleitet.
 * Im Admin-Menü bleiben sie bearbeitbar.
 */
add_filter(
	'rest_prepare_taxonomy',
	static function ( $antwort, $taxonomie, $anfrage ) {
		if ( in_array( $taxonomie->name, array( 'stufe', 'gebiet' ), true ) && 'edit' === $anfrage['context'] ) {
			$daten                           = $antwort->get_data();
			$daten['visibility']['show_ui'] = false;
			$antwort->set_data( $daten );
		}
		return $antwort;
	},
	10,
	3
);

/**
 * Setzt Stufe und Themengebiet eines Bausteins nach seiner Reihe.
 *
 * @param int $beitrag_id Baustein.
 */
function physikalis_abgeleitete_terme( $beitrag_id ) {
	$reihen = wp_get_object_terms( $beitrag_id, 'reihe', array( 'fields' => 'ids' ) );
	if ( is_wp_error( $reihen ) ) {
		return;
	}
	$ziel = array(
		'stufe'  => array(),
		'gebiet' => array(),
	);
	foreach ( $reihen as $reihe_id ) {
		foreach ( $ziel as $taxonomie => $ids ) {
			$slug = get_term_meta( $reihe_id, 'physikalis_' . $taxonomie, true );
			$term = $slug ? get_term_by( 'slug', $slug, $taxonomie ) : false;
			if ( $term ) {
				$ziel[ $taxonomie ][] = (int) $term->term_id;
			}
		}
	}
	foreach ( $ziel as $taxonomie => $ids ) {
		wp_set_object_terms( $beitrag_id, array_values( array_unique( $ids ) ), $taxonomie );
	}
}

add_action(
	'set_object_terms',
	static function ( $objekt_id, $terme, $tt_ids, $taxonomie ) {
		if ( 'reihe' === $taxonomie && 'baustein' === get_post_type( $objekt_id ) ) {
			physikalis_abgeleitete_terme( $objekt_id );
		}
	},
	10,
	4
);

add_action(
	'save_post_baustein',
	static function ( $beitrag_id ) {
		if ( wp_is_post_revision( $beitrag_id ) || wp_is_post_autosave( $beitrag_id ) ) {
			return;
		}
		physikalis_abgeleitete_terme( $beitrag_id );
	},
	20
);

/**
 * Ändern sich Stufe oder Gebiet einer Reihe, werden alle ihre Bausteine nachgezogen.
 */
function physikalis_reihe_geaendert( $meta_id, $term_id, $schluessel ) {
	if ( ! in_array( $schluessel, array( 'physikalis_stufe', 'physikalis_gebiet' ), true ) ) {
		return;
	}
	$term = get_term( $term_id );
	if ( ! $term || is_wp_error( $term ) || 'reihe' !== $term->taxonomy ) {
		return;
	}
	$bausteine = get_posts(
		array(
			'post_type'   => 'baustein',
			'post_status' => 'any',
			'numberposts' => -1,
			'fields'      => 'ids',
			'tax_query'   => array(
				array(
					'taxonomy' => 'reihe',
					'terms'    => (int) $term_id,
				),
			),
		)
	);
	foreach ( $bausteine as $id ) {
		physikalis_abgeleitete_terme( $id );
	}
}
add_action( 'added_term_meta', 'physikalis_reihe_geaendert', 10, 3 );
add_action( 'updated_term_meta', 'physikalis_reihe_geaendert', 10, 3 );

/* ---------- Felder in der Admin-Verwaltung der Reihen, Stufen und Gebiete ---------- */

/**
 * Gibt die Auswahl für Stufe bzw. Gebiet aus.
 */
function physikalis_term_auswahl( $taxonomie, $name, $aktuell ) {
	$terme = get_terms(
		array(
			'taxonomy'   => $taxonomie,
			'hide_empty' => false,
		)
	);
	echo '<select name="' . esc_attr( $name ) . '" id="' . esc_attr( $name ) . '"><option value="">–</option>';
	if ( ! is_wp_error( $terme ) ) {
		foreach ( physikalis_sortiere_terme( $terme ) as $t ) {
			printf( '<option value="%1$s"%2$s>%3$s</option>', esc_attr( $t->slug ), selected( $aktuell, $t->slug, false ), esc_html( $t->name ) );
		}
	}
	echo '</select>';
}

add_action(
	'reihe_add_form_fields',
	static function () {
		wp_nonce_field( 'physikalis_term', 'physikalis_term_nonce' );
		echo '<div class="form-field"><label for="physikalis_stufe">Stufe</label>';
		physikalis_term_auswahl( 'stufe', 'physikalis_stufe', '' );
		echo '</div><div class="form-field"><label for="physikalis_gebiet">Themengebiet</label>';
		physikalis_term_auswahl( 'gebiet', 'physikalis_gebiet', '' );
		echo '</div><div class="form-field"><label for="physikalis_reihenfolge">Reihenfolge innerhalb von Stufe und Gebiet</label><input type="number" min="0" name="physikalis_reihenfolge" id="physikalis_reihenfolge" value="0"></div>';
		echo '<div class="form-field"><label for="physikalis_moodle">Moodle-Kurs (Adresse, optional)</label><input type="url" name="physikalis_moodle" id="physikalis_moodle" value=""></div>';
		echo '<div class="form-field"><label for="physikalis_kahoot">Kahoot (Adresse, optional)</label><input type="url" name="physikalis_kahoot" id="physikalis_kahoot" value=""></div>';
		echo '<div class="form-field"><label><input type="checkbox" name="physikalis_freigegeben" value="1"> Für Suchmaschinen freigeben</label></div>';
	}
);

add_action(
	'reihe_edit_form_fields',
	static function ( $term ) {
		wp_nonce_field( 'physikalis_term', 'physikalis_term_nonce' );
		echo '<tr class="form-field"><th scope="row"><label for="physikalis_stufe">Stufe</label></th><td>';
		physikalis_term_auswahl( 'stufe', 'physikalis_stufe', get_term_meta( $term->term_id, 'physikalis_stufe', true ) );
		echo '</td></tr><tr class="form-field"><th scope="row"><label for="physikalis_gebiet">Themengebiet</label></th><td>';
		physikalis_term_auswahl( 'gebiet', 'physikalis_gebiet', get_term_meta( $term->term_id, 'physikalis_gebiet', true ) );
		echo '</td></tr>';
		printf(
			'<tr class="form-field"><th scope="row"><label for="physikalis_reihenfolge">Reihenfolge</label></th><td><input type="number" min="0" name="physikalis_reihenfolge" id="physikalis_reihenfolge" value="%d"><p class="description">Innerhalb derselben Stufe und desselben Gebiets, kleinere Zahl zuerst.</p></td></tr>',
			(int) get_term_meta( $term->term_id, 'physikalis_reihenfolge', true )
		);
		printf(
			'<tr class="form-field"><th scope="row"><label for="physikalis_moodle">Moodle-Kurs</label></th><td><input type="url" name="physikalis_moodle" id="physikalis_moodle" value="%s"></td></tr>',
			esc_attr( get_term_meta( $term->term_id, 'physikalis_moodle', true ) )
		);
		printf(
			'<tr class="form-field"><th scope="row"><label for="physikalis_kahoot">Kahoot</label></th><td><input type="url" name="physikalis_kahoot" id="physikalis_kahoot" value="%s"></td></tr>',
			esc_attr( get_term_meta( $term->term_id, 'physikalis_kahoot', true ) )
		);
		printf(
			'<tr class="form-field"><th scope="row">Suchmaschinen</th><td><label><input type="checkbox" name="physikalis_freigegeben" value="1"%s> Reihe und alle ihre Bausteine freigeben</label><p class="description">Ohne Haken bleibt die Reihe öffentlich lesbar, erscheint aber nicht in Google und anderen Suchmaschinen.</p></td></tr>',
			checked( (bool) get_term_meta( $term->term_id, 'physikalis_freigegeben', true ), true, false )
		);
	}
);

foreach ( array( 'stufe', 'gebiet' ) as $physikalis_tax ) {
	add_action(
		$physikalis_tax . '_add_form_fields',
		static function () {
			wp_nonce_field( 'physikalis_term', 'physikalis_term_nonce' );
			echo '<div class="form-field"><label for="physikalis_reihenfolge">Reihenfolge</label><input type="number" min="0" name="physikalis_reihenfolge" id="physikalis_reihenfolge" value="0"></div>';
		}
	);
	add_action(
		$physikalis_tax . '_edit_form_fields',
		static function ( $term ) {
			wp_nonce_field( 'physikalis_term', 'physikalis_term_nonce' );
			printf(
				'<tr class="form-field"><th scope="row"><label for="physikalis_reihenfolge">Reihenfolge</label></th><td><input type="number" min="0" name="physikalis_reihenfolge" id="physikalis_reihenfolge" value="%d"></td></tr>',
				(int) get_term_meta( $term->term_id, 'physikalis_reihenfolge', true )
			);
		}
	);
}
unset( $physikalis_tax );

/**
 * Speichert die Formularfelder der Term-Verwaltung.
 */
function physikalis_term_speichern( $term_id ) {
	if ( ! isset( $_POST['physikalis_term_nonce'] ) || ! wp_verify_nonce( sanitize_key( wp_unslash( $_POST['physikalis_term_nonce'] ) ), 'physikalis_term' ) ) {
		return;
	}
	if ( ! current_user_can( 'manage_categories' ) ) {
		return;
	}
	if ( isset( $_POST['physikalis_reihenfolge'] ) ) {
		update_term_meta( $term_id, 'physikalis_reihenfolge', absint( $_POST['physikalis_reihenfolge'] ) );
	}
	foreach ( array( 'physikalis_stufe', 'physikalis_gebiet' ) as $schluessel ) {
		if ( isset( $_POST[ $schluessel ] ) ) {
			update_term_meta( $term_id, $schluessel, sanitize_title( wp_unslash( $_POST[ $schluessel ] ) ) );
		}
	}
	if ( isset( $_POST['physikalis_moodle'] ) ) {
		update_term_meta( $term_id, 'physikalis_moodle', esc_url_raw( wp_unslash( $_POST['physikalis_moodle'] ) ) );
	}
	if ( isset( $_POST['physikalis_kahoot'] ) ) {
		/* Das Kahoot-Feld gibt es nur im Reihen-Formular: Dort heißt ein fehlender Haken „nicht freigegeben“. */
		update_term_meta( $term_id, 'physikalis_kahoot', esc_url_raw( wp_unslash( $_POST['physikalis_kahoot'] ) ) );
		update_term_meta( $term_id, 'physikalis_freigegeben', ! empty( $_POST['physikalis_freigegeben'] ) );
	}
}
foreach ( array( 'reihe', 'stufe', 'gebiet' ) as $physikalis_tax ) {
	add_action( 'created_' . $physikalis_tax, 'physikalis_term_speichern' );
	add_action( 'edited_' . $physikalis_tax, 'physikalis_term_speichern' );
}
unset( $physikalis_tax );

/* Spalten in der Reihen-Liste */
add_filter(
	'manage_edit-reihe_columns',
	static function ( $spalten ) {
		$spalten['physikalis_stufe']  = 'Stufe';
		$spalten['physikalis_gebiet'] = 'Themengebiet';
		$spalten['physikalis_freigegeben'] = 'Suchmaschinen';
		return $spalten;
	}
);
add_filter(
	'manage_reihe_custom_column',
	static function ( $inhalt, $spalte, $term_id ) {
		if ( in_array( $spalte, array( 'physikalis_stufe', 'physikalis_gebiet' ), true ) ) {
			$slug = get_term_meta( $term_id, $spalte, true );
			$term = $slug ? get_term_by( 'slug', $slug, str_replace( 'physikalis_', '', $spalte ) ) : false;
			return $term ? esc_html( $term->name ) : '–';
		}
		if ( 'physikalis_freigegeben' === $spalte ) {
			return get_term_meta( $term_id, $spalte, true ) ? 'freigegeben' : 'gesperrt';
		}
		return $inhalt;
	},
	10,
	3
);

/* MathML in Inhalten erlauben (Formel-Block, Pandoc-Import aus Word) */
add_filter(
	'wp_kses_allowed_html',
	static function ( $tags, $kontext ) {
		if ( 'post' !== $kontext ) {
			return $tags;
		}
		$attribute = array_fill_keys(
			array( 'xmlns', 'display', 'mathvariant', 'class', 'stretchy', 'fence', 'separator', 'lspace', 'rspace', 'linethickness', 'encoding', 'accent', 'accentunder', 'width', 'notation', 'columnalign', 'form', 'movablelimits', 'scriptlevel', 'displaystyle', 'alttext' ),
			true
		);
		foreach ( array( 'math', 'semantics', 'annotation', 'mrow', 'mi', 'mo', 'mn', 'ms', 'mtext', 'mspace', 'mfrac', 'msub', 'msup', 'msubsup', 'msqrt', 'mroot', 'mstyle', 'mover', 'munder', 'munderover', 'mtable', 'mtr', 'mtd', 'mpadded', 'mphantom', 'menclose', 'merror' ) as $tag ) {
			$tags[ $tag ] = $attribute;
		}
		return $tags;
	},
	10,
	2
);
