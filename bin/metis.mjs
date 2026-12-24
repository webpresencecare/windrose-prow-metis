// Reads Metis's files for the build and the check: from the clone next to this repository (../metis), or with
// --remote from WordPress/metis on GitHub, branch trunk.
import { readFileSync, readdirSync } from 'node:fs';

export const remote = process.argv.includes( '--remote' );
export const where = remote ? 'GitHub trunk' : '../metis';

/** The fourteen color names of Metis's palette, in its order. */
export const NAMES = [ 'base', 'contrast', 'accent-3', 'accent-4', 'accent-5', 'accent-6', 'base-3', 'base-2', 'accent-1', 'accent-2', 'accent-7', 'accent-8', 'accent-9', 'accent-10' ];

const local = new URL( '../../metis/', import.meta.url );
// GitHub's API allows few requests an hour without a token: a workflow passes its own (GITHUB_TOKEN).
const api = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${ process.env.GITHUB_TOKEN }` } : {};

async function download( url, headers = {}, tries = 3 ) {
	try {
		const response = await fetch( url, { headers } );
		if ( ! response.ok ) {
			throw new Error( `HTTP ${ response.status }` );
		}
		return await response.text();
	} catch ( error ) {
		// The network, not Metis: try again before failing a check.
		if ( tries > 1 ) {
			await new Promise( ( resolve ) => setTimeout( resolve, 3000 ) );
			return download( url, headers, tries - 1 );
		}
		throw new Error( `${ url }: ${ error.cause?.message ?? error.message }` );
	}
}

/** A file of Metis as text. */
export const text = async ( file ) =>
	remote ? download( `https://raw.githubusercontent.com/WordPress/metis/trunk/${ file }` ) : readFileSync( new URL( file, local ), 'utf8' );

/** A JSON file of Metis. */
export const json = async ( file ) => JSON.parse( await text( file ) );

/** The names of Metis's style variations (styles/<name>.json), sorted. */
export async function styleNames() {
	const files = remote
		? JSON.parse( await download( 'https://api.github.com/repos/WordPress/metis/contents/styles?ref=trunk', api ) )
				.filter( ( entry ) => 'file' === entry.type )
				.map( ( entry ) => entry.name )
		: readdirSync( new URL( 'styles/', local ), { withFileTypes: true } )
				.filter( ( entry ) => entry.isFile() )
				.map( ( entry ) => entry.name );
	return files
		.filter( ( name ) => name.endsWith( '.json' ) )
		.map( ( name ) => name.replace( /\.json$/, '' ) )
		.sort();
}
