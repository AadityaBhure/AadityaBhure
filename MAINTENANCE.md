# Maintaining this profile

`README.md` is written by hand, except between the `output`, `year` and `log` markers. Everything in `assets/` is drawn by the scripts, so change the scripts or `config/`, never the SVG files.

## Change something

| To change | Edit |
| :-- | :-- |
| Introduction, links, bench, tools | `README.md` |
| Name and positioning line in the header | `config/profile.json` |
| Project cards | `config/projects.json`, and the matching link in `README.md` |
| Colours | `config/theme.json` |
| What the log ignores, and project names in it | `log` in `config/profile.json` |

Then run:

```sh
npm run build     # redraw from the saved activity
npm test          # check the generators and every asset
npm run preview   # write .preview/index.html, rendered by GitHub's Markdown service
```

Node 20 or newer is all you need. There are no packages to install.

## Daily refresh

`.github/workflows/refresh-profile.yml` runs each morning, when `config/` or `scripts/` change, or from the Actions tab.

- It reads public data with the built-in `GITHUB_TOKEN`. No personal token is needed.
- It commits only when activity changed or the calendar moved on a week. Those commits belong to `github-actions[bot]`, so they never add to your contributions.
- If GitHub cannot be read after three tries, or a drawing fails its checks, the run fails and the last good images stay.
- GitHub pauses scheduled workflows after 60 days without repository activity. If that happens, press **Enable workflow** in the Actions tab.

## How it fits together

`scripts/refresh.mjs` saves activity to `data/activity.json`. `scripts/build.mjs` turns that file and `config/` into images with the code in `scripts/draw/`. The same input always gives the same files.

GitHub does not load fonts inside images, so lettering is stored as outlines in `scripts/fonts/glyphs.json`. It covers basic Latin characters, and anything else shows as a question mark. The outlines come from Space Grotesk, Inter and IBM Plex Mono, all under the [SIL Open Font License 1.1](https://openfontlicense.org).

The header is a calculated potential flow around a Joukowski aerofoil at 8 degrees, not a sketch.
