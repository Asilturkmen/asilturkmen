# Commit City

The profile uses an illustrated contribution grid. The blocks are decorative and do not encode contribution counts or activity dates.

Use the same Node and Python dependencies as the main profile. From the repository root with the virtual environment active, run

```sh
npm ci
python -m pip install -r scripts/requirements.txt
python -m playwright install chromium
python scripts/city/build.py
node scripts/city/counter.test.mjs
python scripts/city/check.py
```

The build creates `README.md`, static art in `assets/city/`, header templates in `counter/city/` and a local comparison at `.preview/city/index.html`. The comparison reads `README.coast.md` for the previous postcard. No upload or live connection is required to view either design.

The city header uses the profile's existing Redis total through `/api/city`. Deploy the updated `counter/` service and verify `/api/city?v=dark-desktop&peek=1` before making this design the main README. For offline previews, put just the current integer from `/api/views?peek=1` in `.preview/city/views.txt` and run `python scripts/city/markup.py`. Without a snapshot the sample shows 1,248. Switching themes and layouts in the comparison never contacts Redis.

- `district.js` uses Three.js to render the city and train with one orthographic projection.
- `layout.js` projects the train path, changing sign and window lights into the scene. SVG animations play in the browser. Still artwork serves readers with reduced motion enabled.
- `markup.py` defines the links and responsive picture sources. Keep adjacent images together so the source links and footer stay aligned.
- `python scripts/city/build.py --projects` rebuilds just the project grid and refreshes the local preview. Both lower covers link to the live sites. The row beneath them uses 35%, 15%, 35% and 15% widths to give each repository a separate link.
- `check.py` checks markup, animation frames, stills, both color schemes and seven viewport widths. It also checks the preview controls and saves screenshots in `.preview/city/`.

The project art comes from `media/covers/`. NedirBeo uses the landscape below the wordmark in its own `Defaultword.webp`, stored here as `nedirbeo-cyprus.webp`. The Wipeout course screenshot is from the [game gallery](https://eyll.itch.io/wipeout). Icons use the repository's Simple Icons data. Fonts come from the existing Fontsource packages.
