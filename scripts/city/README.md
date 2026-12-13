# Commit City · Living Edition

The four neon project towers represent the last four seven-day periods from left to right. The green book, blue gamepad, purple wallet and orange cloche refer to the four projects. Each height uses the profile-wide total for that week, with up to eight extra floors on a square-root scale. The code tower lights one front window per contribution today, up to 108. Surrounding ground tiles are decorative.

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

Run `node scripts/city/samples.mjs --refresh` after the build to fetch the public calendar, weather and read-only view count. Open `.preview/city/index.html`. The extra time, season, rain and activity controls are local simulations. The default uses the last snapshot. Without one the preview uses neutral buildings, no temperature and a sample total of 1,248 views. Refreshing scenarios never increments the counter.

The deployed `/api/city` endpoint composes a self-contained SVG on request. It reads the public GitHub calendar every five minutes and the [Open-Meteo forecast](https://open-meteo.com/) every fifteen minutes on each warm instance. Cold instances fetch both in parallel with Redis. Calendar contributions include all activity GitHub credits publicly. A missing current date shifts the four-week window back a day. On failure each source can reuse a cached result for up to one hour. Otherwise the city uses neutral towers or approximate daylight hours. The clock uses Asia/Nicosia and changes on image refresh. GitHub can cache the image.

Weather for Famagusta is adapted into temperature, daylight and weather effects from [Open-Meteo](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No visitor location is used. Verify the deployed endpoint with `/api/city?v=dark-desktop&peek=1` to avoid counting test views.

- `district.js` renders the train and sixteen Three.js backgrounds with one orthographic projection. Use `python scripts/city/build.py --layout` to reuse the backgrounds.
- `layout.js` projects the train and animated sign. `counter/landscape.js` projects the buildings, windows, cars and sky at request time. The still variants omit animation.
- `markup.py` defines the links and responsive picture sources. Keep adjacent images together so the source links and footer stay aligned.
- `python scripts/city/build.py --projects` rebuilds just the project grid and refreshes the local preview. Both lower covers link to the live sites. The row beneath them uses 35%, 15%, 35% and 15% widths to give each repository a separate link.
- `check.py` checks markup, animation frames, stills, both color schemes and seven viewport widths. It also checks the preview controls and saves screenshots in `.preview/city/`.

The project art comes from `media/covers/`. NedirBeo uses the landscape below the wordmark in its own `Defaultword.webp`, stored here as `nedirbeo-cyprus.webp`. The Wipeout course screenshot is from the [game gallery](https://eyll.itch.io/wipeout). Icons use the repository's Simple Icons data. Fonts come from the existing Fontsource packages.
