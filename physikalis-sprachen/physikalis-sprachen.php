<?php
/**
 * Plugin Name:       Physikalis – Sprachen
 * Description:       Mehrsprachigkeit für physikalis.de (Deutsch, Englisch, Spanisch) ohne fremdes Plugin: Sprachfeld und Übersetzungsgruppe je Seite, Baustein und Werkzeug, Adressen /en/… und /es/…, hreflang, Sprache der Seite, Menü je Sprache und Sprachumschalter mit Flaggen.
 * Version:           0.2.2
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

define( 'PHYSIKALIS_SPRACHEN_VERSION', '0.2.2' );
define( 'PHYSIKALIS_SPRACHEN_DIR', plugin_dir_path( __FILE__ ) );
define( 'PHYSIKALIS_SPRACHEN_URL', plugin_dir_url( __FILE__ ) );

require_once PHYSIKALIS_SPRACHEN_DIR . 'includes/sprachen.php';
require_once PHYSIKALIS_SPRACHEN_DIR . 'includes/begriffe.php';
require_once PHYSIKALIS_SPRACHEN_DIR . 'includes/adressen.php';
require_once PHYSIKALIS_SPRACHEN_DIR . 'includes/seitenkopf.php';
require_once PHYSIKALIS_SPRACHEN_DIR . 'includes/vorlagen.php';
require_once PHYSIKALIS_SPRACHEN_DIR . 'includes/flaggen.php';

add_action(
	'init',
	static function () {
		register_block_type( PHYSIKALIS_SPRACHEN_DIR . 'blocks/sprachumschalter' );
	}
);

register_activation_hook(
	__FILE__,
	static function () {
		delete_option( 'physikalis_sprachen_regeln' );
	}
);
register_deactivation_hook(
	__FILE__,
	static function () {
		global $wp_rewrite;
		delete_option( 'physikalis_sprachen_regeln' );
		/* Eigene Regeln sind in dieser Anfrage schon angemeldet: vor dem Neuaufbau wieder herausnehmen. */
		foreach ( array_keys( physikalis_sprachen_regeln() ) as $muster ) {
			unset( $wp_rewrite->extra_rules_top[ $muster ] );
		}
		flush_rewrite_rules( false );
	}
);
