<?php
/**
 * Plugin Name:       Physikalis – Bausteine und Blöcke
 * Description:       Inhaltstyp „Baustein“ mit Reihe, Stufe und Themengebiet sowie die Physikalis-Blöcke (Merksatz, Formel, Wortschatz, Rechenaufgabe, Video, Tipp, Übersichten). Das Aussehen kommt aus dem Theme.
 * Version:           0.6.0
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
 */

defined( 'ABSPATH' ) || exit;

define( 'PHYSIKALIS_BLOECKE_VERSION', '0.6.0' );
define( 'PHYSIKALIS_BLOECKE_DIR', plugin_dir_path( __FILE__ ) );
define( 'PHYSIKALIS_BLOECKE_URL', plugin_dir_url( __FILE__ ) );

require_once PHYSIKALIS_BLOECKE_DIR . 'includes/inhaltstyp.php';
require_once PHYSIKALIS_BLOECKE_DIR . 'includes/texte.php';
require_once PHYSIKALIS_BLOECKE_DIR . 'includes/ausgabe.php';
require_once PHYSIKALIS_BLOECKE_DIR . 'includes/bloecke.php';
require_once PHYSIKALIS_BLOECKE_DIR . 'includes/suchmaschinen.php';
require_once PHYSIKALIS_BLOECKE_DIR . 'includes/vorschau.php';

register_activation_hook(
	__FILE__,
	static function () {
		physikalis_registriere_inhaltstyp();
		flush_rewrite_rules();
	}
);

register_deactivation_hook(
	__FILE__,
	static function () {
		flush_rewrite_rules();
	}
);
