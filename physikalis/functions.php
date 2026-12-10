<?php
/**
 * Physikalis – Kind-Theme von Twenty Twenty-Five.
 *
 * @package physikalis
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'wp_enqueue_scripts',
	static function () {
		wp_enqueue_style( 'physikalis-theme', get_stylesheet_uri(), array(), wp_get_theme()->get( 'Version' ) );
	}
);

/* Keine Emojis von einem fremden Server (s.w.org) laden. */
remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
remove_action( 'wp_print_styles', 'print_emoji_styles' );
remove_action( 'admin_print_scripts', 'print_emoji_detection_script' );
remove_action( 'admin_print_styles', 'print_emoji_styles' );
