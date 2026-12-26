<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

namespace local_physikalis\local;

/**
 * Gemeinsame Hilfsfunktionen: Rechteprüfung „nur eigene Kurse“, Protokoll der angelegten Objekte,
 * Modul-Generator, Kategorien, Dienst-Zuordnung.
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */
class hilfe {

    /** Kurzname des Webdienstes, dem die Funktionen zugeordnet werden. */
    const DIENST = 'physikalis_ki';

    /** Aktivitätstypen, die die Redaktion anlegen darf. */
    const MODULE = ['page', 'label', 'book', 'glossary', 'h5pactivity', 'url', 'quiz', 'lesson'];

    /** Kategorien (idnumber => Name), Eltern zuerst. */
    const KATEGORIEN = [
        'physikalis'      => ['Physikalis', ''],
        'physikalis-78'   => ['Klasse 7/8 (I./II.os)', 'physikalis'],
        'physikalis-910'  => ['Klasse 9/10 (III./IV.os)', 'physikalis'],
        'physikalis-1112' => ['Klasse 11/12 (V.os/12)', 'physikalis'],
    ];

    /**
     * Legt die Physikalis-Kategorien an, falls sie fehlen.
     */
    public static function kategorien_anlegen(): void {
        global $DB;
        foreach (self::KATEGORIEN as $idnumber => [$name, $eltern]) {
            if ($DB->record_exists('course_categories', ['idnumber' => $idnumber])) {
                continue;
            }
            $parent = $eltern ? (int) $DB->get_field('course_categories', 'id', ['idnumber' => $eltern], MUST_EXIST) : 0;
            \core_course_category::create(['name' => $name, 'idnumber' => $idnumber, 'parent' => $parent]);
        }
    }

    /**
     * Ordnet alle Funktionen dieses Plugins dem Dienst „Physikalis KI“ zu.
     */
    public static function dienst_ergaenzen(): void {
        global $DB, $CFG;
        $dienst = $DB->get_record('external_services', ['shortname' => self::DIENST]);
        if (!$dienst) {
            return;
        }
        $functions = [];
        require($CFG->dirroot . '/local/physikalis/db/services.php');
        foreach (array_keys($functions) as $name) {
            $vorhanden = $DB->record_exists('external_services_functions',
                ['externalserviceid' => $dienst->id, 'functionname' => $name]);
            if (!$vorhanden) {
                $DB->insert_record('external_services_functions',
                    (object) ['externalserviceid' => $dienst->id, 'functionname' => $name]);
            }
        }
    }

    /**
     * Prüft, ob der Kurs von der Redaktion angelegt wurde, und ob der Benutzer dort Aktivitäten verwalten darf.
     *
     * @param int $courseid
     * @param string $capability
     * @return \context_course
     */
    public static function eigener_kurs(int $courseid, string $capability = 'moodle/course:manageactivities'): \context_course {
        global $DB;
        if (!$DB->record_exists('local_physikalis_objekt', ['typ' => 'kurs', 'courseid' => $courseid])) {
            throw new \moodle_exception('notown', 'local_physikalis');
        }
        $context = \context_course::instance($courseid);
        \core_external\external_api::validate_context($context);
        require_capability($capability, $context);
        return $context;
    }

    /**
     * Prüft, ob die Aktivität von der Redaktion angelegt wurde.
     *
     * @param int $cmid
     * @param string $modname erwarteter Typ oder ''
     * @return \stdClass Datensatz course_modules mit modname
     */
    public static function eigenes_modul(int $cmid, string $modname = ''): \stdClass {
        global $DB;
        $eintrag = $DB->get_record('local_physikalis_objekt', ['typ' => 'modul', 'cmid' => $cmid]);
        if (!$eintrag) {
            throw new \moodle_exception('notown', 'local_physikalis');
        }
        $cm = get_coursemodule_from_id($modname, $cmid, 0, false, MUST_EXIST);
        self::eigener_kurs((int) $cm->course);
        return $cm;
    }

    /**
     * Merkt sich ein angelegtes Objekt.
     *
     * @param string $typ kurs|modul
     * @param int $courseid
     * @param int $cmid
     */
    public static function merken(string $typ, int $courseid, int $cmid = 0): void {
        global $DB;
        $DB->insert_record('local_physikalis_objekt',
            (object) ['typ' => $typ, 'courseid' => $courseid, 'cmid' => $cmid, 'timecreated' => time()]);
    }

    /**
     * Moodles Datengenerator: legt Aktivitäten über add_moduleinfo() mit vollständigen Voreinstellungen an.
     *
     * @return \testing_data_generator
     */
    public static function generator(): \testing_data_generator {
        global $CFG;
        static $generator = null;
        if ($generator === null) {
            require_once($CFG->libdir . '/testing/generator/lib.php');
            $generator = new \testing_data_generator();
        }
        return $generator;
    }
}
