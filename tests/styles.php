<?php
/**
 * A check without a browser, for WP-CLI on a site whose active theme is Windrose Prow for Metis. It saves nothing:
 * each style takes the place of the site's saved style in memory only.
 *
 *     wp eval-file wp-content/themes/windrose-prow-metis/tests/styles.php [print] [--url=<site>]
 *
 * For Metis's default style, each style of this theme and a style without twin colors (Metis's own Aeaea):
 * - every color, gradient, font size and font family that Metis's theme.json, style.css, templates, parts and
 *   patterns name is defined;
 * - the fourteen colors are the style's own;
 * - Metis's Dark Mode switch prints the style's other scheme under the same fourteen names (Metis's Cimmeria
 *   without twins), and paints its artwork in the other scheme's text color;
 * - a dark style says "light" to the browser and names the switch "Light mode";
 * - a twin that is not a color never reaches the page.
 * With "print", it also lists the fourteen colors of each style in both schemes.
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit;
}
if ( 'windrose-prow-metis' !== get_stylesheet() || 'metis' !== get_template() ) {
	WP_CLI::error( 'The active theme of this site is not Windrose Prow for Metis.' );
}

$print  = in_array( 'print', $args ?? array(), true );
$child  = get_stylesheet_directory();
$parent = get_template_directory();
$names  = array( 'base', 'contrast', 'accent-3', 'accent-4', 'accent-5', 'accent-6', 'base-3', 'base-2', 'accent-1', 'accent-2', 'accent-7', 'accent-8', 'accent-9', 'accent-10' );
$read   = static function ( string $file ): array {
	$data = wp_json_file_decode( $file, array( 'associative' => true ) );
	return is_array( $data ) ? $data : array();
};
$colors = static function ( array $style ): array {
	return array_column( $style['settings']['color']['palette'] ?? array(), 'color', 'slug' );
};

// What Metis names: presets as CSS variables and "var:preset" values anywhere, and as attributes of its blocks.
$used   = array();
$note   = static function ( string $type, string $slug, string $file ) use ( &$used ): void {
	$used[ "$type--$slug" ][ basename( $file ) ] = true;
};
$attrs  = array(
	'backgroundColor'     => 'color',
	'textColor'           => 'color',
	'borderColor'         => 'color',
	'overlayColor'        => 'color',
	'iconColor'           => 'color',
	'iconBackgroundColor' => 'color',
	'gradient'            => 'gradient',
	'fontSize'            => 'font-size',
	'fontFamily'          => 'font-family',
);
$walk   = static function ( array $blocks, string $file ) use ( &$walk, $attrs, $note ): void {
	foreach ( $blocks as $block ) {
		foreach ( $attrs as $attr => $type ) {
			if ( is_string( $block['attrs'][ $attr ] ?? null ) ) {
				$note( $type, $block['attrs'][ $attr ], $file );
			}
		}
		$walk( $block['innerBlocks'] ?? array(), $file );
	}
};
$markup = array_merge( glob( "$parent/templates/*.html" ), glob( "$parent/parts/*.html" ), glob( "$parent/patterns/*.php" ) );
$others = array_merge( array( "$parent/theme.json", "$parent/style.css" ), glob( "$parent/assets/css/*.css" ), glob( "$parent/styles/blocks/*.json" ) );
foreach ( array_merge( $markup, $others ) as $file ) {
	$text = (string) file_get_contents( $file );
	if ( preg_match_all( '/(?:--wp--preset--|var:preset\|)(color|gradient|font-size|font-family)(?:--|\|)([a-z0-9-]+)/', $text, $found, PREG_SET_ORDER ) ) {
		foreach ( $found as $match ) {
			$note( $match[1], $match[2], $file );
		}
	}
	if ( in_array( $file, $markup, true ) ) {
		// A pattern is PHP that prints texts and addresses inside the block markup: without them the markup still parses.
		$walk( parse_blocks( (string) preg_replace( '/<\?php.*?\?>/s', '', $text ) ), $file );
	}
}

// The styles: Metis's default (nothing saved), this theme's, and one without twin colors. Each as the Site Editor
// saves it when it is chosen: the palette under "theme", as WP_Theme_JSON_Resolver::get_style_variations() gives it.
$saved  = static function ( array $style ): array {
	return ( new WP_Theme_JSON( $style ) )->get_raw_data();
};
$styles = array( 'Metis default' => array( array(), $read( "$child/theme.json" ) ) );
foreach ( glob( "$child/styles/*.json" ) as $file ) {
	$style                     = $read( $file );
	$styles[ $style['title'] ] = array( $saved( $style ), $style );
}
$plain                   = $read( "$parent/styles/aeaea.json" );
$styles['without twins'] = array( $saved( $plain ), $plain );
$cimmeria                = $colors( $read( "$parent/styles/cimmeria.json" ) );
$current                 = array();
add_filter(
	'wp_theme_json_data_user',
	static function () use ( &$current ) {
		return new WP_Theme_JSON_Data(
			array(
				'version'  => 3,
				'settings' => $current['settings'] ?? array(),
				'styles'   => $current['styles'] ?? array(),
			),
			'custom'
		);
	},
	PHP_INT_MAX
);

$problems = array();
$switch   = '<!-- wp:group {"className":"metis-mode-toggle"} --><div class="wp-block-group metis-mode-toggle"></div><!-- /wp:group -->';
foreach ( $styles as $title => $pair ) {
	list( $current, $expected ) = $pair;
	wp_clean_theme_json_cache();
	$fail = static function ( string $message ) use ( &$problems, $title ): void {
		$problems[] = "$title: $message";
	};

	// Everything Metis names is defined.
	$css     = wp_get_global_stylesheet( array( 'variables' ) );
	$defined = array();
	if ( preg_match_all( '/--wp--preset--(color|gradient|font-size|font-family)--([a-z0-9-]+)\s*:\s*([^;}]+)/', $css, $found, PREG_SET_ORDER ) ) {
		foreach ( $found as $match ) {
			$defined[ "$match[1]--$match[2]" ] = trim( $match[3] );
		}
	}
	foreach ( array_diff_key( $used, $defined ) as $name => $files ) {
		$fail( "--wp--preset--$name is not defined; Metis names it in " . implode( ', ', array_keys( $files ) ) );
	}

	// The fourteen colors are the style's own.
	$own   = $colors( $expected );
	$twins = array();
	$other = '';
	foreach ( $names as $slug ) {
		if ( ( $defined[ "color--$slug" ] ?? '' ) !== ( $own[ $slug ] ?? null ) ) {
			$fail( "$slug is " . ( $defined[ "color--$slug" ] ?? 'not defined' ) . ', expected ' . ( $own[ $slug ] ?? 'a color in the style file' ) );
		}
		foreach ( array( 'dark', 'light' ) as $scheme ) {
			if ( isset( $own[ "windrose-livery-$scheme-$slug" ] ) ) {
				$twins[ $slug ] = $own[ "windrose-livery-$scheme-$slug" ];
				$other          = $scheme;
			}
		}
	}
	if ( 'without twins' === $title ) {
		$twins = $cimmeria;
	} elseif ( count( $twins ) !== count( $names ) ) {
		$fail( count( $twins ) . ' twin colors in the style file, expected ' . count( $names ) );
	}

	// The switch: Metis prints the other scheme under the same names.
	$scheme = windrose_prow_metis_other_scheme()['scheme'];
	if ( $scheme !== $other ) {
		$fail( "the other scheme is \"$scheme\", expected \"$other\"" );
	}
	ob_start();
	metis_mode_toggle_head();
	metis_mode_toggle_svg();
	$head = (string) ob_get_clean();
	foreach ( $names as $slug ) {
		if ( ! str_contains( $head, "--wp--preset--color--$slug:" . esc_attr( $twins[ $slug ] ?? '?' ) . ';' ) ) {
			$fail( "the switch does not set $slug to " . ( $twins[ $slug ] ?? '?' ) );
		}
	}
	if ( substr_count( $head, '--wp--preset--color--' ) !== count( $names ) ) {
		$fail( 'the switch sets ' . substr_count( $head, '--wp--preset--color--' ) . ' colors, expected ' . count( $names ) );
	}
	$ink = sscanf( substr( $twins['contrast'] ?? '', 0, 7 ), '#%02x%02x%02x' );
	$ink = is_array( $ink ) ? implode( ' ', array_map( static fn( $channel ) => '0 0 0 0 ' . round( (int) $channel / 255, 3 ), $ink ) ) : '?';
	if ( ! str_contains( $head, "values=\"$ink 0 0 0 1 0\"" ) ) {
		$fail( "the artwork is not painted in the other scheme's text color ($ink)" );
	}

	// A dark style: "light" for the browser, "Light mode" for the button.
	wp_deregister_style( 'windrose-prow-metis' );
	windrose_prow_metis_light_scheme();
	$after = implode( '', (array) wp_styles()->get_data( 'windrose-prow-metis', 'after' ) );
	if ( ( 'light' === $other ) !== str_contains( $after, 'html[data-metis-mode="dark"]:root{color-scheme:light}' ) ) {
		$fail( 'light' === $other ? 'color-scheme:light is missing' : 'color-scheme:light is printed for a light style' );
	}
	$tags = new WP_HTML_Tag_Processor( render_block( parse_blocks( $switch )[0] ) );
	$tags->next_tag();
	$name = 'light' === $other ? __( 'Light mode', 'windrose-prow-metis' ) : __( 'Dark mode', 'metis' );
	if ( $name !== $tags->get_attribute( 'aria-label' ) || 'button' !== $tags->get_attribute( 'role' ) ) {
		$fail( 'the switch is named "' . $tags->get_attribute( 'aria-label' ) . "\", expected \"$name\"" );
	}

	WP_CLI::log( sprintf( '%s: %d presets defined, own scheme and other scheme (%s) under %d names', $title, count( $defined ), '' === $other ? 'Cimmeria' : $other, count( $names ) ) );
	if ( $print ) {
		foreach ( $names as $slug ) {
			WP_CLI::log( sprintf( '  %-10s %-10s %s', $slug, $defined[ "color--$slug" ] ?? '-', $twins[ $slug ] ?? '-' ) );
		}
	}
}
wp_deregister_style( 'windrose-prow-metis' );

// A twin that is not a color (here one that would end the rule and start another) never reaches the page: Metis
// prints the twins in a style element. The twin next to it, a color, is still used.
$current = $saved(
	array(
		'version'  => 3,
		'settings' => array(
			'color' => array(
				'palette' => array(
					array(
						'slug'  => 'base',
						'name'  => 'Base',
						'color' => '#ffffff',
					),
					array(
						'slug'  => 'contrast',
						'name'  => 'Contrast',
						'color' => '#000000',
					),
					array(
						'slug'  => 'windrose-livery-dark-base',
						'name'  => 'Dark: Base',
						'color' => '#000;}html{display:none',
					),
					array(
						'slug'  => 'windrose-livery-dark-contrast',
						'name'  => 'Dark: Contrast',
						'color' => '#eeeeee',
					),
				),
			),
		),
	)
);
wp_clean_theme_json_cache();
ob_start();
metis_mode_toggle_head();
$head = (string) ob_get_clean();
if ( ! str_contains( wp_get_global_stylesheet( array( 'variables' ) ), '--wp--preset--color--windrose-livery-dark-base' ) ) {
	$problems[] = 'a twin that is not a color: the test style is not in effect';
}
if ( str_contains( $head, 'display:none' ) || str_contains( $head, '--wp--preset--color--base:' ) ) {
	$problems[] = 'a twin that is not a color reaches the page: ' . trim( strtok( $head, "\n" ) );
}
if ( ! str_contains( $head, '--wp--preset--color--contrast:#eeeeee;' ) ) {
	$problems[] = 'a twin that is not a color: the twin next to it, a color, is no longer used';
}
WP_CLI::log( 'a twin that is not a color: left out, the others kept' );

$current = array();
wp_clean_theme_json_cache();

$count = array();
foreach ( array_keys( $used ) as $name ) {
	$type           = (string) preg_replace( '/--[a-z0-9-]+$/', '', $name );
	$count[ $type ] = ( $count[ $type ] ?? 0 ) + 1;
}
WP_CLI::log( 'Metis names ' . implode( ', ', array_map( static fn( $type ) => "$count[$type] $type presets", array_keys( $count ) ) ) . '.' );
if ( $problems ) {
	WP_CLI::error( count( $problems ) . " problems:\n- " . implode( "\n- ", $problems ) );
}
WP_CLI::success( count( $styles ) . ' styles: every name resolves in both schemes.' );
