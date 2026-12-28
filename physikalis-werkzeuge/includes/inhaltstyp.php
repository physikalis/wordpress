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
			'hierarchical'  => true, /* Unterwerkzeuge, z. B. Artikel zu einem Werkzeug: /werkzeuge/<werkzeug>/<artikel>/ */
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

	/* Gruppennamen in weiteren Sprachen (ohne Eintrag: deutscher Name) */
	foreach ( array( 'physikalis_name_en', 'physikalis_name_es' ) as $schluessel ) {
		register_term_meta(
			'werkzeug_gruppe',
			$schluessel,
			array(
				'type'              => 'string',
				'single'            => true,
				'default'           => '',
				'show_in_rest'      => true,
				'sanitize_callback' => 'sanitize_text_field',
				'auth_callback'     => $darf,
			)
		);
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
		if ( 'lehrer' === $z ) {
			$t[] = 'für Lehrer';
		} elseif ( 'schueler' === $z ) {
			$t[] = 'für Schüler';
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
 * Sprache eines Werkzeugs bzw. der angezeigten Seite (mit Plugin „Physikalis – Sprachen“, sonst Deutsch).
 *
 * @param int|WP_Post|null $post Eintrag; null = angezeigte Seite.
 * @return string de, en oder es.
 */
function physikalis_wz_sprache( $post = null ) {
	if ( null === $post ) {
		return function_exists( 'physikalis_aktuelle_sprache' ) ? physikalis_aktuelle_sprache() : 'de';
	}
	return function_exists( 'physikalis_sprache_von' ) ? physikalis_sprache_von( $post ) : 'de';
}

/**
 * Feste Texte des Werkzeugbereichs in der Sprache der Seite.
 *
 * @param string $schluessel Textschlüssel.
 * @param string $sprache    de, en oder es.
 * @return string
 */
function physikalis_wz_text( $schluessel, $sprache = 'de' ) {
	static $texte = array(
		'alle_werkzeuge' => array( 'de' => '← Alle Werkzeuge', 'en' => '← All tools', 'es' => '← Todas las herramientas' ),
		'vollbild'       => array( 'de' => 'Vollbild', 'en' => 'Full screen', 'es' => 'Pantalla completa' ),
		'vollbild_ende'  => array( 'de' => 'Vollbild beenden', 'en' => 'Exit full screen', 'es' => 'Salir de pantalla completa' ),
		'als_app' => array( 'de' => 'Als App installieren', 'en' => 'Install as app', 'es' => 'Instalar como app' ),
		'app_dialog' => array( 'de' => 'Als App auf dem Gerät', 'en' => 'As an app on your device', 'es' => 'Como app en tu dispositivo' ),
		'app_vorteil' => array( 'de' => 'Startet mit eigenem Symbol und ohne die Leisten des Browsers.', 'en' => 'Starts from its own icon, without the browser bars.', 'es' => 'Se abre con su propio icono y sin las barras del navegador.' ),
		'app_offline' => array( 'de' => 'Nach dem ersten Start läuft sie auch ohne Internet.', 'en' => 'After the first start it also works offline.', 'es' => 'Después del primer inicio funciona también sin internet.' ),
		'app_ios_1' => array( 'de' => 'Teilen-Symbol antippen (manchmal erst nach Tippen auf ⋯)', 'en' => 'Tap the Share icon (sometimes behind ⋯)', 'es' => 'Toca el icono Compartir (a veces dentro de ⋯)' ),
		'app_ios_2' => array( 'de' => '„Zum Home-Bildschirm“ wählen', 'en' => 'Choose “Add to Home Screen”', 'es' => 'Elige «Agregar a Inicio»' ),
		'app_ios_3' => array( 'de' => '„Hinzufügen“ antippen und die App vom Home-Bildschirm starten', 'en' => 'Tap “Add” and start the app from the Home Screen', 'es' => 'Toca «Agregar» y abre la app desde la pantalla de inicio' ),
		'app_android' => array( 'de' => 'Im Menü des Browsers (⋮) „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen. Ist die App schon installiert, liegt sie auf dem Startbildschirm.', 'en' => 'In the browser menu (⋮) choose “Install app” or “Add to Home screen”. If the app is already installed, you will find it on your home screen.', 'es' => 'En el menú del navegador (⋮) elige «Instalar app» o «Agregar a la pantalla principal». Si la app ya está instalada, la encuentras en la pantalla principal.' ),
		'app_ffios_1' => array( 'de' => 'Teilen-Symbol in der Adressleiste oder im Menü antippen', 'en' => 'Tap the Share icon in the address bar or in the menu', 'es' => 'Toca el icono Compartir en la barra de direcciones o en el menú' ),
		'app_ffios_2' => array( 'de' => '„Zum Home-Bildschirm“ wählen (eventuell erst unter „Mehr“)', 'en' => 'Choose “Add to Home Screen” (it may be under “More”)', 'es' => 'Elige «Agregar a Inicio» (a veces dentro de «Más»)' ),
		'app_ffandroid_1' => array( 'de' => 'Menü von Firefox (⋮) öffnen', 'en' => 'Open the Firefox menu (⋮)', 'es' => 'Abre el menú de Firefox (⋮)' ),
		'app_ffandroid_2' => array( 'de' => '„App zum Startbildschirm hinzufügen“ wählen (eventuell erst unter „Mehr“)', 'en' => 'Choose “Add app to Home screen” (it may be under “More”)', 'es' => 'Elige «Agregar app a la pantalla de inicio» (a veces dentro de «Más»)' ),
		'app_ffandroid_3' => array( 'de' => 'Bestätigen und die App vom Startbildschirm starten', 'en' => 'Confirm and start the app from the home screen', 'es' => 'Confirma y abre la app desde la pantalla de inicio' ),
		'app_ffpc_1' => array( 'de' => 'Rechts in der Adressleiste auf das Symbol „Tab zur Taskleiste hinzufügen“ klicken', 'en' => 'Click the “Add tab to taskbar” icon at the right end of the address bar', 'es' => 'Haz clic en el icono «Añadir pestaña a la barra de tareas», a la derecha en la barra de direcciones' ),
		'app_ffpc_2' => array( 'de' => 'Die App ab dann über die Taskleiste starten, sie öffnet sich in einem eigenen Fenster', 'en' => 'From then on start the app from the taskbar, it opens in its own window', 'es' => 'Desde entonces abre la app desde la barra de tareas, en su propia ventana' ),
		'app_sonst_ff' => array( 'de' => 'Firefox (Windows, Linux): Symbol „Tab zur Taskleiste hinzufügen“ in der Adressleiste', 'en' => 'Firefox (Windows, Linux): “Add tab to taskbar” icon in the address bar', 'es' => 'Firefox (Windows, Linux): icono «Añadir pestaña a la barra de tareas» en la barra de direcciones' ),
		'app_sonst_ch' => array( 'de' => 'Chrome, Edge: Dieser Knopf installiert die App direkt. Ist sie schon installiert, liegt sie bei den Programmen.', 'en' => 'Chrome, Edge: this button installs the app directly. If it is already installed, you will find it among your apps.', 'es' => 'Chrome, Edge: este botón instala la app directamente. Si ya está instalada, la encuentras entre tus aplicaciones.' ),
		'app_sonst_sa' => array( 'de' => 'Safari (Mac): Ablage → „Zum Dock hinzufügen“', 'en' => 'Safari (Mac): File → “Add to Dock”', 'es' => 'Safari (Mac): Archivo → «Agregar al Dock»' ),
		'app_browser' => array( 'de' => 'Ohne Installation im Browser öffnen', 'en' => 'Open in the browser without installing', 'es' => 'Abrir en el navegador sin instalar' ),
		'schliessen' => array( 'de' => 'Schließen', 'en' => 'Close', 'es' => 'Cerrar' ),
		'app_schliessen' => array( 'de' => 'App-Ansicht schließen, zurück zur Seite', 'en' => 'Close app view, back to the page', 'es' => 'Cerrar la vista de app, volver a la página' ),
		'ohne_leisten' => array( 'de' => 'Ganz ohne Browser-Leisten', 'en' => 'Hide the browser bars completely', 'es' => 'Sin las barras del navegador' ),
		'app_tipp'       => array( 'de' => 'Ohne Leisten: Teilen → „Zum Home-Bildschirm“, dann von dort öffnen', 'en' => 'No bars: Share → “Add to Home Screen”, then open it from there', 'es' => 'Sin barras: Compartir → «Agregar a Inicio» y abrir desde ahí' ),
		'alle'           => array( 'de' => 'Alle', 'en' => 'All', 'es' => 'Todas' ),
		'filter'         => array( 'de' => 'Werkzeuge nach Gruppe filtern', 'en' => 'Filter tools by group', 'es' => 'Filtrar herramientas por grupo' ),
		'fuer_lehrer'    => array( 'de' => 'für Lehrer', 'en' => 'for teachers', 'es' => 'para profesores' ),
		'fuer_schueler'  => array( 'de' => 'für Schüler', 'en' => 'for students', 'es' => 'para alumnos' ),
		'bald'           => array( 'de' => 'in Vorbereitung', 'en' => 'coming soon', 'es' => 'en preparación' ),
		'entwurf'        => array( 'de' => 'Entwurf', 'en' => 'Draft', 'es' => 'Borrador' ),
	);
	return $texte[ $schluessel ][ $sprache ] ?? $texte[ $schluessel ]['de'] ?? $schluessel;
}

/**
 * Name einer Werkzeuggruppe in einer Sprache.
 *
 * @param WP_Term $term    Gruppe.
 * @param string  $sprache de, en oder es.
 * @return string
 */
function physikalis_wz_gruppenname( $term, $sprache ) {
	if ( 'de' !== $sprache ) {
		$name = (string) get_term_meta( $term->term_id, 'physikalis_name_' . $sprache, true );
		if ( '' !== $name ) {
			return $name;
		}
	}
	return $term->name;
}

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
		'schloss'  => '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
	);
}
