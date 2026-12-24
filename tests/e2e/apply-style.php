<?php
/**
 * Test helper (wp eval-file): saves a style on the site as the Site Editor does when a style is chosen.
 * Argument: a style's title; "none" for the default style; or "plain" for a style without twin colors, as a style
 * from elsewhere may be (Metis's own Aeaea).
 */
$want = $args[0] ?? '';
$data = array(
	'version'                     => 3,
	'isGlobalStylesUserThemeJSON' => true,
);
$found = 'none' === $want;
if ( 'plain' === $want ) {
	$style = wp_json_file_decode( get_parent_theme_file_path( 'styles/aeaea.json' ), array( 'associative' => true ) );
	$plain = ( new WP_Theme_JSON( is_array( $style ) ? $style : array() ) )->get_raw_data();
	$found = isset( $plain['settings']['color']['palette']['theme'] );
	$data += array(
		'settings' => $plain['settings'] ?? array(),
		'styles'   => $plain['styles'] ?? array(),
	);
}
foreach ( WP_Theme_JSON_Resolver::get_style_variations() as $variation ) {
	if ( $variation['title'] === $want ) {
		$found = true;
		$data += array(
			'settings' => $variation['settings'] ?? array(),
			'styles'   => $variation['styles'] ?? array(),
		);
	}
}
if ( $found ) {
	wp_update_post(
		array(
			'ID'           => WP_Theme_JSON_Resolver::get_user_global_styles_post_id(),
			'post_content' => wp_slash( wp_json_encode( $data ) ),
		)
	);
	wp_clean_theme_json_cache();
}
echo $found ? 'applied' : 'unknown style';
