<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

namespace local_physikalis\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_single_structure;
use core_external\external_value;
use local_physikalis\local\hilfe;

/**
 * Eigenen Kurs ändern: Name, Beschreibung, Sichtbarkeit, Gastzugang (ohne Schlüssel).
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */
class kurs_aendern extends external_api {

    /**
     * Parameter.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'courseid'    => new external_value(PARAM_INT, 'Kurs-ID'),
            'fullname'    => new external_value(PARAM_TEXT, 'Name (leer = unverändert)', VALUE_DEFAULT, ''),
            'summary'     => new external_value(PARAM_RAW, 'Beschreibung (leer = unverändert)', VALUE_DEFAULT, ''),
            'visible'     => new external_value(PARAM_INT, '1 sichtbar, 0 verborgen, -1 unverändert', VALUE_DEFAULT, -1),
            'gastzugang'  => new external_value(PARAM_INT, '1 an, 0 aus, -1 unverändert', VALUE_DEFAULT, -1),
        ]);
    }

    /**
     * Ausführen.
     *
     * @param int $courseid
     * @param string $fullname
     * @param string $summary
     * @param int $visible
     * @param int $gastzugang
     * @return array
     */
    public static function execute(int $courseid, string $fullname = '', string $summary = '', int $visible = -1,
            int $gastzugang = -1): array {
        global $CFG, $DB;
        require_once($CFG->dirroot . '/course/lib.php');
        $p = self::validate_parameters(self::execute_parameters(),
            compact('courseid', 'fullname', 'summary', 'visible', 'gastzugang'));
        hilfe::eigener_kurs($p['courseid'], 'moodle/course:update');

        $kurs = get_course($p['courseid']);
        $daten = (object) ['id' => $kurs->id];
        if ($p['fullname'] !== '') {
            $daten->fullname = $p['fullname'];
        }
        if ($p['summary'] !== '') {
            $daten->summary = $p['summary'];
            $daten->summaryformat = FORMAT_HTML;
        }
        if ($p['visible'] >= 0) {
            $daten->visible = $p['visible'] ? 1 : 0;
        }
        update_course($daten);

        if ($p['gastzugang'] >= 0) {
            $gast = enrol_get_plugin('guest');
            $instanz = $DB->get_record('enrol', ['courseid' => $kurs->id, 'enrol' => 'guest']);
            if (!$instanz) {
                $id = $gast->add_instance($kurs, ['status' => ENROL_INSTANCE_DISABLED, 'password' => '']);
                $instanz = $DB->get_record('enrol', ['id' => $id], '*', MUST_EXIST);
            }
            $gast->update_status($instanz, $p['gastzugang'] ? ENROL_INSTANCE_ENABLED : ENROL_INSTANCE_DISABLED);
            if ($instanz->password !== '') {
                $DB->set_field('enrol', 'password', '', ['id' => $instanz->id]);
            }
        }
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
