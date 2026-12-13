# A postcard from Cyprus

The profile is an illustrated day on the coast. `README.coast.md` links to checked-in artwork. Visitors need no WebGL context, JavaScript, font downloads or counter service.

## Rebuild

From the repository root with a Python virtual environment active, run

```sh
npm ci
python -m pip install -r scripts/requirements.txt
python -m playwright install chromium
python scripts/coast/render.py
python scripts/coast/check.py
```

Use `python scripts/coast/render.py dictionary game` to render just those two scenes. The complete list of section names is in `render.py`. Commit the files in `assets/coast/` with any scene changes. The previous watch assets and counter endpoints remain independent.

## Preview

- `python scripts/coast/check.py` checks the HTML in local Chromium at seven viewport widths and both motion settings. It also compares animation frames and writes `.preview/postcard.png`.
- `python scripts/preview.py --html-only --readme README.coast.md` renders the profile in a GitHub-style frame. Add `--reduced-motion` for the stills. On first use this script may download a GitHub Markdown stylesheet.
- `python scripts/preview_page.py` turns the last preview into a browsable `.preview/view.html`.

## Artwork

- `world.js` contains the Three.js orthographic camera, lighting, reusable meshes, architecture and headland.
- The project images in `media/covers/` show the actual projects. The [Wipeout course screenshot](https://img.itch.zone/aW1hZ2UvNDYxNjIxNC8yNzUwMzQyMy5wbmc=/original/jFKtnh.png) comes from the [itch.io gallery](https://eyll.itch.io/wipeout). HesAppcım shows the expense overview. NedirBeo focuses on the Garavolli word of the day.
- `bands.js` builds the biplane and a strip of propeller poses.
- `profile.js` composes the sky, sea, type, project covers and links. Each cover has separate desktop and phone crops specified by fractional center coordinates and width.
- `orbit.js` animates 17 technology icons around the portfolio link on the evening sky. The front label and icon depth share a phase offset. The still variant keeps React in front.
- Fonts come from the pinned Fontsource packages. Icons come from the existing Simple Icons data in `scripts/icons.json`.

`README.coast.md` owns destinations and alternative text. Keep whitespace inside the tags between adjacent pictures. Each row uses exactly 100% of the available width. The first matching picture source selects mobile art at 600 CSS pixels or below and static art when the reader prefers reduced motion.
