<?php
/* Abhängigkeiten des Ansichtsskripts (wird von WordPress für viewScript „file:“ gelesen). */
return array(
	'dependencies' => array( 'physikalis-d3-geo-projection', 'physikalis-topojson-client', 'physikalis-erde-laender' ),
	'version'      => defined( 'PHYSIKALIS_WERKZEUGE_VERSION' ) ? PHYSIKALIS_WERKZEUGE_VERSION : '0.3.0',
);
