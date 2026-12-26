<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

namespace local_physikalis\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_single_structure;
use core_external\external_value;
use local_physikalis\local\hilfe;

/**
 * Aktivität in einem eigenen Kurs anlegen.
 *
 * felder (JSON) enthält die Einstellungen der Aktivität wie im Formular (name, completion, availability …).
 * Sonderfelder: introhtml (Beschreibung als HTML), contenthtml (Inhalt einer Textseite als HTML),
 * paket + paketname (H5P-Datei base64-kodiert) für h5pactivity.
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */
class modul_anlegen extends external_api {

    /**
     * Parameter.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'courseid'  => new external_value(PARAM_INT, 'Kurs-ID'),
            'abschnitt' => new external_value(PARAM_INT, 'Abschnittsnummer'),
            'modname'   => new external_value(PARAM_PLUGIN, 'Aktivitätstyp'),
            'felder'    => new external_value(PARAM_RAW, 'Einstellungen als JSON'),
        ]);
    }

    /**
     * Ausführen.
     *
     * @param int $courseid
     * @param int $abschnitt
     * @param string $modname
     * @param string $felder
     * @return array
     */
    public static function execute(int $courseid, int $abschnitt, string $modname, string $felder): array {
        global $CFG, $USER;
        require_once($CFG->dirroot . '/course/lib.php');
        require_once($CFG->libdir . '/filelib.php');
        $p = self::validate_parameters(self::execute_parameters(), compact('courseid', 'abschnitt', 'modname', 'felder'));
        hilfe::eigener_kurs($p['courseid']);
        if (!in_array($p['modname'], hilfe::MODULE, true)) {
            throw new \moodle_exception('modnotallowed', 'local_physikalis');
        }
        $f = json_decode($p['felder'], true);
        if (!is_array($f)) {
            throw new \invalid_parameter_exception('felder ist kein JSON-Objekt');
        }
        course_create_sections_if_missing($p['courseid'], range(0, max(0, $p['abschnitt'])));

        if (isset($f['introhtml'])) {
            $f['intro'] = $f['introhtml'];
            $f['introformat'] = FORMAT_HTML;
            unset($f['introhtml']);
        }
        if (isset($f['contenthtml'])) {
            $f['content'] = $f['contenthtml'];
            $f['contentformat'] = FORMAT_HTML;
            unset($f['contenthtml']);
        }
        if (isset($f['paket'])) {
            $inhalt = base64_decode($f['paket'], true);
            if ($inhalt === false) {
                throw new \invalid_parameter_exception('paket ist nicht base64');
            }
            $entwurf = file_get_unused_draft_itemid();
            get_file_storage()->create_file_from_string([
                'contextid' => \context_user::instance($USER->id)->id,
                'component' => 'user',
                'filearea'  => 'draft',
                'itemid'    => $entwurf,
                'filepath'  => '/',
                'filename'  => clean_param($f['paketname'] ?? 'paket.h5p', PARAM_FILE),
            ], $inhalt);
            $f['packagefile'] = $entwurf;
            unset($f['paket'], $f['paketname']);
        }

        $f['course'] = $p['courseid'];
        $f['section'] = $p['abschnitt'];
        $instanz = hilfe::generator()->create_module($p['modname'], (object) $f);
        hilfe::merken('modul', $p['courseid'], (int) $instanz->cmid);
        return ['cmid' => (int) $instanz->cmid, 'instanz' => (int) $instanz->id];
    }

    /**
     * Rückgabe.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'cmid'    => new external_value(PARAM_INT, 'Kursmodul-ID'),
            'instanz' => new external_value(PARAM_INT, 'Instanz-ID'),
        ]);
    }
}
