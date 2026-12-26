# Contributing to Windrose Prow for Metis

Thank you for looking. Windrose Prow for Metis is part of [the Windrose Suite](https://www.webpresencecare.com/windrose/). The Suite is young, written with AI help, and I maintain it mostly alone: reviews from human developers are the most useful contribution right now.

## Ways to help

- **Review the code**: security, performance, accessibility, WordPress best practices, multisite edge cases. Open an issue describing what you found, with file and line.
- **Test on your setup**, especially what I do not test daily: Nginx, subdomain networks, mapped domains, large media libraries, many languages, right-to-left languages, object caches.
- **Report bugs**: what you did, what you expected, what happened, WordPress and PHP versions, other active plugins, and anything in `debug.log`.
- **Suggest features**: open an issue first. The Suite adds only what WordPress core lacks, so the first question is often "can core already do this?".

**Security issues are never reported in public issues.** See [SECURITY.md](SECURITY.md).

## Before a pull request

Please open an issue first, so we can agree on the approach. Then:

- Target WordPress 7.2+ and PHP 7.4+ (what Metis requires), and Metis's current `trunk`.
- Never modify WordPress core or Metis, and do not copy Metis's files here: this theme has no templates, template parts, patterns, fonts or CSS of its own. What Metis should do differently is proposed to Metis.
- `theme.json` and `styles/*.json` are written by `node bin/build-styles.mjs` from Metis's files and `src/styles.json`: change the source, build, commit both. Never edit the built files by hand (CI compares them with the build). Every style keeps Metis's fourteen color names, each with its twin.
- Colors must be readable in both schemes: the build fails when an other scheme, or Open Sea's own colors, has text below 4.5 to 1 on its background (WCAG 2.2 AA), on the pairs Metis's templates and patterns use.
- PHP only in `functions.php`, and only for what `theme.json` cannot do (today, the Dark Mode switch). No namespace: functions start with `windrose_prow_metis_` and constants with `WINDROSE_PROW_METIS_`; the one exception is `metis_mode_toggle_colors()`, Metis's own function, which this theme replaces. The file must run on PHP 7.4.
- Escape what is printed, and check a value before it reaches a `style` element (as the twin colors are).
- All user-facing strings translatable with the text domain `windrose-prow-metis`, US English. The names in the style files (a style's `title`, the names of its colors) are in US English too.
- No request to another server: the fonts are Metis's, loaded from Metis's folder.

## Checks

Every pull request must pass the repository's CI (`.github/workflows/ci.yml`). [README.md](README.md) says what it runs and how to run the same checks locally.

## AI-assisted contributions

My own work is written with Claude Code and says so in each commit (`Co-Authored-By`). If you use AI tools, please say so in your pull request too. Either way, you are responsible for having read, run and understood what you submit.

## License

By contributing, you agree that your contribution is licensed under GPL-2.0-or-later, like the rest of the project.
