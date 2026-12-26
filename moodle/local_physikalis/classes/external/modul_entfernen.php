<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

namespace local_physikalis\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_single_structure;
use core_external\external_value;
use local_physikalis\local\hilfe;

/**
 * Selbst angelegte Aktivität entfernen (über den Papierkorb, wenn das Werkzeug „Papierkorb“ aktiv ist).
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */
class modul_entfernen extends external_api {

    /**
     * Parameter.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters(['cmid' => new external_value(PARAM_INT, 'Kursmodul-ID')]);
    }

    /**
     * Ausführen.
     *
     * @param int $cmid
     * @return array
     */
    public static function execute(int $cmid): array {
        global $CFG, $DB;
        require_once($CFG->dirroot . '/course/lib.php');
        $p = self::validate_parameters(self::execute_parameters(), compact('cmid'));
        hilfe::eigenes_modul($p['cmid']);
        course_delete_module($p['cmid']);
        $DB->delete_records('local_physikalis_objekt', ['typ' => 'modul', 'cmid' => $p['cmid']]);
        return ['ok' => true];
    }

    /**
     * Rückgabe.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure(['ok' => new external_value(PARAM_BOOL, 'erledigt')]);
    }
}
