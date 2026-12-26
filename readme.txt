=== Windrose Prow for Metis ===
Contributors: patricia70
Requires at least: 7.2
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.2.3
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A child of Metis for the Windrose Suite: Metis's Dark Mode switch follows the site's own style.

== Description ==

Windrose Prow for Metis keeps everything of Metis: its templates, template parts, patterns, fonts and its fourteen color names. It adds one thing.

Metis's Dark Mode switch shows the colors of Metis's Cimmeria style, whatever style the site uses. With this theme the switch shows the other scheme of the site's own style: a dark version of a light style, a light version of a dark one. Metis's gradients, logos and icons follow.

Styles: Metis's default and its six variations (Aeaea, Aeolia, Cimmeria, Ismarus, Ithaca, Ogygia) as Metis has them, each with its other scheme, and Open Sea (deep water blue on foam white, six soft accents). Both schemes of every style are checked for contrast (WCAG 2.2 AA) on the pairs of text and background Metis uses.

The other scheme is kept in the style's palette as twin colors ("Dark: ..." or "Light: ..."), which you can edit in the Site Editor (Styles, Colors, Palette). A style without twins gets Metis's own Dark Mode.

Choosing a style copies its values into the site's saved styles: a later change to a style reaches a site when the style is chosen again.

Requires the Metis theme.

Warning: Metis is still in development. Its files say version 1.0.0, but its repository has no tagged release, and it changes almost every day: its color names, its Dark Mode switch or its styles can change at any time, and this theme may then show the wrong colors until it is adapted. This version was made for Metis as of 2026-12-23 (commit d4622b1 of https://github.com/WordPress/metis). Use it to try things out; for a live site, wait until Metis is released.

Windrose Prow for Metis is part of the Windrose Suite, a free set of plugins and themes for WordPress networks: https://www.webpresencecare.com/windrose/ . Each Windrose plugin and theme works on its own.

Source code, issues and build steps: https://github.com/webpresencecare/windrose-prow-metis

Security: please report vulnerabilities privately through GitHub: https://github.com/webpresencecare/windrose-prow-metis/security/advisories/new . Never in a public support thread.

== Frequently Asked Questions ==

= Is this theme written with AI? =

Yes. I write the Windrose plugins and themes with Claude Code, Anthropic's AI coding assistant: I design each feature, test it on real sites and review every release, and every commit written with Claude says so. Independent reviews are welcome on GitHub.

== Changelog ==

= 0.2.3 =
* French translation (fr_FR) of the theme's name and description and of the names of its styles and colors, in the release zip. No change in behavior.

= 0.2.2 =
* The release zip now holds a translations template (languages/windrose-prow-metis.pot): the theme's name and description, and the names of its styles and colors. WordPress loads translations placed in that folder itself.
* No change in behavior.

= 0.2.1 =
* No change in behavior: the styles and the Dark Mode switch are as they were, and sites need not choose their style again.
* readme.txt: the credits name the three pictures of Metis that the screenshot shows (CC0), and the warning says where Metis stands (version 1.0.0 in its files, no tagged release).

= 0.2.0 =
* Rebuilt for the Metis of 2026-12-23, which renamed its colors: this theme no longer replaces Metis's palette. Every style holds Metis's fourteen color names (base, contrast, accent-1 to accent-10, base-2, base-3).
* After the update, choose your style again (Appearance, Editor, Styles, Browse styles): a style chosen with 0.1.0 is saved with the six old names, and eight of Metis's colors are missing until then.
* Names that changed meaning: contrast was the softer text and is now the strong text (the softer text is accent-4); accent-1 was the Accent for links and buttons and is now the first soft accent. Blocks you colored with them yourself show the new meaning.
* Dark mode still follows the site's style, now for all fourteen colors. The other schemes keep their colors.
* A style without an other scheme gets Metis's own Dark Mode (was: a neutral dark set).
* In a dark style, the switch is named "Light mode" for assistive technology, and form controls and scrollbars follow the light scheme.
* The styles are Metis's current ones: its font size xx-large (was 2-x-large), its gradients from Metis itself.
* Requires PHP 7.4, as Metis (was 8.4).

= 0.1.0 =
* First version: child of Metis, common color names, light and dark for every style, Open Sea.

== Copyright ==

Windrose Prow for Metis, (C) 2026 Patricia BT.
Windrose Prow for Metis is distributed under the terms of the GNU GPL v2 or later.

Windrose Prow for Metis is a child theme of Metis, (C) Automattic, GPLv2 or later. Its fonts are Metis's, loaded from Metis's folder. The styles Aeaea, Aeolia, Cimmeria, Ismarus, Ithaca and Ogygia are Metis's (colors, fonts, sizes), each with an other scheme added.

Screenshot: the theme with the Open Sea style, showing the top of Metis's front page with Metis's own demo content. GPLv2 or later, except its three pictures, which are Metis's:

metis-artifact--heroes-templates.webp, metis-artifact--heroes-patterns.webp, metis-artifact--heroes-variations.webp
Designs by Henrique Iamarino with images generated with AI on Midjourney
License: CC0 1.0 Universal (CC0 1.0)
License URL: https://creativecommons.org/publicdomain/zero/1.0/
Source: https://iamarino.com
