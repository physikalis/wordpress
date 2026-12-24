<?php
/* Abhängigkeiten des Ansichtsskripts (wird von WordPress für viewScript „file:“ gelesen). */
return array(
	'dependencies' => array( 'physikalis-sva-pfade', 'physikalis-sva-kodierer', 'physikalis-sva-kern', 'physikalis-sva-ausfuhr', 'physikalis-sva-lottie', 'physikalis-sva-texte' ),
	'version'      => defined( 'PHYSIKALIS_WERKZEUGE_VERSION' ) ? PHYSIKALIS_WERKZEUGE_VERSION : '0.1.0',
);
