<?php
// This file is part of local_physikalis. (C) 2026 Physikalis (physikalis.de), GPL-3.0-or-later.

/**
 * Webdienst-Funktionen der KI-Redaktion. Alle Funktionen außer kurs_anlegen arbeiten nur in Kursen,
 * die über kurs_anlegen entstanden sind; modul_entfernen nur bei selbst angelegten Aktivitäten.
 *
 * @package    local_physikalis
 * @copyright  2026 Physikalis (physikalis.de)
 * @license    https://www.gnu.org/licenses/gpl-3.0.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$functions = [
    'local_physikalis_kurs_anlegen' => [
        'classname'    => 'local_physikalis\external\kurs_anlegen',
        'description'  => 'Legt einen Kurs in einer Physikalis-Kategorie an und schreibt die KI-Redaktion als Trainer ein.',
        'type'         => 'write',
        'capabilities' => 'moodle/course:create',
    ],
    'local_physikalis_kurs_aendern' => [
        'classname'    => 'local_physikalis\external\kurs_aendern',
        'description'  => 'Ändert Name, Beschreibung, Sichtbarkeit und Gastzugang eines eigenen Kurses.',
        'type'         => 'write',
        'capabilities' => 'moodle/course:update',
    ],
    'local_physikalis_abschnitt_setzen' => [
        'classname'    => 'local_physikalis\external\abschnitt_setzen',
        'description'  => 'Legt einen Kursabschnitt an bzw. setzt Name und Beschreibung.',
        'type'         => 'write',
        'capabilities' => 'moodle/course:update',
    ],
    'local_physikalis_modul_anlegen' => [
        'classname'    => 'local_physikalis\external\modul_anlegen',
        'description'  => 'Legt eine Aktivität (Textseite, Label, Buch, Glossar, H5P, Link, Test, Lektion) an.',
        'type'         => 'write',
        'capabilities' => 'moodle/course:manageactivities',
    ],
    'local_physikalis_modul_entfernen' => [
        'classname'    => 'local_physikalis\external\modul_entfernen',
        'description'  => 'Entfernt eine selbst angelegte Aktivität.',
        'type'         => 'write',
        'capabilities' => 'moodle/course:manageactivities',
    ],
    'local_physikalis_buchkapitel_anlegen' => [
        'classname'    => 'local_physikalis\external\buchkapitel_anlegen',
        'description'  => 'Fügt einem selbst angelegten Buch ein Kapitel hinzu.',
        'type'         => 'write',
        'capabilities' => 'mod/book:edit',
    ],
    'local_physikalis_glossareintrag_anlegen' => [
        'classname'    => 'local_physikalis\external\glossareintrag_anlegen',
        'description'  => 'Fügt einem selbst angelegten Glossar einen Eintrag hinzu.',
        'type'         => 'write',
        'capabilities' => 'mod/glossary:write',
    ],
    'local_physikalis_fragen_importieren' => [
        'classname'    => 'local_physikalis\external\fragen_importieren',
        'description'  => 'Importiert Fragen (Moodle-XML) in die Fragensammlung des Kurses und hängt sie optional an einen Test.',
        'type'         => 'write',
        'capabilities' => 'moodle/question:add',
    ],
];
