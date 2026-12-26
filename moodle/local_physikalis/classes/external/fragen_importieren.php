<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

namespace local_physikalis\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_multiple_structure;
use core_external\external_single_structure;
use core_external\external_value;
use local_physikalis\local\hilfe;

/**
 * Fragen im Format Moodle-XML in die Standard-Fragensammlung eines eigenen Kurses importieren
 * und optional in dieser Reihenfolge an einen eigenen Test hängen.
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */
class fragen_importieren extends external_api {

    /**
     * Parameter.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'courseid' => new external_value(PARAM_INT, 'Kurs-ID'),
            'xml'      => new external_value(PARAM_RAW, 'Fragen als Moodle-XML'),
            'quizcmid' => new external_value(PARAM_INT, 'Kursmodul-ID eines eigenen Tests oder 0', VALUE_DEFAULT, 0),
            'kategorie' => new external_value(PARAM_TEXT, 'Name einer Unterkategorie oder leer', VALUE_DEFAULT, ''),
        ]);
    }

    /**
     * Ausführen.
     *
     * @param int $courseid
     * @param string $xml
     * @param int $quizcmid
     * @param string $kategorie
     * @return array
     */
    public static function execute(int $courseid, string $xml, int $quizcmid = 0, string $kategorie = ''): array {
        global $CFG, $DB;
        require_once($CFG->libdir . '/questionlib.php');
        require_once($CFG->dirroot . '/question/format.php');
        require_once($CFG->dirroot . '/question/format/xml/format.php');
        require_once($CFG->dirroot . '/mod/quiz/locallib.php');
        $p = self::validate_parameters(self::execute_parameters(), compact('courseid', 'xml', 'quizcmid', 'kategorie'));
        hilfe::eigener_kurs($p['courseid']);
        $kurs = get_course($p['courseid']);

        $bank = \core_question\local\bank\question_bank_helper::get_default_open_instance_system_type($kurs, true);
        $bankcontext = \context_module::instance($bank->id);
        require_capability('moodle/question:add', $bankcontext);
        $kat = question_get_default_category($bankcontext->id, true);
        if ($p['kategorie'] !== '') {
            $unter = $DB->get_record('question_categories', ['contextid' => $bankcontext->id, 'name' => $p['kategorie']]);
            if (!$unter) {
                $unter = (object) [
                    'name' => $p['kategorie'], 'contextid' => $bankcontext->id, 'info' => '', 'infoformat' => FORMAT_HTML,
                    'parent' => $kat->id, 'sortorder' => 999, 'stamp' => make_unique_id_code(),
                ];
                $unter->id = $DB->insert_record('question_categories', $unter);
            }
            $kat = $unter;
        }

        $datei = make_request_directory() . '/fragen.xml';
        file_put_contents($datei, $p['xml']);
        $format = new \qformat_xml();
        $format->setCategory($kat);
        $format->setContexts([$bankcontext]);
        $format->setCourse($kurs);
        $format->setFilename($datei);
        $format->setRealfilename('fragen.xml');
        $format->setMatchgrades('error');
        $format->setCatfromfile(false);
        $format->setContextfromfile(false);
        $format->setStoponerror(true);
        ob_start();
        $ok = $format->importpreprocess() && $format->importprocess() && $format->importpostprocess();
        $ausgabe = ob_get_clean();
        if (!$ok) {
            throw new \moodle_exception('generalexceptionmessage', 'error', '', trim(strip_tags($ausgabe)));
        }
        $ids = array_map('intval', $format->questionids);

        if ($p['quizcmid']) {
            $cm = hilfe::eigenes_modul($p['quizcmid'], 'quiz');
            $quiz = $DB->get_record('quiz', ['id' => $cm->instance], '*', MUST_EXIST);
            foreach ($ids as $id) {
                quiz_add_quiz_question($id, $quiz, 0);
            }
            \mod_quiz\quiz_settings::create($quiz->id)->get_grade_calculator()->recompute_quiz_sumgrades();
        }
        return ['fragen' => $ids];
    }

    /**
     * Rückgabe.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'fragen' => new external_multiple_structure(new external_value(PARAM_INT, 'Frage-ID')),
        ]);
    }
}
