# Roost Match

Joins trees from a Ground Level Tree Assessment (GLTA) to their potential roost features (PRFs) and saves one tidy spreadsheet. It runs entirely in your browser: your files are never uploaded.

**Use it: <https://stanimir93.github.io/roost-match/>** (Chrome or Edge on a computer)

## How to use it

1. **Select tree data**: the tree export for one project, as .xlsx or .csv.
2. **Select PRF data**: the PRF export. PRFs from other projects are left out.
3. Check what was found: flags, the tree map and a preview of every row.
4. **Select output folder** and save as Excel or CSV, or use Download.

You get one row per PRF with its tree's details, a Proposed Tree ID numbered north to south, an OS grid reference, and a Missing information column saying what to check.

### Keep it on your home screen or desktop

- **Laptop, Chrome or Edge:** open the app and press the install icon at the right of the address bar.
- **Mac, Safari:** File, then Add to Dock.
- **iPhone or iPad:** Share, then Add to Home Screen.
- **Android, Chrome:** the three-dot menu, then Add to Home screen or Install app.

Your files are read and written on your own computer. The app has no server and no analytics. The one thing it asks another site for is the map under the trees, from [OpenFreeMap](https://openfreemap.org/privacy/), which can tell roughly which area you look at but is never sent your files or trees. Hide map stops that, and the choice is remembered. Pressing Satellite does the same with [Esri](https://www.esri.com/en-us/privacy/overview), whose [terms](https://www.esri.com/en-us/legal/requirements/arcgis-location-platform-agreement) apply to the pictures.

The full rules are in the [spec](docs/SPEC.md), and the terms in the [glossary](GLOSSARY.md).

## Development

```sh
npm install
npm run samples  # writes made-up tree and PRF files to sample-files/, for trying the app
npm run samples -- --large  # the same for a survey of 160 or so trees
npm run dev
npm run art      # redraws the artwork in src/art/ from the scripts in art/
npm test
npm run build    # type check, then the production build in dist/
```

### Satellite view

The satellite pictures need an API key from a free [ArcGIS Location Platform](https://location.arcgis.com/) account, limited to this site's address and to basemaps. The published app takes it from the repository secret `ESRI_API_KEY`. To use it locally, put `VITE_ESRI_KEY=…` in `.env.local`. Without a key the app works the same, but has no Satellite button. A key lasts a year at most.

## Fonts and artwork

Headings are set in [Grenze](https://fontsource.org/fonts/grenze) and everything else in [Atkinson Hyperlegible Next](https://fontsource.org/fonts/atkinson-hyperlegible-next). Both are under the SIL Open Font License 1.1, bundled with the app, and their licences are in [public/font-licences.txt](public/font-licences.txt). The artwork was made for this app.
