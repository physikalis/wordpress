<?php
/**
 * Plugin Name:       Physikalis – Kontakt
 * Description:       Kontaktformular ohne CAPTCHA: Verschlüsselung im Browser (OpenPGP), Rechenaufgabe statt Bilderrätsel, Bestätigung per Mail. Dazu maskierte Mailadresse und Schlüsselangaben als Shortcodes: [physikalis_kontakt], [physikalis_mail], [physikalis_schluessel].
 * Version:           0.3.0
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

define( 'PHYSIKALIS_KONTAKT_VERSION', '0.3.0' );
define( 'PHYSIKALIS_KONTAKT_DIR', plugin_dir_path( __FILE__ ) );
define( 'PHYSIKALIS_KONTAKT_URL', plugin_dir_url( __FILE__ ) );

/*
 * Feste Einstellungen. Bewusst im Code statt in der Datenbank: Wer den Empfänger ändern will,
 * muss das Plugin tauschen, ein gekapertes Redakteurskonto reicht dafür nicht.
 */
const PHYSIKALIS_KONTAKT = array(
	'empfaenger'   => 'bohr@physikalis.de',         // Postfach, das die verschlüsselten Nachrichten bekommt.
	'absender'     => 'kontakt@physikalis.de',      // Absender der Bestätigungs- und Zustellmails (Alias).
	'name'         => 'Physikalis',
	'seite'        => '/kontakt/',                   // Pfad der Kontaktseite (für den Bestätigungslink).
	'schluessel'   => 'schluessel/physikalis.asc',
	'fingerabdruck' => 'E17876E8F2B9B4F3C4A11A27C2CA08712F3A7A30',
	'gueltig_h'    => 24,                            // Bestätigungslink gültig (Stunden).
	'mindest_s'    => 5,                             // Mindestzeit zwischen Laden und Absenden (Sekunden).
	'aufgabe_max'  => 150000,                        // Obergrenze der Rechenaufgabe (Mittel: die Hälfte an SHA-256-Runden).
	'ip_pro_h'     => 5,                             // Nachrichten je IP-Netz und Stunde.
	'offen_je_adr' => 3,                             // Offene (unbestätigte) Nachrichten je Adresse.
	'pause_min'    => 10,                            // Mindestabstand zweier Bestätigungsmails an dieselbe Adresse.
	'max_zeichen'  => 60000,                         // Höchstlänge des verschlüsselten Blocks.
);

require_once PHYSIKALIS_KONTAKT_DIR . 'includes/texte.php';
require_once PHYSIKALIS_KONTAKT_DIR . 'includes/schutz.php';
require_once PHYSIKALIS_KONTAKT_DIR . 'includes/rest.php';
require_once PHYSIKALIS_KONTAKT_DIR . 'includes/shortcodes.php';
