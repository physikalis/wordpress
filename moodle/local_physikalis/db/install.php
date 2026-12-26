<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

/**
 * Nach der Installation: Kategorien anlegen und die Funktionen dem Dienst „Physikalis KI“ zuordnen.
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

/**
 * Installationsschritte.
 *
 * @return bool
 */
function xmldb_local_physikalis_install() {
    \local_physikalis\local\hilfe::kategorien_anlegen();
    \local_physikalis\local\hilfe::dienst_ergaenzen();
    return true;
}
