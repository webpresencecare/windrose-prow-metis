// Fails loudly when Metis changes what this theme's functions.php stands on: the replaceable function behind its Dark
// Mode switch, how the switch prints its colors and names its button, its Cimmeria style, and what Metis requires.
// Usage: node bin/check-metis.mjs [--remote]
// Default: the clone next to this repository (../metis). --remote: WordPress/metis on GitHub, branch trunk.
// Metis's color names, its list of styles and their values are the build's check: node bin/build-styles.mjs --check
import { readFileSync } from 'node:fs';
import { styleNames, text, where } from './metis.mjs';

const problems = [];
const own = ( file ) => readFileSync( new URL( `../${ file }`, import.meta.url ), 'utf8' );

if ( ! ( await styleNames() ).includes( 'cimmeria' ) ) {
	problems.push( 'styles/cimmeria.json is gone: a style without twin colors falls back to it.' );
}

// The switch, in Metis's functions.php: this theme replaces metis_mode_toggle_colors() and adds to what Metis prints.
const functions = await text( 'functions.php' );
const needles = {
	"function_exists( 'metis_mode_toggle_colors' )": 'the function this theme replaces is no longer replaceable',
	"$colors['palette'] ?? array()": 'the switch no longer reads "palette" from that function',
	"'--wp--preset--color--' . esc_attr( $color['slug'] ) . ':' . esc_attr( $color['color'] )": 'the switch no longer writes each color over the color of the same name',
	"array( 'slug' => 'duotone-2' )": 'the artwork color is no longer the duotone "duotone-2" of that function',
	'html[data-metis-mode="dark"]{': 'the selector of the switched page changed',
	'color-scheme:dark;': 'the switch no longer says "dark" to the browser (this theme says "light" for a dark style)',
	"add_action( 'wp_head', 'metis_mode_toggle_head' )": 'the switch is no longer printed in the head',
	"add_filter( 'render_block_core/group', 'metis_mode_toggle_render', 10, 2 )": 'the button is no longer made by a filter of the Group block at priority 10',
	"str_contains( $block['attrs']['className'] ?? '', 'metis-mode-toggle' )": 'the class of the switch changed',
	"set_attribute( 'aria-label', __( 'Dark mode', 'metis' ) )": 'the name of the button changed (this theme names it "Light mode" in a dark style)',
};
for ( const [ needle, meaning ] of Object.entries( needles ) ) {
	if ( ! functions.includes( needle ) ) {
		problems.push( `functions.php: ${ meaning }. Not found: ${ needle }` );
	}
}

// What Metis requires: this theme must not ask for less.
const header = ( css, field ) => css.match( new RegExp( `^${ field }:\\s*(\\S+)`, 'm' ) )?.[ 1 ] ?? '';
const older = ( a, b ) => a.localeCompare( b, undefined, { numeric: true } ) < 0;
const [ theirs, mine ] = [ await text( 'style.css' ), own( 'style.css' ) ];
for ( const field of [ 'Requires at least', 'Requires PHP' ] ) {
	if ( ! header( theirs, field ) || older( header( mine, field ), header( theirs, field ) ) ) {
		problems.push( `style.css: Metis has "${ field }: ${ header( theirs, field ) }", this theme "${ field }: ${ header( mine, field ) }"` );
	}
}

if ( problems.length ) {
	console.error( `Metis (${ where }) changed:\n- ${ problems.join( '\n- ' ) }` );
	process.exit( 1 );
}
console.log( `Metis (${ where }): the switch this theme stands on, its Cimmeria style and what Metis requires are unchanged.` );
