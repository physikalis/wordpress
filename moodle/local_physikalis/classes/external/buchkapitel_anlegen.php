<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

namespace local_physikalis\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_single_structure;
use core_external\external_value;
use local_physikalis\local\hilfe;

/**
 * Kapitel an ein eigenes Buch anhängen.
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */
class buchkapitel_anlegen extends external_api {

    /**
     * Parameter.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'cmid'       => new external_value(PARAM_INT, 'Kursmodul-ID des Buchs'),
            'titel'      => new external_value(PARAM_TEXT, 'Kapiteltitel'),
            'inhalt'     => new external_value(PARAM_RAW, 'Inhalt (HTML)'),
            'unterkapitel' => new external_value(PARAM_INT, '1 = Unterkapitel', VALUE_DEFAULT, 0),
        ]);
    }

    /**
     * Ausführen.
     *
     * @param int $cmid
     * @param string $titel
     * @param string $inhalt
     * @param int $unterkapitel
     * @return array
     */
    public static function execute(int $cmid, string $titel, string $inhalt, int $unterkapitel = 0): array {
        global $DB;
        $p = self::validate_parameters(self::execute_parameters(), compact('cmid', 'titel', 'inhalt', 'unterkapitel'));
        $cm = hilfe::eigenes_modul($p['cmid'], 'book');
        $seite = (int) $DB->get_field_sql('SELECT COALESCE(MAX(pagenum), 0) FROM {book_chapters} WHERE bookid = ?',
            [$cm->instance]) + 1;
        $kapitel = hilfe::generator()->get_plugin_generator('mod_book')->create_chapter([
            'bookid'        => $cm->instance,
            'title'         => $p['titel'],
            'content'       => $p['inhalt'],
            'contentformat' => FORMAT_HTML,
            'subchapter'    => $p['unterkapitel'] ? 1 : 0,
            'pagenum'       => $seite,
        ]);
        return ['kapitelid' => (int) $kapitel->id];
    }

    /**
     * Rückgabe.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure(['kapitelid' => new external_value(PARAM_INT, 'Kapitel-ID')]);
    }
}
