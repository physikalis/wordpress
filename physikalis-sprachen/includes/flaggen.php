<?php
/**
 * Flaggen als kleines Inline-SVG (Feld 30 × 20), einzeln oder als diagonal geteilte Kombiflagge,
 * flach oder wehend. Selbst gezeichnet (Wappen vereinfacht); Emoji-Flaggen zeigt Windows nicht an.
 *
 * Regeln: Das Sternenfeld der USA und das Wappen Spaniens werden nie beschnitten (beide oben links); Peru ohne Wappen.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Laufende Nummer für eindeutige IDs (clipPath, defs) auf einer Seite.
 *
 * @return int
 */
function physikalis_flaggen_nummer() {
	static $n = 0;
	return ++$n;
}

/**
 * Wappen Spaniens, vereinfacht (Säulen des Herkules, Krone, geviertelter Schild mit Bourbonen-Oval).
 *
 * @param float $cx Mitte x.
 * @param float $cy Mitte y.
 * @param float $s  Maßstab (1 = 8 Einheiten hoch, also 2/5 der Flaggenhöhe).
 * @return string
 */
function physikalis_wappen_spanien( $cx, $cy, $s ) {
	$id   = 'ph-wsp-' . physikalis_flaggen_nummer();
	$gold = '#D9A400';
	$rot  = '#C8102E';
	$schild = 'M-1.8,-2.5H1.8V1.2Q1.8,2.6 0,2.6Q-1.8,2.6 -1.8,1.2Z';
	$saeule = static function ( $x ) use ( $gold ) {
		return '<rect x="' . ( $x - 0.6 ) . '" y="2.6" width="1.2" height=".5" fill="' . $gold . '"/>'
			. '<rect x="' . ( $x - 0.42 ) . '" y="-2.2" width=".84" height="4.8" fill="#EDEDED" stroke="#8C8C8C" stroke-width=".1"/>'
			. '<rect x="' . ( $x - 0.6 ) . '" y="-2.65" width="1.2" height=".45" fill="' . $gold . '"/>'
			. '<path d="M' . ( $x - 0.55 ) . ',-2.65l-.1,-.6l.35,.25l.3,-.45l.3,.45l.35,-.25l-.1,.6z" fill="' . $gold . '"/>';
	};
	return '<g transform="translate(' . $cx . ' ' . $cy . ') scale(' . $s . ')">'
		. $saeule( -3.05 ) . $saeule( 3.05 )
		. '<path d="M-3.95,.15h1.8v.7h-1.8zM2.15,.15h1.8v.7h-1.8z" fill="#AA151B"/>'
		. '<clipPath id="' . $id . '"><path d="' . $schild . '"/></clipPath>'
		. '<g clip-path="url(#' . $id . ')">'
		. '<rect x="-1.8" y="-2.5" width="1.8" height="2.5" fill="' . $rot . '"/>'
		. '<rect x="-1.25" y="-1.75" width=".7" height="1" fill="' . $gold . '"/>'
		. '<rect x="0" y="-2.5" width="1.8" height="2.5" fill="#fff"/>'
		. '<circle cx=".9" cy="-1.25" r=".45" fill="#7B2A8F"/>'
		. '<rect x="-1.8" y="0" width="1.8" height="2.6" fill="' . $gold . '"/>'
		. '<path d="M-1.55,0v2.6M-1.1,0v2.6M-.65,0v2.6M-.2,0v2.6" stroke="' . $rot . '" stroke-width=".22"/>'
		. '<rect x="0" y="0" width="1.8" height="2.6" fill="' . $rot . '"/>'
		. '<circle cx=".9" cy="1.15" r=".42" fill="none" stroke="' . $gold . '" stroke-width=".2"/>'
		. '<ellipse cx="0" cy="2.15" rx=".35" ry=".4" fill="#fff"/>'
		. '</g>'
		. '<path d="' . $schild . '" fill="none" stroke="#7A5C00" stroke-width=".14"/>'
		. '<ellipse cx="0" cy="-.05" rx=".55" ry=".5" fill="#1E4AA8" stroke="' . $rot . '" stroke-width=".16"/>'
		. '<path d="M-1.8,-2.55l-.1,-1l.8,.4l.5,-.85l.6,.6l.6,-.6l.5,.85l.8,-.4l-.1,1z" fill="' . $gold . '" stroke="#7A5C00" stroke-width=".1"/>'
		. '<rect x="-1.6" y="-3" width="3.2" height=".3" fill="' . $rot . '"/>'
		. '</g>';
}

/**
 * Zeichnung einer Flagge im Feld 0…30 × 0…20.
 *
 * @param string $land  Ländercode (de, us, uk, pe, es).
 * @param string $teil  "ganz", "oben-links" oder "unten-rechts" (Teil einer Kombiflagge; Spaniens Wappen rückt dann ins sichtbare Dreieck).
 * @return string SVG-Elemente.
 */
function physikalis_flagge_innen( $land, $teil = 'ganz' ) {
	switch ( $land ) {
		case 'de':
			return '<rect width="30" height="6.67" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#DD0000"/><rect y="13.33" width="30" height="6.67" fill="#FFCE00"/>';
		case 'es':
			/* Wappenachse eine halbe Flaggenhöhe vom Mast; in der Kombiflagge weiter oben links, damit es ganz bleibt. */
			$wappen = 'ganz' === $teil ? physikalis_wappen_spanien( 10, 10, 1 ) : physikalis_wappen_spanien( 5.6, 9.4, 0.82 );
			return '<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>' . $wappen;
		case 'pe':
			/* Peru ohne Wappen (Zivilflagge) */
			return '<rect width="30" height="20" fill="#D91023"/><rect x="10" width="10" height="20" fill="#fff"/>';
		case 'us':
			$h = 20 / 13;
			$s = '<rect width="30" height="20" fill="#B22234"/>';
			for ( $i = 1; $i < 13; $i += 2 ) {
				$s .= '<rect y="' . round( $i * $h, 3 ) . '" width="30" height="' . round( $h, 3 ) . '" fill="#fff"/>';
			}
			$kh = 7 * $h;
			$s .= '<rect width="12" height="' . round( $kh, 3 ) . '" fill="#3C3B6E"/><g fill="#fff">';
			for ( $r = 0; $r < 9; $r++ ) {
				$y = ( $r + 1 ) * $kh / 10;
				for ( $x = ( 0 === $r % 2 ? 1 : 2 ); $x < 12; $x += 2 ) {
					$s .= '<circle cx="' . $x . '" cy="' . round( $y, 3 ) . '" r=".42"/>';
				}
			}
			return $s . '</g>';
		case 'uk':
			$id = 'ph-uk-' . physikalis_flaggen_nummer();
			return '<svg width="30" height="20" viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice">'
				. '<clipPath id="' . $id . '"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath>'
				. '<rect width="60" height="30" fill="#012169"/>'
				. '<path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/>'
				. '<path d="M0,0L60,30M60,0L0,30" clip-path="url(#' . $id . ')" stroke="#C8102E" stroke-width="4"/>'
				. '<path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/>'
				. '<path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></svg>';
	}
	return '<rect width="30" height="20" fill="#ccc"/>';
}

/**
 * Flache Zeichnung einer Flagge oder diagonal geteilten Kombiflagge (Feld 30 × 20).
 * Teilung von unten links nach oben rechts; Land 1 oben links, Land 2 unten rechts.
 *
 * @param string[] $laender Ein oder zwei Ländercodes.
 * @return string
 */
function physikalis_flagge_zeichnung( $laender ) {
	$laender = array_values( (array) $laender );
	if ( count( $laender ) < 2 ) {
		return physikalis_flagge_innen( $laender[0] ?? '' );
	}
	list( $a, $b ) = $laender;
	$n = physikalis_flaggen_nummer();
	return '<clipPath id="ph-fl-a-' . $n . '"><polygon points="0,0 30,0 0,20"/></clipPath>'
		. '<clipPath id="ph-fl-b-' . $n . '"><polygon points="30,0 30,20 0,20"/></clipPath>'
		. '<g clip-path="url(#ph-fl-a-' . $n . ')">' . physikalis_flagge_innen( $a, 'oben-links' ) . '</g>'
		. '<g clip-path="url(#ph-fl-b-' . $n . ')">' . physikalis_flagge_innen( $b, 'unten-rechts' ) . '</g>'
		. '<path d="M30,0L0,20" stroke="#fff" stroke-width="1.2"/>';
}

/**
 * Fertiges SVG einer Flagge oder Kombiflagge.
 *
 * @param string[] $laender Ein oder zwei Ländercodes.
 * @param string   $stil    "flach", "leicht" (leicht wehend) oder "stark" (stark wehend).
 * @return string
 */
function physikalis_flagge( $laender, $stil = 'flach' ) {
	$zeichnung = physikalis_flagge_zeichnung( $laender );
	if ( ! in_array( $stil, array( 'leicht', 'stark', 'mast' ), true ) ) {
		return '<svg class="ph-flagge" viewBox="0 0 30 20" width="30" height="20" aria-hidden="true" focusable="false">' . $zeichnung . '</svg>';
	}
	/*
	 * Wehend: Die flache Flagge samt Licht-Verlauf wird mit einem SVG-Filter senkrecht verschoben (feDisplacementMap).
	 * Die Verschiebungskarte ist ein waagrechter Verlauf (Rot = Hub), als kleines Daten-SVG im Filter (feImage).
	 */
	$a     = array( 'leicht' => 0.75, 'stark' => 1.6, 'mast' => 1.2 )[ $stil ];
	$licht = array( 'leicht' => 0.22, 'stark' => 0.36, 'mast' => 0.3 )[ $stil ];
	$n     = physikalis_flaggen_nummer();
	$welle = static function ( $x ) use ( $a, $stil ) {
		$phase = 2 * M_PI * $x / 30 * 1.25 + 0.4;
		$hub   = 'mast' === $stil ? 0.05 + 0.95 * $x / 30 : 0.35 + 0.65 * $x / 30; /* am Mast bewegt sich das Tuch weniger */
		return array( $a * sin( $phase ) * $hub, cos( $phase ) * $hub );
	};
	$skala = 2.2 * $a;
	$karte = '';
	$hell  = '';
	for ( $x = 0; $x <= 30; $x += 0.5 ) {
		list( $dy, $c ) = $welle( $x );
		$rot            = (int) round( 255 * ( 0.5 - $dy / $skala ) ); /* Filter holt die Farbe von y + Skala·(R − ½): negativ = Tuch nach unten */
		$karte         .= "<stop offset='" . round( $x / 30, 4 ) . "' stop-color='rgb(" . max( 0, min( 255, $rot ) ) . ",0,128)'/>";
		if ( 0 == fmod( $x, 1 ) ) { // phpcs:ignore Universal.Operators.StrictComparisons
			$hell .= '<stop offset="' . round( $x / 30, 4 ) . '" stop-color="' . ( $c > 0 ? '#fff' : '#000' ) . '" stop-opacity="' . round( abs( $c ) * $licht, 3 ) . '"/>';
		}
	}
	/* Umriss der Welle als Beschnitt: glatte Kanten, keine Streupunkte des Filters */
	$oben  = array();
	$unten = array();
	for ( $x = 0; $x <= 30; $x += 0.75 ) {
		list( $dy ) = $welle( $x );
		$oben[]     = round( $x, 2 ) . ',' . round( $dy, 3 );
		array_unshift( $unten, round( $x, 2 ) . ',' . round( $dy + 20, 3 ) );
	}
	$umriss = 'M' . implode( 'L', $oben ) . 'L' . implode( 'L', $unten ) . 'Z';
	$bild = "<svg xmlns='http://www.w3.org/2000/svg' width='30' height='24.4' viewBox='0 0 30 24.4' preserveAspectRatio='none'><linearGradient id='g'>" . $karte . "</linearGradient><rect width='30' height='24.4' fill='url(#g)'/></svg>";
	$mast = 'mast' === $stil;
	return '<svg class="ph-flagge ph-flagge-weht' . ( $mast ? ' ph-flagge-mast' : '' ) . '" viewBox="' . ( $mast ? '-2.6 -3.4 32.6 26' : '0 -2.2 30 24.4' ) . '" width="30" height="24" aria-hidden="true" focusable="false">'
		. '<defs><filter id="ph-ff-' . $n . '" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="-2.2" width="30" height="24.4" color-interpolation-filters="sRGB">'
		. '<feImage href="data:image/svg+xml,' . rawurlencode( $bild ) . '" x="0" y="-2.2" width="30" height="24.4" preserveAspectRatio="none" result="karte"/>'
		. '<feDisplacementMap in="SourceGraphic" in2="karte" scale="' . round( $skala, 3 ) . '" xChannelSelector="B" yChannelSelector="R"/></filter>'
		. '<clipPath id="ph-fu-' . $n . '"><path d="' . $umriss . '"/></clipPath><linearGradient id="ph-fl-' . $n . '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="30" y2="0">' . $hell . '</linearGradient></defs>'
		. ( $mast ? '<linearGradient id="ph-fm-' . $n . '" x1="0" x2="1"><stop offset="0" stop-color="#9a9a9a"/><stop offset=".45" stop-color="#f2f2f2"/><stop offset="1" stop-color="#7d7d7d"/></linearGradient><rect x="-1.5" y="-2.4" width=".95" height="25.4" rx=".3" fill="url(#ph-fm-' . $n . ')"/><circle cx="-1.02" cy="-2.5" r=".85" fill="#E2B53A" stroke="#9C7A1C" stroke-width=".15"/>' : '' ) . '<g clip-path="url(#ph-fu-' . $n . ')"><g filter="url(#ph-ff-' . $n . ')">' . $zeichnung . '<rect width="30" height="20" fill="url(#ph-fl-' . $n . ')"/></g></g></svg>';
}