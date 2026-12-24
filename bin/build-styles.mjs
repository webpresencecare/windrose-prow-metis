// Writes theme.json and styles/*.json from Metis's own files and src/styles.json: each style keeps Metis's fourteen
// color names and gets its other scheme (dark for a light style, light for a dark one) as fourteen twin colors, then
// both schemes are checked for contrast (WCAG 2.2 AA, 4.5 to 1) on the text and background pairs Metis uses. The line
// color (accent-6) is measured against 3 to 1 and reported, not counted: see LINE below.
// Usage: node bin/build-styles.mjs [--check] [--remote]
//   --check   writes nothing: fails when a committed file is not what the build would write
//   --remote  Metis from GitHub (WordPress/metis, trunk) and not from the clone next to this repository (../metis)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { NAMES, json, styleNames, where } from './metis.mjs';

const here = new URL( '..', import.meta.url );
const check = process.argv.includes( '--check' );
const sources = JSON.parse( readFileSync( new URL( 'src/styles.json', here ), 'utf8' ) );
const SCHEMA = 'https://schemas.wp.org/trunk/theme.json';
const SOFT = [ 'accent-1', 'accent-2', 'accent-7', 'accent-8', 'accent-9', 'accent-10' ];
const HEX = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i;

// The pairs Metis's templates, parts and patterns use: text, its background. A color with transparency is laid over
// what is under it (a background over the page background, a text over its background).
const PAIRS = [
	[ 'contrast', 'base' ],
	[ 'contrast', 'base-2' ],
	[ 'contrast', 'accent-5' ],
	[ 'accent-4', 'base' ],
	[ 'accent-4', 'base-2' ],
	[ 'base', 'contrast' ],
	[ 'base-2', 'contrast' ],
	[ 'base', 'accent-3' ],
	[ 'base-2', 'accent-3' ],
	[ 'base-3', 'accent-3' ],
	[ 'base', 'accent-4' ],
	...SOFT.map( ( slug ) => [ 'contrast', slug ] ),
];

/** #rrggbb or #rrggbbaa => { r, g, b, a }, channels 0 to 255, a 0 to 1. */
function parse( hex ) {
	if ( ! HEX.test( hex ) ) {
		throw new Error( `Not a color of six or eight hex digits: ${ hex }` );
	}
	const [ r, g, b, a = 255 ] = hex.slice( 1 ).match( /../g ).map( ( pair ) => parseInt( pair, 16 ) );
	return { r, g, b, a: a / 255 };
}

/** A color laid over an opaque one. */
const over = ( fore, back ) => ( {
	r: fore.r * fore.a + back.r * ( 1 - fore.a ),
	g: fore.g * fore.a + back.g * ( 1 - fore.a ),
	b: fore.b * fore.a + back.b * ( 1 - fore.a ),
	a: 1,
} );

/** WCAG relative luminance of an opaque color. */
function luminance( { r, g, b } ) {
	const [ lr, lg, lb ] = [ r, g, b ].map( ( channel ) => {
		const c = channel / 255;
		return c <= 0.04045 ? c / 12.92 : ( ( c + 0.055 ) / 1.055 ) ** 2.4;
	} );
	return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** WCAG contrast ratio of two opaque colors. */
function ratio( one, two ) {
	const [ light, dark ] = [ luminance( one ), luminance( two ) ].sort( ( a, b ) => b - a );
	return ( light + 0.05 ) / ( dark + 0.05 );
}

// Metis draws its lines with accent-6: around cards and sections, and around its form fields and checkboxes, where
// WCAG 2.2 asks for 3 to 1 against the ground (1.4.11, non-text contrast). In Metis's own palettes it is the text
// color at 5 %, about 1.1 to 1, and the other schemes follow Metis so that both schemes of a style look alike. The
// build says the ratio and does not fail on it: a line at 3 to 1 would change the look of every style.
const LINE = { slug: 'accent-6', grounds: [ 'base', 'base-2' ], min: 3 };

/**
 * A scheme (slug => color): its pairs below 4.5 to 1, its lowest pair, and the lowest ratio of its line color.
 * Stops on a color that is not six or eight hex digits, also one that is in no pair.
 */
function contrast( colors, label ) {
	for ( const slug of NAMES ) {
		if ( ! HEX.test( colors[ slug ] ?? '' ) ) {
			throw new Error( `${ label }: ${ slug } is not a color of six or eight hex digits: ${ colors[ slug ] }` );
		}
	}
	const page = parse( colors.base );
	const on = ( fore, ground ) => {
		const back = over( parse( colors[ ground ] ), page );
		return ratio( over( parse( colors[ fore ] ), back ), back );
	};
	const pairs = PAIRS.map( ( [ text, background ] ) => ( { name: `${ text } on ${ background }`, ratio: on( text, background ) } ) ).sort( ( a, b ) => a.ratio - b.ratio );
	const say = ( pair ) => `${ pair.name } ${ pair.ratio.toFixed( 2 ) }`;
	return {
		fails: pairs.filter( ( pair ) => pair.ratio < 4.5 ).map( say ),
		lowest: say( pairs[ 0 ] ),
		line: Math.min( ...LINE.grounds.map( ( ground ) => on( LINE.slug, ground ) ) ),
	};
}

/** Whether a scheme is dark: its page background is nearer to black than to white. */
const isDark = ( colors ) => luminance( parse( colors.base ) ) < 0.179;

/** The other scheme of src/styles.json in full: the colors it leaves out follow from its text and background. */
function full( other ) {
	for ( const slug of [ 'base', 'base-2', 'contrast' ] ) {
		if ( ! /^#[0-9a-f]{6}$/i.test( other[ slug ] ?? '' ) ) {
			throw new Error( `src/styles.json: ${ slug } must be a color of six hex digits.` );
		}
	}
	if ( 6 !== other.soft?.length ) {
		throw new Error( 'src/styles.json: soft must hold six colors.' );
	}
	const colors = {
		base: other.base,
		contrast: other.contrast,
		'accent-3': other[ 'accent-3' ] ?? other.contrast,
		'accent-4': other[ 'accent-4' ] ?? `${ other.contrast }bf`,
		'accent-5': other[ 'accent-5' ] ?? `${ other.contrast }0d`,
		'base-3': other[ 'base-3' ] ?? `${ other.base }bf`,
		'base-2': other[ 'base-2' ],
	};
	colors[ 'accent-6' ] = other[ 'accent-6' ] ?? colors[ 'accent-5' ];
	SOFT.forEach( ( slug, i ) => {
		colors[ slug ] = other.soft[ i ];
	} );
	return colors;
}

/** A palette of fourteen colors and its other scheme => the palette with its fourteen twins, and what to report. */
function withTwins( file, palette, other, ours ) {
	const slugs = palette.map( ( color ) => color.slug );
	if ( slugs.length !== NAMES.length || NAMES.some( ( name ) => ! slugs.includes( name ) ) ) {
		throw new Error( `Expected Metis's fourteen color names, found: ${ slugs.join( ', ' ) }` );
	}
	const own = Object.fromEntries( palette.map( ( color ) => [ color.slug, color.color ] ) );
	const twin = full( other );
	const scheme = isDark( own ) ? 'light' : 'dark';
	if ( isDark( twin ) !== ( 'dark' === scheme ) ) {
		throw new Error( `The other scheme of a ${ isDark( own ) ? 'dark' : 'light' } style must be ${ scheme }.` );
	}
	const twins = palette.map( ( color ) => ( {
		color: twin[ color.slug ],
		name: `${ 'dark' === scheme ? 'Dark' : 'Light' }: ${ color.name }`,
		slug: `windrose-livery-${ scheme }-${ color.slug }`,
	} ) );
	return { palette: [ ...palette, ...twins ], scheme, own: contrast( own, `${ file }, own scheme` ), twin: contrast( twin, `${ file }, other scheme in src/styles.json` ), ours };
}

const files = {};
const report = [];
const faint = [];
let failed = false;
function add( file, title, data, made ) {
	files[ file ] = JSON.stringify( data, null, '\t' ) + '\n';
	// Metis's own colors are kept as they are: a pair of theirs below 4.5 to 1 is said, not counted.
	const fails = made.twin.fails.length > 0 || ( made.ours && made.own.fails.length > 0 );
	failed = failed || fails;
	report.push( `${ file } (${ title }): other scheme ${ made.scheme }, contrast ${ fails ? 'FAILS' : 'passes' } (lowest: own ${ made.own.lowest }, other ${ made.twin.lowest })` );
	if ( made.own.fails.length ) {
		report.push( `  own scheme${ made.ours ? '' : ' (the colors of Metis, kept)' }: ${ made.own.fails.join( ', ' ) }` );
	}
	if ( made.twin.fails.length ) {
		report.push( `  other scheme: ${ made.twin.fails.join( ', ' ) }` );
	}
	if ( Math.min( made.own.line, made.twin.line ) < LINE.min ) {
		faint.push( `  ${ file }: own ${ made.own.line.toFixed( 2 ) }, other ${ made.twin.line.toFixed( 2 ) }` );
	}
}

try {
	// Metis's default style: its palette with the twins. A child's palette replaces its parent's, so all fourteen stay.
	const metis = await json( 'theme.json' );
	const base = withTwins( 'theme.json', metis.settings.color.palette, sources.theme.other, false );
	add( 'theme.json', 'Metis default', { $schema: SCHEMA, version: 3, settings: { color: { palette: base.palette } } }, base );

	// Metis's variations: each file as Metis has it (fonts, sizes, duotone), its palette with the twins. A child's
	// variation replaces its parent's of the same file name.
	const names = await styleNames();
	for ( const name of names ) {
		if ( ! sources[ name ]?.other || sources[ name ].palette ) {
			throw new Error( `Metis has a style without an other scheme in src/styles.json: ${ name }` );
		}
		const style = await json( `styles/${ name }.json` );
		const made = withTwins( `styles/${ name }.json`, style.settings.color.palette, sources[ name ].other, false );
		style.settings.color.palette = made.palette;
		add( `styles/${ name }.json`, style.title, style, made );
	}

	// This theme's own styles: both schemes from src/styles.json.
	for ( const [ name, source ] of Object.entries( sources ) ) {
		if ( 'theme' === name || names.includes( name ) ) {
			continue;
		}
		if ( ! source.palette || ! source.other || ! source.title ) {
			throw new Error( `src/styles.json: ${ name } is not a style of Metis, so it needs title, palette and other.` );
		}
		const palette = NAMES.map( ( slug ) => ( { color: source.palette[ slug ]?.[ 1 ], name: source.palette[ slug ]?.[ 0 ], slug } ) );
		const made = withTwins( `styles/${ name }.json`, palette, source.other, true );
		add( `styles/${ name }.json`, source.title, { $schema: SCHEMA, version: 3, title: source.title, settings: { color: { palette: made.palette } } }, made );
	}
} catch ( error ) {
	// A name or a style of Metis changed, or src/styles.json is incomplete.
	console.error( `Metis from ${ where }. Nothing written: ${ error.message }` );
	process.exit( 1 );
}

const stale = [];
const read = ( file ) => {
	try {
		return readFileSync( new URL( file, here ), 'utf8' );
	} catch {
		return '';
	}
};
for ( const [ file, content ] of Object.entries( files ) ) {
	if ( read( file ) !== content ) {
		stale.push( file );
		if ( ! check ) {
			writeFileSync( new URL( file, here ), content );
		}
	}
}
// A style file the build no longer writes (Metis dropped or renamed a style).
const extra = readdirSync( new URL( 'styles/', here ) )
	.filter( ( file ) => file.endsWith( '.json' ) && ! files[ `styles/${ file }` ] )
	.map( ( file ) => `styles/${ file }` );

console.log( `Metis from ${ where }.\n${ report.join( '\n' ) }` );
if ( faint.length ) {
	console.log( `Lines (${ LINE.slug } on ${ LINE.grounds.join( ' and ' ) }) below ${ LINE.min } to 1, as in Metis's own palettes; said, not counted:\n${ faint.join( '\n' ) }` );
}
if ( stale.length ) {
	console.log( `${ check ? 'Not what the build writes (run node bin/build-styles.mjs)' : 'Written' }: ${ stale.join( ', ' ) }` );
}
if ( extra.length ) {
	console.log( `Not written by the build (delete, or add to src/styles.json): ${ extra.join( ', ' ) }` );
}
if ( failed || extra.length || ( check && stale.length ) ) {
	process.exitCode = 1;
}
