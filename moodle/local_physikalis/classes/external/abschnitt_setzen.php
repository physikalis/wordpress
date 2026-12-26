<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

namespace local_physikalis\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_single_structure;
use core_external\external_value;
use local_physikalis\local\hilfe;

/**
 * Kursabschnitt anlegen bzw. Name, Beschreibung und Voraussetzungen setzen.
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */
class abschnitt_setzen extends external_api {

    /**
     * Parameter.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'courseid'     => new external_value(PARAM_INT, 'Kurs-ID'),
            'nummer'       => new external_value(PARAM_INT, 'Abschnittsnummer (0 = Kopf)'),
            'name'         => new external_value(PARAM_TEXT, 'Name'),
            'summary'      => new external_value(PARAM_RAW, 'Beschreibung (HTML)', VALUE_DEFAULT, ''),
            'availability' => new external_value(PARAM_RAW, 'Voraussetzungen (JSON) oder leer', VALUE_DEFAULT, ''),
        ]);
    }

    /**
     * Ausführen.
     *
     * @param int $courseid
     * @param int $nummer
     * @param string $name
     * @param string $summary
     * @param string $availability
     * @return array
     */
    public static function execute(int $courseid, int $nummer, string $name, string $summary = '',
            string $availability = ''): array {
        global $CFG, $DB;
        require_once($CFG->dirroot . '/course/lib.php');
        $p = self::validate_parameters(self::execute_parameters(),
            compact('courseid', 'nummer', 'name', 'summary', 'availability'));
        hilfe::eigener_kurs($p['courseid'], 'moodle/course:update');

        course_create_sections_if_missing($p['courseid'], range(0, max(0, $p['nummer'])));
        $abschnitt = $DB->get_record('course_sections', ['course' => $p['courseid'], 'section' => $p['nummer']],
            '*', MUST_EXIST);
        $daten = ['name' => $p['name'], 'summary' => $p['summary'], 'summaryformat' => FORMAT_HTML];
        if ($p['availability'] !== '') {
            $daten['availability'] = $p['availability'];
        }
        course_update_section($p['courseid'], $abschnitt, $daten);
        return ['sectionid' => (int) $abschnitt->id];
    }

    /**
     * Rückgabe.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure(['sectionid' => new external_value(PARAM_INT, 'Abschnitts-ID')]);
    }
}
