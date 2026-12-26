# Windrose Prow for Metis

> Part of **[the Windrose Suite](https://www.webpresencecare.com/windrose/)**: WordPress for networks of sites, private by default, multilingual if you want it, free for everyone. Each Windrose plugin and theme works on its own.

A child theme of **Metis** (WordPress's flagship theme, https://github.com/WordPress/metis) for the Windrose Suite. It adds one thing to Metis: **the Dark Mode switch follows the site's own style**.

> **Warning: Metis is still in development.** Its files say version 1.0.0, but its repository has no tagged release, and it changes almost every day. Its color names, its Dark Mode switch or its styles can change at any time, and this theme may then show the wrong colors until I adapt it. This version was made for Metis as of 2026-12-23 (commit `d4622b1`). A check runs on every push and every Monday, and fails as soon as Metis renames or changes something this theme relies on. Use it to try things out; for a live site, wait until Metis is released.

- Requires WordPress 7.2, PHP 7.4 (what Metis requires) and the Metis theme. Works on single sites and networks, with or without the Windrose plugins.
- Metis itself is never modified. This theme is `style.css`, `theme.json`, `functions.php` and `styles/*.json`: no templates, no template parts, no patterns, no fonts, no CSS of its own. All of those are Metis's.

## What it does

**Light and dark, for every style.** Metis's Dark Mode switch (any Group with the class `metis-mode-toggle`) swaps the site's colors for those of Metis's Cimmeria style, whatever style the site uses. With this theme it shows the **other scheme of the site's own style**: a dark version of a light style, a light version of a dark one. Aeaea stays warm in the dark; Ismarus and Ogygia, which are dark, get a light scheme.

**Metis's own color names.** This theme does not rename or remove anything. Its palette and every style hold Metis's fourteen colors (`base`, `contrast`, `accent-1` to `accent-10`, `base-2`, `base-3`), so Metis's templates, parts, patterns, gradients and block styles find every color they name.

**Styles.** Metis's default style and its six variations (Aeaea, Aeolia, Cimmeria, Ismarus, Ithaca, Ogygia) exactly as Metis has them (colors, fonts, sizes), each with its other scheme added. Plus Open Sea (deep water blue on foam white, six soft accents), as in Windrose Prow for Ipsum, with Metis's fonts.

Choosing a style copies its values into the site's saved styles: a later change to a style reaches a site when the style is chosen again.

## How

The other scheme lives in the style's own palette as **twin colors**, in Windrose Livery's format: for each color, a twin `windrose-livery-dark-<slug>` named "Dark: ..." (or `windrose-livery-light-<slug>`, "Light: ...", in a dark style). They travel with the style, and they can be edited in the Site Editor (Styles, Colors, Palette) like any color.

`functions.php` does three things, all on the switch:

1. It replaces `metis_mode_toggle_colors()` (Metis lets a child do so): the colors Metis writes over the palette while the switch is on are the twins of the style in effect, under Metis's own names. Metis's dark logos and icons are repainted in the other scheme's text color.
2. In a dark style, it tells the browser that the switched page is light (`color-scheme`, for form controls and scrollbars); Metis always says dark.
3. In a dark style, it names the button "Light mode" for assistive technology; Metis always names it "Dark mode".

A style without twins (one made elsewhere) gets Metis's own Dark Mode, the colors of its Cimmeria style.

## The colors by role

Each scheme of each style gives the fourteen names these roles. Both schemes are checked for contrast (WCAG 2.2 AA, 4.5 to 1) on the pairs of text and background that Metis's templates and patterns use.

| Metis's name | Role |
|---|---|
| `base` | page background |
| `base-2` | raised surface (cards) |
| `base-3` | page background at 75 % |
| `contrast` | body text, strong text, buttons |
| `accent-3` Strong Contrast | dark grounds with `base` text on them; the color of `contrast` |
| `accent-4` | softer text, hovered links; `contrast` at 75 % in Metis's styles |
| `accent-5` | faint surface; `contrast` at 5 % in Metis's styles |
| `accent-6` Border | lines; the color of `accent-5` in Metis's styles |
| `accent-1`, `accent-2`, `accent-7`, `accent-8`, `accent-9`, `accent-10` | six soft accents: grounds with `contrast` text on them, tops of Metis's gradients |

### From 0.1.0

Until December 2026 Metis named its colors `theme-1` to `theme-12`, and version 0.1.0 of this theme was an adapter: it replaced Metis's palette by six common names and made Metis's twelve follow them. Metis now has the common names itself, with other meanings for some of them. The styles were moved by role, not by name or number:

| 0.1.0 (Metis's name then) | Role | 0.2.0 |
|---|---|---|
| `base` (`theme-1`) | page background | `base` |
| `accent-3` Strong Contrast (`theme-2`) | body and strong text | `contrast`, and `accent-3` for dark grounds |
| `contrast` (`theme-3`) | softer text | `accent-4` |
| `accent-5` Surface (`theme-4`) | faint surface | `accent-5` |
| `accent-6` Border (Metis drew its lines with `theme-4`) | lines | `accent-6` |
| calculated (`theme-5`) | page background at 75 % | `base-3` |
| `settings.custom.prow.raised` (`theme-6`) | raised surface | `base-2` |
| `settings.custom.prow.soft-1` to `soft-6` (`theme-7` to `theme-12`) | soft accents | `accent-1`, `accent-2`, `accent-7`, `accent-8`, `accent-9`, `accent-10` |
| `accent-1` Accent (links and buttons in patterns made for the common names; Metis's templates never used it) | none in Metis | dropped: Metis's `accent-1` is the first soft accent |
| twins for six names, `settings.custom.prow.dark-raised`, `dark-soft-1`... | the other scheme | twins for all fourteen names; `settings.custom.prow` is gone |
| font size `2-x-large` | third largest size | `xx-large`, as Metis names it now |

The other schemes keep their 0.1.0 colors. A style without twins got a neutral dark set in 0.1.0; now it gets Metis's own Dark Mode.

**Updating a site from 0.1.0:** a style chosen with 0.1.0 is saved on the site with the six old names, so eight of Metis's colors are missing until you choose the style again (Appearance, Editor, Styles, Browse styles). Blocks you colored with `contrast` or `accent-1` yourself now show the new meaning of those names (strong text, first soft accent).

## Building the styles

`theme.json` and `styles/*.json` are written by `node bin/build-styles.mjs` and committed. It needs a clone of Metis next to this one (`../metis`), or `--remote` to read Metis from GitHub. It takes Metis's palette and each of Metis's style files as they are, adds the twins from `src/styles.json`, and checks both schemes for contrast. `src/styles.json` is the small source: for each style the other scheme's page background, raised surface, text color and six soft accents (the softer text, the faint surface, the line and the background at 75 % follow from them unless the source sets them), and for Open Sea its own fourteen colors too. `--check` writes nothing and fails when a committed file is not what the build would write.

`--check` also fails when Metis renames a color or adds or drops a style. The line color (`accent-6`) is measured against 3 to 1 (WCAG 1.4.11, as Metis draws its form fields with it) and reported, not enforced: in Metis's own palettes it is the text color at 5 %, about 1.1 to 1, and the other schemes follow Metis so that both schemes of a style look alike.

`node bin/check-metis.mjs` (`--remote` for GitHub) fails when Metis changes how its switch gets and prints its colors or names its button, drops its Cimmeria style, or requires a newer WordPress or PHP than this theme. CI runs both with `--remote` on every push and every Monday: when one fails, fetch Metis, adapt `src/styles.json` or `functions.php`, build again.

## Development

Nothing in this repository installs a check tool: it has no `composer.json` and no `package.json`. What each check needs:

**Metis's switch, the style files, the zip.** `node bin/check-metis.mjs` and `node bin/build-styles.mjs --check` need Node only (CI uses Node 24) and a clone of Metis next to this repository (`../metis`), or `--remote`. `bash bin/build-zip.sh` needs Bash, Python 3, rsync and zip, and writes `dist/windrose-prow-metis.zip`.

**PHPCS and PHPStan.** Install them with Composer in a folder of your own outside the theme's folder (the zip takes everything in the theme's folder that `.distignore` does not name): `composer require --dev squizlabs/php_codesniffer wp-coding-standards/wpcs phpcompatibility/phpcompatibility-wp phpstan/phpstan szepeviktor/phpstan-wordpress phpstan/extension-installer`, allowing the two Composer plugins it asks about (one tells PHPCS where the standards are, the other loads PHPStan's WordPress extension, which brings the WordPress stubs). Then, from the theme's folder: `<that folder>/vendor/bin/phpcs --standard=phpcs.xml.dist` (the WordPress coding standards, and PHP 7.4 and newer) and `<that folder>/vendor/bin/phpstan analyse -c phpstan.neon.dist` (level 8, `functions.php`).

**The styles in WordPress.** `wp eval-file wp-content/themes/windrose-prow-metis/tests/styles.php` needs WP-CLI and a site whose active theme is this one, with this repository as the theme's folder, since the zip has no tests. It saves nothing. For the default style, every style and a style without twins, it checks that every color, gradient, font size and font family that Metis's files name is defined, that the fourteen colors are the style's own, that the switch prints the other scheme, and that a twin that is not a color never reaches the page. Add `print` to list the colors.

**Browser tests.** The Playwright test in `tests/e2e/` is not run on GitHub, and nothing in this repository installs or configures Playwright. To run it you need `@playwright/test` and `@axe-core/playwright` installed yourself, where Node finds them from that folder (from the theme's folder, `npm install --prefix tests/e2e --no-save @playwright/test @axe-core/playwright` puts them in `tests/e2e/node_modules`, which git ignores and the zip leaves out) and one of Playwright's browsers; a Playwright configuration of your own (`testDir` this folder, `baseURL` the main site's `https://` address, certificate errors ignored when the server's certificate is self-signed, and the stored login of a network administrator who uses the admin screens in English); and WP-CLI (`wp`) on the same machine, working on that network, able to read this repository's files and to delete a folder in the network's uploads folder. The test reads three environment variables: `WINDROSE_E2E_HOST` (the network's host, default `localhost`), `WINDROSE_E2E_USER` (the login name of a network administrator, in whose name WP-CLI saves each style; default `admin`) and `WINDROSE_E2E_WP_PATH` (the WordPress folder; without it WP-CLI finds WordPress from the folder the test runs in, and the test asks it for the folder). It expects a test network, never a live one: a subdirectory network at the root of its host, in English, with Metis in the theme folder `metis` and this repository as the theme folder `windrose-prow-metis`, a copy of the same Metis next to this repository (`../metis`: the test and the two scripts above read Metis's files there), the Arabic language pack (`ar`) installed, and nothing active that makes a page ask another host for a file. It creates the site `/prow-metis-e2e/` (deleting one left by an interrupted run first) with a page that holds the switch, runs the two scripts and `tests/styles.php`, then checks that each style applies with its colors and fonts, that fonts come from Metis's folder only, that the switch shows the style's other scheme and is kept on the next page, the contrast in both schemes, right to left, and the editor; then it deletes the site and its uploads folder.

**Translations.** `languages/windrose-prow-metis.pot` is the template translators start from, made with WP-CLI from `style.css`, `theme.json`, `functions.php` and the built style files. WordPress loads a theme's translations from its `languages` folder itself, from files named by the language (`fr_FR.po` and `fr_FR.mo`, for example). Refresh the template when a name or the version has changed, from the theme's folder:

```
wp i18n make-pot . languages/windrose-prow-metis.pot --exclude=node_modules,vendor,tests,src,bin,dist --headers='{"Report-Msgid-Bugs-To":"https://github.com/webpresencecare/windrose-prow-metis/issues"}'
```

**On GitHub** (`.github/workflows/ci.yml`, every push to `main`, every pull request and every Monday): php -l on PHP 7.4, 8.4 and 8.5, `theme.json` and the style files against core's theme.json schema, the theme header, Metis's switch (`bin/check-metis.mjs --remote`), the style files against the build (`bin/build-styles.mjs --check --remote`: Metis's names and styles), and the zip build. PHPCS, PHPStan, `tests/styles.php` and Playwright stay local. A tag `vX.Y.Z` that matches the `Version` header builds `windrose-prow-metis.zip` and publishes the release (`release.yml`).

## Status

Releases are on this repository's GitHub releases page: install the zip, and update the theme by hand from there (it has no updater). The theme is not on wordpress.org.

## Security

Please report vulnerabilities privately, never in a public issue: see [SECURITY.md](SECURITY.md).

## Contributing

Reviews, tests and issues are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

## How this code is written

I write this theme with Claude Code (Anthropic's AI coding assistant): I design each feature, test it on real sites and review every release. Commits written with Claude say so in a `Co-Authored-By` line. Human review is especially welcome.
