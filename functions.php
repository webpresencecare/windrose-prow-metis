<?php
/**
 * Windrose Prow for Metis: Metis's Dark Mode switch shows the other scheme of the site's own style (dark for a
 * light style, light for a dark one) and not the colors of Metis's Cimmeria style.
 *
 * The other scheme is kept in the style's palette as twin colors, in Windrose Livery's format: for each color
 * (base, contrast...), a twin windrose-livery-dark-<slug>, or windrose-livery-light-<slug> in a dark style.
 *
 * @package Windrose\ProwMetis
 */

declare( strict_types=1 );

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const WINDROSE_PROW_METIS_VERSION = '0.2.2';

/**
 * The other scheme of the site's style: "dark" or "light" and, for each color of the palette that has a twin, the
 * twin's color under the color's own name. Without twins (a style from elsewhere), an empty scheme.
 *
 * @return array{scheme: string, palette: list<array{slug: string, color: string}>}
 */
function windrose_prow_metis_other_scheme(): array {
	// The colors in effect: the theme's or the saved style's, then the site's own.
	$colors = array();
	foreach ( array( 'theme', 'custom' ) as $origin ) {
		$entries = wp_get_global_settings( array( 'color', 'palette', $origin ) );
		foreach ( is_array( $entries ) ? $entries : array() as $entry ) {
			if ( is_array( $entry ) && isset( $entry['slug'], $entry['color'] ) && is_string( $entry['slug'] ) && is_string( $entry['color'] ) ) {
				$colors[ $entry['slug'] ] = $entry['color'];
			}
		}
	}
	$other = array(
		'scheme'  => '',
		'palette' => array(),
	);
	foreach ( array( 'dark', 'light' ) as $scheme ) {
		$palette = array();
		foreach ( array_keys( $colors ) as $slug ) {
			$twin = $colors[ "windrose-livery-$scheme-$slug" ] ?? '';
			// Metis prints the value in a style element: only what a color is written with, nothing that ends a declaration.
			if ( 1 === preg_match( '/^[a-z0-9#(),.%\/ +-]+$/i', $twin ) ) {
				$palette[] = array(
					'slug'  => (string) $slug,
					'color' => $twin,
				);
			}
		}
		if ( count( $palette ) > count( $other['palette'] ) ) {
			$other = array(
				'scheme'  => $scheme,
				'palette' => $palette,
			);
		}
	}
	return $other;
}

/**
 * Replaces Metis's function of this name (this file loads first and Metis checks function_exists): the colors of
 * Metis's Dark Mode switch. Metis writes each one over the color of the same name while the switch is on. The duotone
 * is the color Metis paints its dark logos and icons with meanwhile: the other scheme's text color.
 *
 * @return array<string, mixed> Color settings: palette and duotone.
 */
function metis_mode_toggle_colors() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Metis's own function name: this is how Metis lets a child replace it.
	$other = windrose_prow_metis_other_scheme();
	if ( '' === $other['scheme'] ) {
		// A style without twin colors: Metis's own Dark Mode, the colors of its Cimmeria style. Metis calls this twice
		// per page (head and body): the file is read once.
		static $cimmeria = null;
		if ( null === $cimmeria ) {
			$style    = wp_json_file_decode( get_parent_theme_file_path( 'styles/cimmeria.json' ), array( 'associative' => true ) );
			$color    = is_array( $style ) ? ( $style['settings']['color'] ?? array() ) : array();
			$cimmeria = is_array( $color ) ? $color : array();
		}
		return $cimmeria;
	}
	$ink = '';
	foreach ( $other['palette'] as $color ) {
		if ( 'contrast' === $color['slug'] ) {
			$ink = $color['color'];
		}
	}
	// Metis reads six hex digits.
	$ink = 1 === preg_match( '/^#[0-9a-f]{6}/i', $ink ) ? substr( $ink, 0, 7 ) : ( 'light' === $other['scheme'] ? '#000000' : '#ffffff' );
	return array(
		'palette' => $other['palette'],
		'duotone' => array(
			array(
				'slug'   => 'duotone-2',
				'colors' => array( '#000000', $ink ),
			),
		),
	);
}

/**
 * A dark style shows its light scheme while the switch is on: Metis says "dark" to the browser (form controls,
 * scrollbars), this says "light", in a selector that wins over Metis's.
 *
 * @return void
 */
function windrose_prow_metis_light_scheme(): void {
	if ( 'light' !== windrose_prow_metis_other_scheme()['scheme'] ) {
		return;
	}
	wp_register_style( 'windrose-prow-metis', false, array(), WINDROSE_PROW_METIS_VERSION );
	wp_enqueue_style( 'windrose-prow-metis' );
	wp_add_inline_style( 'windrose-prow-metis', 'html[data-metis-mode="dark"]:root{color-scheme:light}' );
}
add_action( 'wp_enqueue_scripts', 'windrose_prow_metis_light_scheme' );

/**
 * In a dark style the switch turns the light scheme on: Metis names the button "Dark mode", this names it
 * "Light mode". After Metis's own filter (priority 10), which adds the name.
 *
 * @param mixed $content The block's HTML.
 * @param mixed $block   The parsed block.
 * @return mixed
 */
function windrose_prow_metis_switch_name( $content, $block ) {
	$class = is_array( $block ) && is_array( $block['attrs'] ?? null ) ? ( $block['attrs']['className'] ?? '' ) : '';
	if ( ! is_string( $content ) || ! is_string( $class ) || false === strpos( $class, 'metis-mode-toggle' ) ) {
		return $content;
	}
	if ( 'light' !== windrose_prow_metis_other_scheme()['scheme'] ) {
		return $content;
	}
	$tags = new WP_HTML_Tag_Processor( $content );
	if ( $tags->next_tag() ) {
		$tags->set_attribute( 'aria-label', __( 'Light mode', 'windrose-prow-metis' ) );
	}
	return $tags->get_updated_html();
}
add_filter( 'render_block_core/group', 'windrose_prow_metis_switch_name', 11, 2 );
