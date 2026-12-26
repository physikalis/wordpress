<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

/**
 * Aktualisierung: neue Funktionen dem Dienst „Physikalis KI“ zuordnen.
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

/**
 * Aktualisierungsschritte.
 *
 * @param int $oldversion
 * @return bool
 */
function xmldb_local_physikalis_upgrade($oldversion) {
    \local_physikalis\local\hilfe::kategorien_anlegen();
    \local_physikalis\local\hilfe::dienst_ergaenzen();
    upgrade_plugin_savepoint(true, 2026122600, 'local', 'physikalis');
    return true;
}
