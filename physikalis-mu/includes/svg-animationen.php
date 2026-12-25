<?php
/**
 * SVG-Animationen beim Hochladen erhalten, sicher.
 *
 * Das Plugin „SVG Support“ bereinigt hochgeladene SVGs mit enshrined/svg-sanitize. Dessen Liste lässt
 * <animate> und <set> sowie die Attribute from/to/calcMode/additive weg, weil sich damit z. B. ein
 * Link-Ziel zur Laufzeit in „javascript:…“ verwandeln ließe. Hier werden sie erlaubt, und jede
 * Animation wird danach einzeln geprüft: Nur Darstellungsattribute dürfen animiert werden, Werte mit
 * Skript- oder Fremdadressen führen zur Ablehnung der Datei.
 *
 * Außerdem: Redakteure (Benutzer „redaktion-ki“) dürfen SVGs hochladen, und ALLE SVG-Uploads werden
 * bereinigt (vorher war die Rolle „editor“ von der Bereinigung ausgenommen).
 *
 * @package physikalis-mu
 * @license GPL-3.0-or-later
 */

defined( 'ABSPATH' ) || exit;

/** Zusätzlich erlaubte Elemente (Kleinschreibung, wie die Bibliothek vergleicht). */
function physikalis_mu_svg_tags() {
	return array( 'animate', 'set', 'animatetransform', 'animatemotion', 'mpath' );
}

/** Zusätzlich erlaubte Attribute. */
function physikalis_mu_svg_attribute() {
	return array( 'from', 'to', 'by', 'calcmode', 'additive', 'accumulate', 'values', 'keytimes', 'keysplines', 'keypoints', 'dur', 'begin', 'end', 'repeatcount', 'repeatdur', 'restart', 'attributename', 'attributetype', 'rotate', 'path', 'min', 'max' );
}

/**
 * Attribute, die animiert werden dürfen (reine Darstellung, keine Verweise, keine Ereignisse).
 * Vergleich ohne Groß-/Kleinschreibung.
 */
function physikalis_mu_svg_animierbar() {
	return array(
		'transform', 'gradienttransform', 'patterntransform',
		'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy', 'width', 'height',
		'd', 'points', 'pathlength', 'offset', 'viewbox',
		'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray',
		'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
		'opacity', 'visibility', 'display', 'color', 'stop-color', 'stop-opacity',
		'font-size', 'letter-spacing', 'word-spacing', 'text-anchor', 'dx', 'dy', 'rotate', 'startoffset',
		'stddeviation', 'flood-color', 'flood-opacity', 'lighting-color', 'clip-rule',
	);
}

add_filter(
	'svg_allowed_tags',
	function ( $tags ) {
		return is_array( $tags ) ? array_values( array_unique( array_merge( $tags, physikalis_mu_svg_tags() ) ) ) : $tags;
	}
);

add_filter(
	'svg_allowed_attributes',
	function ( $attribute ) {
		return is_array( $attribute ) ? array_values( array_unique( array_merge( $attribute, physikalis_mu_svg_attribute() ) ) ) : $attribute;
	}
);

/**
 * Einstellungen von „SVG Support“: Redakteure dürfen hochladen, niemand ist von der Bereinigung ausgenommen.
 * Greift, bevor SVG Support seine Einstellungen liest (MU-Plugins laden zuerst).
 */
add_filter(
	'option_bodhi_svgs_settings',
	function ( $o ) {
		$o                             = is_array( $o ) ? $o : array();
		$o['restrict']                 = array_values( array_unique( array_merge( (array) ( $o['restrict'] ?? array() ), array( 'administrator', 'editor' ) ) ) );
		$o['sanitize_on_upload_roles'] = array();
		return $o;
	}
);

/**
 * Prüft die Animationen einer (bereits bereinigten) SVG. Gibt eine Fehlermeldung zurück oder ''.
 *
 * @param string $svg SVG-Quelltext.
 * @return string
 */
function physikalis_mu_svg_animationen_pruefen( $svg ) {
	if ( ! preg_match( '/<\s*(animate|set|animatetransform|animatemotion)\b/i', $svg ) ) {
		return '';
	}
	$alt = libxml_use_internal_errors( true );
	$dom = new DOMDocument();
	$ok  = $dom->loadXML( $svg, LIBXML_NONET );
	libxml_clear_errors();
	libxml_use_internal_errors( $alt );
	if ( ! $ok ) {
		return 'SVG mit Animationen ist kein gültiges XML.';
	}
	$erlaubt = physikalis_mu_svg_animierbar();
	$xpath   = new DOMXPath( $dom );
	$knoten  = $xpath->query( '//*[local-name()="animate" or local-name()="set" or local-name()="animateTransform" or local-name()="animatetransform" or local-name()="animateMotion" or local-name()="animatemotion"]' );
	foreach ( $knoten as $k ) {
		$name = strtolower( $k->localName );
		if ( 'animatemotion' !== $name ) {
			$ziel = strtolower( trim( $k->getAttribute( 'attributeName' ) ) );
			if ( '' === $ziel ) {
				return 'Animation ohne zulässiges Zielattribut (attributeName fehlt oder wurde bei der Bereinigung entfernt).';
			}
			if ( ! in_array( $ziel, $erlaubt, true ) ) {
				return sprintf( 'Animation von „%s“ ist nicht erlaubt.', $ziel );
			}
			if ( 'animatetransform' === $name && ! in_array( $ziel, array( 'transform', 'gradienttransform', 'patterntransform' ), true ) ) {
				return 'animateTransform darf nur Transformationen animieren.';
			}
		}
		foreach ( array( 'values', 'from', 'to', 'by', 'path' ) as $a ) {
			$w = preg_replace( '/\s+/', '', strtolower( html_entity_decode( $k->getAttribute( $a ), ENT_QUOTES | ENT_HTML5 ) ) );
			if ( '' !== $w && preg_match( '/(javascript|vbscript|data):|url\(|expression\(|<|&#/', $w ) ) {
				return sprintf( 'Unzulässiger Wert in einer Animation (%s).', $a );
			}
		}
		foreach ( array( 'href', 'xlink:href' ) as $a ) {
			$h = trim( $k->getAttribute( $a ) );
			if ( '' !== $h && '#' !== $h[0] ) {
				return 'Animationen dürfen nur auf Elemente derselben Datei verweisen.';
			}
		}
	}
	return '';
}

/** Nach der Bereinigung durch SVG Support: Animationen prüfen, unsichere Dateien ablehnen. */
add_filter(
	'bodhi_svgs_upload_sanitized',
	function ( $file ) {
		if ( ! is_array( $file ) || empty( $file['tmp_name'] ) || ! is_readable( $file['tmp_name'] ) ) {
			return $file;
		}
		$svg = file_get_contents( $file['tmp_name'] ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		if ( function_exists( 'gzdecode' ) && 0 === strncmp( (string) $svg, "\x1f\x8b", 2 ) ) {
			$svg = gzdecode( $svg );
		}
		$fehler = physikalis_mu_svg_animationen_pruefen( (string) $svg );
		if ( '' !== $fehler ) {
			$file['error'] = 'Physikalis: ' . $fehler;
		}
		return $file;
	}
);
