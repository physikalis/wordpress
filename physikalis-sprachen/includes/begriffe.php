<?php
/**
 * Übersetzte Namen, Beschreibungen und Adressteile der Reihen, Stufen und Themengebiete.
 *
 * Schlüssel ist immer der deutsche Slug. Die Terme selbst bleiben deutsch; auf englischen und
 * spanischen Seiten setzt ein Filter auf get_<Taxonomie> (unten) Name und Beschreibung aus dieser Liste ein.
 * Form je Sprache: Name, Beschreibung und bei Reihen der Adressteil (/en/unit/<slug>/, /es/unidad/<slug>/).
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

/**
 * @return array<string,array<string,array<string,string[]>>> Taxonomie => Slug => Sprache => Angaben.
 */
function physikalis_begriffe() {
	static $liste = null;
	if ( null !== $liste ) {
		return $liste;
	}
	$liste = array(
		'stufe'  => array(
			'7-8'   => array(
				'en' => array( '7/8', 'Grades 7 and 8' ),
				'es' => array( '7/8', 'Grados 7 y 8' ),
			),
			'9-10'  => array(
				'en' => array( '9/10', 'Grades 9 and 10' ),
				'es' => array( '9/10', 'Grados 9 y 10' ),
			),
			'11-12' => array(
				'en' => array( '11/12', 'Grades 11 and 12' ),
				'es' => array( '11/12', 'Grados 11 y 12' ),
			),
		),
		'gebiet' => array(
			'physik-und-methoden'          => array(
				'en' => array( 'Physics and Methods', 'What is physics? Measuring, graphs, lab reports, and error analysis.' ),
				'es' => array( 'Física y métodos', '¿Qué es la física? Medir, gráficos, informes de laboratorio y análisis de errores.' ),
			),
			'optik'                        => array(
				'en' => array( 'Optics', 'Light and shadow, reflection, refraction, lenses, and optical instruments.' ),
				'es' => array( 'Óptica', 'Luz y sombra, reflexión, refracción, lentes e instrumentos ópticos.' ),
			),
			'mechanik'                     => array(
				'en' => array( 'Mechanics', 'Motion, forces, and their effects.' ),
				'es' => array( 'Mecánica', 'Movimientos, fuerzas y sus efectos.' ),
			),
			'energie-und-waerme'           => array(
				'en' => array( 'Energy and Heat', 'Forms of energy, conservation of energy, energy transfer, and thermal physics.' ),
				'es' => array( 'Energía y calor', 'Formas de energía, conservación y transferencia de la energía y termología.' ),
			),
			'e-lehre'                      => array(
				'en' => array( 'Electricity and Magnetism', 'Electric circuits, magnetism, electromagnetism, and electric fields.' ),
				'es' => array( 'Electricidad y magnetismo', 'Circuitos eléctricos, magnetismo, electromagnetismo y campos eléctricos.' ),
			),
			'schwingungen-und-wellen'      => array(
				'en' => array( 'Oscillations and Waves', 'Acoustics, mechanical and electromagnetic oscillations and waves.' ),
				'es' => array( 'Oscilaciones y ondas', 'Acústica, oscilaciones y ondas mecánicas y electromagnéticas.' ),
			),
			'atom-kern-und-quantenphysik'  => array(
				'en' => array( 'Atomic, Nuclear, and Quantum Physics', 'Structure of matter, radioactivity, atomic models, and quantum objects.' ),
				'es' => array( 'Física atómica, nuclear y cuántica', 'Estructura de la materia, radiactividad, modelos atómicos y objetos cuánticos.' ),
			),
		),
		'reihe'  => array(
			'physik-entdecken'                  => array(
				'en' => array( 'Discovering Physics', 'What physics is, its branches, seven short experiments to try out, and how physicists work: observing, describing, hypothesizing, experimenting, and explaining.', 'discovering-physics' ),
				'es' => array( 'Descubrir la física', 'Qué es la física, sus ramas, siete experimentos cortos para probar y los métodos de trabajo de la física: observar, describir, formular hipótesis, experimentar y explicar.', 'descubrir-la-fisica' ),
			),
			'magnetismus'                       => array(
				'en' => array( 'Magnetism', 'Properties of magnets, ferromagnetic materials and the elementary magnet model, the magnetic field, and Earth’s magnetic field.', 'magnetism' ),
				'es' => array( 'Magnetismo', 'Propiedades de los imanes, materiales ferromagnéticos y modelo de los imanes elementales, el campo magnético y el campo magnético de la Tierra.', 'magnetismo' ),
			),
			'licht-schatten-spiegel'            => array(
				'en' => array( 'Light, Shadows, and Mirrors', 'Light sources and vision, the propagation of light, reflection, absorption and colors, shadows, phases of the Moon and eclipses, the law of reflection, and mirror images.', 'light-shadows-mirrors' ),
				'es' => array( 'Luz, sombras y espejos', 'Fuentes de luz y visión, la propagación de la luz, reflexión, absorción y colores, sombras, fases de la Luna y eclipses, así como la ley de la reflexión y las imágenes en el espejo.', 'luz-sombras-espejos' ),
			),
			'bewegungen'                        => array(
				'en' => array( 'Motion', 'Rest and motion, types of motion, speed, the distance–time graph, and average speed.', 'motion' ),
				'es' => array( 'Movimientos', 'Reposo y movimiento, tipos de movimiento, la velocidad, el gráfico distancia-tiempo y la velocidad media.', 'movimientos' ),
			),
			'elektrischer-stromkreis'           => array(
				'en' => array( 'The Electric Circuit', 'How a circuit is built, how to draw circuit diagrams, which materials conduct electric current, and how to connect lamps and switches in series or in parallel.', 'electric-circuit' ),
				'es' => array( 'El circuito eléctrico', 'Cómo se construye un circuito, cómo dibujar esquemas eléctricos, qué materiales conducen la corriente eléctrica y cómo conectar lámparas e interruptores en serie o en paralelo.', 'circuito-electrico' ),
			),
			'stromstaerke-spannung-widerstand'  => array(
				'en' => array( 'Current, Voltage, and Resistance', 'Measuring current and voltage, Ohm’s law, the resistance of a wire, series and parallel circuits.', 'current-voltage-resistance' ),
				'es' => array( 'Corriente, tensión y resistencia', 'Medir la intensidad de corriente y la tensión, ley de Ohm, ley de la resistencia de un conductor, circuitos en serie y en paralelo.', 'corriente-tension-resistencia' ),
			),
			'brechung-linsen-farben'            => array(
				'en' => array( 'Refraction, Lenses, and Colors', 'Refraction of light, image formation with converging and diverging lenses and in the eye, dispersion of light, scattering, rainbows, and the colors of illuminated objects.', 'refraction-lenses-colors' ),
				'es' => array( 'Refracción, lentes y colores', 'Refracción de la luz, formación de imágenes con lentes convergentes y divergentes y en el ojo, descomposición de la luz, dispersión, arcoíris y colores de los cuerpos iluminados.', 'refraccion-lentes-colores' ),
			),
			'kraefte'                           => array(
				'en' => array( 'Forces and Their Effects', 'Effects, measurement, and representation of forces, weight and Hooke’s law, combining and resolving forces, and simple machines.', 'forces' ),
				'es' => array( 'Las fuerzas y sus efectos', 'Efectos, medición y representación de las fuerzas, peso y ley de Hooke, composición y descomposición de fuerzas y máquinas simples.', 'fuerzas' ),
			),
			'energie-arbeit-leistung'           => array(
				'en' => array( 'Energy, Work, and Power', 'Mechanical work, forms of energy, potential, kinetic, and elastic potential energy, power, conservation of energy, and efficiency.', 'energy-work-power' ),
				'es' => array( 'Energía, trabajo y potencia', 'Trabajo mecánico, formas de energía, energía potencial, cinética y elástica, potencia, conservación de la energía y eficiencia.', 'energia-trabajo-potencia' ),
			),
			'elektromagnetismus'                => array(
				'en' => array( 'Electromagnetism', 'How electromagnets drive the electric bell and the electric motor, and how electromagnetic induction produces voltages in generators, transformers, and microphones.', 'electromagnetism' ),
				'es' => array( 'Electromagnetismo', 'Cómo los electroimanes hacen funcionar el timbre y el motor eléctrico y cómo la inducción electromagnética genera tensiones en el generador, el transformador y el micrófono.', 'electromagnetismo' ),
			),
			'kernphysik'                        => array(
				'en' => array( 'Nuclear Physics', 'Atomic models, the structure of the nucleus, types of nuclear radiation, decay chains, activity, and the biological effects of nuclear radiation.', 'nuclear-physics' ),
				'es' => array( 'Física nuclear', 'Modelos atómicos, estructura del núcleo, tipos de radiación nuclear, series radiactivas, actividad y efectos biológicos de la radiación nuclear.', 'fisica-nuclear' ),
			),
			'beschleunigte-bewegung'            => array(
				'en' => array( 'Accelerated Motion', 'Uniformly accelerated motion: acceleration, t-s and t-v graphs, distance as the area under the graph, and the equations of motion.', 'accelerated-motion' ),
				'es' => array( 'Movimiento acelerado', 'El movimiento uniformemente acelerado: aceleración, gráficos t-s y t-v, la distancia como área bajo la gráfica y las leyes del movimiento.', 'movimiento-acelerado' ),
			),
			'gravitation'                       => array(
				'en' => array( 'Gravitation', 'Applications of the law of universal gravitation: masses of Earth, the Sun, and the Moon, as well as potential energy and work on a roller coaster ride and during the fall of a meteorite.', 'gravitation' ),
				'es' => array( 'Gravitación', 'Aplicaciones de la ley de gravitación universal: masas de la Tierra, el Sol y la Luna, así como energía potencial y trabajo en la montaña rusa y en la caída de un meteorito.', 'gravitacion' ),
			),
			'elektrisches-feld'                 => array(
				'en' => array( 'Electric Field', 'Forces in the electric field, Millikan’s experiment, the discharge curve of a capacitor, and thermionic emission.', 'electric-field' ),
				'es' => array( 'Campo eléctrico', 'Fuerzas en el campo eléctrico, experimento de Millikan, curva de descarga del condensador y emisión termoiónica.', 'campo-electrico' ),
			),
			'induktion'                         => array(
				'en' => array( 'Induction', 'Student experiment on the unloaded transformer.', 'induction' ),
				'es' => array( 'Inducción', 'Experimento para alumnos sobre el transformador en vacío.', 'induccion' ),
			),
			'schwingungen'                      => array(
				'en' => array( 'Oscillations and Waves', 'Harmonic oscillations of the spring–mass oscillator, the simple pendulum, and the LC circuit, energy and damping of oscillations, and the equation of a wave.', 'oscillations-and-waves' ),
				'es' => array( 'Oscilaciones y ondas', 'Oscilaciones armónicas del oscilador masa-resorte, del péndulo simple y del circuito LC, energía y amortiguamiento de las oscilaciones, ecuación de la onda.', 'oscilaciones-y-ondas' ),
			),
			'quantenphysik-und-radioaktivitaet' => array(
				'en' => array( 'Quantum Physics and Radioactivity', 'Hallwachs’s experiment on the photoelectric effect, and half-life as a model experiment with beer foam.', 'quantum-physics-and-radioactivity' ),
				'es' => array( 'Física cuántica y radiactividad', 'Experimento de Hallwachs sobre el efecto fotoeléctrico y período de semidesintegración como experimento modelo con espuma de cerveza.', 'fisica-cuantica-y-radiactividad' ),
			),
		),
	);
	return $liste;
}

/**
 * Angabe zu einem Term in einer Sprache.
 *
 * @param string $taxonomie Taxonomie.
 * @param string $slug      Deutscher Slug.
 * @param string $kuerzel   Sprachkürzel.
 * @param int    $feld      0 = Name, 1 = Beschreibung, 2 = Adressteil.
 * @return string Leer, wenn es keine Übersetzung gibt.
 */
function physikalis_begriff( $taxonomie, $slug, $kuerzel, $feld = 0 ) {
	return (string) ( physikalis_begriffe()[ $taxonomie ][ $slug ][ $kuerzel ][ $feld ] ?? '' );
}

/**
 * Hat die Reihe in dieser Sprache schon veröffentlichte Lernseiten?
 */
function physikalis_reihe_hat_sprache( $term_id, $kuerzel ) {
	return 'de' === $kuerzel || (bool) physikalis_bausteine( $term_id, $kuerzel );
}

/**
 * Adresse einer Reihe in einer Sprache.
 *
 * @param WP_Term $term    Reihe.
 * @param string  $kuerzel Sprachkürzel.
 * @return string
 */
function physikalis_reihe_adresse( $term, $kuerzel ) {
	$sprache = physikalis_sprachen()[ $kuerzel ];
	if ( ! $sprache['praefix'] ) {
		return home_url( user_trailingslashit( 'reihe/' . $term->slug ) );
	}
	$slug = physikalis_begriff( 'reihe', $term->slug, $kuerzel, 2 ) ?: $term->slug;
	return home_url( user_trailingslashit( $sprache['praefix'] . '/' . $sprache['reihe'] . '/' . $slug ) );
}

/**
 * Term mit übersetztem Namen und übersetzter Beschreibung (Kopie, der gespeicherte Term bleibt deutsch).
 */
function physikalis_term_uebersetzt( $term, $kuerzel ) {
	if ( ! ( $term instanceof WP_Term ) || 'de' === $kuerzel ) {
		return $term;
	}
	$name = physikalis_begriff( $term->taxonomy, $term->slug, $kuerzel, 0 );
	if ( '' === $name ) {
		return $term;
	}
	$neu              = clone $term;
	$neu->name        = $name;
	$neu->description = physikalis_begriff( $term->taxonomy, $term->slug, $kuerzel, 1 );
	return $neu;
}

/**
 * Nur auf der angezeigten Seite übersetzen, nie in Verwaltung, REST, Cron oder beim Speichern.
 */
function physikalis_begriffe_aktiv() {
	return ! is_admin() && ! wp_doing_cron() && ! ( defined( 'REST_REQUEST' ) && REST_REQUEST ) && 'GET' === ( $_SERVER['REQUEST_METHOD'] ?? 'GET' ) && 'de' !== physikalis_aktuelle_sprache(); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
}

foreach ( array( 'reihe', 'stufe', 'gebiet' ) as $physikalis_tax ) {
	add_filter(
		'get_' . $physikalis_tax,
		static function ( $term ) {
			return physikalis_begriffe_aktiv() ? physikalis_term_uebersetzt( $term, physikalis_aktuelle_sprache() ) : $term;
		}
	);
}
unset( $physikalis_tax );

add_filter(
	'term_link',
	static function ( $link, $term, $taxonomie ) {
		return 'reihe' === $taxonomie && physikalis_begriffe_aktiv() ? physikalis_reihe_adresse( $term, physikalis_aktuelle_sprache() ) : $link;
	},
	10,
	3
);
