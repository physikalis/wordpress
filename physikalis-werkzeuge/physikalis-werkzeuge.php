<?php
/**
 * Plugin Name:       Physikalis – Werkzeuge
 * Description:       Eigener Bereich „Werkzeuge“ (Inhaltstyp mit Gruppen) für Werkzeuge, die vollständig im Browser laufen, mit Übersicht, Vollbild und App-Ansicht. Erstes Werkzeug: QR-Code-Generator.
 * Version:           0.10.10
 * Requires at least: 6.6
 * Requires PHP:      8.1
 * Author:            Physikalis
 * Author URI:        https://physikalis.de
 * License:           GPL-3.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-3.0.html
 * Text Domain:       physikalis
 *
 * Copyright (C) 2026 Physikalis (physikalis.de)
 * Dieses Programm ist freie Software: Sie können es unter den Bedingungen der GNU General Public License,
 * Version 3 oder (nach Ihrer Wahl) jeder späteren Version, weitergeben und/oder verändern.
 *
 * Mitgelieferte Fremdsoftware und ihre Lizenzen: siehe LIZENZEN.md.
 */

defined( 'ABSPATH' ) || exit;

define( 'PHYSIKALIS_WERKZEUGE_VERSION', '0.10.10' );
define( 'PHYSIKALIS_WERKZEUGE_DIR', plugin_dir_path( __FILE__ ) );
define( 'PHYSIKALIS_WERKZEUGE_URL', plugin_dir_url( __FILE__ ) );

require_once PHYSIKALIS_WERKZEUGE_DIR . 'includes/inhaltstyp.php';
require_once PHYSIKALIS_WERKZEUGE_DIR . 'includes/registrierung.php';
require_once PHYSIKALIS_WERKZEUGE_DIR . 'includes/app.php';

register_activation_hook(
	__FILE__,
	static function () {
		physikalis_werkzeug_registrieren();
		flush_rewrite_rules();
	}
);
