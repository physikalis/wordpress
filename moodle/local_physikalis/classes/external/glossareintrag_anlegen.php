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
 * Eintrag in ein eigenes Glossar schreiben (mit automatischer Verlinkung im Kurs).
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */
class glossareintrag_anlegen extends external_api {

    /**
     * Parameter.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'cmid'        => new external_value(PARAM_INT, 'Kursmodul-ID des Glossars'),
            'begriff'     => new external_value(PARAM_TEXT, 'Begriff'),
            'definition'  => new external_value(PARAM_RAW, 'Erklärung (HTML)'),
            'aliase'      => new external_multiple_structure(new external_value(PARAM_TEXT, 'Alias'), 'Aliase',
                VALUE_DEFAULT, []),
            'verlinken'   => new external_value(PARAM_INT, '1 = im Kurs automatisch verlinken', VALUE_DEFAULT, 1),
        ]);
    }

    /**
     * Ausführen.
     *
     * @param int $cmid
     * @param string $begriff
     * @param string $definition
     * @param array $aliase
     * @param int $verlinken
     * @return array
     */
    public static function execute(int $cmid, string $begriff, string $definition, array $aliase = [],
            int $verlinken = 1): array {
        global $DB;
        $p = self::validate_parameters(self::execute_parameters(),
            compact('cmid', 'begriff', 'definition', 'aliase', 'verlinken'));
        $cm = hilfe::eigenes_modul($p['cmid'], 'glossary');
        $glossar = $DB->get_record('glossary', ['id' => $cm->instance], '*', MUST_EXIST);
        $glossar->cmid = $cm->id;
        $eintrag = hilfe::generator()->get_plugin_generator('mod_glossary')->create_content($glossar, [
            'concept'          => $p['begriff'],
            'definition'       => $p['definition'],
            'definitionformat' => FORMAT_HTML,
            'usedynalink'      => $p['verlinken'] ? 1 : 0,
            'casesensitive'    => 0,
            'fullmatch'        => 1,
            'approved'         => 1,
        ], $p['aliase']);
        return ['eintragid' => (int) $eintrag->id];
    }

    /**
     * Rückgabe.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure(['eintragid' => new external_value(PARAM_INT, 'Eintrags-ID')]);
    }
}
