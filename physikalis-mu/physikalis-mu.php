<?php
/**
 * Physikalis – Grundfunktionen (immer aktiv, „Must-Use“).
 *
 * Wird über wp-content/mu-plugins/physikalis-mu-lader.php geladen und braucht keine Aktivierung.
 * Eingespielt per SSH aus github.com/physikalis/wordpress (Werkzeuge\ssh\einspielen.sh physikalis-mu).
 * RÜCKGÄNGIG: einspielen.sh physikalis-mu --zurueck, oder den Lader umbenennen.
 *
 * @package physikalis-mu
 * @license GPL-3.0-or-later
 * Copyright (C) 2026 Physikalis (physikalis.de)
 */

defined( 'ABSPATH' ) || exit;

define( 'PHYSIKALIS_MU_VERSION', '0.1.0' );

require __DIR__ . '/includes/svg-animationen.php';
