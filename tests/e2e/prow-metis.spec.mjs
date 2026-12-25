/**
 * Windrose Prow for Metis on a WordPress network with WP-CLI. Environment: WINDROSE_E2E_HOST (the network's host,
 * default localhost), WINDROSE_E2E_USER (a network administrator for WP-CLI, default admin), WINDROSE_E2E_WP_PATH
 * (the WordPress folder).
 * Works on a throwaway site created here and deleted at the end, never on the network's other sites.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

const HOST = process.env.WINDROSE_E2E_HOST ?? 'localhost';
const USER = process.env.WINDROSE_E2E_USER ?? 'admin';
// The WordPress folder for WP-CLI: WINDROSE_E2E_WP_PATH. Without it WP-CLI finds WordPress itself, from the folder the
// tests run in (or its own configuration).
const WP_ARGS = process.env.WINDROSE_E2E_WP_PATH ? [ `--path=${ process.env.WINDROSE_E2E_WP_PATH }` ] : [];
const SLUG = 'prow-metis-e2e';
const SITE = `https://${ HOST }/${ SLUG }/`;
const THEME = fileURLToPath( new URL( '../..', import.meta.url ) ).replace( /\/$/, '' );
const wp = ( ...args ) =>
	execFileSync( 'wp', [ ...args, ...WP_ARGS, `--url=${ SITE }` ], { encoding: 'utf8' } ).trim();
const wpNetwork = ( ...args ) =>
	execFileSync( 'wp', [ ...args, ...WP_ARGS, `--url=https://${ HOST }/` ], { encoding: 'utf8' } ).trim();
let wpFolder = '';
/** The WordPress folder, no slash at its end: WINDROSE_E2E_WP_PATH, or the one WP-CLI answers. */
const wpPath = () => ( wpFolder ||= ( process.env.WINDROSE_E2E_WP_PATH || wpNetwork( 'eval', 'echo ABSPATH;' ) ).replace( /\/+$/, '' ) );
const apply = ( title ) => wp( 'eval-file', `${ THEME }/tests/e2e/apply-style.php`, title, `--user=${ USER }` );
const read = ( path ) => JSON.parse( readFileSync( path, 'utf8' ) );

// Metis's fourteen color names, and what Metis itself holds (its folder is next to this theme's).
const NAMES = [ 'base', 'contrast', 'accent-3', 'accent-4', 'accent-5', 'accent-6', 'base-3', 'base-2', 'accent-1', 'accent-2', 'accent-7', 'accent-8', 'accent-9', 'accent-10' ];
const METIS = read( `${ THEME }/../metis/theme.json` );
const FAMILIES = Object.fromEntries( METIS.settings.typography.fontFamilies.map( ( f ) => [ f.slug, f.fontFamily.split( ',' )[ 0 ].replaceAll( '"', '' ).trim() ] ) );
/** The name of the font family a theme.json value points to ("var:preset|font-family|x" or "var(--wp--preset--font-family--x)"). */
const family = ( value ) => FAMILIES[ /font-family(?:\||--)([a-z0-9-]+)/.exec( value ?? '' )?.[ 1 ] ] ?? '';

/** A style file as the tests need it: its own colors, its other scheme, its fonts. */
function styleOf( file, title ) {
	const data = read( `${ THEME }/${ file }` );
	const all = Object.fromEntries( data.settings.color.palette.map( ( c ) => [ c.slug, c.color ] ) );
	const scheme = all[ 'windrose-livery-dark-base' ] ? 'dark' : 'light';
	return {
		title: title ?? data.title,
		slugs: data.settings.color.palette.map( ( c ) => c.slug ),
		scheme,
		own: NAMES.map( ( slug ) => [ slug, all[ slug ] ] ),
		other: NAMES.map( ( slug ) => [ slug, all[ `windrose-livery-${ scheme }-${ slug }` ] ] ),
		body: family( data.styles?.typography?.fontFamily ) || family( METIS.styles.typography.fontFamily ),
		heading: family( data.styles?.elements?.heading?.typography?.fontFamily ) || family( METIS.styles.elements.heading.typography.fontFamily ),
	};
}
const DEFAULT = styleOf( 'theme.json', 'none' );
const VARIATIONS = readdirSync( `${ THEME }/styles` )
	.filter( ( file ) => file.endsWith( '.json' ) )
	.sort()
	.map( ( file ) => styleOf( `styles/${ file }` ) );
const CIMMERIA = read( `${ THEME }/../metis/styles/cimmeria.json` ).settings.color.palette.map( ( c ) => [ c.slug, c.color ] );

// A page with the switch and the grounds Metis's patterns put text on.
const group = ( attrs, classes, text ) =>
	`<!-- wp:group ${ JSON.stringify( attrs ) } --><div class="wp-block-group ${ classes }"><!-- wp:paragraph --><p>${ text }</p><!-- /wp:paragraph --></div><!-- /wp:group -->`;
const CONTENT =
	'<!-- wp:heading --><h2 class="wp-block-heading">Colors</h2><!-- /wp:heading -->' +
	group( { className: 'metis-mode-toggle' }, 'metis-mode-toggle', 'Light and dark' ) +
	group( { backgroundColor: 'base-2' }, 'has-base-2-background-color has-background', 'Raised surface' ) +
	group( { backgroundColor: 'accent-1' }, 'has-accent-1-background-color has-background', 'Soft accent 1' ) +
	group( { backgroundColor: 'accent-9' }, 'has-accent-9-background-color has-background', 'Soft accent 5' ) +
	group( { backgroundColor: 'accent-3', textColor: 'base' }, 'has-base-color has-accent-3-background-color has-text-color has-background', 'Dark ground' ) +
	group( { gradient: 'gradient-2' }, 'has-gradient-2-gradient-background has-background', 'Gradient' ) +
	'<!-- wp:paragraph {"textColor":"accent-4"} --><p class="has-accent-4-color has-text-color">Softer text</p><!-- /wp:paragraph -->';
// Metis's header may hold a switch of its own: the tests use the one in the page's content.
const SWITCH = '.wp-block-post-content .metis-mode-toggle';

/**
 * What the page shows. Colors are compared as the browser resolves them: each of the given [ slug, color ] pairs
 * gives what the color's variable resolves to (seen) and what the expected color resolves to (wanted).
 */
const probe = ( pairs ) => {
	const resolve = ( value ) => {
		const d = document.createElement( 'div' );
		d.style.backgroundColor = value;
		document.body.append( d );
		const c = getComputedStyle( d ).backgroundColor;
		d.remove();
		return c;
	};
	const heading = document.querySelector( '.wp-block-post-content h2' );
	return {
		colors: pairs.map( ( [ slug, color ] ) => ( { slug, seen: resolve( `var(--wp--preset--color--${ slug })` ), wanted: resolve( color ) } ) ),
		background: getComputedStyle( document.body ).backgroundColor,
		text: getComputedStyle( document.body ).color,
		scheme: getComputedStyle( document.documentElement ).colorScheme,
		soft: getComputedStyle( document.querySelector( '.has-accent-1-background-color' ) ).backgroundColor,
		gradient: getComputedStyle( document.querySelector( '.has-gradient-2-gradient-background' ) ).backgroundImage,
		body: getComputedStyle( document.body ).fontFamily,
		heading: heading ? getComputedStyle( heading ).fontFamily : '',
	};
};
/** The fourteen names resolve to the scheme's colors, and the page is painted with them. */
function expectScheme( seen, pairs, label ) {
	for ( const color of seen.colors ) {
		expect( color.wanted, `${ label }: ${ color.slug } in the style file` ).not.toBe( 'rgba(0, 0, 0, 0)' );
		expect( color.seen, `${ label }: ${ color.slug }` ).toBe( color.wanted );
	}
	expect( seen.colors.map( ( c ) => c.slug ) ).toEqual( pairs.map( ( [ slug ] ) => slug ) );
	const wanted = Object.fromEntries( seen.colors.map( ( c ) => [ c.slug, c.wanted ] ) );
	expect( seen.background, `${ label }: page background` ).toBe( wanted.base );
	expect( seen.text, `${ label }: text` ).toBe( wanted.contrast );
	expect( seen.soft, `${ label }: soft accent` ).toBe( wanted[ 'accent-1' ] );
}
/** No text of the page's content below WCAG AA contrast. */
async function expectContrast( page, label ) {
	const axe = await new AxeBuilder( { page } ).include( '.wp-block-post-content' ).withRules( [ 'color-contrast' ] ).analyze();
	expect( axe.violations.flatMap( ( v ) => v.nodes.map( ( n ) => `${ label }: ${ n.target.join( ' ' ) }` ) ) ).toEqual( [] );
}
/** A visitor on the test page: no login, nothing stored. Notes requests to other hosts, font files and script errors. */
const visit = async ( browser ) => {
	const context = await browser.newContext( { storageState: { cookies: [], origins: [] }, ignoreHTTPSErrors: true } );
	const page = await context.newPage();
	const seen = { external: [], errors: [], fonts: [] };
	page.on( 'request', ( r ) => {
		const u = new URL( r.url() );
		if ( u.hostname !== HOST ) seen.external.push( u.hostname + u.pathname );
	} );
	page.on( 'response', ( r ) => {
		const u = new URL( r.url() );
		if ( /\.(woff2?|ttf|otf)$/.test( u.pathname ) ) seen.fonts.push( `${ r.status() } ${ u.hostname }${ u.pathname }` );
	} );
	page.on( 'pageerror', ( e ) => seen.errors.push( e.message ) );
	await page.goto( `${ SITE }switch/` );
	await page.evaluate( () => document.fonts.ready );
	return { context, page, seen };
};
/** Picks a style variation in the Site Editor and saves it. */
async function pick( page, title ) {
	await page.goto( `/${ SLUG }/wp-admin/site-editor.php?p=%2Fstyles` );
	await page.getByRole( 'button', { name: 'Browse styles' } ).click();
	await page.getByRole( 'button', { name: title, exact: true } ).or( page.getByLabel( title, { exact: true } ) ).first().click();
	await page.getByRole( 'button', { name: /Review \d+ change/ } ).click();
	await page.getByRole( 'button', { name: 'Save', exact: true } ).last().click();
	await expect( page.getByRole( 'button', { name: /Review \d+ change/ } ) ).toHaveCount( 0, { timeout: 15000 } );
}

test.describe.configure( { mode: 'serial' } );
let siteId = '';

test.beforeAll( () => {
	// A site left by an interrupted run.
	if ( wpNetwork( 'site', 'list', '--field=path' ).split( '\n' ).includes( `/${ SLUG }/` ) ) {
		wpNetwork( 'site', 'delete', `--slug=${ SLUG }`, '--yes' );
	}
	siteId = wpNetwork( 'site', 'create', `--slug=${ SLUG }`, '--title=Prow Metis e2e', '--email=prow-metis-e2e@example.com', '--porcelain' );
	wp( 'theme', 'enable', 'metis' );
	wp( 'theme', 'enable', 'windrose-prow-metis' );
	wp( 'theme', 'activate', 'windrose-prow-metis' );
	wp( 'post', 'create', '--post_type=page', '--post_status=publish', '--post_title=Switch', '--post_name=switch', `--post_content=${ CONTENT }` );
} );

test.afterAll( () => {
	wpNetwork( 'site', 'delete', `--slug=${ SLUG }`, '--yes' );
	// Core leaves the deleted site's empty uploads folder behind.
	if ( /^\d+$/.test( siteId ) ) {
		rmSync( `${ wpPath() }/wp-content/uploads/sites/${ siteId }`, { recursive: true, force: true } );
	}
} );

test( 'Metis still has what this theme stands on, the style files are current, every name resolves', () => {
	execFileSync( 'node', [ `${ THEME }/bin/check-metis.mjs` ], { encoding: 'utf8' } );
	execFileSync( 'node', [ `${ THEME }/bin/build-styles.mjs`, '--check' ], { encoding: 'utf8' } );
	expect( wp( 'eval-file', `${ THEME }/tests/styles.php` ) ).toContain( 'Success:' );
} );

test( 'styles: Metis’s six and Open Sea, one of each, in Metis’s fourteen names with fourteen twins', async ( { page } ) => {
	await page.goto( `/${ SLUG }/wp-admin/site-editor.php?p=%2Fstyles` );
	await page.waitForFunction( () => window.wp?.data?.select( 'core' ) );
	const list = await page.evaluate( async () =>
		( await window.wp.data.resolveSelect( 'core' ).__experimentalGetCurrentThemeGlobalStylesVariations() ).map( ( v ) => ( {
			title: v.title,
			slugs: ( v.settings?.color?.palette?.theme ?? [] ).map( ( c ) => c.slug ),
		} ) )
	);
	expect( list.map( ( v ) => v.title ).sort() ).toEqual( [ 'Aeaea', 'Aeolia', 'Cimmeria', 'Ismarus', 'Ithaca', 'Ogygia', 'Open Sea' ] );
	expect( VARIATIONS.map( ( v ) => v.title ).sort() ).toEqual( list.map( ( v ) => v.title ).sort() );
	for ( const v of list ) {
		const scheme = [ 'Cimmeria', 'Ismarus', 'Ogygia' ].includes( v.title ) ? 'light' : 'dark';
		expect( v.slugs, v.title ).toEqual( [ ...NAMES, ...NAMES.map( ( slug ) => `windrose-livery-${ scheme }-${ slug }` ) ] );
	}
} );

for ( const style of [ DEFAULT, ...VARIATIONS ] ) {
	const name = 'none' === style.title ? 'default style' : style.title;
	test( `${ name }: its colors and fonts, local fonts only, the switch shows its ${ style.scheme } scheme`, async ( { browser } ) => {
		expect( apply( style.title ) ).toBe( 'applied' );
		const { context, page, seen } = await visit( browser );

		// The style's own scheme.
		const own = await page.evaluate( probe, style.own );
		expectScheme( own, style.own, `${ name }, own scheme` );
		expect( own.gradient, 'the gradient follows the palette' ).toContain( own.colors.find( ( c ) => 'accent-2' === c.slug ).wanted );
		expect( own.body ).toContain( style.body );
		expect( own.heading ).toContain( style.heading );
		await expectContrast( page, `${ name }, own scheme` );

		// Fonts: Metis's own files, from this host.
		expect( seen.fonts.length ).toBeGreaterThan( 0 );
		for ( const font of seen.fonts ) {
			expect( font ).toMatch( new RegExp( `^200 ${ HOST.replaceAll( '.', '\\.' ) }/.*/themes/metis/assets/fonts/` ) );
		}

		// The switch: the other scheme of this style, under the same fourteen names.
		const button = page.locator( SWITCH );
		await expect( button ).toHaveAttribute( 'role', 'button' );
		await expect( button ).toHaveAttribute( 'aria-label', 'dark' === style.scheme ? 'Dark mode' : 'Light mode' );
		await expect( button ).toHaveAttribute( 'aria-pressed', 'false' );
		await button.click();
		await expect( button ).toHaveAttribute( 'aria-pressed', 'true' );
		const other = await page.evaluate( probe, style.other );
		expectScheme( other, style.other, `${ name }, ${ style.scheme } scheme` );
		expect( other.scheme ).toBe( style.scheme );
		expect( other.background ).not.toBe( own.background );
		expect( other.gradient ).toContain( other.colors.find( ( c ) => 'accent-2' === c.slug ).wanted );
		await expectContrast( page, `${ name }, ${ style.scheme } scheme` );

		// Metis repaints its dark logos and icons while the switch is on: in the other scheme's text color.
		const ink = style.other.find( ( [ slug ] ) => 'contrast' === slug )[ 1 ];
		const paint = [ 1, 3, 5 ].map( ( i ) => String( Math.round( ( parseInt( ink.slice( i, i + 2 ), 16 ) / 255 ) * 1000 ) / 1000 ) );
		expect( await page.locator( '#metis-mode-artwork feColorMatrix' ).getAttribute( 'values' ) ).toBe( `0 0 0 0 ${ paint[ 0 ] } 0 0 0 0 ${ paint[ 1 ] } 0 0 0 0 ${ paint[ 2 ] } 0 0 0 1 0` );

		// The choice is kept on the next page; the keyboard turns it off.
		await page.reload();
		expect( ( await page.evaluate( probe, style.other ) ).background ).toBe( other.background );
		await page.locator( SWITCH ).focus();
		await page.keyboard.press( 'Enter' );
		await expect( page.locator( SWITCH ) ).toHaveAttribute( 'aria-pressed', 'false' );
		expect( ( await page.evaluate( probe, style.own ) ).background ).toBe( own.background );

		expect( seen.external ).toEqual( [] );
		expect( seen.errors ).toEqual( [] );
		await context.close();
	} );
}

test( 'Open Sea chosen in the Site Editor: its colors, its dark scheme', async ( { page, browser } ) => {
	apply( 'none' );
	await pick( page, 'Open Sea' );
	const style = VARIATIONS.find( ( v ) => 'Open Sea' === v.title );
	const { context, page: front, seen } = await visit( browser );
	expectScheme( await front.evaluate( probe, style.own ), style.own, 'Open Sea, own scheme' );
	await front.locator( SWITCH ).click();
	const dark = await front.evaluate( probe, style.other );
	expectScheme( dark, style.other, 'Open Sea, dark scheme' );
	expect( dark.scheme ).toBe( 'dark' );
	expect( seen.external ).toEqual( [] );
	expect( seen.errors ).toEqual( [] );
	await context.close();
} );

test( 'a style without twin colors, as a style from elsewhere: the switch shows Metis’s own Dark Mode (Cimmeria)', async ( { browser } ) => {
	expect( apply( 'plain' ) ).toBe( 'applied' );
	const plain = read( `${ THEME }/../metis/styles/aeaea.json` ).settings.color.palette.map( ( c ) => [ c.slug, c.color ] );
	const { context, page, seen } = await visit( browser );
	expectScheme( await page.evaluate( probe, plain ), plain, 'without twins, own scheme' );
	await expect( page.locator( SWITCH ) ).toHaveAttribute( 'aria-label', 'Dark mode' );
	await page.locator( SWITCH ).click();
	const dark = await page.evaluate( probe, CIMMERIA );
	expectScheme( dark, CIMMERIA, 'without twins, Metis’s Dark Mode' );
	expect( dark.scheme ).toBe( 'dark' );
	expect( seen.errors ).toEqual( [] );
	await context.close();
} );

test( 'right to left (Arabic): the page is rtl, colors and switch unchanged', async ( { browser } ) => {
	expect( apply( 'none' ) ).toBe( 'applied' );
	wp( 'option', 'update', 'WPLANG', 'ar' );
	try {
		const { context, page, seen } = await visit( browser );
		expect( await page.getAttribute( 'html', 'dir' ) ).toBe( 'rtl' );
		expectScheme( await page.evaluate( probe, DEFAULT.own ), DEFAULT.own, 'rtl, own scheme' );
		await page.locator( SWITCH ).click();
		await expect( page.locator( SWITCH ) ).toHaveAttribute( 'aria-pressed', 'true' );
		const dark = await page.evaluate( probe, DEFAULT.other );
		expectScheme( dark, DEFAULT.other, 'rtl, dark scheme' );
		expect( dark.scheme ).toBe( 'dark' );
		expect( seen.external ).toEqual( [] );
		expect( seen.errors ).toEqual( [] );
		await context.close();
	} finally {
		wp( 'option', 'update', 'WPLANG', '' );
	}
} );

test( 'editor: the canvas has the style’s fourteen colors, the palette lists them with their twins', async ( { page } ) => {
	expect( apply( 'Open Sea' ) ).toBe( 'applied' );
	const style = VARIATIONS.find( ( v ) => 'Open Sea' === v.title );
	const errors = [];
	page.on( 'pageerror', ( e ) => errors.push( e.message ) );
	await page.goto( `/${ SLUG }/wp-admin/post-new.php?post_type=page` );
	const canvas = page.frameLocator( 'iframe[name="editor-canvas"]' );
	await canvas.locator( 'body' ).waitFor( { timeout: 30000 } );
	const seen = await canvas.locator( 'body' ).evaluate( ( body, pairs ) => {
		const resolve = ( value ) => {
			const d = body.ownerDocument.createElement( 'div' );
			d.style.backgroundColor = value;
			body.append( d );
			const c = body.ownerDocument.defaultView.getComputedStyle( d ).backgroundColor;
			d.remove();
			return c;
		};
		return pairs.map( ( [ slug, color ] ) => ( { slug, seen: resolve( `var(--wp--preset--color--${ slug })` ), wanted: resolve( color ) } ) );
	}, style.own );
	for ( const color of seen ) {
		expect( color.seen, `editor: ${ color.slug }` ).toBe( color.wanted );
	}
	expect( wp( 'eval', 'echo implode( ",", wp_list_pluck( wp_get_global_settings( array( "color", "palette", "theme" ) ), "slug" ) );' ) ).toBe( style.slugs.join( ',' ) );
	expect( errors ).toEqual( [] );
} );
