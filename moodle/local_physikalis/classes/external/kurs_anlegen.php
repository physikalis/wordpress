<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

namespace local_physikalis\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_single_structure;
use core_external\external_value;
use local_physikalis\local\hilfe;

/**
 * Kurs in einer Physikalis-Kategorie anlegen (oder vorhandenen eigenen Kurs mit gleicher idnumber zurückgeben).
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */
class kurs_anlegen extends external_api {

    /**
     * Parameter.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'kategorie'   => new external_value(PARAM_ALPHANUMEXT, 'idnumber der Kategorie (physikalis-78, -910, -1112)'),
            'fullname'    => new external_value(PARAM_TEXT, 'Vollständiger Kursname'),
            'shortname'   => new external_value(PARAM_TEXT, 'Kurzname'),
            'idnumber'    => new external_value(PARAM_RAW, 'Kurs-ID, z. B. physikalis-reihe-29'),
            'summary'     => new external_value(PARAM_RAW, 'Beschreibung (HTML)', VALUE_DEFAULT, ''),
            'numsections' => new external_value(PARAM_INT, 'Zahl der Abschnitte', VALUE_DEFAULT, 0),
        ]);
    }

    /**
     * Ausführen.
     *
     * @param string $kategorie
     * @param string $fullname
     * @param string $shortname
     * @param string $idnumber
     * @param string $summary
     * @param int $numsections
     * @return array
     */
    public static function execute(string $kategorie, string $fullname, string $shortname, string $idnumber,
            string $summary = '', int $numsections = 0): array {
        global $CFG, $DB, $USER;
        require_once($CFG->dirroot . '/course/lib.php');
        $p = self::validate_parameters(self::execute_parameters(), compact('kategorie', 'fullname', 'shortname',
            'idnumber', 'summary', 'numsections'));

        if (strpos($p['kategorie'], 'physikalis') !== 0) {
            throw new \invalid_parameter_exception('Nur Physikalis-Kategorien');
        }
        $catid = (int) $DB->get_field('course_categories', 'id', ['idnumber' => $p['kategorie']], MUST_EXIST);
        $catcontext = \context_coursecat::instance($catid);
        self::validate_context($catcontext);
        require_capability('moodle/course:create', $catcontext);

        $vorhanden = $DB->get_record('course', ['idnumber' => $p['idnumber']]);
        if ($vorhanden) {
            hilfe::eigener_kurs((int) $vorhanden->id);
            return ['courseid' => (int) $vorhanden->id, 'neu' => false];
        }

        $daten = (object) [
            'category'                 => $catid,
            'fullname'                 => $p['fullname'],
            'shortname'                => $p['shortname'],
            'idnumber'                 => $p['idnumber'],
            'summary'                  => $p['summary'],
            'summaryformat'            => FORMAT_HTML,
            'format'                   => 'topics',
            'numsections'              => $p['numsections'],
            'enablecompletion'         => 1,
            'showcompletionconditions' => 1,
            'showactivitydates'        => 0,
            'visible'                  => 1,
        ];
        $kurs = create_course($daten);
        hilfe::merken('kurs', (int) $kurs->id);

        // Redaktion als Trainer einschreiben.
        $manuell = enrol_get_plugin('manual');
        $instanz = $DB->get_record('enrol', ['courseid' => $kurs->id, 'enrol' => 'manual']);
        if (!$instanz) {
            $id = $manuell->add_default_instance($kurs);
            $instanz = $DB->get_record('enrol', ['id' => $id], '*', MUST_EXIST);
        }
        $trainer = (int) $DB->get_field('role', 'id', ['shortname' => 'editingteacher'], MUST_EXIST);
        $manuell->enrol_user($instanz, $USER->id, $trainer);

        return ['courseid' => (int) $kurs->id, 'neu' => true];
    }

    /**
     * Rückgabe.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'courseid' => new external_value(PARAM_INT, 'Kurs-ID'),
            'neu'      => new external_value(PARAM_BOOL, 'neu angelegt'),
        ]);
    }
}
