<?php
/**
 * Inhaltstyp „Werkzeug“ mit Gruppen und Feldern.
 *
 * Jedes Werkzeug ist ein Eintrag im eigenen Admin-Menü „Werkzeuge“ unter /werkzeuge/<name>/.
 * Die Übersicht (Block „Werkzeug-Übersicht“ auf der Seite /werkzeuge/) sammelt alle Einträge selbst.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

add_action( 'init', 'physikalis_werkzeug_registrieren' );

/**
 * Registriert Inhaltstyp, Gruppen-Taxonomie und Felder.
 */
function physikalis_werkzeug_registrieren() {
	register_post_type(
		'werkzeug',
		array(
			'labels'        => array(
				'name'               => 'Werkzeuge',
				'singular_name'      => 'Werkzeug',
				'add_new'            => 'Neues Werkzeug',
				'add_new_item'       => 'Neues Werkzeug anlegen',
				'edit_item'          => 'Werkzeug bearbeiten',
				'new_item'           => 'Neues Werkzeug',
				'view_item'          => 'Werkzeug ansehen',
				'all_items'          => 'Alle Werkzeuge',
				'search_items'       => 'Werkzeuge durchsuchen',
				'not_found'          => 'Keine Werkzeuge gefunden',
				'not_found_in_trash' => 'Keine Werkzeuge im Papierkorb',
				'menu_name'          => 'Online-Werkzeuge', /* WordPress hat schon „Werkzeuge“ */
			),
			'public'        => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-admin-tools',
			'menu_position' => 6,
			'supports'      => array( 'title', 'editor', 'excerpt', 'thumbnail', 'revisions', 'custom-fields', 'page-attributes', 'author' ),
			'has_archive'   => false, /* Die Übersicht ist die normale Seite /werkzeuge/ mit dem Übersichtsblock. */
			'rewrite'       => array(
				'slug'       => 'werkzeuge',
				'with_front' => false,
				'ep_mask'    => EP_PERMALINK,
			),
		)
	);

	register_taxonomy(
		'werkzeug_gruppe',
		'werkzeug',
		array(
			'labels'            => array(
				'name'          => 'Gruppen',
				'singular_name' => 'Gruppe',
				'add_new_item'  => 'Neue Gruppe anlegen',
				'edit_item'     => 'Gruppe bearbeiten',
				'all_items'     => 'Alle Gruppen',
				'menu_name'     => 'Gruppen',
			),
			'public'            => false,
			'show_ui'           => true,
			'hierarchical'      => true,
			'show_in_rest'      => true,
			'show_admin_column' => true,
		)
	);

	$darf = static function () {
		return current_user_can( 'edit_posts' );
	};
	$felder = array(
		'physikalis_symbol'     => array( 'string', 'werkzeug', 'sanitize_key' ),
		'physikalis_zielgruppe' => array( 'string', 'alle', 'sanitize_key' ),
		'physikalis_vollbild'   => array( 'boolean', false, null ),
		'physikalis_bald'       => array( 'boolean', false, null ),
	);
	foreach ( $felder as $schluessel => $f ) {
		$args = array(
			'type'          => $f[0],
			'single'        => true,
			'default'       => $f[1],
			'show_in_rest'  => true,
			'auth_callback' => $darf,
		);
		if ( $f[2] ) {
			$args['sanitize_callback'] = $f[2];
		}
		register_post_meta( 'werkzeug', $schluessel, $args );
	}

	/* App-Ansicht: /werkzeuge/<name>/app/ */
	add_rewrite_endpoint( 'app', EP_PERMALINK );

	/* Umschreibregeln einmal je Version neu aufbauen (Aktivierungs-Hook läuft beim Ersetzen nicht). */
	if ( get_option( 'physikalis_werkzeuge_regeln' ) !== PHYSIKALIS_WERKZEUGE_VERSION ) {
		flush_rewrite_rules( false );
		update_option( 'physikalis_werkzeuge_regeln', PHYSIKALIS_WERKZEUGE_VERSION, false );
	}
}

/* Zusatzspalte in der Werkzeugliste */
add_filter(
	'manage_werkzeug_posts_columns',
	static function ( $spalten ) {
		$neu = array();
		foreach ( $spalten as $k => $v ) {
			$neu[ $k ] = $v;
			if ( 'title' === $k ) {
				$neu['ph_hinweise'] = 'Hinweise';
			}
		}
		return $neu;
	}
);
add_action(
	'manage_werkzeug_posts_custom_column',
	static function ( $spalte, $id ) {
		if ( 'ph_hinweise' !== $spalte ) {
			return;
		}
		$t = array();
		$z = get_post_meta( $id, 'physikalis_zielgruppe', true );
		if ( 'lehrkraefte' === $z ) {
			$t[] = 'für Lehrkräfte';
		} elseif ( 'schueler' === $z ) {
			$t[] = 'für Schülerinnen und Schüler';
		}
		if ( get_post_meta( $id, 'physikalis_vollbild', true ) ) {
			$t[] = 'Vollbild/App';
		}
		if ( get_post_meta( $id, 'physikalis_bald', true ) ) {
			$t[] = 'in Vorbereitung';
		}
		echo esc_html( $t ? implode( ' · ', $t ) : '–' );
	},
	10,
	2
);

/**
 * Kleine, selbst gezeichnete Symbole für Karten (24 × 24, Strich).
 *
 * @param string $name Symbolname.
 * @return string SVG-Markup.
 */
function physikalis_werkzeug_symbol( $name ) {
	$pfade  = physikalis_werkzeug_symbole();
	$inhalt = $pfade[ $name ] ?? $pfade['werkzeug'];
	return '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . $inhalt . '</svg>';
}

/**
 * Verfügbare Symbole.
 *
 * @return array<string,string>
 */
function physikalis_werkzeug_symbole() {
	return array(
		'werkzeug' => '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
		'qr'       => '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M14 21h.01M17.5 17.5V21H21"/>',
		'welt'     => '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
		'ei'       => '<path d="M12 3c3.6 0 6.5 5.6 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.6 8.4 3 12 3z"/>',
		'uhr'      => '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>',
		'film'     => '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>',
		'rechner'  => '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
		'stift'    => '<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M14 7l3 3"/>',
	);
}
